# Implementation Handoff — autobyteus-729

## Upstream Artifact Package

- Paths below are relative to `tickets/in-progress/team-member-stop-729/`. Branch `codex/autobyteus-729-team-member-stop`, worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, base `37759a4616`. The user explicitly requested continuation after the pause.
- Basis: [approved requirements](requirements-doc.md) through SR-016, including [agent-tools-proposal.md](agent-tools-proposal.md); [investigation](investigation-notes.md) including the December 21 rebase; [solution history](solution-revision-record.md); [design](design-spec.md) SR-017 plus SR-018 step 5d (4e2f800853, DEC-020). Product authority: [round 4](ui-review-sd-round-4.md), design repo personal cdced301, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md` and its references. SR-008: no desktop sidebar redesign.
- Independent architecture review applicable: [design-review-report.md](design-review-report.md), [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-005 **Pass**. AR-011: no imports of execution/task from running. Architecture-owned local report edits are not part of this implementation commit.
- Rework trigger: [CRR-006](code-review-report.md) / [review history](code-review-revision-record.md) at 2a16ec3872, Local Fix CR-016…018 from [API-REV-002](api-e2e-revision-record.md), [H2–H5](api-e2e-execution-coverage-report.md). [CRR-005](code-review-revision-record.md#crr-005--the-resume-rule-fits-every-kind-of-copy) passed IR-004 source review; CR-001…015 remain resolved. H1 passed; the live manager failed AC-034 on d1c91f2.

## Current Implementation Summary

Rework **IR-005**, [implementation-revision-record.md](implementation-revision-record.md). SR-016, SR-018 (DEC-014, DEC-020) / ARCH-REV-005 / CRR-006 / API-REV-002 / DR: N/A. CR-016…018, REQ-021, AC-034. Prior: IR-004.

- **Review delta:** `autobyteus-agents`, worktree `/Users/normy/autobyteus_org/autobyteus-agents-worktrees/manager-tools-729`, branch `codex/autobyteus-729-manager-tools`, main `baa75f08525296a48fbb80c3cb47e117d4472974` → IR-003 `ba35b54` → IR-004 `d1c91f2` → IR-005 `ae70cd661c415b481dbd2633f85945b1e9ce94d1`. Run `git diff d1c91f2..ae70cd6` there. Only the Project Task Manager's `agent.md` and bundled skill changed this round. No software source or test change by implementation in IR-003…005. The agents branch is local, **not merged**; the founder's yes is required for merge.

- A Settings stop names the selected member or the whole Team explicitly. The node accepts only stopped scopes for changes from Settings; **Save never stops work**. A live ordinary Team can save a stopped member. A Team-wide edit requires the Team stopped, applies to all members except direct exceptions in this edit, and warns about overrides it would remove.
- Three opt-in tools let the exact delegator inspect status, read choices and change choices of local delegated runs. The node—not the tool client—decides whether it can stop the targets, rechecks activity, and orders the write with delivery. Defaults protect running work. No new authorization for peer or unrelated runs.
- Source: earlier status work including 39767a9740, 384a3e7669 and guard cases; 5d46c4005f member stop, 65af8eb7f3 save plan; f798f77f23 node, tools and bindings; 8a5b422eea integration, journal and tighter baseline; 27ced4a686 desktop, phone, demo and docs; 1e40559254 stop routing hardening and removal of a type cycle. 33757900d1 implements IR-002 (review delta `git diff 1e40559254..33757900d1 -- ':!tickets'`). Use `git diff 37759a4616..33757900d1 -- ':!tickets'` for the whole implementation, not just the post-pause commits.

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

### IR-005 corrective trace (CRR-006)

In `agents/project-task-manager/`, the short startup instructions now identify when to open the skill and the two decisions that must not be delegated to the worker. The procedure stays in `skills/project-task-management/SKILL.md`.

| Finding / evidence at d1c91f2 | Changed instruction | Checks |
| --- | --- | --- |
| CR-016, [H2](evidence/api/H2.log), [H4](evidence/api/H4.log): no skill read; message or repeat delegation instead of a settings change | `agent.md` requires reading the skill before the first action in every conversation. Both descriptions cover delegated runtime, model and effort. The body names the update tool and distinguishes a settings change from a message or delegation. | IMP-74/75/76 |
| CR-017, [H5](evidence/api/H5.log): a message restarted the team without a preview or yes | `agent.md`, the messaging path in step 3 and the new scenario row direct the manager to check team status first. Step 2 requires reading and showing all members' saved settings and obtaining a new yes, not relying on the original request or tool approval. A message to the coordinator starts a stopped team the manager delegated. The CR-014 refusal rule stays intact. | IMP-75/76 |
| CR-018, [H3](evidence/api/H3.log): successful update but no message to the interrupted member | Step 2 checks `interrupted` for every result. Recheck a team's status and apply the resume rule first. Tell each named worker to go on by its agent run ID before reporting completion, whether the change saved or not. | IMP-76 |

### IR-004 corrective trace (CRR-004)

In `agents/project-task-manager/skills/project-task-management/SKILL.md`, step 2 now distinguishes a known stop from a refusal to read status (CR-014). No authorization change: the status and model tools still only inspect a local copy whose most recent delegator is this chat.

| Text walkthrough | Ordinary message | New Task or continuing a closed one |
| --- | --- | --- |
| SC-08: team on another node; status read refused | Send to coordinator by run ID with the peer node. No extra prompt. | Disclose that settings are not visible; ask whether to proceed, wait for yes. |
| SC-09: earlier manager chat's team; status read refused | Send to coordinator by run ID as before. No extra prompt. | Same disclosure and decision. Consent does not override a server refusal. |
| Team status reads stopped | Show every member's current runtime, model and effort and wait for yes before sending anything. | Same confirmation before resuming; dispatch approval alone is insufficient. |

CR-015: step 7 and the “Move a Task to another worker” row both point to the step 2 rule before delegation to an existing team. IMP-71…73 check text and scope, not delivery on a real node.

### IR-003 corrective trace (CRR-003)

In `autobyteus-agents/agents/project-task-manager/`, REQ-021 connects the manager to UC-015…018. AC-034 is **not yet proven** by a live chat.

| CR-013 path | Implementation | Checks |
| --- | --- | --- |
| Opt in | `agent-config.json` adds only get_agent_status, get_agent_runtime_model, update_agent_runtime_model and list_available_agent_runtimes. No change to default launch, other tools or skills. | IMP-68/69 |
| Change a local copy | `skills/project-task-management/SKILL.md` step 2: user request only, inspect status and choices, find exact model/effort, target named members separately from the whole team. Ask wait or stop for running work, including a busy refusal. Check interrupted even on failure, message each cut-off worker to go on subject to the resume rule. | IMP-70 |
| Resume a stopped team | When status reads stopped, step 2 requires showing each member's current runtime, model and effort and waiting for the user's yes before any message or delegation by ID. Steps 4, 6, 7 and scenario rows cover explicit dispatch approval, follow-ups, releases, reopening and continuation after interruption. See IR-004 above for unavailable status. | IMP-70, IMP-72 |

### IR-002 corrective trace (CRR-001)

| Finding | Changed behavior and owner | Checks |
| --- | --- | --- |
| CR-001 | Whole Team: frozen shutdown waits for each member fence to settle, reports only working addresses whose fence was accepted, including when a later finish or write fails. A failed Team end record cannot erase an already completed write outcome. Individual lifecycle: the manager signals acceptance before preparation and catalog recording. Named members: the interrupt precedes release, so a failed second release preserves both interrupted names. | IMP-51/52/56/63/65 |
| CR-002 | teamScopeHasOwnEdit compares saved and draft values; Reset is an edit, manual undo and merely following a Team change are not. Same predicate for started Team and copy. | IMP-53/55/57 |
| CR-003 | useRunStopAction tracks a Set keyed by kind and IDs, not name; stopping A does not block B or permit a duplicate A. | IMP-53/55/57 |
| CR-004 | TeamChangeConfirmDialog uses useModalDialog's document keys, initially Cancel, heading available while saving. The Settings owner restores Save or the Team stop. | IMP-53/55/58/62 |
| CR-005,006 | No fold over missing remote member scopes; use plain active badge. displayedRunStatus only in badge presentation, not raw liveness, Team aggregate or editability. | IMP-53/55/58/59/62 |
| CR-007,008 | Phone uses the Team's name at / in both views. Pulse and spin respect reduced motion. | IMP-55/58/59/62/64 |
| CR-009 | existingRunConfigStore exposes confirmation; save action, phone and sequencing consume it. Editor consumes patches, not planner imports. | IMP-57/58/62/64 |
| CR-010 | Added delegated_agents to required startup registrations in application-framework-boundaries. FU-729-15 is independent. | IMP-54 |
| CR-011,012 | Removed the five server imports and unused web getter parameter; comments now cite REQ-006 and REQ-009. | IMP-60/63/64 |

## Key Files Or Areas

Server: `agent-team-execution/{domain,services,local}`, `agent-execution/services`, `agent-collaboration/{execution/task,running,runtime-choice}`, `run-history`, `api/graphql`, `agent-tools/{delegated-agents,mcp,task-delegation}`, composition, work journal, module docs. Web: `graphql`, generated bindings, `services/runConfigEditing`, `stores`, `composables/runSettings`, `utils/runSettings`, workspace editor, Settings components, mobile, en/zh-CN, demo and `docs/settings.md`. Trace above identifies the owners.

## Important Assumptions

Local ordinary Team only for this member command. A member can wake on another message. UI status can become stale, so server checks are independent of canSave. A caller must be the current direct delegator; tool availability is opt-in in the agent definition. Process composition binds the services just as for existing delegation tools. AC-034's manager definition belongs to the separate agents project, not this repo.

## Known Risks

- Live evidence on d1c91f2 confirms H2/H4 did not open the skill. Placement and wording are plausible causes for H5/H3, not proven ones. [FU-729-16](follow-ups.md) tracks the contradictory generic messaging tool description; that software is unchanged. Prompt checks do not prove model behavior. DEC-020 requires an isolated rerun, not the founder's installation or main checkout.
- The gate admits work; it does not by itself serialize it. Review activation-fence order before root lock, recheck after waiting, post-commit fail-stop and stop/end-record ordering against concurrent restore (MP-001…003). Failures can leave stopped work even when no choice is saved.
- One Team is a save unit; a later confirmation or refusal cannot roll back earlier Teams. Stale data, restart and unreadable catalog paths warrant integrated checks. Generated client and node must ship together.
- Older executable assertions of the previous rule need replacement downstream. See hints. Orgs' own model-edit behavior is deferred (FU-729-05).

## Task Design Health Assessment Implementation Check

Behavior Change and Feature; Duplicated Policy Or Coordination + Missing Invariant at the node. **Refactor Needed Now**. Matched: Yes. Challenge / Design Impact: N/A. Shared Team draft, scope access, Save plan and explicit permissions, shared delegated-run ownership; no second stop policy in the tool layer.

## Legacy / Compatibility Removal Check

- Backward compatibility mechanisms: None. Legacy in-scope behavior retained: No. No alias for the old mutation, stopped-only plan or old copy-default rule. `git grep` outside tickets found no old Team mutation, manager method or plan names.
- Dead code in touched paths removed: Yes. Additional dead code elsewhere: None identified. Shared structures tight: Yes. Design guidance reapplied: Yes. Implementation deviations: None.
- File guardrails met: Yes, IMP-03 and IMP-64. No changed source over 500 nonempty lines, no delta over 220. Highest delta 195 in delegatedLaunchDraftStore; save sequence, draft rule and dialog state have separate owners. RootTeamRun is at 498; agentTeamRunStore at 499. Generated files excluded.

## Persisted Data Transition Check

**Not Affected** (design §Persisted Data / State Transition Decision). Existing launch fields, sources and tree writers; no migration or version fallback, no deviation. Direct-use/discard/migration checks N/A. Integration exercises the same persisted records.

## Environment Or Dependency Notes

macOS, Node 22.23.1 / pnpm 10.28.2, worktree-local installed dependencies. Implementation tests used isolated fixtures and scratch HOME, no provider credentials, no installed user app or data. No dependency or deployment changes. Untracked SDK build products, pre-rebase working logs and architecture-owned edits were left alone. No merge, push or release.

## Test Impact Plan

**IR-005 / CRR-006 — before manager edits, 2026-12-21.** N/A — no test catalog in `autobyteus-agents`. No matches for `git grep -lE 'Project Task Manager|project-task-manager|project-task-management' -- '*.py' '*.test.*' '*.spec.*' '*.mjs'`. [API-REV-002](api-e2e-revision-record.md) H2–H5 is the live failure evidence. Check what is visible before a skill read using the unchanged agent parser and native skill catalog; check the messaging and interrupted-work instructions in the skill, preserving SC-08/09. Compare with d1c91f2, validate frontmatter, links, configuration and scenario rows. No changes to software, groups or UI. API/E2E, not this check, reruns the isolated live chats.

**IR-004 / CRR-004 — before skill edits, 2026-12-21.** N/A — no test catalog in `autobyteus-agents`; same owner search as IR-003. CR-014: check step 2 against SC-08 (peer node) and SC-09 (earlier chat): ordinary message versus assigning a new Task or continuing a closed one, plus the known-stopped case. CR-015: check the worker-transfer bullet and table row before delegation. Compare with ba35b54, inspect the full delta, check package links and unchanged tool list. No software or frontend changes; live chat remains downstream.

**IR-003 / CRR-003 — before step 5d, 2026-12-21.** CR-013 affects only the Project Task Manager package in `autobyteus-agents`. N/A — no test catalog or suite there (`git grep -lE 'project-task-manager|project-task-management' -- '*.py' '*.test.*' '*.spec.*' '*.mjs'`: no matches). Follow its README and package authoring checklist. Reproduce the four missing registrations against baa75f0 ([H1](evidence/api/H1-required.log)); check exact JSON delta, configured skills, local links, and review instructions and all resume paths against REQ-021. No change to software test groups, source or frontend: reuse earlier results for unchanged paths only. API/E2E owns the independent H1 rerun and live AC-034 per DEC-020.

**IR-002 / CRR-001 — amended before rework, 2026-12-21.** Same groups and scope. Searched `rg -n` across tests and specs for terminateAgentRun, terminateRunAgent, releaseRuntimeForUserStop, fenceAgentRunsForRootShutdown, fenceForRootShutdown, teamScopeAccess, directlyEdited, teamChangeConfirmation, useRunStopAction, memberActivity, switchedUnderEdit, useModalDialog and required tool registrations. Reuse CRR-001's 3353 server / 1747 web and IR-001 results for unchanged paths, not as evidence for fixes. No new package, live or API tests here.

| Groups / change kind | Decision and reason | Cases |
| --- | --- | --- |
| teams, collaboration, agent-runs, agent-tools (1, 4) | Needs Update: Team launch, whole Team and standalone Save failure expectations; add accepted/refused fence, release/finish throw, partial stop and recording regressions. Still Valid: root termination, configured handle, frozen scope, manager, adapter contract suites | CR-001, UC-017, AC-030/035 |
| others (always), server-lifecycle | Needs Update: application-framework-boundaries exact registration; rerun all architecture, distinguish FU-729-15 baseline; no behavior change from removal of unused symbols and comment corrections | CR-010…012 |
| run-settings, collaboration, phone, web-shell, run-history (3, 4) | Add/extend store and draft tests for Reset, undo and inherited edits, two pending Stop subjects, modal focus from body, remote status, stopped+failed and phone notice; rerun desktop and mobile, presentation, copy and save tests and inspect changed states | CR-002…009, UC-002…010/012/014 |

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

- Selected checks: IR-001 IMP-01…50, IR-002 IMP-51…67, IR-003 IMP-68…70, IR-004 IMP-71…73, IR-005 IMP-74…76. Scope clarification for the software search: `git grep -lE` over `*.test.*`, `*.spec.*`, `*.mjs` (excluding tickets) matched the owners and removed names recorded above. New test files use the feature's existing group folder; the catalog check remains green. Implementation only changed existing API/E2E operation references mechanically; the behavioral rewrite belongs to API/E2E.
- Final deltas: `delegatedLaunchDraftStore.spec.ts` adds invalid ID routing. `team-launch-save.test.ts` covers the identical-save race. `delegated-agent-tools.test.ts` covers native and MCP against the same contracts; `agent-team-run-manager.integration.test.ts` includes the related-Team ordering test. Existing `root-team-run-termination.test.ts` carries the root cases. Existing status, application, delivery, journal, run-list and boundary guards retained. Non-selected groups in the December 16 list exclude all additions in the December 21 amendment.

## Checks Run

### IR-005 — Local Fix / CRR-006

macOS arm64, Node 22.23.1, Python 3.9.6. No base merge. Exact commands and outputs in the logs. The offline checks used `parseAgentMd`, `SkillRegistry` and `appendConfiguredSkillsCatalog` from software commit 2a16ec3872 in a temporary directory, with the manager's actual files. They check the instructions and catalog, **not** an entire model request or response.

| Check ID | Command / steps | Commit tested | Code and criteria | Result | Evidence / signal |
| --- | --- | --- | --- | --- | --- |
| IMP-74 | Parse agent and both configured skills, append native catalog and inspect the text available before a skill read | d1c91f2 | CR-016, CR-017, REQ-021 | Fail (reproduced instruction gap) | [Before](evidence/implementation/ir005/IMP-74-manager-before.log): both entries loaded, five checks false |
| IMP-75 | Repeat the same check | ae70cd6 | CR-016, CR-017, REQ-021 | Pass | [After](evidence/implementation/ir005/IMP-75-manager-after.log): five true; first-action read, settings and consent instructions appear without the skill body |
| IMP-76 | Check YAML, order and scope of settings, interruption and messaging instructions; compare preserved rows and config; diff and package links | ae70cd6 | CR-016…018, SC-08/09 | Pass | [Flow checks](evidence/implementation/ir005/IMP-76-manager-flows.log): “All prior scenario rows intact; one added”, 0 broken or unnamed links, 2 files +15/−8 |

No live provider, instance, UI, server suite or API/E2E rerun by implementation. The registration check stands because `agent-config.json` did not change.

### IR-004 — Local Fix / CRR-004

macOS arm64, Python 3.9.6. Exact commands in logs. No merge or push. Prior software evidence and IMP-69 for the unchanged config stand. No API/E2E, live model or peer run here.

| Check ID | Command / steps | Commit tested | Code and criteria | Result | Evidence / signal |
| --- | --- | --- | --- | --- | --- |
| IMP-71 | Inspect text for both refusal cases, stop confirmation and two transfer pointers | ba35b54 | Manager skill, CR-014/015 | Fail (reproduced) | [Before](evidence/implementation/ir004/IMP-71-status-base.log): “Status refused: (no instruction)” and two missing pointers |
| IMP-72 | Repeat text checks; review both scenarios against the step 2 rules above | d1c91f2 | SC-08, SC-09, CR-014/015 | Pass | [After](evidence/implementation/ir004/IMP-72-status-rules.log): 9 wording checks present, including both pointers before delegation |
| IMP-73 | Diff and scope checks, config identity, package links, table shape, preserved rules | d1c91f2 | Manager package, REQ-019/021 | Pass | [Scope](evidence/implementation/ir004/IMP-73-skill-scope.log): one file +6/−3, 105 nonempty lines, “0 broken link(s), 0 unnamed link(s)” |

### IR-003 — Local Fix / CRR-003

Each log includes the exact command, date and agents commit. macOS arm64, Python 3.9.6. No base merge. Existing software evidence stands only for unchanged code, including the unrelated base failure FU-729-15. No server, frontend or provider run in IR-003.

| Check ID | Command / steps | Commit tested | Code and criteria | Result | Evidence / signal |
| --- | --- | --- | --- | --- | --- |
| IMP-68 | Parse JSON and require one of each tool | baa75f0 | Manager config, REQ-021 | Fail (reproduced) | [Base](evidence/implementation/ir003/IMP-68-manager-base.log): four zero counts, exit=1 |
| IMP-69 | Diff, JSON, byte comparison after removing the four lines, frontmatter, skill resolution, package check-links.py | ba35b54 | Manager package, REQ-021 | Pass | [Package](evidence/implementation/ir003/IMP-69-manager-definition.log): four counts of 1, “Exact four-line insertion only; no other JSON bytes changed”, 0 broken links, 0 unnamed links |
| IMP-70 | Check step 2, order of consent before actions, scenario labels and table shape; inspect full diff against tool contracts | ba35b54 | Manager skill, CR-013 / AC-034 instructions only | Pass | [Instructions](evidence/implementation/ir003/IMP-70-manager-instructions.log): six stopped-team permission sites, step 4 exception and release reference |

Two files, 4 lines added to JSON and 19 added / 7 removed in the skill (42 and 103 nonempty lines respectively). Configured skill `project-task-management` is bundled; unchanged shared `reflection` checked read-only in the local skills source, not copied. Repository privacy hooks ran at commit. No live behavior inferred from text checks.

### IR-002 — Local Fix / CRR-001

[Evidence index with individual logs](evidence/implementation/ir002/IMP-results.md). Each log starts with the commit, date and command/steps. macOS, Node 22.23.1, scratch HOME and isolated fixtures as in IR-001. No base refresh in this round; 5f3b72db6e and e6a4f1463d differ from 1e40559254 only in ticket documents. A “+” includes the working source then in progress, committed at 33757900d1. No live or API/E2E execution.

| Check ID | Command / steps | Commit tested | Env | Code and criteria | Result | Evidence / signal |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-51 → 52 | vitest three save suites → expanded shutdown, journal-independent native/MCP and manager tests | e6a4f1463d+ | S | CR-001, UC-017 | Fail → Pass | 7 failed → 229 passed |
| IMP-53 → 55 | test:nuxt six changed suites | e6a4f1463d+ | W | CR-002…009; edit state, stops, focus and status | Fail → Pass | 7 failed → 92 passed |
| IMP-54 | vitest run tests/architecture (whole directory) | e6a4f1463d+ | S | CR-010; application-framework-boundaries | **Fail (baseline only)** | registration now green, all 26 application-framework cases pass. 85 passed overall; only node-access-boundaries:117, missing NAS-83…89, FU-729-15, already reproduced on base by CRR-001. Not a waiver or ticket fix |
| IMP-56 | vitest 10 server selections | e6a4f1463d+ | S | CR-001; all three paths, catalog throw, native/MCP output | Pass | 233 passed; checks manager and actual handle fence callbacks as well as controlled test refusals |
| IMP-57 → 58 | test:nuxt Settings + editor, then rerun editor subject and disposable mount | e6a4f1463d+ | W | CR-002…009, store-derived patches | Fail → Pass | 177 passed, 1 stale mock supplied empty patches; corrected fixture, all 6 subject tests and 1 render test pass |
| IMP-59 | Playwright offline Chrome, mounted markup + Tailwind, reduced motion | e6a4f1463d+ | M | CR-004, 006…008 | Pass | six layouts, two spinner animation names `none`; screenshots below |
| IMP-60 | pnpm -C autobyteus-web typecheck | e6a4f1463d+ | M | CR-002…009,011 | Pass | 0 production; test debt 85 in 35 files at baseline, before restricting the new header condition to Teams (IMP-62) |
| IMP-61 → 63 | pnpm -C autobyteus-server-ts typecheck | e6a4f1463d+ → 33757900d1 | M | CR-001, 010…012 | Fail → Pass | first test mock omitted the result's message field in its inferred type. Corrected mock; 0 production, 773 in 265 test files, no baseline increase |
| IMP-62 | test:nuxt editor subject, copies, runtime/Org, modal and phone | e6a4f1463d+ (33757900d1 web) | W | CR-004…009; keep Org header behavior | Pass | 44 in 5 files |
| IMP-64 | git diff --check; source size/delta + specific static assertions | 33757900d1 | M | CR-008,009,011,012 | Pass | 94 changed hand-written source files; three direct draft imports, five unused imports, one unused parameter absent; two IDs correct; reduced motion classes on all three controls |
| IMP-65 | vitest delegated-agents, standalone termination/fence/idle shutdown and application-framework boundaries | 33757900d1 | S | CR-001/010 after fixture correction | Pass | 67 in 5 files, including 23 adapter and 26 boundary tests |
| IMP-66 | nice -n 15 pnpm check:module-cycles --ticket | 33757900d1 | M | graph / CR-009 | Pass | 0 new pairs, 12 review findings |
| IMP-67 | web boundary, localization boundary, literal audit, icons and catalog | 33757900d1 | M | CR-007…011 | Pass | 5 exits 0; 3669 test files in 65 groups |

- IMP-66 **ticket** mode: target origin/personal 0ba72e1eaa, merge base 37759a4616, HEAD 33757900d1. Same five groups (server file group and two folder depths, web two folder depths) and seven retained directions as IMP-50; the dispositions in “Base and dependency graph” below still apply. The mobile → runConfigEditing value edge count fell from 2 to 1 (existingAgentModelConfigDraft equality, not Team draft policy). No new reciprocal pairs. Delivery still needs the integrated strict check and fresh target.
- Unchanged cases stand as described in the Test Impact Plan. Status contracts, generated client, localization texts, other runtimes and earlier unaffected surfaces were not re-exercised in full. Retained IR-001 build and probe limitations below, plus FU-729-15. All reported passing counts are selection-specific; do not sum overlapping runs.

### IR-001 — baseline before CRR-001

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

- No new base merged in this resumed round. Solution Designer rebased prior work from f16a53a1cc to 37759a4616. Earlier evidence under `evidence/implementation/`: `r3/v1-{red,green}.log`, `r3/member-stop-*.log`, `r3/step3-plan-rename.log`; `after-rebase/stop-probe-run.log` SGD-01…09 and `repro-after/` predate this latest base. Reuse unchanged composer logic only; no claim of current end-to-end coverage. Meeting points rerun: handle/keyProblem and switch IMP-17, manager/restore IMP-33/36, application and root/validation IMP-45, status IMP-48/49, desktop/menu/phone IMP-29/34/46. Full type gates IMP-44/47 (IR-002 refresh: IMP-60/63).
- **Ticket** graph checks IMP-42 and IMP-50: origin/personal 673baca1f7, merge base 37759a4616; HEADs 27ced4a686 then 1e40559254. No new reciprocal folder pairs. Final dispositions of the **12** non-blocking findings:
  1. Server file group (416 → 429) and depth 2 / 3 groups (+1 folder each: agent-tools/delegated-agents): retain the common parsing, ownership and existing startup registration / composition. Contracts use service types and late binding, not another runtime composition. Provider boundaries tested in IMP-45. AR-011 preserved; no running → execution/task import.
  2. Two existing web folder groups (95 / 109 members unchanged): retain shared presentation, draft services and typed confirmation references for mobile/desktop. IMP-42's **additional** file group runMemberTree → delegatedLaunchSelectionClient → delegatedLaunchRows → runMemberTree is **removed** by moving DelegatedSaveTarget to types/runSettings, confirmed in IMP-50.
  3. Seven type-to-value directions retained: server execution → running at depth 2 calls the shared activity fold. At both web depths 2 and 3, utils/runSettings → services/runConfigEditing uses selection equality; the reverse direction uses the standalone member override reset helper; utils/runSettings → stores reads status on demand, not on module initialization. No duplicate policy or new startup side effect needed.
- The target has advanced since the rebase. Integration must run the strict graph gate against its current fetched target and repeat affected checks. No strict integrated result claimed.

## Frontend Rendered-Result Check

- IR-003…005: **Not Applicable**. Only an agent definition and skill changed. No change to rendering or UI controls.
- **IR-002 / IMP-58, 59, 62**: exercised the mounted desktop and phone components with the same isolated fixtures and compared the revised layouts to the Product Team spec (focus rule (e), TR-007…010, motion, DC-17). Verified focus on Cancel, blur to body → Tab back inside, Escape from body, return to Save and to Stop after restart. Checked the phone switches and sheet, and confirmed disabled actions and Escape while saving in the regular component tests. In offline Chrome with reduced motion, both spinners' computed animation names were `none`. Pulse class separately checked in IMP-64.
- 2026-12-21, e6a4f1463d + IR-002 edits. Desktop 640×685: [stopped writer still shows Error, no Stop](evidence/implementation/ir002/IMP-59-failed.png), [confirmation](evidence/implementation/ir002/IMP-59-dialog.png), [saving](evidence/implementation/ir002/IMP-59-saving.png). Phone 412×915: [Error and Team notice in member view](evidence/implementation/ir002/IMP-59-phone.png), [same Team name in Team view](evidence/implementation/ir002/IMP-59-notice.png), [disabled sheet buttons while saving](evidence/implementation/ir002/IMP-59-sheet.png). Inspected spacing, wrapping, status color and disabled controls. The notice screenshots use a fixed canSave fixture and do not test save eligibility. Remote copy badge: mounted component test, not a second computer. Same connected and localization limitations as IR-001.

### IR-001 baseline

- Compared the approved Product package (DC-01…20, especially VIS-008/009/105/107) with the existing cards, member rows, model menu, status badges, stop buttons, Save bar and phone row/sheet. Left side unchanged. AC-023 uses the existing runtime-to-model menu.
- TESTING.md Nuxt component surface: mounted real Settings components with stubbed stores, options and stop action. Exercised switch, Stop, Save and Cancel through the mounted views; checked focus/keyboard, preservation of edits and a restart in the repeatable component suites. A disposable local fixture serialized the mounted markup for isolated offline Chrome with app styles, English localization and icons. No connection to a user session. IMP-31 was a harness check: its root selection and placeholder labels were not useful visually. Corrected mount selector and real translations for IMP-32. No preview fixture left in production.
- Inspected IMP-32 PNGs (2026-12-21, f798f77f23 + working UI changes): desktop Settings pane 640×685 [member](evidence/implementation/sr017/IMP-32-member.png), [Team preview](evidence/implementation/sr017/IMP-32-desk.png), [dialog](evidence/implementation/sr017/IMP-32-dialog.png); phone 412×915 [Team](evidence/implementation/sr017/IMP-32-phone.png), [sheet](evidence/implementation/sr017/IMP-32-sheet.png), [restart](evidence/implementation/sr017/IMP-32-restart.png). Checked member-only stop, preview emphasis, own-choice list, Cancel/Save placement, row alignment and disabled/restart note. The live all-stopped badge defect caught in IMP-28 was corrected to use the shared live fold. IMP-46 includes Cancel/Escape/focus and copy sequencing after the final edits.
- Limitations: desktop pane, not a whole Electron window; static Chrome visual inspection plus mounted component interactions, not a connected browser session. Not a real phone, provider, zh-CN visual check, full viewport matrix or integrated accessibility audit. Later catalog-loading and routing hardening covered by unit and type checks, not another visual capture.

## Downstream Coverage Hints / Suggested Scenarios

- Start from design §Change / Refactor Sequence, step 9 and the catalog. On a clean isolated instance use `evidence/repro/team-member-stop-repro.mjs` as the original reproduction. Extend the scenario to stop b while a and c run, see only b offline and the Team live, Save b, have a message b and verify b uses the new model. Include a waiting delivery, status restart during editing/confirmation and failure paths. Demonstrate AC-015 / DEC-005 to the founder through the coordinator.
- Check started Teams and copies on desktop/mobile, all stopped → Idle while root live, then explicit Team stop, overrides removed only after confirmation, member exception + Reset, two copies and a refusal on the second. Replace SSR-002 (autobyteus-832), review MSP-67/70, stale copy-default and member-view Team-stop assertions listed above; rename alone is not adequate. Recheck AC-023 in browser.
- Tool tests with actual runtime binding: enable only for the test caller, compare native/MCP, wrong owner/node/ID and stopped reads, stale idle → busy between read and change, explicit interruption vs no permission, invalid mixed batch, save then activate on the right choice, simultaneous related roots and a failing write. Verify journal and unchanged delegate_task messages.

## API / E2E / Executable Coverage Investigation And Execution Still Required

After source review, API/E2E should rerun H2–H5 against **ae70cd6** ([method](evidence/api/H2-method.md), DEC-020, AC-034). Use only the isolated instance with the actual branch package, TESTING.md's vault and live gate, one heavy job at a time. Check the first skill read, wait/stop prompt, member-only save, follow-through message and the stopped team's full preview before a fresh user yes. Inspect actual tool calls and activity; an activation timeout does not prove a team stayed stopped. Continue the open cases in [API-REV-002](api-e2e-revision-record.md). No live pass, release or delivery claim. No merge of the agents branch without the founder's yes.
