# Code Review Report — autobyteus-781 Applications on the phone

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-013, approved basis SR-011: UC-001..UC-012, REQ-001..REQ-009, AC-001..AC-011, DEC-001..DEC-018)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (PROBE-01, 02, 04, as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-014)
- Design Spec Reviewed As Context: `design-spec.md` (SR-014)
- Supplemental Task Artifacts Reviewed As Context: UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md` (the iPad pane rule, the not-set-up copy, the link sheet); `follow-ups.md`; `DESIGN.md` (rules 9, 11, 13; Node Access Model)
- Relevant Solution Revision IDs: SR-014
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass; AR-016, AR-017)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`. Every IR-002 change stays within the files and behavior of CR-001..CR-005:
  - the four test or harness files CR-001 named, plus the shared credential-attachment harness those tests need;
  - the composable, the slot-scope helper and the slot editor (CR-002, CR-003);
  - one constant moved (CR-004) and one doc paragraph (CR-005).

  No server source, interface or data shape changed. Round 1's evidence for the untouched checks carries forward.
- Trigger: implementation engineer, IR-002 (CRR-001 local fixes)
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Reviewed commits:
  - Round 1: `fd8707c8c4` (IR-001).
  - Round 2: `46f2736aba` (IR-002), one commit after my `1406aa6120`.

  Both on `codex/autobyteus-781-applications-on-phone`, base `origin/personal@0444abdec0`. The working tree holds only the untracked `dist/` folders from `prepare:source`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change touches the node's credential forms, route permissions and the running-feed contract, plus about nine new phone components. None of the design's escalation triggers occurred: there is no native shell change, the pass is read only on its own application's page routes, and phones reach no owner-only route beyond the requirements' "Access rule changes".

## Review Scope

- Changed implementation and behavior reviewed: all 97 source, test and doc files of `git diff 0444abdec0 fd8707c8c4` outside `tickets/`, including:
  - server: node access, page access, configuration, running feed, composition, docs;
  - web: the shared application owners, the setup extraction, the gates and the phone Applications screens.
- Files and areas reviewed: every changed source file was read at the commit. Callers and readers were traced into unchanged code:
  - `paired-device-service.ts`, the gate body and `getClientIdentity`;
  - `application-backend-route-handlers.ts` and `applicationHostTransport.ts`;
  - `authorizedTransport.ts` and `useAvatarObjectUrl.ts`;
  - `windowNodeContextStore` / `mobileNodeSessionStore` binding;
  - `MobilePairedShell` split pane;
  - `ApplicationExecutionResourceSlotEditor.vue`;
  - the server e2e suites and the web probes that name the changed routes and frames.
- Checks run by this review:
  - `npx vitest run tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts --maxWorkers=1` (server, at `fd8707c8c4`): 2 failed, 9 passed (11). Log: `/tmp/cr781/e2e-phone-routes.log`, quoted in CR-001.
  - Module graph of base and branch, server and web: TypeScript `preProcessFile` over `git archive` copies, with type-only imports and Vue `<script>` blocks included; file- and module-level SCCs compared. Results under the dependency check.
  - Non-empty line counts of every changed source file at base and head.
- Recorded checks reused, not rerun (handoff Checks Run; no code changed since):
  - IMP-01..05: typechecks; server `test:unit`, which includes `tests/architecture`; server `test:integration`; the full web `test:nuxt`.
  - IMP-06, IMP-07: guards and icons.
  - IMP-08: rendered phone states.
- Explicit exclusions: real phones, real nodes and the iPad split. Those are API/E2E's, as the handoff says.
- Round 2 (CRR-002):
  - Read: `git diff 1406aa6120 46f2736aba` (10 source, test, harness and doc files, plus evidence).
  - Greps at `46f2736aba`:
    - `teamAddress === '/'` and `leaves[0]`: one place each, `applicationSlotScope.ts:51,58`.
    - The removed members (`launchReadiness`, `savingSlotKeys`, `.readiness`): no reader in components, composables or pages.
  - Checked how `readPhonePass` compares the mac: as text with `timingSafeEqual` (`application-page-tokens.ts:8-11,43`), so the test's one-character tamper is always a mismatch.
  - Ran `npx vitest run tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts -t "NAS-05" --maxWorkers=1` six times at load about 23: 6 of 6 passed. This checks the new ordered log assertion over concurrent upgrades (C-9).
  - Reused, not rerun:
    - IMP-09 (phone-routes file, 11/11)
    - IMP-10 (owner-actions file on the built server, 5/5; the receipt holds `OA-02.passRefusals`, `OA-02.revocationCloses` and `OA-01.phoneActs`)
    - IMP-11..IMP-14 (probe syntax; affected web specs 68 files / 616 tests; both typechecks)

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes. The phone opens and uses installed applications under a phone-bound page pass. It may start and configure an application, but never touches secrets. Stop, backend reload and link trust stay the owner's.
- Design spec's use cases and production paths verified against the implementation: Yes, each spine (DS-001..DS-009) was traced in the code (table below).
- Design review report and round confirmed: ARCH-REV-003 Pass. AR-016 is implemented: `ApplicationLaunchReadinessReading` and `buildApplicationLaunchReadinessReading` exist. AR-017 is implemented: the parser requires `nodeInstanceId`, `reset()` clears it, and the first frame is not a restart.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none for the code. Two copy and control choices the handoff lists for the Solution Designer (not-set-up hint wording; native controls for on/off and choice settings) are UI-spec gaps, not code findings. The hint uses "the desktop's readiness words", as UIS-003 states; the spec's example sentences differ. These go to the Solution Designer at its convenience.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 list | Confirmed | `MobileRunList` squares button → `useMobileNavigation.openApplications` → `MobileApplicationsScreen.load`: `fetchApplications(true)`, then `readApplicationLaunchReadiness` for apps the feed does not show running. Rows use `ApplicationRunningChip` (the running mark wins over "Not set up"). The icon comes from `useAvatarObjectUrl`. The feed is retained by `MobileApplicationHost` while `screen === 'applications'`. | — |
| UC-002 open | Confirmed | `useMobileApplicationOpening.open` → DS-008 (`closePage(other)`) → `host.enter`. Then `ApplicationKeptPage presentation="phone"` → `ApplicationSurface`, whose descriptor read through `fetchApplicationJson` carries the phone Bearer. Server side: `api/rest/application-pages.ts:61` mints `phonePassFor`; `api/security/node-access-gate.ts:35` (page route only) → `node-credential-resolver.ts:58-70` (fourth form) → `PhoneCredentialVerifier.verifyDevice` → hook `isPagePathOf`. The bootstrap transport carries no credential (`applicationHostTransport.ts:20-31`). | — |
| UC-003 start | Confirmed | Not running → readiness → `enter` → `authorizedFetch` ensure-ready (`applicationHostStore.ts:148`); ensure-ready was removed from `OWNER_APPLICATION_ACTIONS`. A failure shows `start_failed` with Configure and Try again. | — |
| UC-004 link | Confirmed | `applicationLinksStore.ts:86`: never trusted on the phone and link settings are not read. The host sets the shown app and controls-open (`MobileApplicationHost.vue` watches). `MobileApplicationLinkConfirm` → `confirm(false)` / `cancel()`. | — |
| UC-005 revoke | Confirmed | Sockets admitted under a pass carry `{kind: phone, deviceId}` (`registerOpenSocket`), so `revokeDevice` → `onClientRevoked` → `openSockets.close` closes them. The next pass request gets `DEVICE_REVOKED` from `check()`. | — |
| UC-006 restart/stop | Confirmed | `application-orchestration/services/running-applications-feed.ts:50,80` sends `nodeInstanceId`. `runningApplicationsStore.ts:43-45` counts a restart; it is reset only on a rebind, which happens only on an entry or URL change (`windowNodeContextStore.ts:63`). The two watches in `useMobileApplicationOpening` handle restart and stop. Feed retention is in `MobileApplicationHost.vue`. | — |
| UC-007..009 | Confirmed (passing through) | The page computers stay owner-only (`node-route-permissions.ts:97`); owner tokens never start with `pp.`; the run list is unchanged. | — |
| UC-010 reload | Confirmed | ⋮ Reload page → `host.reloadPage` (client only). | — |
| UC-011 not set up | Confirmed | `buildApplicationLaunchReadinessReading` uses the desktop gate with no drafts. `applicationSetupFixPlace` decides the fix place. A tap on a not-ready app never calls `enter`, and Try again reads readiness again. | — |
| UC-012 configure | Confirmed | `MobileApplicationConfigure` over `useApplicationLaunchSetup.saveAll` (per part, in order; a refused draft is restored). Server side: `application-configuration.ts:31-34` sends a phone's save to `saveNonSecretChanges`, which refuses `SET_SECRET` or a secret `CLEAR` whole (403). A `SET_VALUE` on a secret field is already refused by `validateChanges`. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-002, REQ-002/003, NAS-72/73 | User | Founder on the paired phone | Open an installed app | Applications row | Normal | descriptor → pass → gate → hook → assets/backend/WS | The page works under the pass only | requirements, design DS-002 | Supported Normal | Use |
| S-2 | UC-003, UC-012, NAS-63/75 | User | Founder on the phone | Start, configure | Row tap, ⋮ Configure | Normal | ensure-ready and configuration PUT are permitted to phones | Works; secrets refused | DEC-003, DEC-016/017 | Supported Normal | Use |
| S-3 | NAS-05/09/63 contract | Contract | Node access model's scenario table | Tests name the NAS rows | server e2e suites | Normal | The suites run in API/E2E's round | They state the current rules | DESIGN.md "Node access and security"; rule 11 | Supported (contract) | Use |
| S-4 | UC-012 / desktop Configure | User | Owner on desktop, founder on phone | Edit an app team's own values | desktop panel, phone Configure | Normal | Both read the team's own baseline scope | The same values on both | DEC-018, REQ-009 "the desktop's rules and results" | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Three server e2e cases still assert the refusals this change reverses, and a web probe sends a feed frame the new parser rejects | S-3, NAS-05/09/63 | API/E2E runs the server e2e suites | They fail red; the NAS scenario evidence contradicts the new rows | Run: 2 failed (NAS-09, NAS-05). OA-01 by reading (`:120-143`). Probe `:295` | Promote | This ticket | Update the tests to the new rules (DESIGN rule 11) → CR-001 |
| C-2 | `useApplicationLaunchSetup.readiness` is read only by its spec | DESIGN rule 11, Principle 17 | — (structural) | A dead computed member, and an import kept for it | grep of production consumers: none | Promote | This ticket | Remove it → CR-002 |
| C-3 | "The team's own baseline scope" selection written twice (desktop slot editor and the new `applicationSlotScope`) | S-4, Principle 10 | Any change to the selection rule | The phone and desktop Configure could edit different team values | `ApplicationExecutionResourceSlotEditor.vue:20,33` vs `applicationSlotScope.ts:49-53,65` | Promote | This ticket | One owner → CR-003 |
| C-4 | A new constant inserted between `treeRunOf`'s doc comment and `treeRunOf` | readability contract | — | Two stacked doc comments; `treeRunOf` loses its doc | `useMobileSubjectRestore.ts:11-13` | Promote | This ticket | Move it → CR-004 |
| C-5 | node_access_model.md says everything served for a page sends `no-referrer`; only UI assets do | Doc accuracy (Node Access Model is canonical) | — | The canonical access doc overstates a guarantee | `node_access_model.md:104`; header only in `sendApplicationUiAsset` | Promote | This ticket | Reword → CR-005 |
| C-6 | On the list's first opening the feed's first frame may not have arrived, so readiness is read for running apps too | UC-001 DS-001 read policy | First Applications visit | Extra GETs; the running mark still wins in the row | `MobileApplicationRow.vue` chip `v-if` before "Not set up" | Reject | — | No visible or behavioral consequence |
| C-7 | A phone's `mra_` credential (header or query) is admitted on page WebSocket routes, not only the pass | NA-7, NA-8 | — | The phone never holds an owner token, and its pass plus a credential is two forms (401) | resolver form count; NAS-73 unit test | Reject | — | No path gives the phone more than its pass already does |
| C-8 | A node restart during `preparing` is skipped by the restart watch | UC-006 | Restart while starting | The start's own failure path answers | `useMobileApplicationOpening` watch | Reject | — | The surface's failure covers it (design: crash → surface failure) |
| C-9 (round 2) | NAS-05 asserts the three page-hook refusal log lines in a fixed order, while its 13 upgrades run concurrently (`Promise.all`) | test determinism | Server work runs in a different order | A possible flaky order mismatch | The page routes are the last three issued on loopback; 6 of 6 isolated runs plus IMP-09 passed | Reject | — | No observed flake; the order follows the order connections are accepted. If it ever flakes, compare sorted lines. |
| C-10 (round 2) | The test harness `owner-credential-attachment.mjs` no longer attaches the owner Bearer to a loopback path holding `/application-pages/<id>/pp.` | NA-7 test fidelity (the harness mirrors the desktop main process) | A phone page request in a test | Without it, the pass and the owner Bearer would be two forms (401) | Owner page tokens are base64url, so they never contain `.` and cannot start with `pp.`; the change only touches requests with a pass. Test code only. | Reject | — | Correct mirror of real use: a phone's page sends no owner credential |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table; the refusals were traced (`saveNonSecretChanges`, the resolver's form count, `check()`) | — |
| Matches behavior-defining supplements | 1 | Pass | The iPad pane works because `.mobile-split-pane` has a transform and contains the fixed roots. Link sheet `absolute` within the stage. Copy gaps go to the SD (not findings). | — |
| Data contract followed | 2 | Pass | Pass format and HMAC input as data contract 1. `nodeInstanceId` is written once per feed and required by the parser. The 403 body `{code, message}`. | — |
| Persisted-data transition | 2 | Pass | `Not Affected`; nothing stored | — |
| Reusable owned structures | 2 | Pass | `configurationBlockingReason` extracted and shared; `applicationSlotScope` shared by the phone and the desktop team editor | — |
| Shared-structure tightness | 2 | Pass | `ApplicationLaunchReadinessReading` has its own name (AR-016); `PhoneState` and the view are closed unions | — |
| Data-flow spine preserved | 3 | Pass | Each DS traced (table). The pass parser exists only in `ApplicationPageTokens`. | — |
| Off-spine concern clarity | 3 | Pass | `no-referrer` sits on the asset sender; log redaction is unchanged and covers the pass segment | — |
| Design health preserved | 4 | Pass | The setup sequence is extracted; the desktop panel only binds the composable (old script lines 186-330 compared line by line with `useApplicationLaunchSetup.ts`) | — |
| Ownership / one owner per fact | 4 | Pass (round 2) | CR-003 resolved: `applicationAgentBaseline` / `applicationTeamBaseline` in `applicationSlotScope.ts:50-59` are the one owner; the slot editor uses them (`ApplicationExecutionResourceSlotEditor.vue:20,33`) | — |
| Capability reuse | 4 | Pass | `useAvatarObjectUrl`, `authorizedFetch`, `MobileRuntimeModelRows`, `MobileChoiceSheet`, `useMobileLaunchWorkspaces`, the links opener, `closePage` | — |
| Repeated coordination | 4 | Pass | `closePage` has three triggers and one owner; DS-009 is in one place (`open`) | — |
| No unjustified duplication | 4 | Pass (round 2) | Grep at `46f2736aba`: `teamAddress === '/'` and `leaves[0]` each appear once in web production code | — |
| Empty indirection | 4 | Pass | `PhonePagePassReader` and `PhoneDeviceVerifier` are ports declared by the asker (node-access) and implemented across a module boundary. They keep node-access free of application-platform and remote-access imports. | — |
| Authoritative Boundary Rule | 4 | Pass | Phone code goes through the stores, the surface and the composable. The routes read the identity only through `getClientIdentity`. | — |
| Dependency graph | 5 | Pass | Server: 4 new file edges, all planned. One module edge, `application-platform → node-access`, a type-only port, sits inside the existing 76-module SCC; SCC sizes are unchanged at both levels (FU-781-04 keeps it). Web: 66 new file edges, all from new phone files or the planned ones; 17 file SCCs at base and head, same sizes `[3,4,6,8,51]`, so no new or grown cycle. | — |
| Visible dependencies | 5 | Pass | `pageTokens` is built in `build-studio-server.ts` and passed into `startNodeAccess` → resolver constructor (required) | — |
| Interface clarity | 6 | Pass | `readPhonePass(applicationId, pageToken)` and `verifyDevice(deviceId)` each have one subject. `saveNonSecretChanges` is an intent method, not a flag (DESIGN "second instance" case). | — |
| SoC / file responsibility | 7 | Pass | `useMobileApplicationOpening` holds the host's sequence (the design's `MobileApplicationHost` ownership) so the component stays a view | — |
| File placement | 7 | Pass | `components/mobile/applications/*`, `composables/mobile/*`, `utils/application/*` | — |
| Layout | 7 | Pass | — | — |
| Naming / readability | 8 | Pass (round 2) | CR-004 resolved: the constant now sits above `treeRunOf`'s comment (`useMobileSubjectRestore.ts:11-14`). CR-005 resolved: `node_access_model.md:104-107` names `sendApplicationUiAsset` and says the backend answers carry no such header. | — |
| Patch-on-patch | 9 | Pass | — | — |
| Test scenarios clear | 11 | Pass | NAS-72..74 unit cases, store restart cases, host feed-retention case, `ApplicationKeptPage.spec.ts` | — |
| Test structure | 11 | Pass | — | — |
| No stale tests | 11 | Pass (round 2) | CR-001 resolved. NAS-09 lists only the routes phones still lack. NAS-05 asserts that the gate admits the phone on the three page WebSockets and the hook answers 404, with the token redacted in the log. OA-01 follows NAS-63/NAS-75. The probe frame has `nodeInstanceId`. | — |
| API/E2E readiness | 11 | Pass (round 2) | IMP-09: 11/11. IMP-10: 5/5 on the built server. New OA-02 covers NAS-72..74 and 76 end to end. I reran NAS-05 6/6. The harness change is a correct mirror of real use (C-10). | — |

## Source File Size And Structure Audit

Counting method: `grep -cv '^\s*$'` on `git show <rev>:<path>` (non-empty lines), base `0444abdec0`, head `fd8707c8c4`. Round 2 at `46f2736aba`: `applicationSlotScope.ts` 80 → 85, `ApplicationExecutionResourceSlotEditor.vue` 77 → 78; the others are unchanged.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `server/src/compositions/build-studio-server.ts` | 408 | 408 | Pass | Pass | Pass | Pass | — | — |
| `server/.../build-application-platform-runtime.ts` | 377 | 378 | Pass | Pass | Pass | Pass | — | — |
| `web/stores/applicationHostStore.ts` | 362 | 364 | Pass | Pass | Pass | Pass | — | — |
| `web/components/applications/ApplicationSurface.vue` | 332 | 334 | Pass | Pass | Pass | Pass | — | — |
| `server/.../application-configuration-service.ts` | 238 | 261 | Pass | Pass | Pass | Pass | — | — |
| `web/components/mobile/MobilePairedShell.vue` | 215 | 238 | Pass | Pass | Pass | Pass | — | — |
| `web/composables/useApplicationLaunchSetup.ts` | 0 | 224 (237 in round 1) | Pass | Pass (moved from the panel, 384 → 176) | Pass | Pass | — | — |
| `web/components/mobile/applications/MobileApplicationConfigure.vue` | 0 | 208 | Pass | Pass | Pass | Pass | — | — |
| `web/composables/mobile/useMobileNavigation.ts` | 137 | 171 | Pass | Pass | Pass | Pass | — | — |
| `web/composables/mobile/useMobileApplicationOpening.ts` | 0 | 167 | Pass | Pass | Pass | Pass | — | — |
| `web/components/mobile/applications/MobileApplicationHost.vue` | 0 | 156 | Pass | Pass | Pass | Pass | — | — |
| All other changed source files (largest: `ApplicationTeamLaunchProfileEditor.vue` 210, `ApplicationFullModeHost.vue` 209) | — | ≤ 210 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | The parser requires `nodeInstanceId` (rule 9 clean cut); `verify` is replaced by `isPagePathOf` |
| No legacy old-behavior retention | Pass | The `applicationIframe` gate is gone from every reader (grep at head: 0 outside tickets); its locale keys are removed |
| Dead code removed in touched files | Pass (round 2) | CR-002 resolved: `readiness`, its import, and the returned `launchReadiness`/`savingSlotKeys` are gone (`useApplicationLaunchSetup.ts:234-238`). The last two stay internal, feeding `gateState`. No reader outside the file (grep). The design-spec interface line is noted for the Solution Designer in the handoff. |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Required Action |
| --- | --- | --- | --- | --- |
| `useApplicationLaunchSetup.ts:97-107` `readiness` (and its entry in the returned object, `:250`; the `readiness`/`launchReadiness` snapshot fields at `:75`/`:87` are separate and stay; the import of `buildApplicationLaunchReadinessReading` / `ApplicationLaunchReadinessReading`, `:10`) | DeadCode | No production reader: neither the desktop panel's `toRefs` list nor `MobileApplicationConfigure` reads it; only `useApplicationLaunchSetup.spec.ts:78-80` does | DESIGN rule 11; Principle 17 | Done in IR-002 (CR-002 resolved) |
| `useApplicationLaunchSetup.ts:250` returned `launchReadiness`, `savingSlotKeys` | DeadCode (unread exports) | Used inside the composable; no caller reads them from the returned object | Same | Done in IR-002 (CR-002 resolved) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the change rewrites NA-7, NA-8, NAS-63 and adds NAS-72..76, the glossary entries and the applications module text. All of these were checked against the code. Round 2: CR-005 is resolved (`node_access_model.md:104-107`), and they now all match.
- Files or areas likely affected: none open. One design-doc note goes to the Solution Designer through the implementation handoff: the design spec's interface line names `useApplicationLaunchSetup … readiness`, which nothing reads (CR-002).

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (restart while recovery restarts the app) | Confirmed | The instance ID is compared regardless of the list (`runningApplicationsStore.ts:43-45`) |
| MP-002 (link to the node's own origin) | Confirmed | The opener's origin rule is unchanged |
| MP-003 (feed closed while an app is shown) | Confirmed | The retention covers `applications`, `app` and any kept page |

None new.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — (CR-003 resolved) |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — (CR-004, CR-005 resolved) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-002 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — (CR-001 resolved) |

Overall: 10/10 (round 2). No finding is open, and every category is at 10. Round 1 was 9.4: categories 4, 10 and 11 were at 8 and category 8 at 9.2, for CR-001..CR-005.

## Findings

### CR-001 — Server e2e suites and a web probe still pin the phone refusals and feed frame this change replaces (Medium, category 11)

- **Status (round 2): Resolved in IR-002 (`46f2736aba`).**
  - NAS-09 refuses only `/ws/terminal` and `/ws/update-notifications`.
  - NAS-05 asserts the three page WebSockets are `refused 404` by the hook, with exactly three `APPLICATION_PAGE_NOT_FOUND` log lines and the token and credential redacted. I reran it 6/6.
  - OA-01 follows NAS-63/NAS-75. It refuses stop, reload, link settings and the two secret writes; then the phone's value save, execution-resource PUT/DELETE and ensure-ready (`ready`) all return 200, and the key's state is unchanged.
  - New OA-02 covers NAS-72..74 and 76 on the built server. The receipt holds its refusals (401 REQUIRED, REQUIRED, INVALID) and the revoke closes (4403 for both the page socket and the feed).
  - The probe frame has `nodeInstanceId`.
  - The harness change is accepted (C-10). IMP-09: 11/11; IMP-10: 5/5.


- Protects: NAS-05, NAS-09, NAS-63 (rewritten), NAS-75, NAS-76; DESIGN rule 11 ("When cleaning up production code breaks old tests, change the tests"); API/E2E readiness. Candidate C-1.
- Problem:
  - `autobyteus-server-ts/tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts`, run at `fd8707c8c4`: **2 failed, 9 passed**.
    - NAS-09 (`:262-279`) expects the three page WebSockets (`:268-270`) to refuse a phone credential with 4403 `PHONE_ACCESS_ROUTE_REFUSED`. They are phone routes now: the gate admits the phone and the page-token hook answers 404, which is the received outcome.
    - NAS-05 (`:282-298`) opens every `PHONE_WEBSOCKET_ROUTES` entry with a made-up `phone-probe` token and expects `opened`. The three page routes now answer 404 from the hook (`expected 'refused' to be 'opened'`).
  - `tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` OA-01 (`:103-143`), by reading:
    - It expects 403 `NODE_ROUTE_NOT_PERMITTED` for a phone's ensure-ready, configuration PUT and execution-resource PUT/DELETE (`:120-139`).
    - It then expects nothing to change (`:143`).
    - Both are reversed by `api/security/node-route-permissions.ts:104-108` (NAS-63 narrowed, NAS-75).
  - `autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs:295` stubs the running feed with `{ applications: [], stoppedApplicationIds: [] }`. The parser now refuses that frame (`runningApplicationsFeed.ts:17-19`), so the stub no longer delivers a list.
  - The handoff's checks did not cover any of these, because server e2e and the probes were left to API/E2E.
- Required action:
  - Update the three e2e cases to the new rules:
    - OA-01: refuse only stop, reload and link settings for a phone. Ensure-ready and the non-secret writes work, with the expected changes. If the suite keeps a secret write, it gets 403 `APPLICATION_SECRET_OWNER_ONLY`.
    - NAS-09: drop the three page WebSocket paths from the refused list, or assert what a phone now gets there: admitted by the gate, 404 from the hook without a valid pass.
    - NAS-05: open the page WebSocket routes with a real page path, or assert gate admission for them as above. NAS-72 already opens them with a real pass.
  - Add `nodeInstanceId` to the probe's stub frame.
  - Run the two server e2e files and record the results.
  - Proportionate: these are the access model's named scenario tests, and leaving them red sends API/E2E straight into a failure-origin round.
- Classification and owner: `Local Fix`, implementation. The change's own rule edits broke the tests (DESIGN rule 11), and the fix sits in the same files as the unit-level updates the implementation already made.

### CR-002 — `useApplicationLaunchSetup` returns a `readiness` that only its spec reads (Medium, category 10)

- **Status (round 2): Resolved in IR-002.** `readiness` and its import are removed, and the returned object (`:234-238`) no longer has `launchReadiness` or `savingSlotKeys`. A grep finds no reader. The spec now asserts `gateState`, still with two fetches. The design-line note is in the handoff for the Solution Designer.


- Protects: DESIGN rule 11; Principle 17 (no dead code in touched files). Candidate C-2.
- Problem: `composables/useApplicationLaunchSetup.ts:97-107` computes a whole `ApplicationLaunchReadinessReading` on every change of the views. It is returned at `:248-252`, but no production code reads it:
  - the desktop panel binds `notice` and `gateState`;
  - the phone's Configure binds `notice`;
  - the phone's opening and list call `readApplicationLaunchReadiness` themselves.

  Only `composables/__tests__/useApplicationLaunchSetup.spec.ts:78-80` reads it. `launchReadiness` and `savingSlotKeys` are also returned with no reader outside the composable. The design's interface line names `readiness` on the composable but gives it no consumer, so it is dead surface by design text.
- Required action:
  - Remove `readiness`, its import (`:10`) and the spec assertions that read it.
  - Drop `launchReadiness` and `savingSlotKeys` from the returned object.
  - Note in the handoff that the design's `useApplicationLaunchSetup … readiness` interface line has no reader.

  The pure core `buildApplicationLaunchReadinessReading` stays: `readApplicationLaunchReadiness` uses it (AR-016 holds).
- Classification and owner: `Local Fix`, implementation.

### CR-003 — "The team's own values" of an application team are selected in two places (Medium, category 4)

- **Status (round 2): Resolved in IR-002.** `applicationAgentBaseline` and `applicationTeamBaseline` (`applicationSlotScope.ts:50-59`) are exported and used by both `applicationSlotScope` and the slot editor (`:20,33`). The rule now appears once in web production code.


- Protects: REQ-009 ("with the desktop's rules and results"), DEC-018; Principle 10. Candidate C-3, scenario S-4.
- Problem:
  - Which baseline scope holds an application team's own values (`teamScopes.find(scope => scope.teamAddress === '/') ?? teamScopes[0]`) is decided in two places:
    - the desktop at `components/applications/setup/ApplicationExecutionResourceSlotEditor.vue:33`, passed to the desktop team editor as `team-baseline`;
    - again by this change in `utils/application/applicationSlotScope.ts:49-53` (`teamScopeOf`), which the phone's Configure uses.
  - The agent's leaf is chosen the same way in both: `leaves[0]` at `:20` and at `applicationSlotScope.ts:65`.
  - The ticket made `applicationSlotScope.ts` the shared owner of the slot's scope rules, and the desktop team editor already uses it for its members. But the scope choice itself still has two writers.
  - A change to that rule (for example nested team scopes) would need both edits. If only one were made, the phone's Configure would show and save team defaults on a different parent than the desktop's.
- Required action: export the selection from `applicationSlotScope.ts` (for example `applicationSlotBaseline(view)`, returning the agent leaf or the team's own scope) and use it at `ApplicationExecutionResourceSlotEditor.vue:20,33`. This is a two-line change at the call sites.
- Classification and owner: `Local Fix`, implementation.

### CR-004 — A new constant sits between `treeRunOf` and its doc comment (Low, category 8)

- **Status (round 2): Resolved in IR-002** (`useMobileSubjectRestore.ts:11-14`).


- Evidence: `composables/mobile/useMobileSubjectRestore.ts:11-13`. `treeRunOf`'s comment ("A delegated row of an agent run…") now sits above the new comment for `SCREENS_WITHOUT_RUN`, so two doc comments stack on the constant and `treeRunOf` has none.
- Required action: move `SCREENS_WITHOUT_RUN` and its comment above line 11.
- Classification and owner: `Local Fix`, implementation.

### CR-005 — The node access model overstates where `no-referrer` is sent (Low, category 8)

- **Status (round 2): Resolved in IR-002.** `node_access_model.md:104-107` now names the `ui/` files and `sendApplicationUiAsset`, and says the backend answers carry no such header. This matches `application-bundles.ts:26`.


- Evidence: `autobyteus-server-ts/docs/design/node_access_model.md:104` says "Everything served for a page also says `Referrer-Policy: no-referrer`". The header is set only in `sendApplicationUiAsset` (`api/rest/application-bundles.ts:26`), which covers the page's `ui/` files and catalog icons. Backend gateway and other page-route answers don't send it. The guarantee holds because the policy of the page's document governs the requests it makes, but the canonical access doc states a broader rule than the code has.
- Required action: reword it to "the page's own files (`ui/` assets) are served with `Referrer-Policy: no-referrer`, so the requests a page makes send no referrer and its path (token or pass) does not leave it".
- Classification and owner: `Local Fix`, implementation (doc in this ticket's change).

## Follow-ups

- Follow-ups this review added: None. FU-781-03 and FU-781-04 (kept cycles) are confirmed unchanged by the graph comparison.

## Classification

- Round 2: `Pass`. CR-001..CR-005 are resolved, with no new finding.
- Round 1 classified them as `Local Fix` (implementation). No upstream design or requirement change was needed; CR-002's design-interface note is wording only, carried in the implementation handoff for the Solution Designer.

## Recommended Recipient

- `/api_e2e_engineer` (rule: implementation review passes; the package is ready for API/E2E and executable coverage). After that, `/implementation_engineer` gets the informational pass notification.

## Residual Risks

- For API/E2E, as the handoff lists:
  - real WebViews (iOS Simulator, Android emulator) on isolated nodes only, never the founder's live nodes, paired phone or data;
  - AC-007 user activation for links;
  - the phone bundle probe;
  - the iPad split;
  - a real application page;
  - running `standalone-agent-error-stop-probe.mjs`, which IR-002 only syntax-checked.
- NAS-05's ordered log assertion over concurrent upgrades was stable in 7 runs (C-9). If it ever flakes, compare the lines sorted.
- Two UI-spec gaps for the Solution Designer, not code findings:
  - native checkbox/select for on/off and choice settings;
  - the not-set-up hint uses the desktop gate's reason (e.g. "Your name is required."), where the spec's examples read "Fill in {setting} first."

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (round 2, `Targeted Delta Review`)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category is at 10. No Low findings passed open.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - The access boundary is sound:
    - the pass is parsed in one place and read only on page routes;
    - it is bound by HMAC to the application and the device, and compared as text in constant time;
    - the device check is shared with the Bearer;
    - a secret write from a phone is refused whole;
    - no credential enters the iframe bootstrap.
  - The server e2e suites now state the new rules, and pass.
