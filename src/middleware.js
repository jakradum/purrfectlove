import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isKnownPublicPath } from '@/lib/routeGuard.mjs';

/**
 * Queries Sanity via the HTTP API (Edge Runtime-compatible — no Node.js SDK).
 * Returns true if the catSitter document has deletionRequested: true.
 * Falls back to false on any error so login is never blocked by a network hiccup.
 */
async function isDeletionPending(sitterId) {
  try {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
    const token = process.env.SANITY_API_TOKEN;
    const query = '*[_type == "catSitter" && _id == $id][0].deletionRequested';
    const url = new URL(`https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}`);
    url.searchParams.set('query', query);
    url.searchParams.set('$id', JSON.stringify(sitterId));
    const res = await fetch(url.toString(), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: 'no-store',
      next: { revalidate: 0 },
    });
    if (!res.ok) return false;
    const data = await res.json();
    console.log('[middleware] deletionRequested fetch:', { sitterId, result: data.result });
    return data.result === true;
  } catch {
    return false;
  }
}

// Paths that are always the profile page (across domains and locales)
const PROFILE_PATHS = ['/care/profile', '/de/care/profile', '/profile'];
function isProfilePage(pathname) {
  return PROFILE_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));
}

export async function middleware(request) {
  const pathname = request.nextUrl.pathname;
  const host = request.headers.get('host') || '';
  const isCareDomain = host === 'care.purrfectlove.org';

  // Public paths that never require authentication
  const PUBLIC_PREFIXES = [
    '/care/login', '/care/privacy', '/care/join',
    '/de/care/login', '/de/care/privacy', '/de/care/join',
    '/api/care/send-otp', '/api/care/verify-otp', '/api/care/join', '/api/care/unsubscribe',
    '/api/care/resend-webhook', // verified by Svix signature, not session cookie
    '/api/care/admin/approve-member', // verified by HMAC token, not session cookie
    '/api/care/admin/reject-member',  // verified by HMAC token, not session cookie
    '/api/care/health',               // public health check, no auth required
    '/api/build-id',                  // public, used by DeploymentWatcher
    '/api/care/cron/reminder',               // verified by CRON_SECRET, not session cookie
    '/api/care/cron/expire-bookings',        // verified by CRON_SECRET, not session cookie
    '/api/care/cron/pending-booking-nudges', // verified by CRON_SECRET, not session cookie
    '/api/feedback/',                        // public — token is the auth
    '/api/newsletter/unsubscribe',           // public — token is the auth
    '/api/cron/adoption-feedback',           // verified by CRON_SECRET, not session cookie
    '/api/cron/contact-message-responses',  // verified by CRON_SECRET, not session cookie
    '/api/cron/availability-reminder',      // verified by CRON_SECRET, not session cookie
    '/api/cron/weekly-digest',              // verified by CRON_SECRET, not session cookie
    '/api/cron/stale-applications',         // verified by CRON_SECRET, not session cookie
    '/api/cron/newsletter-send',            // verified by CRON_SECRET, not session cookie
    '/api/preview-digest',                  // dev-only email preview, no auth needed
    '/api/webhooks/',                        // verified by Sanity webhook signature, not session cookie
    // Subdomain equivalents (before the /care rewrite is applied)
    '/login', '/privacy', '/join',
    '/profile/privacy', '/care/profile/privacy',
  ];

  // Public website pages only: answer requests for pages that cannot exist with a tiny 404,
  // before any Supabase or rendering work. The portal, studio and API are left alone.
  const guardedArea = !isCareDomain && !['care', 'studio', 'api', '_next', '_vercel', '.well-known'].includes(pathname.split('/')[1]) && !pathname.startsWith('/de/care');
  if (guardedArea && !(await isKnownPublicPath(pathname))) {
    const de = pathname === '/de' || pathname.startsWith('/de/');
    const html = `<!doctype html><html lang="${de ? 'de' : 'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 - Purrfect Love</title>` +
      `<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F6F4F0;color:#2A2A2A;font-family:Georgia,serif;text-align:center">` +
      `<main><h1 style="font-family:'Trebuchet MS',Arial,sans-serif;color:#C85C3F">404</h1>` +
      `<p>${de ? 'Diese Seite gibt es nicht.' : 'This page does not exist.'}</p>` +
      `<p><a href="${de ? '/de' : '/'}" style="color:#2C5F4F">${de ? 'Zur Startseite' : 'Back to the home page'}</a></p></main>`;
    return new NextResponse(html, {
      status: 404,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
  }

  const isPublic = PUBLIC_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'));

  // Care portal auth protection
  let isProtectedCarePath = false;
  let loginUrl;

  if (isCareDomain) {
    isProtectedCarePath = !isPublic;
    loginUrl = new URL('/login', request.url);
  } else {
    const isCareRoute = pathname.startsWith('/care') || pathname.startsWith('/de/care');
    isProtectedCarePath = isCareRoute && !isPublic &&
      !pathname.startsWith('/api/care/send-otp') &&
      !pathname.startsWith('/api/care/verify-otp') &&
      !pathname.startsWith('/api/care/join');
    loginUrl = pathname.startsWith('/de/')
      ? new URL('/de/care/login', request.url)
      : new URL('/care/login', request.url);
  }

  // Build Supabase client — buffers any session-refresh cookies for the response.
  // Wrapped in try/catch: if Supabase env vars are missing or the client throws,
  // fall through with user = null so the site stays up (protected routes redirect
  // to login, which is acceptable degraded behaviour).
  const cookiesToSet = [];
  let user = null;
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookies) => cookiesToSet.push(...cookies),
        },
      }
    );
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch (err) {
    console.error('[middleware] Supabase init/getUser failed:', err);
  }

  // Helper: apply any refreshed session cookies to a response before returning it
  function withSessionCookies(response) {
    for (const { name, value, options } of cookiesToSet) {
      response.cookies.set(name, value, options);
    }
    return response;
  }

  if (isProtectedCarePath) {
    if (!user) {
      loginUrl.searchParams.set('reason', 'session');
      // Encode the original destination so the login form can redirect back after auth.
      // On the care subdomain the pathname is the raw path before the /care rewrite,
      // so it's already the correct post-login path on that domain.
      const redirectPath = pathname + (request.nextUrl.search || '');
      loginUrl.searchParams.set('redirect', redirectPath);
      return withSessionCookies(NextResponse.redirect(loginUrl));
    }

    // Deletion lockout: redirect all page routes (not API routes) to /profile
    const isApiRoute = pathname.startsWith('/api/');
    if (!isApiRoute && !isProfilePage(pathname)) {
      const sitterId = user.user_metadata?.sitterId;
      if (sitterId) {
        const deletionPending = await isDeletionPending(sitterId);
        if (deletionPending) {
          const profileRedirect = isCareDomain ? '/profile' : '/care/profile';
          return withSessionCookies(NextResponse.redirect(new URL(profileRedirect, request.url)));
        }
      }
    }
  }

  // Block inbox routes — contact details are released via 2-day reminder email only
  const INBOX_PREFIXES = ['/care/inbox', '/de/care/inbox', '/inbox'];
  const isInboxPath = INBOX_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'));
  if (isInboxPath) {
    const home = isCareDomain ? '/' : '/care';
    return withSessionCookies(NextResponse.redirect(new URL(home, request.url)));
  }

  // Rewrite care.purrfectlove.org/* → /care/* internally (after auth check)
  if (isCareDomain && !pathname.startsWith('/care') && !pathname.startsWith('/api')) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === '/' ? '/care' : `/care${pathname}`;
    return withSessionCookies(NextResponse.rewrite(url));
  }

  // Clone the request headers and add the pathname
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', pathname);

  return withSessionCookies(
    NextResponse.next({
      request: { headers: requestHeaders },
    })
  );
}

// Run middleware on everything except static files, matched by file type. Dotted paths such as
// /.env or /wp-login.php are NOT excluded: scanners ask for them, and they get the cheap 404.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|webmanifest|txt|json|xml|css|js|map|woff2?|ttf|pdf)$).*)',
  ],
};
