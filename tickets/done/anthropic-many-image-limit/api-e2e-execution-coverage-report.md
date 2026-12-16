# API/E2E execution coverage report
Round 2 (API-REV-002, api-e2e-revision-record.md), CRR-004 after API-REV-001 Fail; no merge. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. Medium / High reviewed → Code Review. No change to the permanent test suites. Added one ticket probe. **Pass: 96.4%, all 13 ACs proven.**
Evidence: /home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/evidence/
ENV-1 = worktree 6f1049d9ad, Linux aarch64 Node 22.23.5 pnpm 10.28.2; root unless noted. ENV-0 = base 2b08eca3a0 (design docs and probes, runtime 5063272bc2). ENV-2 = 5ae20e14f3, code e2c3b93e87 on same host. Commands in evidence headers. Later commits through SR-007 (5283dbfdf0) change only docs and the ticket probe; ENV-2 denotes the reviewed runtime.


## Round 2 repository gate
API-03's initial rebuild collided with the test-vault CLI's own prebuild (it cleans autobyteus-ts/dist before tsc; API-03-recheck.log). I serialized the build by using that CLI as the rebuild. The clean harness run and the independent fresh-start build are the relevant results. Earlier API-03 also caught two unrelated base failures:
- **FU-004 / autobyteus-854:** node-access-boundaries.test.ts, “names every scenario of the contract's table”, misses NAS-80 because the title is NAS-79/80. Known failure on base 5063272bc2 with identical scanned inputs (evidence/API-03.log). Seven route tests pass.
- **FU-005 / autobyteus-827:** native-input-history imports a missing child-hydration module, also missing on 5063272bc2. See API-03.log for both. Both sent through Solution Designer. No fix or recheck of either; not counted as passes.

**Broader validation Required**: direct provider acceptance, caching, retained thinking, repeat on restart and built continuation are not established by mocks. Use clean-environment API and lifecycle probes, not a browser: no UI change, AC-004 allows API. DEC-013 (SR-006) authorizes loopback OpenAI transport and accepts only external non-Claude inference as unverified. This interim scope was later closed by API-09A / SR-007. No user-only checks. Post-repository scores, mean 76.4% (535/7): requirements 65 (unit ACs plus packaging only), directness 90 (worker demonstrated, real client pending), realism 65 (SDK and model doubles), environment 90 (host and packages, no actual provider yet), recovery 75 (synthetic only), user surface 55 (real switches, no built Continue), durable 95 (regression and restored Vite harness). Below gate.

## Cases
Case | AC | Steps | Env | Result | Evidence | Look for / notes
---|---|---|---|---|---|---
API-01 | 1..10,12,13 (repository parts) | Reused per plan; see implementation-handoff.md Checks Run | 1 | Pass | IMP-01,06,07,09,12,20..24 | Red baseline; successful paths and guards unchanged; IR-002 reran exact warning and pin assertions, 39 pass; skip ≠ pass
API-02 | 1..9,12,13 | Core callers since CR-001; pnpm check:module-cycles --ticket cdd8c92b0b | 1 | Pass | API-02.log | 215 passed, 2 LM Studio skipped, no new pairs or warnings
API-03 | project; 9..11 setup | Build, integration prep, others and voice route diagnostics (excerpt) | 1 | Fail | API-03.log | Server smoke twice, 116 script pass. Server 161 passed / 1 failure (FU-004, autobyteus-854); 7 actual voice tests pass. Web 18 pass; native input fails at import (FU-005, autobyteus-827); conversation-order FAIL: Vite rejects the new dynamic Worker URL (3 suites, no tests). Resolved in IR-003.
API-04 | 9 | Scripted AGY + LM Studio endpoints, built server, temporary restart variants | 1 | Pass | API-04.log | RS-09 + SB-01..03 pass with restart; isolated MS-05 got null workerDir due to skipping MS-01..03 setup; complete MS file 5 passed including MS-05.
API-03V | 9,10 importer | Worker plugin A/B; exact script in evidence | 1 | Fail | API-03V.log | Built constructor rejected. Same URL assigned separately in memory: no worker plugin rejection (diagnostic only).
API-09 | 9 | Live OpenAI / Gemini preflight | 2 | Not Tested | API-09.log | Vault ready, only Anthropic configured; initially missing. Superseded by API-09A.
API-03 | 9,10 importer | IR-003 rebuild; conversation-order and ticket cycles (HEAD 8da1ae518e, docs only since 5ae20e14f3) | 2 | Pass | API-03-recheck.log | 85 passed, 3 files, no new pairs; resolves API-F01, not the two unrelated base failures.
API-03V | 9,10 importer | Reused IMP-28 (final code) | 2 | Pass | IMP-28-vite.log | 3 OK, same code
API-01 | 1..3,6..10,13 | Reused IMP-30..36 (implementation handoff; final code) | 2 | Pass | IMP-30..36 | 27 worker tests, package on Node 22/24, 31 packages no .node; typechecks and guards.
API-05 | 10 | Fresh checkout through packaged server startup, build only | 2 | Pass | API-05.log | Linux arm64 verified AppImage, no publication; 84/84 packaging units.
API-06 | 1,3 | S1 synthetic 31 images, real provider and second send | 2 | Pass | API-06.log, API-06-probe.txt | Claude twice 200; identical image digest, reads 124154 cached tokens.
API-07 | 3,4 | S2 restored copy of base stuck-pristine | 2 | Pass | API-07.log, API-06-probe.txt | Claude 200, first 30 images incl hashes same as S1 after restart.
API-08 | 2,3,8,12,13 | Assembler + SDK E, G and mixed unreadable & wrong MIME | 2 | Pass | API-08.log, API-08-probe.txt | 3x HTTP 200; dimensions, SHA, two invalid warnings.
API-09L | 9 | Loopback transport (DEC-013) | 2 | Pass | API-09L.log | One Responses POST; original, SDK and HTTP receiver SHA256 identical.
API-10 | 4,7,10,11 | Base GQL + WS live 3, seed 18, real refusal, copied snapshot to fix, Continue | 0→2 | Pass | API-10.log, API-10-probe.txt | Base 400. Fix 200, max 2576, 11 chars with marker; absolute paths used stopped base memory, not copy (see 10R). Thinking stripped on restore: see API-10K.
API-09A | 9 | Live OpenAI in Linux container via user-authorized test vault | 2 | Pass | API-09A.log | Exactly 1 request. HTTP 200, 2 answer chars, identical original and wire SHA-256.
API-10K | 5 | In-process upgrade fixture: 3 full-size images + live adaptive tool cycle; 18 new images | 2 | Pass | API-10K.log, API-10K-probe.txt | Real 400 thinking prefix mismatch with 1 kept block; exactly 1 retry, identical 21 image digest, kept=0, 200, TURN_COMPLETED.
API-10R | 4,7,11 | Offline original, map original memoryDir to identical isolated copy, Continue from built fix | 2 | Pass | API-10R.log | Only copy online. Same pin and path digests before/after, persisted assistant CAMPAIGN-OK after Continue.
API-05X | 10 (outside host proof) | Other platforms, production signing/notarization and Docker image stages | 2 | Not Tested | API-05X.log | Only Linux aarch64 available; no Docker, OS runners or release signing. Not a release.

## Acceptance-Criteria Proof
All critical, all **Proven**. Case numbers refer to API rows above. IMP evidence names and exact test runs: implementation-handoff.md, Checks Run. The two base-red fixtures are `stuck-run-probe-base-red.json` and `stuck-run-restore-continue-base-red.json`.

AC | Cases | Direct proof
---|---|---
001 | 01 (IMP-01,30), 06 | Previously paths sent unprepared. S1: 31 images incl 5 over 3000 px; both 200, max side 2576, max base64 39,476, each axis within 1 px, PNG MIME.
002 | 01,08 | E 8001×200 → 2576×64; G 11,565,884 base64 bytes → 2,763,228. Both accepted.
003 | 01,06,07,08 | Mixed three original hashes preserved. S1 immutable wire digest; 124154 input tokens created then read. All 30 earlier image objects incl hashes identical on new process S2.
004 | 07,10,10R | Base synthetic S2 red, copied S2 30-image Continue green. Built scratch base 400 image_dimensions_too_large, independent copy on built fix 200; restored run ID, WS turn and persisted assistant answer on copy.
005 | 01,02,10K | Live adaptive Claude tool use with 3 full images; next 21-image turn includes signed thinking. Real binding 400, removed once, 200 on only retry, identical fitted image digest, no failed turn.
006 | 01 (IMP-05,20,30) | llm-phase-summary-port 21-image cached-summary body passes with fake LLM. No summary quality claim.
007 | 01 (IMP-30),10R | Pinned replay plus 21 files with names matching content SHA-256; same URL and pin digests before/after, no extra files.
008 | 01 (IMP-20,30),08 | Damaged oversized PNG with intact header omitted. Unit diagnostic and mixed send: two omissions, two invalid warnings, three accepted images.
009 | 01,02,03,04,09L,09A | Recovery/renderer/assembler/switch regression and importer recheck. OpenAI Responses loopback and **real** gpt-5.4-mini, HTTP 200, original 1440×3200 SHA-256 ac9599f6… identical on wire. DEC-013 closed by SR-007, no accepted unverified scope left.
010 | 01 (IMP-33),03,05,10R | Built worker reduces live on Linux arm64; fresh AppImage verified and packaged startup passed. Deployed runtime Node 22/24, same digests, 31 dependency packages, no .node addition. This is the host + no native dependency alternative, not a cross-OS claim.
011 | 10,10R | Native built agent, 21 synthetic images including 3 originally over 3000 px. Same failed run answers CAMPAIGN-OK on Continue; TURN_COMPLETED and persisted on copy.
012 | 01,02,08 | Inline, remote and suffix coverage in core. Mixed real send: JPEG named PNG and vice versa, observed MIME matches bytes, 200.
013 | 01,08 | HTML omitted; readable damaged JPEG unchanged, one invalid diagnostic per omission, live 200.

## Environment and interpretation
- Linux arm64. cl = env -i PATH inherited (pnpm shim /tmp/pnpmbin) HOME=/tmp/api127/home TMPDIR=/tmp COREPACK_HOME=/root/.cache/node/corepack. live adds AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault. A=/tmp/api127, T=ticket folder. API-02 Vitest cwd autobyteus-ts. Fresh clone 6c8ca14ac4 with caches, empty outputs and frozen install; build-only trust, non-root package units, Go 1.27.4. No production signing. Private full build logs in /tmp/api127/{02,03,03b,04,04b,05,05b,buildbase}; excerpts committed.
- Synthetic inputs only. API-06-probe.txt includes the fetch observer used also for 08/10: SDK JSON image descriptors and response status/cache fields, never headers; no provider substitution. API-07 uses AB_ONLY_CONTINUE=1 on a copy of the pre-fix probe's stuck-pristine state. API-08 uses E/G and mislabel/unreadable synthetic fixtures from the original probes and the first 55 bytes of E. API-09L loopback uses synthetic auth, while 09A uses the same Linux test vault as Claude after the user authorized CLI import. No credential in evidence. No Mac test.
- API-10 uses the repository's built server harness, loopback owner auth, GraphQL create/history and WS SEND_MESSAGE. Eighteen additional historical turns were seeded through the base MemoryManager after an actual tool cycle. The base emitted TURN_FAILED and a completion envelope; actual failure is the wire 400 and no reply. HISTORY.recoveredAnswer merely searches all frames including user text; do **not** count it as evidence of response. API-10R verifies the actual assistant role and content in the resulting independent copy. Its original scratch memory was offline and path alias temporary; no rewriting stored data for the test.
- Restart removes prefix-bound thinking on first bind, so API-10K exercises a distinct in-memory condition. For the initial tool turn only a test preload gives the assembler the old model facts (no send limits). The hook removes itself before the measured assembly; real SDK, native tool cycle, refusal and retry throughout. No code change to the server or provider response. API-10K-probe.txt gives the exact delta against API-10-probe.txt.
- No migration, legacy compatibility or persisted-format change. No user history or app data. Test nodes, workers and loopback stopped. Removed test roots, temporary import source, build-only trust, fresh clones, fixture data, temporary switch test files and generated untracked outputs. User-authorized OpenAI configuration remains in the container test vault; existing Anthropic configuration retained. No release.

## Validation confidence scorecard
Category | Post-repository | Final | Support, uncertainty, improvement
---|---|---|---
Requirements | 65% | 100% | Direct proof above for all 13, no missing scenario
Boundary directness | 90% | 100% | Observed actual SDK payloads and built worker, no changed send boundary bypassed
Integration realism | 65% | 95% | Both external providers and native WS. Historical seed and old model facts are controlled; a long fully organic tool run could supplement
Environment & fixtures | 90% | 90% | Real test vault, deployed server and fresh Linux ARM64 build; other OS and clean image require platform jobs
Failure & recovery | 75% | 100% | Real size and binding failures, restore, one retry, invalid omissions, cache read, unchanged pins verified
User surface | 55% | 95% | Real API Continue, stored answer and native agent. UI unchanged; optional visual check adds only shell evidence
Durable regression | 95% | 95% | Red/green, post-fix worker tests, importer harness rule. External tests intentionally gated/manual; automate only with cost approval

Final 675/7 = **96.4%**. Broader validation Required and completed. No applicable score below 90%, no user-only checks or unresolved material validation risk. The observed one-time cache restart/retained thinking retry remain possible. Linux arm64 only, EXIF orientation, oversized GIF first frame, and cold-worker latency including Stop remain as reviewed (R-001..006). API-05X cannot be inferred from local proof.

**Pass**, Medium / High. Request proportional test-code review by Code Reviewer of the cumulative implementation tests, TESTING.md selection rule (6c8ca14ac4) and ticket-only probe probes/openai-image-probe.mjs (a6870f526d, both modes). No additional permanent test suite edits or removals. No release.
