# Sparky’s Place coordination

**Merge captain** — Codex Cloud, release session SP-2026-12-15, until a recorded handoff. GitHub Actions, Vercel and Netlify checks passed on #4. Never merge this branch. Updated 2026-12-15 13:20 UTC.

| Work | Owner | Branch and starting revision | State | Next action | Dependency |
| --- | --- | --- | --- | --- | --- |
| Original crest and calendar | Codex Cloud | design/original-crest, 645ead8 | Merged #3 at 08df944 | Verified 160 Vercel checks | None |
| Visitor readiness, search and Arena | Release captain | release/visitor-readiness from 08df944 | Merged #4 at 9880ab8 | Verify the published revision | No stale redeploys |
| Suite 10-E weekly meetings | Release captain | calendar/riverside-weekly from 9880ab8 | Claimed | Add Tue/Wed and update Saturday, revise alert setup notes | Owner-supplied public directory |
| Contact service and inbox | Hosting reviewer | service/inbox on 08df944 | Merged #4 | Verify the inbox in a clean build | No provider change |
| Calendar interaction | Accessibility reviewer | ux/calendar from 08df944 | Merged #4 | Check keyboard, dates and 200% text | No calendar storage edits |
| Mobile layout and information | Design reviewer | ux/visitor from 08df944 | Merged #4 | Verify narrow layouts and directions | Keep original crest |
| Website and user research | Design, QA, research reviewers | Read only on 08df944 | Reviewed | Findings sent to captain | No production writes |
| DNS, outbound alerts and partner credit | Nonprofit owner and maintainers | Operational actions | Parked | See notes/external.md | Provider or owner confirmation |

## Merge queue

1. Verify the #4 deployment. Then deliver the current schedule with print materials and corrected sending-domain notes. See notes/calendar.md.

## Owner decisions

- Dec 15, 2026. Only Riverside, Suite 10-E meetings from the new directory. No 10-C or other chapters.

- Dec 15, 2026, client project chat. Use the preferred Vercel project sparkys-place, preserve the original crest and colors, and exclude any motorcycle or promotional artwork.
- Dec 15, 2026, client project chat. Check every change twice. Assign scoped tasks with author notes. A stale branch must be rebuilt from current main before testing and merging.
- Dec 15, 2026, client project chat. Provide direct Zeffy donations, an Arena Staffing referral route and weekly calendar updates from one flyer. Preserve privacy.

Read CHECKIN.md and LOG.md before changing a claim. Keep account details, credentials, private contact information and backups off this branch.
