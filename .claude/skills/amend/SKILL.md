---
name: amend
description: Fold uncommitted fixes into an existing, unpushed commit of the current branch (HEAD or older), keeping every commit buildable (never main, never pushes).
disable-model-invocation: true
argument-hint: "[commit] (default: the commit the changes belong to, usually HEAD)"
allowed-tools: Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git show *) Bash(git add *) Bash(git commit *) Bash(git branch *) Bash(git rev-parse *) Bash(git merge-base *) Bash(git rebase *) Bash(git -c sequence.editor=: rebase *) Bash(git stash *) Bash(git checkout stash@*) Bash(git reset) Bash(npm run typecheck) Bash(npm test) Bash(npm run lint) Bash(npm run format)
---

# Amend workflow

Fold the uncommitted changes that correct an existing commit into that commit, instead of adding a "fix the fix" commit. Do not push. Target: `$ARGUMENTS` (a hash or `HEAD~N`); if empty, the commit the changes belong to.

Use it for a change that finishes or corrects what a commit of this branch introduced, before that commit is pushed. Anything else is a new commit: tell the user to run `/commit`.

## 1. Look
- `git status --short`, `git diff --stat`, `git log --oneline -8`, `git branch --show-current`.
- Stop if the branch is `main` or `debug`.
- Pick the target. Read it: `git show --stat <target>` and its message.
- Stop if the target is already pushed or merged: `git branch -r --contains <target>` must print nothing, and `git merge-base --is-ancestor <target> origin/main` must fail. Rewriting published history needs a force push: say so, and suggest `/commit` (a separate `fix` commit) instead.
- Stop if the target is a merge commit, or if a merge commit sits between it and HEAD.

## 2. Decide what to fold (write it down before staging)
- For each changed file (and each hunk when a file mixes things), say whether it belongs to the target: it corrects or completes what the target changed, and the target's message still describes the result.
- Project rules still apply (CLAUDE.md): a rule change keeps spec + code + tests together, a save-format change keeps `SAVE_VERSION` + migration + old-save test together. A fix to the target's rule goes into the target with its spec and test updates.
- Leave everything else unstaged (unrelated changes, untracked files that are not part of the fix) and list it in the report for `/commit`. Ask about files you cannot place. If nothing belongs to the target, stop.
- Decide whether the message must change (the folded change makes it wrong or incomplete). If it does, write the new message, keeping the session's attribution trailers.

## 3. Fold
- Stage by path: `git add <paths>` (no `git add -p`: split a mixed file with `git diff <file>` → a patch file → `git apply --cached <patch>`). Check `git diff --cached --stat`.
- If anything stays unstaged in a staged file, park it first, as in `/commit`: `git stash push --keep-index --include-untracked`, and restore it after the commit (`git stash pop`; on a conflict, `git checkout stash@{0} -- <file>` for each, `git reset`, `git diff --quiet stash@{0}`, then `git stash drop`).
- **Target is HEAD:** `git commit --amend --no-edit`, or `git commit --amend -F -` with the new message (heredoc).
- **Target is older:** `git commit --fixup=<target>`, then `git -c sequence.editor=: rebase -i --autosquash --autostash <target>~1` (the editor is skipped, nothing interactive). If the message must change too, ask the user first. On a conflict, `git rebase --abort` and report: the fixup commit is still there for `/commit`-style handling.
- The hooks (commitlint, typecheck, tests, lint) run on the commit. If lint fails on formatting, `npm run format` and stage the result. Never use `--no-verify`, `-n` or `LEFTHOOK=0`. Never `git reset --hard`.

## 4. Verify
- A rebase does not run the hooks on the commits it rewrites. When the target was older than HEAD, check every rewritten commit builds on its own (N = commits from the target to HEAD, the target included):
  `git rebase --autostash -x "npm run typecheck && npm test && npm run lint" HEAD~N`
  The base is unchanged, so nothing is rewritten again. If a commit fails, `git rebase --abort` and report which one.
- `git diff <old HEAD> HEAD --stat` must show exactly the folded changes.

## 5. Report
- The target's old and new hash, and `git log --oneline` from the target to HEAD (the hashes after it changed too).
- The old HEAD hash, so the user can go back (`git reset --keep <old HEAD>`, after committing or stashing any work).
- Anything left uncommitted, for `/commit`.
