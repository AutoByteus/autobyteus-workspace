# Implementation Handoff

autobyteus-87: updated instructions and members reach the agents without a restart of AutoByteus.

## Upstream Artifact Package

All in `tickets/in-progress/updated-team-instructions-87/`.

- Upstream review applicability and handoff-rule result: architecture review selected (Medium / High); passed, ARCH-REV-004 (SR-007, which answers code review round 2).
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-007)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `probes/updated-instructions.mjs`, `evidence/before/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md`, `code-review-revision-record.md` (CRR-002: Fail; CR-003 High, `Design Impact`; CR-004 Medium), `design-review-report.md` (ARCH-REV-004; AR-009 Low), `evidence/architecture-review/brief-studio-file-order.log`

## Current Implementation Summary

1. **Texts are read at each start (DS-001).** The configured agent handle is given `buildMemberExecutionContext` instead of a built context, and `MemberExecutionContextBuilder` no longer caches a team's instructions. A new run, a restore and a member started again inside an open team all read them then.
2. **A replacement stops a running application first (DS-002).** `ApplicationRunControlService.stopBeforeReplacement`, called by the catalog transition for `update` and `reload` before anything is prepared. The file Replace question says so while the application runs.
3. **An application's team follows its definition, and its binding follows the team (DS-003, DS-005).** The run reports `MEMBERS`; the observer stores current and former members (`formerMembers`, item 10); every reader of a binding's runs uses `bindingRunIds`; the page stream names a producer from the event's own member.
4. **Open conversations of an application that was off are taken up on the new version (DS-004, UC-014).** Reentry calls `takeUpOpenConversationsAgain` after recovery and before the application is active. It works in two passes, each step in its binding's queue: every open conversation at rest is ended, and only then is each ended one brought back, so no old run still holds a skill folder that the new version moved. The second pass reads the binding again and leaves one that the user stopped in between (AR-008).
5. **The members of an application's team are told of a change (REQ-004, AC-004).** Both hosts add their `TeamChangeNoticeSource` to the notices of application runs. Found by the built-server test: see Deviation 4.
6. Docs: `GLOSSARY.md`, `docs/custom-application-development.md`, the backend SDK's and the contracts' READMEs, and in the server's docs `design/collaboration_model.md` §2.1 and the module docs `agent_team_execution`, `application_orchestration`, `applications`, `application_listing`, `prompt_engineering`, `agent_execution`, `skill_update_notices`. Design case 85 (written with the design as Case 80, renumbered at each base merge) still matches.
7. AR-006: the two rows are in the design's Dependency Rules table (the Solution Designer's SR-006 commit carries them). AR-007 is resolved upstream. AR-008: the second pass reads again, and the design's two sentences that said otherwise are corrected (the interface row of `takeUpOpenConversationsAgain`; autobyteus-98 under Risks).
8. **`origin/personal` (`5712e96675`) is merged into the branch**, as the Solution Designer asked (autobyteus-97, 959, 965). The design did not need to change. Where the ticket's part sits now:
   - The members report moved with autobyteus-97: `ObservedRunLifecycle.members()` builds the `MEMBERS` event (the one place that builds lifecycle events), and `team-run-lifecycle-observer.ts` calls it before `attached()` and on every membership event. The earlier method in `TeamRunService` is gone.
   - A failed run that works again reports `ATTACHED` a second time without `MEMBERS`: the binding keeps its current and former members (new unit case).
   - A member removed while it works stays in the reporter's running set until its own status says otherwise. It does: it is only retired when quiet, so its idle status is published first (new integration case with the real root, flat factory and reporter). Nothing is cleared at `MEMBERS`: the run really is working until then.
   - `member-team-context-builder.ts` keeps the ticket's fresh read of the team and the base's per-call team tool names.
   - `docs/design-cases.md`: the ticket's case was renumbered to 84.
9. **Code review round 1 (CRR-001): a member that is finishing its turn after the team was edited.**
   - CR-001: the application tool check no longer compares the caller with the member now at its address; the Team run alone says who may act there (`requireLiveTeamMember` → `authorizeSender`: run, address, live; current or leaving).
   - CR-002: the page's Stop for a whole team now asks the Team run for every member at work (`interruptTeam` in the execution scope: the members, and former members still marked `leaving`). A named member is still one interrupt; a removed member's address is still refused.
   - Found while fixing: Brief Studio refused such a member's late artifact. Code review made it CR-003; fixed in item 10.
10. **The binding says which members left (SR-007; CR-003).** The stored and the public Team binding have an optional `formerMembers`, each entry with the address the member had. It replaces the unreleased `formerMemberRunIds`, so there is no reader for that name. `applicationMemberOfRun(binding, agentRunId)` in the SDK contracts finds a run's member in both lists, exported by the backend and the frontend SDK. Brief Studio (live and catch-up), Socratic Math Teacher (catch-up) and the computer event relay use it. `members` alone says whom an application can write to; no contract version changes.
11. **CR-004:** a Team target no longer carries `producers`; the single agent's `producer` stays.
12. **AR-009:** the catch-up reads former members' runs first, then the current ones, as designed; I corrected the design's reason for the order rather than changing to publication order.
13. **Base merged twice more this round:** `6da057ab33` (autobyteus-961; one conflict, `docs/design-cases.md`: its Case 84 keeps the number, this ticket's cases are now 85 and 86) before the change, and `9f784903c0` (autobyteus-784 and 105, iOS and records only, no file in common) after it.

- Implementation cycle: `Rework` (code review round 2, design revision SR-007)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review revision IDs: `CRR-002`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-003`, `CR-004`, `AR-009`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, classification
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: server orchestration and team execution, one web sentence, one stored and now public optional field, one added SDK function and two sample applications; it changes when running agents are stopped and who a binding's members are.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Run To Member: Every Reader Of A Binding's Members

Searched in server, web, SDKs and bundled applications (`runtime.members`, `formerMembers`, `bindingRunIds`, the member rows table). The web and the applications' pages read neither list.

| Reader | Current, also added or returned | Removed or replaced, still at work | Removed or replaced, turn ended | Checked by |
| --- | --- | --- | --- | --- |
| `bindingRunIds`: ownership, published artifacts and their folder, memory, lookups, deletion, recovery | own | own (former list) | own (former list) | store, ownership, host and observer units; the location service lists former members (read) |
| Run → member, `applicationMemberOfRun`: computer event relay, Brief Studio (live, catch-up), Socratic (catch-up) | found | found, with the address it had | found | contracts unit, relay unit, IMP-18 (Brief Studio, live and catch-up), IMP-20 probe (Socratic) |
| Address → member: target authorization, conversation read, first input, a named member's Stop, backend SDK target builder | the member | replaced: the successor; removed: refused | the same | leaving-member integration test |
| Application tool check | allowed (asks the live run) | allowed | refused | leaving-member integration test |
| Whole-team Stop | interrupted (the run's tree) | interrupted | not at work | leaving-member integration test |
| Page stream's producer name | from the event's member | the same | no events | runtime source units |
| `__autobyteus_run_binding_members` rows | written | not written (as designed) | not written | store test |

## Reviewed Behavior Implementation Trace

Paths under `autobyteus-server-ts/src/` unless they say otherwise.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001, UC-006, UC-009 | A new run gets the current team and agent texts, also after an older version is installed | `configured-agent-execution-handle.ts` (`buildAgentRunConfig`) → `flat-team-agent-execution-handle.ts` → `member-team-context-builder.ts` | Done |
| UC-002 | A continued conversation gets the new texts, members and rules, with history | reopen → restore → `team-membership-planner.ts` follows → `team-run-lifecycle-observer.ts` `MEMBERS` → `application-run-observer-service.ts` | Done |
| UC-003, UC-004 | A running application is stopped as by Stop, replaced, and stays stopped; the question says so | `application-package-command-service.ts` → `application-catalog-transition-service.ts` → `application-run-control-service.ts`; web `ApplicationInstallDialog.vue` | Done |
| UC-005 | Members and rules change in an existing conversation; the app and a connected page reach a new member; the others are told; one still working finishes its turn with its tools, and the page's whole-team Stop reaches it | planner, observer, `models.ts` (`bindingRunIds`, `bindingMember`), codec, `application-agent-stream-runtime-source.ts`; `compositions/build-studio-server.ts` and `start-standalone-application-host.ts` (notice source); `application-run-ownership-service.ts`, `application-orchestration-host-service.ts` `interruptRun`, `application-execution-scope.ts` `interruptTeam` | Done; a member's last file or computer is placed by `formerMembers` and `applicationMemberOfRun` |
| UC-007 | An open conversation keeps its texts until its next start | unchanged | Preserved |
| UC-008 | A definition that cannot be used leaves the run as it is | planner (unchanged tolerance, now also for application runs) | Preserved; see Known Risks on a removed team's text |
| UC-010 | An application that is off is not stopped; its open conversations continue on the new version | `application-reentry-service.ts` → `application-run-binding-continuation-service.ts` | Done |
| UC-014 | The new version's agents start although the old version's agents held skill folders of the same names | running: DS-002 (the Stop ends every run); off: `application-run-binding-continuation-service.ts`, all ended before the first is restored | Done; built-server test on the Codex runtime |
| UC-011 | A failed stop replaces nothing; a failed install puts the old version back, stopped | `stopBeforeReplacement` rejects; transition rollback; command service discards `<root>.new` | Done |
| UC-012 | Another application is not touched | the stop names only the package's applications | Preserved |
| UC-013 | Grok Build and Antigravity keep a conversation's first instructions | unchanged | Preserved (FU-001) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `agent-collaboration/execution/backends/configured-agent-execution-handle.ts`, `agent-team-execution/{local/flat-team-agent-execution-handle,services/member-team-context-builder,services/team-run-lifecycle-observer,membership/team-membership-planner}.ts`
- `application-orchestration/{domain/models,domain/application-run-binding-record-codec,services/application-run-observer-service,services/application-run-control-service,services/application-catalog-transition-service,services/application-run-binding-continuation-service,services/application-reentry-service}.ts`
- `runtime-management/domain/{observed-run-lifecycle,observed-run-lifecycle-event}.ts` (the event is now a union: lifecycle phases, or `MEMBERS`)
- `application-orchestration/services/{application-run-ownership-service,application-orchestration-host-service}.ts`, `application-platform/execution/{application-execution-scope,application-execution-scope-contracts}.ts` (CR-001, CR-002)
- SR-007 and CR-004: `autobyteus-application-sdk-contracts/src/application-agent-bindings.ts`, the two SDKs' `index.ts`, `applications/{brief-studio,socratic-math-teacher}/backend-src/services/*-artifact-reconciliation-service.ts`, `application-computers/application-computer-event-relay.ts`, `application-orchestration/services/application-agent-target-authorization-service.ts`
- `compositions/build-studio-server.ts`, `standalone-application-host/start-standalone-application-host.ts`, `application-platform/execution/application-execution-profile-builder.ts` (comment)
- `autobyteus-web/components/applications/ApplicationInstallDialog.vue` and the `applicationsPage` messages (en, zh-CN)

## Important Assumptions

- Server `update` covers the file Replace, the listing Update and Reinstall; `reload` covers a folder's Reload. `import` and `remove` stop nothing (Remove is FU-002).

## Known Risks

- **An agent of the old version that works while the program is off** is not ended, so it keeps its skill folders until its run ends; a new agent with a skill of that name in another folder cannot start until then (accepted in the design).
- **A team that no longer exists gives no team instructions at a member's start.** Before, the builder's cache could still give the old text until a restart. The conversation itself goes on (members kept, warning). A package the loader cannot read keeps its last good version, texts included.
- **Deviation 1:** `application-package-command-service.ts` was listed as "Keep". It gained one `discardPending` in the transition's catch: a refusal before the files are applied would otherwise leave `<root>.new`.
- **Deviation 2:** the dialog's sentence is a second paragraph, not appended to the first, so each language keeps its own punctuation.
- **Deviation 3 (the reviewer's suggestion, taken):** in DS-004, if a quiet run's end is not accepted and the owner's Stop then throws, the binding is observed again before the error is logged (`endRun`'s `whenNotStopped`).
- **Deviation 4, please review:** the design reused the team's change notices as they are, but an application's runs take their notices from their own list (autobyteus-80: the hand-over notice and the host's detector), so an application's members were never told and each notice stayed in memory. Both hosts now add the team-change source to that list. No new mechanism; the Application profile gets one more notice. The other studio notices (tool lists, skills, background tasks) stay out.
- A pending team-change notice is held in memory, as for the user's own teams: a restart of AutoByteus before the member's next input drops it (the member still has the new rules and members).
- autobyteus-98 changes the same files and is not in the merged base. When it is merged, run the design's merge checks under Risks; its waiting switches in recovery must start only after DS-004 has finished, because a switch starts a run (AR-008).
- **A reload that breaks a running application now leaves it stopped after the repair**, until somebody enters it: the reload stopped it as the user's Stop does (REQ-002), and a repair starts nothing that was stopped. Its held events are delivered at Enter. The stop mark also stays if the package is removed and imported again.
- An application other than the two samples that searches `binding.runtime.members` for a file's or a computer's run still refuses, or cannot name, a member that left, until it uses `applicationMemberOfRun`. The developer guide says so.
- `autobyteus devkit dev --host studio` still tells the user to reopen a page that the reload now closes (FU-003).
- **Brief Studio, a former and a current member at one address (AR-009):** live, the file published last is shown. A former member's file that only the catch-up finds still replaces a current member's file of the same kind that arrived live, because a recorded file is skipped.
- Two configuration built-server cases run at the 5 s limit and fail under load (FU-004).
- `interruptTeam` reads who is at work and then sends the interrupts. A member whose turn ends in between is refused by the root and nothing happens; that refusal is not an error.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: as in `design-spec.md` (bug fix with one behavior decision)
- Reviewed root-cause classification: a second copy of the team's text, and a context built once per handle
- Reviewed refactor decision: `Refactor Needed Now` (both copies removed)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the probe on the unchanged build reproduced the fault (old team text, new agent text).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (`summaryCache`/`resolveSummary`, the handle's construction step, three private run-ID collectors, `bindingContainsRunId`, `resolveTeamAgentProducer`; the tool check's address comparison; a Team target's `producers`, CR-004)
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files stayed within size guardrails: `Yes` (none over 500 non-empty lines; largest changed-line delta 104, the continuation service). `configured-agent-execution-handle.ts` grew from 499 to 500 non-empty lines, at the limit and not over it; `build-studio-server.ts` is at 497 after the merge (the base added to it; the ticket adds 2 lines).

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: `design-spec.md`, persisted data
- Implementation follows the approved decision: `Yes`
- Direct-use evidence: the codec reads a record without `formerMembers` as none and omits the field when empty (`application-run-binding-store.test.ts`); no schema change. `formerMemberRunIds` of the earlier rounds was never released, so nothing reads it.
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build output and are not committed.
- `pnpm -C autobyteus-web typecheck` rebuilds the server's shared packages; do not run it beside a server build or server tests in the same worktree.
- The built server `dist` must be rebuilt before any built-server test or probe of this change.

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | binding record, observer, continuation, reentry, run control, stream producer | 1, 3 |
| `app-pages` | the running application is stopped before a replacement; the replace question; the app's conversations and pages | 3 |
| `app-catalog` | Update, Reinstall and file replace now stop a running application | 3 |
| `app-config` | tests reload a package, which now stops the running application; the secrets integration test builds the transition service | 1, 3 |
| `teams` | member context built at each start; application-bound team runs follow their definition; `MEMBERS` report | 1, 3 |
| `collaboration` | the configured agent handle's option changes | 1 |
| `orgs` | the team member handle is used by Org-mounted teams | 1 |
| `agent-runs` | tests construct the configured agent handle | 1 |
| `computers` | an integration test drives the run observer; a former member's run now counts as the application's | 1, 6 |
| `run-history` | a former member's run now belongs to its binding | 6 |
| `others` | runs on every ticket | — |
| `app-sdks` | (SR-007) the public Team binding, a new SDK function, two sample applications | 2, 5 |

Unaffected areas: the groups not picked, gathered under one reason each.

- No runtime's system prompt composition, tools, turns or run status change: every `*-runtime` group, `agent-tools`, `mcp-and-tool-lists`, `runtime-management`, `runtime-switch`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `skills`, `memory`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `llm-providers`.
- No stored file moves and none of their code reads the application run lookup (searched `src`): `context-files`, `user-files`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `projects`, `phone`, `migrations` (the one migration test that writes a binding row is run by itself as a search hit).
- Their tests restart or start a node without entering an application: `restart-resume`, `server-lifecycle`.
- No change to their code: `node-access`, `remote-access`, `remote-collaboration`, `extensions` (one composition test is run by itself as a search hit), `settings`, `updates`, `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `ts-*`, `stream-contracts`, `build-release`.
- `web-shell`: only its localization tests and guards (two message catalogs gain a sentence).

Search: every name the change removes or renames, and every owner it changes. `git grep -l <pattern> -- autobyteus-server-ts/tests autobyteus-web/tests 'autobyteus-web/**/__tests__/**'`.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `ConfiguredAgentExecutionHandle` option `memberExecutionContext` | `new ConfiguredAgentExecutionHandle` | `team-member-reopen-failure.integration`, `configured-agent-execution-handle`, `configured-agent-switch-activation`, `root-recovery-command`, `agent-provider-composition-boundaries` |
| "Member context construction is pending", "construction cancelled" | the strings | none |
| `summaryCache` / `resolveSummary` | the names | none |
| `collectBindingRunIds` / `collectRunIds` | the names | `studio-application-computer-service` (its own helper of the same name) |
| `resolveTeamAgentProducer` | `new ApplicationAgentStreamRuntimeSource` | `application-agent-communication-ws.integration`, `application-agent-account-move`, `application-agent-runtime-source` |
| `followsTeamDefinition` | `TeamMembershipPlanner`, `followsTeamDefinition` | `team-run-follows-definition.integration`, `team-membership-planner`, `team-membership-change` |
| `observeTeamRunLifecycle` (now sends `MEMBERS` first) | the name | `run-binding-deletion-computers.integration`, `application-run-single-stop.integration`, `application-run-binding-deletion.integration`, `application-execution-scope`, `team-run-service`; fake team roots also in `application-key-problem` |
| `ApplicationCatalogTransitionService` (new dependency) | `new ApplicationCatalogTransitionService` | `application-catalog-transition-secrets.integration`, `application-catalog-transition-service`, `application-execution-event-journal-recovery` |
| `ApplicationReentryService` (new dependency) | `new ApplicationReentryService` | `application-reentry-service`, `application-execution-event-journal-recovery` |
| Update/reload now stop a running application | `reloadApplicationPackage`, `importApplicationPackage`, `application-file-replace` | built-server: `application-listing-lifecycle`, `application-listing`, `application-configuration`, `application-launch-settings`, `application-owner-actions-and-link-trust`, `application-reload-repair`, `application-setup-without-default-runtime-import`; integration: `application-reinstall`; web: `ApplicationInstallDialog.spec`, `application-listing-probe.mjs` |
| the tool check's refusal (CR-001) | `does not own configured producer`, `requireLiveApplicationToolProducer`, `createBoundRun` | `application-run-ownership-service`, `application-tools-after-error`, `application-native-run-failure-reporting`, `application-agent-tool-gateway`, `application-agent-tool`, `application-agent-tools-mcp-routes.integration`, `brief-studio-agent-tool-mcp.integration` |
| whole-team Stop (CR-002) | `interruptRun`, `interruptTeamMember` | `application-orchestration-host-continuation-entries`, `application-execution-scope`, `application-agent-conversation-service`, built-server `application-agent-conversation` |
| `formerMemberRunIds` → `formerMembers` (SR-007) | the name | `team-run-follows-definition.integration`, `application-team-member-leaving.integration`, `team-run-service`, `application-orchestration-host-service`, `application-run-binding-store`, `application-run-observer-members`, `application-run-ownership-service` |
| a Team target's `producers` (CR-004) | `producers:` | `application-agent-runtime-source`, `application-agent-target-authorization-service`, `application-orchestration-host-continuation-entries`, `application-orchestration-host-service`, `application-team-input-root-dispatch` |
| run → member lookups (SR-007) | `runtime.members`, `ApplicationComputerEventRelay` | `brief-studio-imported-package.integration`, `application-computer-event-relay`, built-server `application-tools-after-error` (address lookup, unchanged) |
| binding lookups and ownership | `replaceBindingLookups`, `ApplicationRunOwnershipService` | `application-run-ownership-service`, `application-orchestration-host-service`, `application-run-visibility.integration`, `application-owned-studio-run-model-config.integration`, `extension-agent-kits-composition.integration`, `brief-studio-agent-tool-mcp.integration` |

Coverage decisions: the picked groups' tests and the search's hits. Paths are under `autobyteus-server-ts/tests/` unless they say otherwise.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `e2e/applications/app-pages/application-update-reaches-agents.e2e.test.ts` | app-pages | Add | AC-001 to AC-005 | the probe's journeys on a built server, with a restart and a page on the team |
| `e2e/applications/app-pages/application-update-skill-folders.e2e.test.ts` | app-pages | Add | AC-002 (UC-014) | moved skills and a renamed agent, running and off, on a runtime that links skills into the workspace (Codex over the fake app server) |
| `integration/application-orchestration/application-replacement-stop.integration.test.ts` | app-runtime | Add | AC-006 | refused package, stop failure, failed install, then success |
| `integration/agent-team-execution/team-run-follows-definition.integration.test.ts` | teams | Needs Update / Add | AC-004, AC-007 | an application's run follows; one whose team is gone keeps its members |
| `fixtures/current-team-run-fixtures.ts` | teams | Needs Update | — | takes an application binding |
| `unit/agent-team-execution/membership/team-membership-planner.test.ts`, `team-membership-change.test.ts` | teams | Needs Update | AC-004 | stated the old rule |
| `unit/agent-team-execution/teams/team-run-service.test.ts` | teams | Needs Update / Add | AC-004 | `MEMBERS` before `ATTACHED` and on each membership event |
| `unit/agent-team-execution/teams/member-team-context-builder.test.ts` | teams | Add | AC-005 | definition read at each build |
| `unit/agent-collaboration/collaboration/configured-agent-execution-handle.test.ts` | collaboration | Needs Update / Add | AC-005 | option is a builder; identity check moves to start; each start builds again |
| `integration/agent-collaboration/team-member-reopen-failure.integration.test.ts`, `configured-agent-switch-activation.test.ts`, `root-recovery-command.test.ts` | collaboration, agent-runs | Needs Update | — | constructor option |
| `architecture/others/agent-provider-composition-boundaries.test.ts` | others | Still Valid | — | reads the construction site |
| `unit/application-orchestration/application-run-observer-members.test.ts` | app-runtime | Add | AC-004 | `MEMBERS` stores members and former members, status untouched |
| `unit/application-orchestration/application-run-binding-store.test.ts` | app-runtime | Add | AC-004 | `formerMembers` in the record, only current members in member rows, duplicate run refused |
| `unit/application-orchestration/application-run-ownership-service.test.ts`, `application-orchestration-host-service.test.ts` | app-runtime | Add | AC-004 | a former member's run stays the binding's |
| `unit/application-orchestration/application-run-binding-continuation-service.test.ts` | app-runtime | Add | AC-002 | taking open conversations up again: the two passes, a failure in either, a Stop between them (UC-014, AR-008) |
| `unit/application-orchestration/application-reentry-service.test.ts` | app-runtime | Needs Update / Add | AC-002 | new dependency; after resume, before active |
| `unit/application-orchestration/application-run-control-service.test.ts` | app-runtime | Add | AC-002, AC-003, AC-006 | `stopBeforeReplacement` |
| `unit/application-orchestration/application-catalog-transition-service.test.ts`, `application-execution-event-journal-recovery.test.ts`, `integration/application-configuration/application-catalog-transition-secrets.integration.test.ts` | app-runtime, app-config | Needs Update / Add | AC-002, AC-006 | new dependency; stop before prepare |
| `unit/application-orchestration/application-key-problem.test.ts` | app-runtime | Needs Update | — | its fake team root needs a tree for `MEMBERS` |
| `unit/application-agent-streaming/application-agent-runtime-source.test.ts` | app-runtime | Needs Update / Add | AC-004 | producer named from the member's address; a member that joined later is heard |
| `autobyteus-web/components/applications/__tests__/ApplicationInstallDialog.spec.ts` | app-pages | Add | AC-003 | the sentence shows only while the application runs, EN and ZH |
| `autobyteus-web/tests/e2e/app-catalog/application-listing-probe.mjs` P08 | app-catalog | Needs Update / Add | AC-003 | the question of a running app in a real browser, and it stays stopped |
| `e2e/applications/app-catalog/application-listing-lifecycle.e2e.test.ts` | app-catalog | Needs Update | AC-002, AC-003 | found by the built-server run: it expected the running app to stay entered through an Update |
| `e2e/applications/app-config/application-configuration.e2e.test.ts` (API-24, API-25, API-46-11) | app-config | Needs Update | AC-002 | found by the built-server run: a reload or import now stops the app, so the test enters it again |
| `e2e/runtime/app-pages/application-reload-repair.e2e.test.ts` (RE-05) | app-pages | Needs Update | AC-006 | found by the built-server run: the quarantining reload is now made while the app is off |
| `integration/agent-team-execution/team-run-follows-definition.integration.test.ts`, removed working member | teams | Add (merge) | AC-004 | the report stays working until the removed member's own turn ends |
| `unit/application-orchestration/application-run-observer-members.test.ts`, second `ATTACHED` | app-runtime | Add (merge) | AC-004 | FAILED then ATTACHED keeps members and former members |
| `helpers/observed-application-run.ts`, `unit/application-orchestration/observed-run-lifecycle.test.ts` (both from autobyteus-97) | app-runtime, teams | Needs Update (merge) | — | the reporter needs the root's tree and tells `MEMBERS`; the event is now a union |
| `integration/application-orchestration/application-team-member-leaving.integration.test.ts` | app-runtime | Add (CRR-001) | REQ-004, AC-004 | real team run, observer, tool gate, target authorization, execution scope and host Stop: a member removed and one replaced at work |
| `unit/application-orchestration/application-run-ownership-service.test.ts`, stale producer | app-runtime | Needs Update (CRR-001) | — | the refusal of a wrong run is the Team run's now |
| `unit/application-orchestration/application-orchestration-host-continuation-entries.test.ts`, Stop | app-runtime | Needs Update (CRR-001) | — | a whole team goes to `interruptTeam`, a named member to `interruptTeamMember` |
| `unit/application-platform/application-execution-scope.test.ts`, interrupt | app-runtime | Needs Update (CRR-001) | — | `interruptTeam` does nothing for a run that is not live; the harness moved to `helpers/application-execution-scope-harness.ts` |
| `fixtures/driven-team-run-fixtures.ts` | teams | Add (CRR-001) | — | the real flat team run with driven agent runs, shared by the two integration files (moved out of `team-run-follows-definition`) |
| `integration/application-backend/brief-studio-imported-package.integration.test.ts`, replaced writer (live, catch-up) | app-runtime | Add (SR-007) | AC-004 | the packed Brief Studio in the real engine: the writer that left publishes its draft, delivered by the relay, or missed and found when the app starts again; the fake gateway's listener now has the real event type (one old type error gone) |
| `unit/application-computers/application-computer-event-relay.test.ts`, former member | computers | Add (SR-007) | UC-005 | its computer names it |
| `autobyteus-application-sdk-contracts/tests/application-agent-bindings.test.mjs` | app-sdks | Add (SR-007) | AC-004 | `applicationMemberOfRun`: current, former, by run; none otherwise |
| the files of the two search rows on `formerMemberRunIds` and `producers` | app-runtime, teams | Needs Update (SR-007, CR-004) | AC-004 | former members now carry their address; a Team target has no `producers` |
| every other picked-group test and search hit | — | Still Valid | — | no asserted behavior changes |

The first three rows were search hits I had first counted as `Still Valid`; the built-server run showed that they stated the old rule.

- Selected to run: see Checks Run.

## Checks Run

Environment of every row: Linux 7.0.0-48-generic, Node 22.23.2, `env -i` with a short scratch `HOME` and `TMPDIR`, umask 022; stand-in models and scripted or fake runtimes only, no account. Evidence in `evidence/implementation/`. "Code" paths are under `autobyteus-server-ts/` unless they say otherwise. `PRE` = `36ceaaeef3` (the ticket before the base merge), `MERGE` = `305b61e3f5` (the merge commit), `FIX` = `1b9945bfa5` (the code review fix), `SR7` = `7c332d61bf` (this round, on the merge `0ce528f281` of `6da057ab33`), `HEAD2` = `2c591869f0` (the merge of `9f784903c0` after it: iOS and records only).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `node probes/updated-instructions.mjs` before and after the change | base `402992cdf6`, then `PRE` | built server, stand-in model | `src/agent-team-execution`, `src/application-orchestration` | AC-001, AC-005 | Pass | `IMP-01-probe-before-after.log` | before, `newRunAfterEdit`: `"team": "OWN-TEAM-ONE", "agent": "OWN-LEAD-TWO"`; after: `"team": "OWN-TEAM-TWO"` |
| IMP-02 | `vitest run` on the unit, integration and architecture files of the picked groups and search hits | `PRE` | test database | the whole change | AC-001 to AC-007 | Pass | `IMP-02-server-unit-integration.log` | 541 files pass; the other 7 pass after `test:integration:prepare` and without my `--hookTimeout` flag (548 files, 4161 tests) |
| IMP-03 | `vitest run` on the two new built-server files | `PRE` | built server, stand-in model, fake Codex app server | DS-001 to DS-005 | AC-001 to AC-005, UC-014 | Pass | `IMP-03-built-server-new-tests.log` | `Tests  7 passed (7)`, `Tests  2 passed (2)` |
| IMP-04 | the running-off skill case on the build without the two passes | before `PRE` | as IMP-03 | `application-run-binding-continuation-service.ts` | UC-014 | Fail, as expected | `IMP-04-fail-first-old-build.log` | `Workspace skill path collision for Codex App Server skill 'alpha-notes'` |
| IMP-05 | `vitest run` on the 23 built-server files of the picked groups | `PRE` | built server | applications, team runs | AC-002, AC-003, AC-006 | Pass after test updates | `IMP-05-built-server-picked.log` | 4 cases stated the old rule and were updated; the rerun's 3 failures are `TEST_SERVER_START_TIMEOUT` under load (they passed the first time) |
| IMP-06 | web typecheck, picked web specs, electron link spec, dialog spec, localization guard and audit | `PRE` | jsdom | `autobyteus-web/components/applications`, `localization` | AC-003 | Pass | `IMP-06-web-checks.log` | `Tests  522 passed (522)`, `19 passed (19)` |
| IMP-07 | `application-listing-probe.mjs` (P08) | `PRE` | built server, web dev server, headless Chrome | `ApplicationInstallDialog.vue` | AC-003 | Pass | `IMP-07-replace-running-en.png`, `IMP-07-replace-running-zh-cn.png`, `IMP-07-replace-running-narrow.png`, `IMP-07-replace-not-running-en.png` | the second paragraph only while the application runs |
| IMP-08 | server build; server and web typecheck | `MERGE` | — | whole tree | — | Pass | `IMP-08-merge-build-typecheck.log` | `production errors: 0`; test-file errors at baseline (760 server, 84 web) |
| IMP-09 | `vitest run` on the 145 unit, integration and migration files of the merge rerun plan | `MERGE` | test database | where the two sides meet | AC-001 to AC-007 | Pass | `IMP-09-merge-server-tests.log` | `Tests  1242 passed \| 2 skipped (1244)` |
| IMP-10 | `vitest run` on the plan's 17 e2e files; then the configuration file and the team-tools file alone, and the 3 gated files with their switches | `MERGE` | built server, scripted and fake runtimes | applications, team runs, team tools | AC-002 to AC-006 | Pass after reruns | `IMP-10-merge-e2e.log` | first run: 5 failures from two cases over the 5 s limit (FU-004); alone `Tests  14 passed (14)`. Gated: 4 and 4 pass; team tools `10 passed (10)` after its server missed the start limit once |
| IMP-11 | `test:e2e:application-setup-without-default-runtime` | `MERGE` | built server, web dev server, headless Chrome, scripted runtimes | package reload with team changes, application setup | AC-002 | Pass | `IMP-11-merge-setup-probe.log` | `result Pass; browserErrors 0`, S01 to S05 |
| IMP-12 | licensing, artifact hygiene, test catalog, secret scan, `check:module-cycles --ticket` and `--base 5712e96675`, localization guard and audit | `MERGE` | — | whole tree | — | Pass | `IMP-12-merge-gates.log` | `new reciprocal folder pairs: 0`; 3 review findings (two imports of the address module's name function) accepted |
| IMP-13 | the new leaving-member case on the source before the fix, then on the fix with the four touched files | `aec6628872` source, then the tree of `FIX` | test database | tool gate, whole-team Stop | REQ-004, AC-004; CR-001, CR-002 | Fail as expected, then Pass | `IMP-13-leaving-member-fail-first.log` | before: `expected [ 1, +0 ] to deeply equal [ 1, 1 ]`, `does not own configured producer`; after: `Tests  55 passed (55)` |
| IMP-14 | `vitest run` on the `app-runtime` unit and integration folders, the ownership and tool-route files, `team-run-follows-definition`, unit teams and architecture; reruns below | tree of `FIX` | test database | every test that reaches the changed files | AC-004 | Pass after one fix and one rerun | `IMP-14-server-tests.log` | 168 of 170 files; the architecture guard asked for one reach into the run's tree (`rootTeamOf`), and the replacement-stop case timed out beside a typecheck (27 s alone). Then `48 passed (48)` and `tests/unit/application-platform` `149 passed (149)` |
| IMP-15 | server build; server typecheck; `application-update-reaches-agents` and `application-agent-conversation` built-server files | source of `FIX` | built server, stand-in model, scripted runtime | a team member's application tools, the page's Stop route, team follows definition | AC-001 to AC-005 | Pass | `IMP-15-typecheck-build-built-server.log` | `production errors: 0`, tests at baseline 760; `Tests  15 passed (15)` |
| IMP-16 | licensing, artifact hygiene, test catalog, secret scan, `check:module-cycles --ticket` | `FIX` | — | whole tree | — | Pass | `IMP-16-gates.log` | `new reciprocal folder pairs: 0`; the same 3 review findings as IMP-12 |
| IMP-17 | probe: the public binding after a swap, given to Brief Studio's artifact projection | `FIX` | source, no server | `toPublicApplicationAgentBinding`, `brief-artifact-reconciliation-service.ts` | REQ-004 (Open Finding) | Refused, as reported | `IMP-17-brief-studio-leaving-member-probe.log` | `writer-old-run: Brief Studio binding does not contain producer AgentRun` |
| IMP-18 | the replaced-writer cases with both sample applications unchanged, then with the change | `0ce528f281` with this round's server, SDK and test changes, then `SR7` | test database, packed Brief Studio in the real engine, stand-in team runtime | Brief Studio's projection, artifact relay, run observer, codec, public binding | REQ-005, AC-004; CR-003 | Fail as expected, then Pass | `IMP-18-replaced-writer-fail-first.log` | before: `does not contain producer AgentRun 'team-run-1::writer'`, status `researching`; after: `Tests  2 passed` |
| IMP-19 | `vitest run` on the unit, integration and architecture folders that reach the change; server typecheck | `SR7` | test database | everything that reads a binding or the lifecycle report | AC-001 to AC-007 | Pass | `IMP-19-server-reached-and-typecheck.log` | `Test Files  204 passed`, `Tests  1566 passed`; `production errors: 0`, test baseline 760 → 759 |
| IMP-20 | the four SDK packages' tests, version and packed-package checks; typecheck, test, build, validate of the three bundled applications; a Socratic catch-up probe | `SR7` | scratch installs | contracts, both SDKs, devkit, the applications | REQ-005; CR-003 | Pass | `IMP-20-sdks-and-applications.log` | 25, 14, 83 and 127 tests pass; `Package is valid` three times; probe: `tutor-old-run` read first, its answer recorded |
| IMP-21 | the merge plan's files outside IMP-19; twelve built-server files; web typecheck, localization guard and audit | `SR7` | test database; built server, stand-in model, scripted runtimes | where the two sides meet; team bindings on a built server | AC-001 to AC-005 | Pass | `IMP-21-merge-built-server-web.log` | `381 passed \| 2 skipped` (one live file), `72 passed` and `10 passed`; web at baseline 84 |
| IMP-22 | licensing, artifact hygiene, test catalog, secret scan, `check:module-cycles --ticket` and full | `HEAD2` | — | whole tree | — | Pass | `IMP-22-gates.log` | `new reciprocal folder pairs: 0` in both modes; the same 3 review findings as IMP-12 |

- Base merged this round: `Yes`, twice. Rerun plan:
  - Merged `6da057ab33` (merge-base `5712e96675`) before the change, so every check of this round ran on the merged tree; validated before it: `FIX`.
  - Whole-tree checks: server build, both typechecks, cheap gates, module cycles, localization (IMP-19, IMP-21, IMP-22).
  - Resolved by hand: `docs/design-cases.md` only.
  - This ticket's tests of code the base changed and incoming tests of this ticket's code: 43 files, computed from the two diffs and their direct imports; 13 lie in IMP-19's folders, the rest and the base's two extension built-server files (for its change in `build-studio-server.ts`) are in IMP-21.
  - Then merged `9f784903c0`: iOS and records only, no file in common, so no test was rerun; the gates and both cycle checks ran on it (IMP-22).
  - What stands: IMP-01, IMP-04, IMP-07 (no web file and nothing they exercise changed); IMP-06's web specs (no web file changed by this round or by both sides); IMP-11, a setup page probe that reads no binding's members; the built-server files of IMP-05 and IMP-10 that are not in IMP-21: of those, the two that edit a team and hold bindings (launch settings, application team tools) ran again (IMP-21), and the others edit no team, so their bindings have no former members.
- Earlier merge (round 1), for reference:
  - Merged `origin/personal` `5712e96675` (merge-base `402992cdf6`); validated before it: `PRE`.
  - Group 1, whole-tree checks: build, both typechecks, cheap gates, module cycles, localization guard and audit (IMP-08, IMP-12).
  - Group 2, tests of the files resolved by hand (`agent-run-lifecycle-observer`, `member-team-context-builder`, `team-run-service`, `observed-run-lifecycle-event`, `docs/design-cases.md`): `team-run-service`, `member-team-context-builder`, `team-run-lifecycle-observer`, `observed-run-lifecycle`, and for the single agent's reporter `application-run-failure-reporting`, `application-native-run-failure-reporting` and `application-tools-after-error` (all in IMP-09); the base's two team-tools built-server files (in IMP-10).
  - Groups 3 and 4, this ticket's tests of code or fixtures the base changed, and incoming tests of code this ticket changed: computed from the two diffs and their direct imports (IMP-09, IMP-10). `build-studio-server.ts`, which nearly every test loads, is left out of that computation and covered by each side's own built-server files; both sides' additions are in the merged file. IMP-11 reloads a package with team changes.
  - What stands: IMP-01, IMP-04, IMP-07; IMP-06 (no web file was changed by both sides; the web typecheck ran again); the files of IMP-02 and IMP-05 that are not in IMP-09 or IMP-10.
- After the code review fix (`FIX`): what it reaches ran again (IMP-13 to IMP-16). IMP-01, IMP-04, IMP-06, IMP-07 and IMP-11 stand: no web file changed, and none of them exercises the tool check or a team Stop. The other files of IMP-02, IMP-05, IMP-09 and IMP-10 stand. No built-server test drives a whole-team Stop of an application's team; IMP-13 runs that chain in process.
- Not run, and why (left to API/E2E, gated, needs a live system): a built-server journey in which a real Brief Studio run publishes a file after its writer was replaced (the in-process test of IMP-18 covers the path with a stand-in team runtime); live suites with real providers or real runtime programs (need accounts); the desktop app; web specs and the listing probe after the merge (the two sides meet in no web file).
- Not a result of this change: a server build of mine failed once because I ran the web typecheck beside it (it rebuilds the shared packages); rebuilt alone, it passes.

## Frontend Rendered-Result Check

- This round changes no page: the two sample applications change in their backend only, and no web file changed. The result below is round 1's and stands.
- Applicability: applicable; one sentence in the file-replace question (`ApplicationInstallDialog.vue`).
- Surface: the Applications page in headless Chrome, served by the built server and web dev server that `application-listing-probe.mjs` starts (P08).
- States seen (screenshots in `evidence/implementation/`, `IMP-07-*`):
  - application running: the sentence is a second paragraph in the question's own text style; Cancel and Replace unchanged;
  - the same in a 760 px wide window: it wraps inside the dialog, nothing is cut or overlaps;
  - the same in Chinese: reads in one language and punctuation, nothing left in English but the app's name;
  - application not running: no sentence, the question is as before.
- Keyboard and focus: unchanged; no control was added.
- Defects found: none.

## Downstream Coverage Hints / Suggested Scenarios

- A real AI runtime (Codex or Claude) with an application whose team text or skill folders changed: one built-server test reads prompts from a stand-in model on the AutoByteus runtime, the other runs Codex over the fake app server (the skill links are the server's own). No account or real program was used.
- An application running real agent processes (CLI runtimes) when it is replaced: the test holds a turn of the in-process runtime; the stop itself is Stop's existing path.
- On a built server with an application's team: edit the team in the team editor while a member works, then have it call an application tool, and press the page's Stop for the whole team.
- With Brief Studio and a runtime whose model publishes files: replace the writer while it drafts; its draft appears in the brief. Then the same with the application restarted before the file is delivered.
- An application's computer created by a member that was then removed: its `COMPUTER_READY` / `COMPUTER_REMOVED` names the member.
- The listing's Update of a running application from the Applications page: same server path as the file Replace, but no question is asked there (deliberately left alone).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick, coverage investigation and API/E2E sign-off are not done here.
