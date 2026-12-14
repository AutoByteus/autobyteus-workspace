# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002, Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (AF-001..AF-011, through the design's citations)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-003, with AR-005 wording fixes)
- Supplemental Task Artifacts Reviewed As Context: `probes/turn-replay-probe.ts`, `evidence/probe-run3-overwrite-red.json`, `evidence/IMP-01..IMP-12`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-002, SR-003
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 `Pass`)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: Implementation Complete from `/implementation_engineer` (IR-001)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1, code commit `4f386fb71d` (documents `66c0da73a5`), base `2a697882e3`
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. A new persisted folder in every native run with deletion of unreferenced files, and a new turn-loop outcome that resends a request; 2 packages, 21 changed source files, all inside existing owners. No correction.

## Review Scope

- Changed implementation and behavior reviewed: pinning at `append`; removal of unused media inside `WorkingContextSnapshotStore.write`; synchronous `isValidMediaPath` and its 6 callers; the dead `RunMemoryFileStore` writers removed; `providerErrorTexts` + `isPrefixBoundReasoningRefusal`; `RetainedReasoningPrefixBinding.discard` + `MemoryManager.discardPrefixBoundReasoning`; `LlmPhase.settleFailed` reasoning branch, `llm-phase-outcome.ts`, runner case; server memory-sync exclusion; the 5 docs.
- Files / areas reviewed: all 21 changed source files (`git diff 2a697882e3 4f386fb71d -- autobyteus-ts/src autobyteus-server-ts/src`), the 7 new and 12 changed test files (cases listed and the integration test read), the docs diff; plus the unchanged code each path runs through: `memory-manager.ts` append/assistant paths (`:220-238`, `:546-549`), `memory-manager-compaction-coordinator.ts` `commit` (`:371-401`), `accepted-compaction-committer.ts`, `llm-phase.ts` `settleFailed`/`restoreRequest` (`:370-471`), the finalizer and `accepted-input-media.ts` (url-count dependence).
- Explicit exclusions: live AC-003/AC-004 and the non-Anthropic live request (API/E2E's, per the handoff); the frozen migration copies (untouched).

## Use Cases And Behavior Basis

- Approved requirements basis understood: REQ-001..REQ-008, AC-001..AC-009, DEC-001..DEC-005; Scope Guardrail and the design's Change Scope.
- Design spec's use cases and production paths verified against the implementation: yes, each traced in code (table).
- Design review report and round confirmed: ARCH-REV-002 `Pass`; AR-005 (Low wording) fixed.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Every working-context message enters through `MemoryManager.appendWorkingContextMessage` → `controller.append` (`memory-manager.ts:546-549`, the only caller; user, system and assistant appends go through it). `append` copies the message, then `pinMedia` maps each of the three lists through `store.pinMedia` before provenance and `finalizer.finalize` (`memory-manager-working-context-controller.ts:79-81,108-115`). `pinMedia` keeps non-local, over-limit, unreadable and already-pinned sources (`working-context-snapshot-store.ts:83-96`); content-addressed name, written by temp + rename, never rewritten. No other writer of `image_urls/audio_urls/video_urls` into the working context (grep: only messages/response constructors, the finalizer merge, the unit builder's slices and the recovery drop, which keep or remove existing strings). Readers read the pinned absolute path unchanged. | — |
| UC-002 | Confirmed | `settleFailed` (`llm-phase.ts:385-394`): after the size branch, unsettled and not `MissingApiKeyError` and `isPrefixBoundReasoningRefusal` → `restoreRequest(…, 'LlmPhase.reasoningRefused', 'keep')` (writes the `llm_request_recovery` trace, sets `recoverySettled`) → `discardPrefixBoundReasoning()` → binding `stripAll` → `workingContext.replace` (persist) → `abandonFailed` → `reasoning_refused`; runner resends with `llmUserMessage: null` (`agent-turn-runner.ts:89-93`). Nothing removed → falls to the generic path, which skips its restore (settled) and emits the provider's error. A second refusal after a resend finds nothing to strip → provider's error (REQ-003's "second refusal ends the turn"). Anthropic's documented no-beta recovery is exactly this: strip every `thinking`/`redacted_thinking` block, keep `text` and `tool_use`, retry once (claude-api skill, `shared/model-migration.md` preserved-thinking section). | — |
| UC-003 | Confirmed | Restore keeps its first-request strip (`bind` unchanged in behavior: `stripAll` then `boundDigest = digest`); a later refusal from the run's unpinned old paths takes UC-002. Live proof is AC-004 (API/E2E). | — |
| UC-004 | Confirmed | Pinned strings load as strings; the store never reads the media folder on load; files sit beside the snapshot (`getMediaDir` from `getPath`, both layouts). | — |
| UC-005 | Confirmed | `AcceptedCompactionCommitter.commit` → `write(…, mediaSourcesOf(context.buildMessages()))`; the coordinator refuses a commit when the live context's fingerprint differs from the baseline (`memory-manager-compaction-coordinator.ts:383`), so a commit never writes over a newer append and never removes its pinned file. | — |
| UC-006 | Confirmed | `LlmRequestRecoveryBoundary.restore` (unchanged) drops by constituent index; pinning keeps each list's length and order (`map` 1:1), so the index ranges hold; the following persist removes the dropped files unless another message names them. | — |
| UC-007 | Confirmed | Waiting inputs are accepted inputs appended through the same `append`. | — |
| UC-008 | Confirmed | Switch path untouched. | — |
| UC-009 | Confirmed | Renderers and sanitizer read the pinned path; extension kept lower-case so mime-by-extension holds; `isValidMediaPath` semantics unchanged (`fs.access` default `F_OK` + `stat().isFile()` → `statSync().isFile()`). | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Governing Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-009, AC-001 | System | Computer-use agent | Re-read a screenshot saved to a fixed path | Tool result with an image → continuation input | Normal | runner → phase → assembler → append (pin) → persist → render | Earlier message keeps first bytes | Founder's run rows 456/461; probe run3; IMP-10 live green | Supported Normal Scenario | Use |
| S-2 | UC-002, UC-003, AC-003 | Contract | Anthropic API | Binding refusal 400 | Provider error | Normal | settleFailed → restore keep → discard → resend | Turn continues | Founder's run 13:37/13:39; Anthropic's documented strip-and-retry | Supported Normal Scenario | Use |
| S-3 | UC-005, UC-006, AC-006 | System | Compaction / failed request | History drops messages with media | Compaction commit; rollback drop | Normal | writer → store `write` → removal by name | Unused files removed | autobyteus-90 compaction; recovery boundary | Supported Normal Scenario | Use |
| S-4 | REQ-007, AC-008 | Operational | Node upgrade | Old snapshot restored | Server restart | Normal | bootstrapper → strings unchanged | Loads as before | ASM-001 | Supported Normal Scenario | Use |
| S-5 | REQ-006, AC-007 | Operational | Memory Sync | Export a run | Sync scan | Normal | `shouldExcludeMemorySyncLeaf` | Folder skipped | memory_sync feature | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The docs and a code comment describe the new discard path inaccurately: `agent_memory_design.md:663` says the `llm_request_recovery` trace is recorded "when some was removed", but `restoreRequest` writes it before `discard` runs, so a refusal with nothing to remove also leaves a `LlmPhase.reasoningRefused` trace on a failed turn (the integration test "ends the turn … no kept reasoning" asserts exactly one such trace); `memory-manager.ts:507`'s doc comment on `bindRetainedReasoningToRequestPrefix` says it also removes "now on `discard`", while `discardPrefixBoundReasoning` (`:509`) has no comment | Engineering contract: docs and comments describe the code (DESIGN.md, Principle 18 docs sync; AF-008) | — | A reader debugging a failed turn's traces is told the trace means a recovery happened; a reader of `bind` is told it strips on discard | `llm-phase.ts:387-394`, `restoreRequest` `:467-471`; `reasoning-refusal-recovery.test.ts:202-212` | Promote | This ticket | CR-001 Low (cat 8): correct the §8.3 sentence (the trace records the rollback whether or not reasoning was then removed) and move the discard sentence to its own doc comment on `discardPrefixBoundReasoning` |
| C-02 | The store's "over the inline limit" check restates the sanitizer's `isLocalFileOverInlineLimit` rule | Design Pass 1 ("Is this a local media file": one owner; the store adds size, readable, already-pinned) | — | Shared constant `INLINE_MEDIA_MAX_BYTES` and shared predicate `isValidMediaPath`; the remaining comparison is one line with a different consequence (keep the string vs omit with a diagnostic) | `working-context-snapshot-store.ts:88-89`, `media-input-sanitizer.ts:70-77` | Reject | — | ARCH-REV-002 ruled on this shape (AR-002); no new evidence; a preference, not a problem |
| C-03 | On a refusal with nothing left to remove, the restore was `keep` (the generic path would `drop`) | REQ-003 "as today" | — | The failed turn keeps the input's image in the history | design walk "UC-002 refusal with nothing left" | Reject | — | Approved design decision (the media did not cause the refusal); not a defect |
| C-04 | Classifier pattern 1 also matches a tampered/undecryptable signature 400 (no "bound to" sentence) | R-001/R-005 | — | Strip-all + one resend; stripping removes the bad block too, so the resend is the right recovery; a false match costs one strip | Anthropic docs: same leading clause | Reject | — | No harm; bounded by the data |
| C-05 | Strip-all inside an open tool loop might be refused by the API | S-2 | — | — | Anthropic's documented no-beta recovery keeps `text` and `tool_use` and strips every thinking block; run3 restore step and prompt-caching P3 accepted it live | Reject | — | Evidence holds; live AC-003 remains API/E2E's |
| C-06 | A compaction commit could remove a file pinned by an append that happened after its baseline | S-3 | — | — | Coordinator fingerprint guard `:383` refuses such a commit | Reject | — | Not reachable |
| C-07 | Two agents sharing one flat memory dir would remove each other's media | — | — | They would also share one snapshot file | No product path | Reject | — | Technically possible but unsupported |
| C-08 | Synchronous SHA-256 of up to 25 MB on the event loop | QR-002 | — | Screenshot sizes (76-637 KB in the founder's run) | Design Key Tradeoffs | Reject | — | Recorded tradeoff, reason holds |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above; each changed path traced in code; refusal and nothing-to-remove branches traced; tests confirm (IMP-02, IMP-10 live green, IMP-11 real text) | — |
| Matches behavior-defining supplements | 1 | Pass | Overwrite probe green (IMP-10: 9 requests ok, no string names the overwritten path) | — |
| Data contract followed | 2 | Pass | File name `<sha256 hex><lowercase ext>` (`:95`), temp + rename via `replaceFileDurably` (Buffer branch), never rewritten (`existsSync`), name-match rule `pinnedFileNameOf` (last two segments, `/` or `\`), I-3 order (snapshot first, then removal), I-4 (`map` 1:1), I-5 (by name) | — |
| Persisted-data decision followed | 2 | Pass | `Directly Usable — No Migration`: no load-time rewrite, no version branch; old strings untouched; AC-008 test | — |
| Reusable owned structures | 2 | Pass | `providerErrorTexts` moved once into `provider-error.ts`, used by both classifiers; `mediaSourcesOf` one owner used by both writers | — |
| Shared-structure tightness | 2 | Pass | `reasoning_refused` has no payload; no second field for the original path | — |
| Data-flow spine preserved | 3 | Pass | DS-001 pin in `append` before finalize; DS-002 attached at `settleFailed` after the size branch, before generic; DS-003 inside `write`, reached from both writers | — |
| Off-spine concern clarity | 3 | Pass | Classifier reads texts only; durable write reused; restore trace through the existing recovery boundary | — |
| Design health assessment preserved | 4 | Pass | Missing invariant fixed at the single writer; no new owner for the loop | — |
| Ownership boundary preservation | 4 | Pass | Only the store touches the media folder; only the controller rewrites media strings; strip has one private owner (`stripAll`) for `bind` and `discard` | — |
| Existing capability reuse | 4 | Pass | `isValidMediaPath`, `INLINE_MEDIA_MAX_BYTES`, `replaceFileDurably`, `getMediaFileExtension`, the size-refusal resend shape, memory-sync exclusion | — |
| Repeated coordination ownership | 4 | Pass | Recovery decision only in `LlmPhase`; runner only loops | — |
| No unjustified duplication | 4 | Pass | C-02 rejected (ruling held); `textsOf` removed, not copied | — |
| Empty indirection check | 4 | Pass | `MemoryManager.discardPrefixBoundReasoning` is a one-line delegate kept as the memory boundary, the same as `bindRetainedReasoningToRequestPrefix`; recorded deviation, reason holds (Principle 6: `LlmPhase` must not import the binding) | — |
| Authoritative Boundary Rule | 4 | Pass | `llm-phase.ts` imports no binding/controller/store (grep); calls `call.memoryManager.discardPrefixBoundReasoning()` | — |
| Dependency graph check | 5 | Pass | IMP-08 `pnpm check:module-cycles --ticket`: `new reciprocal folder pairs: 0`, exit 0, candidate `4f386fb71d` (code unchanged since, so not rerun). New edges all in the planned graph: `memory/store → llm/utils` (sanitizer, formatter, messages), `memory/store → utils/media-file-kind`, `agent/loop → llm/errors`, `agent/loop → llm-phase-outcome`, server `memory-sync → autobyteus-ts/memory/store/memory-file-names.js`. `grep` finds no `autobyteus-ts/src/llm` import of `memory/`, so no back edge | — |
| Visible dependencies | 5 | Pass | Store reached through the controller's constructor options (existing); no lookup or global added; `storage()` returns `null` only for a store-less (in-memory) agent, as `persist` did before | — |
| Interface clarity | 6 | Pass | `pinMedia(agentId, source)`, `write(agentId, payload, mediaInUse)` with required `mediaInUse`, `discard(): boolean`, `isPrefixBoundReasoningRefusal(error)` — one subject each, as the design's boundary table | — |
| Separation of concerns / file responsibility | 7 | Pass | Store file holds snapshot + media folder of one run (one owner); outcome union in its own contract file | — |
| File placement | 7 | Pass | `llm/errors/prefix-bound-reasoning-refusal.ts` beside its sibling; `agent/loop/llm-phase-outcome.ts` beside its writer | — |
| Flat-vs-over-split | 7 | Pass | No extra helper files | — |
| Naming quality / one vocabulary | 8 | Fail (Low) | Names match the design and GLOSSARY (`Pinned media`); CR-001: two descriptions of the discard path are inaccurate | CR-001 |
| Patch-on-patch complexity | 9 | Pass | Recovery reuses the size-refusal shape; no wrapper over an earlier fix | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | Cases named by AC/REQ; AC-001 red on base for the right reason (IMP-01); integration test drives a real agent with a scripted LLM and asserts requests, thinking count, persisted snapshot, trace, no error event | — |
| Test fixtures/helpers reusable | 11 | Pass | `direct-compaction-harness.ts` extended (`userImages`), not copied | — |
| No stale/duplicated/compat tests | 11 | Pass | Dead-writer tests moved to the store; no `.skip/.only`; 2-arg `write` calls updated to `[]` | — |
| API/E2E readiness | 11 | Pass | Remaining live checks named (AC-003 live, AC-004 per DEC-005, non-Anthropic image) | — |

## Source File Size And Structure Audit

Counting: non-empty lines (`grep -cv '^\s*$'`), base `2a697882e3` vs `4f386fb71d`.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `memory/memory-manager.ts` | 495 | 496 (raw 555) | Pass (under 500 by this count; +1 delegate line, a recorded deviation; the raw-size split is autobyteus-90 FU-001) | Pass | Pass | Pass | — | — |
| `agent/loop/llm-phase.ts` | 468 | 467 | Pass | Pass | Pass | Pass | — | — |
| `memory/store/run-memory-file-store.ts` | 448 | 432 | Pass | Pass | Pass | Pass | — | — |
| `agent/loop/agent-turn-runner.ts` | 341 | 347 | Pass | Pass | Pass | Pass | — | — |
| `memory/store/working-context-snapshot-store.ts` | 38 | 126 | Pass | Pass (+88) | Pass | Pass | — | — |
| `memory/memory-manager-working-context-controller.ts` | 90 | 110 | Pass | Pass | Pass | Pass | — | — |
| other 15 changed source files | ≤231 | ≤231 | Pass | Pass (≤ +21) | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No re-export of `LlmPhaseOutcome`; no load-time pinning; no dual paths |
| No legacy old-behavior retention in changed scope | Pass | Async `isValidMediaPath` replaced in place; `textsOf` moved |
| Dead code removed in the touched files and modules | Pass | `RunMemoryFileStore.writeWorkingContextSnapshot(State)` and `WorkingContextSnapshotWriteOptions` removed; `git grep` at `4f386fb71d` finds no straggler of them, `textsOf` or `await isValidMediaPath`; `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` lists 20 errors, none in the 20 changed `autobyteus-ts/src` files; every new export has a production caller |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes` (done in this ticket)
- Why: new run-memory folder, sync exclusion, refusal recovery, migration-author rule.
- Files: `autobyteus-ts/docs/agent_memory_design.md` (§6, §7, §8.3; CR-001 at `:663`), `autobyteus-server-ts/docs/modules/agent_memory.md`, `docs/features/memory_sync.md`, `docs/design/collaboration_model.md` § 3, `GLOSSARY.md`.

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (moved run folder) | Confirmed | Removal by name implemented and tested ("keeps a file named under a different folder prefix") |
| R-003 (removal while a recovery holds media) | Confirmed | Capture follows intake; nothing persists fewer media before settle; rollback keep/drop tests |

No new or reclassified premise.

## Review Scorecard (Mandatory)

Pass bar applied: the user's standing bar, `9.4` in every category (stricter than the template's `9.2`).

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-001 (Low) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 9.95 / 10 (average of the categories).

## Findings

### CR-001 — Low, category 8 — the discard path is described inaccurately in two places

- Protects: UC-002 / REQ-003 ("the recovery is recorded in the run's traces"), AF-008 (docs describe the code). Candidate C-01.
- Problem:
  - `autobyteus-ts/docs/agent_memory_design.md:663` (§8.3): "When some was removed it records the rollback as an `llm_request_recovery` trace with source `LlmPhase.reasoningRefused` …". In the code the trace is written by `restoreRequest` (`llm-phase.ts:388`) before `discardPrefixBoundReasoning()` runs, so a refusal with nothing left to remove also leaves that trace, next to the turn's error (the integration test at `reasoning-refusal-recovery.test.ts:202-212` asserts it). Someone reading a failed turn's traces with the doc would conclude a recovery happened.
  - `autobyteus-ts/src/memory/memory-manager.ts:507`: the doc comment of `bindRetainedReasoningToRequestPrefix` says it removes reasoning "… or now on `discard` after a provider refused it" — a different method's behavior, worded relative to this change; `discardPrefixBoundReasoning` (`:508`) has no comment of its own.
- Required action: say in §8.3 that the rollback trace is recorded for every reasoning refusal the phase handles, whether or not reasoning was then removed; give `discardPrefixBoundReasoning` its own one-line doc comment and restore `bind`'s to describe `bind` only. Two sentences; no code change.
- Classification and owner: `Local Fix`, implementation (or delivery's docs sync). Passed with: it does not block API/E2E.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- Review passes; CR-001 is a `Low` passed with (`Local Fix`, implementation).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule); `/implementation_engineer` informational.

## Residual Risks

- R-001/R-005: the classifier keys on error text; live AC-003 on the built server is still to run (API/E2E).
- AC-004 (copy of the founder's run, DEC-005) and one live non-Anthropic image request are not yet run.
- R-004: a future migration that moves run folders must rewrite media strings naming the run's media folder (documented in three places).
- Merge with autobyteus-92 at `anthropic-prompt-renderer.ts` (one line).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 8 = 9.5 (CR-001 Low); all others 10.
- Recommended Recipient: `/api_e2e_engineer`
- Notes: checks run by this review beyond the handoff's: the unused-locals typecheck on `autobyteus-ts` (none in changed files), the size audit, removed-name stragglers, `llm → memory` import grep; Anthropic's documented strip-and-retry recovery checked against the design. The handoff's recorded checks were reused (code unchanged since `4f386fb71d`).
