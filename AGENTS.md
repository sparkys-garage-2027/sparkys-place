# Working on Sparky’s Place

Read [the coordination board](COORDINATION.md) and check open work on GitHub before editing. Follow the same steps across people, tools and sessions.

1. Fetch the latest main branch. Claim a scoped task in the board's linked queue with your name, branch, files, starting commit and dependencies. Check overlapping work. Split shared files with the other author before editing them.
2. Keep your branch limited to the task. Preserve other authors’ changes. Keep raw backups, contact data, setup codes and provider secrets outside Git. Never publish examples as real meetings.
3. Double-check the actual result. Run `npm ci` and `npm run verify`. Check the affected pages or workflows on a phone-size screen and a desktop. For forms, use local fixtures. Include evidence and remaining risks in the pull request.
4. One integrator handles a merge at a time. Fetch again and run `npm run premerge`. When main moves, start a fresh branch at current main, replay just your own task commits, review the combined diff, retest and supersede the old request. Never replace the current tree with a stale snapshot. Do not force-push a shared branch.
5. Confirm the tested head and base still match the remote immediately before a normal merge. Merge that exact head. Check deployment status and production routes. Finish your board entry with the commit, author notes and any remaining handoff.

Follow the [brand guide](docs/BRAND.md). Keep the original crest, orange, black, white, cream and gold. Exclude motorcycle and vehicle imagery, related promotions, social embeds and green themes. Check all visible content, downloadable media, flyers and old links. Never import an old database or licensed theme into the public build.

Production is the Vercel project `sparkys-place` on team `sparkys1`. Netlify mirrors public data. Keep branch builds read-only. Preserve the original public URLs and local asset hosting. Domain transfer, email routing and decommissioning the previous host are separate operations documented in [launch notes](docs/LAUNCH.md).
