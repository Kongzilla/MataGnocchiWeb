---
name: commit
description: Split the uncommitted changes into atomic, buildable Conventional Commits on a branch (never main, never pushes).
disable-model-invocation: true
allowed-tools: Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git add *) Bash(git commit *) Bash(git switch *) Bash(git apply *) Bash(git branch *) Bash(git rev-parse *) Bash(git rebase *) Bash(npm run typecheck) Bash(npm test) Bash(npm run lint)
---

# Commit workflow

Turn the uncommitted changes into a small series of commits. Do not push.

## 1. Look
- `git status --short`, `git diff --stat`, `git log --oneline -8`.
- `git branch --show-current`. If it is `main`, stop: create a branch first (`milestone-N-name`, `fix-name`, `balance-N`, or `chore/name` for tooling) from a fresh `origin/main`: `git fetch origin`, then `git switch --no-track -c <name> origin/main`.

## 2. Plan the commits (write the list before staging anything)
One logical change per commit. Order:
1. Preparatory refactors (no behavior change, tests green before and after).
2. Behavior changes, each with its tests.
3. Docs-only changes that do not belong to a change above.

Project rules about what belongs together (CLAUDE.md):
- A rule change = spec + code + tests in the same commit.
- A save-format change = `SAVE_VERSION` bump + migration + old-save test in the same commit.
- A new sprite = sprite module + `ALL_SPRITES` entry + its test.
- CLAUDE.md Status and spec edits go with the change that caused them.
- Never mix a refactor or formatting change into a behavior commit.
- Never commit `dist/`, `node_modules/` or unrelated files. Ask about files you cannot place.

If the plan is more than 4 commits or the grouping is unclear, show the list and ask before committing.

## 3. Stage and commit, one at a time
- Stage by path: `git add <paths>`. `git add -p` is interactive and does not work here. If one file mixes two logical changes, split it with `git diff <file>` → edit a patch file → `git apply --cached <patch>`, or ask the user.
- Check `git diff --cached --stat` matches the plan.
- Message: `type(scope): imperative summary` (max 72 chars, lower-case start, no period).
  Types: feat, fix, refactor, test, docs, chore, build, perf. Scopes (optional): sim, render, ui, app, gallery, spec, build, deps.
  Add a body when the why is not obvious (cite the spec section, e.g. "spec 5.3"). Keep the attribution trailers required by the session.
- The hooks run commitlint, typecheck, tests and lint (Biome). If lint fails on formatting, run `npm run format` and stage the result. If one fails, fix the cause and commit again. Never use `--no-verify`, `-n` or `LEFTHOOK=0`.
- The pre-commit hook checks the working tree, not only the staged files. While some changes are still unstaged, a passing hook does not prove the commit builds alone: step 4 checks that.
- Exception: lefthook hides the unstaged part of a partially staged file while it runs, so a commit that stages only part of some files is checked against a mix of staged and working-tree files, and can fail for no real reason. Before such a commit, park the rest: `git stash push --keep-index --include-untracked`. After it, `git stash pop`; if that conflicts (the commit already holds part of the same lines), take each conflicted file from the stash with `git checkout stash@{0} -- <file>`, run `git reset`, check `git diff --quiet stash@{0}` (and untracked files against `stash@{0}^3`), then `git stash drop`.

## 4. Verify
With 2 or more new commits, check that each one builds on its own (N = number of commits you just made):
`git rebase --autostash -x "npm run typecheck && npm test && npm run lint" HEAD~N`
The commits are not rewritten (the base is unchanged). If a commit fails, `git rebase --abort` and report which one.

## 5. Report
Show `git log --oneline` for the new commits and anything left uncommitted. Then `git fetch origin`: if `git merge-base --is-ancestor origin/main HEAD` fails, say that the branch must be rebased on `origin/main` before it can be pushed (the pre-push hook refuses it otherwise).
