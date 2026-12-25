# Handoff Summary — autobyteus-950

`task_size` Large · `architectural_risk` High · route Reviewed.

## State

**Ready to merge; blocked on one decision of the user: the author address on the branch's commits.** Nothing is pushed, merged or released.

## What The Change Does

- A computer you control now has **Open** and **Remove** however you paired and added it, and is no longer called a teammate's.
- Shared folders and extensions work between two computers of yours that were paired by request (the Nodes page corrects the pair record when it reads the node).
- A paired node has a **Control** button for its access code.
- The Nodes page is one row per node in columns, with a note only when something needs attention or was just done.

## Branch

| Commit | What |
| --- | --- |
| `a695a2cda1` | Validated candidate (last source commit `60bd785259`; `d20860b19c` adds one test case) |
| `2b93441f90` | Merge of `origin/personal` `7dfee81983` (autobyteus-69 and `1.5.21-beta.10`) |
| `65ee0069ee` | Delivery docs sync and release notes |
| (later) | Delivery reports |

- Branch `codex/autobyteus-950-controlled-node-actions`, not on the remote.
- Merge conflict: `docs/design-cases.md` only. Both "Case 70" kept; this ticket's is now **Case 71** (`design-spec.md` line 221 follows).
- After the merge: web and server type checks at their baselines, generated code, licensing, file hygiene, test catalog and module cycles all pass. No test had to be rerun.

## Verification

Evidence judged **Sufficient**: every acceptance criterion (AC-001 to 017, QR-001 to 003) is proven by cases I followed to their files. Final validation confidence 94.7% (target 95%); the only score under 95% is durable coverage, held there by a Docker probe that an earlier ticket broke (FU-009). Table in `release-deployment-report.md`.

## Tell The User As It Is

- **Unpair of a node that is switched off** removes this node's record only; the other node keeps its own until the two are paired again. AC-005's words "both records are gone" do not fit this one case. UC-005's alternative flow, AC-013 and the approved screen text do describe it, and it behaved this way before the ticket.
- **Not run:** Windows, Mac Intel and Linux packaged apps; two physical computers (the other nodes were instances on this Mac); a real screen reader. Private-network account names, and pairs made before node keys, are covered by tests only.

## Follow-ups (`follow-ups.md`; all older than this change)

- To send when the ticket leaves the team, none urgent: FU-001, FU-003, FU-005, FU-006, FU-007, FU-008.
- Already sent, urgent: FU-004 (conversation-order gate fails on the base), FU-009 (Docker address probe fails on the base).
- Done inside the ticket: FU-002.

## Release

**No release** (the user's word is required). Release notes for the next beta: `release-notes.md`. To get the correction of a pair record, both computers need the new version, then Nodes is opened once on the controlling computer.

## The Decision That Holds The Push

- 16 of the 18 commits made before delivery carry this computer's network name in the author address, 3 of them with the Tailscale network's name. All unpushed. QR-002 keeps computer names out of the repository. No computer name is in the text of a commit or a file.
- **The name is already public:** 12,950 commits on `origin/personal` carry such an address, 158 of them since 2026-12-24. Changing this branch stops it adding more; it does not remove the name from the repository.
- Asked: change the author on these unpushed commits to `delivery-engineer@localhost` (content unchanged), use a name and email the user gives, or push as they are.
- If changed: the commit hashes change, and the old-to-new mapping is recorded, because the ticket's reports cite `a695a2cda1`, `60bd785259` and `d20860b19c`.
