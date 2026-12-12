# Implementation Handoff — autobyteus-781 Applications on the phone

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/`. Paths below are relative to the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone` unless absolute.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was selected (Large/High). ARCH-REV-003 passed on SR-014 (9.9/10), and the architecture reviewer handed the package to implementation. This handoff goes to code review (Large/High), per `get_handoff_rules`.
- Requirements doc: `requirements-doc.md` (UC-001..UC-012, REQ-001..REQ-009, AC-001..AC-011, DEC-001..DEC-018)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-014)
- Design spec: `design-spec.md` (SR-014)
- Supplemental task artifacts: the approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md` (normative); `follow-ups.md`; `founder-answer.md`; `architecture-handoff.md`
- Design review report: `design-review-report.md` (ARCH-REV-001 Fail, ARCH-REV-002 Fail, ARCH-REV-003 Pass)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md` and `code-review-revision-record.md` (CRR-001)

## Current Implementation Summary

A paired phone opens a node's installed applications full screen. Its page runs under a phone page pass, `pp.<deviceId>.<mac>`. The pass is a fourth credential form, read only on that application's page routes and checked like the phone's credential: paired, not revoked, Phone Access on. Phones may open the three page WebSockets and the running feed. They may start an application (ensure-ready) and configure it: runtime, model, folder, and non-secret settings. A secret change from a phone gets 403 `APPLICATION_SECRET_OWNER_ONLY`. The running feed now states `nodeInstanceId`, and the phone reads a new ID as a node restart.

On the web, the phone's Applications screens reuse the desktop's owners: `ApplicationSurface` (new `phone` presentation), `applicationHostStore`, `applicationLinksStore`, `runningApplicationsStore` and the extracted setup sequence `useApplicationLaunchSetup`.

- Implementation cycle: `Rework` (IR-002 after CRR-001; the initial round was IR-001)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-014 (revises SR-012, SR-013)
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: CRR-001 (Fail, Local Fix)
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-001, CR-002, CR-003, CR-004, CR-005 (`code-review-report.md`)

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change is the one designed. It touches the node's access boundary (credential resolver, gate, route permissions, phone verifier) and the running-feed contract (`nodeInstanceId`), adds about 9 new phone components and composables, and extends the desktop's application owners. None of the escalation triggers happened: no native shell change, the pass is accepted only on its own application's page routes, and phones reach no owner-only route beyond the requirements' "Access rule changes".
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Copy and other small gaps the spec does not cover are listed under Important Assumptions, for the Solution Designer.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 list | Installed applications with their Running state; Not set up rows; nothing to install | Run list squares button `components/mobile/runList/MobileRunList.vue` → `useMobileNavigation.openApplications()` (`?screen=applications`) → `components/mobile/applications/MobileApplicationsScreen.vue`. It shows `applicationStore.fetchApplications(true)` and the retained running feed (`ApplicationRunningChip`). For each app that isn't running, `readApplicationLaunchReadiness` decides whether "Not set up" shows. Rows: `MobileApplicationRow.vue` and `ApplicationIconTile` (row size, `useAvatarObjectUrl`). | Implemented. Loading, empty, error and offline states rendered (VIS-002..005). |
| UC-002 open + kept page | Tap = Enter; the page with its backend and WebSockets; one kept page; ← keeps it | `MobileApplicationHost.vue` + `composables/mobile/useMobileApplicationOpening.ts` (DS-008 closes the other kept pages) → `applicationHostStore.enter` → `ApplicationKeptPage` → `ApplicationSurface` with `presentation="phone"`. The descriptor comes from `fetchApplicationJson` with the phone's Bearer. Server: `application-pages.ts` route mints `phonePassFor`; `NodeAccessGate` passes `applicationPage` only on page routes; `NodeCredentialResolver` turns the pass into a form; `PhoneCredentialVerifier.verifyDevice`; the hook `isPagePathOf`. | Implemented. Server unit tests: resolver, pages, the new `application-page-phone-pass.test.ts`. Not yet run with a real page: API/E2E. |
| UC-003 start on tap | A stopped app starts when opened (DEC-003); Starting…, Couldn't start with Configure and Try again | `useMobileApplicationOpening.open`: readiness read → `enter` (ensure-ready through `authorizedFetch`; phone permitted in `node-route-permissions.ts`) → "Starting {app}…"; a failure → `start_failed`. | Implemented (VIS-009, VIS-011). |
| UC-004 outside link | Confirmation, then the system browser | Event L → `applicationLinksStore.request` (the phone never trusts an application, and never reads link settings) → `MobileApplicationLinkConfirm.vue` (Cancel focused first) → `links.confirm(false)` / `links.cancel()`. | Implemented (VIS-014). The real-app behavior is a residual risk: see Known Risks. |
| UC-005 revoke | Next request refused; the page's sockets close | Revocation → `onClientRevoked` → gate `openSockets.close(phone:<deviceId>)`. Sockets admitted under a pass carry the phone identity from `verifyDevice`. The next pass request gets `DEVICE_REVOKED`. | Implemented. NAS-74 test in `pairing-auth-service.test.ts`. The end-to-end revocation run is left to API/E2E. |
| UC-006 restart / stopped from computer | Restart → "{node} restarted / {app} stopped." with Try again; stop from the computer → "{app} was stopped / Stopped from your computer." | `running-applications-feed.ts` adds `nodeInstanceId`. `runningApplicationsFeed.ts` parser requires it (AR-017). `runningApplicationsStore` keeps `lastNodeInstanceId` and counts `nodeRestarts`; the first frame isn't a restart; `reset` clears it. Two watches in `useMobileApplicationOpening` react: a restart closes the page, and an app in `stoppedApplicationIds` whose kept page is gone shows Stopped. The host retains the feed while the screen is Applications or an app, or while a page is kept. | Implemented (VIS-012, VIS-013). The host's feed-retention test was added, as the review asked. |
| UC-007 owner-only inside app | Passing through: phone → 403 on page computers | Unchanged route permissions; covered by `node-route-permissions.test.ts`. | Passing through. |
| UC-008 desktop | Passing through: owner token isn't a pass | The resolver reads the pass only when the token segment is a valid pass (`readPhonePass`); owner tokens never contain `.`. | Passing through. Desktop specs green. |
| UC-009 runs | Unchanged | — | Passing through. |
| UC-010 reload page | A fresh page of the same running app; no owner route | Host ⋮ menu "Reload page" → `useMobileApplicationOpening.reload` → `applicationHostStore.reloadPage` (client only). | Implemented. Host spec. Not rendered (needs a real page). |
| UC-011 not set up | "Not set up" in the list; the phone or the computer finishes setup | `readApplicationLaunchReadiness` (AR-016: its own reading type and the pure core `buildApplicationLaunchReadinessReading`) + `applicationSetupFixPlace` → `MobileApplicationState`. When the phone can fix it: Configure (blue) and the reason. When the computer must: "Finish setting it up in AutoByteus on your computer." and Try again (reads again; nothing starts). | Implemented (VIS-015, VIS-016). |
| UC-012 configure | Runtime, model, folder, non-secret settings; secrets shown by state only; desktop rules and results | `MobileApplicationConfigure.vue` on `useApplicationLaunchSetup` (extracted from `ApplicationLaunchSetupPanel.vue`, which now uses it too) + `applicationSlotScope.ts` + `MobileApplicationSettingRow.vue`. Server: `saveNonSecretChanges` and `ApplicationSecretOwnerOnlyError` → 403. | Implemented (VIS-017..019). Configuration route, unit and integration tests. |

- Review residuals: AR-016 and AR-017 are implemented as described in SR-014. The `MobileApplicationHost` feed-retention component test was added: the feed stays retained from the list into an app and back, and is released on the run list when nothing is kept.
- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

### CRR-001 Resolution (IR-002)

| Finding | Fix | Where | Check |
| --- | --- | --- | --- |
| CR-001 tests pinned the reversed rules | NAS-09 no longer lists the page WebSockets as refused. NAS-05 now shows the route rule admits a phone credential on the three page WebSockets and the page hook answers a made-up page path 404 `APPLICATION_PAGE_NOT_FOUND` (asserted log lines, token redacted). OA-01 is rewritten to NAS-63 and NAS-75: stop, reload and link settings are refused 403 `NODE_ROUTE_NOT_PERMITTED`; a save that writes or clears a secret, alone or beside a value, is refused 403 `APPLICATION_SECRET_OWNER_ONLY` and changes nothing; then the phone saves a value, saves and resets an execution-resource configuration and starts the app (ensure-ready `ready`), and the key's state stays as it was. New OA-02 (NAS-72, NAS-73, NAS-74, NAS-76) on the built server: the phone's descriptor carries `pp.<deviceId>.<mac>`; the pass alone loads the page document with `Referrer-Policy: no-referrer` and opens the notifications WebSocket; a tampered pass and the pass on another application's path get 401 `NODE_CREDENTIAL_REQUIRED`; the pass beside a header credential gets 401 `NODE_CREDENTIAL_INVALID`; the phone's running feed's first frame carries `nodeInstanceId`; revoking the phone closes the page socket and the feed with 4403 `REMOTE_ACCESS_DEVICE_REVOKED`, and the pass then gets 403. The web probe's feed frame carries `nodeInstanceId`. The test harness's credential attachment (`test-support/node-access/owner-credential-attachment.mjs`) now treats a phone page pass in an application page path as the request's credential, as it already treats `access_token`; otherwise it added the owner's Bearer and made two credential forms. | `autobyteus-server-ts/tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts`, `autobyteus-server-ts/tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts`, `autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs`, `test-support/node-access/owner-credential-attachment.mjs` | IMP-09, IMP-10, IMP-11 |
| CR-002 dead members | Removed `useApplicationLaunchSetup.readiness`, its import, and `launchReadiness` and `savingSlotKeys` from the returned object; both stay internal, feeding `gateState`. The spec's first test now checks the gate built from the views loaded once (two requests). Design note for the Solution Designer: the design spec's interface line (`design-spec.md`, Interface Boundary Mapping: "`useApplicationLaunchSetup(applicationId)`: … `readiness`, `checkAgain()`") names a `readiness` member that nothing reads; the list rows and DS-009 read `readApplicationLaunchReadiness` directly, and Configure uses `notice` and `gateState`. | `autobyteus-web/composables/useApplicationLaunchSetup.ts`, `autobyteus-web/composables/__tests__/useApplicationLaunchSetup.spec.ts` | IMP-12 |
| CR-003 one rule written twice | `applicationSlotScope.ts` exports `applicationAgentBaseline(view)` (the agent's one leaf) and `applicationTeamBaseline(view)` (the root team scope, else the first). `applicationSlotScope` and `ApplicationExecutionResourceSlotEditor.vue` both use them; no other copy of the rule remains in the web (`teamAddress === '/'` appears once). | `autobyteus-web/utils/application/applicationSlotScope.ts`, `autobyteus-web/components/applications/setup/ApplicationExecutionResourceSlotEditor.vue` | IMP-12 |
| CR-004 misplaced comment | `SCREENS_WITHOUT_RUN` moved above `treeRunOf`'s doc comment. | `autobyteus-web/composables/mobile/useMobileSubjectRestore.ts` | IMP-12 |
| CR-005 doc overstated the code | The NA-8 paragraph now says only the page's `ui/` files (document, scripts and assets, and the catalog copies) are sent with `no-referrer` by `sendApplicationUiAsset`, and the backend answers carry no such header. | `autobyteus-server-ts/docs/design/node_access_model.md` | — |

## Key Files Or Areas

- **Server, node access:**
  - `src/node-access/domain/credential-verification.ts`
  - `src/node-access/services/node-credential-resolver.ts`
  - `src/api/security/node-access-gate.ts`
  - `src/api/security/node-route-permissions.ts`
  - `src/api/security/application-page-origin.ts`
  - `src/remote-access/services/paired-device-service.ts` (`findDeviceById`)
  - `src/remote-access/services/phone-credential-verifier.ts` (`verifyDevice`)
  - `src/compositions/node-access-composition.ts`
  - `src/compositions/build-studio-server.ts`
- **Server, page access:**
  - `src/application-platform/page-access/application-page-tokens.ts` (`phonePassFor`, `readPhonePass`, `isPagePathOf`)
  - `src/api/rest/application-pages.ts`
  - `src/api/rest/application-bundles.ts` (`Referrer-Policy: no-referrer`)
  - `src/api/websocket/application-pages.ts`
- **Server, configuration:**
  - `src/application-platform/configuration/application-configuration-service.ts` (`saveNonSecretChanges`)
  - `src/api/rest/application-configuration.ts`
  - `src/api/rest/application-route-error.ts`
  - the runtime contracts and the runtime build
- **Server, running feed:** `src/application-orchestration/services/running-applications-feed.ts`, `src/api/websocket/running-applications.ts`.
- **Server docs:** `docs/design/node_access_model.md`, `docs/modules/applications.md`, root `GLOSSARY.md`.
- **Web, shared owners:**
  - `components/applications/ApplicationSurface.vue`
  - `components/applications/fullMode/ApplicationKeptPage.vue`
  - `components/applications/fullMode/ApplicationFullModeHost.vue`
  - `stores/applicationHostStore.ts`
  - `stores/applicationLinksStore.ts`
  - `stores/runningApplicationsStore.ts`
  - `services/runningApplications/runningApplicationsFeed.ts`
  - `types/runningApplications.ts`
  - `components/applications/ApplicationIconTile.vue`
- **Web, setup:**
  - `composables/useApplicationLaunchSetup.ts` (new)
  - `components/applications/ApplicationLaunchSetupPanel.vue`
  - `utils/application/applicationLaunchReadiness.ts` (new)
  - `utils/application/applicationSlotScope.ts` (new)
  - `components/applications/setup/ApplicationTeamLaunchProfileEditor.vue`
  - `utils/application/applicationSetupGate.ts`
  - `utils/application/applicationLaunchReadinessNotice.ts`
  - `composables/useApplicationConfiguration.ts`
- **Web, phone:**
  - `components/mobile/applications/*` (new): Screen, Row, Host, State, LinkConfirm, Configure, SettingRow
  - `composables/mobile/useMobileApplicationOpening.ts` (new)
  - `composables/mobile/useMobileNavigation.ts`
  - `composables/mobile/useMobileSubjectRestore.ts`
  - `components/mobile/MobilePairedShell.vue`
  - `components/mobile/MobileScreenBar.vue`
  - `components/mobile/runList/MobileRunList.vue`
- **Web, gates removed:**
  - `utils/mobileFeatureGates.ts`
  - `components/mobile/MobileRemoteAccessShell.vue`
  - `composables/useShellPrimaryNavigation.ts`
  - `middleware/mobileFeatureGate.global.ts`: `/applications` now goes to `?screen=applications`.
- **Web, other:** locales en and zh-CN (`applications.ts`); `assets/icons/phone-icon-bundle.json` (+`lock-closed-20-solid`).

## Important Assumptions

These are pieces and choices the design or the UI spec doesn't name. They are for code review to judge; none changes intended behavior.

- **Owners the design didn't name.** `useMobileApplicationOpening` holds the host's opening, state and restart/stop logic, so `MobileApplicationHost.vue` stays a view. `MobileApplicationSettingRow.vue` holds one setting row. `MobileScreenBar` gets a `back` prop so the iPad pane can hide ←. `applicationSlotScope.ts` holds the slot scope helpers, now shared by the desktop team editor and the phone Configure. `useMobileSubjectRestore` excludes the Applications screens, so a reload there never restores a run or sends the user to the list.
- **Native controls.** On/off, choice and multi-choice settings use native checkbox and select controls. The UI spec draws only text, number and secret rows.
- **Not-set-up copy.** The hint shows the desktop gate's `blockingReason`, for example "Your name is required.". The spec says "Fill in {setting} first.". Solution Designer to confirm.
- **Configure states.** Configure's loading and load-error states use the shared busy line and an error line with Retry. The spec doesn't draw them.
- **Try again after a failed start or a not-set-up state.** It reads readiness again before starting, so an app that still isn't set up never starts.
- **A kept page whose application record didn't load** (a GraphQL failure) now reports a failed launch with the reason: "Couldn't open {app}" with Try again, which loads the record again. Before, the phone stayed at "Opening…" for good. Found in the rendered check; `ApplicationKeptPage.spec.ts` covers it. On the desktop nothing listens for `launch-state` from the kept page in the window presentation, so its behavior is unchanged.

## Known Risks

- **AC-007 links in the real apps.** If WKWebView (iOS) does not pass the frame's user activation up, every link is refused with `no_activation`. That goes back to the Solution Designer. On Android, check that `window.open` from the confirmed link reaches the system browser.
- **Nothing checked on a real system yet.** This round used no real node, no real phone, no real application page and no iPad split. The open state, the ⋮ menu and Reload page are covered by component tests only.
- **The production phone bundle.** A Nuxt auto-import gotcha was found and fixed during the rendered check. A shorthand property `{ actions }` inside an arrow function whose parameter was named `actions` made unimport inject `import { actions } from stores/semanticMemoryFolderStore`, which crashed at runtime in dev. The parameter is now `buttons`. The unit tests didn't catch it because vitest doesn't run that transform. API/E2E's phone bundle probe (`test:e2e:mobile-shell`) should confirm the built bundle loads the Applications screens.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: feature.
- Reviewed root-cause classification: server, No Design Issue Found plus the Missing Invariant "phones never write secrets". Web, an Ownership Overlap risk avoided by extracting the setup sequence.
- Reviewed refactor decision: `Refactor Needed Now`: extract `useApplicationLaunchSetup`.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes:
  - The setup sequence moved into `useApplicationLaunchSetup`. The desktop panel uses it with unchanged behavior: the `ApplicationLaunchSetupPanel` specs are green in the full suite.
  - The invariant is enforced in `ApplicationConfigurationService.saveNonSecretChanges` and covered by unit and integration tests.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. Removed: the `applicationIframe` gate and all its readers, `ApplicationSurface`'s mobile-unavailable branch and its locale keys, the mobile Applications gate in primary navigation, the dead `slotReadinessByKey` gate input, and `followTeamModelChange`, replaced by the shared slot-scope helpers.
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (IR-002 also removed `useApplicationLaunchSetup`'s unread `readiness`, `launchReadiness` and `savingSlotKeys` members, CR-002)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`. `ApplicationLaunchReadinessReading` is its own type (AR-016). The phone's state view is a closed union.
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: None
- Changed source implementation files stayed within size guardrails: `Yes`.
  - Largest changed sources: `build-studio-server.ts` 408, `build-application-platform-runtime.ts` 378, `applicationHostStore.ts` 364, `ApplicationSurface.vue` 334 (effective non-empty lines).
  - Largest delta: under 60 changed lines per file.
  - New files are all at most 237 lines.
- Notes: the untracked SDK and app `dist/` folders come from `prepare:source` and are not part of the change.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: `design-spec.md` "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`. The pass and the instance ID are process-scoped, and no stored record changed.
- Direct-use evidence or discard/rebuild result: N/A
- Migration implementation: N/A
- Deviation: None

## Environment Or Dependency Notes

- macOS (Darwin 25.5.0), Node via pnpm. `pnpm install --frozen-lockfile`, `prepare:source`, `nuxi prepare` and `test:integration:prepare` all exited 0.
- No provider keys used. No real node, phone or founder data touched.
- TESTING.md load rule: some heavy runs started above load 20 (the first web suite at 30, server unit at 23, server integration at 46). The machine was shared and the runs passed. Recorded here as a deviation from the rule.

## Checks Run

IMP-01..IMP-08 ran on the working tree over `origin/personal@0444abdec0` that was committed unchanged as the IR-001 commit `fd8707c8c4`. IMP-09..IMP-14 ran on the IR-002 working tree, committed unchanged as the IR-002 commit on `codex/autobyteus-781-applications-on-phone` (the commit after `1406aa6120`). Evidence: `tickets/in-progress/autobyteus-781-applications-on-phone/evidence/implementation/`.

What IR-002 reached, and what stands:
- **Server source:** unchanged by IR-002; only its e2e tests, the shared test harness file `test-support/node-access/owner-credential-attachment.mjs` and one doc paragraph changed. IMP-03 and IMP-04 stand. The attachment change only affects loopback requests whose path holds `/application-pages/<id>/pp.`, which no unit or integration test sends; the two e2e files that send them ran (IMP-09, IMP-10). IMP-01 was rerun as IMP-14 because the e2e test files are typechecked.
- **Web:** IR-002 changed `useApplicationLaunchSetup.ts` and its spec, `applicationSlotScope.ts`, `ApplicationExecutionResourceSlotEditor.vue` and `useMobileSubjectRestore.ts`. The specs of every folder that holds or imports them reran (IMP-12), and the web typecheck reran (IMP-13). IMP-05's full run stands for the rest; IMP-06..IMP-08 are untouched (no icon, locale or rendered change).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `autobyteus-server-ts: pnpm typecheck` | IR-001 tree | macOS, Node | whole server | all | Pass | `server-typecheck.log` | 0 production errors; test-file errors 869 in 283 files, equal to the base |
| IMP-02 | `autobyteus-web: pnpm typecheck` | IR-001 tree (final) | macOS, Node | whole web | all | Pass | `web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-03 | `autobyteus-server-ts: pnpm test:unit` | IR-001 tree | macOS, Node | server units incl. resolver, gate, permissions, pages, phone pass, configuration, feed, websocket, pairing | AC-003, AC-004, AC-005, AC-011 | Pass | `server-test-unit.log` | `Test Files 1213 passed (5 skipped)`; `Tests 10299 passed (9 skipped)` |
| IMP-04 | `autobyteus-server-ts: pnpm test:integration:prepare && pnpm test:integration` | IR-001 tree | macOS, Node, local SQLite | server integration incl. configuration service | AC-011 | Pass | `server-integration-prepare.log`, `server-test-integration.log` | `102 passed (21 skipped)` files; `600 passed (72 skipped)` tests |
| IMP-05 | `autobyteus-web: pnpm test:nuxt run --maxWorkers=2` | IR-001 tree (final) | macOS, Node, happy-dom | whole web suite incl. phone Applications, navigation, stores, setup, surface, kept page | AC-001, AC-006, AC-008..AC-011 (unit level) | Pass | `web-test-nuxt.log` | `Test Files  874 passed | 1 skipped (875)`; `Tests  6908 passed | 3 skipped (6911)` (load 10 at start) |
| IMP-06 | `pnpm icons:build` then `pnpm icons:check` (web) | IR-001 tree | macOS | `assets/icons/phone-icon-bundle.json` | — | Pass | `icons-build.log`, `icons-check.log` | 179 icons; "the bundle is current" |
| IMP-07 | `pnpm guard:web-boundary`, `pnpm guard:localization-boundary`, `pnpm audit:localization-literals` (web) | IR-001 tree | macOS | web imports, locale use, literals | — | Pass | `guard-web-boundary.log`, `guard-localization-boundary.log`, `audit-localization-literals.log` | "Passed"; "Passed with zero unresolved findings" |
| IMP-09 | `autobyteus-server-ts: pnpm exec vitest run tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts --no-watch --maxWorkers=1` (CR-001) | IR-002 tree | macOS, Node, in-process studio server | gate, route permissions, page hook, refusal logging | AC-004, AC-005 (NAS-05, NAS-09, NAS-29, NAS-10) | Pass | `server-e2e-phone-routes.log` | `Tests  11 passed (11)` (CRR-001 saw 2 failed, 9 passed) |
| IMP-10 | `pnpm -C autobyteus-server-ts build`, then `env -i PATH="$PATH" HOME="<fresh temp>" TMPDIR="$TMPDIR" APPLICATION_OWNER_ACTIONS_EVIDENCE_DIR=<evidence>/oa-receipt pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts --no-watch` (CR-001) | IR-002 tree | macOS, built `dist/app.js` as a child process, test-owned runtime root, configuration fixture package; no model, no key | phone permissions, secret refusal, page pass on assets and WebSocket, running feed, revocation | AC-003, AC-004, AC-005, AC-011 (NAS-63, NAS-72..NAS-76) | Pass | `server-build.log`, `server-e2e-owner-actions.log`, `oa-receipt/owner-actions-and-link-trust-receipt.json` | `Tests  5 passed (5)`; receipt `OA-02.passRefusals` 401 REQUIRED, REQUIRED, INVALID; `OA-02.revocationCloses` 4403 `REMOTE_ACCESS_DEVICE_REVOKED` for page and feed |
| IMP-11 | `node --check autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs` (CR-001; the probe itself is API/E2E's and needs its browser setup) | IR-002 tree | macOS, Node | the probe's feed frame | — | Pass | — (command output `probe-syntax-ok`) | syntax only; frame now has `nodeInstanceId: 'probe-node'` |
| IMP-12 | `autobyteus-web: NUXT_TEST=true pnpm exec vitest run composables/__tests__/useApplicationLaunchSetup.spec.ts utils/application components/applications components/mobile composables/mobile --maxWorkers=2` (CR-002..CR-004) | IR-002 tree | macOS, Node, happy-dom; load 62 at start (over the rule; the machine was shared) | setup composable, slot scope, slot editor, desktop setup panel and team editor, every phone component and composable | AC-010, AC-011 (unit level) | Pass | `web-ir002-targeted.log` | `Test Files  68 passed (68)`; `Tests  616 passed (616)` |
| IMP-13 | `autobyteus-web: pnpm typecheck` | IR-002 tree | macOS, Node | whole web | all | Pass | `web-typecheck-ir002.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` (load 19 at start) |
| IMP-14 | `autobyteus-server-ts: pnpm typecheck` | IR-002 tree | macOS, Node | whole server incl. the changed e2e tests | all | Pass | `server-typecheck-ir002.log` | `[typecheck] production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`; `[typecheck] PASS` |
| IMP-08 | Rendered self-check: `node evidence/implementation/preview/phone-preview.mjs autobyteus-web`. Installs a preview page under `pages/` for the run only, starts `nuxi dev`, fakes the node's REST in Playwright (Chrome), and screenshots 15 states at 390×844, DPR 2 | IR-001 tree (final) | macOS, Chrome headless, Nuxt dev | phone Applications screens over the real stores | UC-001, UC-003, UC-006, UC-011, UC-012 visuals | Pass (inspected) | `preview/shots/*.png`, `preview/phone-preview-results.json`, `preview/nuxt.log` | 15 cases; console errors are only refused connections to the absent node and GraphQL fetch failures, plus the intentional 409 |

- Earlier run, superseded by IMP-05: the first full web run had 3 failures in 2 files: the capabilities spec still expected Applications hidden on mobile, and the icon bundle wasn't rebuilt. Both were fixed (`web-rerun-failed.log`: 2 files, 6 tests passed) before the final full run.
- Base merged this round: `No`
- Not run, and why:
  - The phone bundle probe `test:e2e:mobile-shell` (MSP-781-*): API/E2E's.
  - The other server E2E suites (only the two files CRR-001 named ran, IMP-09 and IMP-10), and the phone-app runs for AC-002, AC-003 and AC-004: API/E2E.
  - The iOS Simulator and Android emulator runs (AC-002, AC-006..AC-011, and AC-007 links): API/E2E, isolated nodes only.
  - The iPad split layout: no iPad surface in the preview.
  - A real application page: the open state, the ⋮ menu, Reload page, and the link sheet over a live page.

## Frontend Rendered-Result Check (When Applicable)

- **Affected surfaces / journeys:**
  - the run list's Applications button
  - the Applications list: loading, empty, error/offline
  - the application host: Opening, Starting, Couldn't open, Couldn't start, Not set up (phone fix and computer fix), Restarted, Stopped, the link sheet
  - Configure: plain, with the readiness notice, and with keys unavailable
- **References:** the UI/UX spec `ui-ux-spec.md`: UXJ-001..008, VIS states, TR rows.
- **Design system and adjacent surfaces reviewed:**
  - `MobileScreenBar`, `MobileChoiceSheet`, `MobileRuntimeModelRows`, the run list
  - `ApplicationRunningChip`, `ApplicationIconTile`
  - the desktop setup panel and its readiness notice
- **Surface used:** Nuxt dev with a temporary preview page and faked REST (IMP-08). TESTING.md names no phone preview surface for application pages.
- **States inspected:** VIS-002, 003, 004, 005, 009, 010, 011, 012, 013, 014, 015, 016, 017, 018, 019 at 390×844. The checks covered hierarchy, spacing, chip copy, button order and emphasis (Configure blue when not set up), secret rows showing state only with a lock, and the disabled Save. Interactions are covered by the component specs: Escape closes ⋮, Cancel takes focus first in the link sheet, back navigation.
- **Issues found and corrected:**
  - The `actions` auto-import crash: the preview failed to load at all.
  - Couldn't open: a page whose application record failed to load stayed at "Opening…" for good. Now "Couldn't open {app}" with Try again (`ApplicationKeptPage.vue`).
  - A preview-data error that made "not set up on computer" show Starting. The fix was in the preview data, not the product.
- **Remaining unverified:**
  - The open page and the ⋮ menu with Reload, which need a real page.
  - The iPad split pane.
  - Model choices with a real model catalog: the preview shows "Couldn't load the models. Retry".
  - The zh-CN rendering.
  - Real-device safe areas and keyboard.

## Downstream Coverage Hints / Suggested Scenarios

- **Pass scope (AC-004):** A's pass on B's page path → 401 `NODE_CREDENTIAL_REQUIRED`. No pass → 401. The pass on a non-page route is not a credential. Restart the node → the old pass is dead.
- **Revocation (AC-003):** revoke the phone while an app is open. The page WebSocket and the notifications socket close with the revocation code, and the next asset request gets `DEVICE_REVOKED`.
- **Secrets:** a phone PUT of configuration with `SET_SECRET` or `CLEAR` on a secret → 403 `APPLICATION_SECRET_OWNER_ONLY`, and nothing is saved, including the non-secret changes in the same request.
- **Restart (UC-006):** restart the node with an app open on the phone. Expect "{node} restarted / {app} stopped." even when recovery restarts the app. A plain network drop gives no restart state.
- **Stopped (AC-009):** stop from the desktop → "{app} was stopped". Try again starts a fresh page.
- **Not set up (AC-010):** (i) a missing model → the phone's Configure → Save → the app starts. (ii) A missing key → the computer sentence; Try again doesn't start it.
- **Links (AC-007):** run in both real apps. A refusal with `no_activation` goes to the Solution Designer.
- **Phone bundle:** the built phone bundle opens Applications without a module error (see Known Risks).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The phone probes MSP-781-* and `test:e2e:mobile-shell`, on the iOS Simulator and the Android emulator with isolated nodes only. Never the founder's live nodes, paired phone or data.
- The pass, revocation and the secret refusal now have built-server coverage (OA-01, OA-02, IMP-10); what remains is the same from the real phone apps, with a real application page and its live WebSockets.
- AC-001..AC-011 end to end, including AC-007 in both real apps and AC-011's next run using the new choice.
- Real provider keys only through `AUTOBYTEUS_TEST_VAULT`, and only if a run needs them.
