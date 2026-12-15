import type { Context } from '@netlify/functions';
import { publicList } from '../../src/server/public-list';
import site from './site.mts';

export default function schedule(request: Request, context: Context) {
  return publicList(request, () =>
    site(new Request(new URL('/api/site?action=calendar', request.url)), context),
  );
}
