# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/anthropic-thinking-prefix-binding/requirements-doc.md` (SR-002, Approved)
- Upstream Investigation Notes: `tickets/in-progress/anthropic-thinking-prefix-binding/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/anthropic-thinking-prefix-binding/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/anthropic-thinking-prefix-binding/design-spec.md` at docs commit `d67c0a001c` (SR-003); round 1 reviewed `d7c15d4506`
- Supplemental Task Artifacts Reviewed: `probes/turn-replay-probe.ts`, `evidence/probe-run2-no-overwrite-green.json`, `evidence/probe-run3-overwrite-red.json` (structure only)
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `tickets/in-progress/anthropic-thinking-prefix-binding/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: revised `Architecture Design Complete` from `/solution_designer` (SR-003, fixes for ARCH-REV-001)
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail, 9.4)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: base `origin/personal` `2a697882e3` (worktree `codex/anthropic-thinking-prefix-binding`); every code statement below was opened at its lines. Module graph: `scripts/module-cycles/check.mjs --base 2a697882e3` on a simulation commit that adds the design's planned imports (store → `utils/media-file-kind`, store → `llm/utils/media-input-sanitizer`, `llm-phase` → new classifier and outcome file, runner → outcome file, classifier → `provider-error`, server path policy → `autobyteus-ts/memory/store/memory-file-names`). Round 2 reuses that graph: the base is unchanged, and SR-003's new edges (store → `llm/utils/media-payload-formatter`, store → `llm/utils/messages` for `mediaSourcesOf`, committer → store) join folder pairs the simulation already had (`memory/store → llm/utils`, `memory/compaction → memory/store`). Removing the dead `RunMemoryFileStore` writer only removes edges.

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
- Every prospective blocking `Design Impact` finding is traceable: Yes (no blocking finding open).
- Remaining material ambiguity: none.
- Use cases missing from the design: none. Compaction's cached summary request replays kept thinking (`agent/loop/llm-phase-summary-port.ts:113-121`), but a refusal falls back to the transcript request (`memory/compaction/compaction-summarizer.ts:46-61`), so it is not a second stuck path.
- Statements about existing code, opened at their lines: AF-001 to AF-011 hold. The new ones are AF-009 (two live snapshot writers; `RunMemoryFileStore.writeWorkingContextSnapshot(State)` called only by tests), AF-010 (all `isValidMediaPath` callers: 4 renderers, the sanitizer `:71`, the formatter `:155`, and one unit test; none in the server or web) and AF-011. AF-004's corrected wording holds: the repairer removes no messages or media. Some sentences of the spec are stale after the revision (AR-005).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (one local-media test, AR-002 resolved; name-matched removal, AR-003 resolved) | Confirmed | — |
| UC-002 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Passing through | Pass | Pass | Pass (the commit's store write removes, AR-001 resolved) | Confirmed | — |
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
| Assessment is present for the current task posture | Pass | design-spec, Task Design Health Assessment (now also names the AR-001/AR-002 triggers) | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant`; reproduced by run3 | — |
| Refactor decision is explicit | Pass | No refactor; `memory-manager.ts` +1 line, deviation recorded | — |
| Refactor decision is supported | Pass | — | — |

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader | Identities, Relationships, Lifecycle | Flows Walked, Example Per Case | Checked Against Data And Dependencies | Layers Follow Without Mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Pinned media file (`working_context_media/<sha256><ext>`) | Pass | Pass: identity by file name. A string names a pinned file when its last two segments are `working_context_media/<name>` (I-3, I-5). A moved folder never loses bytes, and the run-storage contract tells folder-moving migrations to rewrite the strings. The Data Migration Guideline § 2 checklist is answered, item 8 included | Pass (moved-folder row added) | Pass | Pass | Pass |
| Message media url strings | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Snapshot media strings + media folder | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | Checklist answered (design-spec § Data Migration Guideline Checklist) |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return/Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass (DS-001 at `LlmPhase.settleFailed`) | Pass |
| DS-003 | Bounded local | Pass | Pass: every snapshot write goes through `WorkingContextSnapshotStore.write(agentId, payload, mediaInUse)`; `mediaInUse` is required | Pass | Pass | Pass | Pass | Pass (at `controller.persist` and `AcceptedCompactionCommitter.commit`; the governing owner is the store, which both writers call) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MemoryManager` | Pass | Pass | Pass | Pass | — |
| `WorkingContextSnapshotStore` | Pass | Pass | Pass | Pass | The only writer of the snapshot and of the media folder; the dead third writer is removed |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Local media test | Pass | Pass | N/A | Pass | `isValidMediaPath` made synchronous; all its callers are in the inventory |
| Media kind / limit | Pass | Pass | N/A | Pass | — |
| Strip all reasoning | Pass | Pass | N/A | Pass | — |
| Refusal → resend | Pass | Pass | N/A | Pass | — |
| Error texts | Pass | Pass | N/A | Pass | — |
| Content-addressed copies | Pass | Pass | Pass | Pass | — |
| Durable write | Pass | Pass | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "Is this source a local media file the readers read from disk" | `isValidMediaPath` (`media-payload-formatter.ts:48-58`) for readers and store | One owner | Pass | — (AR-002 resolved). The store's own checks (size, readable, already pinned) are decisions only it makes |
| Removal of unused media after a snapshot write | `WorkingContextSnapshotStore.write`, called by `controller.persist` and `AcceptedCompactionCommitter.commit` (`:29`) | One owner | Pass | — (AR-001 resolved). A removal failure is logged, so the commit never fails after its commit point |
| Folder layout | store `getPath` | One owner | Pass | — |
| Strip all prefix-bound reasoning | binding | One owner | Pass | — |
| Error texts | `provider-error.ts` | One owner | Pass | — |
| Refusal → resend | runner cases | Separate owners | Pass | Different bound and end |

## Dependency Graph Verdict

Module graph: see Current-State Evidence Basis. 0 new reciprocal folder pairs (round 1 simulation, base unchanged). SR-003's added edges reuse the same folder pairs, and `llm/` imports nothing from `memory/`.

The planned graph is explicit: `Pass`, with one missing row (`store → llm/utils/messages.ts` for `mediaSourcesOf`'s `Message` type). That row joins an already-listed folder pair, so it is counted under AR-005 (wording). Collaborators come by constructor. No lookup is added.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | 0 new pairs | — | Pass |
| Edge back against a spine | No | — | — | Pass |
| Lower-level module depending on a higher one | No | store → `llm/utils` (lower) | — | Pass |
| Boundary bypass | No | `llm-phase.ts` → binding forbidden; nothing but the store writes the snapshot | — | Pass |
| Hidden dependency | No | — | — | Pass |
| Unused or missing edge | No | — | — | Pass |

Each claim about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `pinMedia(agentId, source)` (throws on write failure) | Pass | Pass | Pass | Low | Pass |
| `write(agentId, payload, mediaInUse)` | Pass | Pass | Pass | Low | Pass |
| `mediaSourcesOf(messages)` | Pass | Pass | Pass | Low | Pass |
| `isValidMediaPath(source): boolean` | Pass | Pass | Pass | Low | Pass |
| `discard()` / `discardPrefixBoundReasoning()` | Pass | Pass | Pass | Low | Pass |
| `isPrefixBoundReasoningRefusal(error)` | Pass | Pass | Pass | Low | Pass |
| `providerErrorTexts(error)` | Pass | Pass | Pass | Low | Pass |
| `LlmPhaseOutcome` `reasoning_refused` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| autobyteus-ts `memory/`, `agent/loop/`, `llm/errors/`, `llm/utils/`; server `memory-sync/` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Logic | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Error texts | Pass | Pass | Pass | Pass | — |
| Local media test | Pass | Pass | Pass | Pass | One predicate |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `LlmPhaseOutcome` | Pass | Pass | Pass | N/A | Pass | — |
| Media url strings | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed with a decision for each: `Pass`, except that the Change Scope line "Provider renderers and the media sanitizer … No change" is stale: the inventory now changes them (`await` dropped). Counted under AR-005.

Vocabulary: `Pass` (GLOSSARY.md "Memory" and the new "Pinned media" are in the inventory).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory/store/working-context-snapshot-store.ts` | Pass | Pass | N/A | Pass | Snapshot, media folder, `mediaSourcesOf` |
| `memory/memory-manager-working-context-controller.ts` | Pass | Pass | N/A | Pass | — |
| `memory/compaction/accepted-compaction-committer.ts` | Pass | Pass | N/A | Pass | Passes the media in use |
| `memory/store/run-memory-file-store.ts` | Pass | Pass | N/A | Pass | Dead writer removed |
| `llm/utils/media-payload-formatter.ts` | Pass | Pass | N/A | Pass | — |
| `memory/retained-reasoning-prefix-binding.ts`, `llm/errors/prefix-bound-reasoning-refusal.ts`, `agent/loop/llm-phase-outcome.ts` | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory/store/`, `memory/compaction/`, `agent/loop/`, `llm/errors/`, `llm/utils/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `textsOf` | Pass | Pass | Pass | Pass | — |
| `LlmPhaseOutcome` in `llm-phase.ts` | Pass | Pass | Pass | Pass | — |
| `RunMemoryFileStore.writeWorkingContextSnapshot(State)` (FU-001) | Pass | Pass | Pass | Pass | Callers: 3 test files only (verified); `WorkingContextSnapshotWriteOptions` has no other user |
| Async `isValidMediaPath` | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Exists | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Old snapshots' original paths | No | Pass | Pass | Current data, same readers |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–9 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Pin before merge; removal inside every write; data-bounded recovery; keep on restore | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. I repeated the round-1 walks against the revised spines:
- UC-005, both at the request boundary and after the final response: the commit's `write` removes the compacted messages' unused files with no later persist.
- Moved run folder (MP-001): removal by name keeps the bytes; R-004 records that images are omitted until the strings are rewritten.
- A removal failure during a compaction commit is logged after the rename, so the commit point is not undone.
- Recovery interplay: no write between capture and settle drops media the recovery snapshot holds (AF-004).
- `isValidMediaPath` is synchronous: all 6 production callers and the one unit test are covered.
- The change inventory covers the area, apart from stale summary sentences (AR-005).

## Material Premise Validation (Only When Needed)

### MP-001 — A run's memory folder moves to a new path after media were pinned in it

- Recorded in ARCH-REV-001 (Reachable through released run-folder migrations; consequence there: deletion of every pinned file at the first persist).
- Round 2: the consequence is removed by design (I-5: removal by name). What remains is R-004: images are omitted until a migration rewrites the strings. The run-storage contract (`collaboration_model.md` § 3, `agent_memory.md`) tells migration authors to rewrite them. No in-scope machinery depends on the premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. Every category is at least 9.5. One Low (AR-005) passes, for implementation to fix in passing.

## Findings

### AR-005 — Stale summary sentences after the SR-003 revision (Design Impact, Low, category 11 Design Walk)

- Protects: none of the behavior; the spec stays authoritative for code review and API/E2E. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: some summary sentences describe round 1, while the authoritative sections (Ownership Map, Interfaces, File Mapping, DS-003) describe the revised design:
  - design-spec Investigation Evidence row AF-004 (l.39): "only appends until settle" and "Prune at persist against the current context";
  - Change Scope, derived consumers (l.56): "Provider renderers and the media sanitizer … No change", although the inventory drops `await` in each;
  - the Area list (l.194) omits `AcceptedCompactionCommitter`, `media-payload-formatter.ts` and `run-memory-file-store.ts`, and calls the renderers "unchanged";
  - the Dependency Rules lack the row `store → llm/utils/messages.ts` (`Message` type for `mediaSourcesOf`; same folder pair as the listed rows).
- Required update: correct these four places to match the authoritative sections. Implementation may do it with its first commit, or the Solution Designer in passing. Nothing else depends on it.

### Prior findings (ARCH-REV-001)

- AR-001: Resolved (removal inside `WorkingContextSnapshotStore.write`, `mediaInUse` required, both writers pass it; dead writer removed).
- AR-002: Resolved (`isValidMediaPath` synchronous, one owner; store adds only its own checks).
- AR-003: Resolved (removal by name; contract sentence for folder-moving migrations; checklist § 2 answered; tradeoff reason now names the real case).
- AR-004: Resolved (GLOSSARY.md and `collaboration_model.md` § 3 in the inventory).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — (AR-003 resolved) |
| 3 | `Data-Flow Spines` | 10 | — (AR-001 resolved) |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — (AR-002 resolved) |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 9.5 | AR-005 (Low) |

Overall: 10.0 at one decimal (9.95 unrounded). Pass bar 9.5 in every category: met.

## Classification

N/A for a Pass. The open Low AR-005 is a wording fix.

## Recommended Recipient

`/implementation_engineer` (primary); `/solution_designer` informational.

## Residual Risks

- R-001/R-005: the classifier keys on text only. A false match costs one strip and one resend; the tests pin the observed texts.
- R-004: a future migration that moves run folders without rewriting media strings loses no bytes, but the run's pinned images are omitted until a fix-up. The contract sentence is the mitigation.
- `isValidMediaPath` becomes synchronous on the request path (a `stat` per local media item per request). This was already per-request I/O, so there is no new cost class.
- The Anthropic renderer's one-line `await` change overlaps autobyteus-92 (noted by the designer; a trivial merge).
- `memory-manager.ts` over 500 lines: an existing follow-up (autobyteus-90 FU-001).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0 (9.95); category 11 = 9.5 (AR-005, Low); all others 10
- Notes: implementation should fix AR-005's four stale sentences in passing. Prior findings AR-001..AR-004 are resolved, each checked against the current spec and the code.
