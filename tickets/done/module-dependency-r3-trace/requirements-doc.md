# Round 3 · One meaning for an interrupted-turn trace
## Document Status
- Approved · SR-001 · module-dependency-r3-trace, autobyteus-98. 2026-12-13 UTC.
- Requested by: user directly, “Let's go with round 3 the same approach slow and steady”. Requirements owner: Solution Designer. Authorities read: solution-designer/SKILL.md, references/{requirements-engineering,ticket-scope,finding-the-cause,project-documents,handoff}.md, repository and server AGENTS.md, TESTING.md. Evidence E1–E7 in investigation-notes.md.
- Approved by Solution Designer within the direction, 2026-12-13, after re-reading Task 98 (unchanged); user informed in this conversation: “I’ve approved Round 3’s scope: memory owns the stored `operation_boundary` label, the agent decides when to write it, and the journal decides what readers see.” Exact requirements baseline: SR-001, UC-001–004, REQ-001–004, AC-001–004, DEC-001–002, QR-001. No behavior-defining supplements.

- Delivery authority: [DEC-003 / SR-003](round-3-finalization-approval.md) supersedes the original merge and push hold only. The SR-001 behavioral baseline is unchanged.

## Problem and desired outcome
The agent and journal each repeat an interruption marker already defined by memory. Their current values agree, but a change made in only one place could make a prompt miss the cancellation or a journal print the internal note. Maintainers need one production definition, not new behavior. People stopping a run, the next model turn, and people or agents reading a journal must see the same results as before.

## Use cases
| ID · kind · status | Supported trigger and actor | Current steps → result; alternatives or refusal | Desired | Validity / basis |
|---|---|---|---|---|
| UC-001 · Contract · Changed | Maintainer following the stored interruption marker from writer to both readers | Three production spellings agree but can diverge independently. No runtime error today. | One authoritative production spelling, no reverse dependency to a caller, no new cycle. | Supported Normal Scenario · 98 group C / rank 3, E1 |
| UC-002 · System · Refactored | Interrupt an active agent turn during model or tool work; include shutdown interrupt | Keep completed facts, settle unfinished tools, record one boundary per handled interruption with memory, prepare next context and report interruption. No memory: no write. Idle/stopped or wrong turn: refuse, no boundary. A repeated request or waiting timeout does not itself write one. Normal completion and unrelated error handling stay separate. | Same as current | Supported Normal Scenario; shutdown and refusal are Supported Explicit Edge Scenarios · E2,E5,E7 |
| UC-003 · System · Passing through | Prepare the next prompt after interruption | Retain accepted input and completed work, fence incomplete calls, use the latest matching turn/type/interruption-event note once. No new note for absent, empty, nonmatching or already present content. | Same as current | Supported Normal Scenario · E3,E6,E7 |
| UC-004 · User/System · Refactored | Journal updates on interruption or a person/agent reads or rebuilds a run's journal from existing traces | For open or closed records, display an interruption line by record type, not prompt eligibility. Missing reason falls back to a plain line. Never include the private instructions in this line. Other entries retain their own render/omit/fallback behavior. | Same as current | Supported Normal Scenario; old records and rebuild are supported explicitly · E4,E7 |

Rejected: inventing a new interruption by hand-editing user storage is unsupported. Synthetic input variations check existing predicates; they do not establish new import, repair or replay features.

## Scope Guardrail
- **In scope:** UC-001, UC-002 and UC-004, only the identity of this single trace kind. Preserve UC-003.
- **Out of scope:** trace ID creation (90 FU-007), event names, interruption policy, recovery, tool result classification, journal wording and parsing, migration, other ownership work, rules and build/gate configuration. No release or access to user data or running nodes (including 8001). Only DEC-003 authorizes a target merge and push.
- **Non-goals:** fewer two-way pairs this round, general trace vocabulary, line-count cleanup, performance changes.
- **Preserved behavior boundary:** UC-002–004, REQ-002–004 and AC-002–004; no change in serialized bytes for a fixed input or provider-visible instruction.
- **Prerequisites:** none identified. **Review authority:** tie blocking findings to these IDs. New policy, scope or product behavior requires renewed approval; separate unrelated concerns.

## Requirements and traceability
| ID · required | Use cases | Requirement and rationale | Evidence / decision | Acceptance |
|---|---|---|---|---|
| REQ-001 | UC-001–004 | Exactly one production definition controls the interruption marker; no independently editable copies at the other sites. Keep dependency direction toward the owner; do not introduce a cycle. | E1,E6 / DEC-001 | AC-001 |
| REQ-002 | UC-002 | Preserve the write conditions, ordering, count and full record for an interrupted turn, including trace_type 'operation_boundary', source_event 'AgentTurnInterruptedEvent', reason, turn, ID, sequence and timestamp semantics. | E2,E5 / DEC-002 | AC-002 |
| REQ-003 | UC-003 | Preserve which note and committed facts reach the next prompt, preventing a duplicate instruction or reopening unfinished tool work. | E3,E6 / DEC-002 | AC-003 |
| REQ-004 | UC-004 | Preserve the type-based journal translation of historical and new records, irrespective of matching a prompt's turn or event; no exposure of the internal cancellation text. | E4,E7 / DEC-002 | AC-004 |

## Acceptance criteria
| ID / requirement / use case | Conditions → required observations incl. alternatives | Verification intent |
|---|---|---|
| AC-001 / REQ-001 / UC-001–004 | Three definitions/spellings become one production literal used by all three sites. No new pairs or cyclic path; any warnings explained. Both consumers resolve in the real build, not only test aliases. | Inspect source and actual compiled resolution, dependency comparison and applicable fresh-start checks. Independent literal fixtures remain. |
| AC-002 / REQ-002 / UC-002 | Interrupt model work and tool work; one boundary following tool settlement with unchanged fields and event order. No boundary introduced for idle/mismatched, successful or ordinary failed turns. Stop reason and no-memory path unchanged. | Focused runner/runtime tests, event golden and fixed-input serialization comparison; inspect unchanged guards for alternates. |
| AC-003 / REQ-003 / UC-003 | Correct latest note once on next context; completed facts kept and unfinished protocol fenced. Wrong turn, type or source alone must not select a note; re-projection does not duplicate it. | Prompt and real memory projection checks with controlled histories; check follow-up behavior. |
| AC-004 / REQ-004 / UC-004 | Old literal and newly emitted records give identical journal output for equivalent inputs: “Turn interrupted by the user.”, “Turn interrupted (runtime_stop).” or “Turn interrupted.” with no parsed reason. No system-note body. Nonmatching prompt source alone cannot hide a boundary. Unknown types retain generic Record fallback. | Compare renderer and real file-backed journal paths including rebuild; use disposable records only. |

## Quality, contracts and data continuity
- QR-001 · AC-001–004: compatibility and reliable operation across the core and server, including existing stored records; check built output and old-record behavior. No public API or dependency version change.
- The paths read/write raw JSONL and generate derived Markdown. No data change to enact, no acceptable loss, reset, forced regeneration, downtime or user-data access. Existing interpretation, visibility, retention and storage ownership unchanged. No migration or external service needed.
- UI/UX, Product evidence, interaction approvals and supplemental artifacts: N/A, no experience change. No material unresolved assumptions. Risk: source alias checks may not prove installed resolution (E6); require actual build evidence.

## Decisions
| ID | Reasoning and decision | Owner / status |
|---|---|---|
| DEC-001 | The user's Round 3 request continues the approved incremental method. The first open rank-3 fact is independently verifiable, with three actual sites today. Address only that fact now. ID generation has a different owner and tests, so leave it separate. The direction is not permission to push, merge, edit rules or start another round. | Solution Designer within user direction · Decided |
| DEC-002 | The stored label agrees today; the two readers ask different questions. Preserve the existing label and each reader's decision, not a new spelling, shared filtering policy or migration. Keep independent compatibility checks so simultaneous drift cannot pass unnoticed. | Solution Designer · Decided |
| DEC-003 | After DR-001 verified the one-owner improvement and preserved behavior, the user answered the explicit merge/push, checkout update and cleanup question: “Of course round three if it's it's improvement let's yeah let's finalize round three”. Authorize Round 3 only: archive, merge --no-ff and push to personal after required checks, safely update the checkout and clean up this increment. No release, deployment or new stage. See round-3-finalization-approval.md. | User directly · Decided 2026-12-13 UTC |

## Architecture phase input and readiness
Map UC-001–004 from definition to write, projection and journal; verify actual owner, dependency graph, build paths and regression coverage. Decide technical references after approval. Supported paths, refusal behavior, measurable constraints, data continuity, traceability and scope checked; content ready. No user decision needed for this basis. Separate delivery authorization recorded in DEC-003.
