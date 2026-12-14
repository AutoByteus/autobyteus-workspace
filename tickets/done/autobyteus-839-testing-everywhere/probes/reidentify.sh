#!/bin/bash
# Recommit an unpushed branch's commits after <base> under the team's role identity (the identity earlier implementation
# commits in these public repositories use), so a machine's host name is not published. Trees, messages and order stay
# the same; the script refuses when the branch exists on origin and verifies the final tree.
# usage: reidentify.sh <repo> <base>
repo="$1"; base="$2"
name="AutoByteus Implementation Engineer"; email="implementation-engineer@autobyteus.local"
cd "$repo" || exit 2
branch=$(git rev-parse --abbrev-ref HEAD)
if [ -n "$(git ls-remote --heads origin "$branch")" ]; then echo "refusing: $branch exists on origin"; exit 3; fi
if [ -n "$(git status --porcelain)" ]; then echo "refusing: the worktree is not clean"; exit 3; fi
tree_before=$(git rev-parse 'HEAD^{tree}')
head_before=$(git rev-parse HEAD)
export GIT_AUTHOR_NAME="$name" GIT_AUTHOR_EMAIL="$email" GIT_COMMITTER_NAME="$name" GIT_COMMITTER_EMAIL="$email"
GIT_SEQUENCE_EDITOR=true git rebase -q "$base" --exec 'git commit -q --amend --no-edit --reset-author' || { echo "rebase failed"; git rebase --abort; exit 1; }
tree_after=$(git rev-parse 'HEAD^{tree}')
echo "== $(basename "$repo") $branch: old head $head_before, new head $(git rev-parse --short HEAD)"
if [ "$tree_before" = "$tree_after" ]; then echo "tree unchanged: $tree_after"; else echo "TREE CHANGED"; exit 1; fi
git log --format='%h %an <%ae> | %cn <%ce> | %s' "$base"..HEAD
