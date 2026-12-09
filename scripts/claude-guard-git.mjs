// Claude Code PreToolUse hook for the Bash and PowerShell tools (.claude/settings.json).
// Deterministic backstop for the Git rules in CLAUDE.md. Exit code 2 blocks the
// command and shows the stderr message to Claude. Anything it can't parse is let
// through (exit 0): this is a guard rail, not a sandbox.
//
// Blocks:
// - skipping hooks: commit/push --no-verify, commit -n, LEFTHOOK=0, LEFTHOOK_EXCLUDE,
//   core.hooksPath overrides
// - force push (--force, -f, +refspec, --mirror) and push --all. --force-with-lease is allowed.
// - pushing to main (explicit refspec, HEAD or @ while on main, or a bare push while on main)
// - committing while on main
// - git reset --hard, git clean -f
// - in this project only: npm ci and deleting node_modules. Both empty node_modules first, and
//   a running dev server locks native files (the Rolldown binding), so they fail halfway and
//   leave it empty. npm install repairs it in place and is allowed; so is anything elsewhere
//   (a scratch folder to try another package version).
//
// Test by piping a hook payload:
//   echo '{"tool_name":"Bash","cwd":".","tool_input":{"command":"git commit --no-verify"}}' | node scripts/claude-guard-git.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, relative, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Inside the project, the project itself included. Windows paths compare without case.
const inProject = (p) => {
  const rel = relative(PROJECT.toLowerCase(), p.toLowerCase());
  return !rel.startsWith('..') && !/^[a-z]:/i.test(rel);
};

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}
const raw = input?.tool_input?.command;
if (typeof raw !== 'string') process.exit(0);
const powershell = input.tool_name === 'PowerShell';

const block = (msg) => {
  console.error(`Blocked by scripts/claude-guard-git.mjs: ${msg}`);
  process.exit(2);
};

// Drop heredoc bodies (bash) and here-string bodies (PowerShell): commit messages
// live there, and their text must not be read as flags.
const text = raw
  .replace(/(<<-?\s*(['"]?)([A-Za-z_]\w*)\2)([^\n]*)\n[\s\S]*?\n[ \t]*\3[ \t]*(?=\r?\n|$)/g, '$1$4')
  .replace(/@(['"])\r?\n[\s\S]*?\r?\n\1@/g, "''");

if (/\bLEFTHOOK\s*=\s*['"]?(?:0|false)\b/i.test(text) || /\bLEFTHOOK_EXCLUDE\s*=/i.test(text)) {
  block('LEFTHOOK=0 / LEFTHOOK_EXCLUDE skip the Git hooks. Fix the failing check instead.');
}

// Split into segments of words, honoring quotes. Quoted text stays one word, so a
// commit message like "fix -n flag on main" is a single argument.
function segments(src) {
  const escapeChar = powershell ? '`' : '\\';
  const out = [];
  let words = [];
  let word = null;
  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endSegment = () => {
    endWord();
    if (words.length) out.push(words);
    words = [];
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "'") {
      const j = src.indexOf("'", i + 1);
      if (j < 0) return null;
      word = (word ?? '') + src.slice(i + 1, j);
      i = j;
    } else if (c === '"') {
      let s = '';
      let j = i + 1;
      for (; j < src.length && src[j] !== '"'; j++) {
        if (src[j] === escapeChar && j + 1 < src.length) j++;
        s += src[j];
      }
      if (j >= src.length) return null;
      word = (word ?? '') + s;
      i = j;
    } else if (c === escapeChar && i + 1 < src.length && src[i + 1] !== '\n') {
      word = (word ?? '') + src[++i];
    } else if (';&|()\n'.includes(c)) {
      endSegment();
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      word = (word ?? '') + c;
    }
  }
  endSegment();
  return out;
}

function toPath(base, p) {
  if (p === '~') return homedir();
  if (p.startsWith('~/')) p = homedir() + p.slice(1);
  // Git Bash style /e/Users/... -> e:/Users/...
  if (process.platform === 'win32') p = p.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:');
  return resolve(base, p);
}

function currentBranch(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'branch', '--show-current'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null; // not a repo or git missing: don't block on this check
  }
}

// Short option clusters like -am or -fu. Returns the letters, or null.
const shortFlags = (w) => (/^-[a-zA-Z]+$/.test(w) ? w.slice(1) : null);

// Options whose value is the next word (so the value isn't read as a flag).
const COMMIT_VALUE_OPTS = new Set([
  '-m',
  '-F',
  '-C',
  '-c',
  '-t',
  '--message',
  '--file',
  '--author',
  '--date',
  '--template',
  '--reuse-message',
  '--reedit-message',
  '--fixup',
  '--squash',
  '--cleanup',
  '--trailer',
  '--pathspec-from-file',
]);
const PUSH_VALUE_OPTS = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec']);

function checkCommit(args, dir) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') break;
    if (a.startsWith('--no-v')) block('--no-verify skips the hooks. Fix the failing check instead.');
    const flags = shortFlags(a);
    if (flags) {
      // In a cluster, a value-taking letter (m, F, C, c, t) eats the rest.
      const k = flags.search(/[mFCct]/);
      const before = k < 0 ? flags : flags.slice(0, k);
      if (before.includes('n')) block('commit -n skips the hooks. Fix the failing check instead.');
      if (k >= 0 && k === flags.length - 1) i++;
      continue;
    }
    if (COMMIT_VALUE_OPTS.has(a)) i++;
  }
  if (currentBranch(dir) === 'main') {
    block('do not commit on main (production). Create a branch first: git switch -c <name>.');
  }
}

function checkPush(args, dir) {
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--no-v')) block('--no-verify skips the hooks. Fix the failing check instead.');
    if (/^--force(?!-with-lease|-if-includes)/.test(a)) block('force push (use --force-with-lease, or ask the user).');
    if (a === '--mirror' || a === '--all' || a === '--branches') {
      block(`push ${a} would also push main. Push one branch.`);
    }
    if (PUSH_VALUE_OPTS.has(a)) {
      i++;
      continue;
    }
    const flags = shortFlags(a);
    if (flags) {
      if (flags.includes('f')) block('force push (use --force-with-lease, or ask the user).');
      if (flags.endsWith('o')) i++;
      continue;
    }
    if (a.startsWith('-')) continue;
    positional.push(a);
  }
  const refspecs = positional.slice(1); // first positional is the remote
  for (const r of refspecs) {
    if (r.startsWith('+')) block('force push (+refspec). Ask the user first.');
    const dest = r.slice(r.lastIndexOf(':') + 1).replace(/^refs\/heads\//, '');
    if (dest === 'main') block('main is production (Netlify). Push a branch and open a PR.');
    if ((dest === 'HEAD' || dest === '@') && currentBranch(dir) === 'main') {
      block(`${r} is main here, which is production (Netlify). Push a branch and open a PR.`);
    }
  }
  if (refspecs.length === 0 && currentBranch(dir) === 'main') {
    block('you are on main, which is production (Netlify). Push a branch and open a PR.');
  }
}

const NPM_CI = new Set(['ci', 'clean-install', 'ic', 'install-clean', 'isntall-clean']);
const DELETE = /^(rm|rmdir|rd|del|erase|ri|remove-item)$/i;

function checkNodeModules(all, dir) {
  // The command word: skip VAR=value prefixes and PowerShell's call operator.
  const words = all.slice(all.findIndex((w) => !/^[A-Za-z_]\w*=/.test(w) && w !== '&'));
  const npm = /(^|[\\/])npm(\.cmd|\.exe)?$/i.test(words[0] ?? '') ? 0 : -1;
  if (npm >= 0) {
    // npm --prefix <dir> ci, npm -C <dir> ci
    let at = dir;
    let i = npm + 1;
    for (; i < words.length && words[i].startsWith('-'); i++) {
      if (/^(--prefix|-C)$/.test(words[i])) at = toPath(at, words[++i] ?? '.');
    }
    if (NPM_CI.has(words[i]) && inProject(at)) {
      block('npm ci empties node_modules, and a running dev server makes it fail halfway. Run npm install instead.');
    }
  }
  if (!DELETE.test(words[0] ?? '')) return;
  for (const w of words.slice(1)) {
    if (w.startsWith('-')) continue;
    const p = toPath(dir, w.replace(/[\\/]+$/, ''));
    if (basename(p).toLowerCase() === 'node_modules' && inProject(p)) {
      block(
        'deleting node_modules leaves the project unusable (a dev server may lock files). Run npm install instead.',
      );
    }
  }
}

const segs = segments(text);
if (!segs) process.exit(0); // unbalanced quotes: let the shell report it

let dir = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd();
for (const words of segs) {
  const head = words[0];
  if (/^(cd|pushd|set-location|sl|chdir)$/i.test(head)) {
    const target = words.slice(1).find((w) => !w.startsWith('-'));
    if (target) dir = toPath(dir, target);
    continue;
  }
  checkNodeModules(words, dir);
  const g = words.findIndex((w) => /(^|[\\/])git(\.exe)?$/i.test(w));
  if (g < 0) continue;

  // Global options before the subcommand.
  let gitDir = dir;
  let i = g + 1;
  for (; i < words.length && words[i].startsWith('-'); i++) {
    const w = words[i];
    if (w === '-C') gitDir = toPath(gitDir, words[++i] ?? '.');
    else if (w === '-c') {
      if (/^core\.hookspath/i.test(words[++i] ?? '')) block('core.hooksPath override skips the hooks.');
    } else if (/^--config-env/i.test(w) || /^-c?core\.hookspath/i.test(w)) {
      block('core.hooksPath override skips the hooks.');
    }
  }
  const sub = words[i];
  const args = words.slice(i + 1);

  if (sub === 'commit') checkCommit(args, gitDir);
  else if (sub === 'push') checkPush(args, gitDir);
  else if (sub === 'reset' && args.includes('--hard')) {
    block('git reset --hard discards work. Ask the user first.');
  } else if (
    sub === 'clean' &&
    !args.some((a) => a === '--dry-run' || shortFlags(a)?.includes('n')) &&
    args.some((a) => a === '--force' || shortFlags(a)?.includes('f'))
  ) {
    block('git clean -f deletes untracked files. Ask the user first.');
  } else if (sub === 'config') {
    // Reading core.hooksPath is fine; setting or unsetting it is not.
    const k = args.findIndex((a) => /^core\.hookspath$/i.test(a));
    const writes =
      args.slice(k + 1).some((a) => !a.startsWith('-')) ||
      args.some((a) => /^(--unset|--unset-all|--replace-all|--add|set|unset)$/.test(a));
    if (k >= 0 && writes) block('changing core.hooksPath disables the lefthook hooks.');
  }
}
process.exit(0);
