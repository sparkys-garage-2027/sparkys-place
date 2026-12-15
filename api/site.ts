import { primary, primaryProject } from '../src/lib/hosting.js';
import { contactFallback, previewResponse, service, unavailable } from '../src/server/service.js';
import { privateStore } from '../src/server/vercel-store.js';

function staffOrigin() {
  // Only send sign-in links for known production hosts, never a request's Host header.
  const url = process.env.PUBLIC_SITE_URL?.trim().toLowerCase().replace(/\/$/, '');
  return url === 'https://sparkys-place.com' || url === 'https://www.sparkys-place.com' ? url : primary;
}

function noticeSender(req: Request) {
  const key = process.env.RESEND_API_KEY?.trim(),
    from = process.env.CONTACT_FROM?.trim();
  if (!key || !from) {
    if ((key || from) && req.method === 'POST' && new URL(req.url).searchParams.get('action') === 'contact')
      console.error('Staff notice configuration incomplete.');
    return;
  }
  return async () => {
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
          staffOrigin() +
          '/admin/ to read and reply.',
      }),
    });
    if (!res.ok) throw Error('Notification unavailable');
  };
}

export default {
  async fetch(req: Request) {
    const {
      VERCEL_ENV,
      VERCEL_PROJECT_ID,
      SPARKYS_SECRET: secret,
      SPARKYS_SETUP_HASH: setupHash,
    } = process.env;
    if (VERCEL_ENV === 'preview' || VERCEL_ENV === 'development') return previewResponse(req);
    // Do not replace a live calendar with sample dates when production is misconfigured.
    if (
      VERCEL_ENV !== 'production' ||
      VERCEL_PROJECT_ID !== primaryProject ||
      !process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      !secret ||
      !setupHash ||
      !/^[a-f0-9]{64}$/.test(secret) ||
      !/^[a-f0-9]{64}$/.test(setupHash)
    ) {
      console.error('Production configuration unavailable.');
      return contactFallback(req, unavailable());
    }
    return service(req, { store: privateStore, keys: { secret, setupHash }, sendNotice: noticeSender(req) });
  },
};
