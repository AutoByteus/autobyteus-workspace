# Round 3 · Reuse the memory-owned interruption marker

## Solution and approval basis
Ready · SR-002 · autobyteus-98 / module-dependency-r3-trace. Approved requirements SR-001 (18cbcc002b, DEC-001–002), Solution Designer within user direction; user informed in conversation as recorded in requirements-doc.md. No separate design approval required, no supplements, Product changes or prior review of this increment. Finalization not authorized.
Authorities read 2026-12-13 UTC: solution-designer references/design-principles.md, design-examples.md examples 6, 9–12, root DESIGN.md (especially 1, 3–6, 9–13), TESTING.md, AGENTS.md and autobyteus-server-ts/AGENTS.md. Relevant glossary, journal contract and data migration guideline §2 checked. No conflict. Canonical evidence: [investigation-notes.md](investigation-notes.md), paths relative to repository; C = autobyteus-ts, S = autobyteus-server-ts.

## Current-state read and intended change
E1, A1: a stored fact is named independently by the writer, prompt code and journal. No wrong output today. Make the two literal consumers reference the existing core memory constant directly. **Share the name, not the decision about what to do with the record.** No new service, wrapper, DTO, module or shared folder.

## Architecture investigation evidence
| Observation in notes | Decision | Remaining check |
|---|---|---|
| E1–E3, A1, A5 · real interrupt path and existing memory leaf | Writer needs the type, not a second selector or the whole memory subsystem | Actual writes, prompt and failures |
| E4–E5, A3 · file-backed records, source handling, independent journal vocabulary | Keep switch and interruptionLine local, change only its case label | Old and new data; compare output |
| E6, A2 · compiled exports, Node and TS resolution, prepare chain | Use existing workspace subpath; no new dependencies or build order | Clean candidate packaging |
| A4–A5 · modeled value edges at 18cbcc002b | No new SCC, package direction or pair predicted; existing folder coupling unrelated | Committed-tree comparison |
| E7, A3 · independent test oracles | Keep literals in expectations and stored samples | Run tests by impact |

## Use cases, production paths and spine narratives
- **UC-001 · contract.** C/src/memory/operation-boundary-trace.ts:3 exports OPERATION_BOUNDARY_TRACE_TYPE. At module load the runner and journal take that binding via the two edges below; the same module's selector already uses it. No look-up by string, dynamic resolution, runtime registry or dependency on a server from core. Missing binding must fail the build/load, not fall back to another spelling. [E1,E6,A1–A5]
- **P1 · UC-002 · main write and result.** Agent.interrupt → AgentRuntime.interrupt checks worker and active turn, matches requested turn and signals it. Worker stop can also interrupt an active turn. AgentWorker runs AgentTurnRunner for the turn; on interruption, the runner retains completed tool facts, finalizes pending ones, then asks MemoryManager to append the turn boundary (now with the imported marker), then P2. MemoryManager supplies defaults, RawTraceItem serializes, FileMemoryStore → RunMemoryFileStore persists. The runner notifies, applies interruption status and returns interrupted; the requesting runtime waits for settlement with its own timeout. Idle and wrong turn refuse before this path; duplicates/timeouts do not append on request. No manager skips writes/projection, not notification. Non-interruption success/error and failures inside existing operations retain their original control flow. [E2,E3,E5,A1]
- **P2 · UC-003 · bounded projection within P1.** MemoryManager.projectWorkingContextForNextLlm gets ordered traces, uses getOperationBoundaryNoteContent for the fenced turn, repairs incomplete tool protocol with committed facts, and inserts a nonempty cancellation note as a system message only if absent. Ignore wrong turn/type/event; no synthetic note when selection fails. Next input remains active. No change to eligibility, status, ordering or error handling. [E3,E6]
- **P3 · UC-004 · journal update/read and return.** WorkJournalRunUpdater schedules on TURN_INTERRUPTED for an attached run with memory, waits for recorder idle, calls WorkJournalService.ensureCurrent. Direct ensure/rebuild callers enter there too. Service serializes per run, may reuse valid closed files, renders open, invalidated or requested segments via raw file source → normalization → WorkJournalFileRenderer.render → nonToolRecordLine. Tool records bypass this switch. Matching the imported marker alone calls interruptionLine; retain timestamps, links, counts, reason parsing and generic fallback. Service writes derived files and manifest as before, notifies on change and returns the package. Errors go to direct callers; background updater logs instead of failing a run. No call from the runner to the journal. [E4,A3,A5]

## Data contract and persisted data / state transition
**Unchanged; no migration required.** No added or changed record, model, event, wire field or payload. For fixed ID/time/turn/sequence the JSONL line still has id, ts, turn_id, seq, trace_type = 'operation_boundary', content (private cancellation note) and source_event = 'AgentTurnInterruptedEvent'. E5–E6 confirm field mapping and round-trip. No change to Markdown bytes, journal renderer revision, rebuild policy, search or derived views. Example: a record with “Reason: user_interrupt.” yields “Turn interrupted by the user.” in P3. With the same type but a different source event it still displays that line; P2 must not select that record. No conversion, dual interpretation or storage access at startup.
Migration guideline §2: (1–3) no new meaning, shape or history prerequisite; existing read/write path, no inspection of user data. (4–7) nothing to convert, discard, retry, freeze, register, scan or back up. (8–10) existing references unchanged; prove via AC-002–004 and E7/A3 witnesses. Migration-specific examples, inventory of deployed histories and migration review N/A.

## Task design health assessment / ownership overlap
Refactor needed now: **yes**, Boundary Or Ownership Issue. E1 proves two copies of a fact with a usable domain owner. Structural triggers: ownership overlap → retire both copies; several forms and capability reuse → trace stop and user interruption, projection and automatic/on-demand journal paths separately; derived presentation → check old and new records, leave both interpretations local. Missing reason/selection already has explicit handling. Existing two-way folder dependency warrants checking for a backward dependency: A4–A5 show this specific leaf cannot call back. Not a split coordinator; selection and display are different decisions. No new shape, hidden binding, compatibility path, naming change, shared abstraction, responsibility overload or required exception to principles. No new design finding deferred.

## Ownership map and boundary encapsulation
All paths and line anchors below at f711865e43; same sources at SR-001. No lifecycle owner moves.
| Owner | Decides | Holds or writes | Creates | Starts | Publishes to | Used by | Does not own |
|---|---|---|---|---|---|---|---|
| Memory marker and selector · C/src/memory/operation-boundary-trace.ts:1–11, existing | Stored identity; which note qualifies for projection | Immutable marker only | No run object | Nothing | Named exports | UC-001, P1/P2/P3 | Timing (runner) or rendering (journal) |
| AgentTurnRunner · C/src/agent/loop/agent-turn-runner.ts:106–140, modified | When and in what order to settle and record | Now repeats marker; after, passes binding | Scope and append input | Settlement, append, projection | Notifier, status, worker | P1 | Stored spelling or serialization (memory) |
| MemoryManager · C/src/memory/memory-manager.ts:419–490, existing | Note content, assignment and projection steps | Trace via store; working context | RawTraceItem and system message | Store append, repair | Ordered history and next context | P1, P2 | Interruption admission (runtime), journal text (renderer) |
| WorkJournalService · S/src/agent-work-journal/services/work-journal-service.ts:80–88,197–280, existing | Serialize, reuse, render and update | Derived files via store | Manifest/package | Read/render/write | Direct callers, subscribers | P3 | Source records (memory) or per-line wording (renderer) |
| nonToolRecordLine · S/src/agent-work-journal/rendering/non-tool-record-lines.ts:40–81, modified | Non-tool presentation | Now repeats marker; after, references binding; no state | Line/message/omission | No I/O | File renderer | P3 | Prompt eligibility (memory), journal persistence (service) |

The public interrupt call enters the runtime's existing admission/settlement logic; ensureCurrent is a governing service, not a forwarding shim. Off-path scheduling, recorder drain, storage, notifications, tool translation, hashing and failure isolation stay with their existing owners [E2–E5,A3]. A normalizer still exposes traceType; the renderer never interprets raw JSONL or calls a live agent.

## Dependency rules, interfaces and reusable structures
1. P1 uses a **value** import of OPERATION_BOUNDARY_TRACE_TYPE from `../../memory/operation-boundary-trace.js`; P2 already has the marker. No import of the manager, barrel, selector or server for this purpose.
2. P3 uses that **value** from `autobyteus-ts/memory/operation-boundary-trace.js` through the declared package, not a sibling source path. No new package entry, dependency version, alias or export. The leaf uses RawTraceItem only as a type; retain zero outgoing runtime imports.
3. No new public interfaces, base types, adapters, generic registry or domain names. Existing marker is minimal; a shared predicate would either weaken P2 or narrow P3. Importing event or agent implementation in the server to obtain the value would invert the relationship. Keep tool-result interruption distinct. [E1,E3,E4,A1–A5]

## Target subsystem / folder / file mapping and removal
Draft and final allocation coincide. Each file keeps its current role and location. Both replacements belong in the same increment:
| Path | Change and removal | Retained |
|---|---|---|
| autobyteus-ts/src/agent/loop/agent-turn-runner.ts | Import as above and replace only traceType literal at :125 | Existing append input, memory guard, events and order |
| autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts | Import as above and replace only switch case literal at :67 | Entire interruptionLine, dispatch order and fallback |

Clean cut: no fallback string, alias, forwarder or dual dispatch. Existing constant and selector unchanged. Compatibility is through the identical stored value, not legacy code. Keep current test bytes, including independent literal expectations. No new production file; no test changes expected. If a durable gap requires it, limit added assertions to the corresponding existing focused runner, memory or journal test in E7; no broad harness or fixture rewrite.

## Sequence, build and verification
1. Record impact map before tests per TESTING.md. Reproduce E1; make both replacements, inspect actual diff and check one production literal. Verify named exports in the compiled path and run actual graph on clean commits (`pnpm check:module-cycles --ticket` before integration; strict default on latest fetched integrated target after each refresh and at delivery). Record mode, SHAs, pair changes, all warnings. No claim of removing the broader agent/memory pair.
2. AC-002/003: focused runner, memory, scripted event-sequence golden and runtime interruption/stop/follow-up cases (E7). AC-004: renderer incl. unchanged-lines golden, service/updater and real file-backed work-journal-neutral-vocabulary E2E (A3,E7). Demonstrate old literal vs actual new record, reason variants, prompt/visibility distinction, guard and fallback controls. No snapshot re-recording. Prefer existing proof plus test-owned disposable probes for missing edge cases. Keep product data, user nodes and providers out.
3. AC-001: the new workspace import triggers a fresh-start check. A2: server prebuild/pretypecheck → prepare:source → prepare:shared builds C dist (only new import target), application-sdk-contracts and application-backend-sdk, then Prisma; web typecheck also calls that prepare before Nuxt. No extra prebuild in clean proof. Run cheap gates (both typechecks, licensing/hygiene, conditional codegen and contract gates by diff) and once-per-ticket guards per TESTING.md. API/E2E: fresh clone of committed candidate, frozen install alone, prove the affected gate and host desktop Linux ARM64 job in workflow order per TESTING.md:237–305 (separate clean starts if needed); document exact limits. No build step/gate or packaging changes, so no additional hosted dispatch under rule 12. Do not mask an unrelated clean failure with extra setup; compare base and escalate if needed.
4. Isolated temporary HOME/data and clean test environment, private loopback network for integration, browser or Nuxt work; no host services including 8000/8001, user credentials or real nodes. Verify impact after any base refresh, reuse valid evidence; do not broaden to full suites absent reason. No rule edits or release. Recheck scope and seek separate authorization before target merge and push.

## Design walk
| Walk | Result | Check |
|---|---|---|
| UC-001 | Pass | Two named bindings, existing owner, no runtime back path or hidden string replacement. A4 is a model, not candidate evidence. |
| UC-002 | Pass | Writer substitutes same value inside existing guard only. No added record on refusal/timeout; shutdown and failure exits unchanged. |
| UC-003 | Pass | Same note by ordered type/turn/event, no-match and dedupe retained; no dependency on renderer. |
| UC-004 | Pass | Both update paths include literal-equivalent old/new and unmatched-source records; unchanged closed reuse, missing reason, unknown type and failures. |
| Overlap, dependency, removal | Pass | One fact reconciled at two existing sites. Package relation already present; both literal copies removed, zero compatibility paths. |

## Change Scope
UC-001/002/004 only per file table; UC-003 passes through. No shape change for derived consumers. Keep memory definition, serialization, ID generator, projection, journal layout, client surfaces, event names, migrations, frozen code, public interfaces, rules, tooling and unrelated cleanup untouched. 90 FU-007 stays in the existing plan. New follow-ups: none.

## Task size and architectural risk
**task_size: Small; architectural_risk: Low.** Two local value substitutions plus imports across two existing consumers. Payload inventory: no modified record/fixture/Markdown output. Structural surface: two direct references, not a new owner or package relationship; A1–A5 and E6 bound the resolution risk. No material contract, persistence, lifecycle, concurrency, privacy, security, route, deployment or boundary behavior change. Tradeoff: a static package import instead of a copy, acceptable because the exported module has no runtime dependencies. Escalate as Design Impact before expanding scope if the real graph introduces cycles, built resolution needs packaging changes, semantics diverge or evidence requires a new owner. Changed intended behavior is a Requirement Gap, not a local workaround.
