# Independent site review and implementation

2026-12-15 14:24 UTC, Codex Cloud SP-2026-12-15. Base 7738ace8ab213abc793b8a33e6dc2155f0f022b7. Branch release/visitor-experience. The project manager requested an independent audit, plan and implementation in the December 15 project chat. The separate Claude opinion in issue #6 remains read-only. This implementation does not assign it any code changes.

| Author | Scope |
|---|---|
| Release captain | Rendered walkthroughs, homepage, styles, shared navigation, interactive layout, print, release, docs and tests |
| Design specialist | Read-only design review across public pages and the four viewport sizes |
| Accessibility specialist | Calendar UI and corresponding regression tests in an isolated checkout |
| Service specialist | Staff and inbox back end, privacy, storage, validated local fixtures |
| Search specialist | Page metadata, structured data, indexing and redirects review |
| Operations specialist | Calendar data, subscriptions, file compatibility and edge conditions review |
| Visitor specialist | Contact, jobs, donation and resource pages and their journey tests |

Start by confirming live and source behavior. Coordinate changes through the captain. Preserve existing records, public identifiers, official crest, orange, black, white, cream and gold. Test locally with synthetic data only. Keep DNS, billing, accounts and the previous hosting arrangement unchanged. Rebuild the branch on any change to main. Check both aliases independently. Roll back using the previous known working deployment and preserve private data.

## Release candidate

2026-12-15 14:49 UTC. [Pull request #8](https://github.com/sparkys-garage-2027/sparkys-place/pull/8) from 7738ace at 14126537e10bccd75b6ffd98c2c7c058789ca46a. Codex Cloud integrated the scoped reviews. See [experience review](https://github.com/sparkys-garage-2027/sparkys-place/blob/14126537e10bccd75b6ffd98c2c7c058789ca46a/docs/EXPERIENCE.md) for the ordered findings, fixes, pictures and checks.

The second independent Claude audit [reported its start](https://github.com/sparkys-garage-2027/sparkys-place/issues/6#issuecomment-7738694373) on the parent release. It has no code assignment. Reproduce each finding against current main before taking action. Keep this branch separate from the board.
