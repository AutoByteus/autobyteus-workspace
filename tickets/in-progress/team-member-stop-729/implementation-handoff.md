# Implementation Handoff — autobyteus-729

## Upstream Artifact Package

- Paths below are relative to `tickets/in-progress/team-member-stop-729/`. Branch `codex/autobyteus-729-team-member-stop`, worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, base `37759a4616`. The user explicitly requested continuation after the pause.
- Basis: [approved requirements](requirements-doc.md) through SR-016, including [agent-tools-proposal.md](agent-tools-proposal.md); [investigation](investigation-notes.md) including the December 21 rebase; [solution history](solution-revision-record.md); [design](design-spec.md) SR-017 (3afe4e053a). Product authority: [round 4](ui-review-sd-round-4.md), design repo personal cdced301, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md` and its references. SR-008: no desktop sidebar redesign.
- Independent architecture review applicable: [design-review-report.md](design-review-report.md), [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-005 **Pass**. AR-011: no imports of execution/task from running. No rework trigger. Architecture-owned local report edits are not part of this implementation commit.

## Current Implementation Summary

Initial baseline **IR-001**, [implementation-revision-record.md](implementation-revision-record.md). Solution SR-017 / architecture ARCH-REV-005. CRR, API-REV, DR and triggering findings: N/A.

- A Settings stop names the selected member or the whole Team explicitly. The node accepts only stopped scopes for changes from Settings; **Save never stops work**. A live ordinary Team can save a stopped member. A Team-wide edit requires the Team stopped, applies to all members except direct exceptions in this edit, and warns about overrides it would remove.
- Three opt-in tools let the exact delegator inspect status, read choices and change choices of local delegated runs. The node—not the tool client—decides whether it can stop the targets, rechecks activity, and orders the write with delivery. Defaults protect running work. No new authorization for peer or unrelated runs.
- Source: earlier status work including 39767a9740, 384a3e7669 and guard cases; 5d46c4005f member stop, 65af8eb7f3 save plan; f798f77f23 node, tools and bindings; 8a5b422eea integration, journal and tighter baseline; 27ced4a686 desktop, phone, demo and docs; 1e40559254 stop routing hardening and removal of a type cycle. Use `git diff 37759a4616..1e40559254 -- ':!tickets'` for the whole implementation, not just the post-pause commits.

## Routing Classification

- Task size **Large**; architectural risk **High**, **Confirmed** against design §Task Size And Architectural Risk. The cross-package GraphQL rename, per-agent and per-Team lifecycle serialization, live commits, access boundary and desktop/phone behavior all remain material.
- Selected route: **Code Review**. Direct-route lightweight self-review: Not Applicable. New design escalation: None. Changes stayed within the approved Scope Guardrail: Yes.

## Reviewed Behavior Implementation Trace

| UC ID | Outcome | Implemented production path / key files | Result / notes |
| --- | --- | --- | --- |
| UC-001 | Composer interrupt still ends just the turn | Existing INTERRUPT_GENERATION, interrupt command | Unchanged; prior SGD evidence only |
| UC-002 | Stop the focused Team member | ExistingRunConfigEditor / MobileRunSettings → useRunStopAction → agentTeamRunStore.stopTeamRunMember → GraphQL / TeamRunService → RootTeamRun → FlatTeamExecutionManager → configured handle | User stop releases one handle, reports offline, idempotent while stopped; application Teams refused |
| UC-003 | Stop the copy member only | delegatedLaunchRows → delegatedLaunchDraftStore.stop → same member mutation | Own liveness; even an empty member ID cannot promote to whole-Team stop |
| UC-004, UC-005 | Save a stopped member while others continue | teamScopeEditable + store canSave; updateTeamRunSelections → StudioRunModelConfigService → AgentTeamRunManager → TeamLaunchSave | Active targets refused, including idle; validation precedes durable commit and swap |
| UC-006, UC-008 | Team stop belongs to the Team view | ExistingRunSettings / MobileRunSettings headers and Team view, run status, existing termination | Live root locked even if every member stopped. Restart closes confirmation, keeps draft, rechecks edited scopes |
| UC-007, UC-009 | Team updates, previews and loss confirmation | existingTeamModelConfigDraft, teamChange, existingTeamConfigActions, useExistingSettingsSave, TeamChangeConfirmDialog / MobileTeamChangeSheet | Own and delegated Team drafts use one rule. One Save per copy; Cancel on k keeps k and later drafts. No prompt just for followers |
| UC-010 | Direct member edit; Reset follows the Team | resetMemberToTeam → resetMemberOverride; draft and store actions | Same draft semantics on copies and started Teams |
| UC-011 | Reactivate with the saved launch | RootTeamRun admission, ordered activation fences, configured handle ensureReady | Waiting delivery resumes after commit; doubled runtime, not a live provider |
| UC-012 | Phone This agent / Team | MobileRunSettings, MobileSettingRowShell and shared details in the sheet | Same locks and scope-sensitive stop; no new sidebar |
| UC-013 | Run-list and individual stop preserved | Existing run list / individual stop path | Adjacent regression checks below |
| UC-014 | Live Team never offline solely from member stops | collaboration-stream-contracts aggregate, live Org container, teamSettingsActivity and demo root liveness | All stopped members with a live root → Idle, not Stopped |
| UC-015 | Read saved choices | get_agent_runtime_model → DelegatedRunResolver + DelegatedRuntimeModel | No start; validated caller and run |
| UC-016, UC-017 | Change only valid, different choices | update_agent_runtime_model → RuntimeChoiceCheck → shared save with idle or explicit all; standalone lifecycle lane / Team transition / member fences | No silent abort of busy work. Reports interruptions, including on failure; no partial settings write |
| UC-018 | Read own delegated activity | get_agent_status → DelegatedAgentStatus → runOwnActivity and delegatedRunStatusOf | One status read; same native and MCP contract, no downward import from running into task |

## Key Files Or Areas

Server: `agent-team-execution/{domain,services,local}`, `agent-execution/services`, `agent-collaboration/{execution/task,running,runtime-choice}`, `run-history`, `api/graphql`, `agent-tools/{delegated-agents,mcp,task-delegation}`, composition, work journal, module docs. Web: `graphql`, generated bindings, `services/runConfigEditing`, `stores`, `composables/runSettings`, `utils/runSettings`, workspace editor, Settings components, mobile, en/zh-CN, demo and `docs/settings.md`. Trace above identifies the owners.

## Important Assumptions

Local ordinary Team only for this member command. A member can wake on another message. UI status can become stale, so server checks are independent of canSave. A caller must be the current direct delegator; tool availability is opt-in in the agent definition. Process composition binds the services just as for existing delegation tools. AC-034's manager definition belongs to the separate agents project, not this repo.

## Known Risks

- The gate admits work; it does not by itself serialize it. Review activation-fence order before root lock, recheck after waiting, post-commit fail-stop and stop/end-record ordering against concurrent restore (MP-001…003). Failures can leave stopped work even when no choice is saved.
- One Team is a save unit; a later confirmation or refusal cannot roll back earlier Teams. Stale data, restart and unreadable catalog paths warrant integrated checks. Generated client and node must ship together.
- Older executable assertions of the previous rule need replacement downstream. See hints. Orgs' own model-edit behavior is deferred (FU-729-05).

## Task Design Health Assessment Implementation Check

Behavior Change and Feature; Duplicated Policy Or Coordination + Missing Invariant at the node. **Refactor Needed Now**. Matched: Yes. Challenge / Design Impact: N/A. Shared Team draft, scope access, Save plan and explicit permissions, shared delegated-run ownership; no second stop policy in the tool layer.

## Legacy / Compatibility Removal Check

- Backward compatibility mechanisms: None. Legacy in-scope behavior retained: No. No alias for the old mutation, stopped-only plan or old copy-default rule. `git grep` outside tickets found no old Team mutation, manager method or plan names.
- Dead code in touched paths removed: Yes. Additional dead code elsewhere: None identified. Shared structures tight: Yes. Design guidance reapplied: Yes. Implementation deviations: None.
- File guardrails met: Yes, IMP-03. No changed source over 500 nonempty lines, no delta over 220. Highest delta 192 in delegatedLaunchDraftStore; save sequence, draft rule and dialog state have separate owners. RootTeamRun and agentTeamRunStore are at 499. Generated files excluded.

## Persisted Data Transition Check

**Not Affected** (design §Persisted Data / State Transition Decision). Existing launch fields, sources and tree writers; no migration or version fallback, no deviation. Direct-use/discard/migration checks N/A. Integration exercises the same persisted records.

## Environment Or Dependency Notes

macOS, Node 22.23.1 / pnpm 10.28.2, worktree-local installed dependencies. Implementation tests used isolated fixtures and scratch HOME, no provider credentials, no installed user app or data. No dependency or deployment changes. Untracked SDK build products, pre-rebase working logs and architecture-owned edits were left alone. No merge, push or release.

## Test Impact Plan

**2026-12-21 amendment before resuming the build**, superseding the SR-007 list below where different. Base 37759a4616. Steps 1–3 rebased; step 4 working files are the old draft, not proof. Rerun where personal and SR-017 meet: stop failure and quiet/offline, switch mapping, manager and live fences; Team/member settings and copy rows, card drill-in and menu. Reuse earlier composer-only results. No compatibility path or migration.

| Group (adds to the pick below) | Disposition, why, proof |
| --- | --- |
| teams, collaboration, run-history, runtime-switch (1,3,4,5) | Update callers below for the rename and required internal source/permission only. Add live idle/all refusal, no-op, interruption, failed write, DS-012 lane, catalog and two-Team cases (AC-029–031,038). Keep old Settings RUN_ACTIVE for live / and applications. |
| agent-runs (1,4) | Keep stopped updater and active Settings refusal. Add DS-013 activation/stop/unchanged/invalid tests, AC-035. |
| agent-tools, mcp-and-tool-lists, collaboration, work-journal (1,2) | Add opt-in, ownership and identical contract results on native and MCP, status precedence, schema errors, chooser and journal (AC-027–033,035–038); keep delegation texts. Update TaskDelegation construction in task-side-binding, task-delegation, closure-stop-during-delivery[-team]. Keep runtime-choice, collaborator-launch-resolver*, delegated-run-listing-and-guard, status readers. |
| every *-runtime group, app-runtime (2); server-lifecycle, migrations, projects, remote-collaboration (9) | Still Valid: entry binding, tool lists, startup and host composition; opt-in, no default list or peer change. Update only exact opt-in lists. No release script, credential, CLI, storage or migration change. AC-034 separate manager definition and downstream test. |
| run-settings, phone, web-shell, others | Update old stop/lock assertions; add idle Team, restart during confirmation and save gating DS-007, one-list confirmation (AC-008…026); keep Org, agent and composer. API/E2E owns probes and live suites. |

Rechecked catalog cross-cuts 1–10 and searched test/spec/mjs for both old Save names, checkStoppedSelections, applyTeamRunSelectionPatches, new TaskDelegation, runningAgentStateOf, runOwnStatus, StandaloneStoppedRunSelectionUpdater, RuntimeChoiceError/Check and parseRuntimeModel. Hits added above; remaining December 16 decisions stand, except those groups are no longer unaffected. Node 22, isolated temp HOME, no provider keys, one heavy job at a time.

Original pick written 2026-12-16 from `TEST-CATALOG.md`, before the code change; updated as the change grows.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `teams` | The member stop command, `TeamLaunchSave`, the plan rename, `AgentTeamRunManager.updateSelections`, the GraphQL Team mutations, the Team stream's member `offline` | 1 (`RootTeamRun` gets `TeamLaunchSave`; `memberControl` widened), 3 (live `RUN_ACTIVE` for Teams removed), 4 (a member stop) |
| `run-settings` | Settings views, the Team draft, `teamScopeEditable`, `useRunStopAction`, `existingRunConfigStore`, the copy rows, the confirmation dialog | 3 (the Team-change rule replaced; the Team stop moves) |
| `collaboration` | Team copies: `delegatedLaunchDraftStore`, the copy's Save and stop, the handle's user stop and `offline` (V-1), delegated-copy probes | 3 (CR-461-089 "Team row = default only" reversed), 4 |
| `run-history` | `teamRunModelConfigEditability`, `StudioRunModelConfigService.updateTeamRunSelections`, the Team resume config; `autobyteus-web/graphql/` (renamed operation) | 3 (`RUN_ACTIVE` for a live ordinary Team), 5 |
| `phone` | The phone switch, Team view, member stop, sheet; MSP cases that press the member's stop | 4 |
| `runtime-switch` | `memberSelectionOf` shared with `TeamMemberRuntimeSwitch`; switch e2e tests call the renamed Save mutation | 5 |
| `streaming` | The member's `offline` after its stop reaches the Team stream and `/ws/run-status` (DS-002) | 4 |
| `web-shell` | Localization catalogs (`runSettings`, `mobile.settings`) | — |
| `agent-runs` | Catalog rule 4 (stop); `RUN_ACTIVE` tests of agent runs must stay unchanged (agent runs keep the stopped-only Save) | 4 |
| `app-runtime` | Catalog rules 1 and 4: application Teams are refused by the member stop and keep the live lock; `application-team-input-root-dispatch.test.ts` constructs `RootTeamRun` | 1, 4 |
| `orgs` | Catalog rule 4; Orgs are out of scope (DEC-006) and must keep their stop and Save | 4 |
| `conversation-view` | Catalog rule 4; a member's conversation after its stop | 4 |
| `others` | Always | — |

Originally unaffected areas (apply the December 21 additions above first):

- Runtimes' own behavior (the member stop uses the existing user stop of the handle): `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-management`.
- Untouched features: `composer` (UC-001 passes through; SGD-01…09 recorded green), `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `restart-resume`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `projects`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`, `computers`, `node-access`, `remote-access`, `remote-collaboration` (runs on another node unchanged), `extensions`, `llm-providers`, `settings` (app Settings, not run Settings), `updates`, `migrations` (no stored shape change), `server-lifecycle`, `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `ts-*`, `stream-contracts`, `build-release`.

Search (2026-12-16, `git grep -l -e <name> -- '*.test.*' '*.spec.*' 'autobyteus-web/tests/e2e/**/*.mjs' ':!tickets'`):

| Name Or Owner | Tests Found |
| --- | --- |
| `updateStoppedTeamRunSelections` | server e2e: `late-team-history-index-v2-startup`, `delegated-copy-model-change`, `turn-failure-continue-built-server`, `stopped-run-model-config-graphql`, `autobyteus-anthropic-stored-config-edit-launch`, `agy-switch-back-{built-server,live}`, `native-model-handover-built-server`, `runtime-switch-members-{built-server,extended-built-server,live}`; integration `application-owned-studio-run-model-config`; unit `team-run-model-selection-save`, `agent-team-run` (GraphQL), `studio-run-model-config-service`; web `TeamCanonicalPlus.spec.ts`, probe `existing-run-model-config-probe.mjs` |
| `planStoppedTeamLaunchSave`, `team-run-delegated-launch-plan` | `team-run-selection-mutator.test.ts`, `team-run-selection-validation-context.test.ts` |
| `updateStoppedSelections` | `agent-team-run-manager.integration.test.ts`, `application-owned-studio-run-model-config.integration.test.ts`, `team-run-model-selection-save.test.ts`, `studio-run-model-config-service.test.ts` |
| `checkStoppedSelections` | none |
| `mobile.settings.stopRun` / `stopRun` | `mobileSettingsCatalog.spec.ts`; the rest are server agent-run `stopRun` helpers (other meaning) |
| `existing-run-stop`, `run-member-stop` | `ExistingRunSettings.copies.spec.ts`; probes `delegated-copy-own-file-cases`, `delegated-launch-defaults-probe`, `run-settings-live-probe`, `agent-settings-focused-cases`, `settings-saved-model-refresh-cases`, `workspace-folder-picker-probe` |
| `mobile-run-settings-stop` | `MobileRunSettings.spec.ts`; probes `mobile-demo-final-probe`, `mobile-every-run-settings-cases`, `mobile-run-settings-cases`, `mobile-shell-probe`, `switch-settings-cases` |
| "Stop this copy", "Terminate team" | `ExistingRunConfigEditor.subject.spec.ts`, `RunSectionPanel.spec.ts` (run list, unchanged); probes `delegated-launch-defaults-probe`, `agent-settings-focused-cases`, `switch-settings-cases`, `projects-left-navigation-probe`, `run-settings-live-probe`, `team-status-live-probe` |
| `RUN_ACTIVE` | the Team ones: `agent-team-run-manager.integration`, `application-owned-studio-run-model-config.integration`, `team-run-history` (GraphQL), `agent-team-run` (GraphQL), `studio-run-model-config-service`, `team-run-history-service`, e2e `stopped-run-model-config-graphql`, `delegated-copy-model-change`; web `MobileRunSettings.spec`, `ExistingRunConfigEditor.savedSnapshot.spec`, `existingRunConfigStore.spec`, `demoWorld.spec`, probe `existing-run-model-config-probe`. Agent-run and Org ones stay (agent runs, Orgs unchanged) |
| CR-461-089, "Team default", "Inherited from" | `team-run-selection-mutator.test.ts` (source rule, kept), `delegated-launch-config-defaults.e2e`, `ExistingRunConfigEditor.savedSnapshot.spec`, `delegatedRunSaves.spec`, `existingTeamModelConfigDraft.spec`, `ExistingRunSettings.copies.spec`; probes `delegated-copy-own-file-cases`, `delegated-launch-defaults-probe`, `switch-settings-cases`, `runtime-switch-members-probe` |
| Owners: `delegatedLaunchDraftStore`, `delegatedLaunchRows`, `existingTeamModelConfigDraft`, `existingRunConfigStore`, `useRunStopAction` | `ExistingRunConfigEditor.{delegatedSave,savedSnapshot,subject,workspace}.spec`, `RunConfigPanel.spec`, `DelegatedStopButton.spec`, `delegatedLaunchDraftStore.spec`, `treeDelegatedLaunchNodes.spec`, `existingRunConfigStore.spec`, `TeamCanonicalPlus.spec`, `MobileRunSettings.spec`, `useRunStopAction.spec` |
| Owners: `RootTeamRun` (new `TeamLaunchSave`, wider `memberControl`), `FlatTeamExecutionManager` | `root-team-run-termination.test.ts`, `application-team-input-root-dispatch.test.ts`, `flat-team-execution-manager-routing.test.ts`, `agent-provider-composition-boundaries.test.ts` (architecture) |
| `releaseRuntimeForUserStop` | `configured-agent-execution-handle.test.ts` |
| Team editability (`modelConfigEditability`) | server `team-run-history-service`, `studio-run-model-config-service`, `team-run-history` (GraphQL), `stopped-run-model-config-graphql.e2e`; web `existingRunConfigStore.spec`, `TeamCanonicalPlus.spec`, `ExistingRunConfigEditor.savedSnapshot.spec`; the agent-run ones unchanged |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `configured-agent-execution-handle.test.ts` | collaboration | Add (V-1) | DS-002, AC-008 | The user stop publishes the member's `offline` |
| `flat-team-execution-manager-routing.test.ts` | teams | Add | AC-008 | `case "stop"` routes to the member's user stop |
| `root-team-run-*` (new member-stop test) | teams | Add | AC-008, AC-015, UC-002 | Stop in the gate; already stopped; a teammate's message restores it |
| `team-run-service` stop routing (new) | teams | Add | UC-002 refusals | application Team refused, not live `RUN_NOT_ACTIVE` |
| `team-launch-save.test.ts` (new) | teams | Add | AC-011, AC-018, QR-002, MP-001, AR-001 | Live Save: Settings never stops; tool idle/all, `MEMBERS_RUNNING`, `STOP_FAILED`, the fence race, two Saves, restarted member, fail-stop after commit |
| `team-run-model-selection-save.test.ts`, `agent-team-run-manager.integration.test.ts` | teams | Needs Update | UC-004, UC-007 | Renamed method; live member-only routes to root; live Team patch still RUN_ACTIVE |
| `team-run-selection-mutator.test.ts`, `team-run-selection-validation-context.test.ts` | teams | Needs Update | DS-004 | Plan renamed, returns targets |
| `agent-team-run.test.ts` (GraphQL) | teams | Needs Update + Add | Data contract | Renamed mutation, Settings is none, `stopTeamRunMember` |
| `studio-run-model-config-service.test.ts`, `application-owned-studio-run-model-config.integration.test.ts` | run-history | Needs Update | AR-007 | Rename; a live ordinary Team is editable, a live application Team stays `RUN_ACTIVE`, a stopped application Team editable |
| `team-run-history-service.test.ts`, `team-run-history.test.ts` (GraphQL) | run-history | Needs Update | REQ-006 | Team editability live |
| `root-team-run-termination.test.ts`, `application-team-input-root-dispatch.test.ts` | teams, app-runtime | Still Valid (rerun) | — | Construct `RootTeamRun`; the new collaborator is built inside it |
| `team-member-runtime-switch` tests | runtime-switch | Still Valid (rerun) | — | `memberSelectionOf` extraction |
| server e2e listed under `updateStoppedTeamRunSelections` | teams, runtime-switch, run-history, collaboration | Needs Update (rename); behavior cases: `stopped-run-model-config-graphql` and `delegated-copy-model-change` Needs Update for live Teams | REQ-006, REQ-009 | Live and gated suites run by API/E2E |
| `existingTeamModelConfigDraft.spec.ts` | run-settings | Needs Update + Add | AC-016, AC-017, AC-022, REQ-016 | Every member follows; `teamChangeConfirmation` rules (a)–(c); built from launches; `resetMemberToTeam` |
| `delegatedRunSaves.spec.ts` | run-settings | Replace | REQ-009 | CR-461-089's "Team row = default only" reversed |
| `delegatedLaunchDraftStore.spec.ts` | collaboration | Needs Update + Add | AC-009, AC-026, AR-003, AR-004 | Team draft per copy, one Save per copy, `{index,total}`, member stop |
| `treeDelegatedLaunchNodes.spec.ts`, `ExistingRunSettings.copies.spec.ts` | run-settings | Needs Update | DC-12, UC-003 | Copy rows: no "Team default" line; member stop ref and own liveness |
| `existingRunConfigStore.spec.ts` | run-settings | Needs Update + Add | AC-011, AC-018, AC-025, AR-003 | Live Team editable; `teamChange`; `canSave`; `RUN_ACTIVE`; `resetMember`; edits kept after a member stop |
| `teamScopeEditable.spec.ts` (new) | run-settings | Add | AC-012, AC-025 | DS-007 locks |
| `useRunStopAction.spec.ts` | run-settings | Needs Update + Add | AC-008, AC-013 | `team_member` subject |
| `ExistingRunSettings` view specs (new: member view, Team view, dialog) | run-settings | Add | AC-012…AC-014, AC-022, AC-024, AC-025, rules (a)–(c), (e), DC-10…DC-13 | Views per the Product UI |
| `ExistingRunConfigEditor.*.spec.ts`, `RunConfigPanel.spec.ts` | run-settings | Needs Update | AC-026, UC-006 | Orchestrator sequence; the stop by view |
| `MobileRunSettings.spec.ts` | phone | Needs Update + Add | AC-010, AC-020 | Phone switch, Team view, member stop, sheet |
| `TeamCanonicalPlus.spec.ts` | teams | Needs Update | — | Renamed mutation |
| `mobileSettingsCatalog.spec.ts`, localization guards | web-shell | Needs Update / rerun | — | `mobile.settings.stopRun` stays for agent runs; new keys in both languages |
| `DelegatedStopButton.spec.ts`, `RunSectionPanel.spec.ts` | run-history | Still Valid (rerun) | UC-013 | Copy-level stop and run-list stop unchanged |
| `demoWorld.spec.ts`, `mobileBuildChecks.spec.ts`, `codegen:check` | web-shell, others | Needs Update / rerun | — | Demo GraphQL fixtures and generated types follow the rename and the new mutation |
| `settings-saved-model-refresh-cases.mjs` SSR-002 | run-settings (probe) | Replace | AC-017; closes autobyteus-832 | Asserts the reversed rule |
| probes asserting the copy's Team stop in a member view or "Team row = default only": `delegated-launch-defaults-probe`, `delegated-copy-own-file-cases`, `agent-settings-focused-cases`, `switch-settings-cases`, `run-settings-live-probe`, `runtime-switch-members-probe`, `existing-run-model-config-probe`; phone `mobile-every-run-settings-cases` (MSP-67/70), `mobile-run-settings-cases`, `mobile-shell-probe`, `mobile-demo-final-probe` | run-settings, collaboration, phone, runtime-switch | Needs Update (assertions of removed behavior) | REQ-002, REQ-007, REQ-009 | Mechanical operation renames only; API/E2E owns stale behavior assertions and probe runs |
| New probe cases AC-008, 009, 010, 011, 015, 018, 019, 020 | run-settings, phone | Add (API/E2E) | as listed | Left to API/E2E with hints (Downstream Coverage Hints) |
| `team-status-live-probe`, `projects-left-navigation-probe`, `workspace-folder-picker-probe`, `mobile-send-delivery-cases`, `send-delivery-probe` | teams, projects, workspaces, phone, composer | Still Valid | UC-013 | Run-list Team stop / agent-run stops, unchanged |
| others: architecture tests (`agent-provider-composition-boundaries`, `web-generated-graphql-current`), `check:test-catalog`, guards | others | Rerun | — | Always |

- Selected checks: IMP-01…50 below. Scope clarification for the search: `git grep -lE` over `*.test.*`, `*.spec.*`, `*.mjs` (excluding tickets) matched the owners and removed names recorded above. New test files use the feature's existing group folder; the catalog check remains green. Only mechanical changes to existing API/E2E operation references in this round, not the behavioral rewrite of the executable cases.
- Final deltas: `delegatedLaunchDraftStore.spec.ts` adds invalid ID routing. `team-launch-save.test.ts` covers the identical-save race. `delegated-agent-tools.test.ts` covers native and MCP against the same contracts; `agent-team-run-manager.integration.test.ts` includes the related-Team ordering test. Existing `root-team-run-termination.test.ts` carries the root cases. Existing status, application, delivery, journal, run-list and boundary guards retained. Non-selected groups in the December 16 list exclude all additions in the December 21 amendment.

## Checks Run

[Evidence directory](evidence/implementation/sr017/): each IMP-NN row uses the corresponding `IMP-NN-*.log` there. Exact commands and selected paths are in the log headers (IMP-41 records seven commands). Read the last summary or the signal in the last column; [short index](evidence/implementation/sr017/IMP-results.md) links the raw outputs and excerpts. ANSI escapes, trailing spaces and local path prefixes normalized. Not additive counts: reruns deliberately overlap. **Fail** rows are intermediate failures with their replacement checks, not outstanding failures.

Environment **M**: macOS, Node 22.23.1, scratch HOME and clean environment, 2026-12-21, one worker; **S** server Vitest, **W** web Nuxt Vitest (both on M), **T** changed-file compiler check, **P** inherited pre-rebase Vitest. **+** = that HEAD plus then-current working files; resulting commits are listed in the summary. Short runs with temporary fixtures are supplementary to the repeatable checks, not downstream sign-off.

| Check ID | Command / steps (exact selections in logs) | Commit tested | Env | Code exercised | Behavior | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 → 02 | Quiet-stop red case → full configured handle | pre-rebase step 4, after equivalent of 65af8eb7f3 | P | release event | DS-002 | Fail → Pass | 1 failed → 46 passed; post-rebase IMP-17 |
| IMP-03 | git diff --check and size scan vs 37759a4616 | 1e40559254 | M | changed source | guardrails | Pass | 90 files |
| IMP-04 | vitest Team model, mutator, GraphQL and history | 341a694394+ | S | node contract | UC-004, 007, 008 | Pass | 42 |
| IMP-05 → 06 | vitest live Save; add model selection | 341a694394+ | S | recheck under fences | MP-001, AR-001, AC-011 | Fail → Pass | identical concurrent Saves: 1 failed → 26 passed |
| IMP-07 | vitest delegation, runtime choice, closures | 341a694394+ | S | resolver and unchanged delegate_task | UC-015…018 | Pass | 99 |
| IMP-08, 13, 14 → 16 | TypeScript program on changed files | 341a694394+ | T | server fixtures/contracts | DS-003, 010…014 | Fail → Pass | 23, 47, 4 → 0 issues in 73 files |
| IMP-09 → 10 | vitest startup, MCP catalog, resolver, control, launch and history | 341a694394+ | S | binding fixtures and availability | AC-032, 033 | Fail → Pass | 3 failed → 67 passed |
| IMP-11 | vitest delegated-agents + team-launch-save | 341a694394+ | S | both adapters, access, status and busy/write failures | AC-027…033, 035…038 (unit level) | Pass | 21 + 8 |
| IMP-12 | vitest standalone lifecycle/updater and Team selection | 341a694394+ | S | idle/all lanes | AC-030, 035, 038 | Pass | 80; repeated in IMP-17 |
| IMP-15 | temporary schema-generation fixture | 341a694394+ | S | server SDL → client | DS-001, 003 | Pass | 1, generation only; repeatable current-bytes check IMP-17 |
| IMP-17 | vitest lanes, generated GraphQL currency, configured handle, member switch | 341a694394+ | S | node save/stop and binding | AC-008, 011, 018, 029, 035 | Pass | 129 |
| IMP-18 | test:nuxt Team draft and scope access | f798f77f23+ | W | follow, reset and lock | AC-012, 016, 017, 022, 024, 025 | Pass | 10 |
| IMP-19 → 20 | test:nuxt existingRunConfigStore | f798f77f23+ | W | changed-scope locks and retained edits | AC-011, 018, 025 | Fail → Pass | stale expectations, 5 failed → 36 passed |
| IMP-21 | test:nuxt copy store, selection client and rows | f798f77f23+ | W | copy drafts / routing | UC-003, 009 | Pass | 25 |
| IMP-22, 24, 25 → 40, 46 | test:nuxt desktop editor, subject, refresh and menu | f798f77f23+ → 8a5b422eea+, 27ced4a686+ | W | refresh mocks and stop subjects | AC-008, 014, 023…026 | Fail → Pass | 12 then 1 failure, failed-refresh mocks corrected; final 160 |
| IMP-23 | test:nuxt MobileRunSettings, phone scope | f798f77f23+ | W | switch, locks, stop | UC-012 | Pass | 21 |
| IMP-26 → 30, 35 | temporary focused vue-tsc include | f798f77f23+ | T | hidden thinking mode, bindings | AC-022 | Fail → Pass | 2 errors → exit=0 twice; full IMP-47 |
| IMP-27 → 40, 46 | test:nuxt confirmation / saves | f798f77f23+ → 27ced4a686+ | W | keyboard, sequence | AC-026 | Fail → Pass | one whitespace expectation → final 160 |
| IMP-28 → 29 | test:nuxt Settings → mobile, demo, store, TeamCanonicalPlus, mobile build checks | f798f77f23+ | W | live Team showing Stopped corrected to Idle | AC-013, 018, 020 | Fail → Pass | 1 failed → 79 passed |
| IMP-31, 32 | disposable mount, interact; offline Chrome rendering below | f798f77f23+ | W/M | actual Settings components with fixtures | AC-012…014, 018, 020, 022, 025 | Pass | 1 each; use corrected IMP-32 only for visuals; six PNGs |
| IMP-33 | vitest manager and application-owned integration | f798f77f23+ | S | manager, live application lock | AR-007, AC-011, 018 | Pass | 18 |
| IMP-34 | test:nuxt demo streams/world, run history, panel and mobile catalog | f798f77f23+ | W | demo root liveness, unchanged stop surfaces | UC-013, 014 | Pass | 118 |
| IMP-36 | vitest manager integration + journal rendering/completeness | f798f77f23+ | S | two related Teams, catalog end before restore, tools in journal | DS-012, AC-029, 030 | Pass | 35; test-owned manager with doubled execution, not transport |
| IMP-37 → 38 | server typecheck → typecheck:update-baseline | f798f77f23+ | M | production and test debt | build | Fail → Pass | 0 production; fail on stale larger baseline; 840 → 773 errors, 272 → 265 test files |
| IMP-39 | web typecheck | f798f77f23+ | M | Nuxt/Electron/build/cross-package | build | Pass | 0 production, 85 test errors at baseline |
| IMP-40 | test:nuxt full Settings selection | 8a5b422eea+ | W | desktop, phone, store logic, dialog, catalog | UC-002…010, 012 | Pass | 159 in 19 files |
| IMP-41 | web boundary, localization boundary, literal audit, icons, test catalog, licensing, artifact hygiene | 8a5b422eea+ | M | project checks | AC-021 / hygiene | Pass | 7 exits 0; 3669 files in 65 groups |
| IMP-42 | pnpm check:module-cycles --ticket | 27ced4a686 | M | dependency graph | AR-011 | Pass | 0 new pairs, 13 review findings; below |
| IMP-43 | pnpm check:contract-dist | 27ced4a686 | M | tracked contracts | UC-014 | Pass | 3 packages match |
| IMP-44 | server typecheck after reduction | 27ced4a686 | M | full server | build | Pass | 0 production, 773 test errors at reduced baseline |
| IMP-45 | vitest root/service/routing, application, resolver, history, validation and composition boundary | 27ced4a686 | S | rebase meeting points, launch resolution | AC-008, 015, 032, 033, AR-007 | Pass | 118 in 12 files |
| IMP-46 | test:nuxt full Settings selection after hardening | 27ced4a686+ = 1e40559254 source | W | includes invalid member ID, Reset and several Teams | UC-002…010, 012 | Pass | 160 in 19 files |
| IMP-47 | web typecheck after final edits | 1e40559254 | M | full web | build | Pass | 0 production; 85 test errors in 35 files at baseline |
| IMP-48 | node --test aggregate and DTO | 1e40559254 | M | status contracts | UC-014 | Pass | 8 |
| IMP-49 | vitest owner-and-routed-stop, live Org root | 1e40559254 | S | status consumers | UC-013, 014 | Pass | 12 |
| IMP-50 | nice -n 15 pnpm check:module-cycles --ticket | 1e40559254 | M | graph after type move | AR-011 | Pass | 0 new pairs, 12 review findings |

### Base and dependency graph

- No new base merged in this resumed round. Solution Designer rebased prior work from f16a53a1cc to 37759a4616. Earlier evidence under `evidence/implementation/`: `r3/v1-{red,green}.log`, `r3/member-stop-*.log`, `r3/step3-plan-rename.log`; `after-rebase/stop-probe-run.log` SGD-01…09 and `repro-after/` predate this latest base. Reuse unchanged composer logic only; no claim of current end-to-end coverage. Meeting points rerun: handle/keyProblem and switch IMP-17, manager/restore IMP-33/36, application and root/validation IMP-45, status IMP-48/49, desktop/menu/phone IMP-29/34/46. Full type gates IMP-44/47.
- **Ticket** graph checks IMP-42 and IMP-50: origin/personal 673baca1f7, merge base 37759a4616; HEADs 27ced4a686 then 1e40559254. No new reciprocal folder pairs. Final dispositions of the **12** non-blocking findings:
  1. Server file group (416 → 429) and depth 2 / 3 groups (+1 folder each: agent-tools/delegated-agents): retain the common parsing, ownership and existing startup registration / composition. Contracts use service types and late binding, not another runtime composition. Provider boundaries tested in IMP-45. AR-011 preserved; no running → execution/task import.
  2. Two existing web folder groups (95 / 109 members unchanged): retain shared presentation, draft services and typed confirmation references for mobile/desktop. IMP-42's **additional** file group runMemberTree → delegatedLaunchSelectionClient → delegatedLaunchRows → runMemberTree is **removed** by moving DelegatedSaveTarget to types/runSettings, confirmed in IMP-50.
  3. Seven type-to-value directions retained: server execution → running at depth 2 calls the shared activity fold. At both web depths 2 and 3, utils/runSettings → services/runConfigEditing uses selection equality; the reverse direction uses the standalone member override reset helper; utils/runSettings → stores reads status on demand, not on module initialization. No duplicate policy or new startup side effect needed.
- The target has advanced since the rebase. Integration must run the strict graph gate against its current fetched target and repeat affected checks. No strict integrated result claimed.

## Frontend Rendered-Result Check

- Compared the approved Product package (DC-01…20, especially VIS-008/009/105/107) with the existing cards, member rows, model menu, status badges, stop buttons, Save bar and phone row/sheet. Left side unchanged. AC-023 uses the existing runtime-to-model menu.
- TESTING.md Nuxt component surface: mounted real Settings components with stubbed stores, options and stop action. Exercised switch, Stop, Save and Cancel through the mounted views; checked focus/keyboard, preservation of edits and a restart in the repeatable component suites. A disposable local fixture serialized the mounted markup for isolated offline Chrome with app styles, English localization and icons. No connection to a user session. IMP-31 was a harness check: its root selection and placeholder labels were not useful visually. Corrected mount selector and real translations for IMP-32. No preview fixture left in production.
- Inspected IMP-32 PNGs (2026-12-21, f798f77f23 + working UI changes): desktop Settings pane 640×685 [member](evidence/implementation/sr017/IMP-32-member.png), [Team preview](evidence/implementation/sr017/IMP-32-desk.png), [dialog](evidence/implementation/sr017/IMP-32-dialog.png); phone 412×915 [Team](evidence/implementation/sr017/IMP-32-phone.png), [sheet](evidence/implementation/sr017/IMP-32-sheet.png), [restart](evidence/implementation/sr017/IMP-32-restart.png). Checked member-only stop, preview emphasis, own-choice list, Cancel/Save placement, row alignment and disabled/restart note. The live all-stopped badge defect caught in IMP-28 was corrected to use the shared live fold. IMP-46 includes Cancel/Escape/focus and copy sequencing after the final edits.
- Limitations: desktop pane, not a whole Electron window; static Chrome visual inspection plus mounted component interactions, not a connected browser session. Not a real phone, provider, zh-CN visual check, full viewport matrix or integrated accessibility audit. Later catalog-loading and routing hardening covered by unit and type checks, not another visual capture.

## Downstream Coverage Hints / Suggested Scenarios

- Start from design §Change / Refactor Sequence, step 9 and the catalog. On a clean isolated instance use `evidence/repro/team-member-stop-repro.mjs` as the original reproduction. Extend the scenario to stop b while a and c run, see only b offline and the Team live, Save b, have a message b and verify b uses the new model. Include a waiting delivery, status restart during editing/confirmation and failure paths. Demonstrate AC-015 / DEC-005 to the founder through the coordinator.
- Check started Teams and copies on desktop/mobile, all stopped → Idle while root live, then explicit Team stop, overrides removed only after confirmation, member exception + Reset, two copies and a refusal on the second. Replace SSR-002 (autobyteus-832), review MSP-67/70, stale copy-default and member-view Team-stop assertions listed above; rename alone is not adequate. Recheck AC-023 in browser.
- Tool tests with actual runtime binding: enable only for the test caller, compare native/MCP, wrong owner/node/ID and stopped reads, stale idle → busy between read and change, explicit interruption vs no permission, invalid mixed batch, save then activate on the right choice, simultaneous related roots and a failing write. Verify journal and unchanged delegate_task messages.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Implementation checks only. Independent API/E2E group selection, API/E2E authoring and runs, production phone bundle and browser probes, real node/tool/provider runs, fresh-start build and integrated delivery gates were **not** performed in this round. Use TESTING.md isolation, vault and live gates. AC-034 / REQ-021 needs the separate manager definition and a test-node chat; confirm that prerequisite with Solution Designer. No release, live-system or manager-enablement claim.
