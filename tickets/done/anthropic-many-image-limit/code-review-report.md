# Code Review Report — autobyteus-127 `anthropic-many-image-limit`

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 4, after the round-3 failure-origin review)
- Requirements Doc Reviewed As Context: `tickets/in-progress/anthropic-many-image-limit/requirements-doc.md` (Approved, SR-004)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (AF-001..AF-019, via the design spec's evidence table)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-004)
- Design Spec Reviewed As Context: `design-spec.md` (SR-004, status Ready)
- Supplemental Task Artifacts Reviewed As Context: `probes/stuck-run-probe.ts` and the S1/S2 red evidence (by reference), `evidence/IMP-09-packaged.log`, `evidence/IMP-16-scoped-types.log`, `evidence/IMP-19-cycles.log`
- Relevant Solution Revision IDs: SR-004
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass; AR-004 Low, wording corrected in 2b08eca3a0)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `Targeted Delta Review` (round 4). Evidence: `git diff e5cc76c864..096a265a9f` outside `tickets/` changes only `autobyteus-ts/src/llm/utils/image-fit/image-fitter.ts` (+3/−1, `startWorker` builds `workerUrl` before `new Worker(workerUrl)`); 096a265a9f is evidence/handoff only. Round 3 was failure-origin (`N/A`); round 2 was `Targeted Delta Review`
- Review Scope Evidence (round 2): `git diff c1f45ab961..0e43ee51ba -- autobyteus-ts` touches only CR-001's files: `image-fit-worker.ts`, `image-fitter.ts` (refusal becomes `{ ok: false }`), `media-input-sanitizer.ts` (diagnostics become the logged strings), `llm-request-assembler.ts` (logs the string), and their three tests. No spine, ownership, dependency or behavior change; 7abdd4e1ff is docs only.
- Trigger: implementation engineer, IR-003 Local Fix of CR-002 (round 4); API/E2E engineer, API-REV-001 Fail, API-F01 (round 3); round 2 trigger was IR-002 Local Fix of CR-001
- Prior Review Round Reviewed: round 3 (CRR-003, Fail, CR-002)
- Latest Authoritative Round: 4
- Coverage Investigation Reviewed (failure-origin entry point): `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md` (API-F01)
- API/E2E Revision Record Reviewed (failure-origin entry point): `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery Revision Record: N/A
- Failing Case IDs (with their acceptance-criteria IDs): API-03 / API-F01 (AC-009, AC-010)
- Exact Failing Commands / Execution Mode: from the worktree root after `pnpm -C autobyteus-server-ts build`: `env -i PATH="$PATH" HOME=<temp> TMPDIR=/tmp COREPACK_HOME=/root/.cache/node/corepack pnpm test:conversation-order`
- Failure Evidence Paths: `evidence/API-03.log` (lines 39–60), `evidence/API-03V.log`; reviewer reproduction below

Code reviewed: worktree `/home/autobyteus/workspace/autobyteus-127`, branch `autobyteus-127-anthropic-many-image-limit`, round 1 at HEAD `6bec9a1ae7`, round 2 at HEAD `7abdd4e1ff` (source `0e43ee51ba`), base `origin/personal` `5063272bc2`. `git status` lists `autobyteus-web/docker-compose.yml` and one `tickets/done/...` log as modified, but `git diff` shows no content change (stat only; files touched 17:05, not by this ticket).

## Failure-Origin Review (round 3, CRR-003)

- Failure: `pnpm test:conversation-order` (TESTING.md's "Conversation order invariant" suite, run under Vite through `autobyteus-web` `test:nuxt`, which imports server code and through it `autobyteus-ts`) collects none of its 3 files. Vite 7.3.7's `vite:worker-import-meta-url` transform rejects `new Worker(new URL(`./image-fit-worker${ext}`, import.meta.url))` at `autobyteus-ts/dist/llm/utils/image-fit/image-fitter.js:132` (source `image-fitter.ts:132`): "`new URL(url, import.meta.url)` is not supported in dynamic template string". The transform runs when the module is loaded, so no worker has to start.
- Approved behavior still valid: yes. AC-009 requires the existing suites TESTING.md names to pass unchanged; this suite is one of them (TESTING.md line 39). AC-010 requires the reduction to load in the built server; the built Node server still loads it (IMP-09, API-02/04), so the defect is in how the module is written, not in the runtime path.
- Supported basis: governing contract (TESTING.md's required suite plus AC-009), exercised by the project's own command on a normal build; no synthetic setup.
- Reviewer reproduction (2026-12-16, HEAD 1dcff75e91, Vite plugin of `autobyteus-web` called directly, script `/tmp/cr127/ab.mjs`, under `env -i`):
  - `autobyteus-ts/src/llm/utils/image-fit/image-fitter.ts` → FAIL, same message
  - `autobyteus-ts/dist/llm/utils/image-fit/image-fitter.js` → FAIL, same message
  - `autobyteus-server-ts/src/embeddings/runtime/embedding-model-runner.ts` → OK. The precedent builds the URL in a separate `workerUrl()` helper (`:26`) and passes the result to `new Worker(workerUrl(), …)` (`:96`), so the plugin's pattern never matches a template inside `new Worker(new URL(…))`.
  - API-03V's in-memory A/B (URL built on its own line, then `new Worker(url)`) also passes the plugin.
- Source unchanged since review: `git diff --stat 0e43ee51ba HEAD -- autobyteus-ts/src autobyteus-server-ts/src` is empty.
- Origin: **implementation defect introduced by this change**, and **an earlier review gap**. CRR-001 accepted the worker start as "the same pattern as the embedding runner" (Residual Risks) without comparing the two lines. The precedent keeps the URL out of the `Worker` constructor; this code puts the template URL inside it. A line-by-line comparison (Principle 1: compare "mirrors X" rule by rule) would have shown the difference. The Vite consequence was not visible from the source alone, but the conversation-order harness, which loads server and `autobyteus-ts` code through Vite, was a known importer (TESTING.md: "Shared code: cover affected importers"). Neither the implementation's Test Impact Plan nor my review selected it.
- Unrelated failures in API-03 (NAS-80 guard, FU-004 / autobyteus-854; native-input-history stale import, FU-005 / autobyteus-827): both fail on base `5063272bc2`, and neither touches this change. Already recorded and forwarded by the Solution Designer, so no new follow-up. They do not explain API-F01.
- Stage gap (project-documents.md, "When a later stage catches a problem"): the earliest stage that can reproduce this is implementation, on any local machine. The check belongs in `TESTING.md` (owned by the API/E2E engineer): a change to `autobyteus-ts` or server runtime modules that the conversation-order harness imports runs `pnpm test:conversation-order` (it is the only gate that loads that code through Vite's transforms). Alternatively, add a durable test that runs the `vite:worker-import-meta-url` transform over the `autobyteus-ts` and server worker-starting modules. Adding it is part of this ticket.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. One library (`autobyteus-ts`), 3 new files in one new folder, 7 modified source files, a new runtime dependency set (jimp codecs, WebAssembly WebP, image-size), a new worker thread and process-wide cache, and changed request bytes in a cached prefix. No server or packaging-script change.

## Review Scope

- Changed implementation and behavior reviewed: every production change in `git diff 5063272bc2 HEAD -- autobyteus-ts/src autobyteus-ts/package.json`, the changed tests and helpers, the docs and `GLOSSARY.md` changes, and `pnpm-lock.yaml` by summary (IMP-02/09/15 evidence).
- Files / areas reviewed: `llm/utils/image-fit/{image-send-limits,image-fitter,image-fit-worker}.ts`, `llm/utils/media-input-sanitizer.ts`, `llm/models.ts`, `llm/anthropic-supported-model-definitions.ts`, `llm/prompt-renderers/anthropic-prompt-renderer.ts`, `agent/llm-request-assembler.ts`, `agent/loop/llm-phase.ts`, `agent/loop/llm-phase-summary-port.ts`; unchanged neighbours read for the trace: `llm/llm-factory.ts` (model construction), `llm/utils/media-payload-formatter.ts`, `memory/compaction/message-budget-strategy.ts` (estimate), `llm/supported-model-definition.ts`, `@jimp/core` 2.3.1 `getBuffer` (background composite, EXIF), server `src` (no LLM/sanitizer use).
- Explicit exclusions: live provider behavior, built scratch-server journeys and platform packages (API/E2E scope, handoff "Downstream Coverage Still Required"). No recorded check was rerun: the code they exercise has not changed since f5819f7748 (later commits are docs only).

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes. Claude refuses many-image requests with an image > 3000 px, any image > 8000 px or > 10 MB base64, a mislabelled media type, and unidentifiable bytes; the stored history keeps the image, so every later request fails. Fix: prepare the outbound copy only (DEC-001..DEC-012).
- Design spec's use cases and production paths verified against the implementation: Yes, each traced below from its trigger.
- Design review report and round confirmed: ARCH-REV-002 Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002 | Confirmed | `LlmPhase` builds `new LLMRequestAssembler(memoryManager, llm.model)` (`llm-phase.ts:176`) → `assembleRequest` → `buildRequestPackage` → `sanitizeMediaInputMessages(canonicalMessages, this.model)` (`llm-request-assembler.ts:121`) → per image `localFileIdentity` stat → `mediaSourceToBase64` → `imageFitter.prepare` (`media-input-sanitizer.ts:110-117`) → header (`image-fitter.ts:29-33`); over the limits → cache / in-flight / worker (`:66-80`) → `reduce` in the worker: scale to 2576, PNG stays PNG if it fits, else JPEG q85 on white, byte ladder ≤ 6 steps (`image-fit-worker.ts:17-45`) → data URI → `AnthropicLLM` → renderer reads the data URI's type and payload (`anthropic-prompt-renderer.ts:146-163`). `imageSendLimits` reaches the model: rows mapped once (`anthropic-supported-model-definitions.ts:174-177`) → `LLMFactory` spreads the definition into `new LLMModel` (`llm-factory.ts:41-47`) → `models.ts:162`. | — |
| UC-003 | Confirmed | Restore reads the same snapshot; the next request takes the same path; no stored state changes. Mock-SDK restore test checks identical bytes after restore. | — |
| UC-004 | Confirmed | `requestCachedSummary` passes `this.input.llm.model` (`llm-phase-summary-port.ts:104`), i.e. the model that receives the summary. Transcript mode is text-only. | — |
| UC-005 | Confirmed | Within both limits → `data:<type from header>;base64,<same payload>` (`image-fitter.ts:63-65`); the renderer renders the same `data` and, for a correctly named file, the same `media_type` as before. | — |
| UC-006 | Confirmed | `settleFailed` → `isPrefixBoundReasoningRefusal` → `discardPrefixBoundReasoning` → the loop reassembles through the same assembler (`llm-phase.ts:386-392`); unchanged. | — |
| UC-007 | Confirmed | Every non-Claude row has no `imageSendLimits` → `null` (`models.ts:162`) → sanitizer keeps the source (`media-input-sanitizer.ts:113`). Server builds no `LLMModel` for Claude elsewhere (grep `AnthropicLLM`/sanitizer in `autobyteus-server-ts/src`: none). | — |
| UC-008, UC-013 | Confirmed | Unknown header type or no size → refusal (`image-fitter.ts:59-63`); > 64 MP → refusal before decoding (`:87-88`); decode failure or exhausted ladder → worker refusal (`image-fit-worker.ts:44,49-55`); sanitizer omits with `invalid` (`media-input-sanitizer.ts:117-120`). A within-limit image with a readable header is never decoded further (REQ-011). | — |
| UC-009 | Confirmed | Rollback, restore, DS-005 and switch act on the stored history; the outbound copy is per request. `estimateMessagesTokens` counts images by number, not by source length (`message-budget-strategy.ts:101-103`), so data URIs do not change the size estimate or compaction planning. Prefix digest covers system + tools only (`llm-request-assembler.ts:110-113`). | — |
| UC-010 | Confirmed | Nothing is written; the pinned-media test checks snapshot paths, the one pinned file, its bytes and the workspace original. | — |
| UC-011 | Confirmed | Capability check, then `stat` with the 25 MB cap before any read (`media-input-sanitizer.ts:93-106`). | — |
| UC-012 | Confirmed | Type from the bytes (`image-fitter.ts:58-59`) for paths, downloads (sanitizer downloads once; renderer no longer downloads), data URIs and raw base64. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001..003, AC-001/004/011 | System | Native agent on a Claude model | Next request of a run whose history holds > 20 images, some > 3000 px | `LlmPhase` request boundary (new message, Continue, restart) | Normal | DS-001 as traced above | Accepted request, original history | Founder's stuck run; S1/S2 red evidence | Supported Normal Scenario | Use |
| S-2 | UC-004, AC-006 | System | Compaction | Cached summary of the same history | `CompactionSummarizer` → `requestCachedSummary` | Normal | DS-002 | Accepted summary request | `llm-phase-summary-port.ts:104` | Supported Normal Scenario | Use |
| S-3 | UC-008, UC-013 | System | Native agent | Image whose bytes are not an image or cannot be decoded | Same as S-1 | Explicit Edge | DS-003 refusal → `invalid` | Omitted, rest sent | `evidence/unreadable-image-probe-base.json` | Supported Explicit Edge Scenario | Use |
| S-4 | UC-012 | System | Native agent | Image named with the wrong extension or non-path source | Same as S-1 | Normal | DS-003 header type | Labelled by bytes | `probes/mislabel-probe.ts` | Supported Normal Scenario | Use |
| S-5 | DESIGN.md rule 11, Principles 3/17 | Contract | — | Production code keeps no value that only tests read | — | — | — | — | DESIGN.md rule 11 (autobyteus-357) | Governing contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Refusal `reason` strings in `FitResult`/`PreparedImage` are never read in production | S-5 | — | Worker and fitter build four reasons; the sanitizer keeps only `result.ok` (`media-input-sanitizer.ts:115`); only the fitter test reads `reason`, to build a thrown message | grep `\.reason` in `src/llm/utils`: no reader | Promote | This ticket (new code) | CR-001 |
| C-02 | `MediaInputDiagnostic.mediaType` and `.reason` are read only by tests; production reads `.message` (assembler log); the summary port drops diagnostics | S-5 | — | Same subject as C-01 (why an input was omitted); sibling `removedImageCount` of the same result type was removed under rule 11 (AF-002) | grep of `autobyteus-ts/src` and `autobyteus-server-ts/src`: the only reader is `llm-request-assembler.ts:123` (`diagnostic.message`) | Promote (merged into CR-001: same subject, same fix decision) | This ticket (dead value in a touched file, Principle 17) | CR-001 item 2 |
| C-03 | Data URIs in `outboundMessages` could inflate the token estimate or be persisted | S-1 | — | `estimateMessagesTokens` counts images; `outboundMessages` goes only to the stream and the estimate (`llm-phase.ts:44,284`; summary port `send`) | read | Reject | — | No consequence |
| C-04 | `imageSendLimits` could be lost when a model is built or cloned | S-1 | — | `LLMFactory` spreads the whole definition; no clone path in `models.ts`; server builds no Claude `LLMModel` | read, grep | Reject | — | Not reachable |
| C-05 | Worker file path breaks under bundling | S-1 | — | Server and autobyteus-ts ship as `tsc` output (`deploy --prod`); devkit bundles only app packages, none imports autobyteus-ts | grep `bundle`; IMP-09 built deploy loads the worker | Reject | — | Not reachable |
| C-06 | A deterministic worker crash would retry the same image on every request (refusal not cached) | S-3 | — | Requires a crash, not a decoder refusal; decode is bounded at 64 MP (≈ 256 MB of pixels as Buffers, outside the JS heap limit) | No evidence of a crashing input | Reject | — | Technically possible but unsupported; the design accepts transient retry |
| C-07 | Fitter's format set (`jpg/png/gif/webp`) beside the renderer's `VALID_IMAGE_MIMES` | S-4 | — | The fitter's set is what the reducer decodes (AF-016, design); the renderer's set is pre-existing labelling for unprepared sources | design spec Ownership Overlap Pass 1 | Reject | — | Design decision, reason holds |
| C-08 | Summary port does not log media diagnostics | S-2 | — | Pre-existing; design keeps diagnostics as today; the same omitted image is logged by the agent request | `llm-phase-summary-port.ts:104` | Reject | — | Preserved behavior |
| C-09 | Worker messages carry no job ID (design's interface table says "job id") | S-1 | — | One job in flight per worker; a reply settles the queue head (`image-fitter.ts:117-125,134-145`) | handoff Key Files | Reject | — | Recorded deviation, reason holds |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Traced in Use Cases above. Error paths: unknown header, > 64 MP, decode failure, ladder exhausted, worker error/exit (`fail` rejects head and queue, not cached, next job starts a new worker), `postMessage` failure, synchronous `new Worker` throw (executor throw rejects). Idle stop guarded by `worker !== this.worker` on `message`/`exit`. Ladder: `byteCap = floor(maxB64/4)*3` keeps base64 ≤ 5 MiB. JPEG output composites over white (`@jimp/core` `toOutputBitmap`); EXIF not written (no `exif` option). | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | N/A | No behavior-defining supplement. | — |
| Data contract followed | 2 | Pass | `ImageSendLimits {maxLongEdgePx, maxBase64Bytes}`, `FitJob = limits & {bytes}`, `FitResult` as designed; no mapping layer or second copy. The unread `reason` field is scored under category 10 (CR-001). | — |
| Persisted-data transition decision followed | 2 | Pass | `Not Affected`: no write anywhere in DS-003; cache is in memory. | — |
| Reusable owned structures | 2 | Pass | `ImageSendLimits` in one file, imported by models, rows, sanitizer, fitter, worker. `ImageFileIdentity` owned by the fitter, imported by the sanitizer. | — |
| Shared-structure tightness | 2 | Pass | `ModelMediaFacts` = exactly the two facts the sanitizer reads; `LLMModel` satisfies it structurally. | — |
| Data-flow spine preserved | 3 | Pass | DS-001, DS-002 and DS-003 run through the designed owners in order; DS-003 is reached only from `sanitizeSources`. | — |
| Off-spine concern clarity | 3 | Pass | Image fitting is off the main line in `image-fit/`, called only by the sanitizer. | — |
| Task design health assessment present and preserved | 4 | Pass | Missing Invariant; existing owner extended; AF-002 removals done (`MediaInputSanitizer`, `removedImageCount`, `mediaDiagnostics`, constructor default) plus test-only `canonicalMessages` (rule 11). | — |
| Ownership boundary preservation | 4 | Pass | Media type decided once from bytes (fitter); renderer only reads the data URI's type. Within/over limits, cache key, refusals: fitter only. Which media are kept: sanitizer only. | — |
| Existing capability reuse | 4 | Pass | Reuses `mediaSourceToBase64`, `getMimeType`, the embedding runner's worker pattern; no existing image or LRU owner in the repo (design search table). | — |
| Repeated coordination ownership | 4 | Pass | Both request kinds call the same `sanitizeMediaInputMessages(…, model)`. | — |
| No unjustified duplication | 4 | Pass | None found. | — |
| Empty indirection check | 4 | Pass | `ImageFitter.prepare` adds header rule, cache, in-flight sharing and worker lifecycle; no forwarding-only layer. | — |
| Authoritative Boundary Rule | 4 | Pass | Assembler and summary port call only the sanitizer; only the fitter touches the worker; renderers and `AnthropicLLM` do not import `image-fit/`. | — |
| Dependency graph check | 5 | Pass | `pnpm check:module-cycles --ticket` (IMP-19, 6f3a942ae5; later commits docs only): `autobyteus-ts/src: files 470 -> 473; depth 3 78/349/46 -> 79/351/46`, `new reciprocal folder pairs: 0`, `review: no finding`. Real imports match Dependency Rules: worker → `@jimp/*`, `node:worker_threads`, type `./image-send-limits`; fitter → `node:crypto`, `node:path`, `node:worker_threads`, `image-size`, types from worker and limits; sanitizer → fitter (runtime + type), limits (type), `node:path` (built-in, noted in handoff); models and rows → limits (type); assembler → type `ModelMediaFacts`. `image-fit/` imports nothing in the repo outside itself; no edge to `models.ts` from the sanitizer. Planned `node:url` is unused (global `URL`), not a break. | — |
| Visible dependencies check | 5 | Pass — deviation recorded, reason holds | Module-level `imageFitter` (`image-fitter.ts:160`) used by the sanitizer: design Dependency Rules records the Principle 13 reasons (QR-001 sharing across runs and compaction; created at module load; holds no caller reference; worker failure is a warn + `invalid`, next job starts a new worker). Code matches. | — |
| Interface boundary clarity | 6 | Pass | `sanitizeMediaInputMessages(messages, model: ModelMediaFacts)`; `prepare({ base64, fileIdentity, limits })` with explicit identity shape. | — |
| Separation of concerns and file responsibility | 7 | Pass | Limits type, fitter (header/cache/lifecycle), worker (pixels) in separate files. | — |
| File placement | 7 | Pass | `llm/utils/image-fit/` beside its only caller, outside the depth-3 cyclic group (AF-019). | — |
| Flat-vs-over-split layout | 7 | Pass | Three files, each with a reason (the worker must be its own entry). | — |
| Naming quality | 8 | Pass | `imageSendLimits`, `ImageFitter.prepare`, `ModelMediaFacts`, `CLAUDE_IMAGE_SEND_LIMITS`; glossary entries added for Send limits, Prepared image, Reduced copy. | — |
| Patch-on-patch complexity | 9 | Pass | Single coherent change; no layered fixes. | — |
| Test scenarios and assertions | 11 | Pass | Fitter: both ceilings, > 64 MP and unknown header without pixel work, once per key across overlapping calls, same bytes on a fresh worker, byte ladder, identity and limits in the key, cached refusals, LRU at 128 MiB with refusals charged, worker exit settles head and queue then retries. Sanitizer: 31-image AC-001 (red on base, IMP-01), labels by bytes for files/download/data URI, non-limit models unchanged, AC-008/013. Mock SDK: restore + Continue same bytes, snapshot/pinned/workspace unchanged (AC-007). Summary port: 21 images (AC-006). Renderer: data URI type. Catalog: every Claude row and no other. | — |
| Fixtures/helpers reusable | 11 | Pass | `fixturePng` (real PNG, deterministic noise) and `UNKNOWN_MEDIA_FACTS` shared. | — |
| No stale or compatibility-only tests | 11 | Pass | `removedImageCount` assertion removed; `canonicalMessages` assertions now read memory or outbound data; renamed test matches what it checks. | — |
| API/E2E readiness | 11 | Pass | Handoff lists live S1/S2, provider rule/mislabel/unreadable cases, cache read, kept thinking, non-Anthropic, runtime switch, built scratch servers and fresh-start proof. | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent/llm-request-assembler.ts` | 146 | 138 | Pass | Pass | Pass | Pass | — | — |
| `agent/loop/llm-phase-summary-port.ts` | 160 | 160 | Pass | Pass | Pass | Pass | — | — |
| `agent/loop/llm-phase.ts` | 467 | 467 | Pass | Pass | Pass | Pass | — | — |
| `llm/anthropic-supported-model-definitions.ts` | 157 | 169 | Pass | Pass | Pass | Pass | — | — |
| `llm/models.ts` | 203 | 207 | Pass | Pass | Pass | Pass | — | — |
| `llm/prompt-renderers/anthropic-prompt-renderer.ts` | 174 | 174 | Pass | Pass | Pass | Pass | — | — |
| `llm/utils/media-input-sanitizer.ts` | 149 | 135 | Pass | Pass | Pass | Pass | — | — |
| `llm/utils/image-fit/image-fitter.ts` | 0 | 143 (raw 160) | Pass | Pass | Pass | Pass | — | — |
| `llm/utils/image-fit/image-fit-worker.ts` | 0 | 50 (raw 56) | Pass | Pass | Pass | Pass | — | — |
| `llm/utils/image-fit/image-send-limits.ts` | 0 | 5 | Pass | Pass | Pass | Pass | — | — |

Counts are effective non-empty lines (`grep -cv '^\s*$'`), base `5063272bc2`.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Old `capabilities` parameter replaced, no optional second parameter; no history version branch. |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | CR-001 resolved in IR-002 (round 2). IMP-21 (`--noUnusedLocals/Parameters` over the 31 touched files): 0 errors. |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| (resolved, round 2) `reason` of `FitResult` and `PreparedImage` (`image-fit-worker.ts:11-13,44,53`; `image-fitter.ts:10,62,87,94`) | DeadCode | Sanitizer reads only `result.ok` (`media-input-sanitizer.ts:115`); the only reader is the fitter test's error message | DESIGN.md rule 11; Principle 3 (a field with no reader stays out) | CR-001 |
| (resolved, round 2) `MediaInputDiagnostic.mediaType`, `.reason` (`media-input-sanitizer.ts:23-27,63-73`) | DeadCode | Production reads `.message` only (`llm-request-assembler.ts:123`); tests assert `reason`/`mediaType` | Same rule; the sibling field `removedImageCount` of the same result was removed for the same reason | CR-001 |

## Docs-Impact Verdict

- Docs impact: `Yes` — done in the change.
- Why: the sanitizer now prepares images for models with send limits and `mediaDiagnostics` was removed.
- Files updated: `autobyteus-ts/docs/llm_module_design.md` § 4.1.1, `llm_module_design_nodejs.md` § 6.1, `provider_model_catalogs.md`, `agent_runtime_loop_and_interrupt.md`, `GLOSSARY.md`. Checked: accurate against the code.

## Additional Material Premise Validation

None. Architecture premises carried as confirmed.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-001 resolved, CRR-002) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10 (round 2). Categories 1–9 and 11 carried from CRR-001 (no code in their scope changed); category 10 re-scored.

## Findings

### CR-002 — Resolved in round 4 (IR-003, e2c3b93e87)

Verification: `image-fitter.ts:130-134` now builds `const workerUrl = new URL(`./image-fit-worker${ext}`, import.meta.url)` and calls `new Worker(workerUrl)`, the shape of `embedding-model-runner.ts:26,96`. The `.ts`/`.js` selection is unchanged; nothing else changed in source, tests, build or server. Reviewer rerun of `/tmp/cr127/ab.mjs` (Vite `vite:worker-import-meta-url` transform, `env -i`, HEAD 096a265a9f): `image-fitter.ts` OK, rebuilt `dist/.../image-fitter.js` OK, embedding runner OK. Implementation evidence:
- IMP-26: red before the fix.
- IMP-28: green on source and dist.
- IMP-29: `env -i … pnpm test:conversation-order`, 3 files, 85 tests passed, assertions unchanged.
- IMP-30: fitter, sanitizer, summary and pinned replay, 27 passed.
- IMP-33: fresh production deploy on Node 22 and 24. Same digests as IMP-09 (photo `9d064d08…`, 31-image history `3fc07233…`), 31 reductions, 0 `.node` files.

The stage-gap TESTING.md check stays open for API/E2E, which owns TESTING.md, in this ticket.

Round-3 record:

#### CR-002 — High — category 1 (Runtime Correctness And Behavioral Fidelity) — opened round 3

- Protects: AC-009 (the existing suites TESTING.md names pass unchanged) and AC-010 (worker packaging/import path); TESTING.md's conversation-order suite.
- Problem: `image-fitter.ts:132` builds the worker URL as a template inside the `Worker` constructor. Vite's worker plugin rejects that shape when it loads the module, so every Vite-collected suite that imports `autobyteus-ts` (here `pnpm test:conversation-order`, all 3 files) stops before collection. Reproduced on both source and dist (see Failure-Origin Review).
- Required action: build the URL outside the constructor, as `embedding-model-runner.ts:26,96` does (for example a `workerUrl()` helper beside the worker start). Keep `.ts` source / `.js` dist selection. Then rebuild (`pnpm -C autobyteus-ts build`, server build) and recheck:
  - the fitter and sanitizer suites (the worker starts from `.ts`)
  - the built-deploy worker probe (`probes/built-image-fit.mjs`, as in IMP-09)
  - the Vite plugin transform over source and dist
  - `env -i … pnpm test:conversation-order`, with its assertions unchanged
- Stage-gap check: hand the TESTING.md item above to API/E2E in the implementation handoff, so it is added in this ticket.
- Classification: `Local Fix`, owner: implementation engineer. No design change needed: the design asked for the embedding runner's pattern.

### CR-001 — Resolved in round 2 (unchanged)

#### CR-001 verification (round 2, IR-002, 0e43ee51ba)

Verification: `FitResult` and `PreparedImage` refuse with `{ ok: false }` (`image-fit-worker.ts:13`, `image-fitter.ts:10`); every refusal site returns it; the worker-failure `console.warn` with the error stays (`image-fitter.ts:93`); refusal caching and the 4096-byte charge are unchanged. `SanitizedMediaInput.diagnostics` is `string[]`; `MediaInputType`, `MediaInputDiagnosticReason`, `MediaInputDiagnostic` and `diagnostic()` are removed with no remaining reference in `autobyteus-ts` or `autobyteus-server-ts` (grep). The three message texts are byte-identical to the old `diagnostic()` output; the `invalid` text is written with `image` because that branch runs only for images (after `if (mediaType !== 'image') return`). Diagnostic order is unchanged (image, audio, video per message). Tests now assert the exact strings, and a new assembler test checks the one logged `[media-input]` warning for an unrecognisable image. Evidence: IMP-20 (39 passed in the four suites plus pinned-media flow), IMP-21 (0 errors), IMP-25 (module-cycles: no new pair). Design-spec rows (fit result, `prepare` refusal, fitter ownership wording) are flagged in the handoff for the Solution Designer to sync; the deviation removes a field with no reader (Principle 3), so its reason holds.

Round-1 record:

### CR-001 — Medium — category 10 (Cleanup Completeness)

- Protects: DESIGN.md rule 11 ("Production code keeps no method, field, parameter, branch or value that only tests read") and Core Principles 3 and 17; candidates C-01 and C-02.
- Problem: the reasons why an image or other media is left out of a request are carried in two shapes that no production code reads.
  1. New in this change: the worker and the fitter produce four refusal texts (`'Unrecognised image header.'`, `'Image exceeds the decode limit.'`, `'Image worker failed.'`, `'Could not decode or reduce the image.'` / `'Image exceeds the byte limit after reduction.'`) in `FitResult.reason` and `PreparedImage.reason` (`image-fit-worker.ts:11-13,44,53`; `image-fitter.ts:10,62,87,94`). The sanitizer keeps only `result.ok` (`media-input-sanitizer.ts:115`); the only reader is `image-fitter.test.ts` `fitted()`, which puts it in a thrown message. A reader of the code believes these reasons are reported somewhere; an operator sees only the generic `invalid` diagnostic. (A worker failure is already logged by `console.warn` at `image-fitter.ts:93` with the error.)
  2. Pre-existing in the touched sanitizer: `MediaInputDiagnostic.mediaType` and `.reason` (`media-input-sanitizer.ts:23-27,63-73`) are read only by tests; production reads `diagnostic.message` (`llm-request-assembler.ts:123`) and the summary port drops the diagnostics. AF-002 removed `removedImageCount` from the same result type under rule 11; these two fields are the same case.
- Required action (proportionate; implementer chooses and records the choice in the handoff):
  - Item 1: remove `reason` from `FitResult` and `PreparedImage` (refusal = `{ ok: false }`), or give it one production reader (for example the omission log line). Removing it changes the design spec's fit-result row (`ok: false, reason`); record that in the handoff as a deviation with its reason (Principle 3), so the Solution Designer can sync the row.
  - Item 2: reduce the diagnostic to what production reads (the message) and have the sanitizer tests assert the message the product logs (rule 11: tests observe what the product does), or give `reason`/`mediaType` a production reader.
  - Rerun the sanitizer, fitter, assembler and summary-port suites and the scoped unused check (IMP-16 style).
- Classification: `Local Fix`, owner: implementation engineer.

## Follow-ups

- Follow-ups this review added: None.
- Existing FU-001..FU-003 challenged ("if deferred, is the delivered design worse?"): no. FU-001 (total request size) needs its own policy and this change lowers the total; FU-002 (other providers) is outside REQ-007; FU-003 is the founder's conditional decision. All stay follow-ups.

## Classification

- None (round 4 passes). Round 3's `Local Fix` (CR-002) and round 1's (CR-001) are resolved.

## Recommended Recipient

- API/E2E engineer (primary pass rule): rerun API-03, run API-05..10, and add the TESTING.md stage-gap check in this ticket. The implementation engineer gets the informational pass note.

## Residual Risks

- R-001/R-003 (one cache restart and at most one 102 recovery per affected run on first send after upgrade or after a codec/zlib change), R-002 (platforms proven on Linux arm64 only; Termux and Docker x64 downstream), R-004/R-005 (EXIF orientation applied; oversized GIF becomes first frame), R-006 (cold reduction delays first request and Stop) — accepted by the design; API/E2E to confirm the live and platform parts.
- Worker on Node type stripping in tests: `.ts` worker loads under Node ≥ 22.18 (the host's 22.23.5); the embedding runner selects the extension the same way. (Round 3 correction: the embedding runner builds the URL outside the `Worker` constructor and this code did not; see CR-002.)

## Latest Authoritative Result

- Review Decision: `Pass` (round 4)
- Review Entry Point: `Implementation Review` (Targeted Delta Review)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10. Category 1 back to 10 (CR-002 resolved); the other categories carried from CRR-002. No Low findings.
- Failure Origin (round 3, resolved): implementation defect introduced by this change (`image-fitter.ts:132`), and a review gap in CRR-001/CRR-002 (the precedent was not compared line by line, and the Vite-collected importer was not selected).
- Recommended Recipient: API/E2E engineer
- Notes: API-03's NAS-80 and native-input-history failures are pre-existing (FU-004, FU-005) and outside this ticket. Stage-gap check for TESTING.md recorded above, to be added in this ticket by its owner (API/E2E).
