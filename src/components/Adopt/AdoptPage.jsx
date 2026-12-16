// src/components/Adopt/AdoptPage.jsx
import styles from './AdoptPage.module.css';
import { client } from '@/sanity/lib/client';
import CatCard from './CatCard';
import AdoptAnyCatButton from './AdoptAnyCatButton';
import FosterForm from './FosterForm';
import contentEN from '@/data/pageContent.en.json';
import contentDE from '@/data/pageContent.de.json';

export default async function AdoptPage({ locale = 'en' }) {
  const content = locale === 'de' ? contentDE : contentEN;
  const adoptContent = content.adopt;

  // Filter cats by locale and exclude adopted cats
  // A cat is adopted if: adoptedOverride is true OR an application has status "adopted"
  // "effective cat" filter: if an application has reassignToCat set, that cat owns the adoption — not the original cat._ref
  const adoptedFilter = `count(*[_type == "application" && ((!defined(reassignToCat) && cat._ref == ^._id) || (defined(reassignToCat) && reassignToCat._ref == ^._id)) && status == "adopted"]) == 0`
  const query = locale === 'de'
    ? `*[_type == "cat" && defined(locationDe) && adoptedOverride != true && ${adoptedFilter}] | order(_createdAt desc) {
        _id,
        name,
        slug,
        photos,
        ageMonths,
        "location": locationDe
      }`
    : `*[_type == "cat" && defined(locationEn) && adoptedOverride != true && ${adoptedFilter}] | order(_createdAt desc) {
        _id,
        name,
        slug,
        photos,
        ageMonths,
        "location": locationEn
      }`;

  const cats = await client.fetch(query, {}, {});

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.heading}>{adoptContent.heading}</h1>
          <p className={styles.subheading}>{adoptContent.subheading}</p>
          <a href="#foster" className={styles.fosterLink}>
            {locale === 'de' ? 'Oder werde Pflegestelle' : 'Or foster a cat instead'}
          </a>
        </header>

        {cats.length > 0 ? (
          <div className={styles.grid}>
            {cats.map((cat) => (
              <CatCard
                key={cat._id}
                cat={cat}
                locale={locale}
                content={adoptContent}
              />
            ))}
          </div>
        ) : (
          <p className={styles.noCats}>{adoptContent.noCats}</p>
        )}

        <AdoptAnyCatButton content={adoptContent} locale={locale} />
        <FosterForm locale={locale} />
      </div>
    </main>
  );
}
