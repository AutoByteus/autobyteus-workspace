# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: round 2 (`CRR-002`), a targeted delta review of IR-002. The round-1 report (`CRR-001`, Fail, CR-001..CR-004) is at commit `feb098e3c2`. Every section that this delta does not touch carries that report's evidence forward unchanged.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004 basis; REQ-006, QR-003 for this round)
- Investigation Notes Reviewed As Context: `investigation-notes.md` ("Terminal close probe", SR-006)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006 (stop rule with SIGHUP, "Output never ends a stop", "Terminal close", `development-process-lifetime.ts` in scope)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001..FU-003), `DESIGN.md` new anti-pattern case (SR-006)
- Relevant Solution Revision IDs: `SR-006`
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-004 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-004`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-002, Checks Run IMP-13..IMP-25)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-002`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence: the code delta is `git diff 70ff73b05e 9214f64a94`.
  - Source: five devkit files, all in the stop rule and the R1 type: `start.ts`, `standalone-development-session.ts`, `development-process-lifetime.ts`, `autobyteus-engine-controller.ts`, `autobyteus-engine-runner.ts`, plus `autobyteus-installation.ts` (one type line).
  - Tests and helpers: `autobyteus-cli-engine.test.mjs`, `autobyteus-engine.test.mjs`, `application-devkit.test.mjs` (comment), `fake-autobyteus.mjs`, new `pty-terminal.py`, new `terminal-window.mjs`, and one server integration test.
  - Everything stays within the files and behavior of CR-001..CR-004 and SR-006. No shared interface or data shape changed (R1..R4 unchanged; `EngineKind` replaces an identical literal union). The release script, workflow, locator rules, packages and docs are untouched since round 1.
- Trigger: implementation rework IR-002 for CRR-001
- Prior Review Round Reviewed: round 1, `CRR-001` (commit `feb098e3c2`)
- Latest Authoritative Round: 2

## Routing Classification Review

- Task size: `Large`; Architectural risk: `High`; route `Implementation Review`; independent source review required: `Yes`. Confirmed again, since the delta changes neither.

## Review Scope

- Changed implementation and behavior reviewed: the stop-rule budget order (CR-001); terminal close and output errors (CR-003 / SR-006); the server test for the Team-scope rejection (CR-002); the single `EngineKind` (CR-004); the new tests and terminal harness; FU-003.
- Files / areas reviewed: those listed in Review Scope Evidence, plus `studio-development-session.ts` (the third caller of `waitForDevelopmentShutdown`).
- Explicit exclusions: unchanged areas from round 1 (release script, workflow, locator, packages, docs), whose round-1 evidence stands. I reran nothing: IMP-13..IMP-25 ran on `9214f64a94` / `f14b24d1da` and exercise exactly this delta, and no code changed after them (`git diff --name-only 9214f64a94 16630f0e18` lists only ticket documents and evidence).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: `Yes`
- Design-spec behavior map verified against the implementation: `Yes` (SR-006 stop rule traced in the runner and the devkit)
- Design review report and round confirmed: ARCH-REV-004 Pass on SR-006
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| BEH-005, BEH-007 (stop) | Confirmed | Ctrl-C/SIGTERM/SIGHUP → `waitForDevelopmentShutdown(close, ENGINE_COMMAND_SHUTDOWN_BUDGET_MS = 30 s)` → session close → `host.stop()` (IPC `stop`, `ENGINE_STOP_TIMEOUT_MS` 15 s, SIGKILL). The runner's `closeOnce()` starts on IPC stop/SIGINT/SIGTERM/SIGHUP/disconnect, within 10 s. The budget order is written once in the controller (l.26-33) | — |
| BEH-004 (engine rejection coverage) | Confirmed | Server integration test: `validateStandaloneApplicationPackage` rejects `slot 'draftingTeam' has unknown package runtime 'null'`, then accepts complete defaults (IMP-14: 10/10) | — |
| Other behaviors | Confirmed (round 1, unchanged code) | — | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

Round-1 scenarios SCN-004a (Ctrl-C on `dev`), SCN-004b (terminal close) and SCN-003 carry forward. Two scenarios are added:

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-004c | REQ-006, QR-003, SR-006 | User | Developer | Close the terminal while the engine logs during `close()` | terminal close → SIGHUP; writes fail with EIO | Normal | runner ignores stdout/stderr write errors from its start; devkit ignores them once its shutdown starts | the close finishes; no process is left | SR-006 "Output never ends a stop"; pty probe in the investigation notes | Supported Normal Scenario | Use |
| SCN-004d | FU-003 | User | Developer | Ctrl-C in the moment between `dev` printing "ready" and its watcher starting | Ctrl-C | Edge (narrow timing) | there is no devkit handler yet, so the default action ends the devkit; the runner closes on its own SIGINT | a healthy host still closes; only a wedged engine in that window is orphaned | `standalone-development-session.ts` l.79-88, the same order as base `5dd41fbd33` | Supported, but the ordering is the base's | Follow-up (FU-003) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-10 | The new 30 s command budget leaves slack for the `dev` session's watcher and browser close before `host.stop()` | SCN-004a | Ctrl-C on `dev` | outer 30 s ≥ (watcher + browser close) + 15 s + kill | controller l.26-33; CLI test "Ctrl-C on dev and on start force-stops…" passes, and fails with the budget at 15 s (IMP-25) | Reject | — | Holds |
| C-11 | The SIGHUP listener in the devkit is `on` and never removed | SR-006 | repeated SIGHUP | `closing` guard makes it idempotent; signal listeners do not keep the loop alive (`start exits 1 when the engine stops by itself` still passes) | `development-process-lifetime.ts` l.51-65; IMP-13 | Reject | — | Intended (design: kept until exit) |
| C-12 | `ignoreOutputErrors` is repeated in the runner and the devkit helper (4 lines) | Principle 11 | — | the runner may import only Node built-ins and the engine entry (design Ownership Map) | runner comment l.198-199 | Reject | — | Deviation recorded; the reason holds |
| C-13 | Studio mode now also handles SIGHUP (closes its watcher instead of dying) | SR-006 file mapping | terminal close on `dev --host studio` | the command ends either way | design-spec file mapping row for `development-process-lifetime.ts` | Reject | — | Approved in SR-006 |
| C-14 | Ctrl-C between "ready" and the watcher start | SCN-004d | — | base ordering; consequence needs a wedged engine plus a narrow window | FU-003 row | Promote | Follow-up | Already recorded as FU-003 by implementation (not urgent). The delivered design is not made worse: the runner's own SIGINT/SIGHUP close covers a healthy host |

## Structural / Design Checks

Rows whose evidence round 1 recorded and the delta does not touch carry forward as `Pass`. Rows that the round-1 findings affected are re-judged here:

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | Unchanged; the stop rule stays owned by the runner (engine side) and the controller plus process lifetime (devkit side) | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | Matches SR-006: five triggers, SIGHUP `on`, output guard (runner from start, devkit from shutdown), budgets 10 < 15 < 30 | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-002/DS-003 stop spines as the design draws them; the budget order is explicit in one place | — |
| Ownership boundary preservation and clarity | Pass | Budgets are owned by the controller (exported constants); commands pass the command budget, with no second definition | — |
| Off-spine concern clarity | Pass | Process lifetime extended in place (capability reuse) | — |
| Existing capability/subsystem reuse check | Pass | `waitForDevelopmentShutdown` takes a budget parameter instead of being copied | — |
| Reusable owned structures check | Pass | CR-004 resolved: `kind: EngineKind` | — |
| Shared-structure/data-model tightness check | Pass | As above | — |
| Repeated coordination ownership check | Pass | — | — |
| Empty indirection check | Pass | No new layers | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | — | — |
| Ownership-driven dependency check | Pass | Commands → controller for the budget constant; the runner still imports no devkit module at run time | — |
| Visible dependencies check | Pass | The budget is passed as an argument | — |
| Authoritative Boundary Rule check | Pass | — | — |
| File placement check | Pass | Terminal harness under `tests/helpers/` | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `waitForDevelopmentShutdown(close, timeoutMs = 15_000)`: the default serves Studio, engine commands pass 30 s | — |
| Naming quality and naming-to-responsibility alignment | Pass | `ENGINE_STOP_TIMEOUT_MS`, `ENGINE_COMMAND_SHUTDOWN_BUDGET_MS` name their role | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass — deviation recorded, reason holds | `ignoreOutputErrors` in the runner and the devkit: the runner imports only Node built-ins (design Ownership Map; runner comment l.198-199) | — |
| Patch-on-patch complexity control | Pass | Fixes went into the owning places; no workaround layers | — |
| Dead code removed in the touched files and modules | Pass | `STOP_TIMEOUT_MS` replaced, not kept | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | CLI wedge test (`dev` and `start`, Ctrl-C to the group: "force-stopped", exit 0, no "Application process did not close", engine gone). Real pseudo-terminal close for the stand-in and the real `dev`/`start` (one `close`, no process). Wedged engine on terminal close. EPIPE on the runner's stdout during close. Server negative and positive Team-scope case. Mutations M1..M4 each fail a test (IMP-23, IMP-25) | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | `terminal-window.mjs` with a skip reason when no POSIX pty; `startedCommands` cleanup kills leftover process groups | — |
| No stale, duplicated, or compatibility-only tests retained | Pass | The devkit Team-scope test comment now points to the server test | — |
| API/E2E readiness for the next workflow stage | Pass | Stop-rule defects resolved with process-level evidence; open real-install criteria listed in the handoff | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Effective Non-Empty Lines Before (base) | After (raw) | `>500` | `>220` Delta Check | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `devkit/src/engine/autobyteus-engine-runner.ts` | 0 (new) | 222 (241) | Pass | Assessed: one concern (the engine-side lifecycle); the growth is the SIGHUP trigger and output guard with their reasons | Pass | Pass | OK | — |
| `devkit/src/engine/autobyteus-engine-controller.ts` | 0 (new) | 265 (282) | Pass | Assessed: + budget constants with their order | Pass | Pass | OK | — |
| `devkit/src/development/development-process-lifetime.ts` | 27 | 63 (66) | Pass | Pass | Pass | Pass | OK | — |
| Other changed source files | small deltas | — | Pass | Pass | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

All `Pass`, unchanged from round 1. The delta adds no compatibility path, and `STOP_TIMEOUT_MS` was renamed rather than duplicated.

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes` (already covered). The docs say "Ctrl-C (or closing the terminal) stops the host", which is now true. `DESIGN.md` gained the SR-006 anti-pattern case (by the Solution Designer). `TESTING.md` remains API/E2E's (the devkit build order, `application-sdk:verify-packed`, and the pseudo-terminal tests' python3/bash need).

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| "Timeouts ordered" (data-contract row) | Confirmed (was reclassified in round 1) | 10 s < 15 s < 30 s, written once; CLI wedge test plus mutation M4 |
| PRM-CR-01 terminal close reaches the engine as SIGHUP | Confirmed; now handled | Runner and devkit SIGHUP triggers; pty tests; mutations M1, M3; real-server probe IMP-19 (runner gone 214 ms after close, port refused) |

## Review Scorecard (Mandatory)

- Overall score: `9.5 / 10` (simple average)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | Stop spines now match DS-002/DS-003, with the budget order explicit in one place | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | Controller owns the budgets; the runner keeps its import boundary | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | `waitForDevelopmentShutdown(close, timeoutMs)` is explicit | `exited` never settles on a requested stop (documented, unchanged) | — |
| 4 | Separation of Concerns and File Placement | 9.4 | Focused files; runner 241 raw lines, one concern | — | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.5 | CR-004 resolved; R1..R4 tight | — | — |
| 6 | Naming Quality and Local Readability | 9.5 | Budget names and the comments explain the order and why | — | — |
| 7 | API/E2E Readiness | 9.4 | 70/70 devkit tests at the head, run twice; pseudo-terminal and wedge tests; mutation-proven; real-server probes | Real AppImage, macOS/Windows and GitHub runs remain for API/E2E (planned) | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.4 | Ctrl-C, SIGTERM, terminal close, wedge and EPIPE paths all close once with no process left | FU-003's narrow pre-handler window (base ordering) | FU-003 later |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Unchanged | — | — |
| 10 | Cleanup Completeness | 9.5 | Renamed constant, no leftovers; tests kill stray process groups | — | — |

## Findings

None open. Resolution of the round-1 findings (details in `CRR-002`):

- CR-001 Resolved: budgets 10 s < 15 s < 30 s, `ENGINE_COMMAND_SHUTDOWN_BUDGET_MS` passed by `start` and the `dev` session. CLI wedge test; M4 shows it fails at 15 s.
- CR-002 Resolved: server integration test for rejecting, then accepting, Team-scope defaults (IMP-14).
- CR-003 Resolved: SIGHUP trigger in the runner and the devkit (`on`), plus the output guard (SR-006); pseudo-terminal tests and real-server probe; M1..M3.
- CR-004 Resolved: `kind: EngineKind`.

## Follow-ups

- Follow-ups this review added: None. FU-003 was added by implementation; I checked it against ticket scope and accept it as a non-urgent follow-up, since the ordering is the base's and the runner's own signal handling still closes a healthy host.

## Classification

- N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then an informational note to `/implementation_engineer`.

## Residual Risks

- DEC-006: macOS and Windows discovery, run-as-node and Windows console close are unit-tested only.
- FU-003: Ctrl-C in the moment between `dev`'s "ready" and its watcher start orphans only a wedged engine.
- The pseudo-terminal tests skip without python3/bash (POSIX). The CI `verify` job on ubuntu-latest has both.
- The host's detached Codex app-server on terminal close was not exercised with a live Codex run. Evidence is the fake host's single `close` plus the real-server probe.
- Left to API/E2E and delivery: AC-003/005/007 on an extracted released AppImage, AC-004 on a clean machine, AC-006, the AC-009 GitHub `verify` run, AC-010, AC-011, and the `TESTING.md` update.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5 average; every category ≥ 9.4
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: All four CRR-001 findings are resolved in their owning places, each with a test that fails without the fix.
