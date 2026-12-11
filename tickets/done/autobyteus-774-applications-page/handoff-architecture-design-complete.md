# Handoff — autobyteus-774: Architecture Design Complete

- Package: autobyteus-774 (Project Task in project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), solution revision SR-006 (revision after ARCH-REV-001)
- From: Solution Designer (run `solution_designer_b3ac3a3a52b141f48f2dae3c90970542`)
- Classification: `Architecture Design Complete`; task size `Large`; architectural risk `High`
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page`, branch `codex/autobyteus-774-applications-page`, base `origin/personal` `f527ea0a18`. Finalization target: `personal`. Nothing is committed (the ticket folder is untracked).

## Original request (Task, founder's words in it)

- Applications is always on for every node: remove `ENABLE_APPLICATIONS`; a stored value has no effect.
- The Applications page shows installed and installable apps together; installing and opening happen there; you install your own from a file or folder "just like skills".
- Settings → Applications is removed; docs are updated; the result is merged into `personal`.
- Keep everything the Settings page does; state what a phone sees; a node with no app runs nothing extra.
- Constraints: keep it simple; DESIGN.md and TESTING.md apply; **no release without the founder's word**; Remove keeps the data (founder: "Keep the data").
- The founder added UC-014 in conversation: the Configure panel uses the normal run settings card, and the old app "slot" options are simplified (REQ-010..REQ-016).

## Approval basis

- Requirements: Approved at SR-004 by the Solution Designer within the founder's direction. Every `Needs user` decision was answered by the founder (requirements-doc.md, Document Status).
- Product UI/UX: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md`, VIS-001..VIS-032, design repository `personal` `6e65ef26`. Confirmed by the founder 2026-12-11.
- Design approval by the user: not required by the direction.

## Documents (absolute paths)

- Requirements: `.../tickets/in-progress/autobyteus-774-applications-page/requirements-doc.md`
- Investigation notes (AF-01..AF-19): `.../investigation-notes.md`
- Design spec: `.../design-spec.md`
- Solution revision record: `.../solution-revision-record.md`
- Follow-ups: `.../follow-ups.md` (FU-001, FU-002; not yet sent)
- Product design review record: `.../product-design-review-record.md`

(`...` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page`)

## Design summary

1. **Always on.** Remove the server `application-capability/` and its GraphQL pair. Add `ENABLE_APPLICATIONS` to `retiredSettingNames`. Remove the web capability store, middleware, gates and the Settings section. "Show application runs" becomes its own card in Server Settings → Basics.
2. **One Applications page.** It follows the Product spec, with a page store `applicationsPageStore` that holds the owner rule and the page-only action state, reusing the listing, packages and catalog stores. New cards, menu, Info and Install dialogs; the Remove dialog is moved.
3. **Configure panel** on `RunSettingsCard`, `RunMembersSection` and `RunMemberRow` (three additions from the spec).
   - Contract cut: each entry is `{slotKey, defaultExecutionResourceRef (bundle)}`, and other keys inside an entry are ignored, so Lead Radar keeps installing.
   - The view gains `resourceName`. The selection preview and the available-resources route are removed. PUT takes `{launchOverride}`.
   - `resource_ref_json` is ignored (no migration). Saved members are realigned. Model settings are saved together with their model.

## Open risks

R-001..R-005 in design-spec.md, Risks. No `DEC-*` accepted an untested scope.

## Expected next action

Independent architecture review of the design package against the approved requirements.

## Route

Handoff rule matched: "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`. Sent 2026-12-11.

## Revision SR-006 (after ARCH-REV-001, 2026-12-11)

- AR-001: the REST contract and binding entries, the host-service preview and `application-execution-resource-ref.ts` are added to the inventory and removal plan; AF-09 is corrected (AF-20).
- AR-002: saving rules W1–W6 cover agent, team and member scopes, with walks (a)–(c). The basis is corrected (AF-23). `emptyModelLabel` is dropped because the node cannot produce the state (AF-21).
- AR-003: `slotLetsUserChoose` is removed; the page → `nodeStore` edge is listed.
- AR-004: the stored-row check is recorded (AF-22).
- Also: one resolution per entry (service → builder); design cases 46 and 47 are added to `docs/design-cases.md`.
- Route: back to `/architecture_reviewer` for re-review (same rule: Large / High).

## Revision SR-008 (after CRR-002 CR-005, 2026-12-11)

- Trigger: API/E2E API-06 failed (the whole server E2E: every app launch was refused with "Credential readiness is unsupported for model runtime 'antigravity_cli'"). The code reviewer's failure-origin review CRR-002 classified it Design Impact (CR-005, High). Reports: `code-review-report.md`, `code-review-revision-record.md`; the API/E2E evidence is in `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/` (`api-e2e-execution-coverage-report.md`, `evidence/api-e2e/API-06/`).
- Decision: app launch readiness reads Antigravity and Grok sign-in through `AgentRuntimeSignInReader`, like Claude (authority `runtime_sign_in`). The scope is this ticket. The requirements are unchanged. See design-spec.md (file mapping row for `application-provider-credential-readiness-adapter.ts`, Design Walk rows, R-006), AF-25 and SR-008.
- For API/E2E (QR-003): the scripted Antigravity must answer `agy models` as signed in under a clean HOME. The fake runtime provides that; the node check is not relaxed.
- Design case 48 was added to `docs/design-cases.md`.
- Route: `/architecture_reviewer` (revised Large / High package).

## Revision SR-009 (after ARCH-REV-003, 2026-12-11)

- AR-006: the host capability validator maps `availability.signedOut` to `RUNTIME_AUTHENTICATION_UNAVAILABLE` with cause `SIGN_IN_REQUIRED`. A signed-out Antigravity therefore shows "sign in" (`agy`), not "install". The validator has a new file-mapping row and unit test; the walk rows cover its whole sequence; AF-26 is added; Case 48 is widened.
- AR-007: R-006's wording counts the existing `agy models` runs. R-007 records the relayed-node residual.
- Route: `/architecture_reviewer`.
