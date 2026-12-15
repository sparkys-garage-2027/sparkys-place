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

## Release verification

2026-12-15 16:27 UTC. [PR #11](https://github.com/sparkys-garage-2027/sparkys-place/pull/11) merged as [793b245](https://github.com/sparkys-garage-2027/sparkys-place/commit/793b2452d9515551af99d45290db56117a1a4383) after the release captain checked the head and latest base. The merged tree equals the tested tree. [Candidate checks](https://github.com/sparkys-garage-2027/sparkys-place/actions/runs/49585956832) and [main checks](https://github.com/sparkys-garage-2027/sparkys-place/actions/runs/49588621594) passed. Each run completed 77 service and content tests, 87 Chromium tests and 60 each in Firefox and WebKit. The browser suites overlap.

The [primary site](https://sparkys-place.vercel.app/) and [matching Netlify artifact](https://6b21698f5eaba0d3eda28d04--sparkys-place.netlify.app/) each passed all 229 route and asset checks plus the ten public page and subscription checks. The short Netlify address still serves an earlier placeholder. It remains outside the launch path.

- Checked all four meetings, directions, handouts, date exports and Google Calendar times in two screen layouts. In all twelve months of 2027, the desktop month grid and the phone list agreed on 52 dates per series. The rolling feed covers 210 dates at this check. It includes 200 of the 208 dates in 2027.
- Printed all twelve months with backgrounds both enabled and disabled. All 416 printed date positions had dark ink on light paper. The live and local measurements matched. Automated browser checks do not substitute for physical devices or assistive-technology testing.
- The project manager selected Messengers of Recovery as the schedule reference. Keep Monday at 10-C and all other meetings at 10-E. Tuesday and Wednesday have separate listings, records and flyers. Retain visible cancellations and tentative labels.
- Follow the [launch guide](https://github.com/sparkys-garage-2027/sparkys-place/blob/793b2452d9515551af99d45290db56117a1a4383/docs/LAUNCH.md) for owner review, plan and usage alerts, private staff access, backup custody, real-device and delivery checks, and the coordinated domain window. Confirm Arena terms and attribution separately. No public-domain change, live form submission, payment or staff data change was part of this release.
