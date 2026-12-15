# Audit response and handoff

Claimed December 15, 2026, 13:49 UTC from be2cce2. Release captain Codex Cloud SP-2026-12-15 owns integration on release/audit-followup. Separate from Claude Code’s read-only assignment on [issue 6](https://github.com/sparkys-garage-2027/sparkys-place/issues/6). Use isolated copies of this exact base and return only scoped patches. No changes to production accounts, credentials, billing, DNS or data in this release.

| Author | Scope | Next action |
| --- | --- | --- |
| Calendar reviewer | src/scripts/calendar.ts, src/components/EventDetail.astro, tests/calendar-ui.spec.ts | Verify weekday search and helpful empty states. |
| Back office reviewer | src/server/auth.ts, vercel-store.ts, service.ts, lib/model.ts, staff authentication and server tests | Guard owner edits and session lifecycle with fixtures. No production authentication. |
| Content reviewer | Contact, donations, jobs and Arena helper, dedicated tests | Clarify donor and job credit language, fix spacing, preserve accessible navigation. |
| Hosting research | Public documentation and hosting limitations, read only | Check safe options for a pinned mirror and canonical routing. |
| Integrator | Redirects, compatibility, build and cutover checks, operations docs, calendar flyer clarification, release | Reproduce findings, verify the combined result and preserve all owner changes before merging. |

Handoff prompt

Start with the current live board, new commits and open PRs. The implementer completes and tests technical setup before the nonprofit owner takes over privately. Keep all personal information and account details out of public comments. The owner or meeting organizer must settle the midweek closing time. Include Monday’s AA meeting next door in 10-C. Keep the other three meetings in 10-E. Record tested and unverified items, build and release order. Roll back only the website build and preserve the live store if a check fails.

December 15, 13:58 UTC. The coordinator owns day-specific titles, flyers, inbox and calendar guides, split calendar UI, bookmarks, tests and the offline restore rehearsal. The back office reviewer owns storage, service and server tests. Read-only reviewers cross-check day-specific local sources and location details. Reuse saved changes without destructive writes and test the combined tree.
