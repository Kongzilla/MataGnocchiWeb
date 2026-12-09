import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The Claude Code guard hook (scripts/claude-guard-git.mjs), run as Claude Code runs it: the
// hook payload on stdin, exit code 2 to block. The push checks ask git for the current branch,
// so they run against a throwaway repository.

const script = join(__dirname, '../../scripts/claude-guard-git.mjs');
let repo: string;

const git = (...args: string[]) => spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });

function guard(command: string): number | null {
  const input = JSON.stringify({ tool_name: 'Bash', cwd: repo, tool_input: { command } });
  return spawnSync('node', [script], { input, encoding: 'utf8' }).status;
}

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'guard-test-'));
  expect(git('init', '-b', 'main').status).toBe(0);
});

afterAll(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe('the guard hook blocks pushing to main', () => {
  it('blocks HEAD, @ and HEAD:main while on main', () => {
    expect(git('branch', '--show-current').stdout.trim()).toBe('main');
    expect(guard('git push origin HEAD')).toBe(2);
    expect(guard('git push -u origin @')).toBe(2);
    expect(guard('git push origin HEAD:main')).toBe(2);
  });

  it('lets HEAD through on another branch', () => {
    expect(git('switch', '-c', 'feature').status).toBe(0);
    expect(guard('git push origin HEAD')).toBe(0);
  });
});
