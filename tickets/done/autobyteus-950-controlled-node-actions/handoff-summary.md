# Handoff Summary — autobyteus-950

`task_size` Large · `architectural_risk` High · route Reviewed.

## State

**Delivered:** merged into `origin/personal` as `62dad33f8e` and pushed; ticket branch and worktree removed; the user's checkout fast-forwarded with its uncommitted work unchanged. The hold on the commit author address was decided by the Solution Designer (DEC-009). Nothing is released.

## What The Change Does

- A computer you control now has **Open** and **Remove** however you paired and added it, and is no longer called a teammate's.
- Shared folders and extensions work between two computers of yours that were paired by request (the Nodes page corrects the pair record when it reads the node).
- A paired node has a **Control** button for its access code.
- The Nodes page is one row per node in columns, with a note only when something needs attention or was just done.

## Branch

| Commit | What |
| --- | --- |
| `fc0c348b73` | Validated candidate (was `a695a2cda1`; last source commit `81040df483`, was `60bd785259`; `8b95bad6f4`, was `d20860b19c`, adds one test case) |
| `da88adad73` | Merge of `origin/personal` `7dfee81983` (autobyteus-69 and `1.5.21-beta.10`) |
| `3246f12687`, `21c3b39b63` | Delivery docs sync, release notes and reports |
| `9af4845e3b` | Solution Designer's SR-005 (DEC-008, DEC-009) |

- Branch `codex/autobyteus-950-controlled-node-actions`. Commit hashes changed on 2026-12-25 with the identity rewrite; content did not. Old-to-new table: `delivery-revision-record.md`, DR-002. The ticket's other reports cite the old hashes.
- Merge conflict: `docs/design-cases.md` only. Both "Case 70" kept; this ticket's is now **Case 71** (`design-spec.md` line 221 follows).
- After the merge: web and server type checks at their baselines, generated code, licensing, file hygiene, test catalog and module cycles all pass. No test had to be rerun.

## Verification

Evidence judged **Sufficient**: every acceptance criterion (AC-001 to 017, QR-001 to 003) is proven by cases I followed to their files. Final validation confidence 94.7% (target 95%); the only score under 95% is durable coverage, held there by a Docker probe that an earlier ticket broke (FU-009). Table in `release-deployment-report.md`.

## Tell The User As It Is

- **Unpair of a node that is switched off** removes this node's record only; the other node keeps its own until the two are paired again. It behaved this way before the ticket. AC-005 now says so (DEC-008).
- **Not run:** Windows, Mac Intel and Linux packaged apps; two physical computers (the other nodes were instances on this Mac); a real screen reader. Private-network account names, and pairs made before node keys, are covered by tests only.

## Follow-ups (`follow-ups.md`; all older than this change)

- To send when the ticket leaves the team, none urgent: FU-001, FU-003, FU-005, FU-006, FU-007, FU-008.
- Already sent, urgent: FU-004 (conversation-order gate fails on the base), FU-009 (Docker address probe fails on the base).
- Done inside the ticket: FU-002.

## Release

**No release** (the user's word is required). Release notes for the next beta: `release-notes.md`. To get the correction of a pair record, both computers need the new version, then Nodes is opened once on the controlling computer.

## Commit Author Address (decided, DEC-009)

- The unpushed commits carried this computer's network name in the author and committer address. All 22 now have `delivery-engineer@localhost` as author and committer; trees, messages and dates are identical.
- Decided by the Solution Designer within the Task's limit, not by the user (he had not answered; the Solution Designer told him).
- Still the user's decision: the git identity this computer should use for later commits, and the commits already published (12,950 on `origin/personal` carry such an address).
