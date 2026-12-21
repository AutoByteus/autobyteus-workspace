# Implementation handoff — runtime-accounts-498

## Current implementation and upstream basis

**IR-007 · Local Fix complete · Return for independent source review.** Node-local accounts are listed by the identity the vendor reports. Add and Sign in run the vendor's command in a reconnectable terminal under the runtime row. Switch changes the selection, not the current turn. On the next input an idle process on an older sign-in or another account is retired and restored. A failed-turn card looks up a name and a matching reset without storing an email with the turn.

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498`, branch `codex/runtime-accounts-498`. Reviewed baseline IR-005 passed CRR-003 (`code-review-report.md`, `code-review-revision-record.md`). Subsequent API/E2E checkpoint 7c0fa0c126 predates the redesign. API-REV and DR: N/A; no downstream pass inferred.
- Basis here: `requirements-doc.md` (user approved SR-010), `investigation-notes.md` through E-40, `solution-revision-record.md` SR-009–012, `design-spec.md` and `solution-handoff.md` SR-012. `design-review-report.md` / `architecture-review-revision-record.md`: ARCH-REV-007 returned AR-014–018; ARCH-REV-008 passed SR-011; ARCH-REV-009 passed SR-012 with AR-021 Low. User approval of the technical corrections follows the architecture pass rule. UI authority: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-accounts-redesign-498/ui-ux-spec.md` and its prototype, not the original 498 mockups.
- `implementation-revision-record.md` IR-007. Current source f4c69cec85; focused rework delta `cab3b68065..f4c69cec85`, cumulative `4f85e08da4..f4c69cec85`. Earlier merge e7372ed79c and redesign `e7372ed79c..4996fcd8b8`; IR-006 evidence fe9fc6b23e, IMP-17–20. No rebase, push, merge into personal or release.
- Classification **confirmed task_size=Large, architectural_risk=High**: four runtimes, process lifetime, concurrency, protected folders, data-loss guards, typed contracts, node access and UI. Code Review route; direct-route self-review N/A. No further design escalation.

## IR-007 — CRR-004 local fix

Trigger: Code Reviewer `code-review-report.md` and `code-review-revision-record.md`, round 4 full re-audit of IR-006, Fail / Local Fix. Basis SR-009–012, ARCH-REV-007–009, API-REV and DR N/A. No data transition, auth, terminal-session or new diagram/API changes. No base merge this round. Classification rechecked and unchanged.

| Finding / scope | Correction in f4c69cec85 | Recheck |
| --- | --- | --- |
| CR-010 High / UC-006, 008, L-17 | `nameOfIdentity` formats both the failed and active name as email · organization when emails coincide. `TurnFailureSegment.vue` uses it in guidance as well as on the account line. Settings notes retain their separate approved parentheses. | Same-email North/South signed-out regression; IMP-22 |
| CR-011 High / UC-001, 009, L-7 | `RuntimeAccountReadings` uses the latest result when present, otherwise checking on installed runtimes. Only missing runtimes or an explicit not-required answer show the dash. `AgentRuntimeStatusService` promotes a version-only pass if a user opens the page during it; the same generation guard and one version read serve both. Background checks alone start no sign-in reads. | Background → list → pending page check; page crossing a pending background check; prior results retained; install and direct-start fixtures; IMP-22 |
| CR-012 Medium / AC-001–010 | Scope test and framework guard now name `resolveInputReadyAgentRun`. Readiness and platform lifecycle tests require runtime, default id, revision and builder. Host asserts `RuntimeAccountRunMover`. Default test environment is a typed identity transform, so imports after module reset do not require a singleton. The status fixture still resolves the real test instance at use. Restored the base peer report identity assertion. | All seven files in CRR-004 table included in IMP-21; no weakened match or test skip |
| CR-013 Medium / ACP ownership | `AcpSessionLauncher` asks the launch profile's relay for `hasOwnSignIn` and its runtime kind; a relayed launch still has no local process account. No vendor-specific name or exception to the guard. | Unchanged ACP neutrality guard, launch and relay checks |
| CR-014 Low / obsolete code | Restored `VaultName.vue` from 4f85e08da4; no runtime-rename reference or change of localization owner. | Zero base diff, KeyVault.spec.ts |

### IR-007 test impact plan (before edits)

CRR-004 Local Fix, CR-010–014, same Large/High. From TESTING.md and the catalog: conversation-view / settings / updates (same-email card and cold account checks), app-runtime / agent-runs / runtime-management / agent-tools / acp-runtime / others (scope, default environment, injection, launch ownership, guards, helpers). Search tests for nameOfIdentity, failure card, VaultName, checkInBackground, runtime-account-fixtures, beginAcquire, launcher and run resolution methods. Add card and pending-check regressions; update the seven changed-contract cases/files in the review, restore the base list assertion and retain the ACP neutrality check. Run the five named unit folders and architecture/others with isolated test data, plus affected web specs, type and structure checks and rendered controls. No base update. Earlier terminal, lifecycle, history and schema results remain applicable where not intersecting.

Disposition: regression coverage added for CR-010/011. Updated the two installed-but-unread expectations and CR-012 contracts; removed the obsolete private-id fixture from the list-tool assertion. Unchanged guards and other tests in the named groups are Still Valid. No change to prior E2E ownership or live gates. Reused unaffected checks in IMP-17–20 and the prior review; no broad release or real-account runs.

### IR-007 checks and frontend feedback

IMP-21-contracts.txt and IMP-22-render.txt at 61d8d05638 contain commands, counts and log locations. Local macOS arm64 on 2026-12-21; Node 22.23.1 / pnpm 10.28.2, synthetic stand-ins, isolated server-test HOME. Counts overlap.

| Check | Revision | Observed result |
| --- | --- | --- |
| IMP-21 red | cab3b68065; then new regression tests over unchanged source | Reproduced 12 stale cases and one ACP guard failure, wrong account separator, wrong uninitialized state and absent foreground reading when the background pass overlaps. |
| IMP-21 focus and web | f4c69cec85 (before final comment) | All 162 server and 132 web tests passed. Includes both new high-priority cases, all seven CR-012 files, unmodified ACP guard and Key Vault. |
| IMP-21 requested groups | f4c69cec85 | **1,236 passed; 1 failed** in `tests/unit/{application-platform,standalone-application-host,agent-tools,e2e-helpers,runtime-management}` and `tests/architecture/others`. The only failure is the existing `node-access-boundaries.test.ts:117` NAS-83–89 coverage gap identified on the base in CRR-004. No guard disabled or changed for this gap. FU-006 (build-release, unrelated) was outside these groups. |
| IMP-21 extra consumers, types, boundaries | f4c69cec85 | 157/157 shared ACP, relay, catalog, availability and resolver tests passed. Package typecheck scripts passed, zero production errors, same server/web test baselines 773/85. Web and localization guards, literal audit, catalog and integrated cycles passed. Zero new pairs and the same four dispositions as IMP-19. No production file crosses 500 nonempty lines. |

IMP-22-render.txt and four PNGs: Nuxt dev on loopback with real row, Accounts cell and card, manager column rules and synthetic actions and responses. Inspected English and Simplified Chinese at 1280 × 960 and 390 × 844. Confirmed North and South remain visually distinct on the signed-out card, the pending account shows Checking instead of a dash, and known lines retain Switch while updates are checked. Pressed Switch and saw the working note. No browser errors or horizontal overflow. This preview did not use a provider or a real node. The restored vault component is covered by the settings spec, not a separate live vault interaction.

## Base integration and ownership

Merged origin/personal at 4f85e08da4 into 7c0fa0c126, not the reverse. IMP-17 lists the 22 conflicts. Kept upstream version and with-account check scopes and generation guards, DeepSeek-only `key`/`readKey`, process-group termination and the Save transition lane. Preserved member termination announcements except when quietly moving before the next input. Kept the auth choice, auth setting, key-refusal hook, API-key notice, previous-version action and key-vault-runtime-tool probe **removed**. Reconciled harness conflicts against the new base, not as proof of the new scenarios. Regenerated the client. Merged-base reruns were limited to intersecting paths; unrelated prior lane evidence remains historical.

## Reviewed behavior implementation trace

Server paths are relative to `autobyteus-server-ts/src`; UI to `autobyteus-web`. Scope Guardrail and Change Scope respected.

| UC / acceptance | Outcome and owner | Implementation evidence |
| --- | --- | --- |
| 001, 009, 010 / AC-001, 002, 013 | `runtime-management/runtime-accounts`: RuntimeAccountsFile stores one atomic account list. Identity fields and equality have one owner. RuntimeAccountReadings and the GraphQL types return the four modes. Non-local reads bypass the file. The Settings row and its consumers tolerate no active line. | 7f6c9511bf, caeab0c9c8, e1411a36ce; IMP-18 status, strategies, discovery and mounted page |
| 002, 011, 012 / AC-003, 015, 016 | RuntimeAccountActions and RuntimeSignInTerminal run login argv without a shell, retain bounded in-memory output and wait for group exit before reading, signing out or removing. Pending Add is not a selection. The node-gated WebSocket shares the terminal codec. AgentRuntimeSignIn uses xterm with shared appearance/transport; setup targets the current id. | baf9e418c7, caeab0c9c8, e1411a36ce, 4bd2b0db0b, 1eb9c3de02; IMP-18/20. End-to-end gate and vendor checks remain. |
| 003–005 / AC-004–006 | AgentRuntimeStatusService checks the target before selection. RuntimeAccountRunMover owns busy/unknown handling. Standalone transition and configured-member readiness cover quiet end and restore, including concurrent callers. Codex shares by account, sign-in revision and canonical folder, including leases first created by a status read. | 5e886fbf00, 4bd2b0db0b, 181ceedbda, 4996fcd8b8; IMP-17/18 owner tests |
| 006, 008 / AC-007, 008, 010 | Each backend stamps the generating process at terminal ERROR for late classification. Only `account_identity_id` (optional) follows a failure into presentation, memory, history and replay. AvailableAgentRuntimesService isolates a targeted reading. TurnFailureSegment resolves the email after the reading, uses nodeRuntimeReading.resetOf and the shared nodeAccountIdentities lookup; signed-out guidance depends on the selected line. | 5e886fbf00, e1411a36ce; IMP-18 server failure/stream tests, contract build, web matching and cards; IMP-20 |
| 007 / AC-009; AC-012, 014 across 002–005 | Removal checks protected lines and history before ending idle runs, sign-out and deletion. It cannot remove a working or signing-in line. Shared history links and settings policy remain from SR-006. | 7f6c9511bf, caeab0c9c8, cad9c89b11; IMP-18 disposable homes. Real cross-account continuation is not established by these checks. |
| All / AC-011 | Account homes separate; credentials remain vendor-managed. No login transcript stored. Settings and card identity lookups, not trace fields, carry email. Agent-visible notices do not get account names or paths. | IMP-18; independent leak sweep and remote validation still required |

## Design health, compatibility and stored data

- Feature / No Design Issue Found / No Refactor Needed confirmed. No new design deviations or dead-code follow-ups. Credential variable lists and the import-free mover remain single owners. The status service delegates the terminal, mutations and readings. GLOSSARY, server agent-runtime docs and web Settings updated at f5b10da7b1.
- AR-019: advance identity revision only after save; unreadable selection rejects the next input without ending the conversation. AR-020: used corrected process account, slot key, platform and cycle contract. AR-021: added `everyGroupMemberEnded` and tests in utils/process-tree; earlier table API unchanged. Linux command PTY holds the slave through exit and stops its child on hold-open failure. Windows server means WSL Linux, not a native Windows PTY.
- **Directly Usable — No Migration** (design Data Contract). No account file means the user's own sign-in. Existing traces without an id remain readable; a record without an identity cannot borrow a reset from a several-account reading. No migration for the unreleased shapes, no rename/label readers, per-account usage, copied command or compatibility shims. Dead superseded production paths removed; the old API/E2E fixtures are not a production compatibility path.
- Rechecked the project design and source limits. IMP-19: max 500 effective lines; split the member failure type without importing the live-run class into support. Three churn signals reviewed: RuntimeAccounts delegates persistence and strategies, the Accounts cell delegates terminal transport, and useTerminalSession shrank. No new reciprocal pairs, unchanged file groups. Four existing folder-group advisories retained for one-way owner calls; see dispositions in IMP-19.

## IR-006 test impact plan

Resume under SR-009–011 / ARCH-REV-008, Large / High, with the Linux amendment subject to review. Integrate 4f85e08da4 by merge first. Recheck both sides at the runtime status/generation, launcher/relay, standalone transition, member quiet end/announcement, Settings/key, setup and GraphQL boundaries. Search direct and indirect users of the retired flags, labels, account IDs, sign-in lifecycle and terminal session APIs across packages. Cover storage safety, revision/identity, argv, terminal exit/drain, commands, close and expiry with synthetic identities, disposable directories and stand-ins only. Exercise failure contracts through memory, stream, replay and web presentation; check Settings renders, interaction, locale and widths against the approved redesign. Re-run generation, build/type checks, integrated module cycles and catalog. Reuse earlier non-intersecting evidence; API/E2E retains independent validation and live evidence.

SR-012 accepted (ARCH-REV-009). Added terminal, process-tree and Linux hold cases. Existing catalog groups and search decisions in the historical appendix apply except as superseded here. Rechecked affected tests with repository searches (`rg` over tests, __tests__, specs and probes) for retired names, strategies and all changed owners. Tests remain in their feature groups.

| Groups / affected names | Decision |
| --- | --- |
| runtime-management, agent-runs, codex-runtime, claude-runtime, grok-runtime, antigravity-runtime, acp-runtime, collaboration, teams, orgs, app-runtime / processAccount, beginAcquire, endIfNotCurrent, resolveInputReadyAgentRun, startForInput | Needs Update: explicit environments, new revisions, typed backends and lane fixtures. Add lifecycle, active/unknown, duplicate, save failure, interrupted Add, different-line removal and revision coverage. Keep nonintersecting control/turn scenarios. |
| terminal, server-lifecycle, node-access / PtySession, whenEnded, process-tree, terminal codec and transport | Still Valid: shell and workspace checks. Add group state, one-command end/drain, multi-window detach, timeout, cancellation and mocked Linux open failure. Independent WebSocket gate tests to API/E2E. |
| settings, updates, app-pages, web-shell, build-release, phone / account, supportsAccounts, rename, signInCommand, cancelAgentRuntimeSignIn, auth, key, readKey | Replace obsolete hint/label tests with account actions, modes, terminal and bilingual note cases. Update notification mocks, generated client, localization and demo inventory. No resurrected auth tests. |
| streaming, stream-contracts, memory, run-history, conversation-view / account_label, account_id, account_identity_id, resetOf | Replace label propagation checks with opaque identity checks. Update failure, parser, classification and card fixtures; retain no-id records. |
| others / catalog, cycles, shared dist | Still Valid; rerun against integrated HEAD. Earlier groups not touched by these changes retain their original decisions. |

## Checks run and limitations

Local macOS arm64, Node 22.23.1 / pnpm 10.28.2; temporary homes and stand-ins. No installed real vendor sign-ins, sign-outs or identity reads. No new dependency. Build-created untracked SDK output and the other owners' ticket artifacts were left alone. All counts below are separate runs, **not additive**. Exact commands, selected paths, outputs and revisions in `evidence/`:

| ID | Coverage | Result |
| --- | --- | --- |
| IMP-17-merge.txt | e7372ed79c check scopes, discovery, GraphQL, members/lanes, Settings and updates | 218 + 23 server and 44 web passed; generation/build and integrated cycle check passed |
| IMP-18-checks.txt | Four strategies, store, terminal and backend paths; activated accounts and failure data; typed client, UI, demo and contracts | 785 server across 60 files; affected subset reruns 123, 60 and 52 passed. 143 terminal package tests and 13 on the amended PTY file passed. 144 web passed. Server and web baseline gates passed (0 production errors; existing test baselines 773/85). Codegen, contract dist, catalog, guards, icons and demo build (283 operations) passed. |
| IMP-19-structure.txt | `git diff --check` and integrated `pnpm check:module-cycles` at 4996fcd8b8 | Pass, 0 new pairs, 4 reviewed folder advisories. Removed interim file-group growth. |
| IMP-20-preview.txt and PNGs | Real Nuxt components, synthetic responses in headless Chrome | English and Simplified Chinese, 1280 × 960 and 390 × 844; no browser errors or horizontal overflow |

### Frontend rendered-result check

Used the approved redesign's row and account cell, manager container columns, adjacent Settings controls, existing workspace terminal appearance and failed-turn presentation. In Nuxt dev on loopback, inspected relative emphasis, email wrapping, status dots, in-use and signed-out lines, Sign in, unreadable fallback, failed-turn name, Switch and the working note. Opened Remove, verified confirmation focus and refusal, dismissed with Escape, started Add, sent Enter to xterm, resized and closed. Confirmed one input frame and terminal disappearance. An initial isolated harness omitted the manager's grid variables; restored the actual scoped rules in the harness and verified aligned desktop columns and stacked phone layout. Mock actions, GraphQL and WebSockets only; this does not prove a live browser redirect, desktop shell, full Settings navigation or device keyboard.

## Independent coverage still required

- Code review first. CRR-003 passed IR-005 only; CRR-004 returned IR-006 for this local fix. The new design replaces earlier label and auth assumptions, including the old UI reference and the old copy mapping.
- API/E2E must update the pre-redesign checkpoint (notably `tests/e2e/helpers/agent-runtimes-e2e-harness.ts`, `runtime/runtime-management/{runtime-accounts-graphql,agent-runtimes-graphql,agent-runtimes-sign-in-before-check}.e2e.test.ts` and the web Settings probe). Replace old rename/usage, old action shape and command-hint scenarios; independently verify AC-001–016 with isolated programs. Include node-gated WS reconnect/input/resize, Linux drain and surviving browser, stale/late reads, switch under work, replay and opaque-id privacy, removal, history retention and pending cleanup. No broad suite or API/E2E sign-off here.
- The vendor programs themselves and a second real account were not exercised. DEC-009, ASM-001/002 remain the user's checks together with API/E2E, after automation and only with the user ready. Antigravity multi-account remains disabled outside macOS (ASM-003). Use prior design evidence E-40 for the throwaway Linux prototype, not as production execution evidence. Return any vendor incompatibility to Solution Designer. No release authorization.

---

## Historical validation appendix (IR-001–005 only)

The earlier test inventory and receipts below preserve what was run; they do not specify today's behavior. See the revision record for previous findings. IR-006 above overrides all old scope, copy, routing and pending integration statements.

### Prior test impact plan

Initial inventory before code edits at 37759a4616. TESTING.md / TEST-CATALOG.md; search across all layers, including gated and UI tests (rg -l on *.{test,spec}.* outside archived tickets, mapped to catalog folders). Design SR-005.

| Picked groups | Reason / cross-cutting kind |
| --- | --- |
| runtime-management, claude-runtime, codex-runtime, acp-runtime, grok-runtime, antigravity-runtime, autobyteus-runtime, deepseek-runtime, app-config | Strategy/availability and launch inputs, backends, key routes (1, 3, 10) |
| agent-runs, runtime-switch, collaboration, teams, orgs, app-runtime, background-tasks, restart-resume, llm-providers, work-journal, skills | New dependencies, restore and quiet endings, model router (1, 4) |
| streaming, stream-contracts, conversation-view, run-history, phone, memory, ts-memory, projects, user-files, context-files, migrations | Failure label, stored trace and replay (4, 6) |
| settings, updates, web-shell, app-pages, build-release, server-lifecycle, remote-collaboration, node-access | GraphQL, iOS demo, update checks, startup composition, relay (3, 5, 9) |
| run-settings, token-usage, composer, computers, workspaces, mcp-and-tool-lists, agent-tools, ts-other, compaction, agent-packages | Additional name hits; check indirect fixtures for changed dependencies |
| others | Always, including cycles, tracked imports and codegen |

Unpicked: memory-sync, agent-definitions, file-explorer, terminal, app-catalog, app-sdks, remote-access, extensions, ios-app, android-app, desktop-shell, message-gateway, ts-llm, ts-tools, ts-agent: no changes to those features or boundary clients identified.

| Search terms / hit families | Decision | AC / reason |
| --- | --- | --- |
| AgentRuntime{Account,Status,SignIn,Strategy,Operation}, account, accountState, start/cancelAgentRuntimeSignIn, START/CANCEL_AGENT_RUNTIME_SIGN_IN, start/cancelSignIn, readSignIn, readUsageLimits, holdClient, runRuntimeCommand, RuntimeProcessOperation, AvailableAgentRuntimes, runtimeAvailabilityStore, AgentRuntimeRow, updateNotificationsStore, updateAutomationStore, UpdateChecksCard | Needs Update: status service, strategy, resolver, availability, AgentRuntimesManager, readOnly, update and runtime GraphQL fixtures expecting one account or old signatures; Add temp-home account lifecycle, mode, refusal, inherited env, page actions and statuses | 001–004, 009–013 |
| AgentRunBackend, RuntimeNotSignedIn, beginAcquire, CodexAppServerClientManager, CodexThread, ClaudeSdkClient, ClaudeSession, AcpSessionLauncher, AgyAgentRunBackend, listAntigravityModels, runAcpExtensionRequest, listModels, readUsage | Needs Update: client, thread, session and launcher test constructors/calls; Add slot separation, cleanup, per-launch account; Still Valid: existing user skills, relay, process and renewal guarantees | 004–006, 009–013 |
| StandaloneRootMessageDelivery, AgentRunManager, StandaloneAgentRunRoot, AgentRunCommandCoordinator, AgentRunService, AgentRunLifecycle, LiveAgentRoot, ConfiguredAgentExecutionHandle, TeamMemberRuntimeSwitch, RootTeamRun, ApplicationConversationRuns, ApplicationExecutionScope, ModelRouterAgent, buildStudioServer, resolveAgentRun, resolveCommandReadyAgentRun, BusyRun, BackgroundWork | Needs Update: direct constructors and input stubs; Add mover, concurrent team input, id resolution and Remove through roots; Still Valid: live-only notice and activation tests | 004–006, 008–009 |
| TURN_FAILED, TurnFailure, key_problem, AgentRunCanonicalFailureObserver, ExternalRuntimeMemoryWriter | Still Valid: unlabeled failures, saved traces. Add labeled standalone/member live, replay, continuation and card cases | 007–008, 010 |
| Remaining picked tests and incidental search hits | Still Valid: no change to unrelated functionality or prior semantics outside changed signatures | All |

First check: IMP-01, new-store first conversation vs existing-store control, from E-20 folder prototype. No real sign-in, sign-out or usage reads. Broad executable and API tests belong to API/E2E.

### SR-006 / IR-002 Test Impact Plan update

Same groups and search as IR-001. Add AC-014 to the runtime-management and CLI group checks above. First: IMP-02 (MP-004), real agy with throwaway home, fresh Default, account symlinks, no real credentials, local Gemini responder. Inspect creation of the database and both sidecars by path metadata only. Also check the existing-store control. If confirmed, cover shared directories, missing DB, concurrent preparation, wrong links, refusal before ending runs, and initial conversation resume before/after Remove. Existing settings-link behavior stays valid.

IR-002 additional search: nodeRuntimeReading, readNodeRuntimes, resetOf, forgetNodeRuntimeReading, TurnFailureSegment. conversation-view: Still Valid for legacy trace, scope, model and unknown cases. Add IMP-03, same runtime/model with distinct blocked deadlines in two accounts, immediate Continue and replay. No frontend or wire-format recovery beyond approved design until the owner settles the reset source.

### SR-007 / IR-003 Test Impact Plan update

Same groups as IR-002. Search for nodeRuntimeReading, availableAgentRuntimes, turn_failure, turnFailureHandler, TURN_FAILED, AgentRuntimeStatusService (81 matching test files before this delta). Still Valid: old records and entries without ids, explicit picker refresh, existing relay and Model Routing choices. Needs Update: status and action fixtures, cache and presentation payload assertions where signed-in; Add: AC-007/008 identity match across the raw trace and card (mismatch, forced read deduplication, Use invalidation, old records and API/relay), AC-013 stored list without vendor action. Cover size and cycle fixes from IMP-05. No real accounts.

IR-003 addition — settings: VaultName is the approved shared rename control. Its useVault dependency supplies only useLocalization.t but throws without the Vault panel. Keep KeyVault.spec.ts Still Valid and add AgentRuntimesManager coverage in its own tree. No changes to key operations, state or behavior. Agent-tools and remote-collaboration: keep existing AC-009 non-disclosure assertions on actual local/peer tool results, while testing the new reset selector separately on the UI report.

IR-003 final: Add mover tests in agent-runs and account folder/operation tests in runtime-management. Needs Update: demo/graphql/unreachable-operations.json for the four new desktop-only mutations (build-release and phone); no native iOS edit. Existing demo source test Still Valid. Constructor/call fixtures updated where needed to compile tests, including six server E2E support sites. No E2E scenarios executed or authored. Legacy E2E queries and assertions needing API/E2E work are listed below.

### SR-008 / IR-004 Test Impact Plan update

CRR-001 CR-001–009: same inventory as IR-003. Additional search: isModelBlocked, processAccountId, account_label, endAgentIfQuiet, endIdleRunsOn, useAccount, UseAgentRuntimeAccount, RuntimeAccountRunMover, accountForRead. Needs Update: runtime-management, agent-runs, compositions, available-agent-runtimes, Settings fixtures for new reading/count. Add failure stamping at backend exit, unavailable metadata and repair, shared-history default symlinks, active/inactive/removed late reads, working/idle/unavailable counts and rendered note. Add root quiet-end, standalone input and member projection checks. Still Valid: API-key bypass, handoff and routing, replay, generated types check, demo inventory, release guards. No credential or real-account actions.

### CRR-002 / IR-005 Test Impact Plan update

Settings: search for AgentRuntimeAccounts, switchedWorking and account-switch-note. Needs Update: AgentRuntimesManager.spec.ts checks the English third sentence by substring. Assert the exact joined English note and add the full zh-CN case (REQ-006, UXJ-005, VIS-021). Still Valid: existing zero/null counts, localization catalog and all other IR-004 checks. Recheck the rendered note with the isolated browser fixture. No schema, backend, catalog, or vendor actions.

### Prior checks run

| Check | Command / commit / environment | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `bash /tmp/ra498/probe.sh` (full command in evidence), 37759a4616 + E-20, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | DS-002/004/007 folder contract, REQ-006/008 AC-005/009; no app or provider accounts | Fail, exit 1. evidence/IMP-01-first-conversation.mjs and .txt, commit 139ad22cb5. Compare `"rolloutPreserved":true` vs `"rolloutPreserved":false`. |
| IMP-02 | `env -i PATH="$PATH" python3 tickets/in-progress/runtime-accounts-498/evidence/IMP-02-agy-history.py`, fd3d09f28c, Darwin arm64, agy 1.6.1 | MP-004 SQLite placement only, disposable home, synthetic configuration | Probe exit 0. evidence/IMP-02-agy-history.txt: `"linkIntact":true`, DB, -wal and -shm in Default, Work empty for missing and existing targets. Unlinked control in Work. CLI exited 1 before model call; no turn success claimed. |
| IMP-03 | `node tickets/in-progress/runtime-accounts-498/evidence/IMP-03-reset-source.cjs`, fd3d09f28c, Darwin arm64, Node 22.23.1 | Card lookup, real web module, stub Apollo; same model, two accounts | Fail exit 1. evidence/IMP-03-reset-source.txt: rows with `"queries":1` on Work and `"queries":3` on Default show opposite deadlines. |
| IMP-04 | `bash tickets/in-progress/runtime-accounts-498/evidence/IMP-04-codex-first-use.sh`, 4e001802ed, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | Strict isolated TS compile of manager and IMP-01 session driver with production folder code and local responder | Pass exit 0. evidence/IMP-04-codex-first-use.txt: `"resumeAfterRemove":"found","rolloutPreserved":true` for both initial states. DI-001 resolved at this boundary. |
| IMP-05 | `pnpm check:test-catalog`, `pnpm check:module-cycles`, `pnpm check:module-cycles --ticket`, nonblank line counts; 3183d9647a vs 37759a4616, Darwin arm64 Node 22.23.1 pnpm 10.28.2 | Catalog and source checkpoint | evidence/IMP-05-checkpoint.txt: 3665 tests OK; integrated comparison exit 2 (origin/personal 673baca1f7 not contained in HEAD). Ticket-only exit 0, `new reciprocal folder pairs: 0`; four advisory groups and three size overruns above. |
| IMP-06 | Web Vitest selection and `pnpm -C autobyteus-web typecheck`, 0a56b8d4cb | Settings, localization, Vault, automation, live/legacy failures, matching, retry sharing and cache invalidation | IMP-06-web.txt: 7 files, 111 passed. Production 0, test baseline unchanged 85/35; gate PASS. |
| IMP-07 | `bash /tmp/ra498/show`, 0a56b8d4cb, Nuxt dev, Chrome, macOS 2026-12-21 | Render and interact with production rows and replay card, synthetic data | IMP-07-browser.txt, IMP-07-preview-inputs.txt, IMP-07-{desktop,refused,narrow}.png. Widths match, `browser errors: []`. |
| IMP-08 | Isolated Vitest (full selection and wrapper in evidence) c8a9778d1c; affected tests and `pnpm -C autobyteus-server-ts typecheck` c51c13ee88 | Manager, launch, status, tool filtering, failures, movement and ownership | IMP-08-server.txt: 815 passed, four 5 s timeouts in team-remote-delegation during parallel checks. Same suite alone 16/16 passed, no timeout increase. Transition/mover selection 5 files 134/134 passed (overlap, do not add). Production 0; baseline 840/272 unchanged, gate PASS. |
| IMP-09 | `pnpm check:test-catalog`, module checks, diff and nonblank counts c51c13ee88 | Source boundaries and catalog | IMP-09-boundaries.txt: 3667 test files OK, no whitespace errors, ticket 0 new pairs, integrated exit 2. |
| IMP-10 | `DOTENV_CONFIG_PATH=/dev/null pnpm -C autobyteus-web codegen:check` c8a9778d1c; both contract packages `pnpm -C … test` c51c13ee88 | Generated web schema and contracts | IMP-10-contracts.txt: graphql.ts is current, presentation 32/32 and team stream 12/12 passed. |
| IMP-11 | IMP-04 command on c51c13ee88 after shared path rechecks | Production account folder code, disposable Codex 0.179.0 with loopback responder | IMP-11-codex-recheck.txt: both initial states `"resumeAfterRemove":"found","rolloutPreserved":true`. |
| IMP-12 | mobileBuildChecks before 69a9672f6f and after d24cbfee51; demo build, guards and module checks on latter | Desktop schema impact on phone; localization, icons and final ticket comparison | IMP-12-demo-guards.txt: four missing operations corrected, 8 passed, 283 compiled operations covered. Four guards exit 0. `pnpm check:module-cycles` exit 2 as origin/personal 673baca1f7 is not contained; `--ticket` exit 0, same four dispositions as IMP-09. |
| IMP-13 | Disposable server unit selections 60b7081827 and d75f6ba97c, exact Vitest wrapper/arguments in IMP-13-failure-and-movement.txt | CR-001–006, 009, routing isolation and affected suite rerun | 23 files/361 and 4 files/38 passed. Red switch-back reproduction 60b7081827 + pending case, then 13 affected files/183 passed at d75f6ba97c. Overlapping rerun, not additive. |
| IMP-14 | Settings Vitest and web typecheck 912ba682dd, `bash /tmp/ra498/v8/show` 8b9bede8b3, web guards, codegen:check and demo build 60b7081827, macOS arm64 2026-12-21 | CR-004 note, generated schema and inventory | IMP-14-switch-note.txt, IMP-14-preview-inputs.txt, IMP-14-working.png and IMP-14-working-narrow.png. 42 tests passed, typecheck PASS (unchanged baseline), 283 demo operations covered. |
| IMP-15 | d75f6ba97c server typecheck and catalog; 5919333af6 tsc, import checks, focused Vitest, diff and both module comparisons | CR-006–009, cumulative boundaries | IMP-15-structure.txt: typecheck PASS (0 production, 840/272 test baseline), catalog 3667 OK; final production compile and 57 tests passed. Optional noUnused exit 2 only outside changed files. Integrated module check exit 2: origin/personal f32c94c351 not integrated. Ticket exit 0: 0 new pairs, same four dispositions. |
| IMP-16 | 79e2a672d3 + regression test, then a54de9833e. Nuxt Vitest, zh-CN Nuxt dev preview, localization guards, catalog, cycles (macOS arm64, 2026-12-21) | CRR-002 CR-004 exact note joining | Evidence 7ee2c79acb, IMP-16-note-locales.txt and IMP-16-zh-{wide,narrow}.png. Before: `它。 正在`. After: `它。正在`. 37/37 passed, no browser errors, guards and catalog OK. Ticket comparison 0 new pairs, same four dispositions. Integrated check still exit 2 pending base integration. |

IR-005 was a local copy fix. No broad suite, typecheck, codegen or server rerun; no schema, dependency, locale catalog, or API change. Earlier checks below the UI boundary reused.

IR-003 evidence committed 69a9672f6f (06–11) and f1a5dbb9b3 (12) in evidence/. Excerpts include commands, commits and full log locations. Earlier failed probes and IMP-05 describe prior checkpoints, not current results. No merge performed: Delivery to rerun integrated cycles after base integration and recheck changed intersections, not every passing suite.
