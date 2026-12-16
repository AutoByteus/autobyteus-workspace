# Design Review Report — autobyteus-127 `anthropic-many-image-limit`

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/requirements-doc.md` (SR-003, Approved)
- Upstream Investigation Notes: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/investigation-notes.md` (AF-001..AF-017)
- Upstream Solution Revision Record: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/design-spec.md` (SR-003, `Ready`)
- Supplemental Task Artifacts Reviewed: `evidence/reducer-probe.json` (incl. `crossProcessSameBytes`), `evidence/mislabel-probe-base.json`, `probes/library/reducer-probe.mjs`, `follow-ups.md`, `handoff-solution-design.md`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004
- Architecture Review Revision Record: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer SR-004 (resolves ARCH-REV-001), 2026-12-16
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree `/home/autobyteus/workspace/autobyteus-127`, branch `autobyteus-127-anthropic-many-image-limit`, commit `8d51e9d675` (base `origin/personal` `5063272bc2`; code base unchanged since round 1). Round 2 adds `evidence/unreadable-image-probe-base.json` and a second module-cycles simulation of the SR-004 import list. Code opened at the cited lines; module graph from the repository's own checker (`scripts/module-cycles/check.mjs --base cee7263ab9`) on a simulation of the planned imports; root `DESIGN.md` and `GLOSSARY.md` read.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: new runtime dependency set shipped to every server platform, a new worker thread in `autobyteus-ts`, and changed bytes of Claude requests (prompt cache, kept thinking). Holds.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Design approval by the user is `Not required` (the Task's direction), not `Pending`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements / intended behavior understood: Yes. Shrink only (the founder, SR-002). Every Claude image of the agent's requests and of the cached-summary request is held to 2576 px and 5 MB base64. Within-limit bytes stay unchanged. Images are labelled from their bytes (REQ-010). Bytes that are not JPEG, PNG, GIF or WebP are left out with "invalid" (REQ-011, SR-004). A within-limit image with a readable header but damaged data is sent unchanged (measured as accepted). The stored history is untouched; other providers are unchanged.
- Relevant existing behavior and evidence confirmed (round 1, base unchanged):
  - `media-input-sanitizer.ts:79-160`; `anthropic-prompt-renderer.ts:132-165`.
  - Callers: `llm-request-assembler.ts:127`, `llm-phase-summary-port.ts:104`. `llm-phase.ts:176` builds the assembler per call from `llm.model`.
  - Outbound messages are read only at `llm-phase.ts:44` (the estimate counts images, `message-budget-strategy.ts:106`) and `llm-phase.ts:283-287` (the stream).
  - `LLMModel` is built only in `llm-factory.ts:41`, `ollama-provider.ts:186` and `lmstudio-provider.ts:108`.
  - 102's recovery patterns: `prefix-bound-reasoning-refusal.ts:9-12`, `llm-phase.ts:387-389`.
  - Round 2: `evidence/unreadable-image-probe-base.json`. HTML under `.jpg` → 400 `media_processing_failed`. A truncated 4032×3024 JPEG and a damaged 400×300 JPEG, headers intact → accepted.
- Scope guardrail confirmed: In Scope UC-001..004, 008, 012, 013; Out Of Scope FU-001..003, the SDK and Codex runtimes, intake; Preserved UC-005..007, 009..011.
- Every prospective blocking `Design Impact` finding is traceable: N/A (none open).
- Remaining material ambiguity: none. The former "sent as today" row is replaced by UC-013 and the out-of-scope row for damaged data (DEC-012).
- Use cases missing from the design: none. Checked: Model Routing switches, runtime switch, restore, rollback, DS-005, 102 recovery, the transcript summary path, and `BaseLLM.sendUserMessage` (not a native-runtime request path).
- Statements about existing code: all cited lines hold.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (S1) | Pass (DS-001, DS-003) | Confirmed | — |
| UC-002 | Changed | Pass | Pass (cases E, G) | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass (S2) | Pass | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-005 | Passing through | Pass | Pass (cases B–D) | Pass (identical block) | Confirmed | — |
| UC-006 | Passing through | Pass | Pass | Pass (AC-005 live) | Confirmed | — |
| UC-007 | Passing through | Pass | Pass | Pass (`imageSendLimits` null) | Confirmed | — |
| UC-008 | Changed | Pass (oversized, undecodable, or over 64 MP) | Pass | Pass | Confirmed | — |
| UC-009..011 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-012 | Changed | Pass | Pass (AF-004) | Pass | Confirmed | — |
| UC-013 | Changed (SR-004) | Pass (header not one of the four formats → `invalid`; within-limit data never decoded beyond the header) | Pass (AF-018, measured) | Pass (DS-003; the inventory rows do not list it, AR-004 Low) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*`, `evidence/*-base*.json` | Pass | Pass | Pass | Pass | Pass (evidence only) | — |
| `probes/library/*`, `evidence/reducer-probe.json` | Pass | Pass | Pass | Pass | Pass | — |
| `evidence/unreadable-image-probe-base.json` (AF-018) | Pass | Pass (inventory, REQ-011, AC-013) | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Bug fix with a missing model fact | — |
| Root cause explicit | Pass | `Missing Invariant`; AF-001..AF-007 | — |
| Refactor decision explicit | Pass | No refactor beyond the AF-002 dead code | — |
| Supported by design sections | Pass | The sanitizer stays the one owner of the outbound copy | — |

## Data Contract Verdict

No stored shape changes. In-process shapes: `ImageSendLimits` on `LLMModel`, and the worker job/result messages.

| Record / Message | Field Meaning/Writer/Reader | Identity/Lifecycle | Flows Walked | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | Pass | Pass (`null` means send as today) | Pass | Pass (cases A–H) | Pass | Pass |
| Fit job / fit result | Pass | Pass | Pass | Pass (AF-009/AF-010) | Pass | Pass |
| Anthropic `image` block | Pass | N/A | Pass | Pass (mislabel and unreadable probes) | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Snapshots, pinned media, workspace files | `Not Affected` | Pass | Pass | N/A | Pass | Reduced copies and cached refusals live in memory only |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass (UC-013 missing from the row: AR-004) |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass. Writing only (AR-004): the inventory row omits UC-013, and the step names `prepare(source, base64, limits)` where the Interface table now has `prepare({ base64, fileIdentity, limits })` |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages` | Pass | Pass | Pass | Pass | — |
| `ImageFitter.prepare` | Pass | Pass | Pass | Pass | The sanitizer supplies `fileIdentity` from its own pre-read `stat` |

## Existing Capability / Subsystem Reuse Verdict

Unchanged from ARCH-REV-001: Pass for every need (outbound copy extended; model fact beside `multimodalCapabilities`; `getMimeType` reused; new library justified; worker pattern reused; new cache justified by QR-001).

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Media type of a Claude image | fitter (bytes); renderer `:146-156` | One owner; the renderer only reads the data URI's type | Pass | — |
| Readable/identifiable image | sanitizer `:99-106`; fitter header read | One owner per model kind | Pass | — |
| File identity for the cache key | sanitizer `stat` (`:70-77`), passed to the fitter | One owner (the sanitizer reads it; the fitter keys on it) | Pass | — |
| Reduced copies, refusals, worker lifecycle | `ImageFitter` only | — | Pass | — |
| 25 MB read cap vs 5 MB send cap | sanitizer constant, model fact | Separate | Pass | — |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs --base 8d51e9d675` on a simulated commit with the SR-004 import list:
- `image-fit/image-send-limits.ts` imports nothing;
- `image-fit-worker.ts` imports that type, plus packages;
- `image-fitter.ts` imports that type, the worker's message types, `node:*` and packages;
- `media-input-sanitizer.ts` imports `./image-fit/image-fitter.js` and the type `./image-fit/image-send-limits.js`, and has no edge to `models.ts`;
- `models.ts` and `anthropic-supported-model-definitions.ts` import the type from `./utils/image-fit/image-send-limits.js`.

Result: **"no new reciprocal folder pair (exit 0)", "review: no finding"**. `autobyteus-ts/src` stays at 46 pairs at depth 3, and `image-fit` is a leaf.

The planned graph is explicit: `Pass`. Every planned import is listed, type-only imports included (`design-spec.md` § Dependency Rules). The forbidden rows can be checked, including `image-fit/*` → anything outside the folder. `pnpm check:module-cycles` is named as the check on the implementation.

| Common Dependency Break | Added / Extended? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Simulation above | The type sits with the fitter that applies it (AR-002 resolved) | Pass |
| Back edge against a spine | No | — | — | Pass |
| Lower module → higher module | No | `image-fit` imports nothing outside its folder | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency (P13) | No | The module-level `ImageFitter` meets the three conditions; its reason is recorded and holds. The worker is ref'd while busy | — | Pass — deviation recorded, reason holds |
| Unused / missing edge | No | Every listed edge is used by a DS step | — | Pass |

Import claims ("image-fit imports nothing outside its folder"; "no edge to models.ts"): checked in the simulation. `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages(messages, ModelMediaFacts)` | outbound copy | Pass | Pass (a structural narrowed shape that `LLMModel` satisfies; each field's type is imported from its owner) | Low | Pass |
| `ImageFitter.prepare({ base64, fileIdentity, limits })` | one image | Pass | Pass (`fileIdentity` or `null` for non-file sources) | Low | Pass |
| worker job/result | one image's pixels | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `llm` model facts and Claude rows | Pass | Pass (the Claude value sits with the Claude rows) | Pass | Pass | — |
| `llm/utils` outbound media | Pass | Pass | Pass | Pass | — |
| `llm/utils/image-fit` | Pass | Pass (holds the type it applies) | Pass | Pass | — |
| `llm/prompt-renderers` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | Pass | Pass (`image-fit/image-send-limits.ts`) | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed: `Pass`.

One vocabulary (Principle 9): `Pass`. `GLOSSARY.md` gets "Send limits", "Prepared image" and "Reduced copy" (Change Scope; AR-003 resolved).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `image-fit/image-send-limits.ts` | Pass | Pass | N/A | Pass | type only |
| `image-fit/image-fitter.ts` | Pass | Pass | N/A | Pass | — |
| `image-fit/image-fit-worker.ts` | Pass | Pass | N/A | Pass | — |
| `anthropic-supported-model-definitions.ts` | Pass | Pass | N/A | Pass | Claude value + rows |
| sanitizer, renderer, assembler, phase, summary port | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `llm/utils/image-fit/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

Every export of the touched files was checked with `git grep -w` (ARCH-REV-001). The set of touched files is unchanged in SR-004. There is no dead code beyond AF-002.

| Item | Named | Replacement | Scope Explicit | Verdict |
| --- | --- | --- | --- | --- |
| `MediaInputSanitizer` class | Pass | Pass | Pass | Pass |
| `removedImageCount` | Pass | Pass | Pass | Pass |
| `RequestPackage.mediaDiagnostics` | Pass | Pass | Pass | Pass |
| Assembler default capabilities | Pass | Pass | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Sanitizer input | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–5 (step 1 now creates `image-fit/image-send-limits.ts`) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict |
| --- | --- | --- | --- | --- |
| Where Claude's rule lives | Yes | Pass | Pass | Pass |
| Outbound image / cache key | Yes | Pass | Pass | Pass |

## Design Walk Verdict

`Pass`. My own walks of UC-001..012 from ARCH-REV-001 still hold. New and changed walks this round:
- UC-013: the HTML bytes are base64; the header read cannot identify them → `invalid` → omitted with one diagnostic; the rest is sent.
- A within-limit damaged JPEG: the header is readable and within limits → same payload as a data URI, not decoded.
- An oversized damaged JPEG (for example the truncated 4032×3024): the worker's decode fails → cached refusal → `invalid` on this request and every later one, with no new job (UC-008/AC-008).
- A worker crash: not cached; retried on the next request.
- Cache key: the sanitizer's pre-read `stat` → `fileIdentity` → key. No stat-after-read window.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

Prior findings AR-001, AR-002 and AR-003 are resolved; see the revision record.

### AR-004 — Design Impact — Low (category 3)

- Protected: UC-013 (DS-001, DS-003); Principle 18 (a design document consistent with itself).
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem (writing only): two places in the spine text were not updated in SR-004.
  - The Spine Inventory rows DS-001 and DS-003 (`design-spec.md:123,125`) do not list UC-013, although the use-case table maps it to DS-003.
  - The DS-003 step at `design-spec.md:141` still reads `ImageFitter.prepare(source, base64, limits)`. The Interface table now defines `prepare({ base64, fileIdentity, limits })`, with `fileIdentity` from the sanitizer's pre-read `stat`.
  - The Interface table and the Guidance decide the matter, so nothing about what gets built is ambiguous.
- Required update: implementation may fix it in passing. Follow the Interface table's signature, and add UC-013 to the DS-001/DS-003 rows if the spec is edited again.
- Recipient: implementation (in passing).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — (AR-001 resolved) |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 9.5 | AR-004 (Low) |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — (AR-002 resolved) |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — (AR-003 resolved) |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

Overall: 9.95 (average). Every category is at or above the 9.5 bar.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (`/implementation_engineer`). The Solution Designer gets the informational pass notification.

## Residual Risks

- **Recorded by the design:** R-001 (one-time prompt-cache restart and 102 recovery, AC-005), R-002 (platforms, AC-010), R-003 (library or zlib byte changes), R-004 (EXIF), R-005 (GIF first frame), and R-006 (first-request latency after a restart; Stop takes effect after preparation; accepted).
- **Refusals in the cache.** Refusals are now cached in an LRU measured by base64 length. Give a refusal entry a small nominal size, or count entries as well as bytes, so refusals count toward QR-002's bound. This is an implementation detail; the number of undecodable images is tiny in practice.
- **AC-010.** It is proven on this host's built server only. The other platforms rely on "no native binary", which the AC accepts.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 3 = 9.5 (AR-004, Low)
- Notes: implementation runs `pnpm check:module-cycles` on the real imports (`image-fit` must not join a cyclic group) and fixes AR-004 in passing.
