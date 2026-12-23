# Design Review Report: autobyteus-49

Result: **Fail (Design Impact)**, ARCH-REV-001. The separate message pipe is the right design. Two points need a revision before implementation (AR-001, AR-002), and one check is recorded as still open although it is now settled (AR-003).

Paths are under `autobyteus-server-ts/` unless noted.

## Review Round Meta

- Upstream: [requirements-doc.md](requirements-doc.md), [investigation-notes.md](investigation-notes.md), [design-spec.md](design-spec.md), [solution-revision-record.md](solution-revision-record.md). Supplements: none.
- Relevant solution revisions: SR-001, SR-002. Review record: [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-001.
- Round: 1. Trigger: architecture package at commit e9a1c08a46. Prior round: none. Latest authoritative round: 1.
- Evidence basis: source at e9a1c08a46 (base 0b243f0d3e); a module graph built with the TypeScript parser; probe R1 below, run on the real worker source.

## Routing Classification Review

- Size Medium, risk High. Independent review required: Yes. The rationale holds: the channel to every application backend moves, and a migration deletes user files without a backup.

## Use Cases And Behavior Basis

- Overall basis status: Confirmed. Scope guardrail: Confirmed. Findings traceable to an approved ID: Yes. Remaining ambiguity: none.
- Missing use cases: none. AutoByteus ending without stopping the worker is an existing path of UC-001/UC-002 that the design walk covers only for the message writer (AR-002).
- Statements about existing code, opened:
  - E1 (supervisor `start`), E2 (one `writeFrame`), E3 (client decodes per chunk): correct.
  - E4 (nothing reads the logs): correct for production source.
  - E6 (both hosts migrate before any application starts; a failure is only logged): correct, `src/server-runtime.ts:184-203`, `src/standalone-application-host/start-standalone-application-host.ts:144-153`. The precedent differs in one way that matters: AR-001.
  - E7 (one path, short and long folder names): correct, `src/application-storage/utils/application-storage-paths.ts`.
  - "A closed pipe fails the writer as a closed stdout does today": true for the writer, incomplete for stdout (AR-002).
  - "Retry finds only what is left": false (AR-001).

| UC | Status | Alignment | Trigger and evidence | Spines and outcome | Review status | Action |
| --- | --- | --- | --- | --- | --- | --- |
| 001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | None |
| 002 | Passing | Pass | Pass | Fail on the closed-pipe path | Needs Correction | AR-002 |
| 003 | New | Pass | Pass | Fail on the retry | Needs Correction | AR-001 |
| 004 | Passing | Pass | Pass | Pass | Confirmed | None |
| 005 | Changed | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Area | Result | Evidence |
| --- | --- | --- |
| Present, classified, decided | Pass | `Boundary Or Ownership Issue`; refactor now |
| Supported by the design | Pass | One stream carried two subjects; the split removes the cause. The rejections of a log filter and of Node's `ipc` channel hold |

## Data Contract Verdict

| Message | Fields | Identity and lifecycle | Flows walked | Checked against real dependencies | Layers follow it | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Worker message pipe (3), shapes unchanged | Pass | Pass | Pass | Pass (P1, P2, R1) | Pass | Pass |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence sufficient | Choice proportionate | Migration safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| Old `worker.stdout.log` files | Discard, by registered migration | Pass | Pass | Fail: the retry | Fail (AR-001) |

What the request asked to check:

- **Complete:** Pass. The log is written only at `applications/<folder>/logs/worker.stdout.log`, and no backup or copy of it is made by current code or by a migration. Listing directories also reaches folders without a record and folders of applications no longer installed.
- **Narrow:** Pass on the first run (one file name, regular files only). Fail on a retry (AR-001).
- **Never blocks a start:** Pass. The runner turns an exception into `FAILED` and continues, and the migration holds back no capability.
- **No earlier migration writes the file:** Confirmed; details in AR-003.

## Spine Inventory Verdict

| Spine | Readable, named, one owner per node, in call order | Attached | Verdict |
| --- | --- | --- | --- |
| DS-001 | Pass | N/A (primary) | Pass |
| DS-002 | Pass | Pass, at `ApplicationBackendHost` | Pass |
| DS-003 | Pass | N/A (primary) | Pass |

## Boundary Encapsulation Verdict

| Owner | Entry point clear, internals internal, no bypass | Verdict |
| --- | --- | --- |
| `ApplicationEngineClient`, `ApplicationWorkerSupervisor`, `WorkerOutputRedactor` | Pass | Pass |

## Existing Capability / Subsystem Reuse Verdict

| Need | Decision | Verdict |
| --- | --- | --- |
| Message writing, redaction, limits | Existing owners kept | Pass |
| One-time removal | Existing migration runner | Pass |

## Ownership Overlap Verdict

| Item | Owner | Holds against the code |
| --- | --- | --- |
| Descriptor number | constant in `runtime/protocol.ts` | Pass |
| Log paths | storage layout; the migration's frozen literal is required by the guideline (section 4) | Pass |
| Redaction rules | `WorkerOutputRedactor` | Pass |

## Dependency Graph Verdict

- Graph of the current code at e9a1c08a46 (TypeScript parser, type-only imports included): 84 modules, 63 pairs that import each other. In this area: `application-agent-tools <-> application-engine` and `application-engine <-> application-orchestration`. The change only keeps them (FU-001).
- The planned graph is explicit: Pass. New edges: `runtime/application-worker-supervisor.ts -> runtime/protocol.ts` inside the module, the migration to `domain/`, the registry to the migration.
- Claims about imports ("no new edge between modules", "imports only `domain/`"): Pass.

| Common dependency break | Added or extended | Verdict |
| --- | --- | --- |
| Cycle between modules | No; kept: FU-001 | Pass |
| Edge back against a spine | No | Pass |
| Lower-level module on a higher one | No | Pass |
| Boundary bypass | No | Pass |
| Hidden dependency | No; the worker entry passes the stream in | Pass |
| Unused or missing edge | No | Pass |

## Interface Boundary Verdict

| Interface | Subject, responsibility, identity | Generic risk | Verdict |
| --- | --- | --- | --- |
| Redactor hooks with a message stream; `JsonLineFrameWriter` without `writeLine` | Pass | Low | Pass |

Empty indirection check: N/A, no interface is added.

## Subsystem, File And Placement Verdicts

| Item | Verdict | Notes |
| --- | --- | --- |
| Six engine files, each with one owner | Pass | |
| Migration folder, test folder, registry entry | Pass | As the guideline lays out |

## Reusable And Shared Structures Verdict

- Pass. No structure is repeated or widened. Derived consumers of the log: none. Vocabulary: "message" in the documents is the code's "frame"; no second meaning.

## Removal / Decommission And Legacy Verdict

| Item | Named | Replacement clear | Verdict |
| --- | --- | --- | --- |
| `writeLine`, `rawStdoutWrite` | Pass | Pass | Pass |
| The message writer on stdout | Pass | Fail: its error listener on stdout has no replacement | Fail (AR-002) |
| Fallback to stdout, compatibility path | None planned | N/A | Pass |

## Change / Refactor Safety And Example Adequacy Verdicts

- Pass. Both ends of the pipe change together; no temporary seam. No further example is needed.

## Design Walk Verdict

- Repeated for UC-001 to UC-005. Two walks do not reach the approved outcome: the retry of UC-003 (AR-001) and stdout after AutoByteus has ended (AR-002). Both are scored in the category that caused them.

## Material Premise Validation

### MP-001: one old log cannot be removed, and the next start retries

- Requirement: REQ-003, AC-004 (UC-003). Basis: `Contract`; AC-004 names the case.
- Path: `unlink` fails for one application -> the migration returns `FAILED` -> applications start and write new output to `worker.stdout.log` -> next start: `runPending` skips only records that succeeded (`src/app-data-migrations/app-data-migration-runner.ts`) -> `execute` lists every folder again.
- Reachability: Reachable. Consequence: AR-001.

### MP-002: AutoByteus ends without stopping its workers

- Requirement: preserved behavior "every application package runs unchanged"; UC-002. Basis: `System`: AutoByteus crashes or is killed while an application runs. One coincidence.
- Support: the worker has a path for exactly this. `rl.on("close")` in `application-worker-entry.ts` runs the application's `onStop`, then exits.
- Path: AutoByteus ends -> stdin closes -> `onStop` -> the application prints -> EPIPE on stdout.
- Reachability: Reachable. Consequence: AR-002.

### MP-003: the migration itself is cut off, and a start within 15 minutes skips it as `RUNNING`

- It needs a kill inside a few file deletions and a restart in that window. Not Reachable in normal use; no finding.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail**

## Findings

### AR-001: a retry deletes the new logs of every application

- Type: Design Impact. Severity: High. Category 2. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-002, REQ-003 ("once"), AC-003 ("new output stays"), AC-004.
- Problem: the design says a "retry finds only what is left". That holds for the two migrations it follows, because nothing writes their files any more. Here the new code writes the same path. When one old log cannot be removed, the next start also deletes the clean new logs of all other applications. While that one file stays unremovable, this repeats at every start, so no developer log survives a restart.
- Evidence: MP-001; the design's checklist items (5) and (7); `remove-old-model-routing-logs-migration.ts` as the precedent.
- Required update: let the migration tell an old log from a new one, so that a retry leaves new logs alone, and add to AC-004's test that another application's new output survives the retry. One way: remove a file only when it contains a message (`{"jsonrpc":"2.0"`), as frozen knowledge of the old shape. Every old log of a worker that answered holds one, and a new log holds none unless the application prints that text itself. The checklist's cost answer changes, because content is then read. If you prefer to accept the loss, that is a change to REQ-003 and AC-004, to be decided there and told to the user.
- Proportionate: one check in one new file; no journal or backup.
- Recipient: Solution Designer.

### AR-002: after AutoByteus ends, an application's own output now crashes its worker

- Type: Design Impact. Severity: High. Category 10. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: the preserved behavior "every application package runs unchanged"; UC-002.
- Problem: today `JsonLineFrameWriter` puts the only `error` listener on `process.stdout` (`src/application-engine/runtime/json-line-frame-writer.ts`, constructor). When the writer moves to the new pipe, stdout has none. A print to the closed stdout then becomes an uncaught exception, the crash handler exits with code 1, and the application's `onStop` is cut off.
- Evidence: MP-002 and probe R1.

  **R1, 2026-12-23** (real worker source at e9a1c08a46, unchanged and with the design's change; Node 22.23.2, Linux; a test application whose `onStop` prints three times with a step after each; the host killed with SIGKILL):

  | `onStop` prints with | Today | With the design | Design plus an `error` listener on stdout |
  | --- | --- | --- | --- |
  | `console.log` | all steps finish, exit 0 | `EPIPE` at the second print, exit 1 | not run |
  | `process.stdout.write` | all steps finish, exit 0 | `EPIPE` at the first print, exit 1 | all steps finish, exit 0 |

- Required update: name the owner that keeps an `error` listener on stdout after the writer has left it (`WorkerOutputRedactor` already owns that stream's `write`), correct the UC-001 sentence in the Design Walk, and add a test: host ends, `onStop` prints more than once and still finishes.
- Proportionate: one listener and one test.
- Recipient: Solution Designer.

### AR-003: the predecessor check is still written as open

- Type: Design Impact, documentation only. Severity: Low. Category 2. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-003; guideline section 4, "Registry order and late predecessors".
- Problem: the design says "All others: none (check when implementing)". The guideline wants every earlier migration classified in the design.
- Evidence, checked over all 48 migration folders and `frozen/`: only two migrations touch `applications/`.
  - `20261204_application_short_folders` renames folders and creates `workspace/`; it never writes a log. Either order works, as the design says.
  - `20260803_custom_provider_readable_identity` opens only `db/platform.sqlite` in each folder. The design does not name it.
  - All others work under `memory/`, `projects/`, `extensions/`, `agents/` and other named places outside `applications/`. Those that walk definition folders write only `agent-config.json` and `team-config.json`.
- Required update: record this result in place of the open check. No follow-up migration is needed.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 7 | AR-001, AR-003 |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 7 | AR-002 |
| 11 | Design Walk | 10 | |

Overall 9.5 (average, for the summary only). The bar is 9.5 in every category; categories 2 and 10 miss it.

## Classification

Design Impact.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- The engine from an installed desktop app was not run, by the prototype or by this review. Validation should run it once.
- After a rollback to an older build and a second update, logs written in between keep their answers, because the migration has already succeeded. The project's rules ask for no rollback support; the release notes should mention it.

## Latest Authoritative Result

- Review Decision: Fail (Design Impact)
- Material-Premise Gate: Pass
- Score: overall 9.5; category 2: 7 (AR-001, AR-003); category 10: 7 (AR-002)
