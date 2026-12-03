# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `tickets/in-progress/runtime-switch-delegated-restore/requirements-doc.md` (SR-001, `Approved`)
- Investigation Notes: `tickets/in-progress/runtime-switch-delegated-restore/investigation-notes.md`
- Solution Revision Record: `tickets/in-progress/runtime-switch-delegated-restore/solution-revision-record.md` (SR-001, SR-002)
- Design Spec (required on every route): `tickets/in-progress/runtime-switch-delegated-restore/design-spec.md` (SR-002, `Ready`)
- Supplemental Task Artifacts: `probes/task-only-delegated-run-refusal.probe.test.ts` (PRB-01, evidence only, not committed)
- Design Review Report: `N/A — not applicable` (independent architecture review not selected: `task_size=Medium`, `architectural_risk=Low`)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `tickets/in-progress/runtime-switch-delegated-restore/implementation-handoff.md`
- Implementation Revision Record: `tickets/in-progress/runtime-switch-delegated-restore/implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable` (direct route; Code Review not selected)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A` (first round)
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`, created this round
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: `1` (first API/E2E round for this ticket)
- Trigger: Implementation Engineer's handoff (`implementation_engineer_bdcf4cb9c6a94429b52e22d405b979ea`), direct route (`task_size=Medium`, `architectural_risk=Low`) — no Code Review on this route.
- Prior Investigation Reviewed: `N/A` (first round)
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

A delegated run whose saved records hold only its Task (the delegation "work packet", recorded as
`system_task_notification` with `sender_id: "system.task_delegation"`) is today refused with "...has no saved
conversation to continue..." when the user or the delegator sends it input, even though the run holds exactly the
context the refusal exists to require. The regression traces to autobyteus-677 (merged 2026-11-30), which re-kinded
the packet from a `user` record (counted) to a notice (not counted) without updating its two readers: the inspector
(`AgentConversationActivityInspector`) and the Work Journal (renderer/reader).

Approved fix (REQ-001…007, BEH-001…005, AC-001…007): count the work packet as saved conversation in the one owner
(`AgentConversationActivityInspector.hasConversationRecord`), consumed unchanged by the refusal
(`run-conversation-availability.ts` → `delegated-run-restorability.ts`) and the activation planner
(`ConfiguredAgentActivationPlanner`); journal it as the agent's request ("New task:", kind `request`) so the
runtime hand-over's read instruction and the memory-search card builder see it as work, not a notice
(`non-tool-record-lines.ts`, `journal-entry-reader.ts`, `WORK_JOURNAL_RENDERER_REVISION` 5→6). BEH-005 (a run with
nothing saved) and the refusal code/text are explicitly preserved. The persisted-data decision is `Not Affected`
for raw traces and `Discard or Rebuild` for journals/cards through the existing documented renderer-revision
mechanism — no migration.

Implementation (IR-001, commit `0f12e06d1a`, docs/evidence backfill `f7e8523de0`, no code change between the two)
matches the design's Final File Responsibility Mapping exactly: 4 production files (one predicate extension, one
renderer branch, one reader `if`, one revision constant), 2 module docs, 1 glossary entry, 6 test files. No new
owner, type, API, route or stored shape. The escalation trigger (a reachable `fresh`-mode activation after a
packet was recorded, a second packet-sender shape, or a test layer needing a real provider for AC-003/AC-005) did
not fire, confirmed again in this round's own review of the diff and the design's Risks section (R-2).

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (switch then continue), SCN-002 (same-runtime continue), SCN-003
  (delegator re-task/message), SCN-004 (tool work, no reply), SCN-005 (nothing saved, still refused).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger: none beyond
  the designer's scenarios were found necessary; the implementation's RS-10 E2E case already drives SCN-001/002/004
  through the real `delegate_task` entry surface (a host agent delegating to a worker, the worker's own automatic
  first input failing before any reply) rather than a synthesized run folder, which is the real production trigger
  for a work-packet-only run. This investigation adds one further real-use proof for SCN-001 (AC-007, REQ-007):
  running the production inspector and refusal builder directly against read-only copies of the user's own two
  affected real runs (`data_engineer_c79da3…`, `data_engineer_a490c7…`), the exact runs the requirements doc's
  Observable Definition Of Success names, instead of only a fixture shaped like them.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): SCN-006 (tool
  records with no work packet and no user record) — population-scanned absent among 241 real runs; correctly not
  tested (requirements-doc.md).

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type (`Added`/`Changed`/`Removed`/`Preserved`/`Unclear`) | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 (inspector record rule / refusal) | Changed | design-spec.md Relevant Behavior map; implementation diff `agent-conversation-activity-inspector.ts` | Needs direct proof the predicate change reaches the real refusal and planner call sites, and that it does not widen beyond the work packet |
| BEH-002 (switch with marker + archive + hand-over for packet-only runs) | Changed (input classification only; lifecycle/planner code unchanged) | design-spec.md Current-State Read; implementation self-review ("no planner/lifecycle code change needed") | Needs an end-to-end proof that the unchanged switch code actually takes the "present" branch for a real packet-only run, not just a unit mock |
| BEH-003 (hand-over names the packet-only journal file) | Changed | design-spec.md D-2/D-3; implementation diff `non-tool-record-lines.ts`, `journal-entry-reader.ts` | Needs proof the real hand-over text, built from the real journal, names the file and carries the read instruction |
| BEH-004 (restore resumes session/memory instead of fresh start) | Changed (same unchanged-code rationale as BEH-002) | design-spec.md DS-001 | Same as BEH-002: needs an end-to-end real-restore proof |
| BEH-005 (nothing saved → unchanged refusal) | Preserved | requirements-doc.md Preserved Behavior Boundary | Needs a negative-case proof that the change did not widen the rule |
| QR-001 (read-only classification) | Preserved | requirements-doc.md | Every case must prove files are byte-unchanged |
| QR-002 (legacy notice without sender is not a packet) | Preserved | requirements-doc.md | Needs a case with a `sender_id`-less notice |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? (`Yes`/`No`) | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Inspector predicate; journal renderer/reader kind | Unit (inspector, planner, journal renderer/reader) + built-server E2E (RS-10) | None material after RS-10 | N/A — repository evidence already direct |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | No (requirements-doc UI Applicable: `No`) | — | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | A delegated run's restart/restore/switch sequence across a process boundary (RS-10 drives this with a real process restart via `restartServer`) | Built-server E2E (RS-10), real `delegate_task`, real process restart, real journal file on disk | Real-provider usage-limit timing (Design Impact signal per escalation trigger; not required — see design-spec Guidance) | N/A — scripted CLI proof is the design's intended proof; not escalated |
| Persisted-data transition | Yes (journals/cards `Discard or Rebuild`; raw traces `Not Affected`) | Renderer-revision bump triggers a rebuild of existing journals/cards at the next catch-up pass | Documented mechanism (R-1, design-spec), existing renderer-revision test coverage (unmodified), this round's real-copy probe confirms raw traces are read-only | Cost/timing of the rebuild pass is not independently re-measured this round (same as implementation; accepted, R-1) | Not required: documented mechanism, no new migration code |
| Worker / queue / distributed coordination | No (delegation is in-process; no separate worker/queue) | — | — | — | — |
| External integration | No (native/scripted-CLI runtimes only; no new external integration) | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/runtime-switch-delegated-restore`
- Project type and runtime stack: TypeScript monorepo (pnpm workspaces); `autobyteus-server-ts` (Node/Fastify server, Prisma/SQLite), `autobyteus-web` (Nuxt), `autobyteus-ts` (core agent runtime library).
- Project testing guideline path(s): `TESTING.md` (repository root). No closer `TESTING*.md` between the root and the changed code (`autobyteus-server-ts/src/agent-memory`, `autobyteus-server-ts/src/agent-work-journal`).
- Conflicting, missing, or unclear project instructions: None.
- Changed build-input paths (the guideline's list compared with `git diff --name-only 4a8c53c0f4...HEAD`): None of the changed paths match TESTING.md's Fresh-Start Build input list (no `package.json`, lockfile, `tsconfig*`, workflow file, or contract package changed) — Fresh-Start Build Proof is not required this round.
- Required environment variables or secrets available: `N/A` — no real-provider or secret-gated check is required for this change (the scripted CLI fixture and the real-copy probe need none).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Test layers" / "Choosing the path" | Which layer proves what; server source → server tests + server E2E | Backend logic change → server unit/integration + server E2E for the API/process journey (this change has no API surface beyond the existing restore/refusal path, already exercised) |
| `TESTING.md` "Cheap gates and whole suites" | Once-per-ticket whole-suite obligations by what changed | "server source" row: whole server unit suite + `test:integration` (implementation, already run, IMP-03/IMP-04); whole server E2E suite `pnpm test:e2e` (API/E2E, this round) |
| `TESTING.md` "Rerun by impact" | Reuse prior results by commit/diff instead of rerunning | `git diff --name-only 0f12e06d1a f7e8523de0` is docs/evidence-only (no code) — IMP-01…IMP-07 all still valid at HEAD `f7e8523de0`; reused as-is |
| `TESTING.md` "Environments, credentials and data" / Node version | Node 22 required (SQLite memory-search test failure reason on Node 26) | `/opt/homebrew/Cellar/node@22/22.23.3_3/bin` prepended to `PATH`; `corepack enable` once for the `pnpm` shim (same as implementation's note) |
| `TESTING.md` "Server test isolation" | `tests/setup/test-environment-isolation.ts` strips inherited env except `RUN_*`/`TEST_*`/`FAKE_*`/`AGY_*`/`ANTIGRAVITY_CLI_COMMAND` | The real-copy probe's inputs (`TEST_PROBE_RUN_DIR`, `TEST_PROBE_RUN_ID`) had to use the `TEST_*` prefix to survive isolation — a discrepancy between a first attempt (`PROBE_RUN_DIR`) and the working path, recorded here as the skill's "Record the exact instruction paths and commands" rule requires |
| `TESTING.md` "Clean environment elsewhere" | Every E2E/live suite/probe that starts a server must run under `env -i PATH="$PATH" HOME=<resolved temp> TMPDIR="$TMPDIR" …`, never the inheriting interactive shell | A first attempt at API-09 ran plain `pnpm test:e2e` from the interactive shell (the Test layers table's command, without this section's isolation wrapper) and got 3 failures in one file (`agent-runtime-update-notifications.e2e.test.ts`); Rule 9 diagnosis (rerunning that file alone under its own documented clean-environment command) found the cause was the missing `env -i` isolation, not a product or ticket defect. Rerunning the whole suite under `env -i` passed with zero failures (API-09, final). Recorded here as the discrepancy/lesson this section asks for: the Test layers table's bare command is not sufficient for E2E on its own; this section's isolation rule applies to it too |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build (dist) | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build` | Builds shared packages first (`autobyteus-ts`, SDK contracts/backend); needed by the built-server E2E suite | Build completes without error; `Built-in agents bootstrap smoke check passed.` | N/A (build output only) |
| Whole server E2E suite | repository root | `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm --filter autobyteus-server-ts test --run tests/e2e` (not plain `pnpm test:e2e` from an interactive shell — see the discrepancy noted below) | 327 files; each starts its own in-process or built server; one heavy run at a time per TESTING.md "Machine load" | `Test Files`/`Tests` summary line | Suite owns its own cleanup per file |
| AC-007 real-copy probe | `autobyteus-server-ts` | Temporary file copied into `tests/unit/`, run with `vitest run <file> --no-watch`, deleted after | Reads two real run folders read-only (`COPYFILE_EXCL` into a temp root); never writes to the source | `Test Files 1 passed (1)` | `afterAll` removes its own temp root; probe file deleted from `tests/unit/` after the run (not committed) |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Work-packet-only run fixtures (unit layer) | Implementation's own fixtures in the 6 changed test files (synthesized JSONL rows shaped like a real run) | No real data | N/A (durable, committed) |
| Scripted "fail before any reply" CLI fixture (E2E layer) | `tests/fixtures/agy-failure-cli.mjs`'s `AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER`, already added by implementation | No provider calls, no credentials | Temp marker file per RS-10 run; suite's own cleanup |
| Real affected run folders (`~/.autobyteus/server-data/memory/agents/data_engineer_{c79da3…,a490c7…}`) | User's own real data, read-only source for a `COPYFILE_EXCL` copy into a disposable temp root (QR-001: "a copy for an evidence probe is fine") | Never the original; never written to; the probe's own assertion and this round's `stat` check both confirm byte-for-byte and mtime-unchanged | Temp root removed in `afterAll`; probe file not committed |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`/`Undetermined`): raw traces `Not Affected`; Work Journal files and memory-search cards `Discard or Rebuild` (existing renderer-revision mechanism).
- Design-spec and implementation-handoff references: design-spec.md "Persisted Data / State Transition Decision"; implementation-handoff.md "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: the implementation's journal unit tests (`work-journal-file-renderer.test.ts`, `work-journal-reading.test.ts`) already exercise the renderer-revision-driven rebuild on representative fixtures (a packet-only file, a file with work entries); this round's real-copy probe additionally confirms the raw-trace side (`Not Affected`) directly on real data.
- Evidence planned for the approved direct-use, discard/rebuild, or migration outcome: reuse IMP-07 (journal unit tests) and the real-copy probe (API-08); no new rebuild-timing measurement is required (R-1 is a documented, accepted cost, not re-measured by implementation either).
- Migration-specific completion/recovery scenarios, only when `Migration Required`: `N/A`.
- Upstream ambiguity or reroute required: `None`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/agent-memory/agent-conversation-activity-inspector.test.ts` | AC-001 (a)-(d), QR-002, byte-unchanged files; added this ticket | REQ-001, AC-001 | Still Valid | IMP-07 (reused as API-07); own re-read of the diff confirms the added cases match the design's predicate exactly | Reuse |
| `tests/unit/agent-collaboration/execution/task/run-conversation-availability.test.ts` | PRB-01 inverted, AC-002/AC-007 with the real inspector and real refusal builder on fixtures; added this ticket | REQ-002, REQ-006, AC-002, AC-007 | Still Valid | IMP-07 (reused as API-07); own read of the diff | Reuse. This round additionally runs the same proof on the real affected run files themselves (API-08), closing the one gap between a shaped fixture and the real file |
| `tests/unit/agent-collaboration/configured-agent-activation-planner.test.ts` | AC-004a/b/c with the real inspector on a work-packet-only fixture; added this ticket | REQ-003, REQ-005, AC-004 | Still Valid | IMP-07 (reused as API-07) | Reuse |
| `tests/agent-work-journal/rendering/work-journal-file-renderer.test.ts` | D-2: a work packet renders `New task:`, other notices unchanged; added this ticket | REQ-004, BEH-003 | Still Valid | IMP-07 (reused as API-07) | Reuse |
| `tests/agent-work-journal/services/work-journal-reading.test.ts` | D-3: `New task:` head → `request`; `workEntryCount` 1 for a packet-only file; added this ticket | REQ-004, AC-006 | Still Valid | IMP-07 (reused as API-07) | Reuse |
| `tests/unit/runtime-handover-notices/runtime-handover-notice-builder.test.ts` | AC-006: `workEntryCount`-parametrized cases already cover both outcomes (0 vs. non-zero); unmodified by implementation | REQ-004, AC-006 | Still Valid (unmodified; its logic is driven purely by `workEntryCount`, which `work-journal-reading.test.ts` now proves is 1 for a packet-only file) | IMP-03 (whole unit suite, reused as API-03) covers this file; own read of its parametrization confirms the reasoning | Reuse, no update needed |
| `tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts` (RS-01…RS-09, existing; RS-10, added) | RS-10: AC-003/AC-005/AC-007 on a scripted CLI, real `delegate_task`, real process restart, real switch, real journal, real hand-over text; RS-01…RS-09 unaffected rerun (shared fixture file changed) | AC-003, AC-005, AC-006 (hand-over text), AC-007 (shape) | Still Valid | IMP-06 (reused as API-06); own read of the diff (above) confirms it drives the real production spines DS-001…DS-004, not mocks | Reuse |
| `tests/fixtures/agy-failure-cli.mjs` (`AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER`, added) | Scripted "fail before any reply, across a process restart" case, used only by RS-10 | AC-003, AC-005, AC-007 | Still Valid | IMP-06 (reused as API-06) | Reuse |
| `probes/task-only-delegated-run-refusal.probe.test.ts` (PRB-01, not committed) | Pre-fix reproduction: real inspector `none`, real refusal, on a copy of the user's real run | AC-001, AC-002, AC-007 (pre-fix evidence) | Out Of Scope for this round's execution (its assertions are the pre-fix behavior, kept as investigation evidence, not re-run) | design-spec.md Architecture Investigation Evidence; evidence/PRB-01-real-copy.log, evidence/PRB-01-synth.log | No action (not re-run; superseded for post-fix proof by API-08 below) |

Decision rules followed as in the skill: every one of the six test files implementation added or extended is
`Still Valid` because the diff review (above, read directly, not inferred) shows each assertion matches the
approved D-1…D-4 design exactly, and no code has changed since the commit IMP-01…IMP-07/IMP-06 ran against
(`0f12e06d1a` vs. HEAD `f7e8523de0`: docs/evidence only, confirmed by `git diff --stat`). No existing test needed
`Needs Update`, `Stale / Remove`, or `Replace`: the implementation's own step-4 search
(`rg -n "renderer_revision\": 5|RENDERER_REVISION|Notice:|system.task_delegation|no saved conversation" tests
autobyteus-web`) already found and updated every other test that asserted the old behavior, and this round's own
repeat of that search (below) confirms no stale assertion remains outside the files implementation already
touched.

## Planned Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind (`Durable`/`Existing Test`/`Temporary Probe`/`Journey`/`Reused`) | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why (Temporary Probe: why not durable; `Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| API-01 | Cheap gate | Server typecheck | Reused | IMP-01 | No code changed since `0f12e06d1a` (`git diff --name-only 0f12e06d1a f7e8523de0` is docs/evidence only) |
| API-02 | Cheap gate | Web typecheck | Reused | IMP-02 | Same |
| API-03 | BEH-001…005, AC-001/002/006 | Whole server unit suite (TESTING.md "server source" row) | Reused | IMP-03 | Same; also covers `runtime-handover-notice-builder.test.ts` (unmodified, AC-006) |
| API-04 | BEH-001…005 | Whole server `test:integration` | Reused | IMP-04 | Same |
| API-05 | Whole-suite gate | Web guards (boundary/localization) | Reused | IMP-05 | Same |
| API-06 | AC-003, AC-005, AC-007 (shape), AC-006 (hand-over text) | Built-server E2E, RS-01…RS-10 | Reused | IMP-06 | Same; own diff review confirms RS-10 drives real production spines, not mocks |
| API-07 | AC-001, AC-002, AC-004, AC-006 (indirectly), QR-002, D-1, D-2, D-3 | The 5 unit/journal test files this ticket changed directly | Reused | IMP-07 | Same |
| API-08 | AC-007, REQ-007 | Real-copy probe: production inspector + refusal builder against read-only copies of the user's two real affected run folders | Temporary Probe | `TEST_PROBE_RUN_DIR=<real run dir> TEST_PROBE_RUN_ID=<run id> vitest run tests/unit/api-e2e-ac007-real-copy.probe.test.ts --no-watch`, once per affected run | Not durable: the probe reads the user's real data by design (QR-001 forbids committing a test that needs the user's real run folder); kept as ticket evidence only, same convention as PRB-01 |
| API-09 | Whole-suite gate (TESTING.md "server source" row: "the whole server E2E suite, `pnpm test:e2e` (API/E2E)") | Whole server E2E suite (327 files) | Existing Test (whole-suite run, API/E2E-owned; not run by implementation per its own Checks Run "Not run, and why") | `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm --filter autobyteus-server-ts test --run tests/e2e` (built server from `pnpm -C autobyteus-server-ts build` first; TESTING.md "Clean environment elsewhere" requires `env -i` with a resolved temp `HOME` for E2E runs) | Implementation explicitly left this to API/E2E by role ownership; this round discharges it |
| API-10 | TESTING.md "A behavior removed or replaced" / step-4 search repeat | Regression search across every layer | Temporary Probe (a search, not a test) | `rg -n "renderer_revision\": 5|RENDERER_REVISION|Notice:|system.task_delegation|no saved conversation" autobyteus-server-ts/tests autobyteus-web` | Confirms implementation's own step-4 search left no stale assertion anywhere in the repository, independent of implementation's self-report |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`, mainly for API-09's long run).

## Durable Coverage To Add

None. The implementation's six test files already give direct, boundary-appropriate durable coverage for every
behavior and acceptance criterion this round's own diff review confirms matches the design. No gap requires new
durable coverage.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

`Not Applicable` — requirements-doc.md "UI, Interaction, And Experience Requirements": `Applicable: No`. No
rendered frontend, Electron, or desktop-shell surface is affected (backend-only inspector/journal change).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

Not applicable as a distinct "broader validation" stage: the scripted built-server E2E case (RS-10, API-06) is
itself the project's own realistic-system validation surface for this change (a real server process, real
`delegate_task`, a real process restart, a real journal file on disk, a real hand-over text) — see design-spec.md
Guidance For Implementation and the Target Subsystem / Folder / File Mapping, which names this E2E case as the
intended proof of AC-003/AC-005/AC-007 without a real provider (the design's own escalation trigger treats "a test
layer that needs a real provider" as a `Design Impact` signal, not a requirement). This round's own review of
RS-10 (above) confirms it is not mocked at the boundary that matters (process restart, real journal file,
`delegate_task` through the real collaboration path). The one further step this round takes is the real-copy
probe (API-08), which is broader in realism (the user's actual data) but narrower in scope (classification and
refusal only, not the full switch/restore lifecycle, which RS-10 already proves on a fixture shaped like that
real data).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? (`Yes`/`No`) | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-003/AC-005 on a real provider (Codex/Claude usage-limit-then-switch) | Design-spec's own escalation trigger treats a test layer needing a real provider to prove these as a `Design Impact` signal; the scripted CLI (RS-10) proves the same production paths without one, per design-spec Guidance For Implementation | Low: the scripted CLI drives the identical production code paths (DS-001…DS-004); the only unproven detail is provider-specific timing/error-text shape, which Model Routing (out of scope, requirements-doc "Out Of Scope") already owns elsewhere | No | None — this is the design's intended proof, not a gap; recorded here only for completeness |
| Rebuild-pass timing/cost of the renderer-revision bump (R-1) | Documented, accepted mechanism; not independently re-measured by implementation or this round | Low: cost model already measured in an earlier ticket (82% of files changed ≈ 22 min background re-embedding); this ticket's packet-entry-only change affects far fewer files | No | None |
| The user's own two real runs continuing without repair, in the live running application (REQ-007 as experienced by the user) | This change is read-only and DEC-005 explicitly rejects a repair script; API-08 proves the production classification and refusal code directly against read-only copies of both real runs, which is the strongest proof possible without running the user's live application | Very low after API-08 | No (API-08 already proves it without needing the user) | None |

## Ambiguities Or Reroute Triggers

None found. This round's independent re-read of the diff against the design spec's Final File Responsibility
Mapping, Risks, and escalation trigger found no discrepancy, no widened rule, and no missed reader of the
re-kinded record kind.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: All of implementation's IMP-01…IMP-07 checks are reused unchanged (no code changed between the validated
  commit and HEAD). This round's own work is: (1) running the whole server E2E suite once per ticket, which
  implementation explicitly left to API/E2E by role ownership (API-09); (2) a real-copy probe directly proving
  AC-007/REQ-007 against the user's own two affected real runs instead of only a shaped fixture (API-08); (3) an
  independent repeat of the stale-assertion search (API-10) as a cross-check on implementation's self-reported
  step 4.
