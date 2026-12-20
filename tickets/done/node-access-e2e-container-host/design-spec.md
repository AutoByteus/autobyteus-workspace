# Design Spec · autobyteus-142 · The node-access end-to-end suite runs a computer's node on any host

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–004, AC-001–005, DEC-001–003). Evidence: investigation-notes.md E1–E10. Design: SR-002, 2026-12-20 UTC, Solution Designer.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test file (a `vi.mock` line and a 4-line comment), one doc comment.
- **architectural_risk: Low.** No production code path changes; the contract and the admission rule are untouched; the mutation check shows the suite gains detection (E7).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Intended Change

1. `S/tests/e2e/node-access/node-access-model.e2e.test.ts`, after the import of `../helpers/studio-runtime-test-server.js` (`:31–33`), add:

   ```ts
   // The node under test is a node on a computer, not in a container, wherever the suite runs: NA-3's network admission is
   // what this suite checks. In a container a node admits every arrival (NA-4), which `tests/unit/node-access/
   // network-admission.test.ts` ("NA-4 …") and the container branch of `studio-server-http-contract.integration.test.ts`
   // cover; reading the real `/.dockerenv` here made NAS-07, NAS-11 and NAS-29 fail on every container host (autobyteus-142).
   vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));
   ```

   (`vi` is already imported, `:20`; vitest hoists `vi.mock`.)
2. `S/src/server-addressing/runs-in-container.ts`, the doc comment's second sentence `Read once per process. It decides only the loopback hint, never a request.` becomes:

   ```ts
    * Read once per process. It decides requests too: in a container, network admission admits every arrival (the node access
    * model's NA-4; `NodeNetworkService.readAdmissionFacts`), and it also shapes the node's network facts, the loopback
    * peer-address hint, the access-code address, the private-network role and which extensions are available.
   ```

- The exact trial diff is in `evidence/SD-01-trial.log`.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/tests/e2e/node-access/node-access-model.e2e.test.ts` | `vi.mock` line and comment | REQ-001, REQ-002 |
| `S/src/server-addressing/runs-in-container.ts` | Doc comment | REQ-004 |

Keep: `network-admission.ts`, NA-4, every production path, the other suites, TESTING.md.

## Ownership, Dependencies, Boundaries

- No production ownership or dependency changes; the cycle check is unaffected (a test file; a comment). The suite already imports from `src/`; the mock targets the one owner of the fact (E3).

## Legacy Removal / Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| A production seam to inject admission facts | A production change for a test (Task constraint; rule 11) |
| A fake `/.dockerenv` | Cannot remove the real one on a container host |
| Branch the suite on the fact | Keeps the suite blind to refusal regressions on this team's hosts |
| TESTING.md note only (the Task's fallback) | Not needed: the fact can be pinned |

## Change / Refactor Sequence

1. One commit: both edits.
2. AC-001 (clean and inherited environment), AC-002 mutation (restore after), AC-003 suites, AC-004 emitted JS and typecheck, AC-005 (record E8's reason when no computer host).

## Design Walk (Mandatory)

- UC-001: 23/23 on this container host; the mutation fails the 3 scenarios (measured, SD-01). UC-002: the pinned value is a computer's own (E8). UC-003: NA-4's unit test and the HTTP contract's container branch pass (SD-01). UC-004: comment only.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). The clean-environment command is in the suite's header. Restore `network-admission.ts` after the mutation and show `git diff` of it empty.
- No user nodes or real data; no release, tag or publish. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`. Never commit `dist/`.
