# Implementation Handoff — autobyteus-863

## Upstream Artifact Package

- Ticket: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu/tickets/in-progress/autobyteus-863-model-submenu/
- Branch `codex/autobyteus-863-model-submenu` in /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu, base origin/personal d3474a7b99. No release.
- [SR-001 handoff](handoff-sr-001.md), [approved requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) Ready, [follow-ups](follow-ups.md).
- Product 729 DC-08 and VIS-017/018, approved in the founder's name 2026-12-15: /Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md. Founder screenshot in investigation notes.
- Direct implementation (Small/Low); independent architecture review, both related artifacts and any rework trigger: N/A.

## Current Implementation Summary

Initial [IR-001](implementation-revision-record.md), SR-001. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. Commit **04ad2a2354ec** is the dedicated 729 REQ-015/DC-08 change. The card now requests in-place model lists unconditionally, with no placement change. No second fix in 729.

## Routing Classification

**Confirmed: Small / Low → Direct API/E2E.** Design §Task Size And Architectural Risk holds. One existing boolean prop at one owner. No API, persistence, security, concurrency, deployment or dependency change. Self-review completed: reviewed the diff against DESIGN.md, callers, scoped boundaries and removal plan. No escalation trigger observed in the desktop component previews.

## Reviewed Behavior Implementation Trace

| UC | Outcome | Path (autobyteus-web/components) | Evidence |
| --- | --- | --- | --- |
| 001 | Hover leaves runtime list; click opens in place; choice emits runtime and model | ExistingRunSettings → RunSubjectCard → RunSettingsCard:59 → ChatModelMenu → ChatModelList → select → change → change-member | IMP-01/02/03/08; fixture feeds the choice back, not a backend save |
| 002 | Back or ← restores list; Escape/outside close without changes | ChatModelMenu.closeSubmenu and useAnchoredPopover, unchanged | IMP-02/08 |
| 003 | Same mode on editable standalone Agent root, OrgLaunchPage and application launch profile editors | Shared RunSettingsCard. RunMemberRow, DelegationLaunchRow and TurnFailureSwitchPicker already used drill-in (nested or catalog); Team/Org root remains runtime-locked | IMP-02/03 and IMP-08 application |
| 004 | Below 640px: existing sheet | ChatModelMenu + useAnchoredPopover.narrow | IMP-03 |
| 005 | Fixed runtime: unchanged single list | ChatModelMenu runtimeLocked branch; locks still owned by callers | IMP-03 |
| 006 | Composer and Model Routing unchanged | ChatNewSurface / ModelRoutingSetup → ChatModelMenu default flyout | Caller read; IMP-03 menu specs |

Scope Guardrail: Yes. Card and menu state owners are unchanged; selecting, saving and persistence beyond the card are not reimplemented.

## Key Files Or Areas

- `components/run-settings/RunSettingsCard.vue`: removed conditional. `components/chat/ChatModelMenu.vue`: comments only, including the formerly narrow-only description on the template. `docs/settings.md`: distinguished editable and fixed runtimes.
- `components/run-settings/__tests__/RunSettingsCard.modelMenu.spec.ts`: mounted focused member and root with router and Pinia; discovery stubbed, no catalog prop. Preview sources and results under evidence/IMP-08*.

## Important Assumptions and Known Risks

ASM-001 supported by ApplicationAgentLaunchProfileEditor rendering. R-1: 729 must reuse this change and recheck AC-023, not reapply it. FU-001 and FU-002 are outside this change. Browser tests that interact with the replaced runtime row need attention in this ticket (below).

## Task Design Health Assessment Implementation Check

Bug fix; Local Implementation Defect, No Refactor Needed. Matches design, so Design Impact N/A. The existing in-place variant keeps the list inside its menu, including after scrolling.

## Legacy / Compatibility Removal Check

No fallback or compatibility code, no old in-scope branch, no dead code left by this change or found elsewhere. `nested` still aligns rows; `catalog` still supplies data. Default flyout still used by UC-006. Shared structures unchanged. Shared design principles reapplied; no deviations. Source guardrails met: 267 and 456 nonblank lines respectively, neither file grew and deltas under 220.

## Persisted Data Transition Check

Not Affected (design §Persisted Data / State Transition Decision); followed without migration or deviations. Direct-use and migration checks N/A.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2, 2026-12-16. Frozen offline install, local SDK contracts build and Nuxt prepare. Typechecks ran their own prepare:source (shared builds and Prisma); generated untracked SDK dist folders removed afterward for a clean tree. No provider, user instance or real data. Under high machine load, one-worker targeted specs, serialized low-priority gates and a narrow, low-priority renderer preview only, without backend. No merge.

## Test Impact Plan

Planned on 125c5f9795, before source changes. The card's runtime list stops opening a second popup. No name, contract or data change. Direct callers and old behavior searched across unit, integration, probe and gated tests.

| Groups picked (pnpm test-catalog:files) | Reason | Cross-cutting |
| --- | --- | --- |
| run-settings, teams, orgs | Shared card; focused member and root settings, Org launch | Replaced behavior (#3) |
| app-config, app-pages, conversation-view, collaboration | Application profiles and delegation | #3 |
| runtime-switch | Stopped run's runtime choice; probe assumes a separate flyout | #3 |
| composer, llm-providers, phone, agent-runs | Preserve composer, routing, narrow menu, failed-turn picker | — |
| others | Repository checks | Always |

Not picked: no runtime engine/readiness/switch execution changes in runtime-management or any runtime-specific group; no stream, history, status, settings page, project, skill, app backend, shell or workspace changes (trigger-only and composer probe hits below); no server, SDK, platform, persistence, network, tools, packaging or other infrastructure behavior changes in the remaining groups.

| Name or owner | Search | Tests found |
| --- | --- | --- |
| RunSettingsCard, ChatModelMenu; no removed/renamed API | rg -l 'RunSettingsCard\|ChatModelMenu\|chat-model-(runtime\|drill-back\|submenu)\|drillIn\|drill-in' -g '*spec.*' -g '*test.*' -g '**/tests/**' -g '!tickets/**' | Settings card, menu, editor, application setup, delegation, failed-turn and routing specs; app setup, composer and fresh-run probes |
| Runtime choice, removed side submenu in card | rg -l 'chat-runtime-\|chat-model-trigger' autobyteus-web/tests/e2e and across specs | Also runtime-switch, collaboration, settings, agent-runs, projects, llm-providers, skills, streaming, run-settings |

| Test path or case | Group | Decision | AC | Why |
| --- | --- | --- | --- | --- |
| components/run-settings/__tests__/RunSettingsCard.modelMenu.spec.ts | run-settings | Add | 001/003/004 | Actual desktop card + menu with no supplied catalog prop: hover, click, selection event and dismissal |
| components/run-settings, components/chat/__tests__/run-settings, components/workspace/config | run-settings | Still Valid | 005 | Root/member locks, nested, refresh, failed/unavailable, mobile and composer |
| setup/Application{Agent,Team}LaunchProfileEditor, DelegationLaunchCard, TurnFailureSwitchPicker, ModelRoutingManager | app-pages, conversation-view, runtime-switch, llm-providers | Still Valid | 001/005 | Same consuming components and unchanged signatures |
| Desktop fixture: stopped Team member with Runs and Activity, plus another surface | run-settings | Add | 002–004 | Layout, full scroll, applied draft + Save, Back and dismissal. Implementation visual preview here, permanent probe with API/E2E |
| runtime-switch-probe.mjs:177,269 | runtime-switch | Needs Update | 001/003 | After click the runtime row no longer exists; both unguarded boundingBox calls can time out. API/E2E: remove obsolete flyout mouse traversal here |
| application-setup-without-default-runtime-probe.mjs:304 | app-config | Needs Update | 001 | Same issue but catches the timeout; avoid waiting for a missing runtime row after drill-in |
| existing-run-model-config-probe.mjs | run-settings | Stale / Remove (as basis for this reproduction) | 002/005 | Narrow standalone fixture without side panels; :569–570 assumes a fixed standalone runtime even on base. Use separate focused case |
| Other search hits (including members, model list journeys, delegation, fresh run, live settings, failed turn and composer probes) and other picked tests | as above + settings, streaming, projects, skills | Still Valid | 005 | Already click, tolerate missing row, exercise default menu elsewhere or cover independent flows. No change to model data, permissions, routing, availability, persistence, status or server |
| others | others | Still Valid | gates | Web checks here, remaining broad layers for API/E2E |

Selected: red regression; affected Nuxt specs and web others with ≤2 workers, both typechecks, guards, licensing, hygiene, catalog and ticket cycles, then local rendered component preview. No build config, new cross-package imports, contracts or GraphQL changed.

## Checks Run

All in the environment above. Commands from repo root except the component preview, exact invocations in each evidence header. IMP-01 and 02 are the before/after pair before commit. No base merge or prior check to reuse.

| ID | Command / scope | Commit | Criteria | Result | Evidence under evidence/ and key line |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | test:nuxt RunSettingsCard.modelMenu.spec.ts, 1 worker | 125c5f97950c + new spec only | 001 | Fail as intended | IMP-01-red.txt: 2 failed at :55 (hover showed chat-model-submenu) |
| IMP-02 | same | 125c5f97950c + 04ad2a2354ec diff | 001/003/004 | Pass | IMP-02-green.txt: 2 passed |
| IMP-03 | test:nuxt --run --maxWorkers=1; card, menu, editor, application setup, delegation, turn failure, routing, web others | 04ad2a2354ec | 001/003–005 | Pass | IMP-03-nuxt.txt: 32 files, 255 passed. Full log /tmp/ab863.mqzMsRNO/IMP-03-nuxt.full.txt |
| IMP-04 | Licensing, hygiene, catalog, web + localization boundaries and literal audit | 04ad2a2354ec | gates | Pass | IMP-04-checks.txt: 3656 tests catalogued; zero unresolved findings |
| IMP-05 | pnpm -C autobyteus-web typecheck | 04ad2a2354ec | gates | Pass | IMP-05-web-types.txt: production errors 0, tests at 85/35 baseline |
| IMP-06 | pnpm -C autobyteus-server-ts typecheck | 04ad2a2354ec | gates | Pass | IMP-06-server-types.txt: production errors 0, tests at 848/275 baseline |
| IMP-07 | pnpm check:module-cycles --ticket; clean tree, target and base origin/personal d3474a7b99 | 04ad2a2354ec | dependencies | Pass | IMP-07-cycles.txt: no new pairs; review: no finding; no warnings |
| IMP-08 | Nuxt component preview in headless Chrome 159; member and application profile | 04ad2a2354ec | 001–004, ASM-001 | Pass (preview only) | IMP-08-preview.txt, IMP-08-{1440,1024}-{runtimes,models,last,choice}.png, IMP-08-application-models.png: model names, last choice, Save and in-place back row |

No release build, codegen or contract gates triggered. Not run here: full workspace, backend, phone bundle, broad others and permanent E2E probes (API/E2E ownership). Only the changed desktop renderer was previewed.

## Frontend Rendered-Result Check

Inspected the report and VIS-017/018 against the shared controls. IMP-08 uses TESTING.md's Nuxt fixture preview approach. **Real ExistingRunSettings, subject and menu; simulated shell chrome and draft feedback**, seeded catalogs; dock widths from responsiveLayoutPolicy with both panels visible and user-sized. Not a real run-history selection or persistence test. Preview setup initially lacked shell voice/notifications/workspace responses; supplied all three, then no browser errors. Temporary fixture page removed and preview stopped. Evidence includes a copy of the temporary fixture (IMP-08-preview.vue) and driver (IMP-08-inspect.mjs) to support independent checks.

At 1440×900 the menu occupied x=463…767 inside 326…986; at 1024×768 x=308…612 inside 266…620. Runtime and back rows, typography, names, secondary descriptions and focus/hover appearance matched the shared controls. Checked hit targets, bounds and text width for all nine names as each scrolled into view. Last choice (GPT-5.1 Codex) after 133px scroll closed the menu; the card showed the choice and Save. The closed trigger ellipsizes as before at 1024; title holds full model and runtime. Back, Escape, outside click, →/← and focus return preserved the draft. The application agent profile also opened in place at 1440. No in-scope visual defect found.

## Downstream Coverage Hints / Suggested Scenarios

- Use user-sized right dock for both panels at 1024; automatic mode protects a 480px center and can collapse the right panel. Assert both docks, the menu and visible scroll viewport, not that nine rows fit simultaneously. Check the last model click and dismissal without a save. Supply voice-input, update notifications, definitions and workspace boundaries on a fixture.
- Do not use the older standalone fixed-runtime assertion as evidence (FU-002). The old probe lacks side panels.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick and validation. Per ownership, the **permanent tests/e2e/run-settings browser regression** in the design is for API/E2E to add, register and run, beyond this local renderer check. Verify the stopped member in real configuration/draft context, both widths and both panels, with screenshots, bounding assertions, Save and dismissal (AC-002–004). Reuse unaffected local checks. Adapt the impacted runtime-switch and application-setup browser probe steps identified in the plan: click the runtime, wait for the option and click it; no more measuring the replaced row or traversing a flyout in these card paths. No change to the composer. If the in-place menu itself clips, route Design Impact.
