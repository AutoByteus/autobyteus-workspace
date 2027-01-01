# Implementation Handoff — autobyteus-1068

**Release requested: a new beta version after the merge, by the delivery engineer with RELEASE.md.** The user approved the running design on 2027-01-01. Carry this request forward.

## Upstream Artifact Package

- [Solution Designer handoff](handoff-implementation.md), [approved requirements](requirements-doc.md), [investigation](investigation-notes.md), [revision history](solution-revision-record.md), [design](design-spec.md), SR-005. Architecture review report/record and rework trigger: N/A (direct, first handoff).
- Product Team: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md`, revision 2 and VIS-101–114 (9ec2f303). Approved page code f94beac0. Earlier mockups, prototype and lower-row designs are superseded.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint`, branch `codex/autobyteus-1068-chat-package-hint`, ticket `tickets/in-progress/autobyteus-1068-chat-package-hint`. Base ab1bd81e79; target origin/personal has advanced. No base merge or release in implementation.

## Current Implementation Summary

Initial, [IR-001](implementation-revision-record.md), SR-005. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. Current code 33041f2941. Earlier checkpoints 7d1e5dda9a, eb1f0629f2, d1d89fc715 were not handed off. New chat shows two linked sentences at the top when the node's list confirms the AutoByteus package is missing. Both locales use the same structure as the approved design. Neither link imports anything; the package manager still owns the import. Agent Builder keeps its own line and eligibility rule.

## Routing Classification

`task_size=Small`, `architectural_risk=Low` **confirmed** (design § Task Size And Architectural Risk). Only the web client changes; existing query, feed, draft and route. No new contract, storage, lifecycle, service, concurrency policy or permission. No escalation trigger. **Direct API/E2E**; lightweight implementation self-review completed (trace, scope, dependency edges and removals, checks and side-by-side inspection below).

## Reviewed Behavior Implementation Trace

| UC | Approved or preserved behavior | Implemented path in autobyteus-web | Result |
| --- | --- | --- | --- |
| UC-001 | Missing, English and Chinese | components/chat/ChatNewSurface.vue ensures the draft and calls stores/agentPackagesStore.ts → readOnce; ChatPackageHint.vue uses localization/messages/{en,zh-CN}/chat.ts and the package utility | Two sentences above the title. GitHub opens in a new tab; Settings → Agent Packages gets the source. Unknown list: no hint, no wait for typing |
| UC-002 | Follow import | AgentPackagesManager → importAgentPackage → returned list → autobyteusPackageMissing | Success hides the hint. Rejection leaves the old list intact |
| UC-003 | Recognize import independently of builder or version | computed checks utils/agentPackages/autobyteusAgentPackage.ts on entry.source | Exact last nonempty segment, either slash, case insensitive, optional .git. No lookup of definitions |
| UC-004 | Follow remote changes | agentPackageDefinitionChangeFeed → reloadIfLoaded → same list and computed | Existing feed enabled by successful list read; no second subscription. Live second client still to validate |
| UC-005 | Preserve Builder | BuilderMain and AgentEventMonitor → components/workspace/agent/BuilderPackage.vue → shared URL and route only | Same builder condition, copy, class, external-link mark, IDs and actions |
| UC-006 | Preserve draft | ChatNewSurface → RunTargetSwitcher and RunDraftComposer as before; flexible space above and below | Title and field keep their position where space allows. Members or Starting still below the field; hint stays above while starting |

## Key Files Or Areas

Within the approved Scope Guardrail: **Yes**. See trace and docs/chat.md, docs/agent_builder.md. Aside from unit coverage, two probe-private strict answer maps now acknowledge GetAgentPackages when visiting Chat. No new E2E scenarios in implementation; no changes to Settings, server, phone, shared fixtures, Builder visibility or composer.

## Important Assumptions

A successful node list includes built-in storage (server agent-package-service.ts, listAgentPackages). Before that, including a failed first read, an empty list means unknown. A subsequent visit retries. Background refresh keeps its last successful list as before.

## Known Risks

An arbitrarily renamed local clone is not detected, as explicitly excluded. A folder with the expected name counts by design. No new product risks, blockers or follow-ups. Two executable layout probes rely on replaced DOM/padding and need attention in validation (below).

## Task Design Health Assessment Implementation Check

**Feature; No Design Issue Found; refactor needed now** only to give package identity and the two destinations one owner. Matches design. Builder and Chat use different facts to choose visibility, different copy and placement. No Design Impact.

## Legacy / Compatibility Removal Check

Removed BUILDER_PACKAGE_URL and its obsolete mocks, the interim shared component and the rejected keys and layout. No compatibility branch or legacy path. No dead code left from these changes or found elsewhere. Shared shapes remain tight. Shared and project design principles reapplied; no deviations. Parser comparison with ab1bd81e79 including type-only imports: ChatNewSurface adds package store and hint; hint adds Iconify and pure utility; BuilderPackage swaps Builder store for utility; agentPackagesStore adds windowNodeContextStore and utility; utility imports nothing. No new Builder dependency in Chat. All eight production files ≤311 nonblank lines, ≤41 changed lines per file.

## Persisted Data Transition Check

**Not Affected** (design § Data Contract / Persisted Data). No storage, contract, version branches or migration.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2, installed worktree, built server. Untracked dist/ outputs in autobyteus-application-sdk-contracts and autobyteus-application-backend-sdk are build products; do not stage. Isolated preview only, no user node or provider keys.

## Test Impact Plan

**SR-005 update before code at d919a78352 (spec link updated at 39680671c4).** Interim changes since d1d89fc715 are ticket only. No group changes. Repeated git grep across tests/specs for ChatPackageHint, ChatNewSurface, chat.package.{import,github,missing}, chat-package-{hint,import,github} (ChatNewSurface.spec, web-shell chat.spec stub, fresh-run-auto-approval fixture) and 14vh / chat-new firstElementChild (two composer probes below). Rerun the affected part of IMP-09 (ChatNewSurface and catalog checks); retain the other results and unaffected IMP-07 composer, menu, member and draft behavior. Repeat the guards, cheap gates and render the approved revision alongside Agent Builder. API/E2E owns updating the two layout probes and running browser journeys.

The earlier SR-003 search for AutobyteusPackageLine, chat-new-package, autobyteus-package-{github,settings}, builder-package-{github,settings}, chat.new.package.*, chat-package-{hint,import,github} and BUILDER_PACKAGE_URL found ChatNewSurface.spec.ts, BuilderPageParts.spec.ts and agent-builder-page-probe.mjs. The shared line was removed; Builder selectors are back to the base.

Planned before code against ab1bd81e79 and SR-001 (4fd09da5ba). Read TESTING.md, TEST-CATALOG.md and the package guide. Inventory: `pnpm test-catalog:files composer agent-builder agent-packages web-shell teams run-settings projects others`. Paths below relative to autobyteus-web unless indicated.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| composer | New chat's message field and the space above it, any target | — |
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
| components/chat/__tests__/composer/ChatNewSurface.spec.ts | composer | Add | 001, 005, 006 | Show only for known absence, exact translations and link destinations; keep the draft available, retain the hint while starting |
| RunDraftComposer, ChatComposer, ChatMessageInput, chatComposerMenus, chatDraftStore; chat-entry, chat-draft-rows | composer | Still Valid | 006 | Field, starting, drafts, controls; existing probes use a node, no removed names |
| tests/e2e/composer/chat-composer-{menus-open-upward (U01,U05),polish (T06)}-probe.mjs | composer | Needs Update | 006 | Now two flexible spacers replace the centred wrapper's padding. Revisit padding assertions and old-layout simulation, retain positions, visibility and menu behavior (API/E2E) |
| utils/agentPackages/__tests__/autobyteusAgentPackage.spec.ts | agent-packages | Add | 003 | Exact source basename across GitHub, forks, folders and non-matches |
| stores/__tests__/agent-packages/agentPackagesStore.spec.ts | agent-packages | Needs Update | 002–005 | Add first read, retry, populated/unknown, successful and failed import, live reload |
| AgentPackagesManager, agentPackageDefinitionChangeFeed, loadedListReloader | agent-packages | Still Valid | 001, 002, 004 | Same incoming query, prefill, action and feed boundaries |
| BuilderPageParts, BuilderConversation, TeamWorkspaceView | agent-builder, teams | Needs Update | 007 | Remove obsolete mock members; preserve links and copy |
| tests/e2e/agent-builder/agent-builder-page-probe.mjs ABP-001 | agent-builder | Still Valid | 007 | Restore the base probe, original selectors retained |
| Other Builder web units; pages/__tests__/web-shell/chat.spec.ts, AppLeftPanel.navigation, localization (incl. runSettingsCatalog), RunMembersLine | agent-builder, web-shell, run-settings | Still Valid | 001, 006, 007 | Existing page, builder choice, translation keys and layout controls |
| tests/e2e/{run-settings/fresh-run-auto-approval,projects/projects-primary-navigation}-probe.mjs | run-settings, projects | Needs Update | 006 | Add GetAgentPackages to the local answer maps; both reach New chat and reject unanswered reads. Keep assertions unchanged |
| NotificationCenter variants, updateNotificationsStore; cross-scope-agent-mentions, delegated-launch-defaults, model-list-journeys, model-routing-decisions, projects-left-navigation, run-settings-live, github-skill-sources; AGY and server name matches | search hits | Still Valid | ancillary | Update action only, real-node chat visits, package names as input, no obsolete dependency or strict fake |
| Other tests in picked groups | all | Still Valid | unchanged paths | No changes to server package/Builder logic, team execution, project features, draft input mechanisms, launch settings or shell infrastructure. Keep others checks per TESTING.md |

No replaced or stale tests. Focused web units, local guards, preview and inexpensive gates: IMP-01–17. API/E2E owns broader others checks, executable probes, live import, second client and failures. No changes to builds, cross-workspace imports, GraphQL definitions or contracts.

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

## Checks Run

Darwin arm64 / Node 22.23.1 / pnpm 10.28.2; exact commands in evidence/IMP-*.txt. Evidence ID maps to evidence/IMP-NN.txt (commands, commit and date) and the images named below. Full local logs for long excerpts: /private/tmp/ab1068imp.WNuOgT/IMP-NN.txt. No base merge. Results overlap, do not add them up.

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
| IMP-09 | test:nuxt (12 selected files, SR-003) | d1d89fc715 | Package utility and list store, Builder, New chat, team, Settings, localization; AC-001–007 at unit level only | Pass, IMP-09.txt: 90 passed; unchanged paths retained; SR-003 hint and catalog checks superseded by IMP-10 |
| IMP-10 | test:nuxt (4 affected files, SR-005) | 33041f2941 | ChatNewSurface, en/zh-CN catalogues, glossary and action label checks; AC-001,005,006 | Pass, IMP-10.txt: 10 passed; both linked sentences in order, U+2011, GitHub attributes, settings navigation, no flash, stable during start |
| IMP-11 | web typecheck | 33041f2941 | Nuxt, Electron, scripts, cross-package tests | Pass, IMP-11.txt: production errors 0; 84 test-file errors match baseline |
| IMP-12 | web and localization guards, literal audit, icons | 33041f2941 | layering, translations and external-link mark | Pass, IMP-12.txt: zero unresolved findings; bundle current |
| IMP-13 | Chrome preview (steps and images below) | 33041f2941 | New chat, Builder and Settings; AC-001,002 (local),003,006,007 | Pass, IMP-13.txt: three identical box comparisons, draft restored, starting visible with hint, browser errors [] |
| IMP-14 | server typecheck | 33041f2941 | shared packages, server sources and tests | Pass, IMP-14.txt: production errors 0; 711 test-file errors match baseline |
| IMP-15 | test:nuxt (web others) | 33041f2941 | font scaling incl. Chat, localization and web boundaries, demo and project checks | Pass, IMP-15.txt: 18 passed (6 files) |
| IMP-16 | licensing, artifact hygiene, test catalog, web diff whitespace and secrets | d414379a53 | repository gates including visual evidence | Pass, IMP-16.txt: 3828 test files, 83 groups; 18 commits scanned, no findings |
| IMP-17 | pnpm check:module-cycles --ticket | d414379a53 | committed graph against ab1bd81e79, target origin/personal f9fd7c431a | Pass, IMP-17.txt: 0 new reciprocal pairs, no warnings. Ticket only; integrated gate still required |

No code changed after 33041f2941. Reuse unchanged cases from IMP-07, IMP-09 plus IMP-10 and IMP-15; the earlier hint expectations and interim layout do not apply. Both typechecks passed the repository’s baseline policy, not an assertion of zero historical test errors. No changes to GraphQL or shared contracts requiring regeneration checks. No full suites, fresh build, release, provider tests or automated browser sign-off from implementation.

## Frontend Rendered-Result Check

IMP-13, 33041f2941, 2027-01-01. Implementation preview per TESTING.md (browser renderer): one headless Chrome window on Nuxt dev and an isolated local server, clean allowlisted environment and temporary HOME, local data and sample team. Reused the ticket prototype's stack setup for a temporary inspection script, **not** its old selectors or expectations. See evidence/IMP-13.txt for steps, exact measurements, browser errors and cleanup. Screenshots in evidence/IMP-13-*.png:

- **missing-1440, builder, present-1440** — inspected both actual pages together against the approved revision. Both use centred regular rgb(77,77,77) and medium blue rgb(37,99,235) links with the external mark. Chat is 20/33 px at y=64, Builder remains 15/28 in its original place. No box or action button. After adding a local sample folder named autobyteus-agents in Settings, the hint disappeared on return without a reload. Only inspected GitHub target, tooltip and hover; no external click.
- **missing-1024, missing-390, zh-1440, zh-390, tools-1280** — low window: 18/30 at y=28. Narrow content: 18/28 at y=48, including a 505 px Chat area in a 1280×800 window. Both locales wrap between words clear of the tools button; “ready‑made” stays together. At 1440×900, 1024×640 and 390×780 the heading and textarea boxes matched exactly with and without the hint; no horizontal overflow.
- **team-long-1100, team-scrolled, starting** — Mail Desk team and a long message at 1100×560: text ends at y=88, heading at y=124, 53 px vertical scroll to the members line. The hint stayed visible during “Starting Daily Assistant on AutoByteus…” (local prepare delayed for a picture, not testing model response).
- **keyboard, settings** — composer autofocus, model menu open/Escape, GitHub hover underline, Tab to Settings ring and title switcher, Shift+Tab and Enter to the focused, prefilled package field. “A new draft” remained when reopened. Builder's own Settings link also prefilled the same URL.
- No visual correction needed after applying the approved revision. Nuxt dev emitted cold pre-transform diagnostics for #app-manifest before startup; no warmup or interaction browser errors. Processes stopped and temporary data removed. No screen-reader, desktop shell, provider or browser error-path claim.

## Downstream Coverage Hints / Suggested Scenarios

- AC-001, 002, 004, 005: fresh node, both languages, typed draft and return; deliberately import from the GitHub address in Settings and try a failed import. Another client removes then re-adds it while Chat stays open. Ensure no hint or blocked input during unreadable first list. Store and component results are not live-feed proof. The older evidence/prototype-probe.mjs is a setup reference only.
- AC-003, 007: a fork or local clone can count without a builder. Reuse recognition cases. Preserve ABP-001 (Agent Builder without one).
- AC-006: reproduce the sizes and starting state above. Adapt U01/U05 and T06 in the two composer layout probes before relying on them: they read firstElementChild padding and one simulates the earlier layout via that padding. Test actual positions with free space and scrolling when short, rather than expecting padding on a wrapper that no longer exists. Keep existing menu coverage. Exercise the two strict query-map callers too.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group choice and validation, including applicable remaining others checks and browser cases, belong to API/E2E. No release or merge here. **Release requested: a new beta version after the merge, by the delivery engineer with RELEASE.md.**
