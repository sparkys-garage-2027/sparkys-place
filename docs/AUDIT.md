# Sparky’s Place website audit

Reviewed December 15, 2026. See [search and local discovery](SEARCH.md), [visual checks](../design-qa.md) and the [launch checklist](LAUNCH.md) for technical and operational details.

## What visitors need first

The homepage keeps the original crest and recovery message. The [brand guide](BRAND.md) and [comparisons](../design-qa.md) document the original palette, typography and media decisions. The first screen offers a meeting finder and a way to ask for help. Phone, hours and directions appear together.

| Visitor need | Practice adopted | Reference |
| --- | --- | --- |
| Find the next meeting | Put the next date on the first screen, lead with upcoming meetings and show text even with scripts disabled. | [The Phoenix](https://thephoenix.org/), [Laguna Canyon Club](https://www.canyonclub.org/current-schedule), [Inland Empire AA](https://aainlandempire.org/meetings) |
| Decide whether to attend | Explain who can attend the open meeting. Keep essential details outside the flyer. | [Alano Club of Portland](https://www.portlandalano.org/meetings), [SMART Recovery](https://smartrecovery.org/meeting) |
| Find other support | Group local meetings, fellowships and family resources separately. Identify the county’s after-hours line by name. | [Eastern Inland Empire NA](https://www.eietodayna.org/eiena-meetings/), [Riverside County](https://www.ruhealth.org/public-health/roda/hotlines), [Inland SoCal 211](https://inlandsocaluw.org/211) |
| Give with confidence | Keep Donate visible, explain how gifts support meetings and link directly to the [Sparky’s Place form](https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212). Explain [Zeffy’s optional contribution](https://www.zeffy.com/home/free-online-fundraising-platform). | [Nielsen Norman Group](https://www.nngroup.com/articles/donations-nonprofit-charity-online/), [Donor Bill of Rights](https://afpglobal.org/donor-bill-rights) |

## Comparing the backup with the public calendar

The owner’s offline review of the November 19 backup reported 56 published events through September 30, each with one occurrence. A separate inventory of the public calendar contains 56 distinct URLs published by that cutoff. It agrees with the reported weekday counts and the short September 16 session. We compared public facts and counts. The database stayed offline.

The six newer records were published on November 30 Pacific time. Record 215 shows November 30. Records 203, 209, 212, 218 and 221 cover December 5, 12, 19, 26 and January 2. The date on record 215 conflicts with the flyer. The other five support the Saturday schedule. Every old event URL resolves directly or through a permanent redirect. Date-specific changes made by staff now take precedence over those original links.

The earlier home alias `/home-2/` leads to the homepage. Saved logo addresses resolve to the locally hosted transparent crest. About, Contact, Resources, Donations, Past Events and the month view have permanent addresses. The previously empty donations and archive pages now have working content. The recovery directory retains all eight resource groups and adds 211. The Inland Empire Cocaine Anonymous chapter serves as the primary reference because the national destination repeatedly returned HTTP 502 during testing.

## Schedule decisions

The [original calendar records](../src/data/history.json) contain 62 distinct event links. Five Saturday dates map to one weekly series. The November 30 entry paired a Saturday flyer with a Monday date. It remains an unconfirmed historical entry. Six archived graphics were withdrawn. Visitors can still read those records. The Saturday series uses one new handout with the original time and public address.

- **Saturday** — The [open meeting flyer](../public/flyers/saturday.pdf) specifies every Saturday at 8 PM in Suite 10-E. The original calendar gives a 90-minute duration. The flyer welcomes newcomers, family and friends.
- **Tuesday and Wednesday** — The [December 2026 Eastern Inland Empire NA directory](https://www.eietodayna.org/eiewp/wp-content/uploads/2026/12/web-December-2026-PR.pdf) listed both at 7 PM. Confirm current times and formats with the organizers before adding recurring dates.
- **Monday** — The original Fireside flyer listed Suite 10-C. The [venue](../src/data/site.ts) lists Suite 10-E. All 14 archive records omit a room and flag the conflict. Confirm the room with the [AA group](https://aainlandempire.org/meetings/fireside-chat) before publishing directions.

## Release checklist

- [ ] Confirm the public phone, address, hours and next three meetings with staff. Check directions on a phone.
- [x] In a test environment, change a flyer once, cancel one date and verify the next date remains intact. Compare the calendar, printed list and calendar download across a daylight saving change.
- [x] Navigate by keyboard and at 200% zoom. Check that a visitor can call or get directions without loading the map. Keep calendar searches out of shared links.
- [x] Test contact delivery with synthetic details and verify staff-only access. Check that public flyers contain no private information.
- [x] Check all nine support resources, the donation destination, social profiles and the job referral handoff. Test landing pages without making a payment or applying for a job.
- [ ] Confirm the referral method and verify attribution with Arena before setting the dedicated URL. Until then, the site directs people to ask Arena for referral instructions.
- [ ] Complete owner setup and verify real contact delivery with approved synthetic data. Confirm the monitored inbox and staff response process. Check alert receipt independently if enabled.

## Test scope

The integrated build passed Astro checks, service tests and Chromium journeys using isolated fixtures. WebKit covered the seven calendar and script-free browser tests and keyboard paths. Browser tests include high contrast, text spacing, enlarged type, landscape navigation and phone layouts. Automated axe checks supplement keyboard and visual inspection. Firefox could not start in the test environment. Physical devices, live email receipt, donations, private staff sign-in and an employer-confirmed referral remain outside the automated tests.

The build output and live HTTP response checks replace missing bundled findability helper scripts in this environment. They do not measure search ranking, provide a legal accessibility certification or replace a human review of future flyer uploads.
