# Calendar links on the Netlify mirror

2026-12-15 15:39 UTC. Release captain SP-2026-12-15-M, branch fix/mirror-calendar-links from ab49cf8. Own netlify.toml, hosting tests, the public checks and verification documentation. Legacy iCal and Outlook query links on the Netlify production build currently take two redirects. The feed is valid at the end. Route them directly to the read-only feed endpoint, leave public subscription URLs intact, check the production build and keep Vercel primary. Preserve publishing and access settings. Do not touch staff data or forms.

[PR #10](https://github.com/sparkys-garage-2027/sparkys-place/pull/10) at 8a6ba0d. Test both iCal variants across all nine old paths. The new scripts/check-origin.mjs limits the host selection to the alias or an exact 24-character deploy ID on this project. Do not publish the general CLI command in place of the verified build. Vercel is live and independent of the Netlify alias.
