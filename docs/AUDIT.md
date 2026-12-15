# Sparky’s Place website audit

Reviewed December 15, 2026. See [search and local discovery](SEARCH.md), [visual checks](../design-qa.md) and the [launch checklist](LAUNCH.md) for technical and operational details.

## What visitors need first

The homepage keeps the original crest and recovery message. The [brand guide](BRAND.md) and [comparisons](../design-qa.md) document the original palette, typography and media decisions. The first screen offers a meeting finder and a way to ask for help. Phone, hours and directions appear together.

| Visitor need | Practice adopted | Reference |
| --- | --- | --- |
| Find the next meeting | Put the next date on the first screen, lead with upcoming meetings and show text even with scripts disabled. | [The Phoenix](https://thephoenix.org/), [Laguna Canyon Club](https://www.canyonclub.org/current-schedule), [Inland Empire AA](https://aainlandempire.org/meetings) |
| Decide whether to attend | Explain who can attend the open meeting. Keep essential details outside the flyer. | [Alano Club of Portland](https://www.portlandalano.org/meetings), [SMART Recovery](https://smartrecovery.org/meeting) |
| Find other support | Group local meetings, fellowships and family resources separately. Explain [988 crisis help](https://988lifeline.org/get-help/what-to-expect/), [Spanish options](https://988lifeline.org/es/servicios-de-traduccion/servicios-en-espanol/) and [911 emergencies](https://www.911.gov/calling-911/frequently-asked-questions/). Keep the county’s after-hours referral line distinct. | [Eastern Inland Empire NA](https://www.eietodayna.org/eiena-meetings/), [Riverside County](https://www.ruhealth.org/public-health/roda/hotlines), [Inland SoCal 211](https://inlandsocaluw.org/211) |
| Give with confidence | Keep Donate visible, explain how gifts support meetings and link directly to the [Sparky’s Place form](https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212). Explain [Zeffy’s optional contribution](https://www.zeffy.com/home/free-online-fundraising-platform). | [Nielsen Norman Group](https://www.nngroup.com/articles/donations-nonprofit-charity-online/), [Donor Bill of Rights](https://afpglobal.org/donor-bill-rights) |

## Comparing the backup with the public calendar

The owner’s offline review of the November 19 backup reported 56 published events through September 30, each with one occurrence. A separate inventory of the public calendar contains 56 distinct URLs published by that cutoff. It agrees with the reported weekday counts and the short September 16 session. We compared public facts and counts. The database stayed offline.

The six newer records were published on November 30 Pacific time. Record 215 shows November 30. Records 203, 209, 212, 218 and 221 cover December 5, 12, 19, 26 and January 2. The date on record 215 conflicts with the flyer. The other five support the Saturday schedule. Every old event URL resolves directly or through a permanent redirect. Date-specific changes made by staff now take precedence over those original links.

The earlier home alias `/home-2/` leads to the homepage. Saved logo addresses resolve to the locally hosted transparent crest. About, Contact, Resources, Donations, Past Events and the month view have permanent addresses. The previously empty donations and archive pages now have working content. The recovery directory retains all eight resource groups and adds 211. The Inland Empire Cocaine Anonymous chapter serves as the primary reference because the national destination repeatedly returned HTTP 502 during testing.

## Schedule decisions

The [original calendar records](../src/data/history.json) contain 62 distinct event links. The November 30 listing paired a Saturday flyer with a Monday date. It remains an unconfirmed historical entry. Six archived graphics were withdrawn. Visitors can still read those records.

- **Saturday** — The [Riverside directory](https://messengersofrecovery.com/meetings) lists Share Your Disease from 8 to 9 PM in Suite 10-E. The [current handout](https://sparkys-place.vercel.app/flyers/saturday.pdf) and weekly schedule use those times from December 19. December 5 and 12 retain the prior name and 9:30 PM end time. The following three original links use the updated series. Staff edits and one-date changes take precedence.
- **Tuesday** — [Full Throttle Recovery Group](https://sparkys-place.vercel.app/flyers/tuesday.pdf) at 7 PM in Suite 10-E. The name is printed as the meeting identifier only. [Regional NA listing](https://todayna.org/socal-meetings/?meeting-id=24468&language=en-US).
- **Wednesday** — [NA Book Study](https://sparkys-place.vercel.app/flyers/wednesday.pdf) at 7 PM in Suite 10-E. Sparky’s earlier Wednesday listing and flyer identify *It Works: How and Why*. The [regional listing](https://todayna.org/socal-meetings/?meeting-id=24497&language=en-US) uses the same group name as Tuesday. The [December directory](https://www.eietodayna.org/eiewp/wp-content/uploads/2026/12/web-December-2026-PR.pdf) gives a rotating format. Confirm the current study with the group. Living Clean is listed in another city.
- **Hours and source** — On December 15 the project manager directed us to follow [Messengers of Recovery](https://messengersofrecovery.com/meetings) for the Riverside schedule. Its [Riverside chapter page](https://messengersofrecovery.com/chapters/riverside) mirrors the same directory. The first three meetings run 7–8 PM, Saturday 8–9 PM. Those times supersede conflicting historical durations. Tuesday and Wednesday belong to Full Throttle Recovery Group and retain independent listings, flyers, calendar keys and exceptions. Wednesday keeps the book study label and notes rotating topics.
- **Monday** — [Riverside Fireside Chat](https://sparkys-place.vercel.app/flyers/monday.pdf) is an open AA discussion from 7 to 8 PM at Sparky’s Garage, next door in Suite 10-C. The [local AA directory](https://aainlandempire.org/meetings/fireside-chat) and original flyer confirm the room. The project lead specifically requested this neighboring meeting on December 15. Include it from the next Monday, December 21. Keep the nonprofit’s address as Suite 10-E. Preserve the archive’s notices on the 14 historical records.

The manager selected the schedule source. No separate call to the nonprofit is recorded. Calendar subscriptions preserve identifiers, use `CONFIRMED` for scheduled meetings and `CANCELLED` for a closure. Staff can explicitly mark a future series `TENTATIVE`. See the [staff steps](STAFF.md#confirm-a-schedule).

## Release checklist

- [x] Apply the manager’s selected source to all four meeting times and keep the two weekday NA listings separate.
- [ ] At handoff, record the nonprofit owner’s check separately. Confirm Monday’s Riverside Fireside Chat, 7–8 PM in Suite 10-C, and who covers it. Check Tuesday’s Full Throttle Recovery Group and Wednesday’s NA Book Study, 7–8 PM in Suite 10-E, including the current study topic. Check Saturday’s Share Your Disease, 8–9 PM in Suite 10-E. Confirm all four still meet weekly. Record any changes privately and update each affected series and flyer together.
- [ ] Verify the public phone, center hours, visitor access, costs and any registration requirements with staff.
- [x] In a test environment, change a flyer once, cancel one date and verify the next date remains intact. Compare the calendar, printed list and calendar download across a daylight saving change.
- [x] Navigate by keyboard and at 200% zoom. Check that a visitor can call or get directions without loading the map. Keep calendar searches out of shared links.
- [x] Test contact delivery with synthetic details and verify staff-only access. Check that public flyers contain no private information.
- [x] Check all nine support resources, the donation destination, social profiles and the job referral handoff. Test landing pages without making a payment or applying for a job.
- [ ] Obtain Arena’s written terms, confirm the referral method and verify attribution before setting the dedicated URL. Until then, the site directs people to ask Arena for referral instructions.
- [ ] Open Zeffy on the owner’s phone and verify the recipient, gift amount and optional contribution control. Leave the transaction unfinished. Verify receipt and tax wording with the nonprofit before making additional claims.
- [ ] Verify the site manager’s sign-in and real contact delivery with approved synthetic data. Confirm the monitored inbox and staff response process. Check alert receipt independently if enabled.

## Independent review

[Issue 6](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7737125159) documents the review of the prior release. This follow-up preserves the previous calendar subscription paths, sends the retired RSS links to the readable events list, maps saved thumbnail filenames and checks the cutover order. Some old image paths previously returned 403. The provider’s cause was unverified. Check each final redirect without weakening site protection.

The [final independent review](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7741036446) informed a second pass. The main menu now opens the next dates. Month remains available. Canceled dates remain visible. The tests cover everyday searches, Pacific dates, printed contrast with backgrounds enabled, focus after a tab change, forced colors, persistent form errors and delayed calendar loading. A damaged stored record is isolated and reported to staff, and a partial schedule cannot be exported as a backup. The [launch guide](LAUNCH.md) covers hosting eligibility, usage alerts, certificate testing, rollback and recovery custody.

The staff workflow tests exercise separate sign-ins, password rotation, logout, simultaneous calendar saves, retired combined edits, protected reads, alert failures and offline restoration. Verify the private setup concern with the person who created the account. No account or recovery information belongs in a public issue.

## Test scope

The [December 15 experience review](EXPERIENCE.md) records an earlier snapshot. The [test evidence](qa/verification.md) links the release jobs and explains how to repeat the live checks. Chromium covers the integrated workflows and automated accessibility checks. Firefox and WebKit share the selected visitor, calendar, contact and staff privacy scenarios. Physical devices, real email receipt, payments, production staff sign-in and an employer-confirmed referral still require separate verification.

The build output and live HTTP response checks replace missing bundled findability helper scripts in this environment. They do not measure search ranking, provide a legal accessibility certification or replace a human review of future flyer uploads.
