import { site } from '../data/site';

export function GET() {
  // Home and the calendar read published dates from these two host-specific URLs.
  // Anchor each exception so that it cannot match another action or extra parameters.
  const text = [
    'User-agent: *',
    'Allow: /api/site/?action=calendar$',
    'Allow: /api/site?action=calendar$',
    'Disallow: /api/',
    'Allow: /',
    '',
    'Sitemap: ' + site.url + '/sitemap.xml',
    '',
  ].join('\n');
  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
