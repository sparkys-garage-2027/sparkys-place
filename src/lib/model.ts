import { tzScan } from '@date-fns/tz';
import { z } from 'zod';
import { addDays, firstOfMonth, today, validDate, weekDay, zone } from './dates.js';
import { isCancelled, occurrence, onDate, type Series } from './schedule.js';

const day = z.string().refine(validDate, 'Enter a valid date.');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid local time.');
export const recordId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/);
export const fileName = /^[a-f0-9]{64}\.(?:pdf|webp|png|jpg)$/;
export function isPublicFlyer(path: string) {
  return (
    path === '/flyers/saturday.pdf' ||
    path === '/flyers/open-na.pdf' ||
    path === '/flyers/monday.pdf' ||
    path === '/flyers/tuesday.pdf' ||
    path === '/flyers/wednesday.pdf' ||
    (path.startsWith('/api/site?action=flyer&file=') &&
      fileName.test(path.slice('/api/site?action=flyer&file='.length)))
  );
}
const flyer = z.string().refine(isPublicFlyer, 'Select a valid meeting flyer.');
// Public event copy only. Directions, venue names and private messages are unrestricted.
export function neutralEventText(value: string) {
  // This specific local fellowship name identifies the Tuesday meeting.
  const words = value
    .normalize('NFKC')
    .replace(/[\s\p{Pd}_]+/gu, ' ')
    .replace(/\bFull Throttle Recovery Group\b/gi, ' ');
  return !/\b(?:full ?throttle|motor ?(?:cycles?|cyclists?|bikes?)|bikers?|harley davidson|bikes?|bike nights?|poker runs?|luka ride|car shows?|hot rods?)\b/i.test(
    words,
  );
}
const eventGuidance = 'Describe the meeting or activity without vehicle themes.';
const fields = z.strictObject({
  title: z.string().trim().min(2).max(100).refine(neutralEventText, eventGuidance),
  startTime: time,
  endTime: time.optional(),
  location: z.string().trim().min(2).max(250),
  description: z.string().trim().max(1400).refine(neutralEventText, eventGuidance),
  flyer: flyer.optional(),
});
const changes = z.record(day, z.union([z.strictObject({ cancelled: z.literal(true) }), fields.partial()]));
export const seriesSchema = fields
  .extend({
    id: recordId,
    startDate: day,
    days: z.array(z.number().int().min(0).max(6)).max(7),
    until: day.optional(),
    changes,
    published: z.boolean(),
    tentative: z.boolean().optional(),
  })
  .superRefine((s, ctx) => {
    const reject = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (!validDate(s.startDate)) return;
    if (s.endTime && s.endTime <= s.startTime) reject('The end time must be later than the start time.');
    if (!s.days.length && s.until) reject('Only weekly meetings have an end date.');
    if (s.days.length !== new Set(s.days).size) reject('Select each weekday only once.');
    if (s.until && (!validDate(s.until) || s.until < s.startDate))
      reject('Choose an end date on or after the start date.');
    if (
      s.days.length &&
      s.until &&
      !s.days.some((d) => addDays(s.startDate, (d + 7 - weekDay(s.startDate)) % 7) <= s.until!)
    )
      reject('No selected weekdays fall in this date range.');
    if (Object.keys(s.changes).length > 520) reject('Too many individual changes. Start a new series.');
    for (const [date, c] of Object.entries(s.changes)) {
      if (!validDate(date) || !onDate(s as Series, date))
        reject('Restore exceptions outside the new dates before changing the schedule.');
      if (!isCancelled(c)) {
        const end = c.endTime || s.endTime;
        if (end && end <= (c.startTime || s.startTime)) reject('Check the time change for ' + date + '.');
      }
    }
  });
// Revisions are opaque. Preserve quotes and casing, and never normalize a missing precondition.
export const revisionSchema = z
  .string()
  .max(255)
  .regex(/^[!-~]+$/)
  .refine((tag) => tag !== '*' && tag !== '""' && !tag.includes(','));
// Validate writes separately so a legacy entry cannot block the entire calendar on read.
// In Riverside the skipped hour is 02:00–02:59. Use the time zone database for its dates.
export const saveSchema = z
  .strictObject({ record: seriesSchema, revision: revisionSchema.nullable() })
  .superRefine(({ record }, ctx) => {
    const inSkippedHour = (entry: { startTime?: string; endTime?: string }) =>
      entry.startTime?.startsWith('02:') || entry.endTime?.startsWith('02:');
    if (
      !inSkippedHour(record) &&
      !Object.values(record.changes).some((c) => !isCancelled(c) && inSkippedHour(c))
    )
      return;
    const last = record.days.length ? record.until || '2099-12-31' : record.startDate;
    if (!validDate(record.startDate) || !validDate(last)) return;
    const start = new Date(firstOfMonth(record.startDate));
    const end = new Date(addDays(last, 1));
    for (const jump of tzScan(zone, { start, end })) {
      if (jump.change <= 0) continue;
      const day = today(jump.date);
      if (!onDate(record, day)) continue;
      const event = occurrence(record, day);
      if (event.cancelled || !inSkippedHour(event)) continue;
      ctx.addIssue({
        code: 'custom',
        message:
          'Clocks skip from 2 AM to 3 AM in Riverside on ' + day + '. Choose a different meeting time.',
      });
      return;
    }
  });
export const messageSchema = z.strictObject({
  name: z.string().trim().min(1).max(90),
  email: z.string().trim().max(254).pipe(z.email()),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().min(1).max(2200),
});
export type Message = z.infer<typeof messageSchema> & { id: string; created: string };
export type Editable = { record: Series; revision: string | null };
export const maxFile = 4 * 1024 * 1024;
export const mediaTypes: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};
export function fileType(b: Uint8Array) {
  const starts = (values: number[]) => values.every((v, i) => b[i] === v);
  if (b.length < 12 || b.length > maxFile) return;
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf';
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (starts([0xff, 0xd8, 0xff])) return 'jpg';
  if (starts([82, 73, 70, 70]) && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'webp';
}
