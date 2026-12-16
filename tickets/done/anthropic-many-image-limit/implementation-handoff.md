# Implementation handoff — autobyteus-127

## Test Impact Plan (before code, 2026-12-16)

Base 5063272bc2; plan at 2b08eca3a0. TESTING.md / TEST-CATALOG.md; inspected S1/S2 red evidence and probes, both sanitizer callers, renderer, model construction and repo search for sanitizer, assembler, summary port and renderer symbols, deleted names and Anthropic definitions (including gated suites). Catalog groups via `pnpm test-catalog:files ts-llm ts-agent ts-memory others`. Picks:
- **ts-llm**: add many-image sanitizer regression first (AC-001), then image-fit cases for dimensions, bytes, cache/worker/determinism (AC-002/003/008, QR-001/002). Extend sanitizer and Anthropic renderer tests with actual bytes and incorrect labels (AC-012/013), keep inline/capability behavior (AC-009; delete dead removedImageCount assertion). Extend anthropic-pinned-media-flow fake SDK through restore, check originals and request bytes (AC-001/003/004/007); keep signed-tool/prefix/5.5 and other renderer suites. Update assembler arguments, including DeepSeek gated test.
- **ts-agent**: update assembler users incl platform-input-preface, present-as-notice, integration memory/tool/read-file and gated Gemini media tests to use model facts. Keep assembler/phase recovery tests; extend llm-phase-summary-port with oversized history (AC-006/009).
- **ts-memory**: adjust assembler construction in pinned-media-history and memory-tool-continuation-reasoning; keep restore, recovery, compaction tests (AC-004/005/007/009). No storage change.
- **others**: keep project checks, run core others locally. **ts-other**: runtime dependency audit/build (AC-010); unchanged CLI/TUI; internal model and sanitizer shapes change. Check server build, packaged dependency contents and worker; pnpm-lock.yaml triggers fresh-start verification downstream.
- **autobyteus-runtime, compaction, restart-resume, runtime-switch, llm-providers**: unchanged interfaces; API/E2E to check real built provider, restored Continue, kept thinking, caching, non-Anthropic and switch journeys (AC-001..005/009/011..013; gated, incl real-e2e-compaction-quality as applicable), broader others and release-build verification. Probe needs current model row and assembler argument, not hardcoded model subset. No live calls by implementation. All other groups unaffected: no server API, tool intake, SDK runtimes, UI, turn lifecycle, packaging scripts or stored data changed.

- Follow-up search before the final clean-up found one more test-only return field, `RequestPackage.canonicalMessages`. No production reader (four test files, no root entrypoint; `LlmPhase` reads outboundMessages/tools/recoverySnapshot). Apply DESIGN.md rule 11 within the touched assembler: remove the unused return field and observe memory and outbound messages in those tests. Recheck assembly/SDK/loop paths including DS-005; no change to the worker or fitter.

### IR-002 Local Fix plan (before edits)

CRR-001 / CR-001. `git diff --name-only 6bec9a1ae7 HEAD` at c1f45ab961: reviewer report and revision record only. Searched the repository for the diagnostic types, sanitizer and consumers: only the assembler reads the strings; the cached summary uses outbound messages alone.
- **Rerun:** ts-llm fitter and sanitizer (IMP-04), ts-agent assembler and summary (IMP-05/17) and pinned-media fake SDK (IMP-17). Assert the warning at the assembler and the exact message for each omission type. Check scoped types/unused (IMP-16), core build (IMP-18), project gates (IMP-10/14/15/19), since the exported sanitizer type and worker result change.
- **Still valid:** IMP-01 red baseline, IMP-02/03 server packaging and IMP-09 success-path timing/closure (no change to imports, dependencies, worker location, successful reduction or rendering); IMP-04 other suites, IMP-06/07/17 remaining regression cases (no changes to request bytes, memory, recovery, catalog or provider handling), IMP-12/13 web guards and install (no UI or dependency delta). IMP-04/08/11 historical failures already superseded.

### IR-003 Local Fix plan (before edits)

CRR-003 / API-REV-001, CR-002 / API-F01. `git diff --name-only 7abdd4e1ff HEAD` at e5cc76c864: only ticket reports, evidence and SR-005 wording. Read the conversation-order harness, API-03/03V, the source/dist transform and the embedding runner's worker start. No changes planned to suites, Vite or other packages.
- **Rerun:** ts-llm fitter/sanitizer and worker-using summary + pinned replay (IMP-20), scoped types (IMP-21); core and server build, deploy and Node 22/24 worker probe (IMP-02/03/09), importer typechecks and project gates (IMP-22..25). Add **others**: compare Vite's worker transform on source/dist before and after the edit, then run the unchanged conversation-order integration under a clean environment. A Node build alone missed this importer.
- **Still valid:** IMP-01 red baseline; IMP-04..07/17 remaining non-worker cases, IMP-12/13 guard/install, IMP-20 warning-only assembler checks (no changes to media policy, results, diagnostics, memory, imports, dependencies or UI). IMP-08/11 historical failures already superseded; IMP-10/14..16/18/19 superseded by later gates. No live calls, changes to FU-004/005 or reruns of unrelated failures.

## Upstream Artifact Package

- Worktree `/home/autobyteus/workspace/autobyteus-127` · local branch `autobyteus-127-anthropic-many-image-limit` · base `origin/personal` at 5063272bc2. No merge or release (DEC-009).
- Ticket directory `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/`; all document/evidence references below relative to it.
- Approved `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `handoff-solution-design.md` (SR-004); no UI supplement. Architecture review required (High), Pass ARCH-REV-002 (`design-review-report.md`, `architecture-review-revision-record.md`). Solution Designer corrected writing-only AR-004 in 2b08eca3a0 before implementation. SR-005 (25989f5b98) synchronized the IR-002 fit-result wording without a design or requirements change.
- Reproduction `probes/stuck-run-probe.ts` (S1/S2 red evidence `evidence/stuck-run-probe-base-red.json`, `evidence/stuck-run-restore-continue-base-red.json`); provider and mislabel probes, library measurements in `probes/`, `evidence/`.
- CRR-002 Pass (6f1049d9ad) verified CR-001. Rework request: `code-review-report.md` and `code-review-revision-record.md`, CRR-003 (e5cc76c864) — Local Fix CR-002 after API-REV-001, API-F01. See `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`, `evidence/API-03.log` and `evidence/API-03V.log`.

## Current Implementation Summary

**Rework IR-003** (`implementation-revision-record.md`), SR-004/005 / ARCH-REV-002 / CRR-003 / API-REV-001 / DR N/A. CR-002 / API-F01, code e2c3b93e87. Agent and cached summary requests prepare Claude images **only on the outbound copy**. Within-limit bytes remain unchanged; the worker reduces oversized images; the sanitizer omits images it cannot prepare. For each omission, the sanitizer returns only the warning text to the assembler. No new automatic compaction, refusal classification or retry.

## Routing Classification

- `task_size: Medium`, `architectural_risk: High` — confirmed, design § Task Size And Architectural Risk. One existing library and request boundary; new runtime codecs, a lazy worker and changed request bytes in a cached prefix. No server/packaging-script changes or escalation trigger observed. Code Review (Targeted Delta Review). IR-003 changes only how the Node worker URL is passed to the constructor. No classification change; direct-route self-review not applicable.

## Reviewed Behavior Implementation Trace

All source paths relative to `autobyteus-ts/src/`.

| UC ID | Outcome | Implemented path | Evidence / limits |
| --- | --- | --- | --- |
| 001, 002 | Every kept Claude image fits, independent of count | DS-001: `agent/loop/llm-phase` → `agent/llm-request-assembler` → `llm/utils/media-input-sanitizer` → DS-003 → `llm/prompt-renderers/anthropic-prompt-renderer` | 31 synthetic images; 8001 px, oversized noisy PNG, GIF, WebP, JPEG. Mock SDK body and package checks (IMP-30/33), not provider acceptance. |
| 003 | Next request from old history prepared without repair | Same DS-001 on restore / Continue; no history version branch | Mock SDK restore and cold replay of base S1 image set; live old-node copy remains. |
| 004 | Cached summary uses same preparation | DS-002: `agent/loop/llm-phase-summary-port.requestCachedSummary` passes the model, not just capabilities | Mock SDK, 21 images. |
| 005 | Within limits: identical payload | DS-003 header check returns original base64; renderer takes data URI type | Tests at both exact ceilings and pinned PNG. |
| 006 | Kept-thinking recovery unchanged | Request uses identical bytes on subsequent sends; existing recovery untouched | Reasoning and replay checks; first post-upgrade binding with Claude remains live. |
| 007 | Other providers keep original sources | `llm/models` defaults to null; only `llm/anthropic-supported-model-definitions` supplies limits | Every catalog row checked. Other renderers, read_file, non-limited sanitizer retained. |
| 008, 013 | Unrecognised header, >64 MP, reduction failure omitted with existing invalid diagnostic | Fitter refusal → sanitizer removes just that image; assembler logs diagnostic. Recognisable damaged data within limits keeps bytes. | HTML, oversized damaged PNG, damaged small JPEG, pixel bound. IMP-20 asserts one exact assembler warning. |
| 009 | Pinning, rollback, restore, DS-005, reasoning recovery, switch unchanged | Original messages; no new state on memory, recovery or switch paths | Local assembly, memory, recovery, compaction. Unchanged conversation-order harness passes IMP-29; see API-04 for server switch. |
| 010 | Original media and display unchanged | Data URIs on copied messages alone | Snapshot pinned paths, exact pinned file set and bytes, SHA-256 names, workspace originals after restore checked. |
| 011 | Capability and 25 MiB checks still first | Sanitizer uses stat before reading | Unchanged warning text per omission; over-limit local image never read (IMP-20). |
| 012 | Label by bytes, not name | Fitter → prepared data URI → renderer `getMimeType` | Wrong suffix in both directions, HTTP download and wrongly labelled data URI. |

Scope Guardrail: **Yes**. No live run or user data touched.

## Key Files Or Areas / Design Health

- DS-003: `llm/utils/image-fit/image-send-limits.ts` declares two numbers; vocabulary in GLOSSARY.md. `image-fitter.ts` prepares one image, manages one in-flight job per key and a process-wide 128 MiB LRU, including 4096-byte nominal charges for refusals. Local key uses resolved path, size and mtime from the sanitizer's pre-read stat; non-local uses SHA-256 of payload. Both include limits.
- `image-fit-worker.ts` owns the job/result types and pixel work. One pending head per worker, so a response identifies the job without a separate ID. Ref while busy, idle unref and termination after 60s; error/exit rejects current and queued work without caching transient failures. PNG first on PNG input; otherwise JPEG q85 over white; if needed, scale from the original, up to six attempts.
- Bug fix; missing invariant, no refactor needed beyond deleting replaced code. Reviewed ownership and design health confirmed. Structural model facts required; no import back to models from sanitizer or from the image-fit leaf. Sanitizer also uses built-in `node:path` to resolve the required absolute path; no extra project edge. No new design impact. The approved Principle 13 exception still applies: QR-001 requires one reduction queue and cache shared by all runs and compaction.
- Legacy/compatibility: none retained/added. Removed dead sanitizer class, removedImageCount, RequestPackage.mediaDiagnostics and constructor default per AF-002; no remaining consumers. Updated test call sites; test-only model facts where no LLM exists. Also removed the test-only canonicalMessages output (see plan) and CR-001 data below. No new follow-ups. Tight shared shapes; changed source max 467 non-empty lines (llm-phase), max delta 162 (image-fitter). Applied DESIGN.md and shared principles.
- Persisted data: **Not Affected** (design § Persisted Data); no migration, alternate reader or writes of prepared images. UI: **Not Applicable**, no frontend/display change. Corrected the three identified LLM/catalog paragraphs and one additional stale capabilities/diagnostics sentence found in `agent_runtime_loop_and_interrupt.md`; searched core and server docs.

### CR-001 cleanup and design sync (IR-002)

- **Synced in SR-005:** in `design-spec.md` Data Contract → Fit result (line 109) and Interface Boundary Mapping → `ImageFitter.prepare` (line 293), refusal is now **`{ ok: false }`**, not `{ ok: false, reason }`. Ownership Map line 183: the fitter decides whether to refuse, not a reason to return. Neither the sanitizer nor any other production consumer read the text. Removed it from the worker, fitter, cached result and mock rather than change the product's logs (Principles 3 and 17, DESIGN.md rule 11). The worker crash warning still includes the error; the 4096-byte refusal charge, transient retry and decode refusal caching are unchanged.
- `SanitizedMediaInput.diagnostics` is now `string[]`: one existing message per omission. Removed `MediaInputDiagnostic`, its reason type and the duplicate media-kind union (the sanitizer uses the keys of `MultimodalCapabilities`). No other consumers found in repository search. `LLMRequestAssembler` logs the strings with the existing prefix; the summary port still uses only outbound messages. No reason-code mapping, adapters or additional logging. IMP-20 asserts invalid, unsupported and size warnings (REQ-006/008/011); IMP-21 checks changed source and test types.

### CR-002 / API-F01 — Vite import of the Node worker (IR-003)

- Vite rejected the nested dynamic URL before any conversation-order tests collected (API-03/03V, IMP-26). `llm/utils/image-fit/image-fitter.ts` now builds the sibling URL in a local variable before `new Worker(workerUrl)`, following the separation used by the embedding runner. Same module-relative URL, extension from `import.meta.url` (.ts in source, .js built), lazy start, worker thread and codecs. No new import, conditional, loader workaround or change to tests, Vite, server or packaging. IMP-28/29 cover the failing importer; IMP-30/33 prove actual worker loading. No design change.
- **Stage gap — action for API/E2E in this ticket** (`project-documents.md`, “When a later stage catches a problem”): add this selection rule to `TESTING.md`: changes to `autobyteus-ts` or server runtime modules imported by the conversation-order harness require a rebuild and `pnpm test:conversation-order` under `env -i` (IMP-29). Node-only checks and typechecks missed the Vite transform. API/E2E owns that document. Carry this through Targeted Delta Review.

## Important Assumptions / Known Risks

- Requests stay stable at any image count. One cache restart and possible existing reasoning recovery on first send after upgrade (R-001) or later codec/zlib change (R-003). No live inference in this round.
- R-002: portable pure JS + WebAssembly, verified Linux arm64; no claim to have run every platform. EXIF orientation applied on reduction and oversized GIF becomes first frame (R-004/005).
- R-006: serialized cold work delays the first call and Stop until preparation finishes. QR-001 once per image is per cache residency; eviction or restart permits re-reduction. The LRU bounds stored results, not peak memory during decode. No total request budget or other-provider fitting; FU-001..003 unchanged.

## Environment / dependencies

Linux aarch64, Node 22.23.5, Corepack pnpm 10.28.2; performance also Node 24.24.0 (desktop Node major, not Electron itself). Package pins `image-size@2.4.0` and `@jimp/{core,js-jpeg,js-png,js-gif,plugin-resize,wasm-webp}@2.3.1` as production deps. No gate change. No provider keys used. Ordinary worktree build, isolated synthetic files. Evidence and documents IMP-01..18 committed in 6f3a942ae5; IMP-19 added in 6bec9a1ae7. IR-002 (IMP-20..25, 7abdd4e1ff) and IR-003 (IMP-26 onward): same environment. All test/recheck commands below relative to repo root unless noted; each matching log starts with the exact command, code commit, date and environment.

## Checks Run

| ID | Command / steps | Commit | Code / criteria | Result | Evidence under `evidence/` / look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-ts exec vitest run tests/unit/llm/utils/media-input-sanitizer.test.ts --no-watch` | 2b08eca3a0 + test committed 5227478e6e | AC-001 red | Fail as intended | IMP-01-red.log: path ending wide.png instead of prepared PNG |
| IMP-02 | `pnpm --filter autobyteus-server-ts build` | d693ea0bd6 | core TS, runtime deps, server build and smoke, AC-010 | Pass | IMP-02-build.log: `[verify:runtime-deps] OK`, `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` |
| IMP-03 | `pnpm --filter autobyteus-server-ts deploy /tmp/ab127/impl/server --legacy --prod`, prune dependency test dirs as in prepare-server.sh | d693ea0bd6 | production deployment for AC-010 | Pass | IMP-03-deploy.log: Exit 0; unrelated peer/script warnings. Not a signed installation |
| IMP-04 | Core vitest selected fitter, sanitizer, renderer, catalog, pinned Anthropic SDK and summary-port tests | 2270303e97 | AC-001..009/012/013, QR-001/002 | 5 files passed, 1 failed | IMP-04-fit.log: 54 passed, one new summary fixture lacked maxOutputTokens; corrected from static metadata and rechecked IMP-05. Original sanitizer failure now green |
| IMP-05 | Core vitest `tests/unit/agent/loop/llm-phase-summary-port.test.ts` | b6c218fd19 | AC-006 | Pass | IMP-05-summary.log: all 8 including 21-image summary body |
| IMP-06 | Core vitest assembly/preface/notice, others, recovery, restore, native continuation, DeepSeek | b6c218fd19 | AC-004/005/009 | Pass; gated skips | IMP-06-regression.log: 10 files, 53 passed, 5 skipped. Wildcards from root not expanded; covered separately in IMP-07 |
| IMP-07 | From autobyteus-ts, vitest phase, bootstrap, Anthropic, renderer, media, reasoning, memory/compaction, read-file globs | b6c218fd19 | AC-004/005/007/009 | Pass | IMP-07-regression.log: 48 files, 469 passed |
| IMP-08 | `node probes/built-image-fit.mjs <deploy> /tmp/ab127 photo` | b857c23cea on IMP-03 | AC-010, QR-001 | Fail in extra fixture | IMP-08-deployed.log: worker loaded, but 27,011,308-byte noise file correctly hit 25 MiB `too_large` before fitting. Replaced with 12,005,728-byte noise for IMP-09 |
| IMP-09 | `probes/built-image-fit.mjs`, photo and history each in fresh processes on both Node majors | 353aeddb5a on IMP-03 | AC-001/002/003/010, QR-001..003 | Pass | IMP-09-packaged.log: `Image fitting dependency closure: 31 packages, 0 .node files`; timings below. The server already ships unrelated Prisma and node-pty binaries |
| IMP-10 | `pnpm -C autobyteus-server-ts typecheck` | 353aeddb5a | shared importer | Pass | IMP-10-server.log: 0 production errors; 848 test-file errors match baseline |
| IMP-11 | `pnpm -C autobyteus-web typecheck` | 1dba2d6655 | web/shared importer | Fail (worktree install) | IMP-11-web.log: TS2345 at modules/electron/index.ts:64,79 in two projects. A filtered pnpm add linked hidden Vite 7.3.7 with @types/node 25.3 + jiti 2.7 for Nuxt, unlike the explicit web Vite with Node 22.19 + jiti 1.21; no Vite lock entry changed. See IMP-13/14 |
| IMP-12 | `pnpm -C autobyteus-web` guard:web-boundary, guard:localization-boundary, audit:localization-literals | 1dba2d6655 | web guards | Pass | IMP-12-guards.log: all three passed, zero unresolved findings |
| IMP-13 | `pnpm install --frozen-lockfile`, inspect hoisted symlinks | 1dba2d6655 | resolve IMP-11; production deps | Pass | IMP-13-frozen.log: all 14 projects, hoisted link now Node 22.19 + jiti 1.21 matches direct web Vite. Devkit bin warnings unrelated (devkit not built). No source workaround |
| IMP-14 | `pnpm -C autobyteus-web typecheck` after IMP-13 | 1dba2d6655 | web/shared importer | Pass | IMP-14-web.log: production 0, tests 85 match baseline (same code as IMP-11) |
| IMP-15 | `pnpm check:test-catalog && python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py` | 1dba2d6655 | repo gates | Pass | IMP-15-catalog.log: 3658 test files in 65 groups, licensing consistent, hygiene passed |
| IMP-16 | TypeScript compiler API, package tsconfig with unused checks (script in log) | f5819f7748 | whole touched source files and changed test lines | Pass | IMP-16-scoped-types.log: 31 files, 0 errors |
| IMP-17 | Core Vitest assembly, pinned media, loop, summary, request, restore, continuation and manifest checks after test-only field cleanup | f5819f7748 | AC-001/003..009, DS-005 | Pass; gated skips | IMP-17-assembly.log: 24 files, 202 passed, 5 skipped; overlaps earlier focused sets |
| IMP-18 | `pnpm -C autobyteus-ts build` then catalog/licensing/hygiene as IMP-15 | f5819f7748 | final library, production deps and repo | Pass | IMP-18-final-build.log: runtime deps OK; 3658 test files; licensing consistent, hygiene passed |
| IMP-19 | `pnpm check:module-cycles --ticket` | 6f3a942ae5 vs target/merge-base origin/personal 5063272bc2 | SR-004 leaf boundary | Pass | IMP-19-cycles.log: depth 3 pairs in core unchanged at 46; `review: no finding`; no warnings. No project imports outside image-fit from the leaf |
| IMP-20 | Core Vitest: sanitizer, fitter, assembler, summary port and Anthropic pinned-media flow | 0e43ee51ba | CR-001; AC-001/006/008/009/013; warning text, omissions, retries and mock SDK replay | Pass | IMP-20-unit.log: 5 files, 39 passed |
| IMP-21 | TypeScript compiler API as IMP-16, incl. noUnusedLocals and noUnusedParameters | 0e43ee51ba | CR-001, whole touched source and changed test lines | Pass | IMP-21-scoped-types.log: 31 files, 0 errors |
| IMP-22 | `pnpm -C autobyteus-server-ts typecheck` (includes core build) | 0e43ee51ba | core, runtime dependencies and server importer | Pass | IMP-22-server.log: `[verify:runtime-deps] OK`, production 0; test-file errors match baseline 848 |
| IMP-23 | `pnpm -C autobyteus-web typecheck` | 0e43ee51ba | web/shared importer | Pass | IMP-23-web.log: production 0; test-file errors match baseline 85 |
| IMP-24 | Catalog, licensing and hygiene as IMP-15 | 0e43ee51ba | repo gates | Pass | IMP-24-gates.log: 3658 test files in 65 groups, licensing consistent, hygiene passed |
| IMP-25 | `pnpm check:module-cycles --ticket` | 0e43ee51ba vs target/merge-base origin/personal 5063272bc2 | SR-004 leaf boundary | Pass | IMP-25-cycles.log: 0 new pairs, `review: no finding`; no warnings |
| IMP-26 | Invoke Vite worker transform on source, dist and embedding runner (script in log, exits nonzero on rejection or missing file) | e5cc76c864, pre-fix dist from API-03 | CR-002 red | Fail as expected | IMP-26-vite-red.log: both fitter files rejected, embedding runner OK |
| IMP-27 | `pnpm -C autobyteus-server-ts build` incl. prepare:shared → autobyteus-ts build | e2c3b93e87 | AC-010, core, runtime deps and server | Pass | IMP-27-build.log: `[verify:runtime-deps] OK`, `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` |
| IMP-28 | Same transform as IMP-26 on rebuilt files | e2c3b93e87 | CR-002, AC-009/010 | Pass | IMP-28-vite.log: 3 OK, source, dist and control |
| IMP-29 | `env -i PATH="$PATH" HOME=<temp> TMPDIR=/tmp COREPACK_HOME=/root/.cache/node/corepack pnpm test:conversation-order --maxWorkers=2` | e2c3b93e87 | API-F01, AC-009, unchanged Vite importer | Pass | IMP-29-conversation.log: 3 files (50 + 11 + 24), 85 passed with existing it.fails, unchanged assertions. Excerpt, full 2.2 MB log at `/tmp/ab127/impl/ir3/IMP-29-full.log` |
| IMP-30 | Core Vitest fitter, sanitizer, summary port, Anthropic pinned-media flow | e2c3b93e87 | Node source worker, replay, AC-001/006/008/009/013 | Pass | IMP-30-worker.log: 4 files, 27 passed |
| IMP-31 | TypeScript compiler API as IMP-21 | e2c3b93e87 | scoped types + unused | Pass | IMP-31-scoped-types.log: 31 files, 0 errors |
| IMP-32 | New `pnpm --filter autobyteus-server-ts deploy /tmp/ab127/impl/ir3/server --legacy --prod`, prune per prepare-server.sh, cmp deployed and built fitter | e2c3b93e87 | AC-010, production deploy | Pass | IMP-32-deploy.log: Exit 0 incl. cmp; same peer/script warnings |
| IMP-33 | `probes/built-image-fit.mjs`, photo + history each on Node 22/24 under env -i on IMP-32 | e2c3b93e87 | Built .js worker, AC-001..003/010, QR-001..003 | Pass | IMP-33-packaged.log: 31 packages, 0 .node files; timings below |
| IMP-34 | `pnpm -C autobyteus-server-ts typecheck` | e2c3b93e87 | shared core and server | Pass | IMP-34-server.log: production 0, test-file errors match baseline 848 |
| IMP-35 | `pnpm -C autobyteus-web typecheck` | e2c3b93e87 | shared importer | Pass | IMP-35-web.log: production 0, test-file errors match baseline 85 |
| IMP-36 | Catalog, licensing and hygiene as IMP-15 | e2c3b93e87 | repo gates | Pass | IMP-36-gates.log: 3658 test files in 65 groups, licensing consistent, hygiene passed |
| IMP-37 | `pnpm check:module-cycles --ticket` | e2c3b93e87 vs target/merge-base origin/personal 5063272bc2 | image-fit leaf | Pass | IMP-37-cycles.log: 0 new pairs, `review: no finding`; no warnings |

**QR-001 and AC-010 (IMP-33, rerun of IMP-09).** Cold 4032×3024 JPEG including worker start on Node 22/24: 1440.4 / 1419.5 ms → 2576×1932 JPEG. The S1 synthetic history plus image 31: 9137 / 9672.2 ms cold. Five warm repeats added a median 14.8 / 5.9 ms to sanitization vs no limits. Exactly 31 reductions total over cold + five warm history requests; all within limits, digest `3fc072333bc6…` unchanged from IMP-09 on both Node majors. GIF, WASM WebP and 2000² noise PNG also produced valid bounded images. Deployed dist modules, no HTTP/network or inference. Zero .node files in the image dependency closure, not in unrelated existing server dependencies.

- No merge, no TESTING.md or DESIGN.md conflict. `git diff --name-only 7abdd4e1ff e2c3b93e87` outside ticket documentation: only `autobyteus-ts/src/llm/utils/image-fit/image-fitter.ts`. IR-003 rechecks and reuse as planned above.
- No GraphQL/generated or contract-package edits. Worktree server build/deploy and importer checks are **not** release or clean-clone proof.

## Frontend Rendered-Result Check

Not Applicable: backend request bytes only. No UI interaction or visual changes.

## Downstream Coverage Still Required

- API/E2E: add the **TESTING.md** check above, reassess API-03 using IMP-27..33, and complete pending API-05..10. NAS-80 and native-input-history (FU-004/005) confirmed on base and already forwarded; neither was changed or rechecked here. No claim that all of API-03 is green.
- Live S1 and S2 (copied history only) using the test vault; use `probes/stuck-run-probe.ts` at current HEAD on the fix, version at 2b08eca3a0 for the base. The synthetic snapshot under `/tmp/ab127/stuck-pristine` still names absolute pinned files under `/tmp/ab127/stuck`; do not move or edit originals. Check image counts to rule out accidental omission.
- Provider-rule E/G, mislabel and unreadable cases via product preparation (the original measurement probes bypass it); live cache read and kept-thinking recovery, live non-Anthropic with original image and built scratch server history/Continue (AC-001..005/009/011..013).
- Independent group selection, remaining repository-wide `others` checks and TESTING.md fresh-start proof for the production dependency/lockfile change. No broader environment or release work run here. Keep the founder's data untouched; no release.
