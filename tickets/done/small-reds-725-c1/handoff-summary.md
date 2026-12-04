# Handoff Summary — small-reds-725-c1 (autobyteus-725 C1, phase C-2: one idle policy for delegated runs and delegated Team runs)

## Summary Meta

- Ticket: `small-reds-725-c1` (Project Task `autobyteus-725`, item C1 = 709). It is phase C-2 of Round C and closes it: Round C's test-only tree was delivered on 2026-12-03 (`tickets/done/small-reds-725-round-c/`), Rounds A, B and D are `tickets/done/small-reds-725/`, `tickets/done/small-reds-725-round-b/` and `tickets/done/small-reds-725-round-d/`.
- Date: `2026-12-04`
- Classification: `task_size: Medium`, `architectural_risk: High` (DEC-C4). Route: architecture review ARCH-REV-001 `Pass` (9.6/10) → implementation IR-001 → source review CRR-001 `Pass` (average 9.5) → API/E2E API-REV-001 `Pass` (94.2%) → test-code review CRR-002 `Not Applicable` (API/E2E changed no test code) → delivery DR-001.
- Build approval: the founder's word on C1 was yes, by the PM in his name (DEC-C5).
- **Release: beta soak only, not the stable unless the founder says so (DEC-C5). No release was made or asked for.** `release-notes.md` is ready for the beta.
- Current Status: `Verified from evidence / finalized on personal; no release`. Merge `609abf3317` (`cfd111ac9a..609abf3317`, `--no-ff`, 2026-12-04). Record copy: `autobyteus-delivery-records/small-reds-725-c1-idle-policy-20261204/`. Details in `release-deployment-report.md`.
- Branch: `codex/small-reds-725-c1`, base `origin/personal` @ `cfd111ac9a` (beta.10's record), which had not moved. Commits: `10ac5c086b` (the change), `5b96dca716` (API/E2E), then the reviewer's documents and delivery's.

## Delivery Summary

- **One idle policy** for a delegated run and a delegated Team run, in one class, `TaskExecutionIdleShutdownSchedule` (`src/agent-collaboration/execution/task/`); the two owners only map their events to it and answer each fire. Before, each owner wrote its own reading of "which signal arms the timer", and the agent's task-end re-arm worked only through an incidental path (quiet after quiet re-armed on every backend event; 701 IMP-11).
- **The rules (DEC-C1):** a status change into `idle`, `offline` or `error` arms (per agent: the run, or each Team member by run ID); a second quiet status from the same agent changes nothing; `running` or `initializing` cancels; a background task's end arms (AC-004: one grace period after it); a fire that finds the run or Team not quiet arms one more grace period, unless a signal armed or cancelled meanwhile; a fire whose shutdown was attempted and failed, or found no live run, arms nothing.
- **`RootTeamRun.shutDownIfQuiet()` now answers with an outcome** (`shut_down`, `not_quiet`, `not_applicable`, `failed`) instead of a boolean that meant both "not quiet" and "stop not accepted". Its only caller is the Team's idle owner (searched in `src`, `tests` and the web: one test fake, already fixed).
- **Code, 4 product files** (`git diff cfd111ac9a HEAD -- autobyteus-server-ts/src`: 4 files, +146/−66 lines): the schedule, the two owners, `root-team-run.ts`.
- **Tests (4 files, +182/−59 lines):** Round C's rule files, whose four `it.fails` cases are plain `it` again and which gain cases (a signal during the fire, `failed`, a rejected fire, a closed gate, `not_applicable`, a restored run's watch, a disposed schedule); the projection test's Team fake answers `"not_quiet"`; and `mixed-task-delegation-approval-and-team.e2e.test.ts` UC-003, whose conversation read used a query that 688 Part B removed (FU-C1-001, fixed under DEC-C9 with 688's own pattern; assertions unchanged).
- **Docs (delivery):** `agent_team_execution.md` and one sentence of `antigravity_cli_runtime.md` describe the policy (`docs-sync-report.md`).

## Verification Summary

- Verified from evidence by delivery, with my own checks on the committed tree. No user check is needed: every critical criterion is directly proven by unit, scripted, live and two-server runs.
- Key evidence (under `evidence/`):
  - Red first: `unit/IMP-C1-01` (on the base's code: `4 failed | 12 passed`, `expected [ 1600 ] to deeply equal [ 1000 ]` and `expected [] to deeply equal [ 2000 ]`, each twice) then green: `api/API-01` `3 files, 29 passed (29)` on the commit; `unit/IMP-C1-04` `173 files, 1215 passed` (the unit folders `standalone-agent-run-root`, `agent-team-execution`, `agent-collaboration`, `remote-collaboration` and `tests/architecture`).
  - AC-004 on agents and Teams, scripted: `api/API-02` (`task-copy-idle-lifetime`, Agent, Team and Org roots): quiet shutdown 60 025 / 60 029 / 60 037 ms; an Agent copy's and a Team copy's shutdown after a task's end 60 122 to 60 135 ms.
  - AC-004 live: AGY `taskEndToOfflineMs` 60 286 (`live/IMP-C1-09`; run 1 hung on a follow-up turn, FU-C1-002, not C1); Claude's quiet to offline 60 572 ms (`api/API-03`, 701's gate).
  - A delegated Team idles out as a whole: `api/API-04` (702 UC-003, live Claude) `quietToOfflineMs` 61 042 (member spread 524 ms) and 60 629 (spread 0); it wakes through its coordinator in 4.2 s; `live/IMP-C1-12` the same, 61 345 and 60 630.
  - RC-12 and the remote idle path: `api/API-05` the whole two-server file `61 passed (61)`; `RC-12 … 151610ms`; started at load 31.09 (the band where it failed before); the first pass in that band. **This is evidence for rule 3, not proof**: the schedule logs no re-arms (DEC-C8).
  - 702's `mixed-task-delegation` live Claude `2 passed | 4 skipped` (UC-001 and UC-004; the Codex and DeepSeek variants need other logins) (`live/IMP-C1-10`).
- Delivery's own checks (head `5b96dca716`'s tree; the reviewer's and delivery's documents after it change no code): server typecheck `production errors: 0; test-file errors: 925 in 291 files (baseline 925 in 291)` and web typecheck `85 in 35 (baseline 85 in 35)` (`evidence/delivery/dr001-typecheck-*.log`); the two rule files, the owner test, the projection test and `tests/architecture`: `19 files, 105 passed (105)`; no `it.fails` left in the rule files; the search for every user and fake of `shutDownIfQuiet`, `TaskExecutionIdleShutdownSchedule`, `DelegatedRunIdleShutdown` and `DelegatedTeamIdleShutdown` by name: nothing else.
- Judged by file times: every changed `src` file was last written at 10:20:38 or earlier, before the implementation's unit-folder run (10:26) and every live run after it, so those runs belong to the committed code; the one later edit (UC-003, 11:00:30) was followed by its rerun (11:00:40) and the typecheck (11:03).
- Final confidence 94.2% (API-REV-001), no category below 90%; the gap to 95% is that rule 3's firing is not observed directly (no log) and RC-12 was run once in the band. Delivery accepts it for a beta soak.
- Accepted unverified risks (`DEC-*`): rule 3 observed in one run only (DEC-C8); the earlier-shutdown behavior below (accepted in the design's Risks).

## Residual Risks For The User

- **A delegated agent may shut down earlier than before** where an event that changed nothing used to restart its countdown while it sat idle (accepted in the design). It is never shut down while it works, waits for approval or holds a running background task (guards unchanged).
- **Rule 3 is observed only through RC-12 passing once at moderate load**, with no direct log of a re-arm. The beta soak is the further evidence (DEC-C5).
- **`root-team-run.ts` sits at exactly 500 effective lines** (the size guard passes). The next change to that file must move something out first.
- **A failure-worded log line at idle shutdown** (`TOOL_LIST_UPDATE_APPLY_FAILED … Claude run MCP admission is closed`) appears in live Claude runs. Delivery checked the base: it is in 702's evidence from before C1 (four runs), so it is not C1's (FU-C1-004).
- **AGY gate run 1 hung** on a follow-up turn while a background step ran; the rerun passed and the code reviewer read C1 as not the cause (FU-C1-002).
- The live runs used the vault's Anthropic key and the host AGY login, which added two delegated AGY conversations to the user's agy history.

## Follow-ups

`follow-ups.md`: FU-C1-001 (urgent, placed and fixed in C1 under DEC-C9; nothing goes to D8), FU-C1-002 (AGY follow-up turn hang; the AGY runtime owner; not urgent), FU-C1-003 (**the founder's one `TESTING.md` question is due; five proposals wait**, with their locations), FU-C1-004 (the MCP admission line; the Claude runtime owner; not urgent). Round C's FU-002 is closed. The Solution Designer sends them.

## Release

- No release. Not asked for; RELEASE.md's default is no release; the code reviewer and API/E2E both recorded "beta soak only, on the founder's word". `release-notes.md` (user-facing, small) is kept for the beta that includes the change.
