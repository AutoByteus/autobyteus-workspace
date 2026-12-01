# Implementation Handoff — followups-685 (autobyteus-685), Round A

## Upstream Artifact Package

Paths are relative to `<worktree>/tickets/in-progress/followups-685`.

- Upstream review applicability and handoff-rule result: Small / Low, direct implementation. Next: `/api_e2e_engineer`.
- Requirements doc: `requirements-doc.md` (SR-001 Round A: REQ-A1…A4, AC-A1…A5). SR-002 (Round B) is designed and starts after this handoff.
- Investigation notes: `investigation-notes.md`.
- Design spec: `design-spec.md` Round A (A-1…A-4), commit `32d1cfc3de`.
- Solution revision record: `solution-revision-record.md`.
- Design review report: N/A (direct route).

## Current Implementation Summary

- Implementation cycle: `Initial` (Round A).
- Implementation revision record: `implementation-revision-record.md`.
- Current implementation revision ID: `IR-A1`.
- Related solution revision IDs: SR-001.
- Commits on `codex/followups-685`: the Round A commit, which holds this handoff.

## Routing Classification

- Task size: `Small`. Architecture risk: `Low`. Classification confirmed: test code only (AC-A5: no product file in the diff).
- Selected route: `Direct` (API/E2E next).
- Lightweight self-review: `Yes` (below).
- New design impact or escalation trigger: `None`.
  - No case turned out to be a proven product defect.
  - Two product *candidates* are recorded as follow-ups: FU-A2 (Stop's process-table error) and FU-A4 (a peer request right after a peer restart).

## Implementation Trace

| Item | Change | File | Result |
| --- | --- | --- | --- |
| A-1 (REQ-A1) | The Monaco `beforeAll` gets its own hook timeout, `MONACO_COLD_IMPORT_TIMEOUT_MS = 120_000` (no shared constant exists; no global change) | `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts` | Red on base under load ("Hook timed out in 10000ms", load 274–322); green under the same load (38/38, the hook ~45 s) and without burners (38/38) |
| A-2 (REQ-A2) | RC-50: no 30 ms spacing, so ties are forced. The send-order check (`PAGE-55, 54, 53`) is replaced by the node's log sorted by the product's rule (`createdAt`, then message ID); the ties are recorded | `remote-delegation-two-server.e2e.test.ts` | Passes in all four load runs with 40 ties in the own log and 31–32 in the Team list |
| A-3 (REQ-A3) | RC-35 sets up its own remote run. RC-31 records its run as soon as it exists. RC-37 names its precondition. RC-12 wakes the studio coordinator, then asserts its premise (both members run when the busy task starts), and records diagnostics | same file | See `IMP-A3-00`. RC-12's cause was a dependence on earlier cases' timing (71.3 s > the 60 s grace in run 1), proven fixed with a forced idle (run 3) and a natural one (run 4). No wait was lengthened; the load-latency helper is unchanged (no wait proved to be load latency with a measured basis) |
| A-4 (REQ-A4) | PRS-01 waits (`until`, 30 s) for the `assistant` `CALLED:` trace before reading the records. PRS-02's reads after a `receives` (420→426, 436→446) assert the switch marker and segments, written when the switch starts; they are unchanged | `peer-runtime-switch-two-server.e2e.test.ts` | 677's 600 ms reproduction (extended to PRS-02's reply): base PRS-01 fails at line 359, PRS-02 passes; the change passes 2/2 with and without the delay |
| Isolation | Both two-server files' `NodeServer.start` refuse a root under `~/.autobyteus`. Their server environments were already explicit allowlists with their own data root, HOME and database, without inherited `DATABASE_URL`, `ENABLE_*` or keys | both e2e files | Every run under `env -i` |

## Self-Review

- **Product code:** no product file changed (`git diff --stat` lists only the three test files and the ticket).
- **Assertions:** no assertion was weakened.
  - RC-50 now asserts the full order against the node's own log, which is stronger than the first three rows.
  - RC-12 adds a premise assertion.
  - RC-37 adds a named precondition.
- **Wait windows:** no "does not happen" quiet window was touched.
- **Proof edits:** the uncommitted ones were reverted and compared:
  - the 90 s pause before RC-12 (`cmp` with the saved final file);
  - the CLI delay (`git status` clean under `tests/fixtures`).
- **Typecheck:** server PASS at baseline (production 0; tests 971 = baseline).

## Checks Run

| Check | Result | Evidence |
| --- | --- | --- |
| A-1 red, base under load | Hook timed out, 38 skipped | `IMP-A1-01-red-base-under-load.log` |
| A-1 green | 38/38 under load and without burners | `IMP-A1-02-green-load-and-quiet.log` |
| A-4 red, base with the 600 ms delay | PRS-01 fails at :359, PRS-02 passes | `IMP-A4-01-red-base-with-delay.log` |
| A-4 green | 2/2 with the delay, 2/2 without | `IMP-A4-02-green-with-and-without-delay.log` |
| The RC file under load, four runs | 60/62, 62/62, 62/62, 60/62, every failure classified | `IMP-A3-00-classification.md`, `IMP-A3-01` … `IMP-A3-05` |
| `pnpm -C autobyteus-server-ts typecheck` | PASS at baseline | |

## Known Risks

At extreme load (400+ on 10 cores), RC-33 and RC-60 failed once (run 4): FU-A3 and FU-A4. RC-57 failed once at load ~250–300 (run 1): FU-A1. Each has its cause recorded.

## Environment Notes

- **Prerequisites:**
  - `pnpm -C autobyteus-server-ts prepare:shared && pnpm -C autobyteus-server-ts build && pnpm -C autobyteus-server-ts test:integration:prepare`;
  - in the web package, `pnpm prepare:shared-types && npx nuxi prepare`.
- **Run gate:** `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`.
- **Load:** induced with N × `yes > /dev/null` (a throwaway wrapper, not committed). The machine was shared and already at load 100–280.

## API / E2E Still Required

- **AC-A1 … AC-A5 validation.** The whole RC file takes about 20–23 min under load.
- **Optional:** RC-50 with a stalled CLI.
