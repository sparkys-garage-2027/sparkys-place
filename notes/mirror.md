# Calendar links on the Netlify mirror

2026-12-15 15:39 UTC. Release captain SP-2026-12-15-M, branch fix/mirror-calendar-links from ab49cf8. Own netlify.toml, hosting tests, the public checks and verification documentation. Legacy iCal and Outlook query links on the Netlify production build currently take two redirects. The feed is valid at the end. Route them directly to the read-only feed endpoint, leave public subscription URLs intact, check the production build and keep Vercel primary. Preserve publishing and access settings. Do not touch staff data or forms.
