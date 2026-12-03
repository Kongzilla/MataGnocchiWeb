// Refuses a branch that isn't rebased on main: it must contain the tip of main and hold no merge
// commit of its own, so the history stays one bubble per pull request.
//
// - Git pre-push hook (lefthook.yml): `node scripts/check-up-to-date.mjs --pre-push <remote>`, with
//   Git's pre-push lines on stdin. Fetches main from that remote, then checks every pushed branch
//   except main and debug. Deletions and tags are skipped.
// - CI (.github/workflows/ci.yml): `node scripts/check-up-to-date.mjs <base> <head>`.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const EXEMPT = new Set(['refs/heads/main', 'refs/heads/debug']);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

/** What is wrong with `head` as a branch to merge into `base`, or null. */
function problem(base, head) {
  const { status, stderr } = spawnSync('git', ['merge-base', '--is-ancestor', base, head], { encoding: 'utf8' });
  if (status === 1) return `is ${git('rev-list', '--count', `${head}..${base}`)} commit(s) behind`;
  if (status !== 0) fail(`git merge-base failed: ${stderr}`);
  if (git('rev-list', '--merges', `${base}..${head}`)) return 'holds a merge commit not in';
  return null;
}

const [first, second] = process.argv.slice(2);

if (first === '--pre-push') {
  const remote = second || 'origin';
  // <local ref> <local sha> <remote ref> <remote sha>; a deletion has an all-zero local sha.
  const pushed = readFileSync(0, 'utf8')
    .split('\n')
    .map((line) => line.trim().split(' '))
    .filter(([, sha, ref]) => ref?.startsWith('refs/heads/') && !EXEMPT.has(ref) && !/^0+$/.test(sha));
  if (pushed.length === 0) process.exit(0);
  try {
    git('fetch', '--quiet', '--no-tags', remote, 'main');
  } catch {
    fail(`Could not fetch main from ${remote}, so the push can't be checked.`);
  }
  const base = git('rev-parse', 'FETCH_HEAD');
  const refused = pushed.flatMap(([, sha, ref]) => {
    const what = problem(base, sha);
    return what ? [`${ref.slice('refs/heads/'.length)} ${what} ${remote}/main.`] : [];
  });
  if (refused.length > 0) {
    fail(
      [
        ...refused,
        `Rebase it, then push again: git rebase ${remote}/main`,
        'If it was already pushed, the rebased branch needs: git push --force-with-lease',
      ].join('\n'),
    );
  }
} else if (first && second) {
  const what = problem(first, second);
  if (what) fail(`This branch ${what} ${first}. Rebase it on ${first} and push with --force-with-lease.`);
  console.log(`Rebased on ${first}.`);
} else {
  fail('Usage: check-up-to-date.mjs --pre-push <remote> | <base> <head>');
}
