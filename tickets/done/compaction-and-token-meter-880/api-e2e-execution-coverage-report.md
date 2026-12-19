# API/E2E execution coverage — autobyteus-880
Round 1 · SR-007 / IR-003 · Medium / Low · direct route.
## Tested builds and environments
E1: 8f44d66295 (ticket-only since 4c7f044695 and implementation handoff fff11fbfbf), assigned worktree root on Darwin arm64, Node 22.23.1 / pnpm 10.28.2. E0: retained checks, same host, commits below. No provider keys or live gates. Commands from root, receipt headers give full arguments. Files relative to evidence/.
## Cases
|ID|Criteria and boundary|Command / steps|Environment|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|---|
|API-01|001–005 native loop, executor, log, card, scope|Reused commands per implementation-handoff §Checks Run and corresponding receipt headers. CRR-001 A: core vitest run tests/unit/{memory,agent} tests/integration/{agent,memory}.|E0|Pass|IMP-01-probes-before.txt → IMP-06-probes-after.txt native 30281 rows (16a4ea661c → 5921a2f815); IMP-02-native.txt (d042e86f25, 117 tests, history replaced by IMP-14-long-history.txt, 391f5440c9, 7 tests); CRR-001-checks.txt A (851c7582d7, 1123 pass, 26 skips not counted); IMP-11-preview.txt failure row only (391f5440c9); IMP-19…27 txt (4c7f044695) retained path identity, typechecks 0 prod, IMP-23-failure-card.txt 5 passed, all project gates.|Compared 391f5440c9 native src/tests with HEAD, no delta; d042e86f25 differs only in superseded history test; 4c7f044695→HEAD ticket only. No credit for superseded work.|
|API-02|001–004 project|pnpm check:module-cycles --ticket; node --test script units; core Vitest others|E1|Pass|API-02-guards.txt: no finding, 116 and 4 passed|8f44d66295 vs origin/personal 90da83f64f, no warning|
|API-03|003,005 native agent loop|Temporary sibling of agent-loop-event-sequence, malformed final heading script; Vitest -t API880 (exact generator in receipt)|E1|Pass|API-03-native.txt: 5 warnings (2 cached + 3 transcript), diagnostic equals error_message, 7,590 tokens|Single failed operation, no early request; 42 filtered|
|API-04|001–005 server|pnpm -C autobyteus-server-ts build; focused Vitest (others, native factory/converter and compaction)|E1|Pass|API-04-server.txt: bootstrap smoke, 190 + 8 passed, queued B and hold|Native server consumer after rollback. NAS-80 missing from tests: CRR-001-checks.txt F, F-003 out of scope (excluded); codegen reused IMP-24.|
|API-05|003 server serialization → web|node --input-type=module with API-03 capture; Vitest Nuxt temporary sibling; web others + compaction consumers|E1|Pass|API-05-web.txt: 3 frames; 1 + 83 + 1 passed; live row counts 0 → 1 → 1 and exact 7,590 diagnostic|Post-feed mount warned of missing route in a sibling; live variant with router did not. No network claim.|
|API-06a|004 additional historical collaboration fixture|pnpm test:native-input-history --maxWorkers=1|E1|Fail (out of scope)|API-06a-input.txt: no tests collected; exact missing import, two deletions on base, no_diff_exit=0.|F-005, autobyteus-827, sent. No credit; held input and retry proven independently in current paths.|
|API-06b|002–004 feed regression|pnpm test:conversation-order --maxWorkers=1 after server build|E1|Pass|API-06b-order.txt: 85 passed in 3 files.|Synthetic view ordering only. Harness emits empty-fixture manifest and Vue injection warnings; not used for retry text.|

## Acceptance-Criteria Proof
All five in scope are treated as critical. The AC numbers in inherited test names belong to those tests' original tickets, not this mapping.

|AC|Case IDs|Result|What was observed|
|---|---|---|---|
|001|API-01|Proven|IMP-01/06: 699,687 prompt, scale 1.594–1.636; two former target failures now compact to 308,477 / 309,226; large case 303,938. IMP-14 checks full summary retained for 1,500 / 12,000 / 60,000-character results; 986,002-character summary shrinks even while above trigger and suppresses repeat. IMP-02 validator covers one-token reduction vs equal and larger for both plan shapes; no_recent still counts overhead. IMP-14 failure 877,587 vs 687,698 leaves history equal.|
|002|API-01|Proven|IMP-02 agent-loop-event-sequence, “rearms across three” at ratios 0.8 and 0.2. Script measures actual request at 1.6×; three requested/started/completed sequences, summary calls equal completions, every parent and summary request structurally checked, context below trigger with latest user text, recent tool ID and summary.|
|003|API-01/03/04/05|Proven|IMP-14: not at 769,426, at 769,427 retry succeeds below trigger; persistent failure instead advances to 839,167 and 871,744. IMP-23 checks in-feed copy. API-03: 7,000 → 7,590, continues, no retry at 7,100; diagnostic equals failed event. API-05 follows the same operation through three frames and one mounted row, exact message. API-04c after-final queue progresses.|
|004|API-01/04|Proven|IMP-14: four calls, one at each size including cap, recovery asks for a message. IMP-02 “compaction_blocked, then the retry runs the held turn”. API-04c held A, queued B, user admission once, no duplicate; stop/shutdown tested. Not inferred from API-06a.|
|005 / QR-001|API-01/03|Proven|IMP-14: warning excludes tool and reply markers on repaired reply. API-03: missing final heading on every attempt, two cached then three transcript; each warning has only metadata, invalid_summary and fixed nine-heading check. No private markers. The parser interpolates only a validated fixed heading or heading count.|
|011|Delivery only|Not yet verified|Beta after merge and release gates, not an API/E2E criterion. No publication here.|

No user-only checks. AC-006…010 removed, not skipped. No migration or upgrade check applicable: no schema, storage, server, transport or UI source change (IMP-19/25). The retry episode is in memory. Removed target and partial refusal codes and former episode fields have no active path. No new compatibility layer.

## Validation Confidence Scorecard
Scores apply only to SR-007 software acceptance. Mean of seven: **95.7%** (670/7), no change after repository decision.

|Category|Post-repository|Final|Evidence, limitations and potential improvement|
|---|---:|---:|---|
|Requirement and acceptance-criteria proof|100%|100%|API-01/03/04/05 directly cover every prescribed observable; no missing outcome.|
|Changed-boundary execution directness|100%|100%|Real validator, gate, coordinator, summarizer, executor and reporter through the loop; no changed path replaced.|
|Cross-boundary integration realism|95%|95%|API-03/05 actual captured notifier payload through production codecs and mounted monitor. No live socket; text, not socket behavior, changed.|
|Environment and fixture fidelity|95%|95%|Rebuilt Node 22 server, actual synthetic agent histories, calibration and tool calls. R-001: provider sizes can differ; measured suppression covered, no provider prediction.|
|Failure, lifecycle and recovery|95%|95%|API-01/03/04 invalid, no-progress, growth, cancellation, holds, queue and retry. A single end-to-end hard-cap journey would combine separately proven steps.|
|User surface|95%|95%|API-05 parser/Pinia/DOM with router plus IMP-23 and IMP-11 narrow row. Browser pixels not remeasured post-removal. No Electron behavior change.|
|Durable regression quality|90%|90%|Strong retained boundary and integration tests. Cross-package message replay is temporary; the unrelated F-005 harness cannot test historical collaboration hydration. A maintained current replay would close this gap.|

## Broader Validation Decision
**Not Required.** API-03/05 close the wording gap without launching a desktop instance. The existing card simply displays the same status field, and the actual scripted loop produces the message. No platform, phone, lifecycle, socket or API behavior changed. No provider, device or packaging claim. TESTING.md allows deterministic compaction; no live provider call, CLI, substituted user model, traces, credential or user data needed. U-001 (why historical replies failed) remains outside scope. Fresh clone not triggered on the final diff. Delivery owns release checks.

## Coverage changes, fixtures and cleanup
No durable tests added, updated or removed by API/E2E. IR-003 coverage paths retained as listed in the investigation. Temporary copies used the project's scripted LLM and Nuxt fixtures; API-03 and API-05 contain their generators and synthetic observations. No production edits. The script's OPENAI label is fixture metadata, not network access. Only the test server's private Vitest SQLite setup ran. One worker for focused Vitest runs; clean environment allowlist used the invoking PATH, disposable HOME/TMPDIR and pnpm's Corepack cache. No background service. Test siblings removed; temporary SDK artifacts excluded from git. Logs under /tmp/api880/02a…06b on the validation host are transient; receipts contain the relevant excerpts.
Build outputs absent at entry (server and both SDK dists) removed after tests, as were the test HOME and TMPDIR. Ordinary pre-existing worktree build caches remain. Rebuild before any further cross-package tests.

## Latest authoritative result
**Pass, 95.7% on AC-001…005.** This is not a green whole-suite claim. F-005 and F-003 remain unrelated base issues. No in-scope failure or evidence decision pending. Test review **Not Required — direct low-risk route**. Delivery next; integrated cycle check and release-guide verification still required.
