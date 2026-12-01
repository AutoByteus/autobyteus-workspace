# API/E2E Coverage Investigation

## Package

- Ticket: autobyteus-681 (response-blocks-681). Worktree `autobyteus-worktrees/response-blocks-681`, branch
  `codex/response-blocks-681`, base `1131b41003`, head `c00f45d3e8` (IR-002).
- Upstream: requirements and design SR-002 (REQ-001…004, AC-001…005, DEC-001…005; S-1…S-6), IR-002.
- Route: Medium / Low, direct. A Pass goes to `/delivery_engineer`.
- Working root: `/tmp/api681` (mine).
- **Server isolation (design S-5):** every server is started under `env -i` with an explicit allowlist, and never on data
  under `~/.autobyteus`. The probe's backend has its own allowlist and refuses that data and inherited `ENABLE_*` /
  `*_API_KEY`. The probe itself runs under `env -i`.

## Existing Coverage Found

| Area | Existing coverage | Gap |
| --- | --- | --- |
| C-1 (one-call blocks at a live member load) | unit specs (reconciliation, member loader, Team and Org); probe RB-002 (Team, desktop live load, phone, direct open), before and after | **an Org member rendered** (only at the loader level) |
| C-2 (load mid-turn) | unit specs; probe RB-003 (standalone: the stream snapshot replays the open turn, so no difference) | none |
| C-3 (input after output) | unit specs (`userMessageProjection`); RB-002 direct open and phone | none |
| Tool decisions at a live load (REQ-004, W-3) | reconciliation specs (TASK-03, TASK-04, 609 D-D2) | **a pending approval rendered at a live member load**, and its approval through the UI |
| 674 and 677 rows | web specs | suites |

## Coverage Plan

| Criteria | Case | Durable? |
| --- | --- | --- |
| AC-001, AC-003, AC-005 (Team) | RB-002, branch and base | existing |
| AC-002, AC-003 (standalone) | RB-003 | existing |
| AC-001, AC-003 (Org) | **RB-004**: an Org of two agents; the reader reads 130 notes in one turn with text between batches while the desktop has the Org open on its planner; the reader opened (a live member load), on the phone, released, reopened | new, in `response-blocks-probe.mjs` |
| AC-001, REQ-004 (W-3) | **RB-005**: a Team with approvals on; the worker's call waits for approval while the desktop has the Team open on its lead; the worker opened, the pending call inside the block with its enabled Approve; approved there | new |
| DEC-004 | RB-001 | existing |
| AC-004 | the web suite, both typechecks, guards, audit | — |
| Old vs new | the same probe (branch's file) on a fresh clone of the base `1131b41003` | — |

## Fresh-start build rule

No changed path is a build input (web services, types, a spec, docs, and one server comment).
