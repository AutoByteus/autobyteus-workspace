# Docs Sync Report — autobyteus-732 (application full-mode exit)

## Scope

- Ticket: `application-full-mode-exit-732` (autobyteus-732). `task_size` `Large`, `architectural_risk` `High`, route `Code Review` (independent architecture review ARCH-REV-001…009, source review CRR-001…006, API/E2E test-code review CRR-007/CRR-008).
- Trigger: the code reviewer's `Pass` of the API/E2E test code (CRR-008, 2026-12-06); API/E2E `Pass` at 95% (API-REV-003, API-REV-004).
- Bootstrap base reference: `origin/personal` @ `0ce9abfd1c`; merged during the ticket at `b441ecbb5c` (`890ce40213`).
- Integrated base reference used for docs sync: `origin/personal` @ `aabfedf64a` (beta v1.5.15-beta.11 record), merged as `5cbbabf281`. All docs edits below were made after that merge.
- Post-integration verification reference: the merge's rerun plan in `release-deployment-report.md` (Initial Delivery Integration Refresh): the base brought no code, only a version line and a `RELEASE.md` text, so nothing that executes code was rerun; licensing, artifact hygiene and the Secret Gate pass on the merged tree (`evidence/delivery/`).

## Why Docs Were Updated

- Summary: the implementation rounds already rewrote the module docs that describe the new behavior (`autobyteus-web/docs/applications.md`, `workspace_layout.md`, `autobyteus-server-ts/docs/modules/applications.md`, `application_storage.md`, `application_orchestration.md`, `application_backend_api_gateway.md`, `run_history.md`, `GLOSSARY.md`). Delivery checked each against the final code (`aef781e599`, the last product change) and searched every long-lived doc for the changed and removed names. It found four places that still described the old behavior or lacked the new one, and fixed them.
- Why this should live in long-lived project docs: an application author reads `docs/custom-application-development.md` to learn how their application behaves inside AutoByteus. After this ticket, leaving no longer stops it, Stop does, its page stays alive while hidden, and its agents work in a different folder. None of that was written down for authors.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; contract-exception list (rule 9) and the principles the ticket's design cites | No change | The ticket adds no rule. Its one change to a contracts package (`ApplicationLaunchConfigurationView.defaultWorkspaceRootPath`, a field the host fills for its own Settings page) is not one of rule 9's frozen contracts (manifest, frontend SDK, backend definition and bundle, devkit engine entry, listing). The design mistakes this ticket taught are the Solution Designer's `docs/design-cases.md` entries (Case 2 and Case 3 extended), which are already on the branch |
| `TESTING.md` | Test layers, browser probes, gated suites, migration and upgrade rules | No change | It names no application probe and sends gated suites to their own file header, so the new probe (`test:e2e:application-full-mode`), the gated upgrade E2E (`APPLICATION_FOLDERS_UPGRADE_BASE_APP`) and the removed header probe need no entry. The reports' discrepancies (FU-732-03/04/05: devkit tests that read `/Applications`, a pty test, corepack and pnpm 12) are base reds already sent to the Project Task Manager (autobyteus-725 D10, D11) or recorded; none is a wrong statement in the guide. Rules the ticket followed: Rule 9, Rule 12, "Probes fail on browser errors", "Migrations and upgrades are tested on small synthesized data" |
| `RELEASE.md` | Release guide; the release gates, the SDK release steps, Rollback | No change | Nothing in the guide depends on this ticket. Two release-time consequences are recorded in `release-deployment-report.md`: the migration is recorded in `released-migration-order.json` by the release script, and an SDK release's minimum AutoByteus version will point at the first release that carries this ticket (the contracts package source changed). The base's own `RELEASE.md` edits (beta.11) arrived with the merge and concern the release login and the asset count |
| `GLOSSARY.md` | Terms the ticket introduces | No change (already updated) | "Full screen", "Agent activity", "Application folder" and the removal of "immersive" were written by implementation; checked against the code names (`hostShellPresentation 'application_full_screen'`) |
| `autobyteus-web/docs/applications.md` | The main description of entering, leaving, Stop, the application page, Agent activity, the Settings card | No change (already updated) | Read in full against `applicationHostStore.ts`, `ApplicationFullModeHost.vue`, the Stop dialog and the run owner composables. Accurate |
| `autobyteus-web/docs/workspace_layout.md` | Default layout, Full screen presentation | No change (already updated) | |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | Describes `iframeLaunchId` | Updated | It said each route entry and reload gets a new `iframeLaunchId`. A page is now started by Enter (no kept page), by attaching to an app the node already runs, and by Reload page; leaving keeps the page, so entering again reuses the page and its id (`applicationHostStore.newPage`, `attach`, `reloadPage`) |
| `autobyteus-web/docs/settings.md` | Server Settings feature toggle cards | No change | The generic card text is still true; the "Show application runs" switch is described in `applications.md` |
| `autobyteus-server-ts/docs/modules/applications.md`, `application_storage.md`, `application_orchestration.md`, `application_backend_api_gateway.md`, `run_history.md` | Records A to L, Stop, Agent activity, the running feed, folders, visibility | No change (already updated) | Checked the record letters, REST routes, the status rule and the SR-011 text ("an A row means a folder, not state") against the code. `listKnownApplicationIds` appears nowhere in the docs |
| `autobyteus-server-ts/docs/modules/workspaces.md` | The Workspaces list now omits installed applications' folders | Updated | Its "Visible Workspace Listing" explained only the internal-workspace exclusion. Added the application-folder exclusion (`WorkspaceManager.useApplicationRunVisibility`, `listVisibleWorkspaces`, `isFolderListed`), and that a custom folder stays listed |
| `docs/custom-application-development.md` | The author guide | Updated | (1) The Studio mode text told developers to use Studio's "Reload application" action; it is now "⋯ menu → Reload page". (2) New section "When the user leaves or stops your application": leaving keeps backend and page alive; Stop ends runs and backend and holds them until Enter; the `APPLICATION_STOPPED` refusals; the folder `applications/<name>/` and the agents' default `workspace/`; the runs are in Agent activity, not the run list. Every sentence was checked against the code or the module docs |
| `docs/design-cases.md` | The Solution Designer's design cases | No change (not delivery's) | This ticket extends Case 2 and Case 3; no new case number is taken, so no renumbering is needed |
| `autobyteus-application-devkit/README.md`, the other three SDK READMEs, `applications/*/README.md` | Folder and workspace wording | No change | They describe the generated package layout and launch profiles, which are unchanged. The contracts README does not describe `ApplicationLaunchConfigurationView` |
| `autobyteus-application-devkit/src/development/studio-development-session.ts` (console text) | Found by the search for the old label | Needs follow-up | Two console lines still say "Reload application". Product code of the separately published devkit: not edited by delivery. FU-732-06 |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Corrected, section added | The Studio-mode reload instruction names "⋯ menu → Reload page"; new section "When the user leaves or stops your application" before "Application page isolation" | The label was renamed (REQ-008, DEC-009); authors need the new lifecycle (REQ-002, REQ-007, REQ-011, REQ-012) |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | Corrected | The `iframeLaunchId` bullet: one per started page (Enter without a kept page, attach, Reload page); entering again reuses it | A page now outlives leaving the route (REQ-004) |
| `autobyteus-server-ts/docs/modules/workspaces.md` | Added | Application folders are left out of the Workspaces list while "Show application runs" is off | REQ-011; the list's owner doc named only internal workspaces |
| `tickets/in-progress/application-full-mode-exit-732/follow-ups.md` | Row added | FU-732-06 (the devkit console text) | A problem found outside delivery's edit rights |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Entering, leaving, kept pages, Full screen, Stop | The host layout owns every kept page; the route only chooses which is shown; a route alone never enters; Settings and every desktop page render in the default layout | `design-spec.md` DS-001, DS-002, SR-009 | `autobyteus-web/docs/applications.md` (already) |
| Stop and its hold | One gate (`ensureReady`), the stop mark (record C), what is refused and what waits | `design-spec.md` DS-003, DS-004 | `application_orchestration.md`, `applications.md` (server) (already), `docs/custom-application-development.md` (author view, this delivery) |
| Short application folders and the migration | Record A is the only place that says where an app's folder is; an A row means a folder, not persisted state; `workspace/` is the agents' default folder; a failed rename keeps the old name | `design-spec.md` DS-009, DS-010, SR-011 | `application_storage.md` (already) |
| Visibility of an application's runs and folders | One owner (`ApplicationRunVisibility`) for the run lists, the team list and Workspaces; delete refused while the app is installed | `design-spec.md` DS-007 | `applications.md` (server) and `run_history.md` (already), `workspaces.md` (this delivery) |
| Why the first design mistaken "known apps = folder records" | The two lists under their own names | `design-spec.md` SR-011 | `docs/design-cases.md` Case 3 (the Solution Designer's) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `ApplicationImmersiveControlPanel.vue`, the immersive phase, "Exit application" (a round icon over the app's header) | The bar, the ⋯ menu and the Full screen floating control (`components/applications/fullMode/*`) | `autobyteus-web/docs/applications.md`, `GLOSSARY.md` |
| `applicationSetupHeader.ts`, `application-setup-header-probe.mjs` and its script | The simplified application page header, covered by `ApplicationShell.spec.ts` and the `application-full-mode-probe` (FM-01, FM-08, FM-11) | `autobyteus-web/docs/applications.md`; `api-e2e-execution-coverage-report.md` (Durable Coverage Changed) |
| `layouts/settings.vue` | Settings in the default layout with `definePageMeta({ hostNavigation: false })` | `autobyteus-web/docs/applications.md`, `workspace_layout.md` |
| Folder named after the full application ID (`bundle-app__<hex>__<hex>`), the storage-key encoding and decode | Record A and `applications/<name>/` | `application_storage.md` |
| `listKnownApplicationIds` | `listApplicationIdsWithPlatformState` | `application_storage.md`, `docs/design-cases.md` Case 3 |
| The "Reload application" label | "Reload page" | `autobyteus-web/docs/applications.md`; `docs/custom-application-development.md` (this delivery); the devkit's console text is FU-732-06 |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Not used: docs were updated (above).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: `handoff-summary.md`, `release-notes.md`, the release/deployment report; archive; finalize on `personal`.
- Notes:
  - Proposed project-document fixes: none. No rule file (`DESIGN.md`, `TESTING.md`, `RELEASE.md`) was changed.
  - Item for the Solution Designer that is not delivery's: C-14 (an app run from before this build shows "Untitled task" in the run history, while `design-spec.md` line 361 says its run-history row shows none, with no placeholder; visible only with "Show application runs" on; the code reviewer and I both read it as non-blocking).

## Blocked Or Escalated Follow-Up (Use Only If Docs Sync Cannot Complete)

- Not used.
