# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md`: Approved, with DEC-003 (b'), REQ-004 reworded, and REQ-006, REQ-007, AC-006 added.
- Upstream Investigation Notes: `investigation-notes.md` (S-01…S-09, R1, P1, A-01…A-15)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-010)
- Reviewed Design Spec: `design-spec.md` (SR-010; narrow re-review of the SR-010 delta, with the rest as passed in ARCH-REV-005)
- Supplemental Task Artifacts Reviewed:
  - Product part 1: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md` (VIS-001…020, `40ba3040`);
  - **Product part 2**: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-link-confirmation-749/ui-ux-spec.md` (VIS-021…030; consistency `d09248d0`, integrated `ff58c087`);
  - `evidence/premise3`, `premise4`, `premise5` (A-10…A-14).
- Relevant Solution Revision IDs: SR-002…SR-010
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: 6 (narrow: the SR-010 delta)
- Trigger: Solution Designer, SR-010 (code review CRR-005 CR-004: the SR-007 import broke AFB-003), 2026-12-07
- Prior Review Round Reviewed: 5 (`ARCH-REV-005`, Pass, 10)
- Latest Authoritative Round: 6
- Current-State Evidence Basis (base `032c69e8e1`):
  - `ToastContainer.vue:2` and `NotificationCenter.vue:10` (overlays);
  - `application-package-command-service.ts:89-110` (SR-007's removal path, withdrawn by SR-010);
  - round 6: `application-catalog-transition-service.ts` (the committed-transition paths and `removeSecretsOfGoneApplications`), `application-catalog-transition-plan.ts:16, 38` (`goneApplicationIds`), `application-configuration-service.ts:136-155` (the never-throw precedent), `build-application-platform-runtime.ts:121, 234, 359`, `tests/architecture/application-framework-boundaries.test.ts:130` (AFB-003);
  - `docs/design/node_access_model.md` NA-7 and NA-8 (owner routes; app pages carry no credentials);
  - the design-spec search shows no click-gate text left.

## Round 6 (SR-010): link trust is forgotten by the catalog transition owner

- Basis: REQ-007, widened by SR-010 within DEC-003: removing an application, **or an update that drops it**, forgets its trust. The widening only makes forgetting follow the event the trust depends on: the application leaves the catalog. It adds no product behavior beyond "a gone application keeps no trust". **Confirmed.**
- Owner, checked in code. `ApplicationCatalogTransitionService` already owns "after a committed transition, gone applications lose what they had". It runs `removeSecretsOfGoneApplications` in both committed paths:
  - `runPackageTransitionExclusive`, for every kind (import, update, reload, remove), with `committedPlan.goneApplicationIds`, after the commit and before the finalizer;
  - `reloadAndReenter`, the single-application reload, with `plan.goneApplicationIds`.

  A rolled-back transition removes nothing; the restoring commit's plan is never used. `goneApplicationIds` (`application-catalog-transition-plan.ts:16, 38`) holds old applications, valid or invalid, that the candidate has neither as valid nor as invalid. So a removal (the candidate is empty for the package) and an update that drops an application both land there, and an application whose manifest only became invalid keeps its trust, as it keeps its secrets. **The right owner, and one place for one event.** SR-007 split it across two.
- Never throw after the commit: the precedent (`application-configuration-service.ts:136-155`) catches and logs per application, without secrets in the log. The design asks the same for trust; `forgetApplications` is a synchronous store delete, so a `try`/`catch` with a `warn` that does not log the ids' data, placed before the finalizer, matches the precedent. **Pass.**
- Dependency direction:
  - AFB-003 (`application-framework-boundaries.test.ts:130`): "only the package command service may invoke the application catalog transition owner"; packages reach orchestration only through that seam.
  - With SR-010, `application-packages` imports only `ApplicationCatalogTransitionService` (type, `runPackageTransition`).
  - Trust stays inside `application-orchestration` (the store, the service, the transition owner).
  - The runtime builder already builds `linkTrust` (`:121`) before the transition (`:234`), so the wiring is local.
  - **Pass**, and AFB-003 is unchanged.
- Interface: `Pick<ApplicationLinkTrustService, "forgetApplications">`, the narrow shape the secrets dependency uses. **Pass.**
- Cleanup: the design text says that the command service's `linkTrust` and the packages composition's input for it go away (spec "Link trust, server"). The file map does not say so and partly contradicts it: see AR-008 (Low).
- Design case 42 (`docs/design-cases.md:575`) records the cause; it is accurate. The design reviews of rounds 3 to 5 also passed the import, so the miss is mine as well (lesson recorded).
- Verdict on the delta: sound, with one Low file-map finding (AR-008).

## Round 5 (SR-009): owner-only application actions

- Basis: DEC-004 (the founder, through the PM) moves FU-749-02 into this ticket. REQ-008 and AC-007 scope it: a phone credential cannot start, stop, reload or configure an application, and the reads stay. `setApplicationsEnabled` is out (autobyteus-441).
- Completeness, checked against the registered routes:
  - `api/rest/application-availability.ts:23-55`: GET status; POST ensure-ready, stop, reload; GET and PUT link-settings.
  - `application-configuration.ts:12, 22`: GET and PUT configuration.
  - `application-execution-resources.ts:14-61`: GET configurations and available resources; POST selection-preview; PUT and DELETE `:slotKey`.
  - `application-pages.ts:47`: GET page.

  Every route that starts, stops, reloads or configures is in the owner rule, and every read and the no-write preview stays open. **Complete.**
  - `application-backends.ts` and `application-bundles.ts` are the app page's own token-scoped backend and asset routes, not node-credential actions. Out of REQ-008.
  - The application WebSockets are owner-only by the file's existing default (`node-route-permissions.ts:4-6`).
  - The GraphQL application mutations are the package actions (already owner actions in NA-7) and `setApplicationsEnabled` (excluded).
- Mechanism: `RouteRequest.route` is the registered pattern (`node-access-gate.ts:56` `request.routeOptions.url`; type comment at `node-route-permissions.ts:16-23`), so a method-aware rule matches these routes exactly and is not fooled by path tricks. The owner is the one place that decides route access (NA-7). **Pass.**
- No phone flow breaks: the phone runtime refuses `/applications` and desktop settings (`mobileFeatureGates.ts`). The Solution Designer's search found no phone app calling these routes.
- Docs and tests: NA-7 wording, a NAS row, and route-permission tests per route and method (phone refused, owner allowed, reads open). **Pass.**
- Note (not a finding, outside REQ-008's wording): a phone can still reach GraphQL `terminateAgentRun` / `terminateTeamRun`. For an app's run, 732 SR-007 routes that to the host's `endRunBinding`, so a phone could stop one app *run*, not the application. The phone runtime shows no app runs (hidden by default, 732). Mention it only if the Solution Designer wants autobyteus-441's phone limits to cover it.
- Verdict on the delta: sound. No new finding.

## Round 4 (SR-008)

- **AR-007: resolved.**
  - After a Cancel or Esc for app X, X's requests are refused silently for 3 s. After two Cancels in a row in one visit, they are refused for the rest of the visit. The visit ends on leaving or re-entering, and an Open resets the count (`design-spec.md:152-156`; REQ-004 reworded by the Solution Designer within DEC-003).
  - A looping page gets at most two boxes per visit, and the navigation and Stop stay reachable. MP-006 is closed.
  - There is no visible element, and it does not contradict Product part 2's Refused table. Tests are listed (`:422`).
- **AR-006: resolved.** Open and Enter ignore input for 500 ms after the box appears, and ignore a key whose keydown began before it was shown (`:158`; REQ-006). There is no visual change. MP-007 is closed.
- **Notes taken:**
  - one component name, `ApplicationLinkConfirm.vue` (`:246`, `:367`);
  - activation consumed before L-IPC (`:160`);
  - `link-settings` listed owner-only in `node-route-permissions.ts` (`:248`).
- **Observation outside this ticket (a 732 follow-up candidate, not a 749 finding):**
  - `node-route-permissions.ts:4-6` opens every unlisted endpoint to owners **and phones**, and the owner-action list (`:66-87`) holds no `/rest/applications/...` rows.
  - So 732's Enter and Stop REST routes are reachable with a phone credential. The phone has no Applications UI, but NA-7 classes application actions with the owner actions.
  - The Solution Designer may record it in `follow-ups.md` for the 732 owner. The design already asks implementation to check and record how those routes are covered.

## Routing Classification Review

`Medium` / `High`, unchanged and justified. A small server part is added (table T and two routes).

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` (round 4: REQ-004 and REQ-006 carry the SR-008 safeguards).
- **AR-001 went to the founder as a Requirement Gap**, as the round-2 report anticipated.
  - The evidence: A-13 (the host never sees the pointer over the out-of-process frame), A-14 (a permissions policy does not stop self-focus), and A-15 (the conclusion).
  - The founder decided **DEC-003 (b')**: AutoByteus asks in its own box, with "Don't ask again for <app>" revocable in Configure.
  - REQ-004 is reworded (a recent click or key press in AutoByteus's window, the app on screen, no panel, http/https, never AutoByteus's address, at most one per click).
  - REQ-006, REQ-007 and AC-006 are added. Both are founder-approved, and Product part 2 is integrated.
- The design now realizes approved behavior. The residual for trusted apps ("a page written to misbehave can use a click elsewhere in AutoByteus") is the founder's accepted bound.

| Behavior ID | Kind | Design Alignment | Status |
| --- | --- | --- | --- |
| BEH-001 | User | Pass (part 1, unchanged since round 1) | Confirmed |
| BEH-002, BEH-003 | User | Pass: box → Open, or trusted → at once | Confirmed |
| BEH-004 | System | Pass: refusals, one per click, the quiet period after Cancel, the Open input guard (SR-008) | Confirmed |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status |
| --- | --- | --- | --- | --- | --- |
| Product part 1 | Pass | Pass | Pass | Pass | Pass |
| Product part 2 (box, Links section) | Pass | Pass | Pass | Pass: its Refused table equals the design's Link Opening Rules; Esc in Full screen cancels the box (A-02) | Pass |
| A-13…A-15 | Pass | Pass | Pass | Pass | Pass |

- Component name aligned on `ApplicationLinkConfirm.vue` (SR-008).

## Task Design Health Assessment Verdict

`Pass` (carried).

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Flows Walked | Checked | Verdict |
| --- | --- | --- | --- | --- | --- |
| L `ui.open-link` | Pass | Pass | Pass | Pass | Pass |
| L-IPC `{ applicationId, url }` | Pass | Pass | Pass | Pass (main re-checks the scheme, logs without the URL) | Pass |
| T link trust (global db) | Pass | Pass: written only by Open with the box ticked; removed by the switch; forgotten by `ApplicationCatalogTransitionService` for each committed transition's `goneApplicationIds` (removal, an update or reload that drops the application; SR-010), never thrown after the commit; not held with application storage (732 AR-013) | Pass | Pass | Pass |
| T-API `link-settings` | Pass | Pass: owner route (NA-7). An app page has no credential (NA-8, autobyteus-39), so it cannot trust itself | Pass | Pass | Pass |

- Persisted data: `Not Affected` for existing data. T is new and created empty, and no row means "ask" (the founder's default). Justified.

## Spine Inventory Verdict

| Spine ID | Verdict | Notes |
| --- | --- | --- |
| DS-001, DS-002 | Pass | Unchanged |
| DS-003 | Pass: refusals (with the quiet period) → T → box (with the Open guard) or, for a trusted app, consume and then open; desktop main re-check | — |

## Boundary Encapsulation Verdict

- The trust boundary is now AutoByteus's own Open button, which the page cannot reach: Pass.
- The opener owns the rules and the one pending box: Pass.
- The trusted path consumes activation (A-14, measured: a denied `window.open('about:blank')` consumes on desktop; `window.open` in the browser): Pass.
- The page can no longer drive the box by timing (AR-006) or by repetition (AR-007): both are resolved in SR-008.

## Dependency Direction / Interface / Reuse / Allocation / Placement / Removal / Legacy

`Pass` for all. The click gate and its contract fields are fully withdrawn (search: no `ClickGate`, `frameRect`, `frameFocusedAt`, `input-event`).

Round 6: dependency direction is restored (AFB-003). `application-packages` no longer reaches the trust service. The transition owner takes a narrow `forgetApplications` dependency beside its secrets dependency. Removal: AR-008 (Low, the file map).

## Material Premise Validation

| ID | Premise | Trigger and path | Status | Consequence |
| --- | --- | --- | --- | --- |
| MP-001…MP-005 | (rounds 1, 2) | — | Closed by DEC-003 (b'); MP-003 is moot (the gate is withdrawn) | — |
| MP-006 (closed in round 4 by SR-008) | A page can keep the box up forever | A page (untrusted, SCN-004) posts L in a tight loop. The user clicks Cancel (or presses Esc): that click or key is fresh activation in AutoByteus's window. The box is now closed, so "another box is open" no longer refuses; the app is shown and running, and no panel is open. The next L passes the refusals, and the box opens again within milliseconds. The scrim covers the whole window and takes no clicks (Product part 2, UXJ-101 step 5), so the navigation and the ⋯ menu (Stop) cannot be reached | **Reachable** | The window is held by an untrusted page; the user can only quit AutoByteus. Nothing opens (REQ-006 holds), but SCN-004's "refused" becomes a trap (AR-007) |
| MP-007 (closed in round 4 by SR-008) | The page times the user's own input onto Open | The box is centred at a fixed place, with Open focused and Enter = Open the instant it appears. A page posts L on a keydown while the user types Enter-terminated input in it, or lures a double-click at the spot where Open will appear. The user's next Enter, or second click, lands on Open | Reachable (narrow) | One ordinary web address opens without a deliberate choice. The full address was shown, but too briefly to read (AR-006) |

## Review Decision

- `Pass`.

## Findings

One open, Low (non-blocking): AR-008. AR-001…AR-007 are resolved.

### AR-008 (Low, Design Impact, non-blocking): the file map does not list the SR-010 removals and partly contradicts the text

- Evidence:
  - `design-spec.md:262` says that the command service's `linkTrust` and the packages composition's input for it go away.
  - The file map has no row for `application-packages/services/application-package-command-service.ts` or `compositions/application-packages-composition.ts`. Its runtime row (`:387`) says "no change to the packages composition, `build-studio-server.ts` stays as it is".
  - Against the current branch, which holds the SR-007 wiring, all three change:
    - the command service loses `linkTrust` and its `finalizeAfterCommit` forgetting (`:114`);
    - the composition goes back to taking `catalogTransition`;
    - `build-studio-server.ts:162` passes `catalogTransition` again.
  - The runtime's `hostManagement.linkTrust` (`build-application-platform-runtime.ts:359`, and its contract type) exists only for that input. It should go too.
- Protects: REQ-007 (one owner of forgetting) and AFB-003. A stale `hostManagement.linkTrust` left in place is the same cross-subsystem path waiting to be reused.
- Proportionate fix: add the file-map rows (Modify, "remove `linkTrust`") for the command service, the packages composition and `build-studio-server.ts`. Add removing `hostManagement.linkTrust` from the runtime and its contract, and reword `:387`. The implementation can follow the text at `:262` meanwhile; the working tree already does most of it.

### AR-001, AR-003, AR-004, AR-005: resolved

| Finding | Resolution | Verification |
| --- | --- | --- |
| AR-001 | Requirement Gap decided by the founder (DEC-003 b'); the click gate is withdrawn; the box is the proof | requirements-doc DEC-003, REQ-004, REQ-006, REQ-007; design "Link Opening Rules" |
| AR-003 (toasts) | For an app that asks, a toast click only shows the box. For a trusted app, it falls within the founder-accepted residual | Link Opening Rules; SR-007 |
| AR-004 (keys) | Same: the box, or the accepted residual | Same |
| AR-005 (stale text) | DS-003, its narrative, the validation rows, L-IPC and the facade are rewritten; no gate text is left | Search of `design-spec.md` |

### AR-007: resolved in round 4 (SR-008). Original finding, Medium:

- Problem: nothing stops a page from re-asking right after the user's Cancel. Cancel and Esc are themselves activation in AutoByteus's window, and once the box closes no refusal applies. A page that posts L in a loop shows the box again at once, and the full-window scrim blocks every way out (MP-006). This is new with this change: today nothing happens.
- Proportionate fix: the opener stops showing the box for an app the user just cancelled, in this order:
  1. On Cancel or Esc for app X, record the time.
  2. Refuse X's requests for a quiet period, silently, with no box. For example 3 s, the extension bridge's interval. That leaves the user time to reach the navigation and Stop.
  3. Or stop asking X for the rest of that visit after two Cancels in a row.
  - The Solution Designer chooses. It adds one row to the Product spec's Refused table, and no visible element.
- Test: a page posting L in a loop. After Cancel, no box appears for the quiet period, and the navigation is reachable.

### AR-006: resolved in round 4 (SR-008). Original finding, Low:

- Problem: Open accepts the very first click or Enter after the box appears, at a fixed, predictable place (MP-007).
- Proportionate fix, as browsers do for their own permission prompts:
  - Open ignores pointer and key input for a short time after the box appears (for example 500 ms);
  - Open ignores a key whose keydown began before the box mounted.

  No visual change is needed. If a brief inactive look is wanted, that is the Product Team's call.
- Test: Enter within 500 ms of the box appearing → nothing opens; after it → opens.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 9 | AR-008 (Low) |
| 10 | Design Actionability | 9 | AR-008 (Low) |

- Overall: `9.8/10` (lowest category 9; every category at or above the bar).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary); `/solution_designer` informational.

## Residual Risks And Notes For Implementation

- SR-010 (round 6):
  - Forget trust in the transition owner's committed paths beside `removeSecretsOfGoneApplications`, both in `runPackageTransitionExclusive` and in `reloadAndReenter`, in a `try`/`catch` that logs a `warn` and runs before the finalizer.
  - Remove the command service's `linkTrust`, the composition's input for it, and `hostManagement.linkTrust` (AR-008).
  - Tests:
    - the transition-service unit test: gone applications forgotten on update and on removal; a newly invalid application keeps its trust; a throwing `forgetApplications` is logged and the transition still returns; nothing is forgotten on rollback;
    - W-03 (whole unit suite, AFB-003 green);
    - API-30 LT-01.
  - Residual, not a finding: an application whose package folder disappears outside AutoByteus, with no committed transition, keeps its trust row, as it keeps its secrets (the same precedent). It falls outside REQ-007's "removing or an update".
- Trusted apps: the founder-accepted residual (DEC-003). One open per click by consuming the activation (A-14), consumed before the L-IPC call.
- T-API: add its row in `node-route-permissions.ts`, classed as the 732 application routes are (owner; the phone has no Applications).
- Probe hygiene (A-12): probe windows stay hidden or run in the packaged isolated harness, never on the founder's screen or keyboard. Link clicks in the desktop probe are real interactions with the box (Open is AutoByteus's own element); the click gate and its `sendInputEvent` protocol are withdrawn.
- Tests for the SR-008 safeguards: the looping page (Cancel → no box for 3 s; two Cancels → none for the visit; navigation and Stop reachable); Enter or a click on Open within 500 ms → nothing; a key held from before the box → nothing.
- Carried from round 1: Full screen reacts only to its own `documentElement` full screen; the SDK router uses `composedPath`; the older-host note in the docs; a form posting outside is out of scope.
- ASM-001-style probe note: the browser probe confirms activation propagation and consumption on the remote-access browsers.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001…MP-007 closed: by DEC-003, the withdrawn gate, or SR-008)
- Score: overall `9.8/10`; categories 9 and 10 at `9` (AR-008, Low); no category below `9`
- Notes: round 6 (SR-010) moves trust forgetting to the catalog transition owner, beside the secrets precedent; AFB-003 holds. AR-008 (Low) asks for the file map to list the SR-010 removals. Round 5 added the owner-only application actions (REQ-008), complete against the registered routes. The header half is unchanged since round 1 and sound. The link half: the SDK routes the click, AutoByteus's own box with its guards is the proof, a trusted app gets the founder-accepted residual with one open per click, and the main process re-checks the scheme. Ready for implementation.
