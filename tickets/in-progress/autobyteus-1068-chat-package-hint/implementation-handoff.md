# Implementation Handoff — autobyteus-1068 (draft; paused)

**Not a handoff. Paused again after SR-003.** The user rejected the look and place of the Product Team's row, asking for Agent Builder's type and a higher placement. Await approved SR-004 from the Solution Designer. No validation handoff or implementation baseline issued.

**SR-003 checkpoint (d1d89fc715):** replaced the shared line with ChatPackageHint under ChatNewSurface, away while starting; restored the Builder markup, its link IDs and its original browser probe. The utility now owns both address and import route. Recognition and readOnce remain unchanged. The draft summary and behavior trace below predate this change (SR-001); revise on resume. The plan includes SR-003 and IMP-09 below records the focused run that finished before this checkpoint.

## Upstream Artifact Package

Ticket: `tickets/in-progress/autobyteus-1068-chat-package-hint/` on `codex/autobyteus-1068-chat-package-hint`, base origin/personal ab1bd81e79. See [handoff-implementation](handoff-implementation.md), [approved requirements](requirements-doc.md) (including 4fd09da5ba clarifying the link mark), [investigation](investigation-notes.md), [solution record](solution-revision-record.md), [design](design-spec.md) and its non-normative prototype patch and browser notes in evidence/. Architecture report and record: N/A — direct. No rework trigger.

## Current Implementation Summary

Initial work in progress, SR-001. No implementation handoff or IR baseline issued yet. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. 7d1e5dda9a adds the package line, source check, store read, translations, test coverage and docs. eb1f0629f2 exercises the real translator and router in tests. No release requested.

## Routing Classification

`task_size=Small`, `architectural_risk=Low` confirmed against design § Task Size And Architectural Risk. Web only; same query, feed, navigation and import mechanism. Original route direct API/E2E; no routing while paused. Reconfirm classification and finish self-review after revised approval.

## Reviewed Behavior Implementation Trace

| UC | Change or preserved outcome | Production path (autobyteus-web/) | Implementation result |
| --- | --- | --- | --- |
| 001 | Line when missing in English and Chinese | components/chat/ChatNewSurface.vue mounts draft then asks stores/agentPackagesStore.ts to readOnce. New chat messages → components/agentPackages/AutobyteusPackageLine.vue → external link or /settings?section=agent-packages&source=… | No first-read result, no line. No implicit import. Settings fills in the source |
| 002 | Follow import | AgentPackagesManager → importAgentPackage → returned list → autobyteusPackageMissing | Success hides the line; rejection leaves the list alone |
| 003 | Recognize import independent of builder or version | computed checks utils/agentPackages/autobyteusAgentPackage.ts on entry.source | Exact last nonempty segment, either slash, case insensitive, optional .git. No lookup of definitions |
| 004 | Follow remote changes | agentPackageDefinitionChangeFeed → reloadIfLoaded → same list and computed | Existing feed enabled by successful list read; no second subscription |
| 005 | Preserve Builder | BuilderMain and AgentEventMonitor → workspace/agent/BuilderPackage.vue → shared line | Same builder condition, copy, class, external-link mark, prefill and actions |
| 006 | Preserve draft | Unchanged RunDraftComposer under relative wrapper with absolute sibling below | No draft wait, no centring change, members and starting stay inside flow |

## Key Files Or Areas

See trace. Only existing probe dependencies updated: Builder link selectors and two private fixture replies (Projects navigation and fresh-run approval open New chat and reject unknown requests; the probes don't exercise package content). No new E2E cases in implementation. Within the approved Scope Guardrail: **Yes**.

## Important Assumptions

A successful node list includes built-in storage (server agent-package-service.ts, listAgentPackages). Before that, including a failed first read, an empty list means unknown. A subsequent visit retries. Background refresh keeps its last successful list as before.

## Known Risks

An arbitrarily renamed local clone is not detected, as explicitly excluded. A folder with the expected name counts by design. No new unresolved risks or follow-ups.

## Task Design Health Assessment Implementation Check

Feature; **No Design Issue Found**. Refactor needed now only for one owner each of package identity and the two links; BuilderPackage remains responsible for Builder's words and typography. Matches design, no Design Impact.

## Legacy / Compatibility Removal Check

Removed BUILDER_PACKAGE_URL, obsolete mocks, old Builder link IDs and duplicate link markup. No compatibility or old path, no other dead code found in touched files or elsewhere. Shared props required, no mode flag or shared-base expansion. Shared and project principles reapplied; no deviations. All eight production files ≤311 nonblank lines, ≤25 changed lines per file. TypeScript + Vue parser comparison against ab1bd81e79 agrees with design dependencies, including type-only edges. Iconify moves with the markup; no Builder-store dependency in the line, package store or New chat. No reciprocal pair added.

## Persisted Data Transition Check

**Not Affected** (design § Data Contract / Persisted Data). No storage, contract, version branches or migration.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2, installed worktree, built server. Untracked dist/ outputs in autobyteus-application-sdk-contracts and autobyteus-application-backend-sdk are build products; do not stage. No provider keys or user node.

## Test Impact Plan

**SR-003 update, before resuming code at 7c14fada52.** The interim change was ticket-only (git diff --name-only 8c13f209a3 HEAD). Rechecked groups and searched all tracked tests/specs for AutobyteusPackageLine, chat-new-package, autobyteus-package-{github,settings}, builder-package-{github,settings}, chat.new.package.*, chat-package-{hint,import,github}, BUILDER_PACKAGE_URL. Hits: ChatNewSurface.spec.ts, BuilderPageParts.spec.ts, agent-builder-page-probe.mjs. Same groups. Replace the first line's component assertions with plain copy, the two ordered links and a first send (during start no hint; if it fails the draft stays and the hint returns). The reader of a hint may already have typed; inspect the field after using Settings and going back. No timing assumption; the draft's starting state is the real decision.

- Rerun IMP-01/02 targets for new UI and utility, guards and cheap gates (IMP-03–06,08 plus server). IMP-07: rerun affected component callers, package/Settings callers, page and catalog checks; retain isolated composer/menu/draft and members tests, unrelated mocked builder row/list and store tests, feed and reload policy tests. No fixture infrastructure change. Browser check on final implementation still required.

Planned before code against ab1bd81e79 and SR-001 (4fd09da5ba). Read TESTING.md, TEST-CATALOG.md and the package guide. Inventory: `pnpm test-catalog:files composer agent-builder agent-packages web-shell teams run-settings projects others`. Paths below relative to autobyteus-web unless indicated.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| composer | New chat's message field and the space below it, any target | — |
| agent-packages | Package identity, list, feed and Settings prefill | — |
| agent-builder | Builder retains its sentence and shares route/URL, old URL export removed | #3 old names |
| teams | Team workspace test supplies old builder mock | #3 old name |
| web-shell | Chat page and localization in both languages | — |
| run-settings | Members row; fresh-run-auto-approval fixture mounts the real New chat | direct caller |
| projects | Projects navigation probe redocks via Chat and explicitly answers this page's reads | direct caller |
| others | Repository checks | every ticket |

Excluded groups: no runtime, run routing, collaboration, streaming or conversation logic changes; no definition, skills, tools, projects data, file/workspace or memory changes; no Settings behavior, updates, service API, persistence or node lifecycle change; no app platform, shell other than web, phone, build or deployment change. The two probe-private replies below don't change shared infrastructure. No other catalog expansion rule applies.

| Name or owner | Search (git grep across tracked '*test*' and '*spec*', excluding tickets; also tests/e2e fixtures) | Tests found |
| --- | --- | --- |
| Old URL and links | BUILDER_PACKAGE_URL, builder-package, BuilderPackage, autobyteus-agents | BuilderPageParts, BuilderConversation, TeamWorkspaceView, agent-builder-page, AgentPackagesManager; repo-name examples in server tests and AGY probe |
| Changed stores | [Aa]gentBuilderStore, [Aa]gentPackagesStore, GetAgentPackages, agentBuilder.package | Above plus AgentBuilderPage, agentBuilderComposerTarget, agentBuilderStore, agentPackagesStore, agentPackageDefinitionChangeFeed, NotificationCenter{,.appAutomatic,.automation}, updateNotificationsStore |
| New chat and its fixture reads | ChatNewSurface, chat-new, chat.new., GetAgentDefinitions, answerAppShell, /chat | chat page stub, fresh-run-auto-approval.page.vue and probe, projects-primary-navigation, AppLeftPanel.navigation, runSettingsCatalog, RunDraftComposer, chatDraftStore and real-node probes listed below |

| Test path or case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| components/chat/__tests__/composer/ChatNewSurface.spec.ts | composer | Add | 001, 005, 006 | Show only for known absence, exact translations and link destinations; keep the draft available, hide while starting |
| RunDraftComposer, ChatComposer, ChatMessageInput, chatComposerMenus, chatDraftStore; chat-entry, chat-composer-{menus-open-upward,polish}, chat-draft-rows | composer | Still Valid | 006 | Field, starting, drafts, controls; existing probes use a node, no removed names |
| utils/agentPackages/__tests__/autobyteusAgentPackage.spec.ts | agent-packages | Add | 003 | Exact source basename across GitHub, forks, folders and non-matches |
| stores/__tests__/agent-packages/agentPackagesStore.spec.ts | agent-packages | Needs Update | 002–005 | Add first read, retry, populated/unknown, successful and failed import, live reload |
| AgentPackagesManager, agentPackageDefinitionChangeFeed, loadedListReloader | agent-packages | Still Valid | 001, 002, 004 | Same incoming query, prefill, action and feed boundaries |
| BuilderPageParts, BuilderConversation, TeamWorkspaceView | agent-builder, teams | Needs Update | 007 | Remove obsolete mock members; preserve links and copy |
| tests/e2e/agent-builder/agent-builder-page-probe.mjs ABP-001 | agent-builder | Still Valid | 007 | Restore the base probe, original selectors retained |
| Other Builder web units; pages/__tests__/web-shell/chat.spec.ts, AppLeftPanel.navigation, localization (incl. runSettingsCatalog), RunMembersLine | agent-builder, web-shell, run-settings | Still Valid | 001, 006, 007 | Existing page, builder choice, translation keys and layout controls |
| tests/e2e/{run-settings/fresh-run-auto-approval,projects/projects-primary-navigation}-probe.mjs | run-settings, projects | Needs Update | 006 | Add GetAgentPackages to the local answer maps; both reach New chat and reject unanswered reads. Keep assertions unchanged |
| NotificationCenter variants, updateNotificationsStore; cross-scope-agent-mentions, delegated-launch-defaults, model-list-journeys, model-routing-decisions, projects-left-navigation, run-settings-live, github-skill-sources; AGY and server name matches | search hits | Still Valid | ancillary | Update action only, real-node chat visits, package names as input, no obsolete dependency or strict fake |
| Other tests in picked groups | all | Still Valid | unchanged paths | No changes to server package/Builder logic, team execution, project features, draft input mechanisms, launch settings or shell infrastructure. Keep others checks per TESTING.md |

No replaced or stale tests. Run focused web units above, local guards and cheap gates (Checks Run); API/E2E owns broader others checks, executable probes, live import, second client and failures. No changes to builds, cross-workspace imports, GraphQL definitions or contracts.

Reality check: a new user opens the app, can type before discovery and chooses either link. A connection failure can leave that first read unknown; opening New chat later retries. Normal Settings use can add this repo, a fork, a folder or another package; another window's changes arrive via the feed. A team draft has its own row below the field. No coordinated races or artificial time windows.

### Group Evaluation

Re-listed entire modified groups with `pnpm test-catalog:files composer agent-packages agent-builder teams projects run-settings`. No new independent feature or group needed.

| Group | Before → after | Answer | Reason |
| --- | --- | --- | --- |
| composer | 34 → 35 | Still one feature | New chat's pre-send surface belongs with its draft composer, menus and input tests |
| agent-packages | 29 → 30 | Still one feature | Source recognition belongs with listing, importing and refreshing agent packages |
| agent-builder | 11 → 11 | Still one feature | Page, work rows, conversations and run tagging all specific to Builder |
| teams | 84 → 84 | Still one feature | TeamWorkspaceView exercises a team run; all layers follow team runs and their members |
| projects | 114 → 114 | Still one feature | Projects, including navigation into the task board and task work; redocking is part of that navigation |
| run-settings | 59 → 59 | Still one feature | Approval is a run launch setting; its fixture only needs to answer the new page read |

## Checks Run — checkpoints only

Darwin arm64 / Node 22.23.1 / pnpm 10.28.2; exact commands in evidence/IMP-*.txt. No base merge. All code tested against ab1bd81e79 plus this branch. No release.

| Check | Command or step | Commit | Code / criteria | Result and evidence |
| --- | --- | --- | --- | --- |
| IMP-01 | test:nuxt (4 files) | 7d1e5dda9a | ChatNewSurface, BuilderPageParts, agentPackagesStore, autobyteusAgentPackage; AC-001–005,007 at unit level | Pass, IMP-01.txt: 36 passed. The two component specs were revised and rerun below; store and utility remain current |
| IMP-02 | test:nuxt (2 revised files) | eb1f0629f2 | ChatNewSurface and BuilderPageParts with actual translator/router | Pass, IMP-02.txt: 17 passed |
| IMP-03 | web and localization boundaries | 7d1e5dda9a | web layering / translations | Web boundary passed. Localization failed: direct catalog imports in the ChatNewSurface spec (IMP-03.txt). Fixed in eb1f0629f2 via useLocalization |
| IMP-04 | localization boundary, literal audit, icons | eb1f0629f2 | translations and link mark | Pass, IMP-04.txt: zero unresolved findings; bundle current |
| IMP-05 | licensing, artifact hygiene, catalog and web diff whitespace | eb1f0629f2 | repository gates | Pass, IMP-05.txt: 3828 files in 83 groups |
| IMP-06 | pnpm check:module-cycles --ticket | eb1f0629f2 | web graph vs origin/personal ab1bd81e79 (target and base at run time) | Pass, IMP-06.txt: no new reciprocal folder pair; no warnings |
| IMP-07 | test:nuxt (22 additional related files) | eb1f0629f2 | composer, members, Builder, package list, Settings, localization, page and navigation; AC-001,002,004,006,007 | Pass, IMP-07.txt: 178 passed. No assertion failures; existing mocks log warnings in the team and Builder suites |
| IMP-08 | web typecheck | eb1f0629f2 | Nuxt, Electron, scripts, cross-package tests | Pass, IMP-08.txt: production errors 0; 84 test-file errors match baseline |
| IMP-09 | test:nuxt (12 selected files, SR-003) | d1d89fc715 | Package utility and list store, Builder, New chat, team, Settings, localization; AC-001–007 at unit level only | Pass, IMP-09.txt: 90 passed; revisit UI expectations on SR-004 |

## Frontend Rendered-Result Check

Not run on the implementation: paused for Product Team design before preview. Upstream prototype images are not evidence of this implementation. Still needed on resume: inspect the approved implementation in both languages and sizes including keyboard, menus and team members, finish server typecheck and remaining implementation checks, update the plan/record, then request independent API/E2E validation. No API/E2E or delivery work requested yet.
