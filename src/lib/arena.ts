// The agency's public registration form carries no partner identifier.
// Keep it separate from an approved, attributed campaign URL.
export const arena = {
  registration: 'https://arena.talent-trekker.com/talent-trekker/registration',
  locations: 'https://www.arenastaffing.net/locations',
  phone: '909-342-1244',
  phoneLink: 'tel:+19093421244',
  // Pin only the exact public campaign URL after Arena confirms attribution with an authorized test.
  // Keep empty until then. Never include credentials or an individual applicant’s details.
  approvedReferral: '',
} as const;

export function partnerReferral(value?: string, approvedReferral: string = arena.approvedReferral) {
  const candidate = value?.trim();
  if (!candidate) return null;
  // An allowed host or a query parameter alone cannot establish referral credit.
  if (candidate !== approvedReferral)
    throw new Error('The Arena referral URL must match the exact public link approved in src/lib/arena.ts.');
  const link = URL.parse(candidate);
  const approved = ['www.arenastaffing.net', 'arenastaffing.net', 'arena.talent-trekker.com'];
  if (
    !link ||
    link.href !== candidate ||
    link.protocol !== 'https:' ||
    link.username ||
    link.password ||
    link.port ||
    link.hash ||
    !approved.includes(link.hostname)
  )
    throw new Error('Verify Arena’s referral host and use an approved HTTPS address.');
  const path = link.pathname.replace(/\/+$/, '') || '/';
  const hasParameters = [...link.searchParams].some(([key, value]) => key.trim() && value.trim());
  if (
    ['/', '/jobseekers', '/locations'].includes(path) ||
    (link.origin + path === arena.registration && !hasParameters)
  )
    throw new Error('Use the referral address issued by Arena, not an untracked application.');
  return link.href;
}
