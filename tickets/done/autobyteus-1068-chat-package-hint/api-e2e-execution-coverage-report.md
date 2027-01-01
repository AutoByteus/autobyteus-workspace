# API/E2E Execution Coverage Report

## Round / routing classification

Initial API-REV-001 (api-e2e-revision-record.md), IR-001, SR-005. Plan api-e2e-coverage-investigation.md; log api-e2e-test-progress.md. No prior result or merge. Direct Low-Risk, Small / Low → Delivery on pass; proportional test-code review Not Required — direct low-risk route. User requests a new beta after merge per RELEASE.md.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint/tickets/in-progress/autobyteus-1068-chat-package-hint/evidence

## Tested Builds And Environments

Darwin arm64, Node 22.23.1 / pnpm 10.28.2, worktree root unless noted. See case headers for exact commits. A = installed workspace; B = isolated Chrome, clean env, built worktree node or fixture as identified. Commands and dates in same-ID evidence files.

## Cases

|ID|UC/AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–006/all|web specs and gates|IMP-07,09,10,11,12,14,15 as scoped in plan|—|Pass|—|—|No newer applicable changes; 10 replaces 09 hint + catalog. Both typechecks at baseline, no new production errors.|
|API-02|all|others|node --test scripts, core/server vitest paths, pnpm test:native-input-history and test:conversation-order (commands in headers)|A|Pass|API-02a,b,c,d.txt|116+4, 101, 85, 2+85 passed|a–c f20f01b5c6 (probe-only edits do not affect checks); d 24bf299737. Targeted integration test only inspects paths; no full integration suite. Root scripts use their own Vitest configs; 3 files in conversation-order, not a capped test:nuxt selection.|
|API-04a|006/006|navigation oracle|pnpm -C autobyteus-web test:nuxt composables/__tests__/web-shell/useShellPrimaryNavigation.capabilities.spec.ts --run --maxWorkers=1|A|Pass|API-04a.txt|3 passed|Desktop and mobile order.|
|API-03|006/006|Nuxt fixture|pnpm -C autobyteus-web test:e2e:fresh-run-auto-approval|B|Pass|API-03.txt|B01–08, no unanswered operations|Rejections scripted after launch input|
|API-04|006/006|Nuxt fixture|pnpm -C autobyteus-web test:e2e:projects-navigation|B|Pass|API-04.txt|B-001–005, no unanswered operations|ae8988e227 fixed stale desktop order; first strict close failed on missing application and user-action replies, 67c9123755 supplied those empty snapshots. No ignored errors.|
|API-05|005/007|node + browser|pnpm -C autobyteus-web test:e2e:agent-builder|B|Pass|API-05.txt|ABP-001: both links and unchanged count; all 8 scenarios|AGY scripted, loopback model|
|API-06|006/006|node + browser|pnpm -C autobyteus-web test:e2e:chat-composer-polish --cases T06|B|Pass|API-06.txt|T06 centered, Workspace inside viewport|Standalone T06 excludes conditional native Claude; Thinking via U05|
|API-07|006/006|node + browser|pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U01,U02,U03,U04,U05|B|Pass|API-07.txt|U01–05 incl bottom sheets and scroll|Catalog reads only, no live inference|

## Validation confidence and broader validation decision

|Category|After repository|Final|Evidence, limits and possible improvement|
|---|---|---|---|
|Requirements/AC|82%|99%|API-01/03–07: unit paths, menu and Builder coverage; need actual package journeys. API-08/08L and 09–10 closed the live and refusal gaps. Additional locales would need new catalog entries.|
|Changed boundary|91%|99%|Vue and store directly exercised, not a real change event yet. Actual DOM, current reader and same-document changes. No production substitutions in the happy path.|
|Integration realism|76%|98%|Real Nuxt and built node; verify GitHub, mutations and live feed. Real public import, two clients, actual list updates. The new-tab destination was intercepted, not its URL or the import.|
|Environment and fixtures|94%|97%|Owned data, actual production routes in Chrome; not packaged. Isolated Mac, two languages, owned data and real Chrome. Other OS/browser builds not sampled.|
|Failure, edge and recovery|85%|96%|Store and source table; need rendered error state. Real missing folder and injected GraphQL error, retry spec, live replacement; not a prolonged outage test.|
|User surface|89%|98%|Measured real controls but not every locale and transition. Positions, scrolling, focus, Starting and selections proven. Screen reader audio not tested.|
|Durable coverage|91%|97%|Latest component assertions and updated layout cases; U07 still to demonstrate. Both U07 paths pass, layout and menu coverage retained. Additional ticket-only diagnostic steps could be automated if they recur.|

Post-repository mean 86.9%. **Required: Browser + Live API** for same-document changes, language and viewport effects, and import refusal. No IPC, packaging or lifecycle changes. Use environment B with no user app interaction (API-08–10). Not desktop/Electron evidence. Direct web path specified by ACs.

### Cases — broader validation

|ID|UC/AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-08|001–004,006/001–004,006|real node, GitHub + second API client|RUN_CHAT_PACKAGE_GITHUB=1 pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U07|B|Pass|API-08.txt, API-08-*.png|U07 GitHub imported, same draft, two client transitions, identical bounds|Reimport via local folder|
|API-10|002/002|node + Settings|API-10-steps.js in isolated scaffold|B|Pass|API-10.txt, API-10-refused.png|Agent package directory not found; BUILT_IN only, hint true|Real invalid local source|
|API-08L|001–004,006/001–004,006|real node|pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U07|B|Pass|API-08L.txt|U07 LOCAL_PATH branch, draft, same document and bounds|Ordinary offline branch|
|API-09|001/006;001,005,006|node + browser|API-09-steps.js in API-09-scaffold.py|B|Pass|API-09.txt, API-09-*.png|EN/ZH; focus and links; collision false; 53px scroll; Starting; 1 failed, 0 hints, typed|See plan for corrections to temporary focus and overlap checks|
|API-11|all|ticket gates|pnpm check:module-cycles --ticket; pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; scripts/check_secrets.sh|A|Pass|API-11a–e.txt|11d: 0 new pairs, no finding; 3829 files / 83 groups; consistent licensing. 11e: 25 commits clean, hygiene passed|Ticket graph against ab1bd81e79, candidate 67c9123755; target 74db710e78. Not integrated evidence.|

## Acceptance-Criteria Proof

|ID|Critical|Cases|Result|Observation in case evidence|
|---|---|---|---|---|
|AC-001|Yes|API-01 (IMP-09/10), 08, 09|Proven|Both translations and two links. GitHub new tab requested the repository; Settings focused the prefilled source, list unchanged until Import. Draft restored. See API-08-prefilled.png and API-09-zh-settings.png.|
|AC-002|Yes|API-08, 08L, 10|Proven|Manual public GitHub import: 12 shared agents; local control: 1. No hint on return. Real missing directory rejection left BUILT_IN only and hint true, same document.|
|AC-003|Yes|API-01 (IMP-09), 08, 08L|Proven|Eight source checks including GitHub/fork, .git, local slash conventions and nonmatches; both positive source kinds and built-in-only also exercised through Chrome.|
|AC-004|Yes|API-08, 08L|Proven|Other GraphQL client removed package then imported local copy; hint visible then absent. afterRemoval 1, totalReads 2, sameDocument true (performance.timeOrigin), draft unchanged.|
|AC-005|Yes|API-09, 01 (IMP-09)|Proven|unreadable: one failed read, zero hints, typed “Draft without a list”. See also store readiness and retry tests.|
|AC-006|Yes|API-01 (IMP-10), 03, 06–09|Proven|All title/field rectangles equal with and without hint. Top y pairs: 1440×900 325.5/510.5; 1024×640 177.296875/362.296875; 390×780 250.59375/434.59375. See API-08 missing/present pairs. API-09: no collision or overflow, word breaks preserved; font/line/offset 20/33/64 desktop, 18/30/28 low, 18/28/48 narrow. Check tools, narrow, long, scrolled (53px to members) and send (Starting below field) PNGs.|
|AC-007|Yes|API-05, 01 (IMP-09)|Proven|ABP-001 exact Builder sentence, repository and Settings links, no composer or Builder tab, package count still 1. Builder component tests; see IMP-13-builder.png for appearance only.|

## Execution notes and deviations

- Chrome 159.0.8154.113, fresh loopback ports, private profiles and temporary homes. B used an isolated built server with test-owned node identity and Nuxt except API-03/04 fixture pages. Seed: built-in package only for U07, tiny shared agent folder for local branch/reimport; isolated agent/team definitions for diagnostics. English and zh-CN. API-09/10 reproduction: run python3 evidence/API-09-scaffold.py with an existing empty scratch directory and 09 or 10 from root (prefix script path with ticket path); run the resulting probe.mjs per case header with a new output directory. Prototype used only for stack setup and teardown; rev 2 visual contract governs.
- Evidence request 2027-01-01 AC-001,002,004,006,007 resolved by DEC-005. Ran on this Mac including load over 20, serial probes, GOMAXPROCS=1. See API-03-load.txt preflight and each browser run's load averages. No waivers. No assertion failure attributed to load.
- Added API-04a oracle and API-08L offline check. API-04 corrected baseline order and answered pre-existing application and action-request reads, retaining the strict check. Final GetAgentPackages calls: API-03 15, API-04 2. Only API-04 affected by 67c9123755; earlier independent results stand. No runtime or typecheck input changes since implementation; only browser scripts and ticket records.
- API-09c is the passing run in API-09.txt. First diagnostic omitted the existing Upload files tab stop. Actual order GitHub → Settings → title → upload → textarea, checked both ways. Second compared only y coordinates in a shared top band; actual text right edge 951.84 < tools left 1058 at 1100×560. Text bottom 88, title top 120. Corrected the diagnostic, not the page. No open deviations.

## Durable Coverage Changed In The Codebase

Paths under autobyteus-web/tests/e2e. No moves or removals. Test review attachment not applicable.

|Path|Change|Cases|
|---|---|---|
|composer/chat-package-hint-cases.mjs|Added: U07 Settings, second client, draft and geometry|08,08L|
|helpers/new-chat-layout.mjs|Added: shared rendered geometry|06,07|
|composer/chat-composer-menus-open-upward-probe.mjs|Updated: flexible spacing, short-window scrolling, preserve menus, register U07|07,08,08L|
|composer/chat-composer-polish-probe.mjs|Updated: T06 measured placement|06|
|projects/projects-primary-navigation-probe.mjs|Updated: current navigation and strict fixture baseline|04,04a|

Implementation already answered package reads in projects and run-settings/fresh-run-auto-approval-probe.mjs; both exercised.

## Dependencies mocked or emulated / desktop boundary

API-03/04 strict fixtures isolate shell/launch requests; no server proof inferred there. API-05 and diagnostic stack use scripted CLI or loopback model to avoid paid inference. API-09 delays PrepareAgentRun 2500 ms to inspect Starting, independently fails the first package read to exercise unavailable data, and intercepts the external tab at the requested URL. No site-content, provider timing or long-outage claim. Real GitHub import, Settings mutations, live refresh and missing-folder refusal ran separately without those substitutions. API-03–10 prove renderer behavior, not packaged Electron, IPC or lifecycle behavior; none changed. No effect on running user apps.

## Persisted data / compatibility and legacy

Not Affected. Current package reader and ordinary import/removal only. No compatibility requirement, runtime shim, fallback, migration or compatibility-only test.

## Temporary methods and cleanup

Owned browser contexts, temporary routes, servers, local data and profiles cleaned by the probes; recorded process IDs no longer present. Removed generated diagnostics, raw service artifacts and scratch homes. Private command logs retained locally at /private/tmp/ab1068api.yjoMe9/API-*.log (temporary, not needed for reproduction); excerpts and pictures committed with ticket. Pre-existing untracked SDK dist outputs not touched.

## Latest Authoritative Result

**Pass — 97.7% final confidence** (unweighted mean of seven category judgments, not code coverage; 86.9% before broader validation). All seven critical criteria proven, none user-only, waived, deferred or blocked. All final categories ≥90%, overall ≥95%. Remaining limits: one OS/browser, no shell or assistive audio checks, no sustained service outage. No open findings. Direct to Delivery for integration and requested beta after merge under RELEASE.md. Target advanced; re-evaluate intersection and integrated gates there.
