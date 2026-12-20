# Design Spec · autobyteus-137 · The tracked-imports test gets a bound for its repository scan

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–002, AC-001–004, DEC-001–005). Task autobyteus-137.
- Evidence: investigation-notes.md E1–E9. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md, repository `DESIGN.md`, `TESTING.md` rule 12 and "Machine load" (E5); precedent autobyteus-426 (E7).

## Current-State Read

- The repository case of `tracked-imports.test.ts` spawns the whole-checkout tracked-import scan synchronously and inherits vitest's 5000 ms default; the scan takes 3–11 s (E2–E4), so the case fails on time while its assertion holds.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test file: a constant with its comment and one argument.
- **architectural_risk: Low.** No product code, no build input (DEC-004), assertions unchanged.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1, E8 | the test file | Two cases; only the repository case is heavy | Bound that case only |
| E2–E4, E9 | runs, profile | 3–11 s alone; suite figure in E9 | Value (DEC-003) |
| E5 | TESTING.md | A heavy test owns its timeout | No rule change |
| E6 | TESTING.md, release job | The checker is a build input | Not a checker change (DEC-002) |
| E7 | agent-provider-composition-boundaries.test.ts:7–9 | Same failure, same fix, named constant with reason | Follow the pattern |

## Data Contract

- None. Persisted data: **Not Affected**.

## Intended Change

In `S/tests/architecture/others/tracked-imports.test.ts`:

1. After `runCheck` (:17), add:

   ```ts
   // The repository case scans every tracked source file of the checkout synchronously (about 3–11 s alone, growing
   // with the repository and the machine's load), past vitest's default 5 s; the bound is the work's, not a timing
   // assertion.
   const REPOSITORY_SCAN_TIMEOUT_MS = 60_000;
   ```

2. The repository case (:25–29) takes it as `it`'s third argument, as E7's scans do:

   ```ts
   it("finds no tracked code importing an untracked file in this repository", () => {
     …unchanged body…
   }, REPOSITORY_SCAN_TIMEOUT_MS);
   ```

3. Nothing else: the control case keeps the default timeout (E8).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/tests/architecture/others/tracked-imports.test.ts` | Constant with comment; third argument of the repository case | REQ-001, REQ-002 |

Deliberately left alone (Keep): the checker script (DEC-002); `vitest.config.ts`; the control case.

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-001: `pnpm test:unit` → the file → case 1 → `spawnSync(python3 … --only tracked-imports)` → assertions; only the time vitest allows changes. A scan that finishes past 60 s still fails the case. The bound does not stop a scan that never finishes: `spawnSync` blocks the event loop, so vitest reports the timeout only after the child returns (ARCH-REV-001 AR-001, SR-003).
- UC-002: unchanged.

## Task Design Health Assessment (Mandatory)

- Change posture: test-harness fix. Root cause: a correct, heavy, synchronous scan under a default bound meant for small units (E4, E5). No production refactor needed.

## Spines

- Unchanged.

## Ownership Map

- The test owns its bound (TESTING.md rule 12); the checker owns the scan.

## Ownership Overlap Check (Principle 10)

- One pass: the bound is local to this file, as E7's is local to its file; no shared timeout helper exists for whole-repository scans (`S/tests/helpers/os-latency-under-load.ts` covers OS file events and watcher-running servers, a different cause). Nothing overlaps.

## Existing Capability / Subsystem Reuse Check

- Reused E7's pattern (named constant, reason comment, third `it` argument). A shared constant across the two files was considered: the two bounds size different work (2 s source scan vs 3–11 s checkout scan), so each file keeps its own.

## Dependency Rules

- None change.

## Interface Boundary Mapping / Check

- None.

## Empty Indirection Check (Principle 8)

- No new layer.

## Folder Boundary Check

- No import changes.

## Legacy Removal Policy / Removal Plan (Mandatory)

- Nothing to remove.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Faster checker (`scripts/**`) | A build input that also runs in the release metadata job (E6); the failure is the test's bound (E5); a later speed-up stays possible (DEC-002) |
| Raise vitest's global `testTimeout` | Loosens every other test's bound to cover one heavy case |
| Skip or gate the repository case | Drops the guarantee from every suite run |
| Run the scan asynchronously | Elapsed time is the same; the bound is still needed |

## Change / Refactor Sequence

1. The change, one commit.
2. AC-001 diff; AC-002 three runs alone with durations; AC-004 negative control (bound below the duration, not committed); AC-003 the whole unit suite with the case's duration (one heavy run at a time, TESTING.md "Machine load").

## DESIGN.md Rule 12 Obligations

- Not triggered: a server test file only (DEC-004).

## Key Tradeoffs / Risks

- A generous bound lets a much slower scan pass silently; the case asserts correctness, not speed, and a later checker speed-up can be judged on its own.

## Design Walk (Mandatory)

- UC-001: the base suite's case duration (E9) and the alone durations (E3) are well below 60 s; the case passes; a 1 ms bound fails it (AC-004).

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- `pnpm test:unit` is a heavy run: check `uptime` and other heavy runs first; one at a time.
- No user nodes or real data; no release, publish, version or tag (release hold for #882). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
