import { primary, primaryProject } from '../src/lib/hosting.js';
import { previewResponse, service } from '../src/server/service.js';
import { privateStore } from '../src/server/vercel-store.js';

async function sendNotice() {
  const key = process.env.RESEND_API_KEY,
    from = process.env.CONTACT_FROM;
  if (!key || !from) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(5000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      from,
      to: 'sparky@sparkys-place.com',
      subject: 'A new message for Sparky’s Place',
      text:
        'A website visitor has sent a message. Sign in to your private inbox at ' +
        primary +
        '/admin/ to read and reply.',
    }),
  });
  if (!res.ok) throw Error('Notification unavailable');
}
export default {
  async fetch(req: Request) {
    const secret = process.env.SPARKYS_SECRET,
      setupHash = process.env.SPARKYS_SETUP_HASH;
    if (
      (process.env.VERCEL_PROJECT_ID && process.env.VERCEL_PROJECT_ID !== primaryProject) ||
      process.env.VERCEL_ENV !== 'production' ||
      !secret ||
      !setupHash
    )
      return previewResponse(req);
    if (!/^[a-f0-9]{64}$/.test(secret) || !/^[a-f0-9]{64}$/.test(setupHash))
      return new Response('Configuration unavailable', { status: 503 });
    return service(req, { store: privateStore, keys: { secret, setupHash }, sendNotice });
  },
};
