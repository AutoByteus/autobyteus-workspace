# Implementation Handoff

autobyteus-87: updated instructions and members reach the agents without a restart of AutoByteus.

## Upstream Artifact Package

All in `tickets/in-progress/updated-team-instructions-87/`.

- Upstream review applicability and handoff-rule result: architecture review selected (Medium / High); passed, ARCH-REV-003 (the design changed with SR-006 after the first handoff to implementation).
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-006)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `probes/updated-instructions.mjs`, `evidence/before/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

1. **Texts are read at each start (DS-001).** The configured agent handle is given `buildMemberExecutionContext` instead of a built context, and `MemberExecutionContextBuilder` no longer caches a team's instructions. A new run, a restore and a member started again inside an open team all read them then.
2. **A replacement stops a running application first (DS-002).** `ApplicationRunControlService.stopBeforeReplacement`, called by the catalog transition for `update` and `reload` before anything is prepared. The file Replace question says so while the application runs.
3. **An application's team follows its definition, and its binding follows the team (DS-003, DS-005).** The run reports `MEMBERS`; the observer stores current members and `formerMemberRunIds`; every reader of a binding's runs uses `bindingRunIds`; the page stream names a producer from the event's own member.
4. **Open conversations of an application that was off are taken up on the new version (DS-004, UC-014).** Reentry calls `takeUpOpenConversationsAgain` after recovery and before the application is active. It works in two passes, each step in its binding's queue: every open conversation at rest is ended, and only then is each ended one brought back, so no old run still holds a skill folder that the new version moved. The second pass reads the binding again and leaves one that the user stopped in between (AR-008).
5. **The members of an application's team are told of a change (REQ-004, AC-004).** Both hosts add their `TeamChangeNoticeSource` to the notices of application runs. Found by the built-server test: see Deviation 4.
6. Docs: `GLOSSARY.md`, `docs/custom-application-development.md`, and in the server's docs `design/collaboration_model.md` §2.1 and the module docs `agent_team_execution`, `application_orchestration`, `applications`, `application_listing`, `prompt_engineering`, `agent_execution`, `skill_update_notices`. Design case 80 was written with the design and still matches.
7. AR-006: the two rows are in the design's Dependency Rules table (the Solution Designer's SR-006 commit carries them). AR-007 is resolved upstream. AR-008: the second pass reads again, and the design's two sentences that said otherwise are corrected (the interface row of `takeUpOpenConversationsAgain`; autobyteus-98 under Risks).

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-002`, `ARCH-REV-003`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A` for the baseline (AR-006 and AR-008 fixed in passing)

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, classification
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: server orchestration and team execution, one web sentence, one stored field; it changes when running agents are stopped and who a binding's members are.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

Paths under `autobyteus-server-ts/src/` unless they say otherwise.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001, UC-006, UC-009 | A new run gets the current team and agent texts, also after an older version is installed | `configured-agent-execution-handle.ts` (`buildAgentRunConfig`) → `flat-team-agent-execution-handle.ts` → `member-team-context-builder.ts` | Done |
| UC-002 | A continued conversation gets the new texts, members and rules, with history | reopen → restore → `team-membership-planner.ts` follows → `team-run-service.ts` `MEMBERS` → `application-run-observer-service.ts` | Done |
| UC-003, UC-004 | A running application is stopped as by Stop, replaced, and stays stopped; the question says so | `application-package-command-service.ts` → `application-catalog-transition-service.ts` → `application-run-control-service.ts`; web `ApplicationInstallDialog.vue` | Done |
| UC-005 | Members and rules change in an existing conversation; the app and a connected page reach a new member; the others are told | planner, observer, `models.ts` (`bindingRunIds`, `bindingMember`), codec, `application-agent-stream-runtime-source.ts`; `compositions/build-studio-server.ts` and `start-standalone-application-host.ts` (notice source) | Done |
| UC-007 | An open conversation keeps its texts until its next start | unchanged | Preserved |
| UC-008 | A definition that cannot be used leaves the run as it is | planner (unchanged tolerance, now also for application runs) | Preserved; see Known Risks on a removed team's text |
| UC-010 | An application that is off is not stopped; its open conversations continue on the new version | `application-reentry-service.ts` → `application-run-binding-continuation-service.ts` | Done |
| UC-014 | The new version's agents start although the old version's agents held skill folders of the same names | running: DS-002 (the Stop ends every run); off: `application-run-binding-continuation-service.ts`, all ended before the first is restored | Done; built-server test on the Codex runtime |
| UC-011 | A failed stop replaces nothing; a failed install puts the old version back, stopped | `stopBeforeReplacement` rejects; transition rollback; command service discards `<root>.new` | Done |
| UC-012 | Another application is not touched | the stop names only the package's applications | Preserved |
| UC-013 | Grok Build and Antigravity keep a conversation's first instructions | unchanged | Preserved (FU-001) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `agent-collaboration/execution/backends/configured-agent-execution-handle.ts`, `agent-team-execution/{local/flat-team-agent-execution-handle,services/member-team-context-builder,services/team-run-service,membership/team-membership-planner}.ts`
- `application-orchestration/{domain/models,domain/application-run-binding-record-codec,services/application-run-observer-service,services/application-run-control-service,services/application-catalog-transition-service,services/application-run-binding-continuation-service,services/application-reentry-service}.ts`
- `runtime-management/domain/observed-run-lifecycle-event.ts` (the event is now a union: lifecycle phases, or `MEMBERS`)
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
- autobyteus-97 and autobyteus-98 change the same files; run the design's merge checks under Risks. When 98 is merged, its waiting switches in recovery must start only after DS-004 has finished, because a switch starts a run (AR-008). Neither was in `origin/personal` when this was written.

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
- Dead code in the touched files and modules removed: `Yes` (`summaryCache`/`resolveSummary`, the handle's construction step, three private run-ID collectors, `bindingContainsRunId`, `resolveTeamAgentProducer`)
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files stayed within size guardrails: `Yes` (none over 500; largest changed-line delta 104, the continuation service). `configured-agent-execution-handle.ts` is at 500 non-empty lines by the count used during implementation and did not grow.

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: `design-spec.md`, persisted data
- Implementation follows the approved decision: `Yes`
- Direct-use evidence: the codec reads a record without `formerMemberRunIds` as none and omits the field when empty (`application-run-binding-store.test.ts`); no schema change.
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build output and are not committed.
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

Unaffected areas: the groups not picked, gathered under one reason each.

- No runtime's system prompt composition, tools, turns or run status change: every `*-runtime` group, `agent-tools`, `mcp-and-tool-lists`, `runtime-management`, `runtime-switch`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `skills`, `memory`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `llm-providers`.
- No stored file moves and none of their code reads the application run lookup (searched `src`): `context-files`, `user-files`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `projects`, `phone`, `migrations` (the one migration test that writes a binding row is run by itself as a search hit).
- Their tests restart or start a node without entering an application: `restart-resume`, `server-lifecycle`.
- No change to their code: `app-sdks` (the public binding is unchanged), `node-access`, `remote-access`, `remote-collaboration`, `extensions` (one composition test is run by itself as a search hit), `settings`, `updates`, `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `ts-*`, `stream-contracts`, `build-release`.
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
| `unit/application-orchestration/application-run-binding-store.test.ts` | app-runtime | Add | AC-004 | `formerMemberRunIds` in the record, only current members in member rows, duplicate run refused |
| `unit/application-orchestration/application-run-ownership-service.test.ts`, `application-orchestration-host-service.test.ts` | app-runtime | Add | AC-004 | a former member's run stays the binding's |
| `unit/application-orchestration/application-run-binding-continuation-service.test.ts` | app-runtime | Add | AC-002 | taking open conversations up again: the two passes, a failure in either, a Stop between them (UC-014, AR-008) |
| `unit/application-orchestration/application-reentry-service.test.ts` | app-runtime | Needs Update / Add | AC-002 | new dependency; after resume, before active |
| `unit/application-orchestration/application-run-control-service.test.ts` | app-runtime | Add | AC-002, AC-003, AC-006 | `stopBeforeReplacement` |
| `unit/application-orchestration/application-catalog-transition-service.test.ts`, `application-execution-event-journal-recovery.test.ts`, `integration/application-configuration/application-catalog-transition-secrets.integration.test.ts` | app-runtime, app-config | Needs Update / Add | AC-002, AC-006 | new dependency; stop before prepare |
| `unit/application-orchestration/application-key-problem.test.ts` | app-runtime | Needs Update | — | its fake team root needs a tree for `MEMBERS` |
| `unit/application-agent-streaming/application-agent-runtime-source.test.ts` | app-runtime | Needs Update / Add | AC-004 | producer named from the member's address; a member that joined later is heard |
| `autobyteus-web/components/applications/__tests__/ApplicationInstallDialog.spec.ts` | app-pages | Add | AC-003 | the sentence shows only while the application runs, EN and ZH |
| `autobyteus-web/tests/e2e/app-catalog/application-listing-probe.mjs` P08 | app-catalog | Needs Update / Add | AC-003 | the question of a running app in a real browser, and it stays stopped |
| every other picked-group test and search hit | — | Still Valid | — | no asserted behavior changes |

- Selected to run: see Checks Run.

## Checks Run

TBD

## Frontend Rendered-Result Check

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
- The listing's Update of a running application from the Applications page: same server path as the file Replace, but no question is asked there (deliberately left alone).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick, coverage investigation and API/E2E sign-off are not done here.
