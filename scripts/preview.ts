import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import sirv from 'sirv';
import { publicList } from '../src/server/public-list';
import { service, previewResponse } from '../src/server/service';
import { fixtures } from '../tests/support';

const port = Number(process.env.PORT || 4173);
const base = 'http://127.0.0.1:' + port;
const test = process.env.SPARKYS_TEST === '1';
if (!existsSync('dist/index.html')) throw new Error('Run npm run build before previewing.');
if (test && !process.env.TEST_CODE)
  throw new Error('Use the Playwright configuration to start the test site.');
const runtime = fixtures(process.env.TEST_CODE);
const files = sirv('dist', { dev: true });
createServer(async (req, res) => {
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.headers.host !== '127.0.0.1:' + port && req.headers.host !== 'localhost:' + port) {
    res.writeHead(400).end();
    return;
  }
  const url = new URL(req.url || '/', base);
  if (url.pathname === '/events/list/' || url.pathname === '/events/list') {
    const calendar = new Request(new URL('/api/site/?action=calendar', base));
    const response = await publicList(
      new Request(url, { method: req.method }),
      async () => (test ? service(calendar, runtime) : previewResponse(calendar)),
      // A local rebuild changes the script hashes even when the preview server is still running.
      await readFile('generated/schedule.html', 'utf8').catch(() => ''),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
    return;
  }
  if (!test || !['/api/site', '/api/site/', '/events/calendar.ics'].includes(url.pathname)) {
    files(req, res, () => {
      res.writeHead(404).end('Not found');
    });
    return;
  }
  if (url.pathname === '/events/calendar.ics') url.searchParams.set('action', 'feed');
  const items: Buffer[] = [];
  for await (const chunk of req) items.push(chunk);
  const request = new Request(url, {
    headers: new Headers(req.headers as Record<string, string>),
    method: req.method,
    body: items.length ? new Uint8Array(Buffer.concat(items)) : undefined,
  });
  const response = await service(request, runtime);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log('Serving local build on ' + base));
