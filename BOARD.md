# Sparky’s Place coordination

**Merge captain** — Codex Cloud, release session SP-2026-12-15, until a recorded handoff. GitHub Actions, Vercel and Netlify checks passed on #5. Never merge this branch. Updated 2026-12-15 13:34 UTC.

| Work | Owner | Branch and starting revision | State | Next action | Dependency |
| --- | --- | --- | --- | --- | --- |
| Original crest and calendar | Codex Cloud | design/original-crest, 645ead8 | Merged #3 at 08df944 | Verified 160 Vercel checks | None |
| Visitor readiness, search and Arena | Release captain | release/visitor-readiness from 08df944 | Merged #4 at 9880ab8 | Verified 167 live checks | No stale redeploys |
| Suite 10-E weekly meetings | Release captain | calendar/riverside-weekly from 9880ab8 | [Merged #5 at be2cce2](https://github.com/sparkys-garage-2027/sparkys-place/pull/5) | Verified all 168 Vercel checks and both flyers | Owner-supplied public directory |
| Contact service and inbox | Hosting reviewer | service/inbox on 08df944 | Merged #4 | Isolated inbox fixtures passed | No provider change |
| Calendar interaction | Accessibility reviewer | ux/calendar from 08df944 | Merged #4 | Keyboard, dates and large text passed | No calendar storage edits |
| Mobile layout and information | Design reviewer | ux/visitor from 08df944 | Merged #4 | Verified 320 to 1440 px | Keep original crest |
| Website and user research | Design, QA, research reviewers | Read only on 08df944 | Reviewed | Findings sent to captain | No production writes |
| Independent website audit | Claude Code audit lead | Read-only on be2cce2 | [Reviewing #6](https://github.com/sparkys-garage-2027/sparkys-place/issues/6) | CC-AUDIT-20261215-C posted assignments. Findings pending. | Check existing comments first |
| DNS, outbound alerts and partner credit | Nonprofit owner and maintainers | Operational actions | Parked | See notes/external.md | Provider or owner confirmation |

## Merge queue

1. No changes queued after #5. Recheck remote main before a new claim.
2. The independent review in [issue #6](https://github.com/sparkys-garage-2027/sparkys-place/issues/6) is in progress. No code edits or deployments in that review. Any later implementation needs its own scoped claim on current main.

## Owner decisions

- Dec 15, 2026. Only Riverside, Suite 10-E meetings from the new directory. No 10-C or other chapters.

- Dec 15, 2026, client project chat. Use the preferred Vercel project sparkys-place, preserve the original crest and colors, and exclude any motorcycle or promotional artwork.
- Dec 15, 2026, client project chat. Check every change twice. Assign scoped tasks with author notes. A stale branch must be rebuilt from current main before testing and merging.
- Dec 15, 2026, client project chat. Provide direct Zeffy donations, an Arena Staffing referral route and weekly calendar updates from one flyer. Preserve privacy.

Read CHECKIN.md and LOG.md before changing a claim. Keep account details, credentials, private contact information and backups off this branch.
