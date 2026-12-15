import api from './site.js';
import { publicList } from '../src/server/public-list.js';

export default {
  fetch(request: Request) {
    return publicList(request, () =>
      api.fetch(new Request(new URL('/api/site/?action=calendar', request.url))),
    );
  },
};
