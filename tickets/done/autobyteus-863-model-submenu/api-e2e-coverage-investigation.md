# API/E2E Coverage Investigation — autobyteus-863

## Independent Group Pick

After SR-001, TESTING.md, TEST-CATALOG.md and the card/menu selector search; before opening the implementation handoff.

|Group|Reason|Cross-cutting kind|
|---|---|---|
|run-settings|owner, subject/root, model choice, draft|3: replaces flyout|
|runtime-switch|existing-run runtime selectors|3|
|app-config|application agent/team card selectors|3|
|collaboration|delegation launch card|3 candidate|
|teams, orgs|member, Team and Org launch surfaces|3 candidates|
|composer, llm-providers|separate flyout and routing, search consumers|3 controls|
|web-shell, run-history|panel constraints and Runs navigation|geometry and entry|
|phone|check narrow vs dedicated bundle|scope check|
|conversation-view|failed turn card supplied catalog|control|
|others|global gates|always|

|Union|Pick|Decision|
|---|---|---|
|web-shell, run-history|API only|Exercise these entry/layout paths through the real workspace, not a component page.|
|app-pages, agent-runs|Implementation only|Retain application profile and turn failure tests; no new engine case.|
|All other picked groups|Both|As below. No new shared fixture or catalog group needed.|

## Investigation Meta / Current Requirement And Design Basis
Round 1, direct Small/Low, API-REV-001 (api-e2e-revision-record.md on completion). First investigation, no prior result, review or delivery revisions (N/A). Ticket-local requirements-doc.md, design-spec.md, investigation-notes.md, solution-revision-record.md, handoff-sr-001.md (SR-001), implementation-handoff.md and implementation-revision-record.md (IR-001). Founder screenshot context and approved team-member-stop-729/ui-ux-spec.md DC-08, VIS-017/018 as indexed there. Validate one Settings binding, not a second placement fix. SR-002 (handoff-sr-002.md) adds a later release by Delivery.

## Supported Scenarios And Real Usage / Changed Behavior Summary
|UC|Status|Basis and consequence|
|---|---|---|
|001|Changed|DS-001, REQ-001/002: select stopped worker via Runs, Edit config, only one menu; click last after scrolling, check draft. Include user dragging right dock before resizing.|
|002|Changed|DS-002, REQ-003, QR-001: Back, keyboard focus, Escape and outside, including reopening over a dirty draft.|
|003|Changed|Shared card, REQ-001/002: editable root and application profile; group rows, delegation and supplied catalogs already drill.|
|004|Passing through|REQ-004: narrow sheet unchanged.|
|005|Passing through|REQ-004: locked Team/Org runtime unchanged.|
|006|Passing through|REQ-004: unrelated flyouts intact.|
No unlisted scenario; reject alternate portal/fitted flyout per DEC-001.

## Changed Surface And Boundary Classification
Frontend prop + web-equivalent desktop browser journey only. Unit DOM and preview cannot establish real shell geometry, focused member or draft → Save. Use Chrome with the actual renderer. No backend, API, auth, Electron IPC, lifecycle, persistence (Not Affected), distributed or provider behavior changed. No compatibility branch; flyout still used independently.

## Project Execution Discovery / Desktop And Fixture Plan
- /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu; root TESTING.md sole applicable testing guideline; root and autobyteus-{web,server-ts}/AGENTS.md, TEST-CATALOG.md. No conflict. Diff d3474a7b99...HEAD plus planned tests: no fresh-start inputs (test:* script only, no typed cross-package import), no GraphQL/contracts. No secrets.
- autobyteus-web/{README.md,ARCHITECTURE.md,vitest.config.mts,package.json}: Nuxt/Vue, colocated happy-dom specs, Chrome via playwright-core. autobyteus-server-ts/package.json: build after installed dependencies; prebuild shared+Prisma. Node 22, pnpm 10. Run from root, low load/serialized; tests use env -i with PATH, private resolved HOME, TMPDIR.
- tests/e2e/runtime-switch/runtime-switch-members-probe.mjs already starts the worktree server then Nuxt on free loopback ports (health, warm pages); fixtures/probe-node-access.mjs attaches local owner in browser and process, exact allowed origin, scratch DB. Reuse its real Team, socket and LM Studio stand-in, add opt-in scripted Codex (server tests/fixtures/agent-runtimes-fake-cli.mjs, deterministic model list); drive actual workspace and capture DOM, rectangles, screenshots, browser errors and cleanup. No user's app, vault or real credentials. Close Chrome, stop owned processes, remove temporary roots only. Other probes use their own equivalent setup. Not a packaged launch or full runtime-switch acceptance test.

## Existing Durable Coverage Inventory
Search: pnpm test-catalog:files for union; rg across specs and tests including gated probes for RunSettingsCard, ChatModelMenu, drill-in, chat-model-{trigger,submenu,drill-back}, chat-runtime-, data-runtime, boundingBox. No identifier or contract retired.
|Test|Validity|Action|
|---|---|---|
|RunSettingsCard.modelMenu, ChatModelMenu + refresh, existing editor/subject/lock, Org launch, apps, delegation, failure picker, routing specs per IMP-03|Still Valid|Reuse real card regressions and preserved search, locked, unavailable/retry, narrow and default menu checks.|
|runtime-switch-probe RSW-01/02; application-setup-without-default-runtime-probe chooseModel|Needs Update|Replace traversal/box queries on vanished runtime; click runtime and option. Keep downstream assertions.|
|runtime-switch-members-probe|Still Valid|Nested row tolerates absence. Add isolated case via its runner without changing default scenarios.|
|existing-run-model-config-probe|Out Of Scope|FU-002 predates change; not a docked subject. No deletions.|
|Composer upward/live, model list journeys, delegated defaults, fresh/live settings, turn failure, skills, streaming, projects hits|Still Valid|Different triggers, already drill, or handle absent row. No removed assertion.|
|others|Still Valid|Global gates, web others, check catalog including new case and script. No affected server owner or test helper.|
Remaining groups out of scope: mobile has separate controls, not this desktop card; no changes to run lifecycle, runtime execution, server APIs, SDK, platform, persistence, release or infrastructure.

## Planned Cases
|ID|Scope|Kind|Steps / why|
|---|---|---|---|
|API-01|001–006, AC-001,003–005; ASM-001|Reused|IMP-01/02 baseline pair, 03 focused Nuxt, 04 guards, 05/06 types, 07 cycles baseline, 08 component preview. git diff --name-only 04ad2a2354ec HEAD only ticket; no production/TS changes planned.|
|API-02|all|Existing Test|node --check changed scripts, catalog, licensing, hygiene, both typechecks after script addition, ticket cycles on clean commit.|
|API-03|001–003 AC-001–004 QR-001|Durable|pnpm -C autobyteus-server-ts build; pnpm -C autobyteus-web test:e2e:settings-model-drill-in. Docked 1440×900 and 1024×768.|
|API-04|003 AC-001/003|Existing Test|test:e2e:runtime-switch; ensure both standalone directions still select/save.|
|API-05|003 AC-001 ASM-001|Existing Test|test:e2e:application-setup-without-default-runtime; team/member selections.|
Progress log: yes.

## Durable Coverage To Add / Update / Remove
API-03: add tests/e2e/run-settings/settings-model-drill-in-cases.mjs registered by runtime-switch/runtime-switch-members-probe.mjs and web package script. No current browser case asserts this layout. Update API-04/05 as above. Remove none.

## Not Tested / Ambiguities Or Reroute Triggers / Investigation Decision
Electron shell, paid inference and unrelated flyout placement not needed; no user-only check. FU-001/002 stand. If the in-place menu clips: Design Impact per SR-001. No other ambiguity. Proceed with executable validation and durable changes.

**SR-002 update during execution.** UC-007 (New), REQ-005/AC-006 supersedes original no-release: operational delivery-only criterion after integration per RELEASE.md and DEC-004, not a pre-merge gate or changed release tooling. No new executable coverage here. Other criteria unchanged.

**API-03 calibration.** Initial attempt found a fixture/assertion mismatch, not a dock overlay (see API-03-initial.png). The real Codex normalizer (codex-app-server-model-normalizer.ts:85–86) appends default reasoning metadata to displayName; ChatModelOptionLabel intentionally ellipsizes long labels with a full-text title. AC-002 is every model **name**, not extra metadata. Measure the actual DOM Range of each complete scripted displayName, check both edges for obstruction, protect ellipsis space and check the full label in the tooltip. Keep long names. Nine one-line rows fit without scrolling (unlike IMP-08 with secondary descriptions), so provide fourteen. Keep requiring actual positive scroll plus last selection. No product change.

**API-03 specific rerun.** The wide runtime menu measured y=415 before the screenshot reached y=478: the availability store publishes one runtime at a time. Both were contained, but avoid comparing a stale box against later arrivals. Wait for the runtime inventory from GraphQL before measuring, assert all its rows. Add explicit selected worker, configuration heading and visible choice text checking. Recheck only API-03 and changed-script syntax/catalog/global gates (API-06) on the final test code. API-01/02 types and guards do not compile .mjs; no change to production code, script registration or other probe paths.

## API-REV-002 — DR-002, AC-006 release recovery

2026-12-16. Prior plan is complete for the picker. SR-002 UC-007 / REQ-005, DEC-004 Beta, direct Small / Low. DR-002 reports iOS job 153232798658 failed in run 49736469753 attempt 1 after successful signed export. Reopen only AC-006. Delta from 5a267c7d37 outside tickets is web package version, no picker, test, workflow or helper changes. Reuse API-01–06 and DR-001/002 rollout evidence. No re-merge, dispatch, publishing, credentials, guide, process or product edits. No change to release authority.

Independent recovery inventory: build-release (scripts/tests/test_release_versions.py exercises git-based beta ordering, Android limits and overrides); ios-app (ios-release-contract-check.py exercises metadata, wiring and invalid input, not store approval). These stay valid, neither compares the resolved marketing core to a supplied approved floor. No shell, browser or native UI implicated. RELEASE.md Recovery, TESTING.md Fresh-start build and release-ios.yml: prepare-release resolves before any install; signed job feeds the outputs into archive lines 525–526. No later pnpm, simulator or signing step can make a disallowed marketing version higher. Use Python from a clean clone of the tag, no development setup. Ground the floor in the actual Apple rejection in DR-002-ios-upload.txt, not in Git stable tags.

|Case|Proof / decision|Execution and expected behavior|
|---|---|---|
|API-07|Release candidate eligibility (critical)|Clone --no-local, verify tag SHA, replay prepare-release tag environment and GITHUB_OUTPUT for build 406. Add reusable ticket-only Python check of numeric marketing version strictly above supplied approved version, independent of beta/build. Should be eligible; fail if not. Compare with actual uploader and archive inputs.|
|API-08|Recovery alternatives|From same clone, real next-beta default and --base 1.5.19; check both against the observed floor, Android code, ordering and applicable repository contracts. Same-core should be rejected; higher core should clear this check only. No new tag.|
|API-09|External result|Assess actual archived job receipt and failure lines at upload. No second upload. Successful fix-forward delivery remains for an authorized future round.|

The parameterized check belongs to this ticket's evidence, runnable on proposed tags before merge/tag without mutation. Adoption as a standing release gate or changes to release selection are outside SR-002 and require Solution Designer first. Failure requires focused origin review, not widening this ticket.
