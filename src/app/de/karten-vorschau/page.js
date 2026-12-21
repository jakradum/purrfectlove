import CardBuilder from '@/components/ECard/CardBuilder';

export const metadata = {
  title: 'Kartenvorschau - Purrfect Love e.V.',
  robots: { index: false, follow: false },
};

// Unlisted preview of the donation Christmas card designer. Not linked anywhere and not in the
// sitemap. The live version goes on /de/spenden once the request flow is finished.
export default function CardPreviewRoute() {
  return (
    <main style={{ minHeight: '100vh', background: 'var(--whisker-cream)', paddingTop: '2rem' }}>
      <CardBuilder previewOnly />
    </main>
  );
}
