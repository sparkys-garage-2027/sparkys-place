# Visitor and staff experience review

Reviewed December 15, 2026 against [7738ace](https://github.com/sparkys-garage-2027/sparkys-place/commit/7738ace8ab213abc793b8a33e6dc2155f0f022b7). [Assignments and author notes](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/notes/experience.md) identify the contributors and starting revision. [Visual evidence](../design-qa.md) shows desktop and phone results. [Source notes](AUDIT.md) explain the differing meeting records.

**Decision.** Release the tested changes to the existing Vercel project. Treat the official domain switch as a separate decision after the live inbox, account ownership, hosting eligibility, schedule and rollback checks in [Launch](LAUNCH.md).

## Implementation order and outcome

| Priority | Observed problem | Implemented change | Evidence to reproduce |
| --- | --- | --- | --- |
| 1 | A closed inquiry could leave visitor details in the page. A slow reply could arrive after staff left the inbox. | Remove details on close, navigation, sign-out and expired-session responses. Discard late responses. Hide the workspace if sign-out fails and offer a retry. | In an isolated test inbox, open and collapse a message, delay its response, then switch panels and sign out. See [staff privacy tests](../tests/staff-privacy.spec.ts). |
| 1 | The printed flyer could contradict a changed time or room. A successful save followed by a failed refresh could invite a duplicate. | Warn before publication, suppress the affected built-in flyer and retain unaffected dates. Return staff to a safe reload after a confirmed save. Check staff uploads by opening them. | Change one date, then a full series. Check preview, list, individual page, download and the following week. [Calendar data tests](../tests/calendar-data.test.ts) and [staff guide](STAFF.md). |
| 1 | Two meeting summaries ended mid-sentence on a phone. Names and directions required extra scrolling. | Put the next name, date and room in the opening. Follow the address strip with the meeting list and first-visit guide. Preserve the official crest and the mission, values and vision on About. | At 390 × 844, inspect the first screen, tap the next group, then use the separate flyer and directions actions. Check [first visits](../tests/first-visit.spec.ts). |
| 1 | Contact errors could discard context. A visitor without JavaScript could land on a raw error. | Prevent edits during a send, retain the draft on interactive failure and show phone and email alternatives. Native errors redirect to contact help without including the message in the URL. | Simulate a slow send, invalid fields, a busy service and a lost connection with local data. [Contact tests](../tests/visitor-contact.spec.ts). |
| 2 | The month grid broke words at large text sizes. History and view changes could bring back a finished meeting. | Show a compact month with a readable list at narrow widths. Respect chosen dates, browser history, Pacific day boundaries and private filters. Label partial printouts and preserve year boundaries. | Switch list, month and day. Change the date, then use Back and Forward. Print a filtered list. [Calendar navigation tests](../tests/calendar-ui-navigation.spec.ts). |
| 2 | A cancellation could retain obsolete calendar details. A spring time change could create an impossible local time. | Keep the cancellation identifier and status, remove obsolete public directions, and validate new schedules using Pacific time. Retain historical dates. Support subscription clients that request headers first. | Compare one date and the calendar feed with a cancellation and daylight saving transitions. Inspect a HEAD response. [Calendar tests](../tests/calendar-data.test.ts). |
| 2 | A blanket API crawler exclusion prevented access to published dates. The crest used the large PNG at all sizes. Seven pages had markup after the HTML document. | Permit only the two exact calendar read URLs within that exclusion. Keep other endpoints protected. Build three local AVIF sizes with PNG fallback. Move scripts inside the page and check every emitted document. | [Search policy tests](../tests/search-indexing.test.ts), [build audit](../scripts/audit-output.mjs) and [launch checklist](LAUNCH.md). |
| 2 | A donor might confuse the optional Zeffy contribution with the gift. An applicant could miss the referral step. | Explain where the gift goes and how to set the extra contribution to zero. Give job seekers a local call script before they apply. | Check the [visitor copy tests](../tests/visitor-copy.spec.ts), exact Zeffy route, Arena phone link and outgoing registration link. Stop before paying or applying. |

## Before and after

Chromium using a 390 × 844 CSS pixel viewport at 9 AM on December 15 Pacific time, with loaded local fonts and the same four meeting series. Vertical measurements start at the top of the document.

| Observation | Starting revision | Updated build |
| --- | ---: | ---: |
| First complete meeting row begins | 1,521 px | 960 px |
| First-visit questions begin | 6,034 px | 1,645 px |
| Clipped meeting descriptions | 2 | 0 |
| Total homepage height | 7,716 px | 4,603 px |
| Homepage network transfer, mobile Lighthouse | 463 KiB | 261 KiB |
| Largest contentful paint, median mobile Lighthouse | 3.0 s | 1.8 s |

The timing comparison uses three simulated mobile loads of each local build on the same machine. Actual visitor speeds depend on network and device. At tablet width with doubled text the month grid shrank from 2,318 to 399 CSS pixels, with the full meeting text available below it.

## Verification

- Run `npm ci`, `npm run verify` and `npm run premerge` on a clean task branch. Recheck the remote base immediately before the merge. Compare the deployed revision and results with the [release board](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/BOARD.md).
- Astro diagnostics were clean. The suite passed 61 service, content and configuration tests and 60 Chromium workflows. WebKit and Firefox each passed 40 selected scenarios. These counts overlap across engines. A separate HTML parser accepted all 79 pages. The build validates 62 old event paths, ten canonical pages and their structured data.
- The visual pass covered 13 screens at four widths. An additional reflow pass checked 15 pages at nine widths from 320 to 1,440 pixels under standard text, 200% text and custom spacing. All 405 combinations were free of detected horizontal overflow or clipped controls. Visual review separately caught a wrapping suite number and axe caught a label mismatch. Both have regression coverage.
- The handoff rehearsal used synthetic records in memory. Password rotation ended access from the other browser. Calendar export excluded the inquiry. The dependency audit reported no known vulnerabilities. Trivy reported no high or critical results in the local scan. Pattern checks on the source, build and available Git history raised no credential alerts. These checks cannot guarantee future security or accessibility.
- The branded host and hosting aliases have different indexing rules. Keep previews and provider aliases excluded from results. Check [search and discovery](SEARCH.md) on the actual domain before enabling public indexing.

## Remaining decisions

1. The site manager verifies the production staff sign-in, calendar backup, mobile call and map behavior, inbox delivery with an authorized sample and any optional sender notices. Keep the calendar export and original flyers in separate private storage. The Netlify public alias needs a separate published-revision check.
2. The owner confirms Tuesday and Wednesday end times and Wednesday’s current study. All four groups meet in Suite 10-E. Monday moved from Suite 10-C on December 16, 2026. Keep the two NA records independent.
3. Obtain Arena’s exact referral method and confirmation that it records the promised dollar per eligible hour before enabling direct referrals. The current route sends applicants to the office for instructions and collects no application data.
4. Before moving the domain, verify account access and the hosting plan, preserve mail records, record a rollback path and confirm the switch with the owner. No production messages, payments, job applications, credentials or DNS changes were part of this audit.
