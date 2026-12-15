// A production build can be checked by its immutable ID before promotion.
// Branch aliases and deploy previews are intentionally outside this check.
export function isMirror(origin) {
  return /^https:\/\/(?:[a-f0-9]{24}--)?sparkys-place\.netlify\.app$/.test(origin);
}
// A branded target is valid only once a matching canonical build was requested.
// Never follow an arbitrary CHECK_ORIGIN, even if PUBLIC_SITE_URL agrees.
export function isOfficial(origin, canonical) {
  return (
    origin === canonical && ['https://sparkys-place.com', 'https://www.sparkys-place.com'].includes(origin)
  );
}
