# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/anthropic-thinking-prefix-binding/requirements-doc.md` (SR-002, Approved)
- Upstream Investigation Notes: `tickets/in-progress/anthropic-thinking-prefix-binding/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/anthropic-thinking-prefix-binding/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/anthropic-thinking-prefix-binding/design-spec.md` at docs commit `d7c15d4506`
- Supplemental Task Artifacts Reviewed: `probes/turn-replay-probe.ts`, `evidence/probe-run2-no-overwrite-green.json`, `evidence/probe-run3-overwrite-red.json` (structure only)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/anthropic-thinking-prefix-binding/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: `Architecture Design Complete` from `/solution_designer` (SR-002)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `origin/personal` `2a697882e3` (worktree `codex/anthropic-thinking-prefix-binding`); every code statement below was opened at its lines. Module graph: `scripts/module-cycles/check.mjs --base 2a697882e3` on a simulation commit that adds the design's planned imports (store → `utils/media-file-kind`, store → `llm/utils/media-input-sanitizer`, `llm-phase` → new classifier and outcome file, runner → outcome file, classifier → `provider-error`, server path policy → `autobyteus-ts/memory/store/memory-file-names`).

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: new persisted run-owned media folder with deletion of unreferenced files, and a new resend outcome in the turn loop's failure path. Both are material persistence and control-flow changes.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Design approval is `Not required` (the Task delegates design decisions), not `Pending`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: the history must replay the bytes the model first saw (REQ-001); a reasoning refusal is recovered once by discarding all kept reasoning and resending in the same turn (REQ-003); a run stuck before the upgrade continues (REQ-004); pinned media is bounded (REQ-005), local (REQ-006), and old snapshots load unchanged (REQ-007).
- Relevant existing behavior and evidence confirmed: media are url strings re-read per request (`llm/utils/media-input-sanitizer.ts:69-107`, `llm/utils/media-payload-formatter.ts:48-58,125-150`); one writer of new messages (`memory/memory-manager-working-context-controller.ts:74-91`); the reasoning strip and its first-request re-bind (`memory/retained-reasoning-prefix-binding.ts:15-35`); `settleFailed` (`agent/loop/llm-phase.ts:381-421`) and the runner's exhaustive switch (`agent/loop/agent-turn-runner.ts:72-104`); the recovery boundary (`memory/llm-request-recovery.ts:63-103`); restore needs a snapshot (`memory/restore/working-context-snapshot-bootstrapper.ts:33-38`); memory-sync leaf exclusion (`autobyteus-server-ts/src/memory-sync/shared/memory-sync-path-policy.ts:72-88`).
- Scope guardrail confirmed: In scope UC-001/002/003/009; preserved UC-004..UC-008; out of scope remote URLs, Codex/Claude SDK runtimes, the founder's live run.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable: Yes (AR-001 → REQ-005/AC-006/UC-005; AR-002 → REQ-001/REQ-002; AR-003 → REQ-001/REQ-005).
- Remaining material ambiguity: none in the requirements.
- Use cases missing from the design: none. I also walked the compaction summary request, which replays kept thinking (`agent/loop/llm-phase-summary-port.ts:113-121`). It is not a second stuck path: a refused cached summary falls back to the transcript request (`memory/compaction/compaction-summarizer.ts:46-61`), and the main request then takes DS-002.
- Statements about existing code, opened at their lines: AF-001 to AF-008 hold, with one exception. The DS-003 narrative's statement that "every message-removing change … reaches the disk only through persist" is false for compaction (AR-001). AF-004's "only appends between capture and settle" leaves out the pre-render protocol repair (`agent/llm-request-assembler.ts:96-99` → `memory/memory-manager-tool-protocol-safety.ts:102-103`, a replace and persist after capture). That repair keeps every message and its media, so R-003 still holds; the claim's wording is imprecise only.

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Fail (pinnable-rule owner, AR-002; reference location, AR-003) | Needs Correction | AR-002, AR-003 |
| UC-002 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Passing through | Pass | Pass | Fail (prune after the compaction commit, AR-001) | Needs Correction | AR-001 |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-009 | Changed | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope | Linked | Complete | Consistent | Status / Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/turn-replay-probe.ts` + run2/run3 evidence | Pass | Pass | Pass | Pass | Pass (evidence only) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | design-spec, Task Design Health Assessment | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant`; reproduced by run3 | — |
| Refactor decision is explicit | Pass | No refactor; `memory-manager.ts` +1 line, deviation recorded (autobyteus-90 FU-001) | — |
| Refactor decision is supported | Pass | — | — |

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader | Identities, Relationships, Lifecycle | Flows Walked, Example Per Case | Checked Against Data And Dependencies | Layers Follow Without Mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Pinned media file (`working_context_media/<sha256><ext>`) | Pass | Fail: the reference is the file's absolute path, and prune removes every folder file whose absolute path is not named. The design does not answer the Data Migration Guideline checklist that DESIGN.md requires for persisted data. Item 8 (references) is where the run-folder location dependency gets decided (AR-003) | Pass | Pass (founder's snapshot structure; readers by extension) | Pass | Fail |
| Message media url strings | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Snapshot media strings + media folder | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | Old snapshots keep their paths. Prune touches only the media folder. The forward-looking reference question is AR-003, not this transition |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return/Event | Pass | Pass | Pass (`MemoryManager.discardPrefixBoundReasoning` → binding) | Pass | Pass | Pass | Pass (DS-001 at `LlmPhase.settleFailed`) | Pass |
| DS-003 | Bounded local | Pass | Fail: it claims one persist choke point. The compaction commit writes the snapshot through `AcceptedCompactionCommitter.commit` (`memory/compaction/accepted-compaction-committer.ts:29`) and installs without persist (`memory/memory-manager-compaction-coordinator.ts:393-396`) | Pass | Pass | Fail (skips the second snapshot writer) | Pass | Pass | Fail (AR-001) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MemoryManager` | Pass | Pass | Pass | Pass | `LlmPhase` → `discardPrefixBoundReasoning()` only; binding forbidden from `llm-phase.ts` |
| `WorkingContextSnapshotStore` | Pass | Pass | Pass | Pass | Only the store touches the media folder |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Media kind / limit | Pass | Fail | N/A | Fail | Reuses the kind and the limit, but restates the readers' "local media file" rule (AR-002) |
| Strip all reasoning | Pass | Pass | N/A | Pass | `bind`/`discard` share one private strip |
| Refusal → resend | Pass | Pass | N/A | Pass | Same shape as `size_refused`; data-bounded instead of counted, reason recorded |
| Error texts | Pass | Pass | N/A | Pass | `textsOf` moves to `provider-error.ts` |
| Content-addressed copies | Pass | Pass | Pass | Pass | Server `received_files` is cross-node and server-side; the library cannot use it |
| Durable write | Pass | Pass | N/A | Pass | `replaceFileDurably` extended to `Buffer` |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "Is this source a local media file the readers read from disk" | `llm/utils/media-payload-formatter.ts:48-58` (`isValidMediaPath`: media extension, access, regular file) with the dispatch order at `:125-150` (data:, http(s), then local), used by the sanitizer at `llm/utils/media-input-sanitizer.ts:69-76`; planned: store's pinnable rule (not data:/http(s), media extension, regular file) | Separate owners ("no rule is duplicated") | Fail | Both compute the same value from the same input. A change to what the readers treat as a local file (for example `file://` or `~` sources) would need edits in both places. If only the reader changes, those media stay unpinned and REQ-001 breaks silently (AR-002) |
| Folder layout of a run's working-context files | `memory/store/working-context-snapshot-store.ts:38-43` | One owner | Pass | — |
| Strip all prefix-bound reasoning | `memory/retained-reasoning-prefix-binding.ts:24-34` | One owner | Pass | — |
| Error texts | `llm/errors/context-length-refusal.ts:41-47` | One owner (moved) | Pass | — |
| Refusal → resend | `agent/loop/agent-turn-runner.ts:81-87` | Separate owners | Pass | Different bound (count plus compaction vs. data) and different end; shared part is one assignment |
| Which files the media folder may hold, after a snapshot write | controller `persist` (planned) vs. compaction committer `commit` (`accepted-compaction-committer.ts:19-30`) | Not examined: the design names only `persist` | Fail | The second snapshot writer never prunes (AR-001) |

## Dependency Graph Verdict

Module graph of the current code, type-only imports included: `scripts/module-cycles/check.mjs --base 2a697882e3` (TypeScript 5.9.3) on a simulation commit that adds every planned edge. Result: `new reciprocal folder pairs: 0`; autobyteus-ts depth 2 edges 299 → 301 and depth 3 edges 348 → 350, pairs unchanged (42/47). `llm/` and `utils/` import nothing from `memory/` (checked), so `memory/store → llm/utils` and `memory/store → utils` point forward. The server → `autobyteus-ts` edge follows the package direction. The same import already exists in `agent-memory/services/raw-trace-file-source-service.ts:2`.

The planned graph is explicit: `Pass`. Collaborators come by constructor (store from `agent-factory.ts:113`; the only production `new MemoryManager` is `agent-factory.ts:114`). No lookup is added. A null store is the existing in-memory or test mode, and `persist` already writes nothing in it.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | checker: 0 new pairs | — | Pass |
| Edge back against a spine | No | — | — | Pass |
| Lower-level module depending on a higher one | No | store → `llm/utils` constant and `utils` kind; both lower | — | Pass |
| Boundary bypass | No | `llm-phase.ts` → binding forbidden | — | Pass |
| Hidden dependency | No | — | — | Pass |
| Unused or missing edge | No | each edge has a spine step | — | Pass |

Each claim about imports: `Pass` (the "same import already used by agent-memory" claim was verified).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `pinMedia(agentId, source)` | Pass | Pass | Pass | Low | Pass |
| `pruneMedia(agentId, referenced)` | Pass | Pass | Pass | Low | Pass (matching rule: AR-003) |
| `discard()` / `discardPrefixBoundReasoning()` | Pass | Pass | Pass | Low | Pass |
| `isPrefixBoundReasoningRefusal(error)` | Pass | Pass | Pass | Low | Pass |
| `providerErrorTexts(error)` | Pass | Pass | Pass | Low | Pass |
| `LlmPhaseOutcome` `reasoning_refused` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `discardPrefixBoundReasoning` is the memory manager's existing boundary pattern (`memory-manager.ts:508`), not a new port.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| autobyteus-ts `memory/` | Pass | Pass | Pass | Pass | — |
| autobyteus-ts `agent/loop/` | Pass | Pass | Pass | Pass | — |
| autobyteus-ts `llm/errors/` | Pass | Pass | Pass | Pass | — |
| server `memory-sync/` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Logic | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Error texts | Pass | Pass | Pass | Pass | — |
| Local media file rule | Fail | N/A | Fail | Fail | Counted under AR-002 (category 5) |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `LlmPhaseOutcome` | Pass | Pass | Pass | N/A | Pass | — |
| Media url strings | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed with a decision for each: `Pass`. I checked readers the design does not list: the server's snapshot readers are only migrations and `memory-run-summary-builder.ts` (listing only); the work journal renders `llm_request_recovery` (`agent-work-journal/rendering/non-tool-record-lines.ts:75`), as for `size_refused`.

Vocabulary: `Pass` for meaning, but GLOSSARY.md's "Memory (of a run)" entry, which lists what a run keeps in its folder, is not in the inventory (AR-004).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory/store/working-context-snapshot-store.ts` | Pass | Pass | N/A | Pass | 44 lines today |
| `memory/memory-manager-working-context-controller.ts` | Pass | Pass | N/A | Pass | — |
| `memory/retained-reasoning-prefix-binding.ts` | Pass | Pass | N/A | Pass | — |
| `llm/errors/prefix-bound-reasoning-refusal.ts` | Pass | Pass | N/A | Pass | — |
| `agent/loop/llm-phase-outcome.ts` | Pass | Pass | N/A | Pass | `LlmPhaseOutcome` has one importer today (`agent-turn-runner.ts:18`) |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory/store/`, `agent/loop/`, `llm/errors/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `textsOf` | Pass | Pass | Pass | Pass | — |
| `LlmPhaseOutcome` in `llm-phase.ts` | Pass | Pass | Pass | Pass | No re-export |

Dead code found outside the touched files: `RunMemoryFileStore.writeWorkingContextSnapshot` / `writeWorkingContextSnapshotState` (`memory/store/run-memory-file-store.ts:453-466`) have no production caller, only tests. This is a third snapshot writer that would skip pinning and pruning if anything used it. Recorded as FU-001 in `follow-ups.md` (not urgent). The design may remove it in scope if it puts pruning on the store's write path (AR-001).

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Exists | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Old snapshots' original paths | No | Pass | Pass | Current data, same readers (REQ-007) |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–9 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Pin before merge; prune after write; data-bounded recovery; keep on restore | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`. My walk agrees with the design's walk for UC-001 (overwrite, over-limit, unreadable, remote, same image twice), UC-002 (kept reasoning; none left; `recoverySettled`), UC-003, UC-004, UC-006 (drop → persist → prune), UC-007, UC-008 and UC-009. It also covers the cached compaction summary under a refusal (transcript fallback), and the DS-002 loop bound: reasoning enters the context only through a successful response, so a refusal with nothing left goes to the generic path. It differs at:
- UC-005: the walk's "prune at the persist after commit" has no persist to attach to. After an after-final-response compaction (`agent/loop/llm-phase.ts` `finishCall` → `executeAfterFinalResponse`) the turn ends and the run goes idle. The compacted messages' pinned files stay until the next turn or restore (AR-001).
- Change inventory: GLOSSARY.md and `collaboration_model.md` § 3 are missing (AR-004).

## Material Premise Validation (Only When Needed)

### MP-001 — A run's memory folder moves to a new path after media were pinned in it

- Related approved requirement or established contract: REQ-001 ("also after a restore"), REQ-005; DESIGN.md "Persisted data and migrations" (answer the Data Migration Guideline checklist, item 8 References).
- Relevant use case(s): UC-001, UC-004.
- Initiating basis kind: `Operational` / `Contract`.
- Independent trigger or governing contract: a registered app-data migration that relocates run memory folders. Released precedents: `team-agent-memory-layout` (`fs.rename(sourcePath, targetPath)` l.154), `task-agent-own-run-v1` (l.129), `agent-org-flat-team-families-v1` (l.176). Folder-moving migrations rewrite only the references they list (`application-short-folders/application-folder-references.ts:23-31`, the run records; the snapshot is not among them).
- Support evidence: the migrations above are released; the Data Migration Guideline governs every such change.
- Forward path: startup migration moves `<memory>/agents/<old>/` → `<new>/` → the run restores → `WorkingContextSnapshotBootstrapper.bootstrap` → `persistWorkingContextSnapshot` (`working-context-snapshot-bootstrapper.ts:61`) → planned `pruneMedia`. Prune lists the new folder and builds new absolute paths. The snapshot names the old ones, so no file matches.
- Consequence: every pinned file of the run is deleted on the first persist, and its history then names missing files. Each image is dropped per request as "invalid" (`media-input-sanitizer.ts:99-106`), and the bytes cannot be recovered.
- Reachability: `Reachable` whenever a migration moves run folders without knowing about these strings. Nothing in the design or the run-storage docs tells a migration author about them.
- Review consequence / proportionate response: AR-003. Decide the reference rule and record it where migration authors read it; no new machinery.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Three Medium findings (categories 2, 3, 5) and one Low (category 11).

## Findings

### AR-001 — Compaction writes the snapshot without pruning (Design Impact, Medium, category 3 Data-Flow Spines)

- Protects: REQ-005, QR-001, AC-006 (UC-005). Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: DS-003 says every message-removing change reaches the disk only through `controller.persist`, so pruning there keeps REQ-005. Compaction does not go through it. `AcceptedCompactionCommitter.commit` writes the snapshot itself (`memory/compaction/accepted-compaction-committer.ts:29`), and the coordinator then calls `installOwned` with no persist (`memory/memory-manager-compaction-coordinator.ts:393-396`). After an after-final-response compaction the turn ends. The compacted messages' pinned files stay on disk until the next turn or restore, and stay for good if the run is never continued. AC-006's "compaction removes messages … unused pinned files are gone" and the test plan's "prune after compaction commit" have no step that does it. Who prunes after a compaction is left to implementation.
- Required update: name one owner that prunes after every snapshot write, compaction's included, and redraw DS-003 with it. Two options: (a) the coordinator prunes media after the committed write, next to its existing raw-archive `committer.prune` step; (b) pruning becomes part of the store's snapshot write, so every writer gets it. Correct the UC-005 row ("then it is persisted"), the DS-003 narrative and the walk row, and say which test proves it.
- Why proportionate: it moves one call to the right place; no new mechanism.
- Recipient: Solution Designer.

### AR-002 — The "local media file" rule gets a second owner (Design Impact, Medium, category 5 Ownership Overlap And Reuse)

- Protects: REQ-001 (every local media file is pinned) and REQ-002 (only what today is not sent stays unpinned). Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the readers decide which sources are local files: `mediaSourceToBase64` handles data:, then http(s), then `isValidMediaPath` (media extension, access, regular file) (`llm/utils/media-payload-formatter.ts:48-58,125-150`), and the sanitizer's over-limit check reuses it (`media-input-sanitizer.ts:69-76`). The pinnable rule restates the same test in the store. The overlap check calls them separate owners because "no rule is duplicated", but they compute the same value from the same input. If the readers learn a new local form (a `file://` URL, a `~` path), the store must change too. Otherwise those images are read from disk per request but never pinned, and REQ-001 breaks with no error.
- Required update: one owner for "is this a local media file the readers read whole from disk". For example, the formatter (or `utils/media-file-kind.ts`) exports a synchronous predicate that `isValidMediaPath` and the store both use. The store's rule then adds only its own checks: within `INLINE_MEDIA_MAX_BYTES`, readable, not already in the media folder. Update the overlap row and the Dependency Rules (the store's edge goes to that owner).
- Why proportionate: one predicate moves to its owner; no new file is required.
- Recipient: Solution Designer.

### AR-003 — Pinned references depend on the run folder's absolute location, and prune deletes on a mismatch (Design Impact, Medium, category 2 Data Contract And Persisted Data)

- Protects: REQ-001 (bytes kept "also after a restore"), REQ-005. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the contract stores each pinned file as its absolute path, and `pruneMedia` removes every folder file whose absolute path is not named. A run folder that moves leaves strings naming the old place, and the next persist deletes every pinned file (MP-001). Moving run folders is an established operation in this repository, done by at least three released migrations, and folder-moving migrations rewrite only the references they list. The Key Tradeoffs entry weighs only moving the whole data directory. The design also does not answer the Data Migration Guideline checklist that DESIGN.md requires for any change to persisted app data ("Answer its checklist (section 2) in the design spec"). Item 8 (References) is where this question belongs.
- Required update: answer the checklist in the design spec. Decide the reference rule and make prune consistent with it. Either reference pinned files relative to the run folder, with one resolver the readers use, or keep absolute paths and have prune match a referenced string to a folder file by its content name, so a stale prefix never deletes bytes. Record in the run-storage contract (`collaboration_model.md` § 3 and `autobyteus-server-ts/docs/modules/agent_memory.md`) that snapshot media strings name files in the run's own folder, so a migration that moves run folders knows to rewrite them.
- Why proportionate: a decision and a few lines of documentation, with no new migration or runtime branch.
- Recipient: Solution Designer.

### AR-004 — Run-storage documents missing from the change inventory (Design Impact, Low, category 11 Design Walk)

- Protects: the Task's rule "rule-file sentences that your change makes wrong are corrected by you"; UC-001's new stored folder. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the inventory updates three docs but misses two canonical ones the change makes incomplete. GLOSSARY.md "Memory (of a run)" lists what a run keeps in its folder, and "pinned media" is a new word. `autobyteus-server-ts/docs/design/collaboration_model.md` § 3 "Run Storage Shape" is DESIGN.md's canonical contract for run storage ("follow it or update it in the same change"). CM-14 states that Memory Sync never exports received files; the same statement is needed for pinned media.
- Required update: add both files to the change inventory with the sentence each gets.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 8 | AR-003 |
| 3 | `Data-Flow Spines` | 8 | AR-001 |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 8 | AR-002 |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 9.5 | AR-004 |

Overall: 9.4/10 (average of 11). Pass bar 9.5 in every category: not met (categories 2, 3, 5 at 8).

## Classification

`Design Impact` (all four findings). No requirement change is needed.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- R-001 (Anthropic wording): the classifier keys on two text fragments with no status check, whereas investigation R-001 suggested also requiring status 400 `invalid_request_error`. A false match costs one strip and one resend, so this is acceptable as designed. Suggestion only.
- A write failure in `pinMedia` (disk full, permissions) is not specified. Infrastructure failure is out of scope by default. Letting it throw, as the snapshot write already does, is the consistent choice; a sentence in the interface row would remove the guess.
- When the store has no media folder of its own (null store), nothing is pinned. This is the existing in-memory or test mode; production always has a store (`agent-factory.ts:113-118`).
- Pinning happens at append, the next request's assembly, not at tool execution. Two reads of one path in one tool batch, with an overwrite between them, both pin the later bytes. The model never saw the earlier bytes, so REQ-001 holds; noted for the implementer's tests.
- `memory-manager.ts` over 500 lines: an existing follow-up (autobyteus-90 FU-001); the +1-line deviation's reason holds.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 Reachable; it supports AR-003 and adds no machinery)
- Score: overall 9.4/10; category 2 = 8 (AR-003), category 3 = 8 (AR-001), category 5 = 8 (AR-002), category 11 = 9.5 (AR-004)
- Notes: the dependency graph is clean (0 new reciprocal pairs on a simulation of every planned edge). The DS-002 recovery design (classification, keep-media restore, data-bounded resend, boundary through `MemoryManager`) holds as designed.
