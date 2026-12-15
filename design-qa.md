# Sparky’s Place visual review

Reviewed December 15, 2026. The reference is the nonprofit’s public homepage at `sparkys-place.com/`, including the original crest and global color stylesheet. The source captures are preserved in the private handoff report as `original-1440.jpg` and `original-390.jpg`. Only the new site’s captures are checked into this repository.

## Comparison evidence

The Chromium captures show the signed-out home page at the top, with fonts and images loaded, navigation closed and Monday, Tuesday, Wednesday and Saturday listed separately. All dimensions below are pixels. The screenshots use the same density within each pair. The full-page capture includes content below the viewport.

| Layout | CSS viewport, original and rebuild | Device scale | Original full capture | Rebuild full capture |
| --- | --- | --- | --- | --- |
| Desktop | 1440 × 920 for both | 0.50 | 720 × 2768 | [720 × 1644](docs/qa/updated-1440.jpg) |
| Phone | 390 × 844 for both | 0.75 | 293 × 5946 | [293 × 3452](docs/qa/updated-390.jpg) |

The homepage brings the next meeting, the address, the schedule and first-visit questions forward. Community support, the mission and the contact band remain. The complete values and vision are on About. The new [experience review](docs/EXPERIENCE.md) compares the previous release with this change at the same phone width.

## Findings and fixes

| Priority | Area and earlier evidence | Why it mattered | Change and verification |
| --- | --- | --- | --- |
| P1, resolved | The first draft used green panels and illustrations in the opening. The reference placed a large crest on white with orange type. | The organization was harder to recognize. | Restored the original PNG, orange, black, gold and cream. The desktop comparison now shows the crest on the right, the original message on the left and both actions above the first black section. The phone view shows the full crest before the message. |
| P1, resolved | Six archived graphics and the Saturday PDF conflicted with the nonprofit’s imagery requirements. | Saved links could expose unwanted promotions. | Withdrew the six images, kept event information in text and replaced the [Saturday handout](https://sparkys-place.vercel.app/flyers/saturday.pdf). Inspected its single printed page, selectable text, meeting time, suite and contact details. The build tests check retired files, words and all 62 original event paths. |
| P2, resolved | The original desktop headline broke into five lines. The mobile header stacked the menu and phone under the crest. | Visitors had to scroll farther to reach a meeting or ask for help. | Compact phone controls, a two-line headline and direct meeting and contact actions. Checked the first viewport at 320, 390, 760, 1101 and 1440 widths, then matched the two support headings on desktop. |
| P2, resolved | The original footer repeated identical hours seven times and lacked direct job and donation links. | Practical details were hard to scan. | Compared both phone footers. The new footer presents one hours line, address, directions, phone, email, social links and the requested destinations. |
| P1, resolved | At 390 × 844, the first full meeting row began at 1,521 CSS pixels on the previous release. Two meeting summaries were clipped. | A visitor could miss the next available meeting or land on an earlier date. | The first screen now names the next group and links to the correct date and room. The first complete row begins at 960 CSS pixels with a separate flyer link. The main meeting button leads to upcoming dates. The server delivers the next 30 days of public information with directions and flyers even when scripts are disabled. |
| P2, resolved | Short landscape screens and large text made lower navigation links difficult to reach. | Visitors could miss the jobs and contact pages. | The menu scrolls and wraps. Tests cover landscape layout, 200% text, high contrast, text spacing, keyboard selection and focus return. |

## Acceptance checks

- Inspected the first screen, complete crest, meeting rows, About values grid, buttons and footer against the original. Preserved the brand while using dark text on orange for legibility.
- Checked browser errors, request failures and horizontal overflow on home, about, jobs, donations, contact, resources, month and meeting detail at 1440 and 390. No errors or overflow in that pass.
- Tested mobile menu and Escape, keyboard skip link, text spacing, month and day changes, calendar search, subscription, individual download, print, flyer links, contact with and without JavaScript, directions, donation destination and the Arena office and application handoff.
- Tested private staff scenarios locally. The [guide](docs/STAFF.md) includes the [series view](docs/images/calendar.jpg), [repeat selection](docs/images/weekdays.jpg) and [publication review](docs/images/publish.jpg). The fixtures send no external messages and use no live credentials.
- The [launch guide](docs/LAUNCH.md) tracks the domain, optional alert sender and Arena referral URL. Payment completion and a real employment referral are outside these checks.

**Desktop implementation**

![Rebuilt homepage, desktop](docs/qa/updated-1440.jpg)

**Phone implementation**

![Rebuilt homepage, phone](docs/qa/updated-390.jpg)

final result: passed
