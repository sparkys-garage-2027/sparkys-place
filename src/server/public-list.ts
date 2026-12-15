import { isPublicFlyer } from '../lib/model.js';
import { allEvents } from '../lib/history.js';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { site, venue } from '../data/site.js';
import { addDays, dateLabel, timeLabel, today, validDate } from '../lib/dates.js';
import { hasEnded, publicDescription, type Series } from '../lib/schedule.js';

const escapeHTML = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const phone = '<a href="' + site.phoneLink + '">' + site.phone + '</a>';
const failure = '<p class="note">We couldn’t load the schedule. For meeting times, call ' + phone + '.</p>';
const marker = '<template id="live-dates"></template>';
let template: Promise<string> | undefined;

export function scheduleMarkup(series: Series[], now = new Date(), day?: string) {
  const explicit = day && validDate(day);
  const from = explicit ? day : today(now);
  const rows = allEvents(series, from, addDays(from, 29), true).filter((e) => explicit || !hasEnded(e, now));
  if (!rows.length)
    return (
      '<p class="note">No meetings are listed for these 30 days. For dates and changes, call ' +
      phone +
      '.</p>'
    );
  const listings = rows.map((event) => {
    const safe = escapeHTML;
    if (event.cancelled)
      return (
        '<article class="server-event canceled"><h3>Canceled · ' +
        safe(event.title) +
        '</h3><p><time datetime="' +
        safe(event.date) +
        '">' +
        dateLabel(event.date) +
        '</time> · ' +
        timeLabel(event.startTime) +
        ' Pacific</p></article>'
      );
    const directions =
      event.location === venue
        ? site.maps
        : 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(event.location);
    const description = publicDescription(event);
    const href = event.flyer;
    const validFlyer = href && isPublicFlyer(href);
    return (
      '<article class="server-event"><h3>' +
      safe(event.title) +
      '</h3>' +
      '<p><strong><time datetime="' +
      safe(event.date) +
      '">' +
      dateLabel(event.date) +
      '</time>' +
      (event.endDate && event.endDate !== event.date
        ? ' – <time datetime="' + safe(event.endDate) + '">' + dateLabel(event.endDate) + '</time>'
        : '') +
      ' · ' +
      (event.allDay ? 'All day' : timeLabel(event.startTime, event.endTime) + ' Pacific') +
      '</strong></p>' +
      (description ? '<p>' + safe(description) + '</p>' : '') +
      '<p>' +
      safe(event.location) +
      '</p><p>' +
      (hasEnded(event, now)
        ? 'Past event'
        : '<a rel="noreferrer" href="' + safe(directions) + '">Get directions</a>') +
      (validFlyer ? ' · <a href="' + safe(href) + '">View flyer</a>' : '') +
      '</p></article>'
    );
  });
  const heading = explicit
    ? 'Meetings from ' + dateLabel(from) + ' through ' + dateLabel(addDays(from, 29))
    : 'Meeting schedule for the next 30 days';
  return '<div class="server-list"><h2>' + heading + '</h2>' + listings.join('') + '</div>';
}

// Read only published series through the ordinary public calendar endpoint.
// With scripting disabled this is a complete schedule. With scripting enabled
// the browser enhances the same list with filtering, downloads and date controls.
export async function publicList(request: Request, getCalendar: () => Promise<Response>, html?: string) {
  if (!['GET', 'HEAD'].includes(request.method))
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const headers = new Headers({
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': "frame-ancestors 'self'",
    'Content-Type': 'text/html; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'Cache-Control': 'no-store',
  });
  const host = new URL(request.url);
  if (!['sparkys-place.com', 'www.sparkys-place.com'].includes(host.hostname))
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  let raw = html;
  try {
    raw ??= await (template ??= readFile(join(process.cwd(), 'generated', 'schedule.html'), 'utf8'));
    if (!raw.includes(marker)) throw Error('Missing list slot');
  } catch {
    template = undefined;
    return new Response(
      request.method === 'HEAD'
        ? null
        : '<!doctype html><html lang="en"><title>Meeting schedule</title><main><h1>Sparky’s Place</h1>' +
            failure +
            '<a href="/events/month/">Open the calendar</a></main></html>',
      { status: 503, headers },
    );
  }
  let output = failure,
    status = 503;
  try {
    const result = await getCalendar();
    if (result.ok) {
      const { series } = (await result.json()) as { series: Series[] };
      const requested = host.searchParams.get('date') || host.searchParams.get('tribe-bar-date') || undefined;
      output = scheduleMarkup(series, new Date(), requested);
      status = 200;
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      headers.set('Vercel-CDN-Cache-Control', 'public, s-maxage=30');
      headers.set('Netlify-CDN-Cache-Control', 'public, s-maxage=30');
    }
  } catch {
    /* Serve contact information without inventing meeting dates. */
  }
  return new Response(request.method === 'HEAD' ? null : raw.replace(marker, () => output), {
    status,
    headers,
  });
}
