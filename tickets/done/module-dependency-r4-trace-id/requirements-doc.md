# Round 4 · One owner for the raw-trace ID format

## Document Status

- Status: Approved · SR-001
- Package: `module-dependency-r4-trace-id`, Task autobyteus-98 (project_f34a9537-07d7-449a-b78f-16368f1aa619), Round 4.
- Requested by: the user directly, in the Solution Designer's conversation, 2026-12-13: "Yeah you will plan according to your own planning you know go ahead" (answering my Round 4 proposal: the raw-trace ID fix, plan item 3's second half).
- Requirements owner: Solution Designer. Date 2026-12-13 UTC.
- Approved by: Solution Designer within the direction (user informed in the conversation), after re-reading Task 98 (unchanged). Baseline: SR-001, UC-001–004, REQ-001–004, AC-001–004, DEC-001–004.
- Behavior-defining supplements: none.
- Authorities read: solution-designer SKILL.md; references/requirements-engineering.md, ticket-scope.md, finding-the-cause.md, handoff.md, project-documents.md; AGENTS.md. Evidence E1–E9 in [investigation-notes.md](investigation-notes.md).

## Problem And Desired Outcome

Core memory owns how a new raw-trace ID is made (`createRawTraceId`: time plus a random UUID, so traces written in the same millisecond never share an ID, which compaction requires). The server's memory writer, used for Codex and Claude runs and for a native run's failure record, builds the same ID with its own copy of the format. The two agree today, but a change to one would not reach the other: for example, the uniqueness fix of autobyteus-90 had to be made in core while the server copy happened to be safe already. Desired: one production definition of the generic format, used by both; nothing a person, a model or a reader of the stored data sees changes.

## Stakeholders, Actors And Outcomes

- Maintainers: one place to change the ID format.
- People running Codex, Claude or AutoByteus agents, and the readers of their memory (history, compaction, Work Journal, memory search): unchanged results.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Contract · Changed | Maintainer follows how a new raw-trace ID is made | Two production definitions of `rt_<ms>_<uuid>`: core `createRawTraceId` and the server writer's literal (E1, E2) | One definition, owned by core memory; the server writer uses it. No new dependency direction or cycle | Supported Normal Scenario · Task 98 group C, 90 FU-007, analysis rank 3 |
| UC-002 | System · Refactored | A Codex or Claude run publishes events; the server records them (user input, assistant text, reasoning, tool call and result, notices, compaction boundary marker) | Each record without a supplied ID gets `rt_<Date.now() ms>_<uuid>`; tool pairing, compaction boundary and switch watermark use the IDs as opaque strings (E4, E5) | Same shape, same time source, same uniqueness, same use downstream | Supported Normal Scenario · E4, E5 |
| UC-003 | System · Refactored | An AutoByteus (native) turn fails; the server appends the failure record into the native raw-trace file | ID made by the server copy (E5) | Same as UC-002 | Supported Normal Scenario · E5 |
| UC-004 | System · Passing through | A caller supplies its own ID (the runtime-switch marker `rt_runtime_switch_<hash>`) | The supplied ID is kept as given (E3, E5) | Unchanged | Supported Normal Scenario · E3 |

### Rejected Or Unclear Scenarios

- Unifying the other `rt_` formats (tool `_call`/`_result`, `rt_recovery_`, `rt_runtime_switch_`): they are different facts, made on purpose (E3). Rejected for this round; not a defect.
- Hand-editing stored IDs or parsing their parts: no supported reader parses them (E4). Not a scenario.

## Scope Guardrail (Mandatory)

### In Scope

UC-001–UC-003: the server writer's generated ID uses core's `createRawTraceId`. UC-004 preserved.

### Out Of Scope

The other ID formats (E3); trace types and event names (Round 3 FU-002); the writer's other fields, sequence numbers, timestamps; compaction, history, journal; any rule file or gate; user data or running nodes (especially 8001); release, deployment; target merge and push without the user's separate permission.

### Non-Goals

Fewer folder pairs (none is expected); a general trace-ID service or a shared helper folder; changing the ID's time source.

### Preserved Behavior Boundary

REQ-002–REQ-004 and AC-002–AC-004: same ID shape, time source, uniqueness, supplied-ID handling and record bytes apart from the random part.

### Prerequisites

None identified.

### Review Authority

Blocking findings trace to UC/REQ/AC IDs here. Standing user rule: independent architecture review before implementation and independent code review before merge, regardless of size.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Exactly one production definition makes the generic raw-trace ID (`rt_<ms>_<uuid>`); the server writer uses it, keeps no copy of the format and no longer imports a random-UUID source for it. Dependencies point from the server to core memory; no new cycle or folder pair. | E1, E2, E8 · DEC-001 |
| REQ-002 | UC-002, UC-003 | A record written through the server writer without a supplied ID gets an ID of the same shape as today: `rt_` + the build time in milliseconds (`Date.now()`) + `_` + a random UUID. Two records built in the same millisecond get different IDs. | E2, E7, E9 · DEC-002 |
| REQ-003 | UC-004 | A supplied ID is stored exactly as given. | E3, E5 |
| REQ-004 | UC-002–UC-004 | Every other field of the record, the sequence numbers and the stored bytes (apart from the random part of a generated ID) stay as today; existing stored records read unchanged. | E4, E6 · DEC-003 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep` over active production sources finds the generic format built only in core's `createRawTraceId`; the server writer calls it and has no `randomUUID` import. `pnpm check:module-cycles --ticket` reports no added pair and no finding. Server and core typechecks pass. | Source inspection, ticket graph check, prepared typechecks; the built server resolves the import (built output or packaged import check). |
| AC-002 | REQ-002 · UC-002, UC-003 | With the clock fixed, two records appended through the writer without IDs in the same millisecond get different IDs, both `^rt_<that ms>_<uuid>$`. A Codex/Claude-style record and a native failure record both get such IDs. | Server writer unit test(s) with a fixed clock; existing writer, accumulator, sequencer and recorder tests stay green. |
| AC-003 | REQ-003 · UC-004 | `buildRawTrace({ id: 'rt_runtime_switch_…', … })` keeps the given ID. | Existing runtime-switch recorder test; writer test with a supplied ID. |
| AC-004 | REQ-004 · UC-002–UC-004 | For fixed inputs, the stored JSONL record matches today's apart from the random part of a generated ID; existing records in a memory folder read as before (history, journal). | Writer tests comparing the stored record; existing memory/journal tests; no fixture changes. |

## UI, Interaction, And Experience Requirements

Not applicable: no visible change.

## Quality And Non-Functional Requirements

No performance or startup change (one function call replaces a template string).

## Data Continuity And Acceptable Loss

All stored data stays readable as is; nothing is converted; no loss.

## External Contracts And Dependencies

Node's `crypto.randomUUID` (through core). The built core package's `./*` export (E7).

## Supplemental Artifacts

None.

## Assumptions

The server's build and typecheck rebuild core first (`prepare:shared`), so the built core has `createRawTraceId`.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user asked me to plan Round 4 and go ahead. The next item of the agreed plan is analysis rank 3's second fact (90 FU-007). One fact, one owner, no behavior change. This direction is not permission to merge, push, release or start Round 5. | Solution Designer within the user's direction · Decided |
| DEC-002 | Keep the time part as `Date.now()` at build time, as today, rather than the caller's `ts`: `ts` may be seconds or milliseconds or a provider time; changing it would change behavior for no gain. `createRawTraceId()` with no argument gives exactly today's behavior. | Solution Designer · Decided |
| DEC-003 | The other `rt_` formats (E3) are different facts with their own reasons (tool identity, recovery, idempotent switch marker). Leave them; they are not drift copies and not follow-ups. | Solution Designer · Decided |
| DEC-004 | Standing user rule: this round gets an independent architecture review before implementation and an independent code review before merge, although it is small. | User, 2026-12-13 (Round 3) · Applies |
| DEC-005 | After DR-001 verified the round, the user answered the finalization question: “Yes yes and no need to ask me it's already the pattern”. Authorizes Round 4 finalization: archive, `--no-ff` merge and push to `personal` after the required checks, safe update of the user's checkout, cleanup. No release or deployment. Standing from now on for this refactoring series: a verified round is finalized without asking again (scope, release or any `Needs user` decision still goes to the user). | User, 2026-12-14 · Decided |

## Traceability

UC-001 → REQ-001 → AC-001; UC-002/003 → REQ-002, REQ-004 → AC-002, AC-004; UC-004 → REQ-003, REQ-004 → AC-003, AC-004.

## Architecture Phase Input

Map UC-001–004 through the writer's `buildRawTrace` and its callers; confirm the existing import edge, the build chain and the tests that pin the format; decide the server test change.

## Readiness Check

### Content Ready For Approval

Problem, use cases with status and evidence, scope, measurable criteria, data continuity, decisions and rejected scenarios recorded. No `Needs user` decision. No requirement depends on uncertain technology (E7 measured the function).

### Approved Basis Ready For Design

Approved by the Solution Designer within the user's direction; design may start.
