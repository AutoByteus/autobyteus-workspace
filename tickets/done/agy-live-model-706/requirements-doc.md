# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006` (DEC-005..DEC-009)
- Package identifier: `agy-live-model-706`
- Request / ticket: Project Task `autobyteus-706` (urgent FU-002 of autobyteus-701)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer · Date: 2026-12-03
- Approved by and reference: `Solution Designer within the direction (user informed)`; the Solution Designer's message to the user, 2026-12-03
- Exact approved baseline: this document at SR-001 (REQ-001..006, AC-001..008)

## Problem And Desired Outcome

- Problem: the installed `agy` 1.5.22 no longer offers `gemini-3.8-flash-*` (Antigravity retired Gemini 3.8 Flash on 2026-11-30). Live AGY suites that name it are refused (`model_unavailable`), or, for a delegated copy, run silently on the delegator's runtime (the autobyteus-53/646 fallback), so a green live AGY suite can be a pass on another runtime. Model names are spread over suites, some hard-coded, some picked from preference lists with "first offered" fallbacks, under several env names (`AGY_E2E_MODEL`, `AGY_E2E_TOOL_MODEL`).
- Desired outcome: one shared live AGY model constant with one env override; every suite that runs the real `agy` uses it; a live AGY suite fails, with a clear reason, when the installed `agy` does not offer the model or when a run or copy runs on another runtime or model; a sample of live suites green; the product question (what a user sees) answered with evidence.

## Relevant Current And Desired Behavior

| ID | Kind | Current | Desired | Preserved | Evidence |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | Live suites name a retired model in several ways | One constant `AGY_LIVE_MODEL` (default chosen in DEC-001), override `AGY_E2E_MODEL` | Scripted suites keep the fixture's own model list | `evidence/SD-agy-models-20261203.txt`; investigation notes |
| BEH-002 | Operational | A refused model fails a standalone run but a copy falls back silently; pickers silently take another model | A live AGY suite fails when the model is not offered or a run/copy is not on `antigravity_cli` with that model, naming the reason | — | 701 IMP-03 |
| BEH-003 | System (product, read-only) | A delegated copy whose default is not offered runs on the fallback launch; shown passively: `launch_notes` in the delegator's `delegate_task` result (`task-delegation-tool-serialization.ts:35`) and the copy's row in Settings ("… was not used: … no longer offered …", `delegatedLaunchRows.ts:94`); no conversation notice | Answer recorded with evidence; no product change (medium; the founder's UX question is with the PM) | Yes | Task comment; unit tests listed in notes |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| UC | Use Case |
| --- | --- |
| UC-001 | Every test path that runs the real `agy` takes its model from the shared constant |
| UC-002 | A live AGY suite fails (never skips, never passes on another runtime) when the model is not offered or a run/copy is not on AGY with that model |
| UC-003 | A sample of live AGY suites green on the new model |
| UC-004 | The product question answered with evidence |

### Out Of Scope

- Product source (a product defect found: stop and report).
- Scripted AGY suites (the fixture `agy-failure-cli.mjs` offers its own `gemini-3.8-flash-low`; nothing live depends on it) and stored-data fixtures that carry the old id as historical data (e.g. `agy-token-usage-upgrade-continuation`, `available-agent-runtimes-graphql`'s scripted model list).
- Gemini API (native AutoByteus over Gemini/Vertex) model ids such as `gemini-3.8-flash`, `-tts`: a different provider (FU-001).
- The founder's UX question (a conversation notice for a copy that changed runtime): with the PM, not built here.

### Non-Goals

- Rerunning every live AGY suite (a sample; the rest typecheck and load).

### Preserved Behavior Boundary

- Each suite's own assertions unchanged except the model source and the new launch check.

### Prerequisites

None.

## Requirements

| ID | Requirement | BEH | Priority | Source |
| --- | --- | --- | --- | --- |
| REQ-001 | One shared test constant for the live AGY model in one shared helper, default per DEC-001, override `AGY_E2E_MODEL` only (other AGY model env names removed from the touched suites and their headers) | BEH-001 | Must | Task 1 |
| REQ-002 | Every suite path that runs the real `agy` uses the constant; no suite hard-codes an AGY model name or picks "first offered"; the final list, each suite classified live / scripted / both, is in the implementation handoff | BEH-001 | Must | Task 1 |
| REQ-003 | The shared helper fails a live AGY suite with a reason naming the model, `agy models` and `AGY_E2E_MODEL` when (a) the server's Antigravity model catalog does not offer the model (checked before any run), (b) a run or delegated copy's launch is not `antigravity_cli` with that model (its fallback reason included). Used by every live path, including 701's `delegated-copy-live-gate.ts` | BEH-002 | Must | Task 2 |
| REQ-004 | A sample of live suites runs green on the new model (DEC-003), and one live suite run with `AGY_E2E_MODEL` set to the retired `gemini-3.8-flash-high` fails at the check with its reason | BEH-002 | Must | Task 3 |
| REQ-005 | The product question is answered with evidence: what a user sees when a saved agent/Team member or a delegated copy uses a model the CLI no longer offers (standalone start, a stopped run's resume, a delegated copy) | BEH-003 | Must | Task 4 |
| REQ-007 | `agy-context-files-live.e2e.test.ts` (a DEC-003 sample) reads what AGY and the server send today: a file counts as opened from `view_file` under either name the CLI shows (`view_file`/`AbsolutePath` or its alias `read_file`/`Path`, `agy-native-tool-policy.ts:3-5`, autobyteus-588), and LIVE-CF-003 sends on `/ws/agent-team` only after `CONNECTED` (autobyteus-461). Its assertions are otherwise unchanged | — | Must | DEC-005 |
| REQ-008 | `agy-background-task-live.e2e.test.ts` (a DEC-003 sample) unpacks its frames as the web does (`agentStreamFramesOf`: a `SEGMENT_CONTENT_BATCH` is its items, autobyteus-461 SR-087); assertions unchanged. Rule for the rest of the round (DEC-006): a stale test-side read of current product behavior in a DEC-003 sample suite (batch unpacking, `CONNECTED`, the CLI's tool aliases, and the like) is fixed here, assertions unchanged, base red and green recorded; one in a non-sample suite is a follow-up | — | Must | DEC-006 |
| REQ-009 | autobyteus-716 (from FU-005), done in this branch as its own commit naming autobyteus-716 (the PM's plan): `tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts` releases the run's Agent Tools session between `initial.terminate()` and the restore, as the run manager does (`agent-run-manager.ts:173-176`, `deactivateForRun`); every assertion kept; green with `AGY_LIVE=1` on the shared model | — | Must | DEC-007 |
| REQ-010 | autobyteus-717 (from FU-006), done in this branch as its own commit naming autobyteus-717: `tests/unit/agent-execution/backends/antigravity/agy-image-input-live.test.ts` counts the image as opened from `view_file` under either name (`view_file`/`AbsolutePath` or `read_file`/`Path`); every assertion kept; green with `AGY_LIVE=1`. Standing rule (the PM, DEC-008): any further opt-in live AGY test found broken by the same drift (retired model, tool alias, session release) is a row under autobyteus-717 in `follow-ups.md`, fixed in this branch (in 717's commit or a further commit naming 717) when the file is one 706 touches, otherwise only listed; one list goes with the 706 result, no message per test. Product, data or security findings still go at once | — | Must | DEC-008 |
| REQ-006 | TESTING.md: `env -i` allowlist; AGY on the host login with the real `HOME` (no token file; adds to the user's `agy` history, stated); test vault for any provider key; one live run at a time at a 1-minute load ≤ 40 (701 DEC-005), `uptime` before/after; no wait loops; no Docker | — | Must | Task constraints |

## Acceptance Criteria

| AC | REQ | Trigger | Expected | Verification |
| --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | Review | One constant, one override name | Review, typecheck |
| AC-002 | REQ-002 | `git grep -n "gemini-3.8-flash" -- autobyteus-server-ts/tests` | Only scripted, historical-data or Gemini-API hits remain, each classified in the handoff | Command in evidence |
| AC-003 | REQ-003 | Model not offered | The suite fails before any run with the reason | IMP run with `AGY_E2E_MODEL=gemini-3.8-flash-high` |
| AC-004 | REQ-003 | A run/copy on another runtime | Fails with the fallback reason | Unit check of the helper's comparison, or 701 IMP-03's shape replayed |
| AC-005 | REQ-004 | Sample | Green, model and runtime recorded | Live runs |
| AC-006 | REQ-005 | Handoff | Answer per path, each with evidence (code, unit tests, a scripted run) | Report |
| AC-007 | REQ-006 | Review | Isolation and load rules kept | Evidence headers |
| AC-009 | REQ-007 | Sample run | `agy-context-files-live` LIVE-CF-001..003 green on the shared model; its base red (IMP-base-context-files) recorded | Live run |
| AC-010 | REQ-008 | Sample run | `agy-background-task-live` SCN-001, SCN-002 and Stop green on the shared model; its red (IMP-sample-background-task-red) recorded | Live run |
| AC-011 | REQ-009 | `AGY_LIVE=1` run | `agy-restore-live` green on the shared model; its red recorded (`IMP-unit-live-green-restore.log`); a separate commit whose message names autobyteus-716 | Live run; `git log` |
| AC-012 | REQ-010 | `AGY_LIVE=1` run | `agy-image-input-live` green on the shared model; its red recorded; a commit naming autobyteus-717; further drift rows listed under 717 | Live run; `git log`; follow-ups |
| AC-008 | all | Typecheck | Server typecheck at its baseline | Command |

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Replacement model | `agy models` (2026-12-03): Neon, Carbon, Hydrogen (low…xhigh), Orchestrators, Claude 5.5; no stable alias. Google: Carbon is the strongest long-horizon model; Neon the default middle tier (not on Free/Plus plans); Hydrogen the fast, dependable executor (the role Flash had); Gemini 3.8 Flash left on 2026-11-30 | **`gemini-4-hydrogen-medium`**: the Flash successor tier (fast, cheapest per run), available on more plans than Neon; medium effort for reliable exact tool calls. If the sample shows it unreliable on exact calls, use `gemini-4-neon-medium` (proven by 701) and record why. No alias exists, so the env override is the escape hatch for the next retirement | Solution Designer | Decided |
| DEC-002 | Which suites are "live" | Some suites run the real `agy` only when `ANTIGRAVITY_CLI_COMMAND` is unset; several in 701's list of 17 are scripted through the environment (e.g. `projects/*` suites, `agy-native-image-step-output`) | Classify each by its gate and command source; live paths use the constant; scripted paths stay | Solution Designer | Decided |
| DEC-003 | Sample | — | `agy-background-task-live` (688's live proof, standalone), `agy-delegated-background-task` (a delegated copy: exercises the launch check), `agy-context-files-live` (a Team), plus the refused-model red run (no inference) | Solution Designer | Decided |
| DEC-005 | `agy-context-files-live` fails on the base on any offered model (implementation FU-002: two stale reads) | Follow-up (its own Task) / this ticket / another sample | **This ticket.** The suite is a DEC-003 sample (AC-005 cannot pass without it), this ticket already edits the file, the fix is two test-side reads of current behavior (the CLI's `read_file` alias, the `CONNECTED` rule), and the ticket's purpose is live AGY suites that really run. A separate Task would reopen the same file for two lines. Not a product defect: the agent does open and describe the file | Solution Designer (within the direction; user informed) | Decided |
| DEC-006 | `agy-background-task-live` SCN-001 reads an empty reply (implementation FU-004): its collector never unpacks `SEGMENT_CONTENT_BATCH` | As DEC-005 | **This ticket**, for the same reasons as DEC-005 (a sample suite, a file the ticket edits, a test-side read; not a product defect: the turn answered with no error). To avoid a decision per finding, the same rule covers any further stale test-side read in a sample suite this round; non-sample suites get follow-ups | Solution Designer (within the direction; user informed) | Decided |
| DEC-007 | Where FU-005 (autobyteus-716) is fixed | The PM's plan, 2026-12-03: the same file 706 moves | In this branch, as its own commit naming autobyteus-716; the PM closes 716 when 706 merges. Not a product defect | PM (Task owner of 716) / Solution Designer | Decided |
| DEC-008 | FU-006 and further drift findings | The PM, 2026-12-03 | FU-006 = autobyteus-717, fixed in this branch as its own commit; further same-drift findings are rows under 717 (fixed here if in a file 706 touches, else listed), sent as one list with the result | PM | Decided |
| DEC-009 | The unknown-conversation restore (implementation IR-002 stop) | agy 1.5.22 answers a restore of an unknown conversation with a pre-`init` `result` `ERROR` "conversation … not found" and exit 1 (`evidence/IMP-agy-unknown-conversation-probe.txt`, Measured); `AgyStreamProcess` rejects any pre-init event as `AGY_STREAM_BEFORE_INIT` (`agy-stream-process.ts:188`), so the factory's lost-session branch (`agy-agent-run-backend-factory.ts:118-124`, autobyteus-599: init with another conversation + stderr "not found" → `SavedRuntimeSessionMissingError` → renewal, `configured-agent-session-renewal.ts`) is never reached (Read) | Map in this ticket / make the test accept the generic code / a product Task | **A product defect, reported at once to the PM as its own Task (FU-007): the AGY lost-session renewal no longer works with agy 1.5.22; a run whose AGY conversation is gone fails to restore with a generic error instead of continuing on a fresh session.** 706 stays test-only. The test is not changed to accept `AGY_STREAM_BEFORE_INIT` (that would bless the defect); `agy-restore-live`'s last step becomes the product Task's reproduction, which turns it green with the fix. 716's session-release fix stays in this branch (correct and independent); the remaining red of that last step belongs to the product Task. The round continues (717 green, sample greens) | Solution Designer | Decided |
| DEC-004 | Step 4 | Task comment rates it medium | Not silent (passive notes); no product defect; evidence: unit tests (`collaborator-launch-resolver*.test.ts`, `launch-source-dto-projection.test.ts`, `run-model-selection-refusal.test.ts`), 701 IMP-03's live record, and one scripted run (fixture not offering the copy's model) capturing the delegator's `launch_notes`, the tree's fallback record and the copy's conversation; a standalone start and a stopped run's resume with an unoffered model, captured the same way | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001, 002 | UC-001 | AC-001, 002 |
| REQ-003 | UC-002 | AC-003, 004 |
| REQ-004 | UC-003 | AC-005 |
| REQ-005 | UC-004 | AC-006 |
| REQ-006 | all | AC-007, 008 |

## Readiness Check

Content ready: `Yes`. Approval recorded: `Yes`. Ready for design: `Yes`.
