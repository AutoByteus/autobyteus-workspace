# Design Spec — autobyteus-127 `anthropic-many-image-limit`

## Solution And Approval Basis

- Current solution revision ID: `SR-005` (SR-004: ARCH-REV-001 resolved; SR-005: wording synced to implementation IR-002, no design change)
- Approved requirements baseline: `requirements-doc.md` at SR-004. SR-001, SR-003 and SR-004 approved by the Solution Designer within the Task's direction (user informed in my conversation, 2026-12-16); SR-002: the founder's own decision "let's just do the shrink. Do not do automatic compact" (2026-12-16).
- Behavior-defining supplements: none.
- User approval of the design, when the direction requires it: `Not required` (the Task: "Decide the design yourselves").
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/investigation-notes.md` (architecture rows AF-001..AF-017)
- Authorities read (2026-12-16): `references/design-principles.md` (full); `/home/autobyteus/workspace/autobyteus-127/DESIGN.md` (full; no `DESIGN.md` under `autobyteus-ts`); `references/design-examples.md` Examples 11 and 12; `templates/design-spec-template.md`.
- Project design-principle conflicts: none.

## Current-State Read

Every native-runtime request is built from the run's working context. `LLMRequestAssembler.buildRequestPackage` (`llm-request-assembler.ts:121-138`) and compaction's cached summary (`llm-phase-summary-port.ts:102-108`) pass the history through `sanitizeMediaInputMessages` (`media-input-sanitizer.ts:113`), which builds the outbound copy: it drops media the model marks unsupported, drops local files over 25 MB, reads every image whole to check it is non-empty, and keeps each image's original source string (AF-001). `AnthropicLLM` renders the copy with `AnthropicPromptRenderer`, which reads every image again and labels it from the file extension, or `image/jpeg` for any non-path source (AF-003).

Nothing looks at an image's pixels or its real format. Claude refuses (measured): any image over 3000 px per side once a request has more than 20 images, any image over 8000 px, any image over 10 MB base64, and any image whose `media_type` differs from its bytes (AF-004). The stored history keeps the image, so every later request is the same refused request (reproduced: S1, S2).

The structure is healthy: the sanitizer is the one owner of "the provider-facing copy of a request's media", with model-declared facts (`multimodalCapabilities`) as input. What is missing is a model-declared image limit and the step that applies it. Dead code sits in the touched files (AF-002).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: one capability in `autobyteus-ts` (≈ 4 new files under one new folder, ≈ 7 modified files, one model field), one new third-party dependency set, tests in 4–5 suites; no stored data, no API, no UI, no server code change.
- Architectural risk: `High`
- Risk rationale: a new runtime dependency set (image codecs, WebAssembly for WebP) that ships in every server package (Desktop macOS/Linux, Docker x64/arm64, Android Termux), and a new worker thread in `autobyteus-ts`; it changes the bytes of every Claude request that holds an oversized or mislabelled image, which touches prompt caching and kept thinking (102's recovery, R-001). A wrong choice fails on a platform or breaks a running run's first request.
- Escalation trigger: a shipped platform cannot load the dependency or start the worker (AC-010); the reduced bytes are not identical across requests or restarts (REQ-004); the 102 binding recovery does not recover the first request after the upgrade (AC-005); a check needs `autobyteus-server-ts` or packaging script changes beyond the dependency itself. Each goes back to the Solution Designer.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| AF-001, AF-002 | `media-input-sanitizer.ts`, `llm-request-assembler.ts`, `llm-phase-summary-port.ts` | One owner builds the outbound copy for both request kinds; dead class/field/count | Extend the sanitizer; remove the dead code | — |
| AF-003, AF-004, AF-005 | `anthropic-prompt-renderer.ts:132-165`; `probes/mislabel-probe.ts` | Renderer labels by extension or JPEG; Claude refuses a mismatch | Outbound image source becomes a data URI labelled from the bytes; renderer reads a data URI's type | — |
| AF-006 | `llm/models.ts`, `anthropic-supported-model-definitions.ts` | Model facts live on `LLMModel`; Claude models come only from 7 rows | `imageSendLimits` on `LLMModelOptions`/`LLMModel`, set on every Claude row | — |
| AF-007 | `llm-phase.ts:44,284`, `message-budget-strategy.ts:106` | Outbound sources reach only the stream and the count-based estimate | A data-URI source changes no other behavior | — |
| AF-008 | Agent SDK binary | Same remedy (per-model image limits, bound before sending) | Confirms the approach | — |
| AF-009, AF-010 | `evidence/reducer-probe.json`, `probes/library/*` | jimp 2.3.1 modules: pure JS + WebAssembly WebP, deterministic, 12 MP photo ≈ 1.3–1.4 s, byte cap reached in ≤ 2 steps | Library choice; JPEG q85; byte-cap ladder | Speed on Termux phones (slower CPU, same code) |
| AF-011, AF-012, AF-017 | embedding worker precedent | Synchronous decode would stall the server; a worker thread is the repository's pattern | One lazily started worker | — |
| AF-013, AF-014 | packaging scripts | Regular dependencies ship to every platform; WebAssembly already ships; no prune touches the candidates | No packaging change | Proven on the built server by AC-010 |
| AF-015 | timing | Content hash 12 ms per 14 MB | Cache key: file identity for local files, content hash otherwise | — |
| AF-016 | `media-file-kind.ts` | Local images are the four formats Claude accepts | The reducer decodes exactly these four | — |
| AF-018 | `evidence/unreadable-image-probe-base.json` | Bytes that are not an image (HTML under `.jpg`): 400 "Could not process image"; readable header with damaged or truncated data: accepted | Unidentifiable bytes → omitted (UC-013); within-limit images are not fully decoded | — |
| AF-019 | ARCH-REV-001 AR-002 (module-cycles checker on simulated imports) | The limits type in `llm/` makes `image-fit` join the existing depth-3 cyclic group; declared in `llm/utils/image-fit/` it reports no finding | The type lives with the fitter that applies it | Re-run the checker on the real imports |

## Intended Change

A Claude model declares its image send limits (2576 px longer side, 5 MB base64). When the model declares them, the sanitizer prepares every kept image of the outbound copy: it reads the image's real format and size from its bytes; an image within the limits is passed on byte for byte, labelled with its real type; an oversized image is replaced by a reduced copy made once per process in a worker thread and cached; an image that cannot be prepared is left out with today's "invalid" diagnostic. The Anthropic renderer labels a data-URI image with the data URI's type. Other providers' requests are unchanged; the stored history is never touched.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003, UC-004, UC-008, UC-012, UC-013, keeping UC-005..UC-007, UC-009..UC-011 unchanged. Areas: `autobyteus-ts/src/llm` (model field, Claude rows and their limits value, sanitizer, new `utils/image-fit/` folder holding the limits type, Anthropic renderer), `autobyteus-ts/src/agent` (the two sanitizer callers), `autobyteus-ts/package.json` dependencies, `autobyteus-ts` tests; docs that describe the sanitizer: `autobyteus-ts/docs/llm_module_design.md` § 4.1.1 (its sentence "bounded media diagnostics are returned with the request package" becomes wrong when `mediaDiagnostics` is removed; add the preparation of images within a model's send limits) and `autobyteus-ts/docs/llm_module_design_nodejs.md` § 6.1 (same addition); `autobyteus-ts/docs/provider_model_catalogs.md:13` (add `image-fit/` to the media row); `GLOSSARY.md` (AR-003): add **Send limits**, **Prepared image** and **Reduced copy** as defined under Terminology, in a short section for the native runtime's model requests. `docs/design-cases.md`: Case 60 (AR-002; written as Case 57 in SR-004 and renumbered at the base refresh, after autobyteus-314 merged its Cases 57–59), written by the Solution Designer.
- Derived consumers: the outbound copy is read by the provider stream and the token estimate (AF-007); the estimate counts images, so no decision is needed. No stored or shared structure changes.
- Deliberately left alone: stored history, pinned media and `working_context_media` (REQ-003); intake (`read_file`, attachments, 102's pinning); other renderers and providers (REQ-007); compaction's planning and its transcript path; 102's binding recovery and 90's size-refusal compaction (reused as they are); `autobyteus-server-ts` and the packaging scripts (no change needed, AF-013); the double read of images per request outside Claude (existing cost, not this ticket).
- Follow-ups: FU-001 (total request size), FU-002 (other providers' limits), FU-003 (automatic compaction on an image-size refusal, the founder's conditional next ticket).

## Terminology

- **Send limits** (`ImageSendLimits`): the largest image a model accepts in a request, as `maxLongEdgePx` and `maxBase64Bytes`. Declared per model; absent means "send images as today".
- **Prepared image**: an outbound image source for a model with send limits: a `data:<type>;base64,<payload>` URI whose type was read from the bytes.
- **Reduced copy**: a prepared image whose bytes were re-encoded to fit the send limits.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | Assembler → sanitizer (keeps source) → `AnthropicLLM` → renderer (reads, labels by name) → 400 (S1, cases A, E, G) | Assembler → sanitizer → `ImageFitter.prepare` (header; reduced copy from cache or worker) → data URI → renderer (type from the data URI) → accepted | DS-001, DS-003 |
| UC-003 | Changed | Restore → Continue → same 400 (S2) | Same as UC-001: nothing in the stored history changes; the first request after the upgrade is prepared | DS-001 |
| UC-004 | Changed | Summary port → sanitizer → same 400 | Summary port → sanitizer (with the model's limits) → prepared | DS-002, DS-003 |
| UC-005 | Passing through | Sent with the original bytes | Sent with the original bytes as a data URI with the same type; the rendered block is identical | DS-001 |
| UC-006 | Passing through | 102 REQ-003 | Unchanged; the first prepared request may trigger 102's one-time recovery | DS-001 |
| UC-007 | Passing through | No preparation | Models without `imageSendLimits` (every non-Claude row): the sanitizer keeps the source as today | DS-001 |
| UC-008 | Changed | Sent and refused | Prepare fails for an oversized image (header over 64 MP, undecodable) → omitted with "invalid" | DS-003 |
| UC-009..UC-011 | Passing through | 102, 90; 25 MB and capability checks | Unchanged; the 25 MB and capability checks run before preparation | DS-001 |
| UC-012 | Changed | Labelled by name or JPEG → 400 (AF-004) | Labelled from the bytes | DS-001, DS-003 |
| UC-013 | Changed | Sent as `image/jpeg` → 400 "Could not process image" (AF-018) | Header not JPEG/PNG/GIF/WebP → omitted with "invalid" | DS-003 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/stuck-run-probe.ts` | Reproduction through the product path (S1, S2) | AC-001, AC-004 | The fix must turn it green | Evidence |
| `probes/provider-rule-probe.ts` | The provider's limits | AC-002 | Basis of the limits | Evidence |
| `probes/mislabel-probe.ts` | Type mismatch refusal | AC-012 | Basis of REQ-010 | Evidence |
| `probes/library/*`, `evidence/reducer-probe.json` | Library measurements | AC-003, AC-010, QR-001 | Library, quality, ladder | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (with a missing model fact).
- Current design issue found: `Yes` — a missing invariant, not a structural problem.
- Structural triggers: *a rule decided in two places* (would fire if the Anthropic renderer also decided sizes or types): avoided, preparation is in the sanitizer only and the renderer reads the decided type. *A new process-wide state* (the cache and worker): fires; Principle 13 conditions are answered under Dependency Rules. *A second instance of a service told apart by what it was not given*: avoided, the sanitizer's callers pass the model's facts as one required input, and "no limits" is the model's own declared value, not a missing collaborator. *Dead code in touched files*: fires (AF-002), removed.
- Deliberate deviations: none.
- Root cause classification: `Missing Invariant` (images are never brought within the provider's checks).
- Refactor needed now: `No` beyond removing the dead code; the existing owner fits.
- Evidence: AF-001..AF-007.
- Design response: extend the existing owner with a model-declared input and one new off-spine capability (image fitting).
- Intentional deferrals: FU-001..FU-003.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected` as a stored or cross-version contract. The request to Anthropic keeps its shape (`image` blocks with `source.type: "base64"`, `media_type`, `data`); only `media_type` (now from the bytes) and, for oversized images, `data` change. In-process shapes:

| Record | Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | `LLMModel.imageSendLimits` (in memory) | `maxLongEdgePx` | Largest allowed longer side, px | Claude rows | sanitizer → fitter |
| | | `maxBase64Bytes` | Largest allowed base64 length, bytes | Claude rows | sanitizer → fitter |
| Fit job (worker message) | main thread → worker | `bytes`, `maxLongEdgePx`, `maxBase64Bytes` | One image to reduce | `ImageFitter` | worker |
| Fit result | worker → main thread | `ok: true, mimeType, base64` / `ok: false` | The reduced copy, or a refusal (no reason text: no production reader; IR-002) | worker | `ImageFitter` |

### Data Contract Validation

Validated by the prototypes: AF-009/AF-010 (reduce, deterministic, byte cap) and case D (2576 px accepted in a > 20-image request). No contract change from the validation beyond JPEG quality 85.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Decision: `Not Affected`. Stored histories, pinned media and workspace files are only read. No reduced copy is written to disk (REQ-003, privacy note).

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001..003, 005..007, 009, 012, 013 | - | `LlmPhase` request boundary | Anthropic API accepts the request | `LLMRequestAssembler` | The agent's requests |
| DS-002 | Primary End-to-End | UC-004 | - | Compaction's cached summary attempt | Anthropic API accepts the summary request | `LlmPhaseSummaryPort` | Compaction must not fail on the same images |
| DS-003 | Bounded Local | UC-001, 002, 004, 008, 012, 013 | DS-001 and DS-002 at "outbound copy built" (`sanitizeMediaInputMessages`) | One kept image | Prepared data URI, or omission | `ImageFitter` | Preparation, cache and worker |

**Area:** `llm/models.ts`, `llm/anthropic-supported-model-definitions.ts`, `llm/utils/image-fit/image-send-limits.ts` (new), `llm/utils/media-input-sanitizer.ts`, `llm/utils/image-fit/*` (new), `llm/utils/media-payload-formatter.ts`, `llm/prompt-renderers/anthropic-prompt-renderer.ts`, `llm/api/anthropic-llm.ts`, `agent/llm-request-assembler.ts`, `agent/loop/llm-phase.ts`, `agent/loop/llm-phase-summary-port.ts`, `memory/compaction/compaction-summarizer.ts` (read only).

## Primary Execution Spine(s)

- DS-001: `LlmPhase` → `LLMRequestAssembler.assembleRequest` → `buildRequestPackage` → `sanitizeMediaInputMessages(messages, llm.model)` → [DS-003 per kept image] → `RequestPackage.outboundMessages` → `AnthropicLLM.streamMessages` → `AnthropicPromptRenderer.render` (data URI → `media_type` from its header, `data` its payload) → Anthropic SDK → API.
- DS-002: `CompactionSummarizer.attempt('cached')` → `LlmPhaseSummaryPort.requestCachedSummary` → `sanitizeMediaInputMessages(messages, llm.model)` → [DS-003] → `send` → `AnthropicLLM` → renderer → API.

## Return Or Event Spine(s) (If Applicable)

N/A: no new event. Diagnostics stay as today (`console.warn('[media-input] …')` in the assembler).

## Bounded Local / Internal Spines (If Applicable)

- DS-003, attached at DS-001/DS-002 "outbound copy built" (`sanitizeMediaInputMessages`):
  `kept image source` → `stat` (local file: `fileIdentity`) → base64 (existing `mediaSourceToBase64`) → `ImageFitter.prepare({ base64, fileIdentity, limits })` → header read (`image-size` on a decoded prefix, then on the whole bytes if needed) → [type unknown or not JPEG/PNG/GIF/WebP → `invalid` (UC-013)] → [within limits → `data:<type>;base64,<same payload>`] → [over limits: pixels over 64 MP → `invalid`; else cache lookup (a cached refusal is returned as `invalid` without a new job) → hit: cached reduced copy; miss: in-flight lookup → worker job (queue of one at a time) → decode (EXIF orientation applied) → resize to fit `maxLongEdgePx` → encode (PNG stays PNG; otherwise, or PNG over the byte cap, JPEG q85, alpha flattened on white) → while over `maxBase64Bytes`: scale by `√(cap/size) × 0.95` from the decoded original and encode again → result] → cache store (LRU by bytes; a decode refusal is stored too, a worker crash is not) → data URI.
- Why it matters: it is the whole fix; determinism (REQ-004) and the once-per-process bound (QR-001) live here.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Each request copies the working context; for a Claude model each kept image is prepared, so the request carries only images Claude accepts, labelled by their bytes; the stored history is not touched | assembler, sanitizer, renderer | `LLMRequestAssembler` | image fitting, model limits |
| DS-002 | The cached summary request copies the same history the same way, so compaction runs on a history that holds oversized images | summary port, sanitizer | `LlmPhaseSummaryPort` | image fitting |
| DS-003 | One image becomes a data URI: as is when it fits, reduced once per process when it does not, left out when it cannot be read | fitter, worker, cache | `ImageFitter` | worker lifecycle |

## Spine Actors / Main-Line Nodes

`LlmPhase`, `LLMRequestAssembler`, `LlmPhaseSummaryPort`, `sanitizeMediaInputMessages`, `ImageFitter`, `AnthropicLLM`, `AnthropicPromptRenderer`.

## Ownership Map

```text
llm/utils/image-fit/image-send-limits.ts (planned; AR-002: with the fitter that applies it)
- Decides: nothing; the type ImageSendLimits { maxLongEdgePx, maxBase64Bytes }
- Holds or writes: none
- Used by: models.ts (field type), Claude rows (declare), sanitizer and fitter (read)
- Does not own: applying the limits (ImageFitter); the Claude value (Claude rows)

llm/models.ts LLMModel (existing, modified)
- Now:   holds multimodalCapabilities and other model facts (models.ts:120-160)
- After: also holds readonly imageSendLimits: ImageSendLimits | null (from LLMModelOptions.imageSendLimits, default null)

llm/anthropic-supported-model-definitions.ts (existing, modified)
- After: holds CLAUDE_IMAGE_SEND_LIMITS = { maxLongEdgePx: 2576, maxBase64Bytes: 5 * 1024 * 1024 } with its sources
  (vision docs 2026-12-16, probes A-H; 2576 = native resolution; 5 MB = valid on every Claude platform), and every
  Claude row declares it (one place: the exported array maps its rows through one helper, so a new row cannot forget it)

llm/utils/media-input-sanitizer.ts (existing, modified)
- Now:   Decides: which media of a request copy are kept (capability, 25 MB, non-empty image) (l.85-110)
- After: Decides also: for a model with send limits, each kept image's outbound source (ImageFitter.prepare);
         an image prepare refuses is omitted with "invalid"
- Input: messages and the model's media facts { multimodalCapabilities, imageSendLimits } (required)
- Removes: MediaInputSanitizer class, removedImageCount (AF-002)
- Does not own: how an image is read, sized or re-encoded (ImageFitter); rendering (renderers)

llm/utils/image-fit/image-fitter.ts (planned)
- Decides: within limits or not (header), the cache key, whether to reduce, whether to refuse
- Holds: LRU cache of reduced copies and of decode refusals (≤ 128 MB of base64), in-flight jobs by key
- Creates/Starts: one worker thread, lazily; ref'd while a job is in flight, unref'd when idle; stopped after 60 s idle
- Used by: DS-003
- Does not own: decode/resize/encode (worker); which images are kept (sanitizer); the limits' values (model)

llm/utils/image-fit/image-fit-worker.ts (planned)
- Decides: the pixel work: decode (four formats, EXIF orientation), target size, encoder and quality ladder
- Holds: nothing across jobs
- Used by: ImageFitter only (worker messages)

llm/prompt-renderers/anthropic-prompt-renderer.ts (existing, modified)
- Now:   labels a path by extension, anything else image/jpeg (l.146-156)
- After: a data URI is labelled by its header type (getMimeType); a path as today; other sources image/jpeg as today
- Does not own: choosing or checking the image (sanitizer)

agent/llm-request-assembler.ts, agent/loop/llm-phase.ts, agent/loop/llm-phase-summary-port.ts (existing, modified)
- After: pass the model's media facts (llm.model) instead of multimodalCapabilities; RequestPackage.mediaDiagnostics removed
```

## Thin Entry Facades / Public Wrappers (If Applicable)

None added. `sanitizeMediaInputMessages` stays the one entry for outbound media.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Image fitting (header, cache, worker) | DS-003 | sanitizer | Prepared data URIs | REQ-001, 004, 006, 010 | Decoding in the sanitizer would block the event loop (AF-011) and mix pixel code with copy-building |
| Model send limits | DS-001, DS-002 | sanitizer, fitter | Declared facts | REQ-001, REQ-007 | A provider check in the sanitizer (`provider === ANTHROPIC`) would be a hidden rule; a model fact is explicit |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Outbound media copy | `sanitize`, `outbound`, `image_urls` | autobyteus-ts, server | `media-input-sanitizer.ts:113` | Extend | — |
| Per-model media facts | `multimodalCapabilities`, `image_limits`, `maxImage` | autobyteus-ts, server | `llm/models.ts:134`, `multimodal-capabilities.ts` | Extend (`LLMModel`) | A separate field: capabilities is a tri-state per media kind cloned and compared in several places; limits are numbers for images only |
| Media type from a source | `getMimeType`, `mime` | `media-payload-formatter.ts:23` | Reuse for data URIs | Reuse | — |
| Image decode/resize | `sharp`, `jimp`, `resize`, `image-size` | all `package.json` | `sharp` (web devDependency, icons only), old `jimp@0.2` transitive in web tooling | Create New (dependency) | Not runtime deps of the server; sharp is native (Termux, signing: DEC-008) |
| Worker thread pattern | `worker_threads` | src of all packages | `embedding-model-runner.ts` | Reuse the pattern | Not reused as code: it is the server's embedding runner |
| Cache of derived bytes | `LRU`, `cache` | autobyteus-ts | none for media | Create New | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Model limit | `imageSendLimits` / `ImageSendLimits` | Yes | Yes (requirements say "send limits"; added to `GLOSSARY.md`, AR-003) | Low | — |
| Fitting owner | `ImageFitter`, `prepare()` | Yes | Yes | Low | — |
| Claude value | `CLAUDE_IMAGE_SEND_LIMITS` | Yes | Yes | Low | — |

## Ownership Overlap Check (Mandatory)

Pass 1:

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | An image's media type | renderer (`anthropic-prompt-renderer.ts:146`), planned fitter | One owner | The fitter reads it from the bytes; the renderer keeps only "read the type a data URI states", which is not a decision | Renderer uses `getMimeType` for data URIs |
| 1 | "Image is non-empty / readable" | sanitizer (`media-input-sanitizer.ts:101-109`), planned fitter | One owner | The sanitizer keeps the check for models without limits; for models with limits the fitter's header read is the same check, done once on the same base64 | Sanitizer calls the fitter instead of re-checking |
| 1 | Reading image bytes per request | sanitizer, renderer | Separate owners | For models without limits both still read (unchanged, out of scope); for Claude the renderer reads the data URI's payload, so the file is read once | — |
| 1 | Inline size cap (25 MB) vs send byte limit (5 MB) | sanitizer constant, model limits | Separate owners | Different facts: 25 MB is what the runtime reads at all (any provider); 5 MB is what Claude accepts. A change to Claude's limit would not change the runtime's read cap | — |

Pass 2: nothing new.

## Ownership Boundaries

`sanitizeMediaInputMessages` is the authoritative boundary for "what media a request carries". `ImageFitter` is internal to it: callers (assembler, summary port) never call the fitter. The worker is internal to `ImageFitter`. The model owns the limit values.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanisms | Callers That Must Use It | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages` | `ImageFitter`, cache, worker | assembler, summary port | A renderer or LLM class calling the fitter itself | Extend its input (the model's media facts) |
| `ImageFitter.prepare` | worker, cache, header read | sanitizer | Sanitizer posting worker messages | — |

## Dependency Rules

Every planned import of the area (AR-002), existing ones marked "kept". Type-only imports are listed, because the module-cycles checker counts them.

| From | To | Kind | Used By | Rule |
| --- | --- | --- | --- | --- |
| `agent/llm-request-assembler.ts` | `llm/utils/media-input-sanitizer.ts` (`sanitizeMediaInputMessages`, type `ModelMediaFacts`) | runtime + type | DS-001 | Allowed (kept edge; new type) |
| `agent/loop/llm-phase-summary-port.ts` | `llm/utils/media-input-sanitizer.ts` | runtime | DS-002 | Allowed (kept) |
| `agent/loop/llm-phase.ts` | — (passes `llm.model`, no new import) | — | DS-001 | — |
| `llm/utils/media-input-sanitizer.ts` | `./messages.js`, `../multimodal-capabilities.js`, `./media-payload-formatter.js`, `node:fs` | runtime/type | DS-001, DS-002 | Allowed (kept) |
| `llm/utils/media-input-sanitizer.ts` | `./image-fit/image-fitter.js` | runtime | DS-003 | Allowed (new) |
| `llm/utils/media-input-sanitizer.ts` | `./image-fit/image-send-limits.js` | type | DS-001 input | Allowed (new) |
| `llm/utils/image-fit/image-fitter.ts` | `./image-send-limits.js` (type), `./image-fit-worker.js` (type-only: job/result messages), `image-size`, `node:worker_threads`, `node:crypto`, `node:path`, `node:url` | runtime/type | DS-003 | Allowed (new) |
| `llm/utils/image-fit/image-fit-worker.ts` | `./image-send-limits.js` (type-only), `@jimp/core`, `@jimp/js-jpeg`, `@jimp/js-png`, `@jimp/js-gif`, `@jimp/plugin-resize`, `@jimp/wasm-webp`, `node:worker_threads` | runtime/type | DS-003 worker | Allowed (new); no runtime sibling import (Node type stripping, AF-012/AF-017) |
| `llm/models.ts` | `./utils/image-fit/image-send-limits.js` | type | declare | Allowed (new) |
| `llm/anthropic-supported-model-definitions.ts` | `./utils/image-fit/image-send-limits.js` | type | declare | Allowed (new) |
| `llm/prompt-renderers/anthropic-prompt-renderer.ts` | `../utils/media-payload-formatter.js` (`getMimeType`) | runtime | DS-001 render | Allowed (kept) |
| `llm/utils/media-input-sanitizer.ts` | `llm/models.ts` | — | — | Forbidden: `ModelMediaFacts` is declared structurally in the sanitizer (`{ multimodalCapabilities, imageSendLimits }`), which `LLMModel` satisfies, so no edge to `models.ts` (AR-002) |
| `llm/utils/image-fit/*` | any `llm/` or `agent/` module outside `image-fit/` | — | — | Forbidden (keeps the folder out of the depth-3 cyclic group, AF-019) |
| any file other than `image-fitter.ts` | `image-fit-worker.ts` | — | — | Forbidden |
| any file outside `llm/utils/image-fit/` | `@jimp/*`, `image-size` | — | — | Forbidden |
| renderers, `AnthropicLLM` | `image-fit/*` | — | — | Forbidden |

Verification: `pnpm check:module-cycles` (root script, `scripts/module-cycles/check.mjs`) on the implementation; `image-fit` must not join a cyclic group.

| Contract | Owner: Path | Files That Import It | Spine And Step |
| --- | --- | --- | --- |
| Fit job / fit result messages | `image-fit/image-fit-worker.ts` (exported types) | `image-fitter.ts` (type-only) | DS-003 worker step |

Collaborators: the sanitizer receives the model's media facts as a required argument. Process-wide binding: one module-level `ImageFitter` instance (`image-fitter.ts`), used by the sanitizer. Principle 13 conditions: it exists for QR-001 (one reduction per image per process, shared by every run and by compaction); it is created at module load, so nothing uses it before it is set; it holds no reference to callers, so it hides no loop; a failing worker fails each job loudly (`invalid` diagnostic plus a `console.warn` with the reason) and the next job starts a new worker. Tests reach its behavior through `sanitizeMediaInputMessages`; the class is exported for unit tests of its own rules (a fresh instance, the same class).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages(messages, model: ModelMediaFacts)` where `ModelMediaFacts = { multimodalCapabilities: MultimodalCapabilities; imageSendLimits: ImageSendLimits \| null }` (structural; `LLMModel` satisfies it) | outbound copy | as today, plus preparation | the model's facts | Callers pass `llm.model` |
| `ImageFitter.prepare({ base64, fileIdentity, limits })` → `{ ok: true, dataUri } \| { ok: false }` | one image | prepared data URI or refusal | `fileIdentity` = `{ absolutePath, size, mtimeMs }` from the sanitizer's own `stat` made before the read, or `null` for non-file sources; `base64` | Adds the cache, the worker and the header rule; not a forwarder |
| worker `postMessage(job)` / `message(result)` | one image's pixels | reduce | job id | Internal |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Action |
| --- | --- | --- | --- | --- |
| `sanitizeMediaInputMessages` | Yes | Yes | Low | — |
| `ImageFitter.prepare` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Owners Served | Decision |
| --- | --- | --- | --- | --- |
| `llm` model facts | `imageSendLimits` | DS-001, DS-002 | sanitizer | Extend |
| `llm/utils` outbound media | sanitizer | DS-001, DS-002 | assembler, summary port | Extend |
| `llm/utils/image-fit` (new) | header, cache, worker, pixel work | DS-003 | sanitizer | Create New |
| `llm/prompt-renderers` | data-URI type | DS-001 | `AnthropicLLM` | Extend |

## Draft File Responsibility Mapping

See Final File Responsibility Mapping; the draft did not change after the overlap check.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Owner | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| `ImageSendLimits` | `llm/utils/image-fit/image-send-limits.ts` | `llm/utils/image-fit` | Declared by rows, read by sanitizer and fitter | Yes | Yes | A place for other providers' rules without a measured need |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `ImageSendLimits` | Yes | Yes | Low (separate from `MultimodalCapabilities`) | — |

## Final File Responsibility Mapping

| File | Area | Owner / Boundary | Concern | Why One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `llm/utils/image-fit/image-send-limits.ts` | image-fit | type | limits | One small type | — |
| `llm/utils/image-fit/image-fitter.ts` | image-fit | `ImageFitter` + module instance | header rule, cache, in-flight, worker lifecycle | One owner of one image's preparation | `ImageSendLimits` |
| `llm/utils/image-fit/image-fit-worker.ts` | image-fit | worker entry | decode/resize/encode, ladder | Must be its own file (worker entry, self-contained) | message types |

## Applied Patterns (If Any)

- Worker thread with a lazily started, `unref`'d worker and idle stop (the embedding runner's pattern).
- LRU cache bounded by bytes, with in-flight de-duplication.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner / Boundary | Responsibility | Why Here | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/src/llm/utils/image-fit/image-send-limits.ts` | File | Add | image-fit | `ImageSendLimits` type | With its applier (AR-002) | Values, logic | — |
| `autobyteus-ts/src/llm/models.ts` | File | Modify | `LLMModel` | `imageSendLimits` option and readonly field (default `null`) | Model facts live here | — | — |
| `autobyteus-ts/src/llm/anthropic-supported-model-definitions.ts` | File | Modify | Claude rows | `CLAUDE_IMAGE_SEND_LIMITS` with its sources; every row declares it, in one place | Claude facts | — | — |
| `autobyteus-ts/src/llm/utils/media-input-sanitizer.ts` | File | Modify | outbound copy | takes `ModelMediaFacts`; prepares images when the model has limits | Existing owner | Pixel code | `MediaInputSanitizer` class and `removedImageCount` removed |
| `autobyteus-ts/src/llm/utils/image-fit/image-fitter.ts` | File | Add | `ImageFitter` | see Ownership Map | Off-spine capability folder | Decoding on the main thread | — |
| `autobyteus-ts/src/llm/utils/image-fit/image-fit-worker.ts` | File | Add | worker | see Ownership Map | Same folder | Sibling runtime imports | — |
| `autobyteus-ts/src/llm/prompt-renderers/anthropic-prompt-renderer.ts` | File | Modify | renderer | data URI → its type | Existing owner | Size or type decisions | — |
| `autobyteus-ts/src/agent/llm-request-assembler.ts` | File | Modify | assembler | constructor takes the model's media facts (required); `mediaDiagnostics` removed | Existing | — | — |
| `autobyteus-ts/src/agent/loop/llm-phase.ts` | File | Modify | phase | passes `llm.model` | Existing | — | — |
| `autobyteus-ts/src/agent/loop/llm-phase-summary-port.ts` | File | Modify | summary port | passes `this.input.llm.model` | Existing | — | — |
| `autobyteus-ts/src/llm/utils/media-payload-formatter.ts` | File | Keep | formatter | `getMimeType`, `mediaSourceToBase64` reused | — | — | — |
| `autobyteus-ts/src/llm/api/anthropic-llm.ts` | File | Keep | Anthropic client | unchanged | — | — | — |
| `autobyteus-ts/src/memory/**` | Folder | Keep | memory, compaction, 102 | unchanged (REQ-003, REQ-008) | — | — | — |
| `autobyteus-ts/package.json` (+ `pnpm-lock.yaml`) | File | Modify | deps | add exact versions: `@jimp/core`, `@jimp/js-jpeg`, `@jimp/js-png`, `@jimp/js-gif`, `@jimp/plugin-resize`, `@jimp/wasm-webp` (2.3.1), `image-size` (2.4.0) as `dependencies` | AF-014 | Optional deps (Termux installs `--no-optional`) | — |
| `autobyteus-ts/tests/unit/llm/utils/media-input-sanitizer.test.ts` | File | Modify | tests | new cases; drop the `removedImageCount` assertion | — | — | — |
| `autobyteus-ts/tests/unit/llm/utils/image-fit/image-fitter.test.ts` | File | Add | tests | fitter rules, determinism, cache bound, worker failure | — | — | — |
| `autobyteus-ts/tests/unit/llm/prompt-renderers/anthropic-prompt-renderer*.test.ts` | File | Modify | tests | data-URI type | — | — | — |
| assembler / summary-port / phase tests | Files | Modify | tests | constructor argument; summary port with a Claude model and oversized images (AC-006) | — | — | — |

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `llm/utils/image-fit/` | Off-Spine Concern | Yes | Low | Two files that only the sanitizer reaches; the worker must be its own file |

## Derived Layering (If Useful)

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: the dead class and fields of AF-002.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `MediaInputSanitizer` class (`media-input-sanitizer.ts:162-166`) | Dead: no import anywhere (AF-002) | `sanitizeMediaInputMessages` | — |
| `SanitizedMediaInput.removedImageCount` | Dead: read only by one test (DESIGN.md rule 11) | — | Test assertion removed |
| `RequestPackage.mediaDiagnostics` | Dead: written, never read (AF-002) | The assembler's `console.warn` stays | — |
| `LLMRequestAssembler` constructor default `UNKNOWN_MULTIMODAL_CAPABILITIES` | Replaced: the model's media facts are a required input | `llm.model` | Tests pass a model fact object |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Keep the `capabilities` parameter beside a new optional `limits` parameter | Fewer test edits | Rejected | One required `ModelMediaFacts` argument |
| Rewrite stored histories to reduced images | Would make old runs small | Rejected (REQ-003, DEC-004) | Request-copy preparation |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Where Claude's rule lives | `model.imageSendLimits` read by the sanitizer | `if (model.provider === LLMProvider.ANTHROPIC)` in the sanitizer, or resizing inside `AnthropicPromptRenderer` | A declared fact is visible per model and keeps one owner of outbound media; the renderer path has no diagnostics and would hide the rule |
| Outbound image | `data:image/png;base64,<payload>` for a PNG named `x.jpg` | the path `x.jpg` (labelled JPEG by the renderer) | REQ-010 |
| Cache key | local file: `file` + absolute path + size + mtimeMs + limits; otherwise `sha256(base64)` + limits | `sha256` of every image on every request | QR-001 (AF-015: 12 ms per 14 MB, multiplied by every oversized image on every request) |

## Change / Refactor Sequence

1. Add `image-fit/image-send-limits.ts`, the `LLMModel` field, the Claude value and rows.
2. Add the dependencies (exact versions) and `image-fit/` (worker first, then the fitter); unit tests for the fitter.
3. Change the sanitizer's input and add preparation; update the two callers and `llm-phase.ts`; remove the dead code; update tests.
4. Renderer: data-URI type; test.
5. Run the reproduction (`stuck-run-probe.ts` S1, and S2 on a copy) and the mislabel and rule probes through the product path; then the suites TESTING.md names.

## Key Tradeoffs

- **Request copy vs intake (the Agent SDK's choice):** intake reduction would not rescue histories already stored (UC-003) and would lose detail for other providers; the request copy costs a per-process cache.
- **2576 px vs 2000 px (the Agent SDK's default):** 2576 is what current Claude models see; 2000 would throw away detail for nothing while the measured line is 3000.
- **Worker thread vs main thread:** the worker adds a file and a lifecycle; the main thread would stop every run's streaming for ≈ 1.4 s per oversized photo after each restart (AF-011). Measured need, existing pattern.
- **Data URI for every Claude image vs only for reduced or mislabelled ones:** one rule ("a Claude image is a prepared data URI") instead of two; the rendered block of a correct within-limit image is identical either way, and the file is read once instead of twice.
- **In-memory cache vs disk cache:** memory keeps reduced copies out of the data folder (privacy note) and needs no eviction on disk; the cost is one reduction per oversized image after each restart.
- **Cache bound 128 MB:** one request can carry at most 128 MB (Anthropic), so one maximal run's working set fits; several heavy runs at once may reduce again (worker time, not a stall).

## Risks

- R-001 (requirements): the first request after the upgrade on a run whose oversized image was sent full size before changes an earlier message once: one prompt-cache restart, and kept thinking after it may be refused once; 102's recovery strips and resends (AC-005).
- R-002: platforms. Pure JS + WebAssembly; no native binary; proven on the built server (AC-010); Termux is the same Node code but slower (seconds per photo, once).
- R-003: a jimp upgrade, or a different Node zlib (PNG output: a Node upgrade, or a run moved to another node or CPU), can change reduced bytes: one prompt-cache restart and at most one 102 recovery per affected run. Pin exact library versions.
- R-006: latency. One worker serves the process: after a restart, a run with N oversized images waits about N × 0.2–1.4 s on this host (longer on Termux) before its first request, and other runs' first reductions queue behind it. Stop takes effect after preparation finishes (the sanitizer does not observe the turn's abort signal today); accepted for this ticket, because it happens once per image per process and the provider request itself does observe Stop.
- R-004: EXIF orientation is applied when reducing, so a reduced photo is upright with no EXIF; the original keeps its EXIF. The model sees the photo as the user does.
- R-005: an animated GIF over the limits is reduced to a still image of its first frame (the decoder reads one frame). How Claude treats GIF animation was not checked; a GIF within the limits is sent as today.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 (S1 shape: 31 images, 5 oversized) | Pass | Each oversized image → worker → reduced ≤ 2576 / ≤ 5 MB; others as data URIs of the same bytes → accepted |
| UC-002 (8001 px; 11.6 MB noise) | Pass | 8001 px → reduced; noise 1700² within px but 11.6 MB b64 → ladder → JPEG ≤ 5 MB |
| UC-003 (restore + Continue on a copy) | Pass | Restore reads the same snapshot; the first request is prepared; no stored change |
| UC-004 (cached summary) | Fixed | First draft prepared only in the assembler; the walk found `llm-phase-summary-port.ts:104` passes capabilities only → it now passes the model; transcript fallback is text-only |
| UC-005 (within limits) | Pass | Same payload, same type (extension and bytes agree) → identical block; prompt cache unchanged |
| UC-006 (kept thinking after an old oversized image) | Pass | Changed bytes → possible binding refusal → 102 strips once, resends; next requests stable (deterministic, cached) |
| UC-007 (other providers) | Pass | `imageSendLimits` null → sources kept as today |
| UC-008 (undecodable / > 64 MP / unknown type) | Pass | `invalid` diagnostic, omitted, rest sent; not cached, so a transient worker failure is retried next request |
| UC-009 (rollback, restore strip, DS-005, runtime switch) | Pass | They act on the stored history; preparation is per request copy |
| UC-010 (UI and files) | Pass | Nothing written; snapshot untouched |
| UC-011 (25 MB, unsupported kind) | Pass | Those checks run before preparation |
| UC-012 (mislabelled) | Pass | Header type → data URI type; renderer reads it |
| Overlap check settled | Pass | Pass 2 found nothing |
| Every dependency used by a spine step | Fixed (AR-002) | The first list left out `image-fitter → limits type` and `sanitizer → models.ts`; the type now lives in `image-fit/`, `ModelMediaFacts` is structural, and every planned import is listed |
| UC-013 (HTML page under `.jpg`) | Fixed (AR-001) | Requirements said both "sent as today" and "left out"; settled by a probe (AF-018): left out with "invalid"; a readable within-limit header with damaged data is sent unchanged |
| Change inventory covers the area | Pass | Removals have replacements |

## Guidance For Implementation

- Reproduction to start from: `probes/stuck-run-probe.ts` (S1; then `AB_ONLY_CONTINUE=1` on a copy of S1's memory folder) — red evidence `evidence/stuck-run-probe-base-red.json`, `evidence/stuck-run-restore-continue-base-red.json`; command in each probe's header (run from `autobyteus-ts`, `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`). Also `probes/mislabel-probe.ts` and `probes/provider-rule-probe.ts` cases E, G through the product path.
- A failing unit test first: the sanitizer with a Claude model and > 20 images, some 3001 px (red on the base: the outbound source is the original path).
- Header read: decode a base64 prefix (256 KB) and call `image-size`; when it cannot tell, decode the whole payload once. Types accepted: `jpg`, `png`, `gif`, `webp`; anything else, or no readable header → `invalid` (UC-013). A within-limit image is never decoded beyond its header (damaged data is sent unchanged, AF-018).
- Within limits: `max(w, h) ≤ maxLongEdgePx` and `base64.length ≤ maxBase64Bytes`.
- Reduction target: `f = maxLongEdgePx / max(w, h)` (only if < 1); `w' = max(1, round(w·f))`, `h' = max(1, round(h·f))`; resize with the default `resize` (fixed mode, never chosen at run time). Encoding: PNG source → PNG; else JPEG quality 85, alpha flattened on white; PNG result over the byte limit → JPEG; while over: `f ← f·√(cap/size)·0.95` from the decoded original, at most 6 steps, then `invalid`. No timestamps, no random input, EXIF not written.
- Decode bound: header pixels > 64,000,000 → `invalid` without decoding.
- Worker: sibling file with the module's own extension (`.ts` in tests, `.js` in `dist`), as `embedding-model-runner.ts:26`; it imports only packages and type-only siblings. One job at a time; `ref` while a job is in flight and `unref` when idle (so a plain Node process such as `stuck-run-probe.ts` does not exit mid-reduction); stop after 60 s idle; on `error`/`exit` reject the current and queued jobs and clear the worker so the next job starts a new one.
- Cache: LRU by base64 length, cap 128 MB; in-flight map so two requests for the same image share one job. Key: local file → `fileIdentity` from the sanitizer's `stat` made before it reads the bytes (`media-input-sanitizer.ts:70-77`; never a later `stat`) plus the limits; other sources → `sha256(base64)` plus the limits. Deterministic refusals (decode failure, over 64 MP, ladder exhausted) are cached as refusals; a worker crash or exit is not cached.
- QR-001 evidence: the first reduction time of a 12 MP photo, the added time of a request whose oversized images are cached, and the S1 first request after a restart (R-006), in the implementation handoff.
- AC-010: show the built server (`pnpm --filter autobyteus-server-ts build` output and the desktop/Docker package contents, or the Docker image) loads the worker and reduces one image; list the new packages and confirm no `.node` file.
- Docs: update the three paragraphs named in Change Scope; search the rest of `autobyteus-ts/docs` and the server docs for statements about images being sent as stored or labelled by extension, and correct any this change makes wrong (founder, 2026-12-07).
