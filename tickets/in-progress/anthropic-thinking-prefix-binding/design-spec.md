# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (design revision after ARCH-REV-001: AR-001..AR-004; requirements unchanged since SR-002)
- Approved requirements baseline: `requirements-doc.md` at SR-002, approved by the Solution Designer within the Task's direction ("Decide the design yourselves"), user informed (my conversation messages of 2026-12-14). SR-002 narrows REQ-002 only (`solution-revision-record.md`).
- Behavior-defining supplements: none.
- User approval of the design: `Not required` (the Task delegates design decisions).
- Design status: `Ready` (revised for ARCH-REV-001)
- Canonical investigation notes: `tickets/in-progress/anthropic-thinking-prefix-binding/investigation-notes.md`
- Authorities read: `.claude/skills/solution-designer/references/design-principles.md` (2026-12-14, in full); root `DESIGN.md` (2026-12-14; rules 1-13, the area documents list, and `docs/design-cases.md` Cases 25, 29, 37); `autobyteus-server-ts/docs/design/data_migration_guideline.md` § 2 (2026-12-14, answered below); `autobyteus-server-ts/docs/design/collaboration_model.md` § 3; `GLOSSARY.md` Memory; design-examples Example 4 (persisted data without migration).
- Project design-principle conflicts: none.

## Current-State Read

The native runtime keeps a run's history (the working context) in memory and in `working_context_snapshot.json`. A user message holds its media as strings in `image_urls`/`audio_urls`/`video_urls`: local paths (the observed case: every one of the founder's 20 stored images is an absolute path), `data:` URIs or `http(s)` URLs. Nothing keeps the bytes: every request, the sanitizer and the provider renderer read each local path again (AF-002). The history is therefore append-only for text and native turns, but not for media.

Anthropic binds each kept thinking block to everything before it. `RetainedReasoningPrefixBinding` keeps that binding valid when the system prompt or tools change (strip all once, persisted) and on the first request of a new in-memory agent. It assumes the rest of the history cannot change. A screenshot written again to the same path breaks that assumption: the founder's request 5 re-read the path of stored message 321 after request 4's `run_bash` overwrote it, and Anthropic refused every request after (investigation notes, Cause; probe run3 reproduces it). Nothing in `LlmPhase.settleFailed` recognises this refusal, so the turn fails, and Continue sends the same history to the same 400 (AF-005).

Constraints the design keeps: append-only history (prompt caching); the request boundary order (prepare → compaction → intake → assemble → capture); rollback semantics of `LlmRequestRecoveryBoundary`, including the media drop by constituent index (AF-004); memory sync's exposure (paths only).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: 2 packages; autobyteus-ts: 2 new files, about 16 changed source files (memory store, controller, compaction committer, run memory file store (dead writer removed), reasoning binding, memory manager +1 line, LLM phase, turn runner, two error classifiers, file-name constants, durable write, media path predicate and its 5 callers); autobyteus-server-ts: 1 changed file (memory sync path policy); 5 docs. Most changes are small (a line or a call). Tests in both packages. No new public API, no UI.
- Architectural risk: `High`
- Risk rationale: it changes what is persisted for every native run (a new run-owned media folder that snapshots point into, with deletion of unreferenced files) and adds a new outcome to the turn loop's failure path that resends a request. A pruning mistake loses an image the history still needs; a classifier or loop mistake could resend wrongly.
- Escalation trigger: any writer of media into the working context other than `MemoryManagerWorkingContextController.append` (AF-001), any snapshot writer other than `WorkingContextSnapshotStore.write` (AF-009), any snapshot write while an open request recovery holds a context with media the current context lacks (AF-004), or a binding refusal that the classifier does not match on the real API (the live checks) returns to the Solution Designer.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Founder's run (structure only) and probe run3 | investigation notes, Cause; `evidence/probe-run3-overwrite-red.json` | A path re-read after an overwrite changes the prefix of kept thinking → 400 on every later request; a restore recovers once only | Pin bytes at intake (REQ-001) and recover on the refusal (REQ-003) | None |
| Probe run2 | `evidence/probe-run2-no-overwrite-green.json` | Distinct paths: 6 requests OK with kept thinking | The image-continuation shape itself is valid; only changed bytes break it | None |
| AF-001 | investigation notes | One writer of new media: `MemoryManagerWorkingContextController.append` | Pin there, before the finalizer merges | None |
| AF-002 | investigation notes | Readers resolve local media by extension + existing regular file; mime from the extension; sanitizer works on a copy | A pinned file keeps the original extension; pinning keeps the url string shape (an absolute path) so no reader changes | None |
| AF-003 | investigation notes | `WorkingContextSnapshotStore` owns the run's working-context folder | The store owns the pinned media folder too | None |
| AF-004 | investigation notes | Recovery snapshot captured after inputs; between capture and settle no message or media is removed (the pre-render protocol repair keeps every message and its media); `drop` removes urls by constituent index | `WorkingContextSnapshotStore.write` removes unused media against the context it writes; pinning keeps url count and order | Invariant guarded by a test |
| AF-005 | investigation notes | `settleFailed` → `size_refused` → runner resend with `llmUserMessage: null`; `llm-phase.ts` 495 lines; outcome union imported only by the runner | New `reasoning_refused` outcome of the same shape; union moves to its own file | None |
| AF-006 | investigation notes | `textsOf` is file-local in `context-length-refusal.ts` | Share it from `provider-error.ts` | None |
| AF-009 (ARCH-REV-001 AR-001) | investigation notes | Two live snapshot writers: `controller.persist` and `AcceptedCompactionCommitter.commit` (`memory/compaction/accepted-compaction-committer.ts:29`), whose coordinator installs without persist (`memory-manager-compaction-coordinator.ts:393-396`); a third, `RunMemoryFileStore.writeWorkingContextSnapshot(State)`, is dead (tests only) | Prune inside `WorkingContextSnapshotStore.write`, which every writer must call with the media in use; remove the dead writer | None |
| AF-010 (AR-002) | investigation notes | The readers' "local media file" test is `isValidMediaPath` (`media-payload-formatter.ts:48-58`), called by 4 renderers, the sanitizer and the formatter | The store uses the same predicate, made synchronous | None |
| AF-011 (AR-003, MP-001) | investigation notes | Released migrations move run folders (`team-agent-memory-layout`, `task-agent-own-run-v1`, `agent-org-flat-team-families-v1`) and rewrite only the references they list | Prune matches by content name under the media folder name, never by full path; the run-storage contract records the rule for migration authors | None |
| AF-007 | investigation notes | Memory sync excludes leaves by name; run deletion is recursive; nothing copies run folders | Exclude the media folder by name; deletion needs nothing | None |
| AF-008 | investigation notes | Doc sentences that become incomplete | Doc updates listed in the change inventory | None |

## Intended Change

Pin each local media file of a new history message into the run's own folder when it enters the history, so later requests send the bytes the model first saw; and when Anthropic still refuses a request because kept thinking no longer matches its history, remove all kept reasoning once (persisted) and send the request again in the same turn.

## Change Scope (Mandatory)

- In scope: UC-001 (pinning), UC-002 (recovery), UC-003 (stuck run continues), UC-009 (other providers read pinned bytes); UC-004..UC-008 preserved. Areas: the working-context controller, snapshot store and compaction committer (pin; removal of unused media at every snapshot write), the readers' local media test (one synchronous predicate), the dead snapshot writer (removed), the retained-reasoning binding (discard), the LLM phase and turn runner (refusal → resend), the provider error classifiers, the memory-sync exclusion, and the memory docs.
- Derived consumers of the changed stored structure (a message's media url strings now often point into the run's media folder; Principle 14):
  - Provider renderers and the media sanitizer: read the pinned path like any local path. Changed only by dropping the `await` on the now synchronous `isValidMediaPath` (one line each; no behavior change).
  - Compaction (token estimate, message units, summary port): carry/sanitize url strings. No change.
  - Request recovery's media drop: removes urls by constituent index; pinning keeps count and order. No change.
  - Restore bootstrapper: loads url strings. No change.
  - Memory sync export: would export the folder. Changed: excluded by name.
  - Snapshot writers: `controller.persist` and the compaction commit both write through `WorkingContextSnapshotStore.write`, which now also removes unused pinned media; the dead `RunMemoryFileStore` writer is removed (AF-009).
  - Migrations that move run folders (none in this ticket): must rewrite media strings that name the run's own media folder; recorded in the run-storage contract (AF-011).
  - Run-folder discovery: walks the folder, finds no raw traces. No change.
  - Raw traces and Activity: keep the original paths (written by the server's recorder, not from the working context). No change.
- Deliberately left alone: remote `http(s)` and `data:` media (DEC-003); histories written before the upgrade (REQ-007; their paths are not pinned on load: their first bytes are gone, and UC-002 covers them); the restore's first-request strip; autobyteus-92's renderer change; the Codex and Claude Agent SDK runtimes; the `drop_block` beta (DEC-002); run-folder discovery's skip list.
- Follow-ups: FU-001 (architecture reviewer: the dead `RunMemoryFileStore` snapshot writer) is taken into this ticket by AR-001's fix. No other new follow-up. The `memory-manager.ts` size is already autobyteus-90's FU-001; not repeated. Restore needs a current snapshot (`memory/restore/working-context-snapshot-bootstrapper.ts`), so no path rebuilds a history from raw traces with original paths.

## Terminology

- **Pinned media**: a copy of a local media file's bytes, taken when the message enters the history, kept in the run's folder and referenced by the message in place of the original path.
- **Media folder**: `working_context_media/`, next to the run's `working_context_snapshot.json`.
- **Prefix-bound reasoning**: as in the code (`messageWithoutPrefixBoundReasoning`): provider reasoning in a native assistant turn that the provider binds to the request prefix (Anthropic thinking and redacted thinking).
- **Reasoning refusal**: a provider's refusal of a request because prefix-bound reasoning no longer matches the history before it (Anthropic 400 "Invalid `signature` in `thinking` block … bound to a different conversation").

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `assembleRequest` → `MemoryManager.appendWorkingContextUserMessage` → `controller.append` stores the original path → each request: sanitizer + renderer read the path (AF-001, AF-002) | `controller.append` pins each local media url through the snapshot store before the finalizer merges → the message holds the pinned path → each request reads the pinned bytes | DS-001, DS-003 |
| UC-002 | New | Provider 400 → `settleFailed` generic path → restore (drop) → turn ends with the error (AF-005) | `settleFailed` classifies the reasoning refusal → restore (keep) → `discardPrefixBoundReasoning()` removed some → `reasoning_refused` → runner sends again in the same turn; nothing left to remove → generic error path | DS-002 |
| UC-003 | Changed | Continue on a stuck run: same 400 while live; a restore recovers once (run3) | The upgrade restart restores the run (existing first-request strip); Continue goes through. Any later refusal from its unpinned old paths takes UC-002 | DS-002 (+ existing restore strip) |
| UC-004 | Passing through | Restore: snapshot → bootstrapper → first request strips once | Same; pinned paths load as strings and the files are in the run's folder | DS-001 (read side) |
| UC-005 | Passing through | `AcceptedCompactionCommitter.commit` writes the snapshot through the store, then the coordinator installs it without persist (AF-009) | Same; the store's write removes pinned files no message of the committed context names | DS-003 |
| UC-006 | Passing through | Failed call → restore `drop` removes the inputs' urls → persist | Same; the persist's store write removes their pinned files | DS-003 |
| UC-007 | Passing through | Waiting messages are accepted inputs of the next request → append | Same; pinned at append | DS-001 |
| UC-008 | Passing through | Runtime switch builds a new history without media | Same | — |
| UC-009 | Changed (by UC-001) | Other providers' renderers re-read paths | They read the pinned path | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / Acceptance-Criteria IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `probes/turn-replay-probe.ts` | Live reproduction through the product path | AC-001, AC-003 | The red scenario the fix must turn green (live) | Evidence only |
| `evidence/probe-run3-overwrite-red.json`, `evidence/probe-run2-no-overwrite-green.json` | Red and control runs | AC-001 | Expected before/after | Evidence only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - A stored fact with no owner: "the bytes a history message carries" is held by nobody; the path's current content stands in for it. Response: the snapshot store owns pinned copies in the run's folder (one owner, Principle 10).
  - A failure the loop does not classify: the reasoning refusal falls into the generic error. Response: a classifier beside the size-refusal classifier and a new outcome of the existing refusal → resend pattern (Principle 7: reuse the existing capability).
  - Two owners of one rule (AR-002): the pinning rule would restate the readers' "local media file" test. Response: one synchronous predicate, `isValidMediaPath`, used by the readers and the store.
  - A side effect on one writer path only (AR-001): pruning in `persist` would miss the compaction commit. Response: pruning belongs to the store's write, which every writer calls.
  - File size: `llm-phase.ts` would pass 500 lines. Response: the outcome union moves to its own contract file (its only other consumer is the runner).
  - Triggers ruled out: a new owner for the loop (no; `LlmPhase` already settles failures); a change of the snapshot schema (no; url strings keep their meaning: a source the readers resolve).
- Deliberate deviations:
  - `memory-manager.ts` (554 lines, over the 500-line limit before this ticket; autobyteus-90 FU-001) gains one delegate line, `discardPrefixBoundReasoning()`. The alternative, reaching the binding object from `LlmPhase`, would bypass the memory manager's boundary (Principle 6). The split is a refactor of its own ticket.
- Root cause classification: `Missing Invariant` (history replays what the model saw).
- Refactor needed now: `No` (the extraction of the outcome union is a file-size move, listed in the inventory).
- Evidence: AF-001..AF-006; Cause in the investigation notes.
- Design response: pin at the single media writer; remove unused media inside the store's snapshot write, which every writer calls; classified one-time recovery in the existing failure owner.
- Refactor rationale: the owners are healthy; the invariant was missing, not misplaced.
- Intentional deferrals and residual risk: histories written before the upgrade keep unpinned paths (REQ-007); UC-002 covers them.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; `autobyteus-ts/docs/agent_memory_design.md` and `autobyteus-server-ts/docs/modules/agent_memory.md` get the same facts.
- Shown to the user: in the result to the manager (no answer needed).

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Pinned media file | `<run working-context folder>/working_context_media/<sha256 hex><ext>`; the run working-context folder is where `working_context_snapshot.json` is (`<base>/<subdir>/<agentId>/`, or `<base>/` with an explicit memory dir) | file name | SHA-256 of the bytes, lower-case hex, plus the original file's media extension in lower case (`getMediaFileExtension`), e.g. `.png`. Same bytes and extension → same file | `WorkingContextSnapshotStore.pinMedia` | renderers and sanitizer (by path); `WorkingContextSnapshotStore.write` (keeps or removes it by name) |
| Pinned media file | same | content | The bytes of the original file when the message entered the history; never changed afterwards | `pinMedia` (temp file + rename) | renderers, sanitizer |
| History message (user) | `working_context_snapshot.json` `messages[].image_urls / audio_urls / video_urls` | each string | Unchanged meaning: a media source a reader resolves. For a message appended after the upgrade, a local media file ≤ 25 MB becomes the absolute path of its pinned file. Other strings stay as given | `controller.append` | all readers in AF-002 |

- Identities and relationships: a pinned file is identified by its file name (content hash and extension); any number of url strings in any messages of the same run may name it. The reference is stored in the message as the file's absolute path; ownership is decided by name: a string names a pinned file when its last two segments are `working_context_media/<file name>`. One media folder per run working-context folder (per agent: a team member has its own).
- Invariants and lifecycle:
  - I-1: a url string that names a file in the media folder names a complete file (the file is written before the message is appended; written by rename).
  - I-2: a pinned file's bytes never change (content-addressed; an existing name is not written again).
  - I-3: after each snapshot write, the media folder holds only files whose name some media string of the written context names (by the rule above, whatever folder prefix the string carries). `WorkingContextSnapshotStore.write` writes the snapshot first, then removes the other files; a crash in between leaves extra files, removed by the next write. A removal failure is logged and left for the next write; it never fails the snapshot write (the compaction commit must not fail after its commit point).
  - I-5: a pinned file is never removed while any string names it by name, so a moved run folder (a migration that did not rewrite the strings) keeps its bytes; the strings must be rewritten by that migration for readers to find them (AF-011).
  - I-4: pinning keeps each media list's length and order (a string that is not pinned stays where it was).
  - Lifecycle: created at append; removed by the first snapshot write after no message names it (compaction commit, rollback drop); removed with the run folder when the run is deleted.
  - A pinnable source is one the readers read from disk (`isValidMediaPath`, the readers' own predicate: media extension and an existing regular file; AF-010), plus the store's own checks: size ≤ `INLINE_MEDIA_MAX_BYTES`, readable, and not already a file of this media folder. Anything else stays unchanged (REQ-002). A failure to write the pinned file (disk full, permissions) throws, as the snapshot write does.
- Examples:
  - Before the upgrade (and still for old messages): `"image_urls": ["/home/user/work/screen.png"]` (illustrative path shape only).
  - New message: `"image_urls": ["/home/autobyteus/data/memory/agents/<runId>/working_context_media/9f2c…e1.png"]`.
  - Over 25 MB: `"image_urls": ["/home/user/scan.tiff"]` stays; the sanitizer omits it per request as today.
  - Remote: `"image_urls": ["https://example.com/a.png"]` stays.
  - Mixed in one message: `["<pinned>.png", "https://…", "<pinned>.jpg"]` (order kept).

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | append of a tool image continuation | original file | pinned file; message url | Yes |
| UC-001 | original overwritten; next request | pinned file | — | Yes |
| UC-001 | original over 25 MB / unreadable | stat / read fails or exceeds | message keeps the original string | Yes |
| UC-002 | refusal → restore keep → discard | context | snapshot (stripped); the write finds every pinned file still named | Yes |
| UC-004 | restore from snapshot | snapshot url strings, pinned files | — | Yes |
| UC-005 | compaction commit (store write) | committed context | snapshot; files only compacted messages named are removed | Yes (after AR-001: the commit's write removes them) |
| (moved run folder) | a migration moves the folder without rewriting the strings; restore and write | strings with the old prefix | nothing removed (names still match); readers miss the files until the strings are rewritten | Yes (after AR-003: name match; contract tells migrations to rewrite) |
| UC-006 | restore drop + persist | snapshot | snapshot; the write removes the inputs' pinned files unless another message names them | Yes |
| UC-007 | waiting message with an image accepted | original file | pinned file; message url | Yes |
| UC-009 | Gemini/OpenAI render | pinned file (extension gives the mime type) | — | Yes |
| (old snapshot) | load and request | original paths | nothing pinned; the write's removal touches only the media folder | Yes |

- Checks run against existing data: the founder's snapshot structure (read-only, `probes/shape.py`): all 20 image urls are absolute local `.png` paths, 76 KB to 637 KB (investigation notes, Persisted Data). The pinnable-source rule admits each; none is over 25 MB.
- Contract changes the validation caused: the rule "a source already in the media folder is left as it is" (a restored or re-appended pinned message must not be copied into itself); after ARCH-REV-001, removal by name under the media folder name (AR-003) and removal at every store write (AR-001).

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: the native working-context snapshot's media strings, and the new media folder. Volume: the founder's run would hold ≈ 4.5 MB (20 images); a computer-use run adds one or two screenshots per step until compaction removes them.
- Code-model change: none in the serialized shape; url strings keep their meaning. A new folder.
- Normal reader/writer: the serializer and bootstrapper read strings; readers resolve any local path.
- Required semantics under direct use: an old snapshot's original paths are read as before (REQ-007); removal touches only the media folder.
- Constraints: privacy: pinned screenshots stay in the run's folder on this node; not memory-synced (REQ-006, DEC-004); deleted with the run.
- Decision: `Directly Usable — No Migration`
- Rationale: old snapshots have no media folder and their strings already mean "read this source"; nothing must be rewritten. Pinning old messages on load is not done: the bytes that would be pinned are not the bytes the model saw (the founder's file is already overwritten).
- Supports: AC-008, REQ-007.

### Data Migration Guideline Checklist (§ 2)

1. **Need:** no migration. Old snapshots' strings keep their meaning; a tolerant reader (the existing one) reads them. The new folder is additive.
2. **Availability:** unaffected: a missing or unreadable media folder leaves the run usable (pinning falls back to leaving the string as given only when the source is not pinnable; a failed pinned write throws like the snapshot write, so the request fails as a storage failure today would). Restore needs nothing new.
3. **Source and target:** source shape inspected: the founder's current snapshot (structure only): 20 image strings, all absolute local `.png` paths. No other released shape of media strings exists (url strings since the snapshot format began). No conversion, so no shape inventory beyond this.
4. **Disposition:** every old string stays as it is (already current). Pinned files: kept while named, removed when not.
5. **Commit and retry:** `replaceFileDurably` (temp file + rename) for each pinned file and for the snapshot; content names make a retried pin idempotent; removal after the snapshot write is retried by the next write.
6. **Current-only boundary:** no legacy interpretation; no migration code.
7. **Cost:** one copy per new local media item (deduplicated by content); one `readdir` of the media folder per snapshot write (a few dozen entries in long runs). No startup pass.
8. **References:** media strings in `working_context_snapshot.json` name pinned files by absolute path inside the run's own folder. They cross no package boundary (only autobyteus-ts reads them; the server's live code does not, AF-002). They are validated where they are read: the readers' `isValidMediaPath` (a missing file is omitted with the existing diagnostic). A migration that moves run folders must rewrite these strings (old folder prefix → new); this rule is recorded in `collaboration_model.md` § 3 and `agent_memory.md`. Removal matches by name, so a move never deletes bytes (I-5).
9. **Evidence:** the tests in Guidance For Implementation (old snapshot loads unchanged; removal by name with a different prefix; compaction commit removes unused files).
10. **Lessons and review:** consulted Example 4 (no migration) and the released run-folder moves (AF-011); avoided a rewrite-on-load fallback; independent review: architecture reviewer (ARCH-REV-001) and code review.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-007, UC-009, UC-004 | - | an accepted input with media (assembler) | the provider request carrying pinned bytes | `LLMRequestAssembler` (request), `MemoryManagerWorkingContextController` (history) | The root cause fix |
| DS-002 | Return-Event | UC-002, UC-003 | DS-001 at `LlmPhase.settleFailed` | provider error | the turn's next call (resend) or the turn's error end | `LlmPhase` (classify and settle), `AgentTurnRunner` (loop) | The class fix |
| DS-003 | Bounded Local | UC-005, UC-006, UC-001 | DS-001 at `controller.persist`; also the compaction commit (`AcceptedCompactionCommitter.commit`) | a snapshot write | media folder holds only named files | `WorkingContextSnapshotStore` | REQ-005 / QR-001 |

**Area:** `LLMRequestAssembler`, `MemoryManager`, `MemoryManagerWorkingContextController`, `WorkingContextSnapshotStore`, `AcceptedCompactionCommitter` (passes `mediaSourcesOf` to `write`), `memory-file-names.ts`, `durable-file-replace.ts`, `RetainedReasoningPrefixBinding`, `LlmRequestRecoveryBoundary` (unchanged), `LlmPhase`, `llm-phase-outcome.ts`, `AgentTurnRunner`, `provider-error.ts`, `context-length-refusal.ts`, `prefix-bound-reasoning-refusal.ts`, `media-payload-formatter.ts` (`isValidMediaPath` made synchronous), `media-input-sanitizer.ts` and the four provider renderers (drop one `await` each), `media-file-kind.ts` (reused), `RunMemoryFileStore` (dead snapshot writer removed), server `memory-sync-path-policy.ts`.

## Primary Execution Spine(s)

DS-001: `AgentTurnRunner -> LlmPhase -> LLMRequestAssembler.assembleRequest -> MemoryManager.appendWorkingContextUserMessage -> MemoryManagerWorkingContextController.append -> WorkingContextSnapshotStore.pinMedia (per local media url) -> WorkingContextFinalizer -> controller.persist -> (capture recovery snapshot) -> sanitizeMediaInputMessages -> provider renderer (reads pinned file) -> provider`

## Return Or Event Spine(s) (If Applicable)

DS-002 (at `LlmPhase.settleFailed`): `provider error -> LlmPhase.settleFailed -> isPrefixBoundReasoningRefusal -> LlmPhase.restoreRequest(keep) -> MemoryManager.discardPrefixBoundReasoning -> RetainedReasoningPrefixBinding.discard -> controller.replace (persist) -> outcome reasoning_refused -> AgentTurnRunner (nextInput: llmUserMessage null) -> LlmPhase (next call, same turn)`. When `discard` removes nothing: `-> generic error path (notify, final error response)`.

## Bounded Local / Internal Spines (If Applicable)

DS-003 (attached at every snapshot write: DS-001's `controller.persist` and the compaction commit's `AcceptedCompactionCommitter.commit`; governing owner `WorkingContextSnapshotStore`): `writer -> snapshotStore.write(agentId, payload, mediaSourcesOf(messages)) -> replaceFileDurably(snapshot) -> readdir media folder -> remove each file whose name no media string names`. It matters because every message-removing change reaches the disk only through a snapshot write, and every snapshot write goes through the store's `write` (two live writers, AF-009; the dead third one is removed), so the store alone keeps REQ-005. `write` takes the media in use as a required argument, so a new writer cannot skip it.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | A request's accepted inputs are appended to the history. Before the finalizer merges them, the controller asks the snapshot store to pin each local media url: the store copies the bytes once into the run's media folder and returns the pinned path, which replaces the url in the message. From then on every request, after a restart too, reads the pinned file; the original file can change or disappear | accepted input, history message, pinned file | controller (history), store (files) | pinnable-source rule; content hash; durable write |
| DS-002 | A request fails. If the error is a reasoning refusal and the call is not settled, the phase restores the request keeping its media (the media did not cause it), then asks the memory manager to discard all prefix-bound reasoning. If some was removed (persisted), the call ends with `reasoning_refused` and the runner sends again in the same turn; the resend has no kept reasoning, so Anthropic accepts it. If none was left, the failure takes the generic path and the turn ends with the provider's error, as today. Progress is guaranteed: each recovery removes reasoning that only a successful call can bring back | provider error, kept reasoning | `LlmPhase` | error text extraction; trace of the restore |
| DS-003 | Every snapshot write (persist or compaction commit) writes the snapshot, then removes media-folder files whose name no media string of the written context names | media folder | store | none |

## Spine Actors / Main-Line Nodes

`LLMRequestAssembler`, `MemoryManager`, `MemoryManagerWorkingContextController`, `WorkingContextSnapshotStore`, `LlmPhase`, `AgentTurnRunner`, `RetainedReasoningPrefixBinding`.

## Ownership Map

```text
MemoryManagerWorkingContextController (autobyteus-ts/src/memory/memory-manager-working-context-controller.ts; existing, modified)
- Decides: Now: provenance and finalization of appended messages; when to persist. After: also that each media url of an appended message is offered for pinning before finalization; it passes the context's media strings (`mediaSourcesOf`) to the store's write.
- Holds or writes: the in-memory working context; the snapshot through the store.
- Creates: messages' provenance; After: the pinned url strings in appended messages.
- Starts: none.
- Publishes to: none.
- Used by: DS-001 append and persist; DS-003 (one of two writers).
- Does not own: file layout, hashing, copying, removal (store); reasoning stripping (binding).

WorkingContextSnapshotStore (autobyteus-ts/src/memory/store/working-context-snapshot-store.ts; existing, modified)
- Decides: Now: where the snapshot file of an agent is. After: also where its media folder is, its own pinning checks (size, readable, already pinned; the local-file test is the readers' `isValidMediaPath`), the pinned file's name, and, at every write, which media-folder files to remove (by name).
- Holds or writes: Now: working_context_snapshot.json. After: also working_context_media/ files.
- Creates: pinned files.
- Starts: none. Publishes to: none.
- Used by: DS-001 pin; DS-003 (every snapshot write).
- Does not own: message content or which messages exist (controller).

RetainedReasoningPrefixBinding (autobyteus-ts/src/memory/retained-reasoning-prefix-binding.ts; existing, modified)
- Decides: Now: strip all prefix-bound reasoning when the prefix digest changes. After: also strip all on request (`discard()`), returning whether any was removed.
- Holds or writes: the bound digest; the stripped context through `replace` (persisted).
- Used by: DS-002 discard; existing bind.
- Does not own: deciding that a refusal happened (LlmPhase).

MemoryManager (autobyteus-ts/src/memory/memory-manager.ts; existing, modified by one delegate line)
- After: exposes `discardPrefixBoundReasoning()` as it exposes `bindRetainedReasoningToRequestPrefix` (`:508`). Thin boundary for this item, not a decision owner.

LlmPhase (autobyteus-ts/src/agent/loop/llm-phase.ts; existing, modified)
- Decides: Now: how a failed call settles (size refusal, generic). After: also the reasoning refusal: restore with `keep`, discard, `reasoning_refused`, or fall through.
- Holds or writes: the call's recovery settlement; restore trace (through the recovery boundary).
- Publishes to: notifier only on the generic path (the recovery is not an error event).
- Used by: DS-002.
- Does not own: the loop (runner); stripping (binding); classification text rules (classifier).

LlmPhaseOutcome (autobyteus-ts/src/agent/loop/llm-phase-outcome.ts; planned, moved)
- The union of a call's outcomes, owned by LlmPhase (its writer), read by AgentTurnRunner. After: adds `{ kind: 'reasoning_refused' }`.

AgentTurnRunner (autobyteus-ts/src/agent/loop/agent-turn-runner.ts; existing, modified)
- Decides: After: on `reasoning_refused`, send again in the same turn with the inputs already in the context.
- Does not own: whether a recovery may happen (LlmPhase, by the data).

isPrefixBoundReasoningRefusal (autobyteus-ts/src/llm/errors/prefix-bound-reasoning-refusal.ts; planned)
- Decides: whether an error is a reasoning refusal, by its texts.
- Used by: DS-002.

providerErrorTexts (autobyteus-ts/src/llm/errors/provider-error.ts; existing, extended)
- Holds: the rule "every message an error carries" (moved from context-length-refusal.ts's local `textsOf`).

AcceptedCompactionCommitter (autobyteus-ts/src/memory/compaction/accepted-compaction-committer.ts; existing, modified)
- Now: writes the committed snapshot through the store (`:29`). After: passes the committed context's media strings to the same `write`. Decides nothing new.

isValidMediaPath (autobyteus-ts/src/llm/utils/media-payload-formatter.ts; existing, modified)
- Decides: whether a media source is a local media file the readers read from disk (media extension, existing regular file). After: synchronous, so the store can use it at append; its callers drop `await`. Same meaning.

Memory sync path policy (autobyteus-server-ts/src/memory-sync/shared/memory-sync-path-policy.ts; existing, modified)
- Decides: After: also excludes the media folder by name (constant imported from autobyteus-ts).
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `MemoryManager.discardPrefixBoundReasoning` | `RetainedReasoningPrefixBinding` | The memory manager is the agent's one boundary to its memory (as for `bindRetainedReasoningToRequestPrefix`) | Any refusal logic |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Pinnable-source rule | DS-001 | store | the readers' `isValidMediaPath`, plus ≤ 25 MB, readable, not already pinned | REQ-002 | Copying remote or huge media; diverging from what readers read |
| Durable write | DS-001 | store | temp + rename (`replaceFileDurably`) | I-1 | A half-written pinned file |
| Error texts | DS-002 | both classifiers | every message an error carries | AF-006 | Two diverging text extractions |
| Restore trace | DS-002 | LlmPhase | `llm_request_recovery` row with the reason | REQ-003 "recorded" | Silent recovery |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why Existing Holders Are Not Right |
| --- | --- | --- | --- | --- | --- |
| Local media file test | isValidMediaPath, local media | `llm/utils`, `utils` | `llm/utils/media-payload-formatter.ts:48-58` | Extend (made synchronous; one owner for readers and store, AR-002) | — |
| Inline size limit | INLINE_MEDIA_MAX_BYTES, 25 MB | `llm/utils` | `llm/utils/media-input-sanitizer.ts:18` | Reuse | — |
| Durable file write | replaceFileDurably | `memory/store` | `memory/store/durable-file-replace.ts:27` | Extend: accept `string \| Buffer` (it writes text today) | — |
| Strip all prefix-bound reasoning | messageWithoutPrefixBoundReasoning | `memory`, `llm/provider-native` | `retained-reasoning-prefix-binding.ts:20-30` | Extend (`discard`) | — |
| Refusal → resend loop | size_refused | `agent/loop` | `agent-turn-runner.ts:81-87` | Reuse the shape | — |
| Error message extraction | textsOf, extractProviderErrorEvidence | `llm/errors` | `context-length-refusal.ts` (`textsOf`, file-local) | Extend (move to `provider-error.ts`) | — |
| Content-addressed copies | sha256, received_files | server `remote-collaboration` | `<data>/received_files/<sha256>` (server, cross-node) | Create New (in autobyteus-ts) | Server-side, for files between nodes, with links and 24-hour cleanup; the library cannot depend on the server, and a run's pinned media must go with the run |
| Memory sync exclusion by folder name | shouldExcludeMemorySyncLeaf | server memory-sync | `memory-sync-path-policy.ts:77-88` | Extend | — |
| File-name constants | memory-file-names | `memory/store` | `memory/store/memory-file-names.ts` | Extend | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Natural? | Same Meaning Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| media folder | `working_context_media` / `WORKING_CONTEXT_MEDIA_FOLDER_NAME` | Yes | Yes (beside `working_context_snapshot.json`) | Low | — |
| pin | `pinMedia` | Yes | Yes | Low | — |
| write with media in use | `write(agentId, payload, mediaInUse)`, `mediaSourcesOf(messages)` | Yes | Yes | Low | — |
| discard | `discardPrefixBoundReasoning` / `discard` | Yes | Yes (matches `messageWithoutPrefixBoundReasoning`) | Low | — |
| classifier | `isPrefixBoundReasoningRefusal` | Yes | Yes | Low | — |
| outcome | `reasoning_refused` | Yes | Yes (like `size_refused`) | Low | — |

## Ownership Overlap Check (Mandatory)

### Pass 1

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | The run's working-context folder layout | `WorkingContextSnapshotStore.getPath` | One owner | store | the media folder path is derived from the same layout |
| 1 | "Is this a local media file" | `isValidMediaPath` (formatter, `:48-58`), sanitizer's `isLocalFileOverInlineLimit` (uses it), planned pinning rule | One owner (corrected after ARCH-REV-001 AR-002; the first verdict "separate owners" did not hold: same value from the same input) | `isValidMediaPath`, made synchronous | the store calls it and adds only size, readable and already-pinned |
| 1 | Strip all prefix-bound reasoning | binding `bind`, new `discard` | One owner | binding (one private strip used by both) | — |
| 1 | Error texts | `textsOf` (context length), new classifier | One owner | `provider-error.ts` | `textsOf` moves |
| 1 | Refusal → resend | `size_refused` case, new case | Separate owners | Different counters and ends (size: count and compaction; reasoning: data-bounded); the shared part is one assignment of `nextInput` | — |

### Pass 2

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 2 | Which files the media folder may hold | store write vs. recovery snapshot (holds a context in memory) | One owner | store, by the invariant of AF-004 (no snapshot write removes media while a recovery holds it; the pre-render protocol repair after capture keeps every message and its media); a test covers restore after drop and keep | — |
| 2 | When unused media is removed | controller `persist` (first design) vs. compaction committer's own snapshot write (AF-009) | One owner (corrected after AR-001) | the store's `write`, called by both writers with the media in use | removal is part of `write`, not a separate method |

Nothing new in pass 2.

## Ownership Boundaries

- The memory manager remains the agent's one boundary to its memory: `LlmPhase` calls `discardPrefixBoundReasoning()` and never reaches the binding or the controller.
- The controller is the only code that changes messages' media strings at append; the store is the only code that touches the media folder.
- The classifier only reads errors; `LlmPhase` alone acts on it.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `MemoryManager` | controller, store, binding | `LLMRequestAssembler`, `LlmPhase` | `LlmPhase` importing the binding; anything outside `memory/` writing the media folder | A delegate method |
| `WorkingContextSnapshotStore` | media folder layout, hashing, durable write, removal of unused media at every write | controller, compaction committer | any code writing `working_context_snapshot.json` or the media folder another way (the dead `RunMemoryFileStore` writer is removed) | — |

## Dependency Rules

| From (Owner: Path Or Module) | To (Owner: Path Or Module) | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| controller: `memory/memory-manager-working-context-controller.ts` | store: `memory/store/working-context-snapshot-store.ts` | DS-001 pin, DS-003 write | Allowed (existing edge) |
| compaction committer: `memory/compaction/accepted-compaction-committer.ts` | store (`write`, `mediaSourcesOf`) | DS-003 write | Allowed (existing edge) |
| store | `llm/utils/media-payload-formatter.ts` (`isValidMediaPath`) | pinnable rule (AR-002) | Allowed (`llm/` imports nothing from `memory/`) |
| store | `utils/media-file-kind.ts` (`getMediaFileExtension`) | pinned file name | Allowed |
| store | `llm/utils/media-input-sanitizer.ts` (`INLINE_MEDIA_MAX_BYTES`) | pinnable rule | Allowed (memory already imports from `llm/`) |
| store | `llm/utils/messages.ts` (`Message` type) | `mediaSourcesOf` | Allowed (same folder pair as the rows above; `llm/` imports nothing from `memory/`) |
| store | `memory/store/durable-file-replace.ts`, `memory-file-names.ts` | durable write, folder name | Allowed |
| `agent/loop/llm-phase.ts` | `llm/errors/prefix-bound-reasoning-refusal.ts` | DS-002 | Allowed |
| `agent/loop/llm-phase.ts`, `agent-turn-runner.ts` | `agent/loop/llm-phase-outcome.ts` | outcome contract | Allowed |
| `llm/errors/prefix-bound-reasoning-refusal.ts`, `context-length-refusal.ts` | `llm/errors/provider-error.ts` | error texts | Allowed |
| `llm-phase.ts` | `memory/retained-reasoning-prefix-binding.ts` | — | Forbidden (boundary bypass; go through `MemoryManager`) |
| `agent-turn-runner.ts` | `llm-phase.ts` for the outcome type | — | Forbidden after the move (import from `llm-phase-outcome.ts`; no re-export) |
| server `memory-sync/shared/memory-sync-path-policy.ts` | `autobyteus-ts/memory/store/memory-file-names.js` | exclusion constant | Allowed (same import already used by `agent-memory`) |
| Any renderer or the sanitizer | the media folder or the store | — | Forbidden (they read url strings only) |

Runtime contracts shared across files: `LlmPhaseOutcome` (owner `llm-phase-outcome.ts`; imported by `llm-phase.ts`, `agent-turn-runner.ts`; DS-002 end).

Collaborators: the controller receives the store by constructor (existing, from `agent-factory.ts:113`); the binding receives the controller's functions (existing). No process-wide binding, registry or singleton is added. When the store is `null` (tests and in-memory agents), append does not pin and persist writes and removes nothing, as today.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `WorkingContextSnapshotStore.pinMedia(agentId: string, source: string): string` | media folder of `agentId` | return the pinned absolute path, or `source` unchanged when not pinnable; throws when writing the pinned file fails | agent id as used by `write` | Synchronous (append is synchronous; ≤ 25 MB) |
| `WorkingContextSnapshotStore.write(agentId: string, payload: Record<string, unknown>, mediaInUse: Iterable<string>): void` | snapshot and media folder of `agentId` | write the snapshot durably (throws as today), then remove each media-folder file whose name no string of `mediaInUse` names as `…/working_context_media/<name>`; a missing folder is nothing to do; a failed removal is logged, not thrown | same | `mediaInUse` is required: every writer states the media its context names |
| `mediaSourcesOf(messages: readonly Message[]): string[]` (exported by the store file) | media strings | every image, audio and video string of the messages | — | Used by both writers |
| `isValidMediaPath(source: string): boolean` | local media file test | media extension and an existing regular file (synchronous; was async) | any string | Callers: 4 renderers, sanitizer, formatter, store |
| `RetainedReasoningPrefixBinding.discard(): boolean` | kept reasoning | strip all prefix-bound reasoning, persist when any was removed; return whether any was | — | `bind` uses the same private strip |
| `MemoryManager.discardPrefixBoundReasoning(): boolean` | same | delegate | — | One line |
| `isPrefixBoundReasoningRefusal(error: unknown): boolean` | error classification | true when any of the error's texts matches `/invalid\s+`?signature`?\s+in\s+`?(redacted_)?thinking`?\s+block/i` or `/bound to a different conversation/i` | any error | Tests pin the observed texts (R-001) |
| `providerErrorTexts(error: unknown): string[]` | error texts | the error's own message, details, nested provider and cause messages | any error | Moved from `textsOf` |
| `LlmPhaseOutcome` `{ kind: 'reasoning_refused' }` | call outcome | the reasoning was removed; send again | — | No fields needed |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `pinMedia` | Yes | Yes | Low | — |
| `write` (with media in use) | Yes | Yes | Low | — |
| `isValidMediaPath` | Yes | Yes | Low | — |
| `discard` / `discardPrefixBoundReasoning` | Yes | Yes | Low | — |
| `isPrefixBoundReasoningRefusal` | Yes | Yes | Low | — |
| `providerErrorTexts` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| autobyteus-ts `memory/` | history, its persistence, pinned media, kept reasoning | DS-001, DS-003, DS-002 (discard) | controller, store, binding | Extend | — |
| autobyteus-ts `agent/loop/` | call settlement, turn loop | DS-002 | LlmPhase, runner | Extend | — |
| autobyteus-ts `llm/errors/` | provider error classification | DS-002 | LlmPhase | Extend | — |
| server `memory-sync/` | export exclusion | — | scanner | Extend | — |

## Draft File Responsibility Mapping

See Final File Responsibility Mapping (the draft did not change after the reuse checks, except that `textsOf` moved into `provider-error.ts` and the store gained the media operations in its own file rather than a separate helper: the store is 44 lines and the media folder is part of what it owns).

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Error texts | `llm/errors/provider-error.ts` (`providerErrorTexts`) | `llm/errors` | Two classifiers read the same texts | Yes | Yes | A classifier |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `LlmPhaseOutcome` with `reasoning_refused` | Yes | Yes | Low | — |
| media url strings | Yes (a source to read) | Yes | Low (no second field for "original path"; raw traces keep the original) | — |

## Final File Responsibility Mapping

| File | Owning Subsystem | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `memory/store/working-context-snapshot-store.ts` | memory | store | snapshot file + media folder (pin; removal at every write) | One owner of the run's working-context files | `isValidMediaPath`, media-file-kind, limit, durable write |
| `memory/memory-manager-working-context-controller.ts` | memory | controller | pin on append; referenced set on persist | The one append/persist owner | store |
| `memory/retained-reasoning-prefix-binding.ts` | memory | binding | strip on digest change or on request | One owner of kept-reasoning validity | — |
| `llm/errors/prefix-bound-reasoning-refusal.ts` | llm/errors | classifier | reasoning refusal recognition | Parallel to `context-length-refusal.ts` | `providerErrorTexts` |
| `agent/loop/llm-phase-outcome.ts` | agent/loop | contract | the outcome union | Shared by phase and runner; keeps `llm-phase.ts` under 500 lines | — |

## Applied Patterns (If Any)

- Content-addressed storage (pinned files named by hash).
- Classified refusal → bounded resend (existing `size_refused`, DS-005 of autobyteus-90).

## Target Subsystem / Folder / File Mapping

All autobyteus-ts paths are under `autobyteus-ts/src/` unless shown in full.

| Path | Kind | Change | Owner / Boundary | Responsibility | Why It Belongs Here | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `memory/store/memory-file-names.ts` | File | Modify | constants | add `WORKING_CONTEXT_MEDIA_FOLDER_NAME = 'working_context_media'` | The file names of a run's memory | — | — |
| `memory/store/durable-file-replace.ts` | File | Modify | durable write | accept `string \| Buffer` | Pinned bytes are binary | — | — |
| `memory/store/working-context-snapshot-store.ts` | File | Modify | store | `pinMedia`; `write(agentId, payload, mediaInUse)` removes unused media after the snapshot; `mediaSourcesOf`; media folder path from the same layout as `getPath` | AF-003, AF-009 | message logic | — |
| `memory/memory-manager-working-context-controller.ts` | File | Modify | controller | `append`: for a copied message of any role, map each media list through `store.pinMedia` before `finalizer.finalize` (only when a store and agent id exist; same id rule as `persist`). `persist`: `write(agentId, payload, mediaSourcesOf(messages))` | AF-001, AF-004 | copying, hashing, removal | — |
| `memory/compaction/accepted-compaction-committer.ts` | File | Modify | committer | pass `mediaSourcesOf(context.buildMessages())` to `write` | AF-009 | removal logic | — |
| `memory/store/run-memory-file-store.ts` | File | Modify | run memory file store | remove the dead `writeWorkingContextSnapshot` / `writeWorkingContextSnapshotState` (and `WorkingContextSnapshotWriteOptions` if then unused); its tests (`tests/unit/memory/run-memory-file-store.test.ts`, `run-memory-file-store-damaged-end.test.ts`, `system-instruction-trace.test.ts`) write snapshots through `WorkingContextSnapshotStore` or a fixture file instead | FU-001, AF-009 | — | `WorkingContextSnapshotStore.write` |
| `llm/utils/media-payload-formatter.ts` | File | Modify | formatter | `isValidMediaPath` synchronous (same meaning); its own call drops `await` | AF-010 | — | — |
| `llm/utils/media-input-sanitizer.ts`, `llm/prompt-renderers/anthropic-prompt-renderer.ts`, `openai-chat-renderer.ts`, `mistral-prompt-renderer.ts`, `openai-responses-renderer.ts` | Files | Modify (one line each) | readers | drop `await` on `isValidMediaPath` | AF-010 | — | — |
| `memory/retained-reasoning-prefix-binding.ts` | File | Modify | binding | add `discard()`; `bind` and `discard` share one private strip; doc comment names both triggers | One owner | refusal detection | — |
| `memory/memory-manager.ts` | File | Modify (+1 line) | boundary | `discardPrefixBoundReasoning(): boolean` delegate | Deviation recorded | logic | — |
| `memory/llm-request-recovery.ts`, `memory/accepted-input-media.ts` | Files | Keep | recovery | unchanged (pinning keeps url count and order) | — | — | — |
| `agent/llm-request-assembler.ts` | File | Keep | assembler | unchanged (appends through the memory manager) | — | — | — |
| `llm/errors/provider-error.ts` | File | Modify | error evidence | export `providerErrorTexts` (moved `textsOf`) | AF-006 | classification | — |
| `llm/errors/context-length-refusal.ts` | File | Modify | classifier | use `providerErrorTexts`; drop local `textsOf` | Reuse | — | `providerErrorTexts` |
| `llm/errors/prefix-bound-reasoning-refusal.ts` | File | Add | classifier | `isPrefixBoundReasoningRefusal` | Beside its sibling | actions | — |
| `agent/loop/llm-phase-outcome.ts` | File | Add (moved) | contract | `LlmPhaseOutcome` with `reasoning_refused` and its doc comment | Case 29 contract file | logic | union in `llm-phase.ts` |
| `agent/loop/llm-phase.ts` | File | Modify | LlmPhase | import the union; in `settleFailed`, after the size-refusal branch and before the generic path: `if (!call.recoverySettled && !(error instanceof MissingApiKeyError) && isPrefixBoundReasoningRefusal(error))` → `restoreRequest(call, request, 'the provider refused kept reasoning that no longer matches the history before it', 'LlmPhase.reasoningRefused', 'keep')`; then `if (call.memoryManager.discardPrefixBoundReasoning()) { collector.abandonFailed(<provider message>); return { kind: 'reasoning_refused' }; }` else continue to the generic path (which skips its restore because the call is settled) | AF-005 | stripping logic | — |
| `agent/loop/agent-turn-runner.ts` | File | Modify | runner | import from `llm-phase-outcome.ts`; `case 'reasoning_refused': nextInput = { llmUserMessage: null, turnId, sourceEvent: nextInput.sourceEvent, inputRawTraceIds: null }; continue;` | Exhaustive switch | counters for it | — |
| `autobyteus-server-ts/src/memory-sync/shared/memory-sync-path-policy.ts` | File | Modify | path policy | exclude `WORKING_CONTEXT_MEDIA_FOLDER_NAME` like `received_files`; comment cites this ticket | AF-007 | — | — |
| `autobyteus-ts/docs/agent_memory_design.md` | Doc | Modify | docs | §6: media pinning paragraph, and the reasoning paragraph names the refusal recovery; §8: a "Provider reasoning refusal" subsection beside 8.2 | AF-008 | — | — |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Doc | Modify | docs | file list: `working_context_media/` (pinned media; not synced; removed when unreferenced or with the run; snapshot strings name its files by absolute path, rewritten by any migration that moves run folders) | AF-008, AR-003 | — | — |
| `autobyteus-server-ts/docs/features/memory_sync.md` | Doc | Modify | docs | exclusions: the media folder | AF-008 | — | — |
| `autobyteus-server-ts/docs/design/collaboration_model.md` § 3 | Doc | Modify | run-storage contract | a run's memory includes pinned media (`working_context_media/`); Memory Sync never exports it (as CM-14 for received files); snapshot media strings may name these files by absolute path inside the run's own folder, so a migration that moves run folders rewrites them | AR-003, AR-004 | — | — |
| `GLOSSARY.md` (Memory) | Doc | Modify | vocabulary | "Memory (of a run)" lists pinned media; new entry **Pinned media**: a copy of a local image, audio or video file a native run's history refers to, taken when the message entered the history, kept in the run's own folder while the history refers to it | AR-004 | — | — |
| Tests (see Guidance) | Files | Add/Modify | — | — | — | — | — |

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| `memory/store/` | Persistence | Yes | Low | file operations stay in the store folder |
| `agent/loop/` | Main-Line Domain-Control | Yes | Low | outcome contract beside its writer |
| `llm/errors/` | Off-Spine Concern | Yes | Low | classifiers only |

## Derived Layering (If Useful)

`agent/loop` (control) → `memory` (history boundary) → `memory/store` (files); `agent/loop` → `llm/errors` (classification). Unchanged layering.

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths in this scope: the file-local `textsOf` in `context-length-refusal.ts` (moved); the outcome union's place in `llm-phase.ts` (moved, no re-export).
- Compatibility wrappers, dual paths, or legacy fallbacks kept: `None`. Old snapshots' original paths are not a compatibility path: they are current data read by the same readers (REQ-007).

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| `textsOf` in `context-length-refusal.ts` | Moved | `providerErrorTexts` in `provider-error.ts` | Same behavior |
| `LlmPhaseOutcome` declaration in `llm-phase.ts` | Moved | `llm-phase-outcome.ts` | No re-export |
| `RunMemoryFileStore.writeWorkingContextSnapshot` / `writeWorkingContextSnapshotState` | Dead: no production caller, only tests (FU-001, `grep -rln writeWorkingContextSnapshot` at 2a697882e3) | `WorkingContextSnapshotStore.write` | A third writer would skip removal |
| async form of `isValidMediaPath` | Replaced, same name | synchronous `isValidMediaPath` | Callers drop `await` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep the original path next to the pinned one in the message | Show the original name | Rejected | Raw traces and Activity keep the original path; the history needs only the source to read |
| Pin old messages on load | Make old runs stable | Rejected | Their first bytes are gone; pinning current bytes would freeze a possibly different picture; UC-002 covers them |
| Re-export `LlmPhaseOutcome` from `llm-phase.ts` | Avoid changing an import | Rejected | One import changes |
| Anthropic `drop_block` beta | Provider-side recovery | Rejected (DEC-002) | Our classified recovery |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Pin before merge | `copied.image_urls = copied.image_urls.map((url) => store.pinMedia(id, url)); … this.finalizer.finalize(...)` | Pinning after the finalizer merged the message into the previous user message (re-pins earlier urls) or in the assembler | One writer, before provenance ranges are combined |
| Removal inside every write | `store.write(id, payload, mediaSourcesOf(messages))` (snapshot first, then removal by name) | Removal in one caller only (the compaction commit would skip it); removal before the write (a crash leaves a snapshot naming removed files); matching by full path (a moved folder loses its bytes) | I-1, I-3, I-5 |
| Data-bounded recovery | `if (discardPrefixBoundReasoning()) return { kind: 'reasoning_refused' }` | A counter "one recovery per turn" | A later call of the same turn may need it again after new thinking; the data bound cannot loop without a successful call in between |
| Keep media on this restore | `restoreRequest(…, 'keep')` | `drop` | The refusal is not caused by the new media; dropping would lose the screenshot the agent just read |

## Change / Refactor Sequence

1. Red tests first (see Guidance): pinning (overwrite between two requests) and the loop (fake refusal).
2. `isValidMediaPath` synchronous and its callers; `memory-file-names.ts`, `durable-file-replace.ts` (Buffer), store `pinMedia`, `write` with media in use, `mediaSourcesOf`.
3. Controller: pin in `append`, media in use in `persist`; compaction committer passes media in use; remove the dead `RunMemoryFileStore` writer and move its tests.
4. `provider-error.ts` `providerErrorTexts`; `context-length-refusal.ts` uses it; new classifier.
5. Binding `discard`; memory manager delegate.
6. Move `LlmPhaseOutcome`; add `reasoning_refused`; `settleFailed` branch; runner case.
7. Server path policy exclusion.
8. Docs (AF-008).
9. Live probes and the built-server checks (Guidance).

## Key Tradeoffs

- Absolute pinned paths, like every stored path today, versus paths relative to the run folder: relative paths would survive moving the data directory or a run folder, but every reader (4 renderers, the sanitizer, the compaction summary request) would need a resolver from the run folder, and every code that reads messages and writes them back (the reasoning strip, recovery restore) would have to keep the two forms apart. Chosen: absolute, with removal by name so a move never deletes bytes, and the run-storage contract telling a migration that moves run folders to rewrite the strings (AR-003, MP-001).
- Synchronous copy at append (≤ 25 MB) versus making append asynchronous: append and persist are synchronous today; a screenshot copy is sub-millisecond to a few ms.
- Pinning media the current model cannot take (SR-002): small disk cost, but the history stays model-neutral.
- Strip all on refusal versus finding the one changed block: the API only says which block failed, not which earlier content changed; strip-all is the provider's documented recovery and costs one cache restart.

## Risks

- R-001 (error wording): the classifier keys on two stable fragments; the unit test pins the observed text; the live check on a built server proves it on the real API.
- R-002 (storage): bounded by QR-001 (removal at every snapshot write).
- R-004: a future migration moves run folders without rewriting media strings: no bytes are lost (removal by name), but the moved run's pinned images are omitted per request until a fix-up rewrites the strings. Mitigated by the contract sentence in `collaboration_model.md` § 3 and `agent_memory.md`.
- R-005: the classifier keys on text only, without status 400 (ARCH-REV-001 suggestion): a false match costs one strip and one resend. Kept as designed.
- R-003: a snapshot write that removes media while an open recovery still holds it would leave a restored message naming a missing file. AF-004 shows no such persist exists; a restore-after-drop and restore-after-keep test covers it. If it happened, the sanitizer would omit the image with its existing "invalid" diagnostic, not fail the request.

## Design Walk (Mandatory)

| Walk (UC ID, or check) | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 overwrite | Pass | — |
| UC-001 over 25 MB / unreadable / remote | Pass | — |
| UC-001 same image read twice | Pass | content-addressed: one file |
| UC-001 restored or re-appended pinned url | Fixed | Would have copied the file onto itself; added the "already in the media folder" rule |
| UC-002 refusal with kept reasoning | Pass | — |
| UC-002 refusal with nothing left | Pass | generic path; the restore already happened with `keep` (the media did not cause it) |
| UC-002 refusal after a partly ingested stream (`recoverySettled`) | Pass | not recovered; generic path as today |
| UC-003 founder's run after upgrade | Pass | restore strip, then UC-002 for later overwrites of its old unpinned path |
| UC-004 restore | Pass | — |
| UC-005 compaction (boundary and after final response) | Fixed | ARCH-REV-001 AR-001: the commit writes the snapshot itself and the run may go idle; removal moved into the store's `write`, which the commit calls |
| Moved run folder (MP-001) | Fixed | AR-003: removal by name; contract sentence for migrations |
| Local media test ownership | Fixed | AR-002: one predicate |
| Run-storage docs (GLOSSARY, collaboration model § 3) | Fixed | AR-004: added to the inventory |
| UC-006 rollback drop | Pass | — |
| UC-007 intake | Pass | — |
| UC-008 runtime switch | Pass | — |
| UC-009 Gemini `.m4a` audio | Pass | extension kept in the pinned name |
| Overlap check settled | Pass | — |
| Dependencies each used by a spine step | Pass | — |
| Change inventory covers the area; removals have replacements | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `probes/turn-replay-probe.ts` with the overwrite task (investigation notes, Runtime findings; command there). It must turn green (no 400 over 8 steps).
- Tests (TESTING.md areas; names indicative):
  - autobyteus-ts unit, red before / green after: two requests through the memory manager and a fake renderer read; the image file is overwritten between them; the second request's earlier image bytes equal the first's (AC-001). Restore a new memory manager from the snapshot: same bytes (AC-002).
  - Store: pinnable rule (data:, http(s), no media extension, missing, directory, > 25 MB, already pinned), dedupe by content, extension kept; `write` keeps named files and removes the rest, keeps a file named under a different folder prefix (moved folder, I-5), tolerates a missing folder, logs and does not throw on a failed removal (AC-005, AC-006, QR-002).
  - Controller and compaction: url count and order kept with mixed sources; an after-final-response compaction removes the compacted messages' unused pinned files with no later persist (AR-001); restore `drop` removes; restore `keep` keeps (AC-006, R-003).
  - `isValidMediaPath` synchronous: the existing formatter tests and renderer tests pass with `await` removed.
  - Two reads of one path in one tool batch with an overwrite between them both pin the later bytes (the model never saw the earlier ones; ARCH-REV-001 residual note).
  - Classifier: the founder's observed text, the `tools` variant, a `redacted_thinking` variant, a nested provider error, and unrelated 400s (AC-003).
  - LlmPhase/runner: a fake refusal with kept reasoning → one resend in the same turn, reasoning stripped and persisted, an `llm_request_recovery` trace with `LlmPhase.reasoningRefused`, no error event; a fake refusal with none left → the turn ends with the provider's error (AC-003).
  - Old snapshot written by the base code loads with its paths unchanged and nothing is pruned outside the folder (AC-008).
  - Server: the path policy excludes `working_context_media` (AC-007).
  - Existing suites for compaction, intake, request recovery, runtime switch, restore and the renderers pass (AC-009).
- Live (test vault, AGENTS.md): the overwrite probe green on claude-sonnet-5-5 (AC-001); the same probe with pinning disabled is not needed: AC-003's live proof is the built-server check below.
- Built server, real Claude request (API/E2E): the overwrite scenario through the native runtime (AC-001); the scratch-node copy of the founder's run per DEC-005 (AC-004; tools must not run; only status, ids and counts in evidence); one live non-Anthropic image request (AC-009).
- Docs: AF-008 (rule-file sentences this change makes wrong are corrected in this ticket).
