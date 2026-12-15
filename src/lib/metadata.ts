import { site } from '../data/site.js';
import { weekdays } from './dates.js';

const root = site.url + '/';
const org = { '@id': root + '#organization' };
const web = { '@id': root + '#website' };
const place = { '@id': root + '#place' };
const image = { '@id': root + '#logo' };
const address = {
  '@type': 'PostalAddress',
  streetAddress: site.street,
  addressLocality: 'Riverside',
  addressRegion: 'CA',
  postalCode: '92503',
  addressCountry: 'US',
};
const types: Record<string, string> = {
  '/about/': 'AboutPage',
  '/contact/': 'ContactPage',
  '/resources/': 'CollectionPage',
  '/events/month/': 'CollectionPage',
  '/events/list/': 'CollectionPage',
  '/past-events/': 'CollectionPage',
};

// Stable identifiers connect pages to the nonprofit and its location. The venue
// is a place to meet. Don't describe meetings as clinical services or job openings.
export function pageGraph(path: string, title: string, description: string) {
  const url = new URL(path, root).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NGO',
        ...org,
        name: site.name,
        url: root,
        telephone: '+19513241032',
        email: site.email,
        address,
        location: place,
        logo: image,
        sameAs: [site.facebook, site.instagram],
      },
      {
        '@type': 'ImageObject',
        ...image,
        url: root + 'images/sparkys-place.png',
        width: 640,
        height: 640,
        caption: site.name,
      },
      {
        '@type': 'Place',
        ...place,
        name: site.name,
        address,
        hasMap: site.maps,
        telephone: '+19513241032',
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: weekdays.map((day) => 'https://schema.org/' + day),
          opens: '10:00',
          closes: '22:00',
        },
      },
      { '@type': 'WebSite', ...web, url: root, name: site.name, publisher: org, inLanguage: 'en-US' },
      {
        '@type': types[path] || 'WebPage',
        '@id': url + '#webpage',
        url,
        name: title,
        description,
        isPartOf: web,
        publisher: org,
        inLanguage: 'en-US',
        ...(path === '/' || path === '/about/' || path === '/contact/' ? { mainEntity: org } : {}),
      },
    ],
  };
}
export const jsonLd = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
