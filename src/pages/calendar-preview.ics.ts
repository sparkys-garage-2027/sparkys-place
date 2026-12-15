import { feed } from '../lib/calendar-file';
import { initialSchedule } from '../lib/schedule';
export function GET() {
  return new Response(feed(initialSchedule), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
