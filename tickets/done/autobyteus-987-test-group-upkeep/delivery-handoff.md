# Handoff to delivery: autobyteus-987

- **Request:** finish the delivery of autobyteus-987. The superrepo part is already merged; the skill changes in `autobyteus-agents` are not. No change to the software is left and no release is wanted.
- **Requested by:** Ryan, 2026-12-28, in the Solution Designer's conversation: "So you can send this ticket to the delivery engineer to finalize, right?" The Task was delegated by the Project Task Manager, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`.
- **Route:** `Release Requested` is the closest handoff rule (merged work, nothing to design). Ryan named the delivery engineer himself.
- **Size and risk:** `Medium`, `Low`. Requirements approved by Ryan, 2026-12-28.

## State now (checked 2026-12-28, 14:27)

| Repository | State | Worktree |
| --- | --- | --- |
| Superrepo, target `personal` | **Merged and pushed** by the Solution Designer: `f706355d00`, before it `c6f7f8ce80`. Ticket archived in `tickets/done/autobyteus-987-test-group-upkeep/`. | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep`, branch `finalize/autobyteus-987-test-group-upkeep`; ticket branch `codex/autobyteus-987-test-group-upkeep` is local only |
| `autobyteus-agents` (public), target `main` | **Not merged.** Pull request [#246](https://github.com/AutoByteus/autobyteus-agents/pull/246), head `0bdaa7168741960a07600c0c1db456b50ef7d03b`, 0 behind `main`, mergeable, `BLOCKED`, `REVIEW_REQUIRED`. 10 files, text only. | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-agents-987-test-group-upkeep`, branch `codex/autobyteus-987-test-group-upkeep`, pushed |

## What is left

1. **Merge PR #246.**
   - It needs an approving review. Its author is `ryan-zheng-teki`, the active `gh` login, so that account cannot approve it. A plain `gh pr merge` was refused; I did not use `--admin`.
   - I asked Ryan whether I may merge with his admin rights. He answered with the sentence quoted above. **That is not an explicit yes to the admin merge.** Decide by your own standing rules, and ask him if they do not cover this.
   - For that decision: the team's code review and the Agent Package Creator Team both covered these texts. Fresh agents tried only the implementation engineer's new texts, not those of the API/E2E engineer and the code reviewer.
   - `gitleaks` on these commits found nothing.
2. **Update the main checkout** `/Users/normy/autobyteus_org/autobyteus-agents` with a fast-forward. It is clean on `main`. Running teams read their skills there, so never edit it.
3. **Ryan's superrepo checkout** `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` was far behind and held uncommitted edits by others. I left it alone.
4. **Cleanup, only after the merge of #246:** both worktrees, the local branches `codex/...987...` and `finalize/...987...` in both repositories, the remote branch in `autobyteus-agents`, and the git config `branch.codex/autobyteus-987-test-group-upkeep.packageAnalysis` in `autobyteus-agents`. The git-ignored `tickets/in-progress/se-test-group-upkeep-987/` there has copies in this ticket's `evidence/` (`role-texts-*.md`).
5. **This file and your own records** are not committed yet; `personal` holds the ticket folder without them.

Five untracked `dist/` folders in the superrepo worktree are build output: never commit them.

## Stays with the Solution Designer

- The follow-ups in `follow-ups.md`: I send them to the Project Task Manager once your result is back.
- My scratch files under `/tmp/987*` and `/tmp/ab987-logs`.
- Three proposed extra lessons for `TESTING.md`. **Ryan has not decided; do not add them.**

## Evidence

- Code review: Pass in round 3 (`code-review-report.md`, `code-review-revision-record.md`). Its one Low finding, CR-008, was fixed afterwards as listed, in `06e428a09a`.
- Moved tests ran before and after with the same results; exceptions and what was only loaded: `implementation-handoff.md`, `evidence/`.
- Gates on the merged state: catalog check OK, module cycles exit 0, licensing consistent, artifact hygiene 0, secret gate PASS. Typechecks equal their baselines: server 712 errors, web 84 (web last run at `9264bb0a51`).
- Known failures that are also on the base: FU-002, FU-004, FU-006. FU-007 fails now and then.
- Accepted: AC-003 is not met as written (DEC-014, `requirements-doc.md`).
- For other tickets: a branch that adds tests to an old folder gets a failing `pnpm check:test-catalog` after merging `personal`.

## Expected result

`Delivery Completed` to `/solution_designer`, with the merge commit of #246, the state of the main checkout, and what was cleaned up. If the merge has to wait for Ryan, say so and keep the worktrees.
