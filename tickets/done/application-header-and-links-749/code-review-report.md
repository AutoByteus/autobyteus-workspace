# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review` (rounds 1–2); `API/E2E Failure-Origin Review` (CRR-003)
- Coverage Investigation / Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md` at `6d53e6e6a0` (branch `codex/autobyteus-749-api-e2e-r1`)
- Relevant API/E2E Revision IDs: API-REV-001; round 2 at `52d713ada3`, W-03 (`evidence/api-e2e/round-2/W-03/test-unit.log`, `afb-003-failure-excerpt.log`)
- Failing Scenario IDs: HL-09 (AC-006 last step; REQ-001 "side panels … stay as in 732")
- Exact Failing Commands / Execution Mode: API-10 browser probe (`evidence/api-e2e/round-1/API-10/run`, `continue`), isolated check `API-10/focus-check` (Chromium 145.0.7632.6)
- Failure Evidence Paths: `evidence/api-e2e/round-1/API-10/continue/result.json` (`focusAfterToggle: BODY`), `API-10/focus-check/result.json` (`focusWhileDisabled: BODY, focusAfterSave: BODY, escapesReachingPanel: 0`)
- Requirements Doc Reviewed As Context: `tickets/in-progress/application-header-and-links-749/requirements-doc.md` (REQ-001…REQ-008, AC-001…AC-007, DEC-001…DEC-004)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as the design cites it)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001…SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (Link Opening Rules, Owner-Only Application Actions, L, L-IPC, T, T-API, DS-001…DS-003, file map, removal plan)
- Supplemental Task Artifacts Reviewed As Context: `evidence/premise6/README.md` (P6), the Product specs cited in the design (VIS-001…VIS-030) as referenced
- Relevant Solution Revision IDs: SR-001…SR-009
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-004, ARCH-REV-005 (Pass)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001…IR-004; Relevant Solution Revision: SR-010; Architecture review: ARCH-REV-006 (Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`: Implementation Review, round 4 (IR-004, SR-010). CRR-005 was the failure-origin review of W-03.
- Round 4 scope: `Targeted Delta Review` of `0f7cb6daf4..56effce537`. It covers CR-004's files only: the catalog transition service, the link-trust service's comments, the runtime wiring, the reverted command service / packages composition / `build-studio-server.ts` / `hostManagement` contract, the transition, package and AFB tests, and one docs line. All are within the scope ARCH-REV-006 approved.
- Current Review Round: 3 (source review). Rounds 1–2 were source reviews; CRR-003 was the failure-origin review after API/E2E round 1.
- Round 3 scope: `Targeted Delta Review` of `cc8e571e53..857cece85c`: `ApplicationLinksSection.vue` (+9/−3) and its case in `ApplicationLinkConfirm.spec.ts` (+39). Only CR-003's file changed.
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the delta `9d52ff56d5..e6c941f45a` touches only the files of CR-001 and CR-002: `ApplicationLinkConfirm.vue` (+19), `applicationHostStore.ts` (+5), `applicationLinksStore.ts` (±2), and the box spec (+44). No spine, shared interface, server, SDK, contract or Electron file changed. Round 1's evidence for everything else carries forward.
- Trigger: implementation engineer, IR-002 (Local Fix for CRR-001)
- Prior Review Round Reviewed: 1 (CRR-001, Fail — Local Fix)
- Latest Authoritative Round: 2
- Branch / base / head: `codex/autobyteus-749-application-header-and-links`, base `032c69e8e1`, head `16e0e802d5` (fix `e6c941f45a`; round 1 head `9d52ff56d5`)

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High` (a new iframe contract event, a new main-process IPC channel that opens URLs, a new owner-only route policy)
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; confirmed.

## Review Scope

- Changed implementation and behavior reviewed: the whole source diff `032c69e8e1..9d52ff56d5`, outside the ticket folder (≈2,785 diff lines):
  - SDK router and startup;
  - contract event L;
  - server T, T-API, forgetting on removal, owner-only actions;
  - web controls menu, rows, strip, Full screen, opener, links store, box, Links section, iframe host and surface;
  - Electron L-IPC and preload;
  - localization;
  - docs.
- Files / areas reviewed: all source files in the diff; the changed tests were read where they back a claim (owner-actions route test, box spec, opener spec list).
- Explicit exclusions: none of the release work (out of scope here). The checks IMP-01…IMP-11 are reused from the handoff and not rerun; the code they exercise has not changed since.

## Upstream Behavior And Production-Path Basis Confirmation

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001…003 (header, controls, Full screen; REQ-001…REQ-003) | Confirmed | Bar and floating control removed. `ApplicationControlsMenu` (row, strip) → `useApplicationControls.run` → `applicationHostStore` (`openSidePanel`, `reloadPage`, `requestStop`, `enterFullScreen`). `applicationFullScreen` uses `documentElement` only. `fullscreenchange` → store → presentation. Focus goes back to the `[data-full-screen-return]` trigger that is on screen. | — |
| BEH-004 (refusals, box, quiet, visit; REQ-004, REQ-006) | Confirmed (round 2: CR-001, CR-002 resolved) | `applicationExternalLinkOpener` refusal order matches the Link Opening Rules. Checks run again after the trust lookup. The activation is consumed before L-IPC. | The visit does not end on "enter it again" (CR-001). A held Space key from before the box can press Open (CR-002). |
| BEH-005 (links reach the browser; REQ-005) | Confirmed | SDK router (`composedPath`, skips `download` links, non-web links, in-page links and `defaultPrevented` events) → `preventDefault` → L → `ApplicationIframeHost` (source, `"null"` origin, channel, version, IDs) → `ApplicationSurface` (bootstrapped) → links store → desktop `openApplicationLink` → main re-checks the scheme → `shell.openExternal`, logging no URL. In a browser it is `window.open(…,'noopener,noreferrer')`. | — |
| BEH-006/007 (link trust T; REQ-007) | Confirmed | A table in the global DB. GET/PUT `link-settings` with a strict body. 404 for an unknown app, via the "was not found" mapping. Removal forgets the trust in `finalizeAfterCommit` with the catalog transition's `goneApplicationIds`. | — |
| BEH-008 (owner-only actions; REQ-008) | Confirmed | `OWNER_APPLICATION_ACTIONS` is keyed on the registered route pattern (`request.route`) and the method. The test registers the real routes under `/rest` behind the real gate: 8 owner actions refused to a phone, 5 reads and `selection-preview` open. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | Link Opening Rules "two Cancels… The visit ends when the user leaves the app or enters it again" | User | Owner | Cancels two boxes, then wants a link from the same app; follows the rule's way back by entering the app again (its running row, the card's Enter) | Running row / Enter while the app is shown | Explicit Edge | row click → `useApplicationEntry.enterApplication` → `host.enter` (ends Full screen: 732's "Enter again") → same `shownApplicationId` → `endVisit` not called | A new visit: requests get a box again | design-spec "A page cannot keep the box up" | Supported Explicit Edge Scenario | Use |
| S-02 | SR-008 / AR-006 "ignores a key whose keydown began before the box was shown" | User + misbehaving page | Owner using a page that has them hold a key | The user holds Space in the page (a game, a "hold to …" control). The page posts L. The box appears with Open focused, and the user releases Space after 500 ms. | Box keyboard | Explicit Edge (the design's own threat model) | Space keydown in the iframe → L (activation present) → box, focus on Open → auto-repeat keydowns on Open → keyup → native button click → `open()` → `confirm` (guard passed) → opens | Open ignores the key | design-spec AR-006 paragraph; probe below | Supported Explicit Edge Scenario | Use |
| S-03 | Reuse row "rate limit 1 per second" | Contract | — | A trusted app's requests at more than 1/s | — | — | Every open needs its own fresh activation (consumed per open); the detailed Link Opening Rules list no per-second refusal | — | design-spec Link Opening Rules vs. Reuse table | Technically Possible but Unsupported | Reject (see C-03) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `endVisit` runs only when `shownApplicationId` changes; entering the shown app again keeps the Cancel count | S-01 | The user enters the app again, as the rule says | Requests stay refused silently, with no box and nothing opening, until the user leaves the app | `applicationLinksStore.ts` `watch(() => host.shownApplicationId, …)`; `useApplicationEntry` calls `host.enter` for the shown app; handoff assumption "the Cancel count is kept then" | Promote → CR-001 | This ticket | A few lines: end the visit on `host.enter` as well |
| C-02 | The box handles Enter `repeat`, but not Space: the focused Open button's native activation (keydown sets active, keyup clicks) fires on a key whose keydown began before the box | S-02 | The user holds Space from before the box | It opens the link, past the design's guard | Probe `evidence/code-review/held-space-probe.mjs` (headless Chromium, playwright-core 1.58.2): a box mimicking `ApplicationLinkConfirm`'s handler, Space down before the box, auto-repeat for ~800 ms, keyup → `{"clicks":1}` after the 500 ms guard | Promote → CR-002 | This ticket | Ignore Space (and any key) whose first keydown was not seen by the box, e.g. `preventDefault` on repeat keydowns of Space, or track keydowns seen since `shownAt` |
| C-03 | No 1/s rate limit | S-03 | — | For a trusted app, one open needs one click (activation consumed); for an app that asks, each Open is the user's own click | design-spec Link Opening Rules; handoff assumption | Reject | — | The detailed rules supersede the reuse row. I note the stale row for the Solution Designer as a design-text cleanup; it is not a finding. |
| C-04 | Trust is forgotten only on removal, not when an update drops an app | — | An update drops an app; later an update re-adds the same ID | Trusted again | Design: "removeApplicationPackage calls forgetApplications" | Reject | — | Matches the approved design; the scenario is contrived |
| C-05 | The menu's `host.setControlsMenuOpen` is shared by two menu instances | DS-001 | Opening one menu closes the other (pointerdown outside); the unmount resets it | — | `ApplicationControlsMenu.vue` | Reject | — | No reachable stale `true` |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment preserved | Pass | Each change sits in the owner the design names | — |
| Matches behavior-defining supplemental artifacts | Pass | Round 2: the visit ends on every `host.enter` and on a change of the shown app; the box ignores keys whose first keydown it did not see | — |
| Data-flow spine clarity and preservation | Pass | DS-001…003 trace as designed (see the basis table) | — |
| Ownership boundary preservation | Pass | The opener is pure; window facts are in `applicationLinksStore`; the host store owns the panel, Stop, menu-open and Full screen; the trust service owns T | — |
| Off-spine concern clarity | Pass | Logging without URLs; the Esc note is its own component | — |
| Existing capability reuse | Pass | `externalLinkIpc` extended (moved to `electron/links/`); the Stop dialog and panels reused through the store; `sendApplicationRouteError` reused | — |
| Reusable owned structures | Pass | `ITEMS_BY_STATUS`, one rule for both menus | — |
| Shared-structure tightness | Pass | `ApplicationOpenLinkPayload` is strict (`hasOnlyKeys`); `ApplicationLinkSettings` is one field | — |
| Repeated coordination ownership | Pass | `useApplicationControls` / `useApplicationControlStatus` | — |
| Empty indirection check | Pass — deviation recorded, reason holds | `applicationLinksStore` is not in the file map, but it holds real window facts and the box state; the opener stays testable | — |
| SoC and file responsibility | Pass | — | — |
| Ownership-driven dependencies | Pass | The packages composition takes `hostManagement` (catalog transition plus link trust), a narrow `Pick` | — |
| Visible dependencies (CP16) | Pass | The opener's dependencies are passed in; `linkTrust` is a required constructor dependency | — |
| Authoritative Boundary Rule | Pass | REST goes through `ApplicationLinkSettingsRestContract`; package removal through `forgetApplications` only | — |
| File placement | Pass | `electron/links/`, `utils/application/`, `fullMode/`, `setup/` | — |
| Flat-vs-over-split | Pass | — | — |
| Interface clarity | Pass | `request` / `confirm` / `cancel` / `endVisit`; T-API one field | — |
| Naming | Pass | — | — |
| No unjustified duplication | Pass | `webUrlOf` exists in the SDK and the web opener (separate packages, 6 lines) | — |
| Patch-on-patch control | Pass | — | — |
| Dead code removed | Pass | Bar, floating control, `setFullScreen`, and the `backToAutoByteus`, `menu`, `menuAria`, `exitFullScreen` strings are gone (repo grep: 0) | — |
| Test scenarios requirement-aligned | Pass | Owner-actions test uses the real routes and gate. Round 2 adds CR-001 and CR-002 cases to the box spec; both fail against the round-1 source (`IMP-12-before-fix.log`: 2 failed) | — |
| Test fixtures / structure | Pass | `fullScreenDouble.ts` shared | — |
| No stale tests | Pass | — | — |
| API/E2E readiness | Pass | Round 2 | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `server/compositions/build-studio-server.ts` | 500 | 500 | Pass (not grown) | — | Pass | Pass | — | — |
| `web/components/applications/ApplicationLaunchSetupPanel.vue` | 463 | 465 | Pass | — | Pass | Pass | — | — |
| `web/stores/applicationHostStore.ts` | 332 | 376 | Pass | — | Pass | Pass | — | — |
| `web/components/layout/LeftSidebarStrip.vue` | 198 | 236 | Pass | — | Pass | Pass | — | — |
| `web/components/applications/ApplicationSurface.vue` | 323 | 332 | Pass | — | Pass | Pass | — | — |
| `server/.../build-application-platform-runtime.ts` | 372 | 383 | Pass | — | Pass | Pass | — | — |
| New files (opener 154, controls menu 168, box 153, SDK router 133, others smaller) | — | ≤168 | Pass | — | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | Event L is additive in contract "4", which the design approved |
| No legacy old-behavior retention | Pass | The bar and floating control are removed, not hidden |
| Dead code removed | Pass | — |
| Persisted-data transition followed | Pass | New empty table T, `CREATE TABLE IF NOT EXISTS`, no migration (design: Not Affected) |
| No dual reads/writes | Pass | — |
| Transition mechanics match | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

Updated, per the handoff:

- `docs/custom-application-development.md` (Links to outside sites);
- `autobyteus-web/docs/{applications, application-bundle-iframe-contract, electron_packaging}.md`;
- `GLOSSARY.md`.

A repo grep for the removed bar's words ("Back to AutoByteus", "Exit full screen", `ApplicationFullModeBar`) outside the ticket folders finds nothing. The docs need no change for CR-001 or CR-002.

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| A-14 / P6 (a denied `window.open('about:blank')` consumes activation in the desktop) | Confirmed | The main window's `setWindowOpenHandler` denies every open (`workspace-shell-window.ts:57`). P6's CDP caveat is recorded; native input keeps the activation consumed. |
| A-02 (Esc leaves Full screen in Electron and in a browser) | Confirmed | Not re-measured; the store follows `fullscreenchange` |

### CR-002 premise — the focused Open button's native Space activation

Chromium's button sets itself active on a Space keydown and clicks on the keyup while active. Auto-repeat keydowns delivered to the newly focused button are enough to make it active. The probe (`evidence/code-review/held-space-probe.mjs`, output `held-space-probe.out`) reproduces this with the box's handler copied: `{"clicks":1,"early":0}`, a click accepted after the 500 ms guard.

## Review Scorecard (Mandatory)

| Priority | Category | Score | Why This Score | What Is Weak | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | DS-001…003 are traceable end to end and match the design | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.4 | Pure opener, a store for window facts, the service owns T, the host store owns its panels | `applicationLinksStore` is outside the file map (reason holds) | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | Strict L payload, a one-field T-API, method-aware permissions | — | — |
| 4 | Separation of Concerns and File Placement | 9.4 | Good placement; Electron links moved to `links/` | — | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.3 | Tight shapes | A small `webUrlOf` duplicate across packages | — |
| 6 | Naming Quality and Local Readability | 9.3 | Clear names and comments | `LeftSidebarStrip` template indentation inside the new `<template v-for>` | — |
| 7 | API/E2E Readiness | 9.3 | Tests and probes broad; the round-2 guards have specs and a probe | The HL-05…12 browser run and the packaged desktop probe remain for API/E2E | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.3 | Refusal order, re-check after the lookup, consumption order and scheme re-check are right; round 2 closes the visit and held-key gaps | — | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.5 | Bar removed outright | — | — |
| 10 | Cleanup Completeness | 9.4 | Strings, components and `setFullScreen` gone | — | — |

## Findings

No open findings. Both round-1 findings are resolved; the detail is in CRR-002.

### CR-001 — The link visit does not end when the user enters the shown app again (Low): Resolved

- `applicationHostStore.visit` goes up on every `enter`, the shown app included, and on every change of the shown app.
- `applicationLinksStore` ends the opener's visit on `host.visit`.
- Entering a different app bumps the counter twice (`enter`, then `setShownApplication`). This is harmless: `endVisit` is idempotent.
- The box is modal, so a row cannot be clicked while a box is open.
- Spec: "CR-001: after two Cancels, entering the shown app again starts a new visit and the box can ask again". It fails against the round-1 source.

### CR-002 — A Space key held from before the box can press Open (Medium): Resolved

- `ApplicationLinkConfirm` keeps the keys whose first, non-repeat keydown reached the box, and clears them for each new box.
- For any other key, it prevents the repeat keydowns and the keyup and ignores them. A prevented keydown skips the button's default handler, so the button never goes active, and a prevented keyup never clicks it.
- A key pressed in the box keeps its default behavior.
- Spec: "CR-002: a Space held from before the box never presses Open…". It fails against the round-1 source.
- Probe (`evidence/crr-001/held-space-fixed-probe.out`, headless Chromium, fixed handler copied in):
  - held from before: 0 clicks;
  - pressed in the box after the guard: 1 click.

### CR-003: the Links switch drops keyboard focus while it saves, so Esc no longer closes the Configure panel (Medium, found by API/E2E HL-09)

- Basis: AC-006's last step (turning "Ask before opening" back on in Configure). REQ-001: the side panels "stay as in 732", and Esc closes them. This is a supported normal scenario: an owner using the keyboard in the Configure panel.
- What happens:
  - `ApplicationLinksSection.vue` binds `:disabled="saving"` on the switch, which has focus while the user toggles it.
  - Chromium moves focus off a focused control that becomes disabled, to `BODY`. Focus stays there after the save.
  - The panel's `@keydown.esc` on its `<aside>` (`ApplicationFullModeHost.vue`) never receives the key.
- Evidence:
  - The source at `6d53e6e6a0` is unchanged from the reviewed head (`:disabled="saving"`, line 17).
  - API/E2E `API-10/continue/result.json`: `focusAfterToggle: BODY`.
  - The isolated check `API-10/focus-check/result.json` (Chromium 145): `focusWhileDisabled: BODY`, `focusAfterSave: BODY`, `escapesReachingPanel: 0`.
  - The Product spec (application-link-confirmation-749 `ui-ux-spec.md`, switch: "applying at once") does not ask for the switch to be disabled while it saves. The `disabled` is an implementation choice.
- Why rounds 1–2 missed it: I checked the switch's state handling, not what `disabled` does to focus.
- Required action:
  - Keep the switch focusable while it saves: for example `aria-disabled="true"` while saving, with clicks ignored while saving, instead of `disabled`.
  - Add a component test: focus stays on the switch through a save, and Esc still reaches the panel.
- Classification: `Local Fix` (implementation). It is in this ticket; no design or requirement change.
- **Resolved (CRR-004, IR-003, `857cece85c`).**
  - While saving, the switch has `aria-disabled="true"` instead of `disabled`, with `aria-disabled:cursor-wait` (Tailwind 3.4.5).
  - `toggle` returns early while saving.
  - Evidence:
    - The spec case (in an aside that closes on Esc: focus kept through a held save, a second press sends nothing, Esc reaches the aside) fails on the old component (`IMP-15-before-fix.log`).
    - The Chromium check `evidence/crr-003/switch-focus-probe.out`:
      - `disabled`: focus goes to BODY, and 0 Esc presses reach the panel;
      - `aria-disabled`: focus stays on the switch, 1 Esc reaches the panel, and 2 presses make 1 save.

### CR-004: link-trust forgetting is placed against the AFB-003 owner direction (High, found by API/E2E W-03)

- Basis:
  - The engineering contract AFB-003, enforced by `tests/architecture/application-framework-boundaries.test.ts` ("keeps the complete current TS/JS/Vue tree inside AFB-001 through AFB-005").
  - Code in `src/application-packages` may reach `application-orchestration` only through `isPackageCatalogTransitionImport`: the command service → `application-catalog-transition-service.ts`.
- Evidence:
  - `pnpm -C autobyteus-server-ts test:unit` at `52d713ada3`: 1 failed / 10043 passed.
  - Violation: `[AFB-003] importer=…/application-package-command-service.ts:25:50 subject=…/application-link-trust-service.js reason=OUTWARD_OWNER_IMPORT`.
  - The import (`import type { ApplicationLinkTrustService }` and the `linkTrust` dependency) comes from `1619dc6c7c`. The base passes.
- Origin:
  - The approved design places it there. design-spec, SR-007, "Link trust, server": "`ApplicationPackageCommandService.removeApplicationPackage` calls `forgetApplications` … in `finalizeAfterCommit`". The file table lists the command service as "Modify — Forget trust on removal".
  - The implementation follows the design, so this is not a Local Fix. Moving the owner, or changing the rule, changes the design's ownership decision.
  - DESIGN.md does not state AFB-003. The rule lives only in the architecture test.
- Relevant existing structure, for the Solution Designer:
  - `ApplicationCatalogTransitionService` already cleans up after gone applications itself. It calls `configuration.removeSecretsOfGoneApplications(committedPlan.goneApplicationIds)` after the commit, for every catalog mutation, and that call "never throws, so it runs before the finalizer".
  - API/E2E's option (a), where the transition owner forgets link trust through a narrow `Pick<ApplicationLinkTrustService, "forgetApplications">` dependency, follows that precedent.
  - Option (a) would also:
    - remove the command service's `linkTrust` dependency, the `finalizeAfterCommit` `committed` parameter added for it, and the `hostManagement` input of the packages composition (watch `build-studio-server.ts`, which is at 500 lines);
    - forget trust whenever a committed catalog change drops an app, not only on removal. That is a small change to REQ-007's wording, and it closes C-04.
  - Option (b), a second named seam in AFB-003, changes a standing rule and its fixture.
  - Either way, the design should also decide whether a forget failure may throw after the commit.
- Why my rounds 1–3 missed it: I checked the dependency direction against the design, not against the repository's architecture tests. The implementation's checks did not run the whole server unit suite either (IR-001/002).
- Classification: `Design Impact` → `/solution_designer`.
- **Resolved (CRR-006, SR-010 / ARCH-REV-006 / IR-004, `56effce537`).**
  - `ApplicationCatalogTransitionService` takes `linkTrust: Pick<…, "forgetApplications">`. The private `forgetGoneApplications` removes the secrets, then forgets the trust; a forget failure is caught and logged as a `warn` with the error name only, no IDs.
  - It is called after every committed package transition (before the finalizer) and after `reloadAndReenter`'s commit.
  - `application-packages` and `compositions` have 0 lines of diff from base `032c69e8e1`. The `finalizeAfterCommit` signature and `hostManagement` are back to base. `build-studio-server.ts` is unchanged from base (500 lines).
  - There is one constructor site (`build-application-platform-runtime.ts:234`); `linkTrust` is built before it.
  - The AFB tree test's Vue count goes from 24 to 26: +4 −2 under `components/applications`. It is correct, and the files are listed in the test's comment.
  - Tests cover each kind forgetting, the partial drop, an invalid app keeping its trust, `reloadAndReenter` succeeding and failing, a throwing forget, the exact order and rollback.
  - Checks: IMP-18, 203 tests in 36 server files including all of `tests/architecture`, pass. IMP-19, typecheck at baseline.
  - The whole unit suite (W-03) is for API/E2E to rerun.

## Follow-ups

- Follow-ups this review added: None.
- Note for the Solution Designer (not a finding): the design's reuse row "Rate limit … 1 per second" is superseded by the Link Opening Rules (C-03); the row could be corrected when the design is next touched.

## Classification

- None: round 4 passes. CR-001…CR-004 are resolved.

## Recommended Recipient

- `/api_e2e_engineer` (implementation review passes): merge `56effce537` and `46622d6546`, then rerun W-03 (whole unit suite), API-30 LT-01, and the integration and E2E suites where they meet the transition service. Then an informational notice to `/implementation_engineer`.

## Residual Risks

- Browser probe run 3 (HL-05…12) and the packaged desktop probe were not run (handoff); they belong to API/E2E.
- The 732 durable probe still drives the removed bar; API/E2E is to update it.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 4 (Targeted Delta Review, CRR-006)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: every category is ≥ 9.3. Ownership and Boundary Encapsulation is back to 9.4: the transition owner forgets gone applications, as it already removes their secrets, and AFB-003 is green.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - Not rerun by the implementation: the whole server unit suite (load 97–161). API/E2E reruns it.
  - Minor, not a finding: the reworded class comment in `application-link-trust-service.ts` runs past the usual line width.
