# Coordination board

[Live assignments](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/BOARD.md) · [Check-in](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/CHECKIN.md) · [Decision log](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/LOG.md) · [Author notes](https://github.com/sparkys-garage-2027/sparkys-place/tree/coordination/notes)

Start with `git fetch --prune origin` and `git show origin/coordination:BOARD.md`. Claim a row on the coordination branch with a normal fast-forward change. If a different session updates it first, reread the board and replay only the new row. Keep a dated note under `notes/` and append a handoff to `LOG.md`. Keep code changes on task branches based on current main. Never merge or deploy the board branch.

Cross-check [open issues](https://github.com/sparkys-garage-2027/sparkys-place/issues?q=is%3Aissue%20is%3Aopen) and [open pull requests](https://github.com/sparkys-garage-2027/sparkys-place/pulls). Link the scope to the corresponding issue or pull request. Assign the responsible account. Add the individual author or session to the title or first line if several people or tools use the same account.

| Area | Assigned work | Author notes | State |
| --- | --- | --- | --- |
| Public site and integration | Codex, `rebuild/nonprofit-site` on `033b07d` | Replaced the temporary page. Preserved logo, mission, event links, resources, donation form and contact information. | Implemented |
| Visitor experience | Design review and accessibility QA | Checked layout, navigation, meeting search, text spacing and common screen widths. Regression tests in `tests/accessible.spec.ts`. | Reviewed |
| Content and partnerships | Recovery-site research | Reviewed original flyers and directories. Record of dates held for confirmation in [audit](docs/AUDIT.md). | Reviewed |
| Calendar, contact and staff sign-in | Codex with hosting review | One data source, separate preview fixtures, encrypted inbox and conditional calendar writes. Tests in `tests/server.test.ts` and `tests/workflows.spec.ts`. | Implemented |
| Arena activation | Owner and site maintainer | Requires a partner-issued referral URL. See [launch notes](docs/LAUNCH.md). | Waiting for Arena |
| Domain handover | Domain owner and site maintainer | Keep current DNS and mail settings intact until cutover. | Pending cutover |

### Calendar delivery

Codex integrated [#2](https://github.com/sparkys-garage-2027/sparkys-place/pull/2) from `a26d86c` at `645ead8`. Production checks showed the homepage overrode an old feed rewrite and the mirror needed the canonical Vercel API path. The change covers subscription redirects, form delivery with or without JavaScript and browser and service tests. Verified the direct and legacy calendar addresses on Vercel. Netlify’s default URL is pinned to an earlier deployment. Use the per-deployment address to test the mirror before publishing.

### Original identity and public materials

Codex, branch `design/original-crest`, based on `645ead8` on December 15, 2026. The design reviewer compared the original website and official crest. The content reviewer handled historical data and redirects. Accessibility QA covered public content checks. The integrator owns shared components, colors, staff controls, print material, visual checks and release verification.

Implementation complete. Use the [visual review](design-qa.md) and [staff guide](docs/STAFF.md) for regression checks. Keep the new neutral flyer and public event links intact. Consult the merged pull request for the tested head and merge commit. Recheck the Vercel build and the Netlify published revision separately.

### Visitor readiness

Release captain Codex Cloud, `release/visitor-readiness` from `08df944`, December 15, 2026. [Scoped author notes](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/notes/release.md) record the calendar, contact, design and research reviews. The captain combined their changes with the first-screen meeting, readable list, search metadata, Arena handoff and private calendar export. See the live board for the tested and deployed revisions.

### Independent experience review

Codex Cloud owns `release/visitor-experience` from `7738ace` on December 15, 2026. The [author notes](https://github.com/sparkys-garage-2027/sparkys-place/blob/coordination/notes/experience.md) record seven separate areas of responsibility. The [implementation review](docs/EXPERIENCE.md) tracks the fixes, tests and handoff. The second [Claude review](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7738694373) examines that same starting revision independently. Reproduce any new findings on the latest main before opening another branch.

## New task entry

Record these fields in the live board and author note. Link the issue or pull request. Update the same entry when work changes hands.

- Task, owner and session
- State, branch, base commit and start time in UTC
- Pages, files or services being changed and any shared owners
- Dependencies, decisions and author notes
- Tests, visual checks and rollback plan
- Integrator, final base, tested head, merge commit and deployment verification

## Merge order

Check the live queue before claiming a task or starting integration. Resolve overlapping edits with their author. The integrator takes one request at a time, records the claim, checks the latest remote base and runs `npm run premerge`. When another request lands first, rebuild the pending work from the new main as described in [AGENTS.md](AGENTS.md). Review the combined output again. Retire superseded requests with a link to their replacements.
