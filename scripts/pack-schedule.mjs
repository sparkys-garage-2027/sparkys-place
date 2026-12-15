import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
// An exact copy of the built Astro page is packaged with the public schedule function.
// Only the hosted route yields to the function. Local static previews retain their file.
const path = 'dist/events/list/index.html';
const page = readFileSync(path, 'utf8');
if (!page.includes('<template id="live-dates"></template>')) throw new Error('Meeting list template missing');
mkdirSync('generated', { recursive: true });
writeFileSync('generated/schedule.html', page);
if (process.env.VERCEL === '1' || process.env.NETLIFY === 'true') {
  unlinkSync(path);
  // The hosted preview URL redirects to the live feed so cancellations always propagate.
  unlinkSync('dist/calendar-preview.ics');
}
