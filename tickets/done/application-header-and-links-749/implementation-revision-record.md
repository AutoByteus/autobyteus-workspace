# Implementation Revision Record — autobyteus-749

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package after ARCH-REV-004 and ARCH-REV-005 (Pass) | N/A | `Initial Baseline` | SR-001…SR-009, ARCH-REV-004, ARCH-REV-005 | Implemented; code review CRR-001 Fail (Local Fix) |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 (round 1) | CR-001, CR-002 | `Local Fix` | SR-007, SR-008, CRR-001 | Both fixed in `e6c941f45a`; code review CRR-002 Pass (targeted delta review), handed to API/E2E by the reviewer |
| IR-003 | API/E2E round 1 (HL-09 Fail) → Code Reviewer failure-origin review CRR-003 | CR-003 | `Local Fix` | CRR-003 | Fixed in `857cece85c`; code review CRR-004 Pass (targeted review), handed to API/E2E by the reviewer |
| IR-004 | Solution Designer SR-010 (Design Impact CRR-005 CR-004, from API/E2E W-03); ARCH-REV-006 Pass | CR-004, AR-008 | `Design Impact` rework | SR-010, ARCH-REV-006, CRR-005 | Implemented in `56effce537`; code review CRR-006 Pass, handed to API/E2E by the reviewer |

## Revision Entries

### IR-001 — Header controls in the navigation, the screen's Full screen, outside links, owner-only application actions

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (through SR-009); architecture review `design-review-report.md` ARCH-REV-004 (Pass) and ARCH-REV-005 (Pass, SR-009).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: the implementation described in `implementation-handoff.md`.
- Related solution revision IDs: SR-001…SR-009.
- Related architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: first implementation round.
- Approved behavior or requirement IDs affected: REQ-001…REQ-008; BEH-001…BEH-004; AC-001…AC-007.
- Implementation delta:
  - Web: AutoByteus's bar and floating control removed; the controls are a ⋯ menu on the shown application's running row and on its strip tile (`ApplicationControlsMenu.vue`, `useApplicationControls.ts`); the side panel, menu-open state and Full screen moved into `applicationHostStore`; Full screen is the document's own full screen (`applicationFullScreen.ts`) with the desktop's 3 s Esc note; the couldn't-start card offers Configure and Try again.
  - Links: contract event L (`autobyteus.application.ui.open-link`); the frontend SDK's link router and `openExternalLink`; the iframe host accepts L from its own page; the opener (`applicationExternalLinkOpener.ts`) applies the Link Opening Rules in `applicationLinksStore`; AutoByteus's box (`ApplicationLinkConfirm.vue`); the Links section in Configure; Electron `application-page:open-url`.
  - Server: link trust T (table, store, service, `GET`/`PUT /rest/applications/:id/link-settings`), forgotten when a package removal commits; owner-only application actions (REQ-008) in `node-route-permissions.ts`; NA-7 and NAS-63 in the node access model.
  - Docs: `applications.md`, `application-bundle-iframe-contract.md`, `custom-application-development.md`, `electron_packaging.md`, `GLOSSARY.md`.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Commits: `1619dc6c7c` (implementation), `e72c3b13b4` (ticket folder), `0fab85e3af` (three older server route tests
  pass `linkSettings`).
- Local validation and result: see `implementation-handoff.md`, Checks Run (IMP-01…IMP-11): unit, contract, SDK, Electron,
  web typecheck and guards pass on `1619dc6c7c`; the server typecheck gate passes on `0fab85e3af` (IMP-08, after its first
  run caught the two route tests); the native-input harness (IMP-10) shows a click's activation stays consumed after
  `window.open`. The browser probe run 3 (IMP-09) did not start: the load stayed 63–162.
- Next recipient or routing: Code Reviewer (Medium / High).
- Remaining limitations or risks: the browser probe HL-05…HL-12 was not rendered (load); the packaged desktop probe was not run (Checks Run, Not run); the 732 durable probe `application-full-mode-probe.mjs` still expects the removed bar (left to API/E2E).

### IR-002 — CR-001 (visit ends on Enter again) and CR-002 (held Space)

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-001 (round 1, Full Review).
- Triggering finding IDs: CR-001 (Low), CR-002 (Medium).
- Classification: `Local Fix`. Size and risk unchanged: Medium / High.
- Prior authoritative result: IR-001, `1619dc6c7c`…`9d52ff56d5`.
- Current authoritative result: `e6c941f45a` plus this record's ticket commit.
- Related solution revision IDs: SR-007, SR-008 (Link Opening Rules).
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: CRR-001.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why recorded: two deviations from the Link Opening Rules.
- Approved behavior or requirement IDs affected: BEH-004, REQ-006.
- Implementation delta:
  - CR-001: `stores/applicationHostStore.ts` gains `visit` (a counter, +1 in `enter` and when the shown app changes);
    `stores/applicationLinksStore.ts` ends the opener's visit on `host.visit` instead of `host.shownApplicationId`. Entering
    the shown app again (its running row, the card's Enter, Try again) now starts a new visit: the Cancel count starts
    over. IR-001's handoff assumption ("the Cancel count is kept then") is withdrawn.
  - CR-002: `components/applications/fullMode/ApplicationLinkConfirm.vue` keeps the keys whose first keydown it saw
    (cleared for each new box). A repeat keydown of an unseen key is prevented and does nothing; its keyup is prevented
    too. So a key held from before (Space as well as Enter, any key) never makes the focused button active or clicks it.
    A key pressed in the box keeps its default.
- Local validation:
  - IMP-12: the box, host store and opener specs, 42 tests, pass on `e6c941f45a`; the two new cases fail on the old two
    source files (`checks/IMP-12-before-fix.log`: 2 failed).
  - IMP-13: web typecheck gate PASS (85 in 35, baseline).
  - IMP-14: the reviewer's held-Space probe with the fixed handler in headless Chromium: held from before → 0 clicks;
    pressed in the box after the guard → 1 click (`crr-001/held-space-fixed-probe.out`).
- Next recipient: Code Reviewer (Targeted Delta Review).
- Remaining limitations: unchanged from IR-001 (browser probe run 3 and the packaged desktop probe not run).

### IR-003 — CR-003 (the Links switch keeps focus while it saves)

- Triggering role, report path, and round: API/E2E round 1 (HL-09 Fail; API/E2E commit `6d53e6e6a0` on
  `codex/autobyteus-749-api-e2e-r1`, `evidence/api-e2e/round-1/API-10/`) → Code Reviewer failure-origin review,
  `code-review-report.md`, CRR-003.
- Triggering finding IDs: CR-003 (Medium).
- Classification: `Local Fix`. Size and risk unchanged: Medium / High.
- Prior authoritative result: IR-002 (`e6c941f45a`).
- Current authoritative result: `857cece85c` plus this record's ticket commit.
- Related solution revision IDs: N/A. Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: CRR-003. Related API/E2E revision IDs: API/E2E round 1. Related delivery revision IDs: N/A.
- Why recorded: with the keyboard, turning "Ask before opening" back on in the Configure panel lost focus to the page
  body, so Esc no longer closed the panel (AC-006's last step; REQ-001's side panels as in 732).
- Approved behavior or requirement IDs affected: REQ-007 (Links section), REQ-001, AC-006.
- Implementation delta: `components/applications/setup/ApplicationLinksSection.vue`: the switch is `aria-disabled="true"`
  while saving (cursor `aria-disabled:cursor-wait`) instead of `disabled`, and `toggle` ignores presses during a save.
  Spec: `ApplicationLinkConfirm.spec.ts` new case CR-003 (inside an aside closing on Esc: focus stays on the switch
  through the save, a second press during the save sends nothing, Esc reaches the aside); the failure-path case now
  checks `aria-disabled`.
- Local validation:
  - IMP-15: the box/section spec and the setup panel spec, 16 tests, pass on `857cece85c`; the CR-003 case fails on the old
    component (`checks/IMP-15-before-fix.log`). happy-dom does not move focus off a disabled control, so the case fails
    there on the attribute, not on focus.
  - IMP-16: web typecheck gate PASS (85 in 35, baseline).
  - IMP-17: Chromium page check (`crr-003/switch-focus-probe.mjs`): `disabled` → focus BODY while saving and after, 0
    Esc reaching the panel; `aria-disabled` → focus stays on the switch, 1 Esc reaches the panel, 1 save for 2 presses.
- Next recipient: Code Reviewer (targeted review of `ApplicationLinksSection.vue` and its spec), then API/E2E reruns HL-09.
- Branches: the fix is on `codex/autobyteus-749-application-header-and-links`; the API/E2E branch
  `codex/autobyteus-749-api-e2e-r1` contains this branch up to `cc8e571e53` and needs `857cece85c` merged in.
- Remaining limitations: unchanged.

### IR-004 — SR-010: the catalog transition forgets link trust (CR-004, AFB-003)

- Triggering role, report path, and round: API/E2E W-03 (whole server unit suite: AFB-003 failed) → Code Reviewer
  CRR-005 (`Design Impact`, CR-004) → Solution Designer SR-010 (`design-spec.md` "Link trust, server") → architecture
  review ARCH-REV-006 (Pass; AR-008 Low: the file map omits the removals, follow the text).
- Triggering finding IDs: CR-004 (High), AR-008 (Low).
- Classification: `Design Impact` rework (implementation of SR-010). Size and risk unchanged: Medium / High.
- Prior authoritative result: IR-003 (`857cece85c`).
- Current authoritative result: `56effce537` plus this record's ticket commit.
- Related solution revision IDs: SR-010. Related architecture-review revision IDs: ARCH-REV-006.
- Related code-review revision IDs: CRR-005. Related API/E2E revision IDs: API/E2E round 2 (W-03). Delivery: N/A.
- Why recorded: IR-001 put the forgetting in `ApplicationPackageCommandService`'s finalizer, so `application-packages`
  imported `application-orchestration` outside AFB-003's one allowed seam; and only removal forgot.
- Approved behavior or requirement IDs affected: REQ-007 (updated: an update that drops an application forgets too).
- Implementation delta:
  - `application-catalog-transition-service.ts`: new dependency `linkTrust: Pick<ApplicationLinkTrustService,
    "forgetApplications">`; a private `forgetGoneApplications(ids)` removes the secrets, then forgets the trust (a throw is
    caught and logged as `warn` without application IDs); called in `runPackageTransitionExclusive` (every kind, after
    the commit, before the finalizer) and in `reloadAndReenter` after its commit. The finalizer signature is back to the
    base (`finalizeAfterCommit(value)`).
  - `build-application-platform-runtime.ts`: the transition gets `linkTrust`; `hostManagement.linkTrust` removed, and its
    type in `application-platform-runtime-contracts.ts`.
  - Back to the base (0 lines of diff from `032c69e8e1`): `application-package-command-service.ts`,
    `application-packages-composition.ts`, `build-studio-server.ts` (500 lines), and their three tests (the old-path
    command-service test is gone).
  - `application-link-trust-service.ts`: comments only.
  - Tests: transition-service unit test, new block "link trust of gone applications" (import/update/reload/remove forget;
    an update dropping one forgets only it, after the commit and before the finalizer; a newly invalid one keeps its
    trust; `reloadAndReenter` forgets a deleted one and nothing when it fails; a throwing forget is logged once and the
    transition and finalizer complete), plus trust in the exact-order cases and "not forgotten on rollback". The
    journal-recovery unit test and the secrets integration test pass a no-op `linkTrust`.
  - `tests/architecture/application-framework-boundaries.test.ts`: the tree check's Vue count 24 → 26 (749's +4 −2 under
    `components/applications`). The AFB-003 violation had hidden this second assertion of the same test.
  - `autobyteus-web/docs/applications.md`: the node forgets the trust when the application leaves the catalog.
- Local validation:
  - IMP-18: 36 server test files, 203 tests, pass: transition, journal recovery, link trust service, all of
    `tests/architecture` (AFB-003 green), `tests/unit/application-packages`, `tests/unit/compositions`, link-settings and
    owner-actions routes, the secrets integration test. Run 1 (`IMP-18-sr010-server-narrow-run1-fail.log`) failed only on
    the Vue count.
  - IMP-19: server typecheck gate PASS (924 in 291, baseline).
  - Whole server unit suite (W-03): not run, load 97–161; it is API/E2E's rerun.
- Next recipient: Code Reviewer; then API/E2E reruns W-03, API-30 LT-01 and the integration/E2E suites where they meet.
- Remaining limitations: unchanged.
