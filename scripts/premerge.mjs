import { execFileSync } from 'node:child_process';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const requireClean = () => {
  if (git('status', '--porcelain')) throw new Error('Commit the reviewed changes before integration.');
};
const refresh = () => {
  git('fetch', 'origin', 'main');
  return git('rev-parse', 'refs/remotes/origin/main');
};
const branch = git('branch', '--show-current');
if (!branch || branch === 'main') throw new Error('Use the task branch for the merge check.');
const head = git('rev-parse', 'HEAD');
const base = refresh();
requireClean();
try {
  git('merge-base', '--is-ancestor', base, head);
} catch {
  throw new Error('Main advanced. Rebuild the task from ' + base + ' and rerun verification.');
}
console.log(git('diff', '--stat', base + '...' + head));
git('diff', '--check', base + '...' + head);
execFileSync('npm', ['run', 'verify'], { stdio: 'inherit' });
execFileSync('npm', ['audit', '--audit-level=high'], { stdio: 'inherit' });
requireClean();
if (refresh() !== base || git('rev-parse', 'HEAD') !== head || git('branch', '--show-current') !== branch) {
  throw new Error('Source changed during verification. Review and repeat.');
}
const published = git('ls-remote', '--heads', 'origin', 'refs/heads/' + branch).split(/\s+/)[0];
if (published !== head) throw new Error('The remote task head differs from the tested revision.');
console.log(
  'Verified ' + branch + ' at ' + head + ' on ' + base + '. Recheck both immediately before merging.',
);
