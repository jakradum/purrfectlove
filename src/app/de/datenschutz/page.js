import fs from 'fs';
import path from 'path';
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';
import styles from './page.module.css';

export const metadata = {
  title: 'Datenschutzerklärung - Purrfect Love e.V.',
  description: 'Datenschutzerklärung der Purrfect Love e.V.',
  alternates: {
    canonical: 'https://www.purrfectlove.org/de/datenschutz',
  },
  // Unlisted while the highlighted spots are still open. Switch to index: true when it goes live.
  robots: {
    index: false,
    follow: false,
  },
};

// The text lives in src/content/datenschutz.html (built from the association's policy by
// scripts/build-datenschutz.py). It is our own file, never user input.
const policyHtml = fs.readFileSync(path.join(process.cwd(), 'src/content/datenschutz.html'), 'utf8');

export default function DatenschutzRoute() {
  return (
    <>
      <BreadcrumbSchema
        locale="de"
        items={[
          { name: 'Startseite', path: '/' },
          { name: 'Datenschutz', path: '/datenschutz' },
        ]}
      />
      <main className={styles.main}>
        <article className={styles.container} dangerouslySetInnerHTML={{ __html: policyHtml }} />
      </main>
    </>
  );
}
