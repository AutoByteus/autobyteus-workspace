# API/E2E coverage investigation — autobyteus-127

## Independent Group Pick

TEST-CATALOG.md: ts-llm, ts-agent (fitting, catalog, sanitizer, prompts, summary and loop), ts-memory (original pins, reasoning, rollback), ts-tools (read_file), autobyteus-runtime, llm-providers, compaction, agent-runs, context-files, restart-resume, runtime-switch (native callers, replay and model isolation), build-release (dependency closure), others mandatory. Rule 3 hits for deleted sanitizer/diagnostic/assembly names and their owners stay within core. No required server option, changed status/events, tool exposure, storage, GraphQL, client, available runtime or prompt; all other groups outside these paths.

## Investigation meta and basis
Round 1, CRR-002 Pass, Medium/High reviewed; no prior API or delivery. Relative to this ticket: requirements-doc.md, investigation-notes.md, solution-revision-record.md, design-spec.md, handoff-solution-design.md (SR-004); design-review-report.md, architecture-review-revision-record.md (ARCH-REV-002); implementation-handoff.md and implementation-revision-record.md (IR-002), code-review-report.md and code-review-revision-record.md (CRR-002). Synthetic probes and red JSON; follow-ups.md FU-001..003 excluded. CR-001 resolved: warning text, not structured reasons, matters. Union adds ts-other manifest. No deleted-name assertions left. No new use case; SDK runtimes as image senders excluded.

## Supported scenarios, changed behavior and inventory
DS-001 agent → assembler → sanitizer → renderer, DS-002 cached summary also calls sanitizer, DS-003 one worker and bounded cache. Below, test stems in autobyteus-ts/tests are Still Valid (keep); use existing regression additions including IMP-01 red. Supplemental live checks are temporary because they spend credits, need a prior build or synthetic long history and duplicate the durable SDK assertions.

UC | Status | REQ / AC | Trigger and evidence needed
---|---|---|---
001 | Changed | 1,4 / 1,3,11 | Long input from turns, tools and attachments; anthropic-pinned-media-flow, read-file-media-continuation-flow, live 31 and built agent
002 | Changed | 1 / 2 | Single pixel/byte overflow; image-fitter, provider E/G
003 | Changed | 5 / 4 | Older failed history; working-context-snapshot-restore-flow, copied synthetic S2 and built restart
004 | Changed | 1 / 6 | llm-phase-summary-port 21 images (not a summary quality change)
005 | Passing through | 2 / 3 | Unchanged payload, pinned flow and live cache beyond image
006 | Passing through | 5 / 5 | Changed prefix, reasoning-refusal-recovery and live adaptive thinking
007 | Passing through | 3,7 / 9 | Provider isolation, supported-model-definitions, prompt-renderers, real original >3000
008 | Changed | 6 / 8 | Bad oversized payload/64 MP: image-fitter, media-input-sanitizer and assembler warning
009 | Passing through | 8 / 9 | llm-phase-* recovery/compaction, memory/pinned-media-history, built switch returns
010 | Passing through | 3,8 / 7 | Pinned path and hashes untouched, pinned flow through restore; no display code delta
011 | Passing through | 8 / 9 | Capability and 25 MiB gate precede fitting: media-input-sanitizer
012 | Changed | 10 / 12 | Wrong extension/URI: anthropic-prompt-renderer, sanitizer, real Claude
013 | Changed | 11 / 13 | HTML omitted, damaged readable JPEG retained, real Claude
Packaging | Changed | 9 / 10 | QR1..3 package/worker, cache cap, timing and no new native dependencies

Backend logic, provider API, worker lifecycle and package affected; mocked SDK cannot prove external acceptance, cache or built recovery. No client state, browser, shell API, auth, distributed coordination or storage transition (design and IR Not Affected); verify ordinary reader, no compatibility or legacy handling. Continue via API per AC-004; no UI journey needed. No add/update/removal planned. Unrelated gated DeepSeek/Gemini audio, remote clients and full suites out of scope.

## Project execution discovery and planned cases
/home/autobyteus/workspace/autobyteus-127, branch autobyteus-127-anthropic-many-image-limit 6f1049d9ad vs 5063272bc2. Root AGENTS.md, TESTING.md (only applicable), TEST-CATALOG.md, README.md, server README and server/web AGENTS.md, package.json scripts, core vitest.config.ts: Node 22, pnpm 10; clean env -i temporary HOME and TMPDIR for probes/E2E, read-only AUTOBYTEUS_TEST_VAULT via pnpm test-vault status before live, no user data. Check load, serialize. Lock and core package trigger fresh proof via .github/workflows/release-{desktop,server-docker}.yml. No release. No conflict.

ID | Scope per above | Kind and steps
---|---|---
API-01 | core, QR, guards | Reused IMP-01 red, 06/07/17 unaffected regression subsets (memory, compaction, other renderers, others, recovery; success bytes unchanged), 09 performance/deps (no success path change), 12,20..24 final gates & focus; git diff 0e43ee51ba..HEAD docs only
API-02 | 1..13 | Existing tests, affected callers since IR-001, catalog and gates incl ticket cycles on clean commit
API-03 | 9..11 | Server build and integration prepare; remaining others units, integration, scripts and harnesses; native-video-node is a phone fixture server not an assertion suite
API-04 | 9 | Existing built switch suites on throwaway roots incl restart and returns, scripted providers
API-05 | 10 | Fresh clone Linux arm64 frozen install, desktop build-only commands including packaged startup; other OS, signing and clean Docker image require runners, not claimed. AC-010 expressly accepts built host + no native addition.
API-06 | 1,3 | Live temporary S1 stuck-run-probe.ts, record counts, fitted payloads and cache
API-07 | 4 | Live S2 AB_ONLY_CONTINUE on copy of /tmp/ab127/stuck-pristine, pins read only
API-08 | 2,8,12,13 | Live temporary assembler + SDK E/G, mixed wrong names, damaged, HTML
API-09 | 9 | Live non-Claude request, compare original with wire
API-10 | 4,5,11 | Live built base then fix temporary journey: private launch credential, loopback readiness, send synthetic history, preserve thinking if possible, reproduce refusal, copy scratch state and Continue, inspect provider and turn outcomes; supplement thinking separately if necessary

Retain sanitized outputs, shut down children, remove scratch data. No founder run or personal files. Progress log required. No ambiguities or reroutes now; proceed.

API-03 adds isolated Voice Input route tests to diagnose the NAS-80 guard (FU-004). API-04 uses RS-09, MS-05 and SB-01..03; temporary sibling copies of standalone and switch-back tests add restart between save and return where absent per Rule 10, without changing production or existing assertions; tests of unrelated switch configuration excluded.

SR-005 25989f5b98 is documentation-only, unchanged behavior. API-03 revealed an additional affected importer under others: test-support/conversation-order using web Vitest/Nuxt and built core. Retain all three suites. Vite rejects the Worker expression at load, before any scenario. API-03V temporary transform diagnosis on built module (Vite plugin with exact dist versus URI held outside constructor in memory, no source changes). A real rerun of the suite on corrected code remains required. FU-005 concerns a separate removed import.

API-04 refinement: MS-05 requires the MS-01/02/03 shared run (source lines 249,400); replace the invalid isolated selection with runtime-switch-members-built-server.e2e.test.ts in order.

## Round 2
CRR-004 after IR-003, code e2c3b93e87. Compared 1dcff75e91..5ae20e14f3: only worker construction syntax changed outside ticket docs. Recheck API-03 build + conversation-order at review request; reuse unchanged others components including FU-004/005, API-02 regression and API-04 (no worker called by scripted non-Claude switches). Reuse IMP-28 for API-03V, IMP-30..36 for API-01 as updated worker/gate checks; refresh ticket cycles. Existing harness sufficient; add the missed selection rule in TESTING.md. Continue API-05..10 as planned, with current server rebuild and synthetic/test-vault data only.

SR-006 DEC-013 (handoff-evidence-decision-dec-013.md): API-09L replaces external inference with real OpenAI SDK over HTTP to loopback endpoint, original image hash compared server-side. External acceptance alone explicitly unverified. API-10 uses the S1 synthetic-history approach on a base-built node with real adaptive tool call and pinned media, then a real refused send and a second scratch node on the fix. No live compaction needed per TESTING.md.

### Refinements from live evidence (SR-007)
- User asked for live OpenAI in the **same Linux container**. No Mac test. Added the ticket-only opt-in `probes/openai-image-probe.mjs` (a6870f526d, reviewed by Solution Designer). DEC-013 loopback API-09L and external API-09A use the same assembler, synthetic 1440 × 3200 PNG and SDK, asserting bytes and response. The user supplied a private source for the test-vault CLI only; vault import authorized, no replacement of configured credentials. SR-007 closes the original external-acceptance uncertainty.
- The API-10 base restart strips retained thinking by design (RetainedReasoningPrefixBinding starts unbound), so it cannot prove AC-005. API-10K supplies the old model limits only for creating the retained prefix in the same process, then exercises the complete current built send/retry path with actual signed thinking and 21 images.
- API-10 audit: run_metadata.memoryDir and media URLs are absolute. The new server process answered but used the original scratch memory. Require API-10R: move that directory offline, point the old path at the independent copy, verify identical initial bytes, the stored Continue and its new assistant answer there, plus unchanged pins.
- Production tests remain those reviewed at CRR-004. TESTING.md selection rule at 6c8ca14ac4 closes the Vite stage gap; no new permanent suites, assertions removed or legacy paths. Request proportional review of cumulative tests and the added probe.
