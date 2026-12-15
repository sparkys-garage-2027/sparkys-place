import { feed } from '../lib/calendar-file';
import { saturday } from '../lib/schedule';
export function GET() {
  return new Response(feed([saturday]), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
