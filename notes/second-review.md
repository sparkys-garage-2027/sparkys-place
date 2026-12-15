# Second-audit integration

Source [independent review](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7741036446). Claimed 2026-12-15 at 15:58 UTC. One release branch release/visitor-and-calendar-resilience from c889ee85e676cc2043be92c7ffc4c1a6e6cbd600. Only the release captain integrates. Contributors use isolated copies of that tree, local synthetic fixtures, and return patches outside the checkout. No shared pushes or production writes by contributors.

| Session | Author | Responsibility |
| --- | --- | --- |
| SP-11-S | Storage reviewer | F52-005 storage, staff notifications and tests. Own src/server/storage.ts, service.ts, staff editor scripts, staff workspace and isolated storage tests. |
| SP-11-C | Calendar accessibility reviewer | F52-011c,d print, everyday queries and typos. Own calendar.ts, events.ts, print block of events.css and focused search tests. |
| SP-11-D | Layout reviewer | F52-011e month and detail layout stability. Own [view].astro, EventDetail.astro, non-print events.css and layout-shift tests. |
| SP-11-F | Forms reviewer | F52-011g contact field validation and focus, contact page and scoped tests. |
| SP-11-A | Referral reviewer | F52-006 and first-visit clarity, jobs.astro, FirstVisit.astro, referral tests. No assumed funding terms or eligibility. |
| SP-11-H | Hosting reviewer | F52-003/004, WI-13 launch guide, read-only provider documentation. No dashboard or DNS changes. |
| SP-11-I | Release captain | F52-011a,b,f, upcoming refresh, forced colors, skip targets, navigation to upcoming dates, host checks, CI, favicon and redirects. Own all other files, integrated tests, final proof and handoff. |

Keep the approved Riverside schedule, separate weekdays, brand, phone-first referral, working links, public privacy and owner control. No schedule edits in production. The owner and manager handle account custody, the hosting arrangement, final decisions and private handoff. Only freeze changes in an approved domain window.
