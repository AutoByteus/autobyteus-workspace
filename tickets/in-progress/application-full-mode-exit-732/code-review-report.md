# Code Review Report — autobyteus-732 (application full-mode exit)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002, approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (A-01…A-25, as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001…SR-008)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003…SR-008)
- Supplemental Task Artifacts Reviewed As Context: approved `ui-ux-spec.md` (as referenced by REQ-001…REQ-011); `evidence/IMP-15-render-check/run-1/` (render-check.json, probe script)
- Relevant Solution Revision IDs: SR-002 (requirements), SR-003…SR-008 (design)
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003…ARCH-REV-006
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation engineer's IR-001 handoff (run `implementation_engineer_dfa476d3c852400c90affbdc93e36420`)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Reviewed commit: `8b842703bd` on `codex/autobyteus-732-application-full-mode-exit`, against merge base `0ce9abfd1c` (worktree clean apart from untracked SDK `dist/` folders). Note: `origin/personal` has since moved to `b441ecbb5c`; the base is not merged in this round.
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. 256 files, new REST/WS/GraphQL contracts, a folder-renaming migration, two tables, one column, Stop against concurrent starts. Confirmed.

## Review Scope

- Changed implementation and behavior reviewed: every changed server and web source file of BEH-001…BEH-012, the migration, and the docs at the level needed for the Docs-Impact verdict.
- Files / areas reviewed:
  - Server: run control, stop marks, stopped error, launcher gate, event dispatch hold, tool lane `closeAsStopped` and invoker mapping, reentry and platform lifecycle (`held`), REST stop route and error mapping, gateway; observer working phases, host `endRunBinding`, terminal transition (record D), binding store, run lookup (SR-008), recovery rebuild, `applicationRunOf`; agent and team run services; running feed and its WebSocket; Agent activity service and GraphQL; run owners, visibility, history services, workspace manager, late application host, compositions; folder store, capability, storage lifecycle and paths, global store tables; the `20261204_application_short_folders` migration (records, references, frozen rules, predecessors).
  - Web: `applicationHostStore`, `runningApplicationsStore`, the feed client, `useApplicationEntry`, `ApplicationFullModeHost`, `ApplicationKeptPage`, Stop dialog, running rows, chip, strip, card, `ApplicationShell`, layouts and pages, Agent activity list and composable, owned-run notice, run view read-only paths, history rows and folder labels, setup slot editor and panel (dead-code scan).
- Explicit exclusions: the test suites themselves (read only where a claim depended on them); localization text wording beyond the dead-key check; `docs/design-cases.md` content (the Solution Designer's text).
- Checks reused from the handoff (not rerun; nothing changed after them): IMP-08/09 typechecks, IMP-16 whole web unit suite, IMP-18 whole server unit suite, IMP-19 whole server integration suite, IMP-15 render check. Run by this review: a heuristic unused-declaration scan over every changed source file, a removed-name sweep (incl. e2e), effective-line counts, a layout/keep-alive search.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-001…REQ-013, AC-001…AC-011, DEC-001…DEC-017.
- Design-spec behavior map verified against the implementation: yes, DS-001…DS-011 traced to code below.
- Design review report and round confirmed: ARCH-REV-003 (full) and ARCH-REV-004…006 (narrow), passed.
- Behavior-basis status: `Contradicted` for BEH-005 (REQ-004) on one supported navigation; otherwise `Confirmed`.
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: the Failed status after Stop (CR-004, a question, not scored).

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `useApplicationEntry.enterApplication` → `applicationHostStore.enter` → route `?view=app` → `ApplicationFullModeHost` (bar, Full screen per visit via `setShownApplication`/`setFullScreen`, floating control, `application_full_screen` presentation in `layouts/default.vue`) | — |
| BEH-002 | Confirmed | Any route change only changes `shownApplicationId`; Back to AutoByteus → `host.returnRoute` | — |
| BEH-003 | Confirmed | Leaving sends nothing; `ApplicationRunControlService` is the only stop path on user request | — |
| BEH-004 | Confirmed | `RunningApplicationsFeed` (engine `onStatusChanged` + observer `onWorkingChanged`, `stoppedApplicationIds` from C) → `/ws/applications/running` → `runningApplicationsStore` → rows, strip dot, chips, bar | — |
| BEH-005 | **Contradicted (one path)** | Kept page re-shown at once when the host stays mounted | Leaving through **Settings** unmounts the host and every kept iframe (CR-001) |
| BEH-006 | Confirmed | `host.reloadPage` → new launch ID for the same backend | — |
| BEH-007 | Confirmed | `POST …/backend/stop` → gateway `stopApplication` → `ApplicationRunControlService.stop`: mark → suspend events → drain + `closeAsStopped` → `stopping` → `endRunBinding(…,'application_stopped')` per open binding (D read before detach/terminate) → `launcher.stop` → `stopped`, `lastFailure: null`; per-app promise chain serializes Stop/Enter | — |
| BEH-008 | Confirmed | `ensureReady` refuses with `ApplicationStoppedError` (page traffic → 409 `APPLICATION_STOPPED`; invoker → `APPLICATION_STOPPED`); dispatch gate `isApplicationActive && !isStopped`, and a stop between gate and start returns without a failure; startup/reentry use `returnToolLaneToService` | — |
| BEH-009 | Confirmed (one gap) | `ApplicationShell` page; `ApplicationLaunchSetupPanel`; slot editor Default/Custom folder | Default folder shows no path while a custom folder is saved (CR-003) |
| BEH-011 | Confirmed | `ApplicationRunVisibility` used by agent and team history (`viewOfRuns`), Workspaces (`isFolderListed`), delete (`requireDeletable` → `RUN_OWNED_BY_APPLICATION` mapped in both resolvers); `application` on rows, groups and resume configs; web notice replaces the composer, no "+", read-only ⚙, no delete; Agent activity `listActivity` with the one status rule | — |
| BEH-012 | Confirmed | Record A via `ApplicationFolderStore` (guarded by `application_storage`); layout from A; `workspaceDir` default for new runs; migration renames identified folders, inserts A, creates `workspace/`, rewrites references idempotently from A + frozen key | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RS-1 | BEH-005, REQ-002, REQ-004, AC-004 | User | User with an entered app | Go to Settings (e.g. to turn on "Show application runs", REQ-011) and come back | Left panel / strip "Settings" (`AppLeftPanel.vue:238`, `LeftSidebarStrip.vue:215` push `/settings`) | Normal | `/settings` uses `definePageMeta({ layout: 'settings' })` (`pages/settings.vue:308`) → `<NuxtLayout>` (`app.vue`, no keep-alive) swaps `default` for `settings` → `default.vue` unmounts → `ApplicationFullModeHost` and every `ApplicationKeptPage` iframe unmount (the host's own `onBeforeUnmount` releases the feed) → return: host remounts, same launch ID, a **new** iframe | The page as left (typed text, scroll) | REQ-002 "any navigation", REQ-004, AC-004; Settings is a primary nav item; AC-011 sends the user to Settings | Supported Normal Scenario | Use |
| RS-2 | REQ-009, AC-007 | User | User configuring an app | See where "Default folder" is while a custom folder is saved | Application page / Configure, Agents folder choice | Normal | `ApplicationExecutionResourceSlotEditor.vue:291-295` finds the default path only in a profile whose `provenance.workspaceRootPath === 'APPLICATION_RUNTIME'`; a saved custom folder replaces it | "Default folder" with its path shown | REQ-009 "Default folder (the app's workspace folder, path shown)"; implementer's Known Risks | Supported Normal Scenario | Use |
| RS-3 | REQ-011, DEC-017, AC-005 | User | User | Stop an app that has a run that failed | Stop dialog confirm | Normal | `listNonterminalBindings` includes `FAILED` → `endRunBinding` → `TERMINATED`, D=0 → activity `DONE` | Not stated for Failed rows | REQ-011 word list; AC-005 names only Working→Stopped, Done→Done | Unclear (requirement silent) | Investigate (question only) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Kept pages die on a layout switch | RS-1 | User clicks Settings while an app is entered or kept | Host unmounted → iframes destroyed → page reloads on return; typed text lost; page-side timers stop | `pages/settings.vue:308`, `layouts/settings.vue` (only `<slot/>`), `app.vue` `<NuxtLayout>` without keepalive, host mounted only in `layouts/default.vue`; IMP-15 visited Settings only after Stop via `page.goto` | Promote | This ticket | CR-001 (Design Impact: where the kept pages live) |
| C-02 | Helpers and imports orphaned by the simplified setup page | Principle 7 contract | — | Dead code in touched files | Unused-declaration scan (below) | Promote | This ticket | CR-002 (Local Fix) |
| C-03 | Default folder path unknown while custom is saved | RS-2 | User opens Agents with a saved custom folder | No path under "Default folder" | Slot editor `:291-295`; no field in the setup view carries the default path | Promote | This ticket | CR-003 (Design Impact, small contract field) |
| C-04 | Stop turns a FAILED binding into DONE | RS-3 | Stop with a failed run | Agent activity shows Done for a run that failed | Activity status rule (design record E) + `listNonterminalBindings` statuses | Hold for Evidence | — | Question to the Solution Designer (CR-004, not scored). The same happens today when a failed run ends by itself; the design rule maps TERMINATED without D to DONE |
| C-05 | Late application host answers "no app owns any run" before `bind` | DS-007 | — | Only before `bind` / after release | `buildStudioServer` binds before `app.listen` (`server-runtime.ts:200, 238`) | Reject (not reachable) | — | Not recorded as a Principle 16 deviation in the handoff; conditions hold (bound before listen) |
| C-06 | Feed's `stoppedApplicationIds` stale if Enter clears C without a status change | DS-001/005 | — | `startApplicationEngine` updates status (`preparing_storage`) before any later throw | `application-engine-launcher.ts` | Reject (not reachable in a supported path) | — | — |
| C-07 | Enter on a kept page whose backend died does not call ensure-ready | DS-001 | Backend crash | Page traffic → `ensureReady` restarts a non-stopped app on demand (BEH-008 preserved) | Gateway path | Reject | — | No consequence |
| C-08 | Migration: app folder with only `runtime/` (never-entered app, released startup prepared it) | DS-010 | Upgrade | Not identified (no `db/platform.sqlite`) → SKIPPED with a warning, left in place; the app allocates a new short folder | `releasedApplicationIdOfFolder` | Reject (no data loss; orphan holds only engine files) | — | Noted under Residual Risks |
| C-09 | `getLookupsByRunIds` reads the whole lookup table per list | DS-007 | — | O(all app runs) per list | `application-run-lookup-store.ts` | Reject (proportionate at current volumes) | — | — |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | Page ownership moved to `applicationHostStore` + layout host; folder resolution through record A only; one start gate | — |
| Implementation matches approved behavior-defining artifacts | Fail | REQ-004/AC-004 broken for Settings (CR-001); REQ-009 default path (CR-003) | See findings |
| Data-flow spine inventory clarity | Pass | DS-001…DS-011 each map to one owner in code | — |
| Ownership boundary preservation | Fail | DS-002's owner (`ApplicationFullModeHost`) does not own the pages' lifetime: it lives in one of two layouts (CR-001) | CR-001 |
| Off-spine concern clarity | Pass | Stop marks, folder store, stopped error, route error mapping, setting reader all serve one owner | — |
| Existing capability reuse | Pass | Reentry order, dispatch gate, `/ws/projects` feed shape (`NodeChangeFeed`), internal-agents visibility shape, settings service | — |
| Reusable owned structures | Pass | `RunOwnerApplication` one GraphQL type; feed message type once per side | — |
| Shared-structure tightness | Pass | Records C/D/E/F/G/H fields each have a reader | — |
| Repeated coordination ownership | Pass | One gate `ensureReady`; one status rule; one visibility rule for three lists | — |
| Empty indirection check | Pass | `ApplicationRunVisibility` combines setting + owners; `createApplicationRunOf` combines lookup, binding status and host | — |
| Separation of concerns / file responsibility | Pass | New services one concern each | — |
| Ownership-driven dependency check | Pass | run-history → visibility → owners reader port (`runtime-management/domain`) — no cycle | — |
| Visible dependencies (P16) | Pass | Store defaults removed (`?? new …`), collaborators required; capability flag set by startup; late host bound before listen (C-05) | Record the late binding as a deviation in the handoff (non-blocking) |
| Authoritative Boundary Rule | Pass | REST → gateway → run control; history lists → visibility only; storage callers → lifecycle service | — |
| File placement | Pass | — | — |
| Flat-vs-over-split | Pass | `fullMode/` grouping per spec | — |
| Interface boundary clarity | Pass | `ownersOfRuns` vs `folderOwner`; `endRunBinding` with an explicit reason | — |
| Naming / one vocabulary | Pass | `application_full_screen`, `workspaceDir` vs `runtimeDir`, Working/Running per GLOSSARY. `docs/design-cases.md` names `terminateRunBinding` for what the code calls `endRunBinding` (doc only, see Docs-Impact) | — |
| No unjustified duplication | Pass | Migration's `SAFE_FOLDER_NAME` copy is deliberate (migration owns its rule) | — |
| Patch-on-patch complexity | Pass | — | — |
| Dead code removed in touched files (P7) | Fail | 9 orphaned helpers/one unused computed + imports + 2 keys (CR-002) | CR-002 |
| Test scenarios requirement-aligned | Pass | Specs per owner; run-control, single-stop, visibility integration, migration fixtures | — |
| Test fixtures/helpers coherent | Pass | — | — |
| No stale/compatibility-only tests | Pass (source side) | Stale web e2e probes listed for API/E2E in Known Risks | API/E2E |
| API/E2E readiness | Fail | CR-001 would fail AC-004/AC-008 on any probe that visits Settings while an app is kept | Resolve CR-001 first |

## Source File Size And Structure Audit

Effective lines (non-blank, non-comment) of the largest changed source files:

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/stores/runHistoryStore.ts` | 490 | 492 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/applications/setup/ApplicationTeamLaunchProfileEditor.vue` | 479 | 483 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/services/server-settings-service.ts` | 468 | 478 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 464 | 466 | Pass | Pass | Pass | Pass | — | — |
| `application-folder-references.ts` (new, 234 raw) / `ApplicationFullModeHost.vue` (new, 226 raw) | 0 | <220 eff. | Pass | New files, one concern each | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | Old folder names live only in the migration's `frozen/` files |
| No legacy old-behavior retention | Pass | Immersive panel/phase, storage key, decode rule, store scans removed (sweep: 0 current-code hits) |
| Dead code removed (P7) | Fail | CR-002 |
| Approved persisted-data decision followed | Pass | Migration Required (folders/references), Rebuild (lookup), Direct use (D column), Not Affected (C, I) |
| No version-specific dual reads/writes | Pass | The binding store adds column D on an older table (schema preparation, as designed) |
| Transition mechanics match design | Pass | Steps 0–6, idempotent rewrite from A + frozen key, atomic file writes, per-app transaction for launch overrides, predecessor classification |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Required Action |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchSetupPanel.vue`: `describeCurrentSelectionForView`, `formatUpdatedAtForView` | UnusedHelper | 1 occurrence each at head (2 at base: the removed template used them) | Orphaned by the simplified page | Remove; then `describeCurrentSelection`, `formatUpdatedAt` in `utils/application/applicationLaunchProfile.ts` have no production user (only these wrappers) — remove them and their tests |
| `ApplicationExecutionResourceSlotEditor.vue`: `describeResourceSummaryForView`, `formatProvenance`, `formatOptionalProvenance`, `formatStaleMemberReason`, `runtimeLabel`, `choosableResources` (new, never used) | UnusedHelper | 1 occurrence each (`formatProvenance` only called by the unused `formatOptionalProvenance`) | Same | Remove, with imports used only by them (`agentRuntimeName`, `describeResourceSummary`, `ApplicationLaunchValueSource` if no other use); `describeResourceSummary` util then has no production user |
| `ApplicationTeamMemberOverrideItem.vue`: `hasOverride` | UnusedHelper | 1 occurrence (2 at base) | Same | Remove |
| en/zh-CN `…ApplicationLaunchSetupPanel.staleMemberAgentChanged`, `…staleMemberMissing` | Dead text keys | Referenced only by the dead `formatStaleMemberReason` | Unused-key check counted them as used | Remove with it (both catalogs) |

## Docs-Impact Verdict

- Docs impact: `Yes` (docs already updated in slice 7; these lines remain for delivery's doc sync)
- `autobyteus-server-ts/docs/modules/applications.md:286` still names `ApplicationStorageLifecycleService.ensureRuntimeDirectoryPrepared` (now `ensureWorkingDirectoriesPrepared`).
- `docs/design-cases.md` (Solution Designer's autobyteus-732 case) names `terminateRunBinding` for the single-run/app stop path; the code's method is `ApplicationOrchestrationHostService.endRunBinding` (`terminateRunBinding` still exists for the SDK path with the availability check).
- After CR-001's fix, `autobyteus-web/docs/applications.md` must say where kept pages live.

## Additional Material Premise Validation

None new or reclassified beyond the gate above. ASM-001 (hidden iframe in Electron) remains open for API/E2E (AC-008).

## Review Scorecard (Mandatory)

- Overall score: `9.1/10` (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.4 | Every spine (Enter, Stop, refusals, feed, activity, visibility, storage, migration) has one owner in code, in the designed order | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 8.8 | Server ownership is clean; REST → run control only | The window's page owner lives inside one of two layouts, so the pages' lifetime is decided by routing, not by their owner (CR-001) | Give the kept pages a home that outlives every layout |
| 3 | API / Interface / Query / Command Clarity | 9.4 | Explicit routes, feed, query, reasons on `endRunBinding`, codes on refusals | — | — |
| 4 | Separation of Concerns and File Placement | 9.4 | One concern per new file; sizes within limits | — | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.2 | Records tight, each field read | The setup view carries no default folder path, so the UI derives it from provenance and loses it (CR-003) | Add the field the UI needs |
| 6 | Naming Quality and Local Readability | 9.4 | Product words in code; comments cite records | — | — |
| 7 | API/E2E Readiness | 8.5 | Whole unit/integration suites green, render check | AC-004/AC-008 would fail through Settings (CR-001) | Resolve CR-001 before API/E2E |
| 8 | Runtime Correctness And Behavioral Fidelity | 8.2 | Stop/Enter serialization, gates, D timing, lookup lifetime, migration idempotence all correct | REQ-004 broken for a primary navigation (CR-001); REQ-009 default path (CR-003) | Fix both |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.5 | Clean cut; frozen rules confined to the migration | — | — |
| 10 | Cleanup Completeness | 8.5 | Large removals done (panel, key rule, scans, stale texts) | Nine orphaned helpers, imports and two text keys left (CR-002) | Remove them |

## Findings

### CR-001 — Kept application pages are destroyed when the user goes to Settings (High; Design Impact)

- Protects: REQ-002 ("any navigation"), REQ-004, AC-004, AC-008, QR-001; BEH-005. Candidate C-01, scenario RS-1.
- Evidence: the host is mounted only in `autobyteus-web/layouts/default.vue` (`<ClientOnly><ApplicationFullModeHost /></ClientOnly>` in `<main>`). `pages/settings.vue:308` declares `layout: 'settings'`; `layouts/settings.vue` renders only `<slot />`; `app.vue` renders `<NuxtLayout><NuxtPage /></NuxtLayout>` with no keep-alive (no `keepalive` in `nuxt.config.ts`). Navigating to `/settings` (left panel `AppLeftPanel.vue:238`, strip `LeftSidebarStrip.vue:215`) therefore swaps the layout, unmounting `default.vue`, the host and every `ApplicationKeptPage` iframe. The launch states survive in Pinia, so on return the host renders a new iframe for the same launch ID: the page bootstraps again and loses typed text, scroll and page-side state. The host itself anticipates this (`onBeforeUnmount` releases the feed). IMP-15 opened Settings only after Stop, with `page.goto`, so it could not see it.
- Why it matters: Settings is a primary navigation item, and AC-011 sends the user there (the "Show application runs" switch) while apps run. The founder's core requirement is "enter it again and find it as it was left".
- Why Design Impact: the design (DS-002, "Kept page", File Mapping) places the page owner in `layouts/default.vue`'s `<main>` and states pages "never move or unmount". That premise does not hold for a route with another layout. Choosing the fix is a design decision with product effect: e.g. mount the host above `<NuxtLayout>` (app level) and position it over the default layout's main area, keeping it hidden on Settings; or move Settings into the default layout (changes the Settings screen); a per-layout host cannot keep the same iframe. The escalation trigger "hidden-iframe premise" is related.
- Required: Solution Designer decides where kept pages live so they outlive every layout; implementation builds it with a component or render test that leaves an entered app for `/settings` and returns with the same frame (typed text kept).

### CR-002 — Dead helpers, imports and text keys left by the simplified setup page (Medium; Local Fix, implementation)

- Protects: Principle 7 (dead code in touched files), design Removal Plan ("Implementation runs the unused-key check over the touched catalog").
- Evidence and action: see the Dead / Obsolete table above (9 helpers/computed in three touched components, the util exports they alone use, their imports, and two en/zh-CN keys). All became unused in this change (they were used at base) except `choosableResources`, added unused.
- Required: remove them; rerun the web typecheck, the affected specs and `audit:localization-literals`/guards.

### CR-003 — "Default folder" shows no path while a custom folder is saved (Low; Design Impact, small contract addition)

- Protects: REQ-009 ("Default folder (the app's `workspace` folder, path shown)"), AC-007. Candidate C-03.
- Evidence: `ApplicationExecutionResourceSlotEditor.vue:291-295` reads the default path from the effective profile whose `provenance.workspaceRootPath === 'APPLICATION_RUNTIME'`; a saved custom folder replaces that value, and no field in the setup view carries the default path. The implementer reported the same gap.
- Required: the Solution Designer adds the default folder path to the setup view's contract (e.g. the slot's `defaultWorkspaceRootPath`, from record A's `workspace/`), and implementation shows it. Also lets "Use the default folder" show where it leads.

### CR-004 — Question (not scored): Failed rows after Stop

- With a run whose binding is `FAILED`, Stop ends it (`listNonterminalBindings` includes `FAILED`) and record E then reads `DONE` (TERMINATED without D). REQ-011 defines Failed as "ended with an error"; AC-005 names only Working→Stopped and Done→Done. The same already happens when a failed run ends on its own. If the founder's rule is that a failed run stays Failed, the status rule needs `TERMINATED` with `lastErrorMessage` → `FAILED`. Solution Designer to decide; no change required by this review.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Design Impact` (CR-001, CR-003), with an implementation-owned `Local Fix` (CR-002) to be done in the same implementation round, and one open question (CR-004).

## Recommended Recipient

- `/solution_designer` (Design Impact rule). The revised package returns through implementation, this review (targeted re-check of CR-001…CR-003 plus any spread) and API/E2E.

## Residual Risks

- ASM-001 / AC-008 (hidden iframe in Electron) unmeasured; API/E2E.
- Server E2E suite and the stale web e2e probes not run; API/E2E.
- Migration: a released app folder holding only `runtime/` (an installed app never entered) is not identified; it is left in place with a SKIPPED warning and the app gets a new short folder. No data is lost (only engine files there), but an orphan long folder stays, and the devkit `config` readiness (`listUnrecordedFolderNames`) would count it as waiting on that data dir.
- Accepted residual (design): ended app runs from before the upgrade are listed until `recoverAfterListen` rebuilds the lookup.
- The late application host (after-construction binding) is not recorded as a Principle 16 deviation in the handoff; its conditions hold (bound before `listen`).
- `origin/personal` moved to `b441ecbb5c`; a base merge will need its own rerun plan.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.1/10; below 9.2 in Ownership (8.8), API/E2E Readiness (8.5), Runtime Correctness (8.2), Cleanup (8.5)
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: the server side (Stop/Enter, gates, record D, lookup lifetime, visibility, migration) is sound; the blocking issue is where the web keeps app pages.
