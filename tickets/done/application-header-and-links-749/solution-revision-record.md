# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-749; reproduction R1; measurement P1 | N/A | Ready for Approval | BEH-001…004, REQ-001…005, AC-001…005 | Shown to the founder with DEC-001 and DEC-002 |
| SR-002 | Requirements | Product Team design approved by the founder (round 6) and the Solution Designer's consistency check (passed at `8aaa7c7f`) | Ready for Approval | Approved | BEH-001, REQ-001, REQ-002, AC-001, AC-002, SCN-001, DEC-001; 732 REQ-001/REQ-003 changed | Requirements approved; architecture design next |
| SR-003 | Design | Architecture design | Requirements Approved | Design `Ready` | REQ-001…REQ-005 (design) | Architecture Design Complete, Medium / High → architecture review |
| SR-004 | Design | ARCH-REV-001 (Fail, Design Impact, 9.2) | AR-001, AR-002 | Design `Ready` (SR-003) | Design `Ready` (revised) | REQ-004, AC-004 (design) | Click proof from the desktop main process's native input; browser residual recorded |
| SR-005 | Requirements | ARCH-REV-002 (Fail, 8.9) AR-001; measurements A-13…A-15 | AR-001 (AR-003…AR-005 follow the decision) | Requirements Approved (SR-002) | Ready for Approval (REQ-004 only) | REQ-004, AC-004, DEC-003 | Requirement Gap to the founder: what "a deliberate click" can promise |
| SR-006 | Requirements | The founder's DEC-003 (b'): the link box | — | Approved (SR-005) | Approved | DEC-003, REQ-004, REQ-006, REQ-007, AC-006 | Box with Don't ask again; Product Team design |
| SR-007 | Design | ARCH-REV-002 (AR-001 by DEC-003; AR-003…AR-005); the link box design (`ff58c087`) | AR-001, AR-003, AR-004, AR-005 | Design `Ready` (SR-004) | Design `Ready` (revised) | REQ-003…REQ-007 (design) | Gate withdrawn; box, link trust T, one per click by consumption; review round 3 |
| SR-008 | Design | ARCH-REV-003 (Fail, 9.8) | AR-006, AR-007 | Design `Ready` (SR-007) | Design `Ready` (revised) | REQ-004, REQ-006 (refinements within DEC-003) | Quiet period and two-Cancels rule; 500 ms Open guard; one component name; route permission row |
| SR-009 | Mixed | The founder's yes (via the PM) to close FU-749-02 here | FU-749-02 | Requirements and design approved (SR-008) | Approved | UC-003, REQ-008, AC-007, SCN-005, DEC-004 | Owner-only application actions in the route permissions; NA-7 wording; narrow review |
| SR-010 | Design | Code review CRR-005 CR-004 (failure origin of API/E2E W-03: architecture test AFB-003) | CR-004 | Design `Ready` (SR-009) | Design `Ready` (revised) | REQ-007 (wording) | Link trust forgotten by the catalog transition owner, like secrets |

## Revision Entries

### SR-001: header and links, first baseline

- Triggering input: Task autobyteus-749 (founder's words and screenshots, 2026-12-07).
- Evidence:
  - R1 (installed 1.5.15-beta.12 in an isolated instance): both problems reproduced, plus the plain-link takeover.
  - P1 (bare Electron 42): the desktop's new-window handler gets no click information; user activation reaches the parent page.
- Decisions needing the founder: DEC-001 (header), DEC-002 (links: SDK bridge, app rebuild).
- Approval impact: pending the founder.
- Next action: on his answers, approve the requirements and design.
- SR-001 update (2026-12-07): the founder decided DEC-001 differently from the recommendation: no row, one ⋯ button over the app page's top-right corner, with Full screen in its menu. REQ-001, REQ-002, AC-001, AC-002 and SCN-001 were rewritten to his decision. DEC-002 (links) is still waiting for his answer.
- SR-001 update 2 (2026-12-07): the founder withdrew the corner button: an app's own menus could be hidden by it. His rule: nothing of AutoByteus covers an app's page. DEC-001 is back to `Needs user`, now recommending the navigation-row controls plus a Full screen strip that appears only at the top edge. REQ-001, REQ-002, AC-001 and AC-002 are rewritten once he answers.
- SR-001 update 3 (2026-12-07): the founder: "we could try, but send to product team to work on ui first". Classified `Product Design Requested` (New Request). Sent with `delegate_task` to `/product_team` (team run `product_team_e97153c3f55a490a8d7a73b813f89e04`, coordinator `product_ui_ux_designer_683970eb151f4573acfc87d64afebecf`); brief in `product-design-request.md`. As a task agent's delegation, it has no Task of its own. DEC-002 (links) is still waiting for the founder's answer.
- SR-001 update 4 (2026-12-07): the founder asked for a looser links design so that link functionality works ("making it a bit loose, otherwise functionality can not be used"). DEC-002 now recommends option (b), host-only: allow-popups, with the desktop routing through AutoByteus's click check. It needs no app rebuild and no SDK change. Waiting for his yes.
- SR-001 update 5 (2026-12-07): the founder chose to do it right over doing it fast: "i dont mind the wait, we just need to do it right". DEC-002 is decided as (a), the SDK passes link clicks to AutoByteus. The Solution Designer added an SDK call for links opened from app code, through the same checks. REQ-005 was updated. Requirements stay `Ready for Approval` until the Product Team's header design (DEC-001) is approved.

### SR-002: the approved header design integrated; requirements approved

- Triggering input: the Product Team's package (spec, VIS-001…VIS-020, branch `design/application-header-and-links-749` @ `8aaa7c7f`), approved by the founder after round 6 on condition of the consistency check. Check round 1 asked for four fixes; round 2 (`8aaa7c7f`) passed: "consistent".
- Changed: BEH-001, REQ-001, REQ-002, AC-001, AC-002, SCN-001 and DEC-001 are rewritten to the design. The preserved-behavior list now records the 732 changes: the bar, the floating Full screen button and "Back to AutoByteus" are removed.
- Approval:
  - the founder: DEC-001 through the design, DEC-002 directly;
  - the Solution Designer: the reconciled requirements, within that direction.
- Next: architecture design (reading gate). The unproven premise to check first: Electron's window full screen and Esc.

### SR-003: architecture design complete

- Input: approved requirements SR-002; the Product package (`40ba3040`); measurements A-01…A-03 (Electron full screen and Esc).
- Design:
  - header: controls in the navigation row and strip tile through one composable over the host store; Full screen is the window's full screen, left by Esc through Chromium's own handling;
  - links: a new iframe event (contract "4", additive), routed by the SDK, checked by AutoByteus's renderer and re-checked by the Electron main process; sandbox unchanged.
- Classification: `Medium` / `High` (a security boundary from untrusted content to the OS; the SDK contract grows).
- Route: `/architecture_reviewer`.

### SR-004: the click proof

- Input: ARCH-REV-001: AR-001 (the host's own activation is not tied to the asking page), AR-002 (one click allowed several desktop opens).
- Measured (A-10): the reviewer's suggested focus check fails. A page can `window.focus()` itself, even hidden and `inert`, and a host control that keeps focus leaves the frame focused.
- Decision:
  - **Desktop:** the Electron main process proves the click from native input (`input-event`): a mouse-down inside the shown frame's rectangle, or Enter/Space pressed after the frame gained focus, within 1000 ms, one open per input (A-11).
  - **Browser:** frame focus, activation, the shown frame and no panel open; then `window.open`, which consumes the activation. The browser residual is recorded and accepted as low (a self-focusing page can use one click elsewhere in AutoByteus to open one ordinary web tab).
  - The 1000 ms window and the one-per-input rule are stated as new decisions.
- Also: the review's implementation notes are carried into the design, and probe hygiene is recorded (A-12: the premise windows showed on the founder's screen and caught three key presses; that log was deleted).
- Requirements unchanged. Classification unchanged (`Medium` / `High`). Route: `/architecture_reviewer`, round 2.

### SR-005: Requirement Gap, what "a deliberate click" can promise

- Input: ARCH-REV-002 AR-001. The desktop gate's premise is not established: CDP clicks inside the frame did not reach `input-event`, and real clicks likely don't either.
- Measured (A-13, A-14):
  - AutoByteus's page cannot see the pointer over the app, or clicks inside it;
  - a permissions policy does not stop a frame from focusing itself;
  - a denied `window.open` consumes the activation, which enables one open per click.
- Conclusion (A-15): no unforgeable signal ties a click to the app's frame. This is a Requirement Gap, as the reviewer anticipated.
- DEC-003 is put to the founder:
  - (a) a recent click in AutoByteus, one per click, from the app on screen (recommended);
  - (b) AutoByteus asks per link.
- REQ-004 is set to the proposed (a) wording, pending. The requirements are `Ready for Approval`. The design waits.
- SR-005 decision (2026-12-07): the founder accepted (a): "technically it could be possible, but in reality it might be very, very unlikely. Just, I don't see any problem." REQ-004 is approved in its (a) wording, and the requirements are `Approved` again. The design is revised next (SR-006): AR-001 by this decision, plus AR-003…AR-005 and the review notes.
- SR-006 (2026-12-07): the founder chose the industry practice: AutoByteus confirms before opening an application's link ("If many apps already do it like this … then let's do it"). DEC-003 is decided as (b'): a box with Open, Cancel and "Don't ask again for <app>", revocable in Configure. New REQ-006, REQ-007 and AC-006; REQ-004 is kept for every open. Their visible form goes to the Product Team (the founder's practice for new UI). The design revision waits for that design.
- Product Design Request 2 was sent 2026-12-07 with `delegate_task` to `/product_team` (team run `product_team_2ff82195b67142f5b3fba1ae3c01fd6a`, coordinator `product_ui_ux_designer_66897f58cb2d4475b1a5cd6f89017e0e`). The architecture review round 3 waits for the integrated box design and the design revision (SR-007).

### SR-007: the link part rebuilt on the founder's box

- Input:
  - ARCH-REV-002, findings AR-001…AR-005;
  - DEC-003 (b');
  - the Product Team's link box: founder-approved, consistency passed at `d09248d0`, integrated `ff58c087`.
- Resolutions:
  - **AR-001:** the desktop click gate is withdrawn, since no unforgeable signal exists (A-15). The proof is AutoByteus's own Open button. For apps the user trusted, the founder accepted the bounded residual.
  - **AR-003 (toasts):** for an app that asks, a toast click shows a box and nothing opens. For a trusted app, it is part of the accepted residual.
  - **AR-004 (keys):** moot under the box; covered by the residual for trusted apps.
  - **AR-005 (stale SR-003 text):** DS-003, its narrative, the validation rows, the L-IPC row and the facades are rewritten.
  - The **clock note** is moot: no timing crosses processes.
- New:
  - link trust T in the global database, with `link-settings` REST routes, forgotten on package removal;
  - `ApplicationLinkBox.vue`, `ApplicationLinksSection.vue`;
  - one open per click by consuming the activation (A-14).
- Classification: `Medium` / `High` unchanged.
- Route: `/architecture_reviewer`, round 3.

### SR-008: the box cannot be abused

- Input: ARCH-REV-003.
  - AR-007: a page could re-show the box forever.
  - AR-006: a page could time the user's Enter or lure a click onto Open.
- Decision (Solution Designer, within DEC-003; no visible change):
  - **after Cancel or Esc:** the app's requests are refused for 3 s; after two Cancels in a row, for the rest of the visit;
  - **Open guard:** Open ignores input for its first 500 ms and a key pressed before it appeared;
  - **order:** the activation is consumed before the L-IPC call;
  - **one component name**, `ApplicationLinkConfirm.vue` (Product's);
  - **route permission:** `link-settings` is listed owner-only in `node-route-permissions.ts`.
- REQ-004 and REQ-006 were refined in that sense. Classification unchanged. Route: `/architecture_reviewer`, round 4.
- Review result (2026-12-07): ARCH-REV-004 (round 4) **Pass**, 10/10, no open findings. The reviewer handed the package to `/implementation_engineer`. Its observation outside this ticket is recorded as FU-749-02 (urgent: phone credential reaches the 732 application routes).
- SR-008 scope note (2026-12-07): the founder added the release to this ticket: "lets include release also in this ticket please". It means an AutoByteus beta and an Application SDK npm release after finalization (requirements-doc.md, Scope, "Release"). The app rebuilds stay FU-749-01. The PM was informed.

### SR-009: owner-only application actions (FU-749-02 moved in)

- Input: the PM, 2026-12-07. It cites the founder's words to the Solution Designer, "i think this ticket will solve all? why do it in a second ticket", as his yes, and gives the scope: a phone must not start, stop, reload or configure applications; the NA-7 wording; a refused-phone test.
- Checked: no phone flow uses these routes. `mobileFeatureGates.ts` refuses `/applications` and desktop settings, and no phone app calls them.
- Requirements: UC-003, REQ-008, AC-007, SCN-005, DEC-004 (founder). Design: section "Owner-Only Application Actions".
- Not included: `setApplicationsEnabled`, a node setting for autobyteus-441.
- FU-749-02 is now part of this ticket.
- Route: the implementation engineer is told; `/architecture_reviewer` gets a narrow re-review.
- Review result (2026-12-07): ARCH-REV-005 (narrow round 5, SR-009) **Pass**, 10/10. Its note is recorded as FU-749-03, for autobyteus-441: a phone can stop an app's runs through GraphQL terminate. The reviewer handed the package to `/implementation_engineer`.
- DEC-005, evidence decision (2026-12-07; API/E2E round 1, AC-001 desktop Full screen): Accepted Unverified Risk on the component, browser and premise evidence. The founder checks it in the beta later, a non-blocking follow-up (FU-749-04). Requirements and design are unchanged. Routed to `/api_e2e_engineer`.

### SR-010: link trust follows the secrets precedent

- Input: CRR-005 CR-004.
  - The whole unit suite fails one test: `application-framework-boundaries.test.ts` AFB-003. `application-packages` may reach `application-orchestration` only through the catalog transition seam, and SR-007 placed the forgetting in the package command service.
  - It is a design mistake: I did not check the repository's boundary tests or the existing owner of the same work.
- Decision: option (a).
  - `ApplicationCatalogTransitionService` forgets the link trust of the committed plan's gone applications after each commit, next to `removeSecretsOfGoneApplications`, through a narrow dependency.
  - A failure is logged and never thrown after the commit.
  - AFB-003 is unchanged and stays in its architecture test: DESIGN.md is the founder's; no change proposed.
  - REQ-007 now says an update that drops an application forgets it too, a small widening within DEC-003, by the Solution Designer.
- Design case recorded in `docs/design-cases.md` (Case 42, provisional number).
- Reruns (API/E2E): W-03 (whole unit suite), API-30 LT-01, and the integration and E2E suites where they meet the change.
- Route: the implementation engineer; `/architecture_reviewer` (narrow).
- Review result (2026-12-07): ARCH-REV-006 (SR-010) **Pass**, 9.8. AR-008 (Low) was fixed in the file map: the removal of `linkTrust` from the package command service, the packages composition, `build-studio-server.ts` and the runtime's `hostManagement` input. The reviewer handed the package to `/implementation_engineer`.
