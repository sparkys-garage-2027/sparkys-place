# Sparky’s Place coordination

**Merge captain** — Codex Cloud, release session SP-2026-12-15, until a recorded handoff. GitHub Actions, Vercel and Netlify checks passed on #11. Never merge this branch. Updated 2026-12-15 16:27 UTC.

| Work | Owner | Branch and starting revision | State | Next action | Dependency |
| --- | --- | --- | --- | --- | --- |
| Original crest and calendar | Codex Cloud | design/original-crest, 645ead8 | Merged #3 at 08df944 | Verified 160 Vercel checks | None |
| Visitor readiness, search and Arena | Release captain | release/visitor-readiness from 08df944 | Merged #4 at 9880ab8 | Verified 167 live checks | No stale redeploys |
| Suite 10-E weekly meetings | Release captain | calendar/riverside-weekly from 9880ab8 | [Merged #5 at be2cce2](https://github.com/sparkys-garage-2027/sparkys-place/pull/5) | Verified all 168 Vercel checks and both flyers | Owner-supplied public directory |
| Contact service and inbox | Hosting reviewer | service/inbox on 08df944 | Merged #4 | Isolated inbox fixtures passed | No provider change |
| Calendar interaction | Accessibility reviewer | ux/calendar from 08df944 | Merged #4 | Keyboard, dates and large text passed | No calendar storage edits |
| Mobile layout and information | Design reviewer | ux/visitor from 08df944 | Merged #4 | Verified 320 to 1440 px | Keep original crest |
| Website and user research | Design, QA, research reviewers | Read only on 08df944 | Reviewed | Findings sent to captain | No production writes |
| Independent website audit | Claude Code audit lead | Read-only on be2cce2 | [Reported #6](https://github.com/sparkys-garage-2027/sparkys-place/issues/6) | [Findings](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7737125159) reviewed by captain. | Check existing comments first |
| Audit corrections | Release captain and scoped reviewers | release/audit-followup from be2cce2 | [Merged #7 at 7738ace](https://github.com/sparkys-garage-2027/sparkys-place/pull/7) | 213 live checks passed. See notes/audit.md | Owner confirmation of NA end times and rotation |
| Independent site review and fixes | Codex Cloud and specialists | release/visitor-experience from 7738ace | [Merged #8 at f362bfd](https://github.com/sparkys-garage-2027/sparkys-place/pull/8) | 216 live checks passed. [Author notes](notes/experience.md) | Per-host verification and owner handoff |
| DNS, outbound alerts and partner credit | Site manager with owner and partner confirmation | Operational actions | Parked | See notes/external.md | Provider or owner confirmation |
| Public copy and release files | Release captain SP-2026-12-15-P | release/public-copy-and-assets from f362bfd | [Merged #9 at ab49cf8](https://github.com/sparkys-garage-2027/sparkys-place/pull/9) · 227 public checks passed | [Author notes](notes/public-release.md) · [Review](https://github.com/sparkys-garage-2027/sparkys-place/issues/6) | No conflicting PR |
| Netlify calendar links | Release captain SP-2026-12-15-M | fix/mirror-calendar-links from ab49cf8 | [Merged #10 at c889ee8](https://github.com/sparkys-garage-2027/sparkys-place/pull/10) · 227 checks on each build | [Author notes](notes/mirror.md) · [#9 follow-up](https://github.com/sparkys-garage-2027/sparkys-place/pull/9) | Keep Vercel primary and preserve publishing lock |
| Second audit implementation | Release captain SP-11-I and [six scoped reviewers](notes/second-review.md) | release/visitor-and-calendar-resilience from c889ee8 | [Merged #11 at 793b245](https://github.com/sparkys-garage-2027/sparkys-place/pull/11) | [Final review](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7741036446) | 229 paths per tested build · [Evidence](notes/second-review.md#release-verification) |
| Official address in docs and weekday test fix | Claude, session SP-2026-12-16-C, for Josh | docs/official-address from 793b245 | [Merged #12 at d358116](https://github.com/sparkys-garage-2027/sparkys-place/pull/12) | Live on Vercel at d358116. Check that the next merge deploys by itself | No site content changed |
| Monday room and flyer | Claude, session SP-2026-12-16-D, for Josh | fix/monday-suite from d358116 | In progress, [#13](https://github.com/sparkys-garage-2027/sparkys-place/pull/13) | Full checks, then merge | No other open requests |

## Merge queue

1. No release pending. Start new work from current main. Claim the scope and verify before merging. Keep Vercel primary and preserve the Netlify lock.

## Owner decisions

- Dec 16, 2026, Josh. Riverside Fireside Chat now meets in Suite 10-E on Monday. This supersedes the Suite 10-C note below. All four meetings are in 10-E.

- Dec 15, 2026, 15:25 UTC. Josh chose the [Messengers of Recovery directory](https://messengersofrecovery.com/meetings) for the regular Riverside schedule. Monday, Tuesday and Wednesday run 7–8 PM. Saturday runs 8–9 PM. Keep Tuesday and Wednesday independent. Record holiday exceptions separately. This is a project decision and does not represent direct confirmation from the nonprofit.

- Dec 15, 2026. Updated 13:57 UTC. Include Riverside Fireside Chat at the neighboring Suite 10-C on Monday. Keep Tuesday NA, Wednesday NA book study and Saturday in 10-E. The four meetings have separate names, series and flyers. This supersedes the earlier 10-E-only scope. No other locations.

- Dec 15, 2026, client project chat. Use the preferred Vercel project sparkys-place, preserve the original crest and colors, and exclude any motorcycle or promotional artwork.
- Dec 15, 2026, client project chat. Check every change twice. Assign scoped tasks with author notes. A stale branch must be rebuilt from current main before testing and merging.
- Dec 15, 2026, client project chat. Provide direct Zeffy donations, an Arena Staffing referral route and weekly calendar updates from one flyer. Preserve privacy.

Read CHECKIN.md and LOG.md before changing a claim. Keep account details, credentials, private contact information and backups off this branch.
