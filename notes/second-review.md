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

## Combined release candidate

[Pull request 11](https://github.com/sparkys-garage-2027/sparkys-place/pull/11) at 2a1a81feded72d417a1ef2899c531d102da19792. The release captain reviewed and applied six isolated contributions and checked the resulting tree against the fresh base. [Verification run](https://github.com/sparkys-garage-2027/sparkys-place/actions/runs/49585956832).

| Responsibility | Author note |
| --- | --- |
| Storage | Verified an unreadable object leaves other meetings intact, blocks a partial backup and preserves source bytes. A failed provider read is handled as an outage. Repair remains a private operation. |
| Calendar | Printed dates remain visible with backgrounds enabled. Local-time searches support today, tonight, tomorrow and common weekday spellings. Canceled dates retain their label. |
| Layout | A delayed schedule no longer moves the controls into the reading area. The combined release also adds retry after a failed month request and preserves print for a readable server list. |
| Contact | Required fields have lasting, associated errors and first-error focus. Native validation still works without scripts. |
| Referral | An isolated test enabled a synthetic link without sending an application. The public site continues to offer the office phone and general instructions. |
| Hosting | The launch guide includes permissions, certificate prechecks, rollback and a private recovery checklist. No changes to accounts, DNS, plans or locks. |
| Integration | Upcoming dates first. Preserve Month and legacy addresses. Restore the crest icon, system colors, skip-link focus and quiet refresh. Run CI for each integrated revision. Check owner approval separately from the governing directory decision. |

Local candidate results were 77 service and content tests, 87 Chromium tests and 60 each on Firefox and WebKit. The 405 layout checks and 2,166 keyboard stops had no flagged controls. A local branded build checked ten canonical pages and all 62 historical event paths. Recheck the base, exact head and all required checks before merge.
