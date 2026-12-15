# Release evidence

Use the [verification workflow](https://github.com/sparkys-garage-2027/sparkys-place/actions/workflows/verify.yml) to match the tested revision and all three browser results. Check both the pull request and the resulting main commit. A green build alone does not establish which release is serving a public address.

## Repeating the checks today

Use Node 24 and `npm ci`. On a local test machine with all three Playwright engines installed, run `npm run verify` and `npm run test:cross`. The [workflow](../../.github/workflows/verify.yml) records a separate result for each engine on pull requests and pushes to main. [Playwright configuration](../../playwright.config.ts) identifies the shared test files. Full setup and data changes are confined to the in-memory service. These scenarios overlap across browsers.

After promotion, confirm the deployment revision equals the checked-out commit. Keep the default Vercel project URL and run the following commands from the repository root. Set the documented canonical variable for the build and live check when testing an official-domain release.

```sh
git rev-parse HEAD
VERCEL_ENV=production npm run build
npm run check:live
npm run check:routes
```

The [live check](../../scripts/check-live.mjs) checks canonical pages, social metadata, HTML listings and subscription targets. The [route check](../../scripts/check-routes.mjs) enumerates a fresh local production build and saved paths from the redirect map. It reads the Vercel alias without credentials and refuses off-site redirects. It prints one result per distinct starting path, so multiple old addresses leading to one PDF are separate paths. It compares each handout with the local build, including publication metadata. The inventory changes with each release. Save the dated output and exact deployed revision together. The earlier route counter is retired. The results below are dated evidence, with current status established by a fresh run.

## Current checks

The [release 10 workflow](https://github.com/sparkys-garage-2027/sparkys-place/actions/runs/49579665823) covered Chromium, Firefox and WebKit. On December 15, 2026 the release at [c889ee8](https://github.com/sparkys-garage-2027/sparkys-place/commit/c889ee85e676cc2043be92c7ffc4c1a6e6cbd600) passed the ten-page and 227-path checks on the Vercel site and on the exact Netlify production build. The public Netlify alias was still pinned to a previous release. New tests cover the browser icon and the old starter page, and check the matching branded origin only when explicitly selected. Follow [the domain-change order](../LAUNCH.md#one-coordinated-window) before testing that origin.

## Browser runs for release 8

These local excerpts predate the three automated jobs. The same 40 test names appear in both local Playwright logs. Each entry is shown once. The last two lines give the separate engine totals.

```text
[1/40] tests/calendar-ui-navigation.spec.ts:8:1 › Returning from Month keeps the default list upcoming and a chosen date explicit
[2/40] tests/calendar-ui-navigation.spec.ts:24:1 › Back and Forward retrace a date jump and a period change without exposing search text
[3/40] tests/calendar-ui-navigation.spec.ts:48:1 › Invalid date input explains the allowed range and keeps the current schedule intact
[4/40] tests/calendar-ui-navigation.spec.ts:70:1 › Filtered printouts identify both years and partial results while omitting the search term
[5/40] tests/calendar-ui-navigation.spec.ts:91:1 › The tablet month has a marker key and a keyboard route to the full list at normal and double text size
[6/40] tests/calendar-ui.spec.ts:10:1 › Default list starts with upcoming meetings while explicit dates keep the whole day
[7/40] tests/calendar-ui.spec.ts:29:1 › Weekday searches match only the requested day, including separate NA meetings
[8/40] tests/calendar-ui.spec.ts:66:1 › A weekday filter keeps past and upcoming dates distinct on the mobile month view
[9/40] tests/calendar-ui.spec.ts:82:1 › An off-day link points to the schedule while a confirmed cancellation stays explicit
[10/40] tests/calendar-ui.spec.ts:102:1 › Month retains past events and offers a keyboard shortcut to the next date
[11/40] tests/calendar-ui.spec.ts:119:1 › A mobile visitor can find directions and check privacy before exporting
[12/40] tests/calendar-ui.spec.ts:144:1 › Month markers survive forced colors, and large text reflows on mobile
[13/40] tests/calendar-ui.spec.ts:165:1 › Old combined links keep the exact weekday and open the correct flyer
[14/40] tests/first-visit.spec.ts:3:1 › A first-time visitor can identify the next group and go straight to meetings
[15/40] tests/first-visit.spec.ts:51:1 › A meeting rolls off an open homepage at its local end time
[16/40] tests/first-visit.spec.ts:61:1 › The small-screen menu opens even if the JavaScript bundle fails to load
[17/40] tests/first-visit.spec.ts:72:1 › Visitors can tell the two NA groups, AA and open recovery apart before opening a flyer
[18/40] tests/first-visit.spec.ts:88:1 › The full row leads to details and the separate flyer opens the correct document
[19/40] tests/first-visit.spec.ts:102:1 › An open list removes an ended meeting while a specific date keeps it as past
[20/40] tests/independent.spec.ts:3:1 › A visitor with scripts disabled can find the date, venue, directions, flyer and jobs on a phone
[21/40] tests/independent.spec.ts:63:1 › A failed interactive refresh keeps the readable server schedule
[22/40] tests/independent.spec.ts:71:1 › The first screen links to the next live meeting in Pacific time
[23/40] tests/independent.spec.ts:83:1 › Bookmarks from before the new Saturday schedule preserve the historical end time
[24/40] tests/staff-privacy.spec.ts:27:1 › closing an inquiry or leaving the inbox removes its private details
[25/40] tests/staff-privacy.spec.ts:43:1 › an expired session clears the private workspace and offers a fresh sign-in
[26/40] tests/staff-privacy.spec.ts:59:1 › an interrupted sign-out conceals messages immediately and permits a retry
[27/40] tests/staff-privacy.spec.ts:71:1 › a confirmed save with a failed refresh gives a safe way back without a second write
[28/40] tests/staff-privacy.spec.ts:98:1 › an in-flight inquiry cannot repopulate the inbox after sign-out starts
[29/40] tests/staff-privacy.spec.ts:119:1 › Staff can get to the calendar quickly on mobile without a visitor menu
[30/40] tests/staff-privacy.spec.ts:136:3 › Staff see why a changed date will not show its old printed time
[31/40] tests/staff-privacy.spec.ts:136:3 › Staff see why a changed series will not show its old printed time
[32/40] tests/visitor-contact.spec.ts:19:1 › On a phone, visitors can call, get after-hours help or reach the form directly by keyboard
[33/40] tests/visitor-contact.spec.ts:39:1 › An incomplete email or blank message is corrected before a request leaves the page
[34/40] tests/visitor-contact.spec.ts:58:1 › A slow send protects the submitted draft and allows editing and retry after rate limiting
[35/40] tests/visitor-contact.spec.ts:91:1 › A rejected or disconnected send preserves the draft and offers phone and email options
[36/40] tests/visitor-contact.spec.ts:113:3 › without JavaScript › native contact errors offer a phone link and retry without exposing a draft in the URL
[37/40] tests/visitor-copy.spec.ts:4:1 › The after-hours number reads as part of a sentence on both help pages
[38/40] tests/visitor-copy.spec.ts:16:1 › The donation link describes who receives the extra tip and how to decline it
[39/40] tests/visitor-copy.spec.ts:30:1 › The hourly pledge depends on both eligibility and a recorded Sparky’s Place referral
[40/40] tests/visitor-copy.spec.ts:41:1 › Resource categories and CARES are readable at double text size on a tablet
Firefox 40 passed (1.3m)
WebKit  40 passed (48.9s)
```

## Release 9

[The three GitHub Actions jobs](https://github.com/sparkys-garage-2027/sparkys-place/actions/runs/49577507144) passed on 5b1558c. Two local runs passed 67 unit and service tests and 67 Chromium tests. Firefox and WebKit each passed 47 selected tests. The Vercel deployment of ab49cf8 passed the ten-page check and all 227 distinct paths in the [route check](../../scripts/check-routes.mjs). The subscription covered 210 dates at the expected Pacific times on December 15. This total changes as the subscription window moves.

The Netlify build also served all 227 paths. The separate calendar check found a second redirect on WordPress subscription links because Netlify retained the query string on the .ics path. Direct these requests to the public feed in one hop. Before publishing a mirror, verify its commit and use the exact production deploy permalink from Netlify, excluding branch aliases. The public alias can remain locked during these checks.

```sh
CHECK_ORIGIN="https://${DEPLOY_ID}--sparkys-place.netlify.app" npm run check:routes
CHECK_ORIGIN="https://${DEPLOY_ID}--sparkys-place.netlify.app" npm run check:live
```

Run both checks again with `CHECK_ORIGIN=https://sparkys-place.netlify.app` after publishing. Keep that mirror out of the search index. Vercel remains the source for the calendar.
