# Design Review Report — autobyteus-127 `anthropic-many-image-limit`

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/requirements-doc.md` (SR-003, Approved)
- Upstream Investigation Notes: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/investigation-notes.md` (AF-001..AF-017)
- Upstream Solution Revision Record: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/design-spec.md` (SR-003, `Ready`)
- Supplemental Task Artifacts Reviewed: `evidence/reducer-probe.json` (incl. `crossProcessSameBytes`), `evidence/mislabel-probe-base.json`, `probes/library/reducer-probe.mjs`, `follow-ups.md`, `handoff-solution-design.md`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer `Architecture Design Complete` (SR-003), 2026-12-16
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/home/autobyteus/workspace/autobyteus-127`, branch `autobyteus-127-anthropic-many-image-limit`, commit `cee7263ab9` (base `origin/personal` `5063272bc2`). Code opened at the cited lines; module graph from the repository's own checker (`scripts/module-cycles/check.mjs --base cee7263ab9`) on a simulation of the planned imports; root `DESIGN.md` and `GLOSSARY.md` read.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: new runtime dependency set shipped to every server platform, a new worker thread in `autobyteus-ts`, and changed bytes of Claude requests (prompt cache, kept thinking). Holds.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Design approval by the user is `Not required` (the Task's direction), not `Pending`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`, except one contradiction between the approved requirements and the design on unidentifiable image bytes (AR-001).
- Approved requirements / intended behavior understood: Yes. Shrink only (the founder, SR-002); 2576 px / 5 MB base64 on every Claude image of the agent's and the cached-summary requests; within-limit bytes unchanged; label from bytes (REQ-010); stored history untouched; other providers unchanged.
- Relevant existing behavior and evidence confirmed: `media-input-sanitizer.ts:79-160` (capability, 25 MB stat, whole-read non-empty check, source kept); `anthropic-prompt-renderer.ts:132-165` (second read, label by extension, else `image/jpeg`); callers `llm-request-assembler.ts:127`, `llm-phase-summary-port.ts:104`; `llm-phase.ts:176` builds the assembler per call from `llm.model`; outbound messages are read only by `estimateMessagesTokens` (`llm-phase.ts:44`, counts images × 1,600 at `message-budget-strategy.ts:106`) and `streamMessages` (`llm-phase.ts:283-287`). `LLMModel` is built only at `llm-factory.ts:41`, `ollama-provider.ts:186`, `lmstudio-provider.ts:108`; no server-side construction. 102's recovery matches "bound to a different conversation" (`prefix-bound-reasoning-refusal.ts:9-12`, `llm-phase.ts:387-389`).
- Scope guardrail confirmed: In Scope UC-001..004, 008, 012; Out Of Scope FU-001..003, SDK/Codex runtimes, intake; Preserved UC-005..007, 009..011; Review Authority as written.
- Every prospective blocking `Design Impact` finding is traceable: Yes (AR-002 → UC-001/UC-004 via DS-003).
- Remaining material ambiguity: AR-001.
- Use cases missing from the design: none in the area. Checked: Model Routing switches (limits read per call from `llm.model`), runtime switch, restore, rollback, DS-005, 102 recovery, transcript compaction (text only), `BaseLLM.sendUserMessage` (not a native-runtime request path; no production caller).
- Statements about existing code opened at their lines: all cited lines hold (AF-001..AF-007, AF-012, AF-016; `embedding-model-runner.ts:26` worker URL rule).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (S1) | Pass (DS-001, DS-003) | Confirmed | — |
| UC-002 | Changed | Pass | Pass (cases E, G) | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass (S2) | Pass (no stored change; first request prepared) | Confirmed | — |
| UC-004 | Changed | Pass | Pass (`llm-phase-summary-port.ts:104`) | Pass (DS-002) | Confirmed | — |
| UC-005 | Passing through | Pass | Pass (cases B–D) | Pass (same payload, same type → identical block) | Confirmed | — |
| UC-006 | Passing through | Pass | Pass (102 patterns match "Content before this block differs") | Pass (AC-005 live) | Confirmed | — |
| UC-007 | Passing through | Pass | Pass | Pass (`imageSendLimits` null) | Confirmed | — |
| UC-008 | Changed | Pass for oversized-undecodable and > 64 MP | Pass | Pass | Confirmed | — |
| UC-009..011 | Passing through | Pass | Pass | Pass (checks before preparation; stored history untouched) | Confirmed | — |
| UC-012 | Changed | **Fail** for bytes whose header cannot be read: the design omits them (DS-003 "type unknown → invalid"); the approved requirements' Unclear row says "Unchanged: sent as today" | Pass (AF-004) | Pass otherwise | Needs Correction | AR-001 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*`, `evidence/*-base*.json` | Pass | Pass | Pass | Pass | Pass (evidence only) | — |
| `probes/library/*`, `evidence/reducer-probe.json` | Pass | Pass | Pass (q90 in the run; q85 in the ladder, stated in its note; cross-process sameness recorded) | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Bug fix with a missing model fact | — |
| Root cause explicit | Pass | `Missing Invariant`; AF-001..AF-007 | — |
| Refactor decision explicit | Pass | No refactor beyond AF-002 dead code | — |
| Supported by design sections | Pass | Sanitizer stays the one owner of the outbound copy | — |

## Data Contract Verdict

No stored shape changes. In-process shapes: `ImageSendLimits` on `LLMModel`, and the worker job/result messages.

| Record / Message | Field Meaning/Writer/Reader | Identity/Lifecycle | Flows Walked | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | Pass | Pass (declared per Claude row; `null` = send as today) | Pass | Pass (cases A–H) | Pass | Pass |
| Fit job / fit result | Pass | Pass (job id; one at a time) | Pass | Pass (AF-009/AF-010 prototypes) | Pass | Pass |
| Anthropic `image` block | Pass (`media_type` from bytes; `data` reduced only when over) | N/A | Pass | Pass (mislabel probe) | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Snapshots, pinned media, workspace files | `Not Affected` | Pass (read only; reduced copies in memory only) | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Bounded local | Pass | Pass | Pass (`sanitizeMediaInputMessages` boundary, `ImageFitter` owner) | Pass | Pass | Pass | Pass (DS-001/DS-002 at "outbound copy built") | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages` | Pass | Pass | Pass (renderers, `AnthropicLLM` forbidden from `image-fit/*`) | Pass | Callers pass `llm.model` as one required input |
| `ImageFitter.prepare` | Pass | Pass (worker, cache internal) | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Outbound media copy | Pass | Pass (extend) | N/A | Pass | — |
| Per-model media facts | Pass | Pass (new field beside `multimodalCapabilities`; reason recorded) | Pass | Pass | — |
| Data-URI type | Pass | Pass (`getMimeType`, `media-payload-formatter.ts:23-32`) | N/A | Pass | — |
| Image decode/resize | Pass | Pass (no runtime image library in server/ts; sharp native) | Pass | Pass | — |
| Worker pattern | Pass | Pass (pattern of `embedding-model-runner.ts`, not its code: it is the server's embedding owner) | Pass | Pass | — |
| Cache | Pass | Pass (none for media) | Pass (QR-001: ≈ 1.4 s per 12 MP photo on every request otherwise) | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Media type of a Claude image | fitter (bytes); renderer `anthropic-prompt-renderer.ts:146-156` | One owner; renderer only reads the data URI's type | Pass. The renderer's extension/JPEG branch remains for sources that never pass the sanitizer (`BaseLLM.sendUserMessage`, used by tests only; not a native-runtime request) | — |
| Non-empty/readable image | sanitizer `:99-106`; fitter header read | One owner per model kind (limits → fitter) | Pass | — |
| Reading image bytes | sanitizer, renderer | Separate (Claude: read once) | Pass | — |
| 25 MB read cap vs 5 MB send cap | sanitizer constant, model fact | Separate | Pass: different inputs (any provider vs Claude); a change to Claude's limit touches one only | — |
| Cache of reduced copies, worker lifecycle | `ImageFitter` only | — | Pass | — |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs --base cee7263ab9` (TypeScript 5.9.3 parser, type-only imports counted) on a simulated commit that adds the planned imports: `llm/image-send-limits.ts` (new, no imports); `models.ts` and `anthropic-supported-model-definitions.ts` → `./image-send-limits.js`; `media-input-sanitizer.ts` → `./image-fit/image-fitter.js` and (type) `../models.js` for `ModelMediaFacts`; `image-fitter.ts` → (type) `../../image-send-limits.js`, (type) `./image-fit-worker.js`, packages; `image-fit-worker.ts` → packages only.

Result: no new reciprocal folder pair, but one review item: **the depth-3 cyclic group of `autobyteus-ts/src` is enlarged from 9 to 10 members; the new member is `llm/utils/image-fit`**, through the new edges `llm/utils → llm/utils/image-fit` (`media-input-sanitizer.ts` → `image-fitter.ts`) and `llm/utils/image-fit → llm` (`image-fitter.ts` → `image-send-limits.ts`, type), closed by the existing `llm → llm/utils`. A second simulation with `ImageSendLimits` declared in `llm/utils/image-fit/image-send-limits.ts` (imported by `models.ts`, the Claude value and the fitter) reports "no finding": the folder stays a leaf.

The planned graph is explicit: `Fail` — it omits `image-fitter.ts → llm/image-send-limits.ts` and `media-input-sanitizer.ts → llm/models.ts` (type, for `ModelMediaFacts`), and the first of them is the edge that grows the cycle (AR-002). The other rows are precise; the forbidden rows are checkable; the worker message contract has one owner (`image-fit-worker.ts`).

| Common Dependency Break | Added / Extended? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | **Yes** (enlarged group) | `image-fitter.ts → llm/image-send-limits.ts` (T) + `media-input-sanitizer.ts → image-fitter.ts` (V) + existing `llm → llm/utils` | The limits type is declared with the model facts, while the owner that asks for it and applies its fields is the fitter. Declare `ImageSendLimits` with the fitter in `image-fit/`; `models.ts` and the Claude value import it (forward edge only). Or record a disposition with a reason | Fail (AR-002) |
| Back edge against a spine | No | — | — | Pass |
| Lower module → higher module | No | `image-fit` reaches no agent/memory code | — | Pass |
| Boundary bypass | No | assembler/summary port reach only the sanitizer | — | Pass |
| Hidden dependency (P13) | No | Module-level `ImageFitter`: created at module load (nothing uses it before it exists), no caller references (no loop), worker failures fail each job loudly (`invalid` + `console.warn`), worker restarts on the next job. Reason recorded under Dependency Rules; holds | — | Pass — deviation recorded, reason holds |
| Unused / missing edge | **Yes** (two used edges unlisted) | as above | Add them to the table | Fail (AR-002) |

Import claims ("worker imports only packages and type-only siblings"): checked in the simulation; holds as planned. `N/A` for code (not built yet).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages(messages, ModelMediaFacts)` | outbound copy | Pass | Pass (`Pick<LLMModel, …>`, a narrowed owner type) | Low | Pass |
| `ImageFitter.prepare(source, base64, limits)` | one image | Pass | Pass | Low | Pass |
| worker job/result | one image's pixels | Pass | Pass (job id) | Low | Pass |

Empty indirection check: `Pass` — `ImageFitter` owns the header rule, cache, in-flight map and worker lifecycle.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `llm` model facts | Pass | Pass | Pass | Pass | — |
| `llm/utils` outbound media | Pass | Pass | Pass | Pass | — |
| `llm/utils/image-fit` | Pass | Pass | Pass | Pass | Placement of the limits type: AR-002 |
| `llm/prompt-renderers` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | Pass | See AR-002 (which folder owns the type) | Pass | Pass | Counted in category 6 |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | Pass | Pass | Pass (separate from `MultimodalCapabilities`) | N/A | Pass | — |

Derived consumers listed: `Pass` (stream and estimate, AF-007; verified).

One vocabulary (Principle 9): `Fail` (Low) — the design introduces "send limits", "prepared image" and "reduced copy" (its Terminology), but `GLOSSARY.md` requires a design that introduces a word to add it there in the same change, and neither the Change Scope nor the file mapping lists `GLOSSARY.md` (AR-003).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `llm/image-send-limits.ts` | Pass | Pass | N/A | Pass | Type placement: AR-002 |
| `image-fit/image-fitter.ts` | Pass | Pass | N/A | Pass | — |
| `image-fit/image-fit-worker.ts` | Pass | Pass | N/A | Pass | — |
| sanitizer, renderer, assembler, phase, summary port | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `llm/utils/image-fit/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

Checked every export of the touched files with `git grep -w` over src and tests of all packages (frozen copies excluded): no further dead export; `MediaInputSanitizer`, `removedImageCount`, `mediaDiagnostics` confirmed dead/test-only as AF-002 says.

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MediaInputSanitizer` class | Pass | Pass | Pass | Pass | — |
| `removedImageCount` | Pass | Pass (test assertion removed) | Pass | Pass | DESIGN rule 11 |
| `RequestPackage.mediaDiagnostics` | Pass | Pass (`console.warn` stays) | Pass | Pass | — |
| Assembler default capabilities | Pass | Pass (required `ModelMediaFacts`) | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Sanitizer input | No | Pass (one required argument; rejection log) | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–5 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Where Claude's rule lives | Yes | Pass | Pass | Pass | — |
| Outbound image / cache key | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`, except the UC-012/UC-008 row for unidentifiable bytes, which is carried as AR-001 (a basis contradiction, not a walk the spines cannot carry). My own walks:

- UC-001/002 (S1 shape): sanitizer → `prepare` → header > limit → cache miss → worker (EXIF, resize, q85, ladder) → data URI → renderer `getMimeType` → accepted. Every rule decided (guidance lines 438-443).
- UC-003: restore reads the same snapshot; the first request prepares; nothing stored changes. Pass.
- UC-004: summary port passes `llm.model`; transcript path is text only. Pass.
- UC-005: `.jpg/.png/.gif/.webp` path whose bytes match → same payload, `mime.lookup` and header give the same type → identical block. Pass.
- UC-006: changed earlier image → "Content before this block differs" → `isPrefixBoundReasoningRefusal` → `discardPrefixBoundReasoning` once → resend; then deterministic, cached bytes. Pass (AC-005 live).
- UC-007: `imageSendLimits` null → today's path. Pass.
- UC-008: undecodable / > 64 MP (8000² = 64,000,000, so every larger image has a side > 8000) → `invalid`. Pass.
- UC-009..011: act on the stored history or run before preparation. Pass.
- UC-012: header type → data URI type. Pass for identified bytes; unidentified bytes → AR-001.

## Material Premise Validation

None. The residual risks below rest on supported scenarios but carry no finding.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| Image whose header cannot be read at all, within the 25 MB cap | Requirements say "sent as today"; design omits it. Reachable: an agent saves a failed download (HTML error page) or a truncated file under an image name, then `read_file` takes it (extension + non-empty checks only) | AR-001 | Open |

## Review Decision

`Fail`.

## Findings

### AR-001 — Requirement Gap — High (category 1)

- Protected: UC-012 (refusal outcome), UC-008, REQ-006, REQ-010, requirements "Rejected Or Unclear Scenarios" row 4.
- Scope status: `Requirement Gap — User Approval Required` (approvable by the Solution Designer within the Task's direction, as SR-003 was).
- Changes approved behavior: `Yes` for one input class; approval pending.
- Problem: the approved basis gives two answers for an image whose bytes cannot be identified. The Unclear row says "An image whose header cannot be read at all … Unchanged: sent as today". UC-012's refusal outcome says bytes in a format Claude does not accept are left out with "invalid". The design (DS-003: "type unknown or not JPEG/PNG/GIF/WebP → `invalid`"; walk UC-008 "unknown type") implements the second. "Sent as today" is also no longer well defined in the target: today means labelled by extension or `image/jpeg`, a rule the design removes for Claude images.
- Evidence: `requirements-doc.md` lines 56 and 47; `design-spec.md` lines 72, 138, 425, 438.
- Required update: resolve the row in the requirements (and approval record), then make the design state the same rule. Recommended (non-authoritative): omit with "invalid", because Claude accepts only the four formats and a request carrying such bytes is likely refused on every retry. A one-request probe (HTML bytes named `.jpg`) would settle it. A related case is not covered by any row: an image with a readable header but damaged data, within the limits, is sent unchanged. Not measured; say whether it stays out of scope.
- Why proportionate: a one-row requirements decision; the design already carries the omission.
- Recipient: Solution Designer.

### AR-002 — Design Impact — Medium (category 6)

- Protected: UC-001, UC-004 (DS-003); the repository's module-cycle check (`check:module-cycles`) needs a recorded disposition for this item.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the planned graph omits two edges the design needs: `image-fitter.ts → llm/image-send-limits.ts` (the fitter reads `ImageSendLimits`) and `media-input-sanitizer.ts → llm/models.ts` (type, `ModelMediaFacts = Pick<LLMModel, …>`). The first one pulls the new `llm/utils/image-fit` folder into the existing depth-3 cyclic group of `autobyteus-ts/src` (9 → 10 members). That cycle growth is this change's. The design records no disposition for it.
- Ownership cause: the type is declared with the model facts (`llm/`), but the owner that asks for it and applies its fields is the fitter. Principle 11: declare the type with the owner that asks for it, not beside the declarer.
- Evidence: checker output on the simulation ("enlarged or merged, 10 members … new edge inside the group: llm/utils → llm/utils/image-fit … llm/utils/image-fit → llm"); second simulation with the type in `image-fit/` → "review: no finding".
- Required update: declare `ImageSendLimits` in `llm/utils/image-fit/` (for example `image-send-limits.ts` beside the fitter); `models.ts`, the Claude value and the sanitizer import it from there; keep the worker free of it or type-only. Or keep the placement and record the disposition with its reason. Either way, list every planned edge, including `media-input-sanitizer.ts → models.ts` (type).
- Why proportionate: moves one type declaration and two table rows; no behavior change.
- Recipient: Solution Designer.

### AR-003 — Design Impact — Low (category 8)

- Protected: Principle 9 / `GLOSSARY.md` rule ("a design that introduces a word … adds it here in the same change").
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the change inventory leaves out a document update. The design introduces "send limits", "prepared image" and "reduced copy" (Terminology, `design-spec.md:56-60`), but `GLOSSARY.md` is in neither the Change Scope docs nor the file mapping.
- Required update: add `GLOSSARY.md` (at least "Send limits"; the others if they appear outside this ticket's docs) to the Change Scope docs list.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-001 |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 8 | AR-002 |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 9.5 | AR-003 |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

Overall: 9.5 (average). Below the bar in categories 1 and 6.

## Classification

`Requirement Gap` (AR-001) together with `Design Impact` (AR-002, AR-003).

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

These are not findings. The areas the Solution Designer asked about, then suggestions:

- **Rule in the sanitizer as a model fact.** Sound. The sanitizer is the one owner of the outbound copy and its diagnostics. A model fact keeps other providers unchanged without a provider check. The renderer only reads a type that was decided elsewhere. Note: declaring `imageSendLimits` also switches on "label every image from its bytes". The Terminology states this ("Prepared image"), and it follows because the limit check reads the bytes anyway.
- **Worker thread and process-wide fitter (P13).** The reason holds. Implementation detail: the worker is `unref`'d even while a job runs. In a process with no other open handle, for example a plain Node probe such as `stuck-run-probe.ts`, Node can exit while a reduction is pending. Keep the worker ref'd while a job is in flight and unref it when idle. The server is not affected.
- **Determinism and cache key.** Measured within one process and across processes. PNG output goes through Node's zlib, which can differ across Node versions or CPUs. That means one prompt-cache restart and at most one 102 recovery after moving a run to another node or after a Node upgrade, the same class as R-003. Take the file-identity key from a `stat` made before the bytes are read; the sanitizer already stats local files before reading them (`media-input-sanitizer.ts:70-77`). Otherwise a file rewritten between the read and a later `stat` could cache old bytes under new identity data. Only pre-102 workspace paths can change; pinned media are content-addressed.
- **Failures are not cached.** An oversized image that cannot be decoded is sent to the worker again on every request: up to about 1 s each time, plus a warning, for as long as it stays in the history. Consider caching deterministic decode refusals by key and leaving only worker crashes uncached.
- **Latency.** One worker queue serves the whole process. After a restart, a run with N oversized images waits about N × 0.2–1.4 s on this host before its request starts (several times longer on Termux), and other runs queue behind it. Stop takes effect only after preparation finishes, because the sanitizer does not observe the turn's abort signal. QR-001 timings in the implementation handoff should include the S1 first request after a restart.
- **Platforms (AC-010).** Pure JS and WebAssembly, with no `.node` file. `pnpm deploy` ships `autobyteus-ts/dist`, so the `.js` worker sibling resolves there. The check runs on the built server on this host only. The other platforms rely on "no native binary", which the AC accepts.
- **102 interplay (AC-005).** The refusal wording matches 102's patterns, and recovery happens once per turn. A transient worker failure leaves an image out of one request. That can also trigger one 102 strip, which permanently discards kept reasoning.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1 = 7 (AR-001), category 6 = 8 (AR-002), category 8 = 9.5 (AR-003)
- Notes: The structure is sound: one owner for the outbound copy, a model-declared fact, a process-wide fitter that meets Principle 13, and dead code removed. A revision needs the AR-001 requirements decision and the AR-002 type placement (or a recorded disposition).
