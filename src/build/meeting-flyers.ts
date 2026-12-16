// Build-time public handouts only. This module has no access to staff storage or an inbox.
import PDFDocument from 'pdfkit';
import { site, venue } from '../data/site.js';
import { initialSchedule, monday, tuesday, wednesday, saturday, type Series } from '../lib/schedule.js';
import { timeLabel, weekdays } from '../lib/dates.js';

const oldHandout = '/flyers/open-na.pdf';
export const handoutPaths = [...initialSchedule.map((e) => e.flyer!), oldHandout];
const ink = '#111111',
  orange = '#E9612C',
  cream = '#F7F5E9',
  muted = '#484544';
const type = (family: string, weight: number) =>
  'node_modules/@fontsource/' + family + '/files/' + family + '-latin-' + weight + '-normal.woff';

function copy(entry: Series, paired: boolean) {
  if (paired)
    return [
      'Weeknight Meetings',
      'Narcotics Anonymous',
      'Tuesday  ·  ' + tuesday.title,
      'Wednesday  ·  ' + wednesday.title,
      'For schedule changes, call ' + site.phone + '.',
    ];
  if (entry.id === monday.id)
    return [
      entry.title,
      'Open AA discussion',
      'Meet at Sparky’s Place in Suite 10-E',
      'Join an open Alcoholics Anonymous discussion.',
      'Questions about your first visit? Call ' + site.phone + '.',
    ];
  if (entry.id === tuesday.id)
    return [
      'NA Meeting',
      entry.title,
      'Open Narcotics Anonymous meeting',
      'Children are welcome. The meeting is wheelchair accessible.',
      'Questions about your first visit? Call ' + site.phone + '.',
    ];
  if (entry.id === wednesday.id)
    return [
      entry.title,
      'Full Throttle Recovery Group',
      'Open NA meeting',
      'Topics may include “It Works: How and Why” and the Twelve Steps.',
      'Children are welcome. The meeting is wheelchair accessible.',
    ];
  if (entry.id === saturday.id)
    return [
      entry.title,
      'Open recovery meeting',
      'All recovery welcome',
      'Come as you are. You’re welcome to listen or share.',
      'Newcomers, family and friends are welcome.',
    ];
  throw Error('Choose a reviewed weekly meeting.');
}

export async function handout(path: string): Promise<Buffer> {
  const paired = path === oldHandout;
  const entry = paired ? tuesday : initialSchedule.find((item) => item.flyer === path);
  if (!entry || !handoutPaths.includes(path)) throw Error('Unknown public handout.');
  const day = paired ? 'Tuesday & Wednesday' : weekdays[entry.days[0]!]!;
  const time = timeLabel(entry.startTime, entry.endTime).replaceAll('\u00a0', ' ');
  if (
    paired &&
    (tuesday.startTime !== wednesday.startTime ||
      tuesday.endTime !== wednesday.endTime ||
      tuesday.location !== wednesday.location)
  )
    throw Error('Update the old two-day handout to reflect the different hours or rooms.');
  const [place, street, room, city, state] = (paired ? venue : entry.location).split(', ');
  if (!place || !street || !room || !city || !state) throw Error('Review the printed address.');
  const [head, sub, introduction, body, last] = copy(entry, paired) as [
    string,
    string,
    string,
    string,
    string,
  ];
  const fixed = new Date('2026-12-15T00:00:00Z');
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: 0,
    lang: 'en-US',
    tagged: true,
    displayTitle: true,
    pdfVersion: '1.7',
    info: {
      Title: (paired ? head : entry.title) + ' | ' + site.name,
      Author: site.name,
      Creator: site.name + ' calendar',
      Producer: site.name,
      Subject: day + ', ' + time + ' Pacific, ' + room,
      CreationDate: fixed,
      ModDate: fixed,
    },
  });
  const data: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => data.push(chunk));
    doc.once('end', () => resolve(Buffer.concat(data)));
    doc.once('error', reject);
  });
  doc.registerFont('Title', type('archivo-narrow', 700));
  doc.registerFont('Body', type('dm-sans', 500));
  doc.registerFont('Bold', type('dm-sans', 800));
  const text = (
    value: string,
    y: number,
    size: number,
    font = 'Body',
    color = ink,
    tag = 'P',
    center = 306,
    width = 550,
  ) => {
    doc.font(font).fontSize(size);
    while (doc.widthOfString(value) > width && size > 13) doc.fontSize(--size);
    const span = doc.widthOfString(value);
    if (span > width) throw Error('Meeting text is too wide for the public flyer.');
    doc.addStructure(
      doc.struct(tag, {}, () => {
        doc
          .fillColor(color)
          .text(value, center - span / 2, y - doc.currentLineHeight() / 2, { lineBreak: false });
      }),
    );
  };
  const dot = (x: number, y: number) => doc.circle(x, y, 3.6).fill('#F8A000');
  doc.markContent('Artifact');
  doc.rect(0, 0, 612, 10).fill(orange);
  doc.rect(32, 354, 548, 110).fill(ink);
  doc.rect(104, 580, 404, 1).fill('#D1CDC3');
  doc.rect(0, 715, 612, 77).fill(cream);
  doc.rect(0, 783, 612, 9).fill(orange);
  dot(244, 748);
  const heading = 'EVERY ' + day.toUpperCase();
  const gap = doc.font('Bold').fontSize(18).widthOfString(heading) / 2 + 20;
  dot(306 - gap, 383);
  dot(306 + gap, 383);
  doc.endMarkedContent();
  doc.addStructure(
    doc.struct('Figure', { alt: site.name + ' crest' }, () => {
      doc.image('public/images/sparkys-place.png', 215, 30, { width: 182 });
    }),
  );
  text(head.toUpperCase(), 247, 53, 'Title', '#BC400E', 'H1');
  text(sub.toUpperCase(), 305, 40, 'Title', ink, 'H2');
  text(heading, 383, 18, 'Bold', cream);
  text(time, 425, 45, 'Title', '#FFFFFF');
  text(introduction, 500, 23, 'Bold');
  text(body, 531, paired ? 21 : 16, paired ? 'Bold' : 'Body', paired ? ink : muted);
  text(last, 556, 15, 'Body', muted);
  text(place, 615, 23, 'Bold');
  text(street + ', ' + room, 646, 19);
  text(city + ', ' + state, 674, 19);
  text(site.phone, 748, 16, 'Bold', ink, 'P', 163, 154);
  text(site.email, 748, 16, 'Bold', ink, 'P', 388, 244);
  doc.link(78, 733, 159, 30, site.phoneLink);
  doc.link(261, 733, 253, 30, 'mailto:' + site.email);
  doc.end();
  return done;
}
