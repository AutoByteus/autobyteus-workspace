# Implementation Handoff — autobyteus-1070

## Upstream Artifact Package

- SR-002 at `6fcba3cc35`: [requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution record](solution-revision-record.md), [design](design-spec.md). Use current AC-007, including the second input in the same millisecond. AR-003 is a stale baseline label, not a behavior change.
- High risk required independent review: [report](design-review-report.md), [architecture record](architecture-review-revision-record.md), ARCH-REV-002 Pass. Reproductions: [first input](probes/all-notices-first-input.probe.integration.test.ts), [native replay](probes/native-several-notices.probe.integration.test.ts), [review results](evidence/arch-rev-001/results.txt). Reviewer probes are historical snapshots, not runnable suites. No behavior-defining supplements or rework trigger.

## Current Implementation Summary

Rework [IR-002](implementation-revision-record.md), SR-002, ARCH-REV-002. Trigger: [review](code-review-report.md) and [record](code-review-revision-record.md), CRR-001 / CR-001 (High, Local Fix). API-REV and DR: N/A. Branch `codex/autobyteus-1070-notices-together`; base and finalization target `origin/personal` at `c73c82f468`. Code and tests through `e7b4f606b9`.

The model receives the eligible notices, separated by a blank line, then the input in **one dispatch**. A restart wake or other platform notice is itself a valid input. The conversation shows that input first, followed by the separate labelled notices. There is no separate skill turn.

## Routing Classification

**Confirmed: task_size=Medium, architectural_risk=High → Code Review.** As in design §Task Size And Architectural Risk: 18 production files plus three composition comments in two packages; the same owners. This changes every runtime's input path and the in-memory core/server contract. No per-runtime patch, stored shape change, new design issue or escalation trigger. Direct-route self-review: Not Applicable.

## Reviewed Behavior Implementation Trace

| UC ID / AC | Outcome | Implemented path | Evidence (IMP) |
| --- | --- | --- | --- |
| UC-001 / 001, 002 | All eligible notices once, then input; none left for the next message | AgentRun.executeInputDispatch → AgentRunInputPrefaceDispatch → AgentRunPlatformNotices asks each registered source once (hand-over, reminder, tools, skills, background, team). combinePrefaces preserves sender, files and metadata | 01→06, 07, 18, 28 |
| UC-002 / 003 | Wake carries pending notices, not an extra copy of the restart | restart-notice uses present_as_notice + message_id; the resumer already claims the reminder. Account change keeps its existing path | 06, 07, 28 |
| UC-003 / 004 | A platform input can carry other notices | Tool, skill and background builders plus ModelRouter use the same presentation metadata as restart. SkillUpdateNoticeService.claimNotice takes pending names before its first read; a busy post and another notice asking for a preface cannot take the same change. ConfiguredAgentExecutionHandle emits accepted member inputs; the presentation adapter filters these notices | 06, 07, 26→28, 29 |
| UC-004 / 005 | Append eligibility preserved | Dispatch kind goes to each source; tools and skills for immediate, skills now and tools next start for on_next_turn. No change to a backend's ability to append | 06, 07, 18, 28; mode tests, not live runtimes |
| UC-005 / 006, QR-001 | No premature delivery, retry all, isolate failures | AgentRun claim and input ledger hold/drop lists. Settle each by id with its own source on forward or return. Guards on take and settlement. Skill settlement restores undelivered names without overwriting newer edits | 07, 18, 28 |
| UC-006 / 007 | Input, then each notice, including when another input immediately follows | inputRowEvents; native MemoryIngestInputProcessor writes in display order with PlatformNotice source and links trace ids. External recorder consumes the same events. Hand-over marker stays separate; only its full text rides on input. Replay leaves current order alone | 05 native, 06 external, 07, 15–17 |
| UC-007 / 008 | One or no waiting notices | Single prefix or untouched dispatch with no tag; model text preserved in working context | 04, 06, 07, 17, 18 |
| UC-008 / 008 | No prefix on tool results or repeated turn | canCarryPreface excludes TOOL and already combined messages. Compaction recovery still outside the ordinary take path | 18 tool and compaction block, 16 compaction display; recovery path inspected |
| UC-009 / 008 | Reopen old conversations as before | isPrefaceOfInput in raw-trace-to-historical-replay-events recognizes only the two notice-first writer patterns | 05, 16 |

Scope Guardrail met: **Yes**. No change to notice copy, per-source eligibility policy, source order, delivery guarantees or app rendering. No shortened aggregate notice.

## Key Files Or Areas

- IR-002 only: `3e4a622f34` regression cases, `d6caa10ba1` skill-update-notice-service.ts, `e7b4f606b9` strengthened checks in the two integration suites. Both skill delivery paths now share a claim and settlement. A new pending set receives edits during reads. Failed reads, failed posts and returned prefaces keep their names pending. No new public contract, storage, dependency or product change.
- `d3ac8c3199`: regression tests in tool-list-update-service. `72b6ca2319`: core agent/message/platform-input-preface-metadata, memory ingest **and** server run-history replay together. `b7d3173523`: server agent-execution domain/input, five posters, services, configured handle and composition comments.
- `6e7b79190d`, `9fb2fc9202`, `38c9833d3c`, `7ea05b8506`: focused suites and fixtures. `ef7e64bbcb`: six module docs and TEST-CATALOG; conversation-order README with its fixture.

## Important Assumptions And Known Risks

All existing sources provide distinct notice ids and at most one notice per take. Only the hand-over supplies a non-recorded marker. The first dispatch can be longer. **R-1 remains open:** the reproduction uses actual update services and AgentRun but a test backend; the native ingest/history and external writer checks do not prove a live runtime consumed the combined dispatch.

## Task Design Health Assessment Implementation Check

Bug Fix; Missing Invariant (take all eligible notices), Shared Structure Looseness (null content meant two different things). Refactor Needed Now, matched: **Yes**. IMP-01 showed the loss on message and wake. Reused the notice-input form for all five writers. No design challenge or design-impact referral.

## Legacy / Compatibility Removal Check

No compatibility mechanisms or superseded behavior retained. Removed obsolete in-scope single/null tag, singular port and ledger paths, handle filter and associated dead code. Source take remains singular by design. One ordered tag with a required original string and ids; malformed or empty lists do not strip text. Shared guidance reapplied; no known dead code elsewhere, follow-ups or design deviations. Source guardrails met vs `6fcba3cc35`: maximum 499 nonblank lines (agent-run and build-studio-server); maximum 114 changed lines (skill service, 350 nonblank). No file over 500 or delta over 220.

## Persisted Data Transition Check

**Directly Usable — No Migration**, per design §Persisted Data / State Transition Decision and §Which Stored Order. Only the new native notice source value and record order change on disk. Existing admission-stamped external pairs (AgentRun.postUserMessage with input time no later than notice) and older native pairs (both LLMUserMessageReadyEvent) still reorder; no changing stored files, migration, version branch or deviation. IMP-05 includes 11 existing replay cases, 4 native history cases; IMP-06 includes fixed-time external recording.

## Environment Or Dependency Notes

Local Darwin arm64, Node 22.23.1, pnpm 10.28.2 at repo root, installed workspace and generated prerequisites. Checks under env -i with PATH, temporary HOME and TMPDIR; no provider credentials. No new package, dependency edge between packages, exported network contract, GraphQL operation, contract package or build input. No fresh-clone packaging trigger. Generated dist folders are not ticket files.

## Test Impact Plan

### IR-002 delta (selected at bcc057f7e8 before the fix)

CRR-001 / CR-001, SC-1. One save starts both definition passes, so the two checks can overlap while skills are being read (reviewer: 78/100, 72/100 duplicates). Exercise this with a gated integration read after the snapshot, not timed sleeps. While a preface is computing, a folder edit to the same skill must remain pending. A failed read or undelivered notice must be retriable. UC-003/005, REQ-003, AC-004/006.

- running-agent-updates, kind 1/3; only the internal skill claim changes. Search all catalog files for `SkillUpdateNoticeService|createSkillUpdateNotices|SkillFolderSnapshotter`: three hits. Add cases to tool-list-update-service and skill-update-notice-service integration; skill-update-notice-parts still valid. Re-run these; no public names or contracts changed.
- Reuse IR-001 results for all unrelated paths, including native/external recording, message order, other producers, core build and web guards. No change to those imports or fixtures. Rebuild integration prerequisites and refresh the cheap gates. Reviewer probe is evidence, not a catalog test. No broader scope.

### IR-001 plan

IR-001, selected before editing code at 6fcba3cc35. Requirements and design SR-002, including AC-007. The stopped-run sequence happened to a team member; the wake is the first dispatch after a restart. People send follow-ups while the agent is busy, and the next native request consumes both back to back (ARCH-REV-001, 30/40 same-time misorders with the first design). Freeze Date, not delivery, to test that. The undelivered and failed-source scenarios are the existing explicit guarantees. No load or invented races.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| agent-runs, running-agent-updates | Port, rows, tool and skill notices; single input rule replaced | 1, 3 |
| background-tasks, model-routing, restart-resume, runtime-switch | Notice inputs, reminder, hand-over marker | 1, 3 |
| collaboration, teams, orgs, app-runtime | Member events, team source, profiles, standalone composition | 1, 3 |
| memory, ts-agent, ts-memory, run-history | Trace order, identity and replay, working context | 3 |
| antigravity-runtime, autobyteus-runtime, claude-runtime, codex-runtime, acp-runtime, grok-runtime, deepseek-runtime | Append eligibility, turn starts, stop, native ingest | 1, 3 |
| compaction, streaming, conversation-view, phone | Recovery, published order and display consumers | passing through |
| others | Conversation-order row fixture; mandatory guards | 3, 7 |

Unpicked: definitions, packages, skills, projects, tools and MCP do not decide how declared changes ride an input; no tool set, prompt or membership changes. All other runtime settings/installation, applications, CLI, node, migration, release and client features have no change to setup, API, persisted shape/ownership or UI. Host edits are comments only. Expanded after IMP-14: the synthetic history helper used by conversation-order and compaction-card also builds rows (not a catalog test file); rerun the three-file harness.

| Name or owner | Command | Tests found |
| --- | --- | --- |
| Port, removed names, metadata and row shapes | Case-insensitive regex on every path from pnpm test-catalog:files for all groups; see IMP-plan.txt; rg over helpers and fixtures too | 38 files plus agent-run-execution-profile-fixtures and stoppable-agent-run |
| AgentRun, composite, ingest, replay, five posters, handle, compositions | Same inventory and owner regex in IMP-plan.txt | 258 candidates incl. incidental references, fake launchers and unchanged source contracts |

| Test path or case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| tool-list-update-service DEC-006 / AC-010 | running-agent-updates | Replace | 001,003,005 | Real restored tools + skills, wake, single save and append modes, no second delivery |
| skill-update-notice-service, skill-update-notice-parts, native-skill-notice-history | running-agent-updates | Needs Update / Add | 004,007,008 | Busy input, metadata and fixed-clock native replay |
| agent-run-input-preface, agent-run-input-row-order, input-shown-preface, platform-notice-identity, agent-run-manager, usage-limit-listener, execution profile fixture | agent-runs | Needs Update / Add | 002,004,006–008 | List contract, every input kind, six sources, return and failure isolation, fixed-clock external replay |
| platform-input-preface-memory, present-as-notice-memory | ts-agent | Needs Update / Add | 007,008 | Tag validation, source and trace order; remove null-input form |
| external-runtime-user-message-identity, message-sender-recording, runtime-memory-event-accumulator, runtime-memory-system-task-notification | memory | Needs Update | 007,008 | Row shape, no extra user row |
| background-task-notice-service, model-router, restart-notice, restart-resumer, account-change-notice, restart-reminder-preface, runtime-handover-notice-service | respective producer groups | Needs Update / Add | 002–004,007 | Writer identity, preface, settlement and already claimed reminder |
| configured-agent-execution-handle, message-sender-runtime-marks | collaboration | Needs Update | 007 | Assert member suppression at presentation |
| agy-stop-keeps-the-run, standalone-application-host-lifecycle, history-frames-writers, syntheticRunHistory (H-mixed: two labelled notices) | antigravity-runtime, app-runtime, others | Needs Update | 006–008 | Port doubles and row fixture |
| preface-notice-order, restart-reminder-service, team-change-notice-source, team and Org follows-definition, contained-team-boundary, runtime-handover-notice-transition | run-history, restart-resume, teams, orgs, runtime-switch | Still Valid | 003,008 | Old records and individual source APIs unchanged |
| All other selected tests and search hits, including gated identity/runtime suites, peer member, update notification, phone and stoppable helper | all | Still Valid | 001–008 | Unchanged consumers, behavioral or unrelated matches. Live and API/UI coverage to API/E2E |

Selected: IMP-01, 04–07, 14–18 (narrow tests); prerequisites and gates in Checks Run. No catalog test file was added, removed or moved. Counts from the catalog inventory before changes and the same group queries after fixture changes.

### Group Evaluation

| Group | Files before → after | Answer | Reason |
| --- | --- | --- | --- |
| agent-runs | 128 → 128 | Still one feature | Input dispatch, identity, claims and row order |
| antigravity-runtime | 63 → 63 | Still one feature | Stop/next-turn double follows the port |
| app-runtime | 119 → 119 | Still one feature | Standalone host lifecycle double |
| background-tasks | 13 → 13 | Still one feature | Completion post and its carried notice |
| collaboration | 159 → 159 | Still one feature | Member event and adapter behavior |
| memory | 83 → 83 | Still one feature | Record existing event forms and identities |
| model-routing | 21 → 21 | Still one feature | Request posted to router agent |
| others | 59 → 59 | Existing cross-feature exception | Multi-writer history harness still spans core, server, clients; no feature-specific suite moved here |
| restart-resume | 28 → 28 | Still one feature | Wake, reminder claim, restart and account notices |
| running-agent-updates | 15 → 15 | Still one feature | Coupled skill and tool changes, history and append; IR-002 adds busy overlap, edit and read failure cases to two existing suites |
| runtime-switch | 24 → 24 | Still one feature | Hand-over marker semantics |
| ts-agent | 126 → 126 | Still one feature | Ingest, tag and working context |

## Checks Run

### IR-002 / CR-001

Same L environment. Commands, exact test filters and check dates are in the linked headers. No base merged. The only production delta since IR-001 is SkillUpdateNoticeService; the two integration files exercising it were rerun, not the unrelated tests that shared the original commands. IMP-27/28/29 had only the Test Impact Plan unstaged. The probe was copied from [CRR-001](evidence/code-review-001/one-save-tool-and-skill.probe.ts.txt) to the path in IMP-29 and removed after use; no change to the probe. Its timing samples supplement the deterministic assertions in IMP-28.

| Check | Command or steps | Commit | Env | Exercises | AC | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-26 | Vitest: single save and late/failed reads | bcc057f7e8 + tests from 3e4a622f34 and plan | L | Both claim paths before fix | 004,006 | Fail (expected) | [log](evidence/IMP-26.txt) | 3 failed, 1 passed. Splitting on skill header gave 3 pieces (two copies); no preface for edit or retry |
| IMP-27 | `pnpm -C autobyteus-server-ts test:integration:prepare` | d6caa10ba1 | L | Rebuilt server and prerequisites | 004,006 | Pass | [log](evidence/IMP-27.txt) | Integration test prerequisites are present. |
| IMP-28 | Server Vitest: tool-list-update-service, skill-update-notice-service, skill-update-notice-parts | e7b4f606b9 | L | Shared claim, edit during preface, return, failed post and read; restored and busy inputs | 001,003–006 | Pass | [log](evidence/IMP-28.txt) | 90 passed (31, 36, 23). Snapshot failure injected by retry test |
| IMP-29 | Server Vitest: crr-probe, both “this change” variants | e7b4f606b9 | L | Real services, composite and AgentRun; immediate and 30 ms runtime doubles | 004 | Pass | [log](evidence/IMP-29.txt) | Both tallies: {"tools x1, skill x1":100}. Old-rule control filtered |
| IMP-30 | `python3 scripts/check_licensing.py` | badeef9c25 | L | Licensing | all | Pass | [log](evidence/IMP-30.txt) | Licensing is consistent. |
| IMP-31 | `python3 scripts/check_repository_artifact_hygiene.py` | badeef9c25 | L | Tracked files | all | Pass | [log](evidence/IMP-31.txt) | 137050 |
| IMP-32 | `pnpm -C autobyteus-server-ts typecheck` | badeef9c25 | L | Production and test types | all | Pass | [log](evidence/IMP-32.txt) | 0 production; test baseline 711 in 242 files |
| IMP-33 | `pnpm check:test-catalog` | badeef9c25 | L | Test grouping | all | Pass | [log](evidence/IMP-33.txt) | 3829 test files in 83 groups |
| IMP-34 | `pnpm check:module-cycles --ticket` | badeef9c25 | L | Module graph | all | Pass | [log](evidence/IMP-34.txt) | 0 new reciprocal folder pairs |
| IMP-35 | `nice -n 10 pnpm -C autobyteus-web typecheck` | b52647924d | L | Web and cross-package imports | all | Pass | [log](evidence/IMP-35.txt) | 0 production; test baseline 84 in 34 files |
| IMP-36 | `scripts/check_secrets.sh origin/personal..HEAD` | b52647924d | L | Ticket range including rework evidence | all | Pass | [log](evidence/IMP-36.txt) | 19 commits, no secrets found |

IMP-34 ticket target origin/personal and base `c73c82f468`, HEAD `badeef9c25`, no warnings or findings. IR-002 evidence through IMP-34: `b52647924d`. Both typechecks matched their baselines. The local fix does not change what an eligible notice says, the row stream or scheduling policy. The busy post is now in flight as soon as its read starts, not after it finishes. Delivery uncertainty retains the existing at-least-once guarantee. Live verification remains outstanding.

### IR-001

Environment L = local environment above. Each linked file gives the commit, time, tool versions and exact command including filters on line 2. For Vitest rows the table names the selection; use that line (with a fresh HOME) to repeat it. Long logs are excerpted with the unabridged local path in the file (/tmp/imp-1070.DEygTj/). Evidence through IMP-22 committed at `af7d73d7e5`. These are implementation checks, not API/E2E acceptance.

| Check | Command or steps | Commit | Env | Exercises | AC | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Server Vitest: restored run and single save | 6fcba3cc35 + test diff | L | Tool/skill service reproductions | 001,003 | Fail (expected) | [log](evidence/IMP-01.txt) | 3 failed before fix, 23 filtered |
| IMP-02 | `pnpm -C autobyteus-ts build` | 72b6ca2319 | L | Core dist | 007,008 | Pass | [log](evidence/IMP-02.txt) | [verify:runtime-deps] OK |
| IMP-03 | `pnpm -C autobyteus-server-ts test:integration:prepare` | b7d3173523 | L | Server build, SDKs and integration prerequisites | 001–008 | Pass | [log](evidence/IMP-03.txt) | Integration test prerequisites are present. |
| IMP-04 | Core Vitest: platform-input-preface and present-as-notice memory | 6e7b79190d | L | Tag and ingest | 007,008 | Pass | [log](evidence/IMP-04.txt) | 16 passed |
| IMP-05 | Server Vitest: native-skill-notice-history, input-shown-preface, agent-run-input-preface, preface-notice-order | 6e7b79190d | L | Native and external history, old records and port | 002,006–008 | Fail | [log](evidence/IMP-05.txt) | 36 passed incl. all 4 native and 11 old-order cases; 2 failed external, see 06 |
| IMP-06 | Server Vitest: tool, background, restart, router, input-shown-preface | 9fb2fc9202 | L | Restored input, wake, single save, busy posts, append modes and external writer | 001,003–005,007 | Pass | [log](evidence/IMP-06.txt) | 81 passed in 5 files including 30 tools and 13 external |
| IMP-07 | Server Vitest: 24 files listed on line 2 | 9fb2fc9202 | L | Skills, AgentRun, member, memory, restart, hand-over, team, AGY, standalone | 002–008 | Pass | [log](evidence/IMP-07.txt) | 454 passed in 24 files |
| IMP-08 | `pnpm check:test-catalog` | ef7e64bbcb | L | Test membership | all | Pass | [log](evidence/IMP-08.txt) | 3829 test files in 83 groups |
| IMP-09 | `python3 scripts/check_licensing.py` | ef7e64bbcb | L | Licensing | all | Pass | [log](evidence/IMP-09.txt) | Licensing is consistent. |
| IMP-10 | `python3 scripts/check_repository_artifact_hygiene.py` | ef7e64bbcb | L | Tracked imports and paths | all | Pass | [log](evidence/IMP-10.txt) | 137011 |
| IMP-11 | `pnpm -C autobyteus-web guard:localization-boundary` | ef7e64bbcb | L | Web boundary for localization | 007 | Pass | [log](evidence/IMP-11.txt) | [guard:localization-boundary] Passed. |
| IMP-12 | `pnpm -C autobyteus-web audit:localization-literals` | ef7e64bbcb | L | Web strings | 007 | Pass | [log](evidence/IMP-12.txt) | zero unresolved findings |
| IMP-13 | `pnpm -C autobyteus-web exec nuxt prepare` | ef7e64bbcb | L | Nuxt harness prerequisites | 007 | Pass | [log](evidence/IMP-13.txt) | Types generated in .nuxt. |
| IMP-14 | `pnpm test:conversation-order --maxWorkers=1` | ef7e64bbcb | L | Web boundary and conversation order | 007,008 | Fail | [log](evidence/IMP-14.txt) | 2 failed suites on syntheticRunHistory, 11 writer tests passed; see 16 |
| IMP-15 | `pnpm test:native-input-history --maxWorkers=1` | 7ea05b8506 | L | Accepted input history, standalone and team member | 007,008 | Pass | [log](evidence/IMP-15.txt) | 2 passed |
| IMP-16 | `pnpm test:conversation-order --maxWorkers=1` | 38c9833d3c | L | Boundary plus cross-stack conversation, compaction, history writers | 007,008 | Pass | [log](evidence/IMP-16.txt) | 85 passed (50 + 24 + 11); [guard:web-boundary] Passed. |
| IMP-17 | Core Vitest: metadata, memory ingest, request assembler | 7ea05b8506 | L | Mixed hand-over and notices, trace ids, working context | 007,008 | Pass | [log](evidence/IMP-17.txt) | 28 passed |
| IMP-18 | Server Vitest: agent-run-input-preface | 7ea05b8506 | L | Six sources, take/settle failures independently, return, append and blocking | 002,005,006,008 | Pass | [log](evidence/IMP-18.txt) | 12 passed |
| IMP-19 | `pnpm check:module-cycles --ticket` | 7ea05b8506 | L | Module graph | all | Pass | [log](evidence/IMP-19.txt) | new reciprocal folder pairs: 0 |
| IMP-20 | `pnpm -C autobyteus-server-ts typecheck` | 7ea05b8506 | L | Server source and tests | all | Pass | [log](evidence/IMP-20.txt) | 0 production; test baseline 711 in 242 files |
| IMP-21 | `pnpm -C autobyteus-web typecheck` | 7ea05b8506 | L | Web, Electron, scripts and cross-package imports | all | Pass | [log](evidence/IMP-21.txt) | 0 production; test baseline 84 in 34 files |
| IMP-22 | `pnpm check:test-catalog` | 7ea05b8506 | L | Final test membership | all | Pass | [log](evidence/IMP-22.txt) | 3829 test files in 83 groups |
| IMP-23 | `scripts/check_secrets.sh origin/personal..HEAD` | af7d73d7e5 | L | Ticket commit range | all | Pass | [log](evidence/IMP-23.txt) | 12 commits, no secrets found |
| IMP-24 | `python3 scripts/check_repository_artifact_hygiene.py` | af7d73d7e5 | L | Tracked files incl. review and evidence | all | Pass | [log](evidence/IMP-24.txt) | 137041 |
| IMP-25 | `python3 scripts/check_licensing.py` | af7d73d7e5 | L | Licensing incl. evidence | all | Pass | [log](evidence/IMP-25.txt) | Licensing is consistent. |

- Failure origins: IMP-01 used only the test change committed as `d3ac8c3199`. The real services exposed the first-only selection and blocked wake. IMP-06 reran all three successfully. IMP-05: setting an event time did not freeze the external recorder's Date.now; fixed the test clock and used actual platform sender ids. IMP-06 reran both external cases. IMP-14: the synthetic helper still passed the former nullable row field. Replaced with a list and made H-mixed exercise two notices; IMP-16 reran the entire harness. No outstanding failed checks.
- IR-001 reuse: production for that round final at `b7d3173523`; later changes are tests, docs and evidence only. IMP-17 and IMP-18 rerun the two suites extended after IMP-16 started. The long Nuxt logs include startup/import warnings and expected missing files in new test memory directories. No typecheck baselines modified. Whitespace check against the design commit is clean; against the ticket base there is an extra EOF blank line in upstream evidence/prototype-after.txt (not modified in IR-001).
- IMP-19 ticket mode: target origin/personal and merge base `c73c82f468`, HEAD `7ea05b8506`; no warnings or findings. No base merged this round. Delivery must run the integrated gate on its own commit.
- Not run: live providers, real restart, full API or client journeys, whole groups (including the remainder of others). Those need independent downstream selection and execution. This change did not alter a global bootstrap or require a whole-suite implementation check.

## Frontend Rendered-Result Check

Not Applicable to implementation: core/server data and order only, no frontend or interaction design change. IMP-15/16 check the existing web consumer and writers, not the appearance of a real session. Real app inspection remains part of AC-007.

## Downstream Coverage Hints And API / E2E Execution Still Required

1. **AC-001 / R-1**: use a real server, stop after a turn establishes the tool and skill snapshots, add a tool and edit a skill, restore and send one message. Verify runtime input (not just rows): tools, skill, message in one turn; next message clean. This reproduces the reported delay.
2. **AC-003 / R-1**: repeat with an actual restart/update wake as first input. Verify the wake reaches the runtime with both notices immediately and the claimed reminder does not repeat. Delayed notices were observed in real wake histories.
3. **AC-007**: inspect live and reopened app rows for both triggers, then queue a second input during work. The native loop commonly consumes such a batch in one millisecond. Compare identities and order, not merely counts. IMP-05/06 supply deterministic timing tests; IMP-16 supplies cross-stack checks.
4. Independently select remaining affected group coverage including running-turn eligibility (AC-005): Claude/native, turn-start-only tools on Codex and ACP, no AGY append. Reuse unchanged checks above. No live gate was enabled in implementation.
