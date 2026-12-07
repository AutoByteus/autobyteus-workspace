# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative. This record holds the initial baseline and, later, each implementation delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 (Pass) | `N/A` | `Initial Baseline` | `SR-003`, `SR-004`, `ARCH-REV-001`, `ARCH-REV-002` | Implemented and self-checked; routed to `/code_reviewer` (Large / High) |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 (Fail, Local Fix) | `CR-001`, `CR-002` | `Local Fix` | `CRR-001`, `IR-001` | Both fixed and checked; returns to `/code_reviewer` for source review |
| IR-003 | Solution Designer, `solution-revision-record.md` SR-005..SR-009 (re-base on autobyteus-732; AC-021 finding) | IMP-32 AC-021 finding | `Design Impact` (re-designed upstream) | `SR-005`..`SR-009`, `IR-001`, `IR-002` | Rebuilt on 732's page and checked; routed to `/api_e2e_engineer` (Medium / Low) |
| IR-004 | Solution Designer SR-010, after Code Reviewer CRR-003 on API/E2E API-REV-001 (Fail) | `CR-004`, `CR-005`, `CR-006` | `Design Impact` (CR-005, re-designed upstream) and `Local Fix` (CR-004, CR-006) | `SR-010`, `CRR-003`, `API-REV-001`, `IR-003` | Fixed and checked; routed to `/api_e2e_engineer` (Medium / Low) |

IR-001 and IR-002 describe the implementation before autobyteus-732. It is kept on branch `autobyteus-55-before-732-base`; their commits, web files and IMP-01..IMP-14 are not part of this branch's code (the server change was re-applied as `017ab39c28`, `e6af2c65d2`).

## Revision Entries

### IR-001 — Setup page stays usable when the bundled default slot cannot run

- Triggering role, report path, and round: Architecture Reviewer, `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/design-review-report.md`, round ARCH-REV-002 (Pass, 10/10; ARCH-REV-001 failed AR-001..AR-003 and SR-004 resolved them).
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: code at `9fcfb69aa9` on `autobyteus-55-setup-without-default-runtime`: server `932a32162f`, `01a19a578a`; web `5e3650d40b`, `989dfecf5f`, `9fcfb69aa9`. Local checks IMP-01..IMP-13 pass (`implementation-handoff.md` § Checks Run).
- Related solution revision IDs: `SR-003` (requirements), `SR-004` (design)
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: the first implementation of the reviewed design, so the Code Reviewer has the cumulative result and what was decided while building it.
- Approved behavior or requirement IDs affected: BEH-001..BEH-009; REQ-001..REQ-021 (REQ-010 and REQ-011 partly: docs done on the server side, Ryan's texts left to Delivery); AC-001..AC-008, AC-010..AC-013, AC-015..AC-027 locally; AC-009 and AC-014 left to API/E2E and Delivery.
- Implementation delta:
  - Server: the readiness splits issues by scope. A package-scope issue or a failed definition check is a diagnostic and quarantines; a `HOST_OVERRIDE` or `HOST_CAPABILITY` issue is kept apart, never quarantines, and in the standalone host's selected mode still throws `ApplicationSetupRequiredError` with the same text. `ApplicationLaunchIssue` gains the optional `cause` (`SIGN_IN_REQUIRED`, `API_KEY_REQUIRED`, `RUNTIME_NOT_AVAILABLE`, `MODEL_NOT_OFFERED`); the validator and the model-selection guard build their host-capability issues through one `hostCapabilityIssue`; the credential adapter reports `missing`. Two server docs state the rule. Red-to-green e2e (startup and import).
  - Web: `useApplicationSetup` (page) over `useApplicationLaunchSetup` (slot part) and `useApplicationConfiguration` (settings part); the gate returns ordered blockers with targets; `applicationSetupChanges` is the one derivation of "what changed"; `applicationLaunchReadinessNotice` turns host issues into grouped plain lines and fixes; `ApplicationSetupEntryBar`, `ApplicationLaunchReadinessNotice`, `ApplicationRuntimeSignInFix` and the slot parts are the views; the shell creates one owner per application id and the panel renders it in both the page and the Configure presentation.
  - Adoption rule (design § Adopting A Server Response): a slot or setting with unsaved edits keeps its view, draft and preview; readiness is always the latest response; a failed request adopts nothing; Discard drops everything and loads; an id change clears and loads. Mutation-checked (IMP-12). One mutant survived the first run and led to a test (row 1b, `989dfecf5f`).
  - Decided while building, inside the design's intent: two extra view files (`ApplicationSlotMoreOptions.vue`, `ApplicationSlotResourceSelect.vue`) to keep the slot editor small; the gate's incomplete-slot entry carries an optional `part` so the reveal goes to the changed part; the duplicate "App setup" pill on the shell card was removed (found in the rendered check); the probes for the header and the settings were updated because they asserted the removed per-section save and header gate texts; the two e2e are sibling files.
- Changed files or areas: listed in `implementation-handoff.md` § Key Files Or Areas (server 15 files, contracts 1, web 49).
- Local validation and result: IMP-01..IMP-13, all `Pass` (server typecheck 0 production errors; 71 files / 454 unit tests; startup and import e2e green and red on the base; web 86 files / 605 tests; web typecheck 0 production errors, test errors at the 85-in-35 baseline; localization and web-boundary guards; three browser probes against a real node; mutation checks of the server rule 6/6 and of the adoption rule 8/8 red).
- Next recipient or routing: `/code_reviewer` (handoff rule: Large / High, implementation complete, validation done).
- Remaining limitations or risks: the browser probe rewrites one response to show a signed-out Codex (the server e2e is the evidence for the real state); the sign-in fix is not run against a real login; Socratic and narrow viewports not inspected; zh-CN pill text `应用准备` versus the approved table's `应用设置`; two new texts (`nowMixed`, `barIncompleteFallback`) outside the TXT table; `autobyteus-web/docs/applications.md` still describes the old owners (Delivery's sync). Details in `implementation-handoff.md` § Known Risks.

### IR-002 — Plain words for a slot choice that cannot be used; dead code removed (CRR-001)

- Triggering role, report path, and round: Code Reviewer, `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-report.md`, round 1 (CRR-001, Fail, `Local Fix`, implementation-owned); `code-review-revision-record.md`.
- Triggering finding IDs: `CR-001` (Medium), `CR-002` (Low)
- Classification: `Local Fix`
- Prior authoritative result: IR-001, code at `9fcfb69aa9`, failed source review.
- Current authoritative result: code at `a252815143` (`3c37eed92a` the fix, `a252815143` one probe line). Local checks IMP-06..IMP-12 and IMP-14 rerun and pass; the server checks stand (no server file changed).
- Related solution revision IDs: `SR-003`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: CRR-001 found two bounded implementation defects: raw server text and internal identifiers in the default view for a slot choice that cannot be used (REQ-014, REQ-015, REQ-006, REQ-018), and dead or test-only code in touched files (Principle 7, DESIGN.md rule 11, the design's Removal Plan).
- Approved behavior or requirement IDs affected: BEH-008, BEH-009; REQ-006, REQ-014, REQ-015, REQ-018; AC-016, AC-020 (alternate outcome).
- Implementation delta:
  - CR-001, both paths. The slot editor's red line and its readiness reason (so the bar) use plain localized texts: `slotChoiceUnavailable` for a persisted choice whose baseline cannot be built, `slotChoiceInvalid` for a newly chosen resource whose preview is invalid. The unavailable saved option in "Use another agent or team" reads `pageResourceSavedGone` (never kind, source, id or the server sentence). `describeSlotNow` says `nowSavedUnavailable` when the saved override is `INVALID`, instead of "The application's own setup". The server's sentence for an invalid chosen resource now shows only under "Show technical details" (new optional `previewError` on `ApplicationSlotTechnicalDetails`, shown under the existing "Selected resource baseline" label); the saved choice's raw issues were already there. New texts, EN and zh-CN, listed in `implementation-handoff.md` § Known Risks for REQ-010.
  - Test for CR-001: `components/applications/__tests__/ApplicationLaunchSetupPanel.staleChoice.spec.ts` (the real owner, panel, entry bar and slot editor over the fake node; four tests: a deleted saved shared agent gives plain card, "Now:" line, option, bar and no raw text; the raw text is behind the toggle; an edit of another part of that slot keeps the bar plain; an invalid chosen resource gives plain card and bar, raw sentence behind the toggle). The fake node gained `setInvalidPreview`. Five mutants (IMP-14) fail it. The browser probe gained step 5 (a saved choice that no longer works, one rewritten response, EN and zh-CN).
  - CR-002. Removed `isSameSetupTarget`, `revealedSlotPart`, `isChangedTarget`, `useApplicationSetup`'s `kind`, `isChanged`, `slotHasUnsavedEdits`, the header's `kind` and `ApplicationSetupKind`, `DEFAULT_SLOT_SETUP_CONTEXT`, and the 21 listed localization keys in both locales. Made `context` required in the slot editor and both profile editors. Beyond the list: removed `hasEffectiveResourceSelection` (no reader anywhere) found by an audit of every export of the new and changed utils and composables. Specs follow: the owner spec reads `setup.changes` and `slotHasChanges`, the header spec drops `kind`, the changes spec drops `isChangedTarget`, the editor specs pass `slotContextFixture()` (new in `test-support/applicationSetupFixtures.ts`).
  - The adoption-rule mutation check was rerun because the owner spec changed (IMP-12: 8/8 red).
  - Not changed, on purpose: the three optional suggestions of the report (disable "Refresh setup" while saving; render nothing in the sign-in fix before the first runtime reading; align the comment on `slotLetsUserChoose` with its check). They are not findings.
- Changed files or areas: web only. `ApplicationExecutionResourceSlotEditor.vue`, `ApplicationSlotResourceSelect.vue`, `ApplicationSlotTechnicalDetails.vue`, `ApplicationAgentLaunchProfileEditor.vue`, `ApplicationTeamLaunchProfileEditor.vue`, `useApplicationSetup.ts`, `applicationLaunchProfile.ts`, `applicationSetupChanges.ts`, `applicationSetupHeader.ts`, `applicationSetupTarget.ts`, both `applications.ts` locale files, `test-support/applicationSetupFixtures.ts`, the new stale-choice spec, the changed specs and the probe. Sizes in `implementation-handoff.md` § Key Files Or Areas (the team editor 504, the slot editor 298, none over 500 grown).
- Local validation and result: web specs 87 files / 609 tests; web typecheck 0 production errors and the 85-in-35 test baseline; guards; three browser probes (the new step passes in EN and zh-CN); adoption-rule mutation 8/8 and stale-choice mutation 5/5 red; secret gate. All `Pass`.
- Next recipient or routing: `/code_reviewer` (handoff rule: an implementation-owned Local Fix requested by the code reviewer, Large / High, returns for source review).
- Remaining limitations or risks: unchanged from IR-001 plus one observation not fixed: for a team slot whose saved shared team was deleted, the team editor's own "Loading current team members for this resource…" line stays under "More options" (`implementation-handoff.md` § Known Risks); the Code Reviewer is asked to rule on it.

### IR-003 — Rebuilt on autobyteus-732's page; Save/Cancel stays in view

- Triggering role, report path, and round: Solution Designer, `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/solution-revision-record.md`, SR-005 (`origin/personal` moved: autobyteus-732 rebuilt the page), then SR-006..SR-009.
- Triggering finding IDs: the AC-021 finding of the first probe (IMP-32): the Settings Save/Cancel row was about 390 px below the view; SR-009 answers it.
- Classification: `Design Impact`
- Prior authoritative result: IR-002, code at `a252815143` on the old base (retired).
- Current authoritative result: code at `8ab9d66025`, with `origin/personal` `e787c3a0dd` merged in (`8fa517c1eb`). Checks IMP-20..IMP-45 (`implementation-handoff.md` § Checks Run).
- Related solution revision IDs: `SR-005`, `SR-006`, `SR-007`, `SR-008`, `SR-009`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: the web half was redone on 732's approved page; the page-level setup owner, entry bar, single save and technical-details panel of IR-001/IR-002 are retired.
- Approved behavior or requirement IDs affected: BEH-001..BEH-007, BEH-009, BEH-010; REQ-001..REQ-011, REQ-015, REQ-022, REQ-023; AC-001..AC-008, AC-010..AC-013, AC-015, AC-021, AC-023, AC-028..AC-031 locally; AC-009 and AC-014 left to API/E2E.
- Implementation delta:
  - Server: re-applied unchanged (`017ab39c28`, `e6af2c65d2`); the framework boundary test counts the two new components (`898423e6ae`).
  - SR-005 (`2ce4bcb561`, `069aef6244`, `d3d29cecd5`): notice util, notice view and sign-in fix ported; notice at the top of Agents; "Check again" with `adoptCheckedLaunchView`; plain reason under Enter (`notRunnableReason`); raw issue box removed; plain texts for an unusable choice; team editor `choiceUnavailable`.
  - SR-007 (`6fbf207384`): a gone saved choice is said once, on the agent line.
  - Found by the probe (`a16a9d1dca`): a saved team that is gone read as an unsaved change; `buildDraftFromView` now gives it the empty draft the editors set themselves.
  - SR-009 (`8303e8ff7a`, `bd7080ab5a`): each part's Save/Cancel row is sticky at the bottom of the view while unsaved or saving.
  - Self-review (`f19a9953c5`, `29d8bbdc07`, `8ab9d66025`): an empty class binding removed; a newer reading supersedes a failed or still-running "Check again"; one spec type fixed after the web typecheck gate failed on it.
- Changed files or areas: `implementation-handoff.md` § Key Files Or Areas.
- Local validation and result: server unit and integration suites (6 unit failures also on the base: FU-008, FU-009), server typecheck, architecture and application e2e pass; web typecheck and guards pass; whole web suite 6700 passed with one test that is flaky on the base too (FU-011); one repository script test fails as root, also on the base (FU-010); startup and import e2e red on the base and under mutation; 23/23 web mutants red; browser probe passes in EN and zh-CN with no findings.
- Next recipient or routing: `/api_e2e_engineer` (handoff rule: Medium / Low, implementation, validation and lightweight self-review complete).
- Remaining limitations or risks: no real signed-out Codex or Claude login; AC-009 (Lead Radar 1.0.0, API-24) left to API/E2E; narrow widths not inspected; `autobyteus-web/docs/applications.md` to be synced by Delivery.

### IR-004 — Sign-in works before any runtime check and says when it fails (CR-004..CR-006)

- Triggering role, report path, and round: Solution Designer, `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/handoff.md` § Round SR-010, answering `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-report.md` (CRR-003), the failure-origin review of `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/api-e2e-execution-coverage-report.md` (API-REV-001, Fail).
- Triggering finding IDs: `CR-004` (F1, API-11), `CR-005` (F2, API-12), `CR-006` (F3, API-16)
- Classification: `Design Impact` (CR-005); `Local Fix` (CR-004, CR-006)
- Prior authoritative result: IR-003, code at `8ab9d66025`; API-REV-001 `Fail`.
- Current authoritative result: code at `4ae48d0fcd`. Checks IMP-46..IMP-55 (`implementation-handoff.md` § Checks Run).
- Related solution revision IDs: `SR-010`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-003`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: three defects of the notice on a real node, one of them in the design's mechanism.
- Approved behavior or requirement IDs affected: BEH-003, BEH-010; REQ-005; AC-006, AC-008, AC-028; TXT-SIGNIN-NOT-STARTED, TXT-KEY-PROVIDER.
- Implementation delta:
  - CR-005, server: `AgentRuntimeStatusService.startSignIn` is async; for a runtime never checked and not being checked it reads the installed version first (no newest version, no sign-in state, no `checkedAt`, no other row), then refuses as before. The version read of `check` and `checkInBackground` and this one are one private `readInstalled`.
  - CR-005, web: `ApplicationRuntimeSignInFix.vue` remembers a refused start and shows TXT-SIGNIN-NOT-STARTED with the command line; the button is disabled while the start request runs; a sign-in that is running after all replaces the refusal. It still only reads the runtimes.
  - CR-004: the same component shows `settings.agentRuntimes.signIn.failed` when the node says the sign-in did not finish.
  - CR-006: "Choose another runtime or model" counts only `HOST_CAPABILITY` issues (`applicationLaunchReadinessNotice.ts`); the reading is under `implementation-handoff.md` § Important Assumptions.
  - Wording: EN `problemKeyProvider` is "… a model from {provider} …" (zh-CN unchanged); new key `signInNotStarted` (EN, zh-CN).
  - Self-review: the command no longer breaks across lines (`4ae48d0fcd`).
- Changed files or areas: `git diff b80ee5774c 4ae48d0fcd` (9 files: the status service and its test; the sign-in fix, the notice util, their specs, two locale files, one test-support file).
- Local validation and result: server runtime unit tests 179, runtime e2e 17, architecture 77, typecheck; web application and runtime-settings specs 191, typecheck, guards; 17/17 mutants red; a real node with the real codex CLI signed out shows each state (IMP-54); the ticket's browser probe passes again (IMP-55). All `Pass`.
- Next recipient or routing: `/api_e2e_engineer` (handoff rule: Medium / Low, implementation, validation and lightweight self-review complete). The code reviewer asked for a source review of CR-004..CR-006; the configured rules give a Medium / Low package no source-review route.
- Remaining limitations or risks: no completed account sign-in run by me; the refused state is staged in the browser; API-11, API-12 and API-16 are API/E2E's to rerun.
