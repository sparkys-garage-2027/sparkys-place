// The agency's public registration form carries no partner identifier.
// Keep it separate from an approved, attributed campaign URL.
export const arena = {
  registration: 'https://arena.talent-trekker.com/talent-trekker/registration',
  locations: 'https://www.arenastaffing.net/locations',
  phone: '909-342-1244',
  phoneLink: 'tel:+19093421244',
} as const;

export function partnerReferral(value?: string) {
  if (!value?.trim()) return null;
  const link = new URL(value.trim());
  const approved = ['www.arenastaffing.net', 'arenastaffing.net', 'arena.talent-trekker.com'];
  if (
    link.protocol !== 'https:' ||
    link.username ||
    link.password ||
    link.port ||
    !approved.includes(link.hostname)
  )
    throw new Error('Verify Arena’s referral host and use an approved HTTPS address.');
  if (
    (link.origin + link.pathname.replace(/\/+$/, '') === arena.registration && !link.search) ||
    (link.hostname.endsWith('arenastaffing.net') &&
      ['/', '/jobseekers', '/locations'].includes(link.pathname.replace(/\/$/, '') || '/') &&
      !link.search)
  )
    throw new Error('Use the referral address issued by Arena, not an untracked application.');
  return link.href;
}
