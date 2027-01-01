# API/E2E Coverage Investigation

## Independent Group Pick

From SR-005 requirements and design, ab1bd81e79...f20f01b5c6 and TEST-CATALOG.md before opening the implementation plan:

| Group | Reason | Cross-cutting kind |
|---|---|---|
| composer | New chat, draft and menu geometry | 3 old centering |
| agent-packages | name, list, readiness, change feed, import | — |
| agent-builder | both links now take shared constants | 3 removed export |
| teams | TeamWorkspaceView stub for that export and members | 3 |
| web-shell | localization, Chat layout and route | — |
| settings | import destination, focus and manual action | — |
| projects | strict navigation probe opens chat | 3 new request |
| run-settings | fresh run fixture, target picker | 3 new request |
| others | global checks | always |

No shared harness, GraphQL document, runtime or backend change.

## Investigation Meta / Current Requirement And Design Basis

Initial direct Small/Low, 2027-01-01. requirements-doc.md, investigation-notes.md, solution-revision-record.md and design-spec.md SR-005; handoff-product-design.md and handoff-implementation.md; Product chat-package-hint-1068/ui-ux-spec.md revision 2 VIS-101–114 (9ec2f303; f94beac0 approved); implementation-handoff.md and implementation-revision-record.md IR-001. No review records (direct), prior API round, DR, or findings. Current plan here; results in api-e2e-execution-coverage-report.md, history api-e2e-revision-record.md API-REV-001. User requests a new beta version after merge by delivery per RELEASE.md.

## Supported Scenarios And Real Usage / Changed Behavior Summary

| UC | Status | Upstream / required proof |
|---|---|---|
|001|New|DS-001 REQ-001/002/004/005 AC-001/005/006: fresh node EN/ZH; known missing only; two links, no mutation, focused prefill and draft recovery; list read unavailable|
|002|New|DS-002 REQ-003/004 AC-002: Settings import changes list, failure leaves hint|
|003|New|DS-001 REQ-003 AC-003: basename not builder presence or version|
|004|New|DS-002 REQ-004 AC-004: another client's actual removal/re-add drives current page|
|005|Refactored|DS-003 REQ-006 AC-007: unchanged builder eligibility, sentence and links|
|006|Passing through|REQ-001/005 AC-006: menus, heading, composer, team members, starting; narrow/low/tool layouts|

No new UC. Exclude phone, renamed clones per scope. Additional sequences below.

## Changed Surface And Boundary Classification

| Surface | Affected | Evidence → gap to close |
|---|---|---|
|Vue renderer, localization and Pinia|yes|real route/component + mocked reads → measure rendered text/links/keyboard and geometry|
|browser/web-equivalent desktop, GraphQL consumer and change feed|yes|list availability triggers an existing query, import and reload → use current node, API second client and Chrome|
|external GitHub|consumed only|URL and eligibility covered; check actual public import, not GitHub account or availability|
|server logic, schema/transport, authentication, process, desktop shell, workers, persistence|no|unchanged, no compatibility or data transition per design and IR. No shell, upgrade, restart or live model claim|

## Project Execution Discovery / Desktop And Live Environment Plan

- Assigned /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint (codex/autobyteus-1068-chat-package-hint), base ab1bd81e79, target origin/personal not merged. TESTING.md sole guideline; root and autobyteus-{web,server-ts}/AGENTS.md and README.md, DESIGN.md rules 4/6/11/12; TEST-CATALOG.md; root and both package.json scripts, server scripts/integration-test-prerequisites.mjs, web tests/e2e/fixtures/{probe-node-access,probe-output-dir}.mjs, probe headers. No conflict. No fresh-start trigger by base diff: no build inputs, new workspace imports, schema/operations or contract edits.
- Installed worktree (pnpm, Prisma, Nuxt prepared, current dist/app.js; no server changes). Node 22, capped workers and serialized heavy runs after load checks. Test-owned clean env -i PATH HOME (resolved temp) TMPDIR, no keys/vault/user data. Test:integration:prepare for integration suite outputs. Narrow test files; no cause for whole suites.
- TESTING renderer path + AC browser mandate, not full desktop onboarding or shell. Chrome Playwright, fresh port Nuxt dev and built loopback node with own allowed origin, credential and data; check HTTP health and DOM after warmup. Approved probe-specific fixtures, local CLI/model stand-ins where needed, no paid requests. Only explicit gated import reaches public GitHub. Stop exact children, remove roots and fixture routes; save filtered evidence, no auth traffic. See Cases for commands.

## Union And Existing Durable Coverage Inventory

Tests inventoried via pnpm test-catalog:files for all picks; git grep across tests incl gated: ChatNewSurface, 14vh, chat-new, AutobyteusPackageLine, BUILDER_PACKAGE_URL, builder-package, agentBuilderStore, agentPackagesStore, GetAgentPackages. Removed constant and old hint gone. Paths under autobyteus-web.

|Group / pick|Test / assertion|Decision and action|
|---|---|---|
|composer / both|ChatNewSurface, RunDraftComposer, ChatComposer/Input, menus, chatDraftStore|Still Valid: exact translations/links, pending read, starting, drafts; reuse; chat-entry and draft-rows live unchanged, no model path affected|
|composer / both|tests/e2e/composer/chat-composer-{menus-open-upward,polish}-probe.mjs|Needs Update U01/U05/T06: old first child centered padding and simulated predecessor superseded by SR-005. Measure free space, minimum gap, scroll/reachability, preserve menu checks|
|agent-packages / both|autobyteusAgentPackage, agentPackagesStore, loadedListReloader, agentPackageDefinitionChangeFeed, AgentPackagesManager|Still Valid: eight positive/negative forms, retry, failure, list and route; add live browser proof|
|agent-builder / both|BuilderPageParts, BuilderConversation, builder stores, agent-builder-page-probe ABP-001|Still Valid unchanged markup/rule: reuse specs and execute browser|
|teams / both|TeamWorkspaceView|Still Valid corrected mock; reuse and exercise team draft|
|web-shell / both|chat.spec, AppLeftPanel.navigation, localization suite|Still Valid stubbed surface, route, glossary; reuse and real keyboard/locale checks|
|run-settings / both|RunMembersLine, fresh-run-auto-approval-probe|Still Valid updated answer map, run actual fixture|
|projects / both|projects-primary-navigation-probe|Still Valid updated answer map; redock through Chat|
|settings / API only|navigation and prefill|Resolved: target manager spec belongs to agent-packages. No settings change; check same route and real input|
|others / both|whole-repo checks|Still Valid run architecture, scripts, setup, integration and harnesses; reuse web. Native-video-node is a phone server fixture not an executable assertion, out of scope.|

NotificationCenter/updateNotificationsStore read unchanged update APIs. Other groups out of scope: no model, agent lifecycle, runtime, definitions, tools, platform, mobile, deployment, task data or backend changes. Other probes visiting Chat with real reads do not assert removed layout or strict operations. IMP-13 is orientation only. Git diff from eb1f0629f2/d1d89fc715/33041f2941 confines reuse to unaffected checks (below).

## Planned Cases

|Case|UC / AC|Reality|Surface|Kind|Steps|Why|
|---|---|---|---|---|---|---|
|API-01|001–006 / all|No user sequence|web|Reused|IMP-07 (draft, menus, member, feed), 09 (source/store, manager, Builder, team), 10 (latest hint/catalog), 11/12/14/15|unchanged dependencies, superseded layout excluded; typechecks do not compile browser mjs|
|API-02|all|No user sequence|others|Existing Test|scripts node, core others, server architecture and helpers, integration/others, both root harnesses|global invariants|
|API-03|006 / 006|No user sequence|renderer|Existing Test|fresh-run-auto-approval|strict reads|
|API-04|006 / 006|No user sequence|renderer|Existing Test|projects-navigation|strict reads|
|API-05|005 / 007|No user sequence|browser|Existing Test|agent-builder full probe (no filter)|ABP-001|
|API-06|006 / 006|No user sequence|browser|Durable|chat-composer-polish T06|updated geometry|
|API-07|006 / 006|No user sequence|browser|Durable|chat-composer-menus-open-upward U01–05|updated geometry and controls, exclude paid U06|
|API-08|001–004,006 / 001–004,006|Passed|browser + API|Durable|New chat hint case, Settings, draft, manual import then second-client replace; GitHub gated, folder by default|no live-feed journey in current tests|
|API-09|001,006 / 001,005,006|Passed|browser|Temporary Probe|team long draft, tools, bilingual layouts, send start, unreadable list|visual diagnostics + error injection; durable component/store and geometry regressions protect invariants|
|API-10|002 / 002|UC-002, as written|browser|Temporary Probe|failed import on missing local path, inspect list and return|durable store test owns mutation failure; inspect actual error|
|API-11|all|No user sequence|gates|Existing Test|licensing, hygiene, catalog, ticket cycles, secret scan|new test artifacts|

### Reality Checks

|Case|Whole sequence / actor and reason|Coincidences|Timing / script|Decision|
|---|---|---|---|---|
|API-08|A new user follows the hint while drafting, imports for ready-made teams and reopens the draft. Another window replaces the installation with a local copy for edits while chat stays open.|0|No racing actions, await every visible change. GitHub public import or small fixture clone through Settings; other client uses node API.|Passed|
|API-09|Separate users: team user writes a long request on a short screen and scrolls to members; user opens tools or uses keyboard in their locale; user sends and sees Starting; transient read failure while entering chat must not prevent typing.|one list outage only|Sample a slow preparation using a brief local hold while Starting is visible (seconds plausible on a remote node, no speed assertion); fail first list query only.|Passed|

## Durable Coverage To Add / Update / Remove

API-08 composer/chat-package-hint-cases.mjs via the existing composer browser stack; new case for the gap above. API-06/07 updates as in inventory with shared geometry helper. Remove no tests. API-09/10 are ticket-only additions. No deferred in-scope criteria, ambiguities or reroute triggers. Decision: proceed.

### Pre-execution inventory correction — API-04
Needs Update: at base ab1bd81e79 and in this branch, projects-primary-navigation-probe expects Projects directly after Agent Orgs; composables/useShellPrimaryNavigation.ts places Agent Builder between them. The independent useShellPrimaryNavigation.capabilities.spec.ts asserts the exact order including that item on desktop, not mobile. Correct the stale desktop list and mobile exclusion in their own baseline fix before running, preserving the exact order and redock check. No product change.

### Execution details
API-08 U07 uses a local folder by default. Also run explicitly with RUN_CHAT_PACKAGE_GITHUB=1 to import the actual public repository through Settings. Compare data from the same document before/after, including the text fragments next to the tools button (28px and the toggle share a horizontal band at 640px height). API-02 used the standalone path-only integration check without building the unrelated Brief Studio application; no suite requested. API-11 graph baseline before probes and final after corrections. Global layers run once, browser checks one at a time.

|Additional planned case|Scope|Reality|Layer|Kind|Command|Reason|
|---|---|---|---|---|---|---|
|API-04a|006 / 006|No user sequence|Nuxt|Existing Test|useShellPrimaryNavigation.capabilities.spec.ts|Verify independent current nav order oracle behind baseline repair|
DEC-005: use this Mac, serial browser probes, record each starting load, no waiver. See requirements-doc.md and semantic-global/founder-rule-machine-load.md.

API-04 first execution: five order/route cases passed, but the strict fixture's closing assertion identified two more unanswered calls unrelated to package discovery. The base already has userActionRequestsFeed.ts (autobyteus-1016, USER_ACTION_REQUESTS snapshot in demo/streams/index.ts) and applicationStore.ts (ListApplications); exact operations observed separately from GetAgentPackages. Needs Update in this fixture only: supply empty snapshots matching a new node. Do not ignore errors or change shared infrastructure. Rerun the affected navigation probe (only selectable unit).

API-09 diagnostic adjustment: initial script assumed the textarea directly followed the title in keyboard order. The field begins with Context Files upload, a real button (components/agentInput/ContextFilePathInputArea.vue:45, unchanged from base; ChatComposer.vue:9 before textarea). Check the whole order in both directions, including that control. Keep the two links before title and require focus actually returns to the textarea; the spec describes the field, not removal of an existing keyboard-accessible control. No change to scope or scenario.

|Additional planned case|Scope|Reality|Layer|Kind|Command|Reason|
|---|---|---|---|---|---|---|
|API-08L|UC-001–004/006; AC-001–004/006|Passed|browser / node|Durable|U07 without network gate|Cover local fixture branch for routine CI (API-08 reality check; manual local import then refresh from local source)|

API-09 second diagnostic: real upload stop confirmed. The long-team probe's first overlap oracle compared only vertical coordinates (word block y28..58, tools y10..40), invalid in the shared low-window band. Measure actual text fragments against the tools rectangle on both axes per API-08. Recheck the affected measurements, not just the gap between last line y88 and title y120 (32px). No user sequence change.

## Group Evaluation

Re-inventoried after execution with pnpm test-catalog:files composer agent-builder agent-packages teams run-settings projects. Counts include case modules, not helpers. No split, move or catalog changes needed. Baseline fixture repairs change test validity, not placement.

|Group|Files|Independent evaluation|Against implementation|
|---|---:|---|---|
|composer|36|Still one feature. Input, pre-send draft surface, menus and send controls. U07 belongs beside ChatNewSurface: it follows a specific draft through the hint, not general installer behavior. Catalog resolves --cases U07.|Agree, plus U07.|
|agent-packages|30|Still one feature. Registry, source, import, package content readers, watching and refreshing all determine the available package list.|Agree.|
|agent-builder|11|Still one feature. Run tags, row membership and Builder UI all implement Builder work selection and continuity.|Agree.|
|teams|84|Still one feature. Team lifecycle and participation from launch/configuration through streams and team views. Builder mock doesn't own a team test.|Agree.|
|run-settings|59|Still one feature. Choosing and applying launch or runtime configuration, including approval in submitted inputs. The package operation only lets a fixture open.|Agree.|
|projects|114|Still one feature. Project task work, from scope and tools to board and navigation. The shell checks here verify the Projects entry point.|Agree on placement. Two baseline corrections recorded above.|
