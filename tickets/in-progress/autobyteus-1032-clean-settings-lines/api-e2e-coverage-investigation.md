# API/E2E Coverage Investigation

## Independent Group Pick

Before implementation plan: SR-001 requirements/design, diff 952947ea34...38f52a5991 and catalog cross-cut 3 (removed labels, display_name text). run-settings (rows, catalog selection, members line and menu), phone (saved Team), codex-runtime (model/list), runtime-availability (list tool), claude-runtime (canonical IDs), llm-providers (metadata/settings), web-shell (localization), composer (draft re-entry), teams and orgs (settings hosts), collaboration (copy lines), app-config (Configure), app-pages (modelName), runtime-switch (summary readers), others (always). No readiness or install/launch mechanism, tool exposure, storage, lifecycle, shared harness, schema or status changes. All remaining groups unrelated by these boundaries.

## Investigation Meta / Current Requirement And Design Basis

Round 1, implementation handoff IR-001. This is the canonical investigation for API-REV-001; no previous validation or delivery. Adjacent requirements-doc.md, investigation-notes.md, solution-revision-record.md, design-spec.md and solution-handoff.md (SR-001, approved); implementation-handoff.md, implementation-revision-record.md. No supplements or reviews (direct Small/Low); no compatibility or persisted transition: names are live, IDs remain authoritative. Do not test an older node.

## Supported Scenarios / Changed Behavior And Boundaries

|UC|Status|Scope from design → proof|
|---|---|---|
|001|Changed|DS-001 phone closed rows, REQ-001/2/4 → AC-001,007 production mobile|
|002|Changed|DS-001 saved Team and blue preview, same REQs → AC-002 renderer|
|003|Changed|DS-001 drawer incl. Org workspace, nested member and no count, Thinking only, no Thinking when unavailable, copy and application readers → AC-003,004,007|
|004|Changed|DS-001 mixed or all overridden and restored → REQ-003 AC-005,007|
|005|Changed|DS-002 Codex model/list name → catalog/menu/composer/card and app answer, REQ-004/6 AC-006|
|006|Passing through|DS-001 reset field, row and all; approval/editability preserved REQ-005 AC-008|
|007|Passing through|DS-002 Claude ID REQ-006 AC-008|
|008|Passing through|DS-002 settings schema → list tool default REQ-006 AC-006|

Backend normalizer and returned text, not API shape, changed. Renderer components, locales and catalog loading changed: mounted assertions miss interaction, real catalog delay and wrapping. Browser plus packaged journeys. No shell, security, lifecycle, database, network protocol or worker change. External model inference, installs, account readiness and switches themselves are outside scope. No added unlisted UC or ambiguities.

## Project Execution Discovery / Desktop And Fixture Plan

- Assigned codex/autobyteus-1032-clean-settings-lines; paths relative to its root. Only TESTING.md at root. Root and web/server AGENTS.md, DESIGN.md rules 6/9/11, TEST-CATALOG.md; package README testing sections, package.json scripts and vitest.config.mts (web, Nuxt) / vitest.config.ts (server). Diff vs 952947ea34: no Fresh-start build inputs, cross-package imports, contracts, GraphQL changes or icon changes.
- Prepared install and Nuxt as IR-001; build current server and production phone per probe headers. Node 22, pnpm 10, serialize heavy runs, check load first, env -i PATH TMPDIR and private resolved HOME, USER where needed. Scripted runtime CLIs in disposable PATH, no keys or caller data. Owned DB and definitions via probe GraphQL. Chrome against loopback health-checked nodes and Nuxt or paired /mobile. New output dirs and cleanup receipts. docs/isolated-app-instances.md and README.md: isolated-app start --build in standalone checkout if needed (IMP-08), await health and control endpoint; attach only there, stop by instance ID, verify list. No user's app. Capture sanitized DOM, API and process results.
- Union: all implementation picks included. Also consider agent-runs (internal draft hits), collaboration, runtime-switch and claude-runtime: unchanged consumers; no new launches needed for transport logic. Catalog inventory via pnpm --silent test-catalog:files for union, rg across gated files for Customized, 已自定义, removed keys, default reasoning, normalizer, settingSummary and row selectors.

## Existing Durable Coverage Inventory / Durable Coverage To Update

Paths under autobyteus-web/tests/e2e unless noted. No removals or moves.
|Cases|File|Decision and reason|
|---|---|---|
|01|IR-001 Checks Run, exact lists in IMP-01/02/05/10|Still Valid: effective row text incl. all/none/mixed, closed nested team with differing child, chooser/default and Claude, launch source, Configure, model and tool units. No product delta.|
|02|server tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts|Needs Update SW-01 literal suffix → exact name AC-006|
|04|run-settings/fresh-run-auto-approval-probe.mjs|Needs Update B04 word count → reviewer flag/Ask first and mixed status AC-003/005|
|05|run-settings/settings-model-drill-in-cases.mjs|Needs Update MENU-863 prefix → equality AC-006|
|06|composer/chat-draft-rows-live-probe.mjs|Needs Update D02 Customized → actual approval and effort through re-entry AC-003|
|07|run-settings/run-settings-live-probe.mjs|Needs Update R01/R05 count and R02 word → effective choices, workspace, status AC-003–006|
|08|phone/mobile-every-run-settings-cases.mjs|Add durable negative/positive summary proof after touch and re-open, MSP-896-1; no new shared harness|
|01/09|settings-saved-model-refresh, delegated-launch-defaults, delegated-copy-own-file, application-setup-without-default-runtime, model-list-journeys, runtime-switch-members, agent-settings-focused|Still Valid: flags, source, model substrings not words. Use IR mounts plus focused real journeys over same summary rather than launch unrelated switches/providers.|
|03|others|Still Valid: catalog layers including both harnesses, node, core, server, web and native-video-node readiness|

## Planned Cases

|API ID|UC / AC|Reality check|Surface and kind|Step and rationale|
|---|---|---|---|---|
|01|all|No user sequence|Reused|IMP-01–05,09,10 unchanged production and web type inputs, rows rechecked; compiler for edited server E2E rerun|
|02|005,008 /006|No user sequence|Durable|server build, SW-01 through app HTTP on scripted Codex|
|03|all|No user sequence|Existing Test|others, updated gates including typecheck and cycles on clean commit; current mobile build before native fixture|
|04|003,004,006 /003,005,008|No user sequence|Durable|fresh-run-auto-approval fixture B04 and transport|
|05|005 /006|No user sequence|Durable|settings-model-drill-in scripted list|
|06|003 /003|No user sequence|Durable|chat-draft-rows-live D02|
|07|003–007 /003–006,008|No user sequence|Durable|run-settings-live R01,R05,R02, local catalog and launch readback|
|08|001 /001,007|UC-001, as written|Durable + temporary|mobile-shell MSP-896-1; Codex at 390 en/zh via temporary product journey, not a second shared stack dependency|
|09|002–007 /002–008|Passed|Journey|isolated Electron, en/zh, menu, Team edit, follow and save/reopen, Org. Temporary automation because packaged bilingual checks duplicate durable components/probes.|
|10|008 /006|No user sequence|Temporary Probe|Pass one Codex model/list row through built normalizer → tool settings view (units already cover each owner; verify concrete composed data without a second permanent test).|
|11|all|No user sequence|Existing Test|Final clean cycles, repository licensing/hygiene/catalog and secret gate after evidence.|
|12|003 /003|No user sequence|Temporary Probe|Mounted closed row with stored High and explicit Off, then On as control. IMP-01 separately covers Off menu and High row; verify composition directly.|

### Reality Checks
09: User compares default model to one higher-effort member before sending, inspects Reset and returns to shared settings after seeing the difference; checks saved Team settings and pending change. Org owner checks workspace and individual choices before launch. Independent sessions by language. No coincidences, failures or delay; local CLI scripts only substitute provider replies, controls wait for visible results. Passed.

## Investigation Decision

Proceed, progress log required. No planned removal, no re-route. No new release or provider behavior. No user-only checks anticipated.

SR-002, DEC-007 per Solution Designer at 97d1d9d39f (ticket records only); founder-rule-machine-load.md overrides load threshold once only heavy checks remain. No waiver. Serialize, record load, use capped workers.
API-06 prerequisite: include D00,D01 before D02; D00 ends at the running seed, D01 returns to blank New chat (lines 318/335). No product assertion reached on first invocation.

### Group Evaluation

Reviewed full catalog listings and exercised the edited tests. Counts stable, same answers as implementation, no moves or expansion.
|Group|Files|Verdict and reason|
|---|---:|---|
|run-settings|59|Still one feature: model and per-run settings, including draft edits, saved rows and menu placement.|
|phone|113|Still one feature: mobile client views and touch journeys; the new assertion belongs with the phone's member-save case rather than the desktop.|
|codex-runtime|58|Still one feature: Codex integration, including catalog normalization.|
|web-shell|62|Still one feature: shared renderer chrome, including locale catalogs used across screens.|
|composer|33|Still one feature: message composition including restoration of draft context.|
|app-pages|88|Still one feature: application page surfaces and APIs supporting what the page can show (including the selected model).|
