# API/E2E Execution Coverage Report

## Round

Initial, CRR-001 → API-REV-001. Plan api-e2e-coverage-investigation.md, progress api-e2e-test-progress.md. No prior round or intervening merge.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1003-application-page-language/tickets/in-progress/autobyteus-1003-application-page-language/evidence

## Routing Classification

Medium / High, Reviewed → Code Review. Proportional test review Required.

## Tested Builds And Environments

W: f95e8ea288, macOS ARM64, Node 22.23.1 / pnpm 10.28.2. D = /private/tmp/e2e1003.6zfvpq, scratch. Clean = env -i PATH="$PATH" HOME=<private resolved scratch home> TMPDIR="$TMPDIR", PLAYWRIGHT_BROWSERS_PATH=<cache> where needed.

W continued: SR-002 b35e6d456e (delivery owns branch CI), 249764f159 (test-only browser probes), SR-003 0a64bba599 and SR-004 137d710df3 (ticket docs only; user keeps design). git diff since implementation: no change to product or to tests reused. Detail of scripts and article is in implementation-handoff.md Checks Run. Reused catalog/graph/hygiene repeated after new probe files as API-02. Web/server typechecks read no new TS, desktop runs the web gate again on the fresh clone.

F: separate depth-1 git clone --no-local copies; head 137d710df3. No built SDK or generated files carried in. Frozen install with shared dependency caches, private HOME, reduced concurrency, nice -n 19, Apple signing discovery off. Local branch-mode verification, no version computation against tags; no publication.

### Post-repository gate

Required: browser and isolated desktop journeys. Scores (simple mean) requirements 60, directness 75, realism 65, environment 75, lifecycle 95, surface 50, durable 90 = 72.9%. Host and SDK proven separately including gating and refusal, no actual pairing or switch through installed sender yet. P4/P5 directly cover the final SDK with navigator; NL-10/03 supply first and every render, request deltas, kept input; production MSP distinguishes an explicit preference from the browser; fresh Electron plus independently bundled 0.9.1 checks an actual older consumer. All local, no paid or private service.

Heavy runs serialized and ordered by load. At this gate Mac packaging and production phone stack were pending. SR-005 DEC-009 superseded the initial load restriction; the remaining heavy runs completed one at a time (uptime in excerpts), with no criteria waived.

## Cases

|Case|UC or AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|R1|catalog|repository|IMP-01|-|Pass|-|-|Unchanged inputs; see Round|
|R2|quality|repository|IMP-02|-|Pass|-|-|Unchanged inputs; see Round|
|R3|contract AC-001,005–007|repository|IMP-03|-|Pass|-|-|Unchanged inputs; see Round|
|R4|startup AC-001,002,004,006|repository|IMP-04|-|Pass|-|-|Unchanged inputs; see Round|
|R5|host AC-001–003,005,007|repository|IMP-05|-|Pass|-|-|Unchanged inputs; see Round|
|R6|guards|repository|IMP-06|-|Pass|-|-|Unchanged inputs; see Round|
|R7|architecture|repository|IMP-07|-|Pass|-|-|Unchanged inputs; see Round|
|R8|preview AC-001,002,005|repository|IMP-08|-|Pass|-|-|Unchanged inputs; see Round|
|R9|web types|repository|IMP-09|-|Pass|-|-|Unchanged inputs; see Round|
|R10|guide AC-008|repository|IMP-10|-|Pass|-|-|Unchanged inputs; see Round|
|R11|wire AC-005,007|repository|IMP-11|-|Pass|-|-|Unchanged inputs; see Round|
|R12|tracked dist|repository|IMP-12|-|Pass|-|-|Unchanged inputs; see Round|
|R13|module cycles|repository|IMP-13|-|Pass|-|-|Unchanged inputs; see Round|
|R14|server types|repository|IMP-14|-|Pass|-|-|Unchanged inputs; see Round|
|API-01|all|CI|github-integration/scripts/check-access.sh|W|Not Tested|API-01-access.txt|No GitHub access|No agent GitHub integration; no push or alternate credentials. SR-002 DEC-006: delivery must record passed verify run and commit before merge.|
|API-02|all|others|Exact commands in excerpt, including all 34 selected server paths|W through 0a64bba599|Pass|API-02-others.txt|116,4,18,149,2,85 passed; no new reciprocal folder pair|R7 covers four more files. Native video readiness in API-05. No cycle warnings.|
|API-03|UC-001–006|SDK|release-application-sdk.yml verify local commands in excerpt, packed and npm dry runs|F|Pass|API-03-sdk.txt|11 twice; 34/120/14/129/13; four starter runs and four dry runs|Corepack outside the repo initially selected 12 for the installed pnpm. Corrected PATH to actual workflow pnpm 10.28.2; only packed step retried.|
|API-06|UC-004 AC-004|navigator|P4/P5 (commands and deltas in excerpt)|137d710df3 Clean Chromium|Pass|API-06-browser.txt|2/2; both zh-CN including browser|Silent host and same-origin bootstrap on loopback; no CLI tested.|
|API-10|AC-003|phone|pnpm -C autobyteus-web test:nuxt tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts --run --maxWorkers=1|137d710df3 Clean|Pass|API-10-phone-ids.txt|5 passed|Added after examining phone case registry; not phone behavior proof.|
|API-04|UC-001/002/005|desktop fresh|Fresh frozen install, Mac ARM64 job incl. both Prisma checks and three terminal checks per excerpt|F|Pass|API-04-mac.txt, API-04-load.txt|Finished ARM64 checks; ok: node-pty spawn probe|Unsigned, no publishing. Digests/other runner platforms out of scope. Load per DEC-009.|
|API-05|AC-003|production bundle + others|Clean build and helper command in excerpt|6f53ebd4ee|Pass|API-05-mobile.txt|no demo code; GET /info status 200; child exit 0|Readiness only for helper, not native playback.|
|API-07|UC-001–003,006 AC-001,002,007|built node + Nuxt|Clean pnpm -C autobyteus-web test:e2e:application-name-language -- --output-dir=$D/nl --browser-executable=<Google Chrome>|6f53ebd4ee Chrome 159 1440×900 en-US|Pass|API-07-web.txt; API-07-NL-{10-entered-zh,03-entered-zh-CN,03-entered-en}.png|first 你的花圃; Garden Planner; sameLoad true, request counts unchanged|15/15, no unexpected errors. Observation while hidden and after return.|
|API-08|UC-001 AC-003|paired /mobile|Clean pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1003-1,MSP-1001-1 --output-dir=$D/phone|6f53ebd4ee Chrome 390×844, touch|Pass|API-08-phone.txt; API-08-first.png|MSP-1003-1 en-US vs zh-CN single render; 0 unknown errors|MSP-1001-1 remains passing with common setup. Local preference zh-CN, browser en-US.|
|API-09|UC-001/002/005/006 AC-001,002,005,007|packaged Mac|Two isolated-app launches; GraphQL import by local path; Settings Chinese, Enter, type, Settings English, inspect hidden frame, return via row, edit|F Electron 42.11.16|Pass|API-09-desktop.txt, API-09-method.txt; API-09-{first,after}-{earlier,current}.png|SDK earlier 0.9.1: My notebook; current heading 你的花圃 then Your beds. Both additional page requests 0|Each remained editable. No browser errors. Isolated-app stop used forced shutdown and released both ports and root in each case.|
## Compatibility / Legacy Scope Check

No legacy branch, handshake or schema change in design or implementation. The event is the single source at both start and switch (DEC-008). The browser is the standalone source. An older separately built consumer tests the normal wire contract; no compatibility-only durable test or legacy bundle added. No data transition.

## Durable Coverage Changed In The Codebase

Review requested for 249764f159, relative to autobyteus-web/tests/e2e/:
- API-07 app-pages/application-name-language-probe.mjs updated: check the whole render sequence and the hidden and returned states while retaining the load ID, draft, list and page request controls.
- API-07/08 helpers/bilingual-application-page.mjs added: genuine SDK consumer; records the heading on each draw and keeps the original input.
- API-08 phone/mobile-applications-1001-cases.mjs updated: separate MSP-1003-1 with a different browser and host locale, shared package and phone setup. phone/mobile-shell-probe.mjs lists the new case. No moves or removals.

## Dependencies Mocked Or Emulated

No provider or production credentials. Scripted AGY for application readiness, not inference. Probe-owned fixtures (manifest and page; test listing and certificate for the web probe) replace real applications. API-06 uses the standalone response shape on a loopback server and a silent host, not a released CLI. The SDK and browser are real. Phone is production web in mobile Chrome, not a claim about native wrapper behavior. SDK workflow publish-step tests use local registry, then dry runs; no npm write, signing or provenance.

## Acceptance-Criteria Proof

|AC (all critical)|Cases|Result and observations|
|---|---|---|
|001|R3–5, API-07,09|Proven. Initial NL-10 history contains only zh-CN / 你的花圃 in an en-US browser. NL-03 begins with en / Your beds. Packaged current page agrees. SDK startup text is not an application render.|
|002|R4,5, API-07,09|Proven. Host ordering, early gate, repeated value and unmount covered. NL-03 kept and returned histories en → zh-CN → en; unchanged “kept through the switch” and load ID, page requests 2 → 2, list reads 1 → 1.|
|003|R5, API-05,08|Proven. MSP-1003-1 pairs via Phone Access, opens the production application view and sees a single zh-CN render despite navigator en-US. English Applications bar is not the application page.|
|004|R4, API-06|Proven. P5 standalone navigator and startup tag match zh-CN; P4 same when host gives no suggestion.|
|005|R3,8,11, API-09|Proven. Actual published SDK 0.9.1 bundled alone, installed on fresh embedded node. Starts while shell is Chinese. My notebook and draft survive switch to English; input accepts a second edit, no further page requests.|
|006|R3,4|Proven. IMP-04-frontend.txt tests 61–64: stop individual callbacks, dispose startup, no remaining listener, wrong sender, origin, application, launch and shape ignored; accepts other tags.|
|007|R5, API-07,08,09|Proven. Chinese shell 花园规划, start data Garden Planner on desktop and phone, not a substituted shown name.|
|008|R10, guide read at 137d710df3|Proven for assigned checks: API example compiled, values, subscription, browser, earlier releases and untranslated parts documented. **Open for delivery** per SR-003 DEC-007: explicit application ownership / optional suggestion sentence is not yet in the guide. Not counted as present.|

## Validation Confidence Scorecard

|Category|After repository|Final|Evidence, limits and possible improvements|
|---|---:|---:|---|
|Requirement proof|60%|98%|All executable outcomes direct, including earlier independent consumer; see AC table. Verify remaining delivery wording after docs sync.|
|Boundary directness|75%|100%|R3–5 and API-06–09 exercise both real SDK providers, actual sender, ordering and teardown at their owning boundaries.|
|Integration realism|65%|98%|API-07–09 use actual nodes, packaged app and pairing. Standalone HTTP bootstrap fixture in API-06; an extracted engine could extend that check.|
|Environment and identity|75%|95%|API-03–09 frozen installs, true launches, separate identities, phone/browser mismatch. Actual phone hardware and runner differ; no native changes.|
|Failure, edge and lifecycle|95%|96%|R3–5 strict message refusal, late/early delivery, stop and disposal, API-06 silent host and API-07 hidden page. Browser-level teardown instrumentation optional.|
|User surfaces|50%|98%|API-07–09 rich state, request counts and screenshots; not asserting layout or testing every OS. A second OS could strengthen portability.|
|Durable coverage|90%|96%|R3–5 plus API-07/08 render histories and case registry API-10. Published package check intentionally temporary; repeat before a future protocol change.|

Mean: 72.9% → **97.3%** (681/7). All categories ≥90%, overall ≥95%; direct evidence for all assigned critical checks, no user-only checks or accepted unverified risks. No material runtime uncertainty.

## Broader Validation Decision and Desktop Application Validation

Required and completed: browser + project desktop. API-07 proved real sender and hidden update, API-08 paired production shell. API-09 used the fresh Mac arm64 package and own embedded node, with one application per isolated instance. Playwright CDP attached before Enter. No interaction with the installed application. Other OS installers and the credentialed release pipeline were not subjects of this test. Browser Chrome 159, Electron 42.11.16. API-04,05,07,08,09 load samples at heavy starts 21.67, 38.68 (helper 40.48), 27.26, 38.98, 29.71 and 25.62 respectively. Serial, reduced concurrency, no induced load. DEC-009.

## Temporary Methods and Cleanup

- All built-node harnesses used private roots, test credentials, loopback and invented data. API-05 helper exit 0. API-06 browser and fixture closed; API-07 both owned children terminated and root removed; API-08 frontend exited, servers left 0 and root removed.
- API-09 isolated-app stop by each ID reported forced termination, both ports released and data root removed; neither ID remained on list. No assertion about graceful shutdown. D removed, including fresh clones, helper secret, temporary drivers, npm installs, browser state, private homes and raw build logs. Kept only safe excerpts and screenshots. Removed generated untracked application package dist directories created here. Ordinary ignored build outputs stay local to the ticket worktree.
- No real model, signing, notarization, registry publication, other OS build, native device or GitHub run claimed.

## Latest Authoritative Result

**Pass for API/E2E — 97.3%.** API-REV-001, Medium / High. All planned local tests passed. No failure-origin review. Request proportional test-code review by /code_reviewer. Delivery must address both items below; this is not approval to merge.
1. AC-008 DEC-007: add explicit suggestion and application ownership wording after the first paragraph of “Your page in the user's language” per handoff.md, then verify the final guide.
2. API-01 Not Tested here per DEC-006 (requested 2026-12-29): after Secret Gate, delivery pushes ticket branch only, no tag, confirms SDK verify passed on the final branch commit, records run ID and commit. No passed run, no merge. No release. DEC-009 (requested 2026-12-29) resolved local machine capacity without dropping checks.
