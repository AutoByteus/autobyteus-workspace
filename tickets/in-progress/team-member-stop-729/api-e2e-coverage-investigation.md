# API/E2E Coverage Investigation — autobyteus-729
## Independent Group Pick
Before handoff plan: 37759a4616…c17a77a7ed, SR-017 + tools.
- teams, run-settings, composer, phone, runtime-switch, collaboration, remote-collaboration: stop scope, edit propagation, restart and remote liveness.
- agent-runs, streaming, run-history, orgs, app-runtime, conversation-view (catalog 1/4): new owner dependencies, status aggregation, interruption.
- agent-tools, mcp-and-tool-lists, all *-runtime, runtime-management (2): opt-in functions, models and exposure.
- projects, work-journal, migrations, server-lifecycle (9): composition/ownership and fixtures. others mandatory. Include demo and localization for UI labels and GraphQL consumer.

## Current requirement and design basis
Large / High reviewed, ARCH-REV-005, IR-002, CRR-002. Use requirements-doc UC/REQ-001…014 plus REQ-015/016 and agent-tools-proposal UC-015…018 REQ-017…022, design DS-001…014 and step 9, ui-ux-spec VIS-006/009/016. No unsupported races: messages come from a real teammate/delegator during save; only a target stop is allowed. No application or Org member command.
Union with implementation-handoff §Test Impact Plan: include web-shell (localization/demo), stream-contracts (aggregate), composer and runtime-management for pass-through; all other picked groups as above; adopt handoff unaffected areas except those named. New tools opt-in; no change to CLI offers, prompts, launch adapters, host auth or IPC. No format change (legacy and persisted checks clean). Verify normal readers after restart, not migration.

## Existing durable coverage inventory and planned cases
IDs below use AC numbers; for UC/REQ mapping use corresponding rows of the two acceptance tables.
|Case|Surface / AC|Decision and plan|
|---|---|---|
|A|UC-001,013,014 AC-001,002,005–007; AC-012–014,022–026,027–033,035–038|Still valid: IR stop/manager, shutdown, tool/MCP, mounted store and phone regressions (IMP-56/62/65), composer SGD and aggregate. Reuse unchanged evidence where labelled. Covers refusals and recovery, not node timing, real focus or remote. Check docs AC-021.|
|B|build and API AC-008,011,013,016,018|Rebuild server, run stopped-run-model-config-graphql exact scopes and restart. Add stop → live member save, verify persisted record and Team active. Existing root patch refusal still valid.|
|C|UC-015…018 AC-027…033,035…038 + AC-015|Scripted delegated-copy-model-change real CLI transport and record. Add live delegated read/change/status and waiting message proof; check DCM old F-39 language: raw root-only patch still exact (design line 45), distinguish from UI. Include induced stop refusal if safe.|
|D|browser copy AC-009,011,015,017,019,022,025|Needs update: SSR-002 and DCP-002/DCR-003 protect reversed F-39; prove confirmation, Escape/focus, all stored choices, neighbor and resume. DCP-005 member-only live stop. Keep DCP agent/Org and sidebar stops.|
|E|phone AC-010,013,018,020|MSP-67/70 expect whole Team stopped; update to scope-specific locks and member Save; exercise switch and group Save in production.|
|F|desktop AC-008,011,013,015,016,018,019,022; remote DC-17|Add started Team journey to scripted browser surface; check status on second node. R07 stale Terminate team in Settings, not sidebar. Search other Settings, switch and phone cases before broad runs.|
|G|project|Conversation order (rebuilt), catalog, typechecks, codegen, contract, licensing, hygiene, module graph ticket mode, demo coverage. Reuse guards IMP-67. Generated client + contract trigger fresh clone macOS workflow build and checks; runner-only signing excluded.|
|H|AC-034|Separate manager definition, design §Change Scope / step 9: inspect availability, do not install into user data.|
## Project execution discovery / live plan
Root TESTING.md §§Choosing, Cheap gates, Fresh-start, Environments; TEST-CATALOG.md kinds 1–5,9; root and server/web AGENTS.md, package.json scripts, server vitest and tests/e2e fixtures, web probe headers, docs/isolated-app-instances.md. Node 22 macOS, installed pnpm, one build/probe at a time after load check, server Vitest serialized env -i private HOME/TMPDIR. Real GraphQL + disk + scripted runtime, no provider secrets. Desktop isolated worktree instance only, phone production mobile-shell fresh output. Own temporary ports, DB and profiles; stop and delete only ours. No shell change; no live inference claim. FU-729-15 pre-existing per reviewer. Reroute supported mismatches; no tests deleted.

### SR-018 delta
4e2f800853 is decision documentation only. DEC-020 requires step 5d; H1 checks REQ-021 registrations against the supplied definition recorded at H (not an emulated chat). Actual chat H stays blocked until that new worktree is supplied. No live checkout use. Continue independent checks; prioritize a narrow real Studio case within TESTING.md load limits before failure-origin review.

C2: add DCM-730 to the same Studio module for individual + whole-Team read/no-permission and permission, stopped reads, message and CLI model evidence (027/030/035/037). Use the existing held Grok prompt; count new entries only. Filter this one test independently.

### Round 1 refinements
D0/E0/F0 = syntax-only authoring checks before D/E/F. Include AFS-003 (old pinned member was kept), DCR-003 (own-file proof), R07 (active lock, named stop, same-edit exception). MSP-61/63/65 remain stopped member, individual agent and Org respectively; switch-settings dirty edits still need only the shown member. B0 rebuild; G1/G2 cheap inventory gates; G3 server typecheck. No assertion deletion: DCM keeps exact root-only wire behavior with corrected descriptions, not an expectation that the UI emits a root-only Save. For C use DCM-729/730 in the gated module only. No test doubles for Studio authorization, tool binding, message routing, stop, actual process launch or readback. Route the missing implementation before the expensive isolated/live round.

## Round 2 (CRR-005)
IR-003/004 d1c91f2 on separate branch changes Project Task Manager package only; no external test catalog. Unchanged software diff f3c7a2d7cf..a99da8ce6a is ticket-only: reuse prior B/C/C2 and A, G1–3 subject to later test changes. Recheck H1 first (JSON exact registrations, skill routing, HEAD and cleanliness). H requires a private copy of that definition in an isolated worktree instance with live gate and designated sharing node; check the actual saved tree, manager chat, stop permission, continuation and separate resume approval. Supplement with SC-08/09 if cheap. Resume remaining plan; no merges or main agent checkout.

C3a/b (MP-001/003): durable gated DCM probes. Delay only the target real tree write; observe actual delivery or restore attempted before releasing it. Real Studio tools and public client input; never race saves from multiple tabs. A writer gate is test-only timing control. Expect next CLI to use the saved model; whole-Team catalog end must precede restored start. No application changes.

C3c extends DCM-729 with one test-local release refusal after real interruption, recording actual cancellation, MCP failure, persisted choice and interruption identity. No equivalent scripted CLI refusal targets that point; mock only releaseRuntime(false).

H setup: TESTING.md live node and docs/isolated-app-instances.md. OpenAI agent-flow (gpt-5.4-mini, H0); actual scoped tool calls, task, skill loaded by LOCAL_PATH import. Target workers only: scripted Grok cancel.jsonl and Codex high-effort catalog/turn recorder via isolated PATH so no personal login, deterministic in-progress worker. Test approval restricted to fixture task/teams, workspace board and runtime tools. Temporary journey because external agent package and paid manager behavior are not hermetic software tests. Capture only tool names, ordinary answers and selected tree fields, never headers/credentials or reasoning.

### Round 2 execution refinements
G5/G6: fresh shallow clone from 3ff45a7664. macOS personal arm64 unsigned release workflow and verifiers. Reuse its real embedded app and production mobile build as the artifacts under test, copying updated .mjs **tests only** before each applicable run. D/F: settings-refresh-desktop.mjs used removed Node Manager selectors, so use the current Manage Nodes Add form, new owner setup code for this isolated server, and Open. No personal/installed app. Extend AFS-003 with simultaneous working turns (AGY HOLD_TURN) then status subscription, member Save, new launch and mixed Team stop; use SSR-002 for keyboard, consent and neighbor. E: MSP-67/70. C3d: exercise MCP on exactly three members with persisted history across AGY → Grok, effort, refused invalid model/ID, three different statuses. Check first-hand CLI session events, not just tool acknowledgment.

H2 was a product-behavior failure, not a missing tool registration. H3 disambiguates the request as a saved change and checks the skill was actually read. H4 adds a separate user follow-up after node termination, even if the manager did not save. H5 removes the change entirely to isolate the stopped-Team consent rule (same initial delegation; explicitly request a message rather than a new delegation). These are independent scenarios, not a retry-to-pass policy. SC-08/09 extra live variants deferred pending reliable local behavior.

H5 control: the worker fixture replays Grok's initial held turn, not restoring a Grok session. Therefore use the **start** of resume (actual session/load and two same-ID active reads after the message), not successful worker delivery, to test the requirement to ask **before** resume. The manager had already sent with no settings summary or yes. For the next round, include load.jsonl on restore or an initially idle Codex worker so a positive authorized case can finish.
E1/G6: Electron deploys the mobile bundle to dist-mobile/public but repurposes dist. The phone probe and server read dist/public; a normal standalone build:mobile-web after G6 (E2) supplies it and both production phone cases pass. G9 found an unknown Vitest mock context; narrow it with instanceof and repeat the focused case and server typecheck.
