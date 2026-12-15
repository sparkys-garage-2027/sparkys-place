# Sparky’s Place coordination

**Merge captain** — Codex Cloud, release session SP-2026-12-15, until a recorded handoff. GitHub Actions and Vercel passed on #3. Never merge this branch. Updated 2026-12-15 12:55 UTC.

| Work | Owner | Branch and starting revision | State | Next action | Dependency |
| --- | --- | --- | --- | --- | --- |
| Original crest and calendar | Codex Cloud | design/original-crest, 645ead8 | Merged #3 at 08df944 | Verified 160 Vercel checks | None |
| Visitor readiness, search and Arena | Release captain | release/visitor-readiness from 08df944 | In progress | Ship the integrated review fixes | Independent checks |
| Contact service and inbox | Hosting reviewer | service/inbox on 08df944 | In progress | Return scoped patch to captain | No provider change |
| Calendar interaction | Accessibility reviewer | ux/calendar from 08df944 | Claimed | Return scoped patch | No calendar storage edits |
| Mobile layout and information | Design reviewer | ux/visitor from 08df944 | Claimed | Return scoped patch | Keep original crest |
| Website and user research | Design, QA, research reviewers | Read only on 08df944 | Reviewed | Findings sent to captain | No production writes |
| DNS, outbound alerts and partner credit | Nonprofit owner and maintainers | Operational actions | Parked | See notes/external.md | Provider or owner confirmation |

## Merge queue

1. Visitor readiness includes the contact patch. The captain integrates it locally and tests once on a current base before opening one PR.

## Owner decisions

- Dec 15, 2026, client project chat. Use the preferred Vercel project sparkys-place, preserve the original crest and colors, and exclude any motorcycle or promotional artwork.
- Dec 15, 2026, client project chat. Check every change twice. Assign scoped tasks with author notes. A stale branch must be rebuilt from current main before testing and merging.
- Dec 15, 2026, client project chat. Provide direct Zeffy donations, an Arena Staffing referral route and weekly calendar updates from one flyer. Preserve privacy.

Read CHECKIN.md and LOG.md before changing a claim. Keep account details, credentials, private contact information and backups off this branch.
