# Design Review Report: autobyteus-49

Result: **Pass**, ARCH-REV-002. The design is ready for implementation. The three findings of ARCH-REV-001 are resolved; there are no new ones.

Paths are under `autobyteus-server-ts/` unless noted.

## Review Round Meta

- Upstream: [requirements-doc.md](requirements-doc.md), [investigation-notes.md](investigation-notes.md), [design-spec.md](design-spec.md), [solution-revision-record.md](solution-revision-record.md). Supplements: none.
- Relevant solution revisions: SR-001, SR-002, SR-003. Review record: [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-002.
- Round: 2. Trigger: design revision SR-003 at commit 1929de61c0. Prior round: 1 (Fail). Latest authoritative round: 2.
- Evidence basis: source at base 0b243f0d3e, unchanged on the branch (documents only); the module graph of ARCH-REV-001; probe R2 below, run on the real worker source.

## Routing Classification Review

- Size Medium, risk High. Independent review required: Yes. The rationale holds: the channel to every application backend moves, and a migration deletes user files without a backup.

## Use Cases And Behavior Basis

- Overall basis status: Confirmed. Scope guardrail: Confirmed. Findings traceable to an approved ID: Yes. Remaining ambiguity: none.
- Missing use cases: none. UC-002 now names the case that AutoByteus ends without stopping the application.
- Statements about existing code, opened:
  - E1 (supervisor `start`), E2 (one `writeFrame`), E3 (client decodes per chunk): correct.
  - E4 (nothing reads the logs): correct for production source.
  - E6 (both hosts migrate before any application starts; a failure is only logged): correct, `src/server-runtime.ts:184-203`, `src/standalone-application-host/start-standalone-application-host.ts:144-153`.
  - E7 (one path, short and long folder names): correct, `src/application-storage/utils/application-storage-paths.ts`.
  - P3 (what ends the worker when AutoByteus is killed): correct, repeated in R2.
  - P4 (every version's messages start with `{"jsonrpc":"2.0"`): correct. `jsonrpc` is the first member of every message in all nine commits of `application-worker-entry.ts` and all seven of `application-worker-host-bridge-client.ts`.
  - P5 (earlier migrations): correct, as checked in round 1.
- Requirements clarified in SR-003 (UC-002, UC-003, REQ-002, REQ-003, AC-004; AC-007 new): same intent, approved by the Solution Designer within the Task's direction.

| UC | Status | Alignment | Trigger and evidence | Spines and outcome | Review status | Action |
| --- | --- | --- | --- | --- | --- | --- |
| 001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | None |
| 002 | Passing | Pass | Pass | Pass, also when AutoByteus is killed | Confirmed | None |
| 003 | New | Pass | Pass | Pass, also on a retry | Confirmed | None |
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
| Worker message pipe (3), shapes unchanged | Pass | Pass | Pass | Pass (P1, P2, R2) | Pass | Pass |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence sufficient | Choice proportionate | Migration safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| Old `worker.stdout.log` files | Discard, by registered migration | Pass | Pass | Pass | Pass |

- **Complete:** the log is written only at `applications/<folder>/logs/worker.stdout.log`, and nothing copies it. Listing directories also reaches folders without a record. A log without any message stays; it holds no answers.
- **Narrow:** one file name, regular files only, and only when the file holds a message. A retry keeps the logs written since the update.
- **Never blocks a start:** the runner turns an exception into `FAILED` and continues; the migration holds back no capability.
- **Dispositions, retry, predecessors, cost:** all stated. The read stops at the first message; a log without one is read once to its end.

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
| Errors of the two output streams | `WorkerOutputRedactor`, which already owns their `write` | Pass |
| Errors of the message stream | `JsonLineFrameWriter` | Pass |
| What an old log looks like | the migration (frozen literal) | Pass |

## Dependency Graph Verdict

- Carried from ARCH-REV-001; the source did not change. Graph of the current code at e9a1c08a46 (TypeScript parser, type-only imports included): 84 modules, 63 pairs that import each other. In this area: `application-agent-tools <-> application-engine` and `application-engine <-> application-orchestration`. The change only keeps them (FU-001).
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
| The message writer's error listener on stdout | Pass | Pass: the redactor's | Pass |
| Fallback to stdout, compatibility path | None planned | N/A | Pass |

## Change / Refactor Safety And Example Adequacy Verdicts

- Pass. Both ends of the pipe change together; no temporary seam. No further example is needed.

## Design Walk Verdict

- Pass. Repeated for UC-001 to UC-005, with the failed removal and its retry, and with AutoByteus killed while an application runs. Each reaches its approved outcome, and each rule has an owner.

## Material Premise Validation

### MP-001: one old log cannot be removed, and the next start retries

- Requirement: REQ-003, AC-004 (UC-003). Basis: `Contract`; AC-004 names the case.
- Path: `unlink` fails for one application -> the migration returns `FAILED` -> applications start and write new output to `worker.stdout.log` -> next start: `runPending` skips only records that succeeded (`src/app-data-migrations/app-data-migration-runner.ts`) -> `execute` lists every folder again.
- Reachability: Reachable. Consequence: AR-001, resolved in SR-003.

### MP-002: AutoByteus ends without stopping its workers

- Requirement: preserved behavior "every application package runs unchanged"; UC-002. Basis: `System`: AutoByteus crashes or is killed while an application runs. One coincidence.
- Support: the worker has a path for exactly this. `rl.on("close")` in `application-worker-entry.ts` runs the application's `onStop`, then exits.
- Path: AutoByteus ends -> stdin closes -> `onStop` -> the application prints -> EPIPE on stdout.
- Reachability: Reachable. Consequence: AR-002, resolved in SR-003.

### MP-003: the migration itself is cut off, and a start within 15 minutes skips it as `RUNNING`

- It needs a kill inside a few file deletions and a restart in that window. Not Reachable in normal use; no finding.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass**

## Findings

None open. The resolution of AR-001, AR-002 and AR-003 is in [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-002.

**R2, 2026-12-23** (real worker source at 0b243f0d3e; Node 22.23.2, Linux; a test application whose `onStop` prints three times with a step after each; the host killed with SIGKILL):

| `onStop` prints with | Today | Pipe only | Pipe and the redactor's two listeners |
| --- | --- | --- | --- |
| `console.log` | finishes, exit 0 | cut off after step 1, exit 1 | finishes, exit 0 |
| `process.stdout.write` | finishes, exit 0 | cut off before step 1, exit 1 | finishes, exit 0 |
| `console.error` | cut off after step 1, exit 1 | the same | finishes, exit 0 |
| `process.stderr.write` | cut off before step 1, exit 1 | the same | finishes, exit 0 |
| An uncaught error while AutoByteus runs | exit 1 | exit 1 | exit 1 |

In the four `onStop` runs, standard output held a message with today's source and none with the pipe.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 10 | |

Overall 10. Categories 1, 2, 5, 10 and 11 were scored again in this round; the others are carried from ARCH-REV-001.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`; then `/solution_designer` for information.

## Residual Risks

- The migration has no prototype. AC-003 and AC-004 cover it, including a message split across two read chunks.
- The engine from an installed desktop app was not run. Validation should run it once if one is available.
- After a rollback to an older build and a second update, logs written in between keep their answers. The design records this for the release notes.
- An application that itself prints `{"jsonrpc":"2.0"` loses its new log if the migration has to retry. This needs a failed removal as well, so it needs no change.

## Latest Authoritative Result

- Review Decision: Pass
- Material-Premise Gate: Pass
- Score: overall 10; no category below 10
