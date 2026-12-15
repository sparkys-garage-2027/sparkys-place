# Visitor readiness

2026-12-15 13:05 UTC, Codex Cloud SP-2026-12-15. Base 08df944, release/visitor-readiness.

| Author | Scope | Evidence and next action |
| --- | --- | --- |
| Accessibility reviewer | Calendar interaction, event CSS and date tests | Isolated calendar browser checks passed after fixing month labeling. Captain will verify with the server-rendered list. |
| Design reviewer | Mobile, home, first visit, directions and navigation | Isolated layout checks. Recheck in final build at narrow sizes and enlarged type. |
| Hosting reviewer | Contact delivery, alert privacy and configuration | Isolated service tests. Recheck in integrated browser tests without sending real notifications. |
| Research and referral reviewers | Recovery-site comparisons, public Arena application, search guidance | Research only. A campaign handoff still requires instructions from Arena. |
| Release captain | Integration, public rendering, metadata, admin export, release notes, final tests and deploy | Verify from fresh main, then review the hosted result and log the release. |

Handoff prompt

Read BOARD.md and LOG.md on coordination and fetch the newest main. Check the final verification note and relevant scope before taking a new claim. Keep live credentials and private data outside all branches.
