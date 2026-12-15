// A production build can be checked by its immutable ID before promotion.
// Branch aliases and deploy previews are intentionally outside this check.
export function isMirror(origin) {
  return /^https:\/\/(?:[a-f0-9]{24}--)?sparkys-place\.netlify\.app$/.test(origin);
}
