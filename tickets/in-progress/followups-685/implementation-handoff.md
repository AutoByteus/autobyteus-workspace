# Implementation Handoff — followups-685 (autobyteus-685)

The newest round comes first. Round A (IR-A1) was handed to API/E2E earlier; its section follows unchanged.

# Round B (IR-B1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Medium / Low, direct. Next: `/api_e2e_engineer`.
- **Requirements doc:** `requirements-doc.md`, Round B: REQ-B1…B4 and AC-B1…B5.
  - SR-002 designed B-1 and B-2.
  - SR-005 decided B-3 (the defect) and B-4 (§5.3).
- **Design spec:** `design-spec.md`, Round B (B-1…B-4). Commits `bb75067eb2` and `c49e1ffd72`.
- **Trace notes and the §5.3 coverage map:** `evidence/implementation/IMP-B1-00-trace-notes.md`.

## Current Implementation Summary

- Implementation cycle: `Initial` (Round B). Revision `IR-B1`. Solution revisions SR-002 and SR-005.
- The only product change is B-3: one loop in `agent-org-run-service.ts`. Everything else is test code and one test helper.

## Routing Classification

- Task size: `Medium`. Architecture risk: `Low`. Confirmed.
- Selected route: `Direct`.
- New design impact or escalation trigger: `None` open. The two Round B findings went to the Solution Designer and are decided (SR-005).

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| B-1 (REQ-B1) | Each expectation that changed cites CM-3, the Collaboration Model rule that settles it: the Org's delegating run is the `/manager` unit run; an Org's direct agents are runs of their own (their run-id surfaces answer as the Org's route does, while a Team member still gets nothing); and in an Org, `/helper` is another unit run ("not one of your task agents…"). §5.3's two direct reads follow CM-3 too | `project-change-feed`, `owner-scoped-member-file-changes`, `task-existing-copy-assignment`, `collaboration-contract-stories` (e2e) | The causes of all five journeys are traced in `IMP-B1-00`. All five files pass in full (22 passed, 2 skipped as before; `IMP-B1-03`) |
| B-3 (REQ-B3) | `AgentOrgRunService.deleteStoredRun` also calls `deleteAdHocTasksDelegatedFrom(unit)` for each deleted unit run, in the loop that already reports them to the episodic catalog. It stays best effort | `src/agent-org-execution/services/agent-org-run-service.ts`; spec `tests/unit/projects/ad-hoc-tasks.test.ts` (two cases with the real task service) | Red without the fix (`IMP-B3-01`). Green with it: the units' Tasks go, an outside run's stays, a failed cleanup is logged and the delete succeeds. The "Agent Org root" journey passes unchanged (`IMP-B3-02`) |
| B-4 (REQ-B4) | §5.3 drives its steps as before but compares nothing with `contract-states.json` (`runStory(…, { compareModel: false })`). Each O step asserts its result, refusal, receiver header and, for O5 and O8, the Task's delegating run, citing CM-2…CM-5. The S and U stories keep the model comparison | `collaboration-contract-stories.e2e.test.ts` | Passes (`IMP-B4-01`). A negative control proves the direct assertions run (`IMP-B4-02`). The map from each step to the CM-3 Org journey that covers it is in `IMP-B1-00` |
| B-2 (REQ-B2) | A new helper, `tests/helpers/live-claude-home.ts` (`startLiveClaudeHome`, `liveClaudeTestVault`): a throwaway HOME and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` and `initializeLiveServerVault()`; it restores the variables and removes the folder. The three suites gate on `RUN_CLAUDE_E2E=1` plus a test vault. The SDK client's cancel-queued case uses api-key instead of `cli`, the CLI's own sign-in. The backend-factory builder gets what production supplies: `nativeCommandProcessScope` from `new NativeCommandShutdown().scope` (closed in teardown), plus the `createForExecution` dispositions of a host without a credential proxy, a node that is not relayed, and remote collaboration off (`integrationRunAccess: null`, `providerRelayAccess: null`, `OFF_DISCOVERY`). No production parameter was added | the three suites and the helper; `typecheck-baseline.json` (the factory suite's two fixed type errors: 971 → 969) | On the vault with haiku: the session manager passes 9/9, the SDK client 5/5 (both CLIs) and the backend factory 8/8 (`IMP-B2-01`). Without the gate, or with no vault, every live case skips (`IMP-B2-02`). `~/.claude` (names and modification times only): no new, removed or changed entry from the suites; only this agent's own session files changed (`IMP-B2-03`). No suite is retired: each covers a different layer |

## Checks Run

- Server typecheck: PASS (production 0; tests 969 = the new baseline).
- `pnpm -C autobyteus-server-ts test:unit`: 9381 passed. `tracked-imports` failed only while the new helper was untracked; it passes 2/2 staged.
- The five projects e2e files in full: 22 passed, 2 skipped.
- The three live Claude suites: 22/22 on the vault.

## Lessons for the project rule files (for the founder; nothing was changed)

- **TESTING.md § "Claude Code (`claude`)"** names only a built-server example. An in-process suite can now use `autobyteus-server-ts/tests/helpers/live-claude-home.ts`; the section could name it.
- **TESTING.md** could say a contract fixture generated from a ticket's executable model is frozen evidence. When the canonical model moves on (here CM-3), a story leaves the fixture and asserts the product directly, with a map to the journeys that cover it. It should not keep comparing against the frozen model.

# Round A (IR-A1)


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
