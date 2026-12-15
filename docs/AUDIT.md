# Sparky’s Place website audit

Reviewed December 15, 2026. This is a content and design review. The checks at the end are for each release.

## What visitors need first

The homepage keeps the original crest and recovery message. The [brand guide](BRAND.md) and [comparisons](../design-qa.md) document the original palette, typography and media decisions. The first screen offers a meeting finder and a way to ask for help. Phone, hours and directions appear together.

| Visitor need | Practice adopted | Reference |
| --- | --- | --- |
| Find the next meeting | Show dates and times in text, offer a list alongside the calendar and link to the next event from an empty day. | [Laguna Canyon Club](https://www.canyonclub.org/current-schedule), [Inland Empire AA](https://aainlandempire.org/meetings) |
| Decide whether to attend | Explain who can attend the open meeting. Keep essential details outside the flyer. | [Alano Club of Portland](https://www.portlandalano.org/meetings), [SMART Recovery](https://smartrecovery.org/meeting) |
| Find other support | Group local meetings, fellowships and family resources separately. Identify the county’s after-hours line by name. | [Eastern Inland Empire NA](https://www.eietodayna.org/eiena-meetings/), [Riverside County](https://www.ruhealth.org/public-health/roda/hotlines) |
| Give with confidence | Keep Donate visible, explain how gifts support meetings and link directly to the [Sparky’s Place form](https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212). Explain [Zeffy’s optional contribution](https://www.zeffy.com/home/free-online-fundraising-platform). | [Nielsen Norman Group](https://www.nngroup.com/articles/donations-nonprofit-charity-online/), [Donor Bill of Rights](https://afpglobal.org/donor-bill-rights) |

## Schedule decisions

The [original calendar records](../src/data/history.json) contain 62 distinct event links. Five Saturday dates map to one weekly series. The November 30 entry paired a Saturday flyer with a Monday date. It remains an unconfirmed historical entry. Six archived graphics were withdrawn. Visitors can still read those records. The Saturday series uses one new handout with the original time and public address.

- **Saturday** — The [open meeting flyer](../public/flyers/saturday.pdf) specifies every Saturday at 8 PM in Suite 10-E. The original calendar gives a 90-minute duration. The flyer welcomes newcomers, family and friends.
- **Tuesday and Wednesday** — The [December 2026 Eastern Inland Empire NA directory](https://www.eietodayna.org/eiewp/wp-content/uploads/2026/12/web-December-2026-PR.pdf) listed both at 7 PM. Confirm current times and formats with the organizers before adding recurring dates.
- **Monday** — The original Fireside flyer listed Suite 10-C. Its archived listing retains that room for historical reference. The [venue](../src/data/site.ts) lists Suite 10-E. Confirm the room with the [AA group](https://aainlandempire.org/meetings/fireside-chat) before publishing directions.

## Release checklist

- [ ] Confirm the public phone, address, hours and next three meetings with staff. Check directions on a phone.
- [x] In a test environment, change a flyer once, cancel one date and verify the next date remains intact. Compare the calendar, printed list and calendar download across a daylight saving change.
- [ ] Navigate by keyboard and at 200% zoom. Check that a visitor can call or get directions without loading the map. Keep calendar searches out of shared links.
- [x] Test contact delivery with synthetic details and verify staff-only access. Check that public flyers contain no private information.
- [ ] Recheck all eight recovery resources and the donation recipient. Keep job referrals closed until Arena supplies a verified tracking link and confirms the dollar-per-hour arrangement.
