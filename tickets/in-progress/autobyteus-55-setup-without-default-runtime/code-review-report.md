# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/autobyteus-55-setup-without-default-runtime/requirements-doc.md` (SR-003, Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (BEH-001..BEH-009, RSK-001/002, as referenced by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001..SR-004)
- Design Spec Reviewed As Context: `design-spec.md` (SR-004, Ready)
- Supplemental Task Artifacts Reviewed As Context: requirements § UI texts (TXT-*), `follow-ups.md` (FU-001..FU-006), `evidence/` (IMP-01..IMP-14 logs, IMP-09/10/11 screenshots incl. `IMP-09-en-brief-studio-stale-choice.png`)
- Relevant Solution Revision IDs: SR-003 (requirements), SR-004 (design)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (round 2: code final at `a252815143`, docs and evidence at `e0a332b459`)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001, IR-002)
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff 9fcfb69aa9..a252815143` touches only web files named by CR-001/CR-002 (slot editor, resource select, technical details, launch-profile util, setup owner, changes/header/target utils, the two profile editors' `context` prop, EN/zh-CN `applications.ts`), one new spec, the shared spec fixtures and one probe step. No server, contract, data-flow spine, owner interface used by production or shared data shape changed; no fix layered on an earlier fix. Unaffected checks carried forward from CRR-001.
- Trigger: IR-002 from `/implementation_engineer` (fixes for CR-001, CR-002; one observation left for this review to rule on)
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Coverage Investigation / Execution Coverage / API/E2E Revision Record: N/A (implementation review)
- Delivery Revision Record: N/A
- Failing Scenario IDs / Commands / Evidence: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Shared contract change (`ApplicationLaunchIssue.cause`), availability rule (what quarantines) at startup and every catalog transition, web state ownership moved to one page-level owner, one page save over two server resources; 65 source/test/doc files across server, contracts and web.

## Review Scope

- Round 2 delta reviewed: `git diff 9fcfb69aa9..a252815143` (web only): plain texts for a stale or invalid choice (`slotChoiceUnavailable`, `slotChoiceInvalid`, `pageResourceSavedGone`, `nowSavedUnavailable`, EN and zh-CN), raw preview sentence moved into `ApplicationSlotTechnicalDetails` (`previewError`), removals for CR-002, `context` required, new `ApplicationLaunchSetupPanel.staleChoice.spec.ts`, `slotContextFixture()`, probe step 5.
- Round 1 range (carried forward): `git diff origin/personal...9fcfb69aa9 -- autobyteus-web autobyteus-server-ts autobyteus-application-sdk-contracts` (65 files, +5995/−2194).
- Files / areas reviewed: server readiness split, host-capability validator and `hostCapabilityIssue`, current-model-selection guard, credential adapter `missing`, contracts `ApplicationLaunchIssueCause`, both server module docs, server unit and e2e tests (startup, import, reload-repair); web owners (`useApplicationSetup`, `useApplicationLaunchSetup`, `useApplicationConfiguration`), utils (gate, changes, target, notice, header, launch profile), shell, panel, entry bar, notice, sign-in fix, slot editor, more options, resource select, workspace line, technical details, changed mark, agent/team editors, settings section/field input, EN/zh-CN texts, specs and probes (proportionate read).
- Checks I ran myself in round 2: greps for every removed name (no reader left; `slotHasUnsavedEdits` remains only as the slot part's input function, its intended use); unused-import scan of the changed source files (none); remaining `.message` renders in `components/applications` (only behind technical-details toggles, local web-built team readiness text, or error paths outside this scenario); read of the slot editor → team editor path for a TEAM slot whose saved team is gone (CR-003) against the implementer's screenshot `IMP-09-en-brief-studio-stale-choice.png`. I did not rerun IMP-06/IMP-14: they ran on `a252815143`, the code under review.
- Checks I ran myself in round 1: one scratch spec (deleted afterwards) mounting the real panel, real slot editor and the real setup owner over the fixture fake node with a slot whose saved shared agent no longer exists (`SAVED_RESOURCE_UNAVAILABLE`), output written to `/tmp/cr55-stale.txt` (CR-001 evidence); effective-line counts per changed source file; greps for every removed name, for readers of every new export, and for localization keys without a reader. I did not rerun the recorded IMP-01..IMP-13 checks: the code they exercise is unchanged since they ran.
- Explicit exclusions: real Codex/Claude sign-in, Lead Radar 1.0.0 / Socratic real-application checks, narrow viewports (API/E2E per handoff); `autobyteus-web/docs/applications.md` sync (Delivery).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes (SR-003; REQ-001..REQ-021, AC-001..AC-027).
- Design-spec behavior map verified against the implementation: Yes, traced from each trigger (see table).
- Design review report and round confirmed: ARCH-REV-002 Pass (AR-001..AR-003 resolved in SR-004).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none for the code; zh-CN pill text (`应用准备` vs TXT-PAGE-PILL `应用设置`) and two texts outside the TXT table are REQ-010 items for the Solution Designer / Ryan, not code defects.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `application-definition-runtime-readiness.ts` l.81-84: each readiness issue goes to `diagnostics` only when `scope === "PACKAGE"`, else to `hostIssues`; `isApplicationReady`/`getSetupRequiredDetail` read only `diagnosticsByApplicationId` (l.128-136). `INVALID_PACKAGE` readiness carries only PACKAGE issues (`application-launch-configuration-service.ts` l.73-75, l.109-111); `HOST_REQUIREMENT_MISSING` carries HOST_OVERRIDE/HOST_CAPABILITY. A required slot with no effective configuration and no issues never quarantined before either. IMP-03/04/05. | — |
| BEH-002 | Confirmed | Same readiness consumed by the transition/reentry path; docs updated (`application_orchestration.md` l.146-158, l.197). | — |
| BEH-003 | Confirmed | Notice: `buildLaunchReadinessNotice` groups by `cause` (never `message`), `ApplicationLaunchReadinessNotice.vue`, `ApplicationRuntimeSignInFix.vue` over `useAgentRuntimes`; bar reason from `notice.shortReason`. Round 2: the slot card says it in plain words (CR-001 resolved). | — |
| BEH-004 | Confirmed | `useApplicationSetup.save` → `launchSetup.saveSlot` (PUT) → `adopt(response, slotKey)` → gate recomputed from the new readiness. | — |
| BEH-005 | Confirmed | Definition checks unchanged; PACKAGE issues still diagnostics. | — |
| BEH-006 | Confirmed | Selected mode throws `ApplicationSetupRequiredError` on diagnostics ∪ host issues (l.119-125); same text builder. | — |
| BEH-007 | Confirmed | `useApplicationConfiguration.save()` returns boolean; settings join the page save after the slots. | — |
| BEH-008 | Confirmed, with CR-003 | Technical panel and raw issue lines moved to `ApplicationSlotTechnicalDetails` behind the toggle; workspace line; More options. Round 2: raw issue text only behind the toggle (CR-001 resolved); a TEAM slot whose saved team is gone still shows "Loading current team members…" in More options (CR-003). | — |
| BEH-009 | Confirmed | One page save, entry bar, marks, reveal, adoption rule (detailed under the structural checks). | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | BEH-001, REQ-001 | System | Server startup | Bring apps into service | Server start | Normal | lifecycle → readiness.prepare → split → ACTIVE | setup served, launches 409 | requirements SCN-001; IMP-03/04 | Supported Normal Scenario | Use |
| SCN-002 | BEH-002 | User | Studio user | Import/update/reload | Settings → Applications | Normal | transition → readiness → reentry | same | requirements SCN-002 | Supported Normal Scenario | Use |
| SCN-003/004 | BEH-003, BEH-004 | User | Studio user | Use the app without/with the default runtime | Applications → Open app → setup | Normal | shell → setup owner → GET/PUT → notice/gate → bar | plain notice, save, enter | requirements | Supported Normal Scenario | Use |
| SCN-007 | BEH-008, REQ-012..REQ-015 | User | Studio user | Ready the app without technical decisions | setup page | Normal | panel → slot cards | only decisions up front, no internal identifier | requirements SCN-007 | Supported Normal Scenario | Use |
| SCN-007-stale | BEH-008, REQ-014, REQ-015, AC-020 (alternate) | User | Studio user | Open the setup of an app whose saved slot choice no longer works (e.g. Lead Radar set to a shared agent that was later deleted in Studio's Agents page) | Agents page delete → Applications → Open app | Explicit Edge | GET view: `SAVED_RESOURCE_UNAVAILABLE`, `selectedResourceBaseline: null`, `savedOverride` kept → panel → real slot editor | TXT-SAVED and Reset visible, no internal identifier in the default view | REQ-015 names it ("a saved choice that no longer works"); AC-020 alternate outcome; server `evaluateStoredOverride` l.405-433 | Supported Explicit Edge Scenario | Use |
| SCN-008 | BEH-009, REQ-016..REQ-021 | User | Studio user | Change something and enter | setup page, bar | Normal | owner.save → parts in order → gate → enter/reveal | one save, edits kept, reason always visible | requirements SCN-008 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Slot card shows the raw server issue text (with internal IDs) for a saved choice that no longer works: the editor's error box and the disabled option in "More options", which opens by itself in this state | SCN-007-stale; REQ-014, REQ-015, AC-016/AC-020, REQ-006 | User deletes the shared agent a slot was saved to, then opens the app's setup | `ApplicationExecutionResourceSlotEditor.vue` l.144-152 `selectionProjectionError = view.issues[0]?.message` rendered at l.10-16; `ApplicationSlotResourceSelect.vue` l.17-19 option `describeResourceRef(...) · view.issues[0]?.message`; `savedChoiceUsesMoreOptions` (slot editor l.184-190) opens More options → both in the default view | Scratch spec output: error box `Agent definition 'deleted-agent-42' was not found.`; option `AGENT · shared · deleted-agent-42 · Agent definition 'deleted-agent-42' was not found.`; "Now:" line `The application's own setup` | Promote | This ticket | CR-001 |
| C-02 | The same raw text reaches the bar: a changed slot whose preview is `INVALID` gives `INCOMPLETE` with `blockingReason = selectionPreviewState.error` (= server issue message) | SCN-008; REQ-018 ("No raw server message … in the bar") | User picks another agent/team in More options whose baseline cannot be built (e.g. a shared team whose member agent was deleted) | slot editor l.149-151 → l.253-259 `blockingReason` → `useApplicationSetup` l.99-106 → gate `barIncomplete` `{part}: {reason}` | Code read; `useApplicationLaunchSelectionPreviews.ts` l.100 `error: preview.issues[0]?.message` | Promote (folded into CR-001: same source, same fix) | This ticket | CR-001 |
| C-03 | Production code kept only for tests or for nothing: `isSameSetupTarget`, `revealedSlotPart` (no reader); `setup.isChanged`, `setup.slotHasUnsavedEdits` (only the spec reads them); `setup.kind` and `ApplicationSetupHeader.kind` (no production reader); the `context` prop default `DEFAULT_SLOT_SETUP_CONTEXT` in three editors (every production mount passes `context`) | DESIGN.md rule 11; Principle 7 | Engineering contract | readers grep (see CR-002) | grep output in CR-002 | Promote | This ticket | CR-002 |
| C-04 | 21 localization keys without a reader in the touched `en`/`zh-CN` `applications.ts` (pre-existing dead keys) | Principle 7 (touched files); design Removal Plan ("remove every key with no reader") | Engineering contract | grep of `components composables utils pages` at base and HEAD | listed in CR-002 | Promote (folded into CR-002) | This ticket | CR-002 |
| C-05 | A save response that arrives after the application id changed is adopted into the new application's state (`saveSlot`/`configuration.save` have no generation guard; `load` has one) | SCN-008 + AR-002 | Save, then a route change to another app's `/applications/:id` while the request runs | The only in-shell path from one app's setup to another's is a history jump; "Back to applications" and the sidebar go to `/applications`, which unmounts the shell and its owner | `ApplicationShell.vue` `goBack`, route watcher; old panel had the same unguarded save | Reject | — | Not reachable through normal navigation; same as before the change |
| C-06 | "Refresh setup" stays enabled while a save runs (disabled only while loading); a GET issued before the PUT commits could land after it and rebuild the just-saved slot from the older view | SCN-008 | Press Refresh during a running Save | Two individually supported actions; no product goal for refreshing mid-save | Panel l.24 | Reject (Principle 6, contrived timing) | — | Suggestion only: `:disabled="setup.loading \|\| setup.busy"` |
| C-07 | Selected-mode startup error lists all definition errors first, then all host issues (was per application) | BEH-006 | Standalone host start | No reader depends on order | readiness l.119-125 | Reject | — | No consequence |
| C-08 | `hostIssuesByApplicationId` is a member map read only inside `prepare()` | Principle 3 readability | — | No consequence | readiness l.33 | Reject | — | Nit: a local array would do |
| C-09 | A saved override whose runtime later has no adapter still quarantines through `validateEffectiveLaunchConfiguration`, while REQ-001 lists "runtime not registered" as a host reason | REQ-001 vs REQ-002 | Runtime removed across product versions | REQ-002 explicitly keeps "a runtime kind with no adapter" quarantining; PUT refuses unknown runtimes | `application-runtime-definition-validator.ts` l.13-21, l.82-99 | Reject (unsupported: removed runtime across versions; DESIGN.md rule 9) | — | — |
| C-10 | `ApplicationTeamLaunchProfileEditor.vue` stays at 505 raw lines; attributes were joined to offset the added marks/More options | design "must not grow"; FU-005 | — | Effective non-empty lines 479 → 479; raw 506 → 505 | size audit | Reject as a finding (not grown); FU-005 stands | Follow-up (existing FU-005) | Deferring the split leaves the delivered design no worse; the change to it is labels/marks |
| C-11 | Sign-in fix shows the command for a browser-route runtime until the first `useAgentRuntimes` reading arrives, then the button | SCN-004 | Opening the notice | Brief flash on first render; probe screenshots show the button | `ApplicationRuntimeSignInFix.vue` l.180-185 | Reject (cosmetic, transient) | — | Suggestion: render nothing (`none`) until `runtimes` is read |
| C-12 | `slotLetsUserChoose` doc says "or another agent or team", code checks only runtime/model support | Principle 15 | — | No bundled or known slot offers only a resource choice | notice util l.58-63 | Reject as a finding | — | Suggestion: align the comment or the check |
| C-14 | A TEAM slot whose chosen team cannot be resolved shows "Loading current team members for this resource…" in "More options" for as long as the page is open, under the red line "This choice isn't available right now." | SCN-007-stale (team form); REQ-015 ("every kind of slot: agent or team … a saved choice that no longer works"), AC-020 | Brief Studio or Socratic (both allow shared `AGENT_TEAM`) saved to a shared team that the user later deletes on the Agent Teams page; open the app's setup | slot editor: `selectedBaseline` null → `:inherited-profiles="[]"`, `preserveInvalidSavedTeamOverride` false (no `SAVED_MEMBER_TOPOLOGY_STALE`) → team editor l.85 `!preserveInvalidSavedOverride && !resolvedMembers.length` → loading line; More options opens by itself (`savedChoiceUsesMoreOptions`: saved ref ≠ default). Same for a newly picked team whose preview is `INVALID`. Nothing will ever load, and the text contradicts the red line above it | Implementer's screenshot `IMP-09-en-brief-studio-stale-choice.png`; code read of slot editor l.33-46, l.126-139, l.170-184 and team editor l.85, l.437-443. The new stale-choice spec stubs both profile editors, so it cannot see this | Promote | This ticket | CR-003 |
| C-13 | SU-03 is named "another runtime saves and runs" but no launch is made after `RUNNABLE` (AC-003's "a launch from it starts a run") | AC-003 | — | Test name over-claims; launch-after-switch is API/E2E's real check | helper l.70-96 | Reject as a source finding | — | Residual for API/E2E (see Residual Risks) |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | Missing invariant fixed by one rule per issue scope (readiness l.81-84); ownership moved to `useApplicationSetup` (panel 487→202, shell 473→425 effective lines) | — |
| Implementation matches approved behavior-defining supplemental artifacts | Fail | Round 2: CR-001 resolved (plain texts in card, option, "Now:" line and bar; server sentence only in technical details; staleChoice spec 4 cases, mutation 5/5 red, IMP-14). Remaining: REQ-015's team form of a stale choice shows a permanent loading line (CR-003) | CR-003 |
| Data-flow spine inventory clarity and preservation | Pass | DS-001..DS-007 traced: shell → owner → parts → REST → validator → cause → notice/gate → panel/bar; save sequence in `useApplicationSetup.save` l.125-145 | — |
| Ownership boundary preservation and clarity | Pass | Components call only the setup owner for load/save/discard/reveal; the panel passes the slot part only for draft updates and `resetPackageDefaults` (design: the slot part owns per-slot reset) | — |
| Off-spine concern clarity | Pass | notice util, changes util, target util, sign-in fix each serve the owner; no business decision in components | — |
| Existing capability/subsystem reuse check | Pass | `useAgentRuntimes` reused for sign-in; `ApplicationWorkspaceRootSelector`, `useApplicationLaunchSelectionPreviews`, `agentRuntimeName` reused | — |
| Reusable owned structures check | Pass | `hostCapabilityIssue` replaces the guard's literal; one target scheme; one change list | — |
| Shared-structure/data-model tightness check | Pass | `ApplicationLaunchIssueCause` tagged union, `providerName` only on `API_KEY_REQUIRED`; `ApplicationMissingCredential` tight | — |
| Repeated coordination ownership check | Pass | Adoption rule owned once per part, "slot has unsaved edits" asked of the owner from `applicationSetupChanges` (useApplicationSetup l.45); gate, marks, reveal, save list all read `changes` | — |
| Empty indirection check | Pass | `useApplicationSetup` combines two parts + gate + notice; `hostCapabilityIssue` used by two callers; no forwarding-only layer | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | Panel is a view; slot editor split into resource select / more options / technical details / workspace line | — |
| Ownership-driven dependency check | Pass | Guard → validator module (same folder); utils depend on no component | — |
| Visible dependencies check (Principle 16) | Pass | Owner created by the shell and passed by prop; parts created by the owner; `slotHasUnsavedEdits` is a question function, not a sequence step; no lookup added | — |
| Authoritative Boundary Rule check | Pass | Bar and components never call `configuration.save()`/`launchSetup.saveSlot()` directly (grep) | — |
| File placement check | Pass | composables flat, utils in `utils/application/`, views in `components/applications/setup/` as the design maps | — |
| Flat-vs-over-split layout judgment | Pass — deviation recorded, reason holds | Two extra views (`ApplicationSlotMoreOptions`, `ApplicationSlotResourceSelect`) recorded in the handoff; each owns one control and is used by both profile editors | — |
| Interface/API boundary clarity | Pass | `ApplicationSetupTarget` explicit per kind; `adopt(response, subjectSlotKey)` | — |
| Naming quality and naming-to-responsibility alignment | Pass | page owner vs slot part documented; "host issue", "cause", "blocker", "target" used consistently. Minor comment drift (C-12) is a suggestion | — |
| No unjustified duplication of code / repeated structures | Pass | — | — |
| Patch-on-patch complexity control | Pass | Clean rewrite of the panel state into owners, not layered on the old emits | — |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | Round 2: every CR-002 item removed, plus `hasEffectiveResourceSelection` and `isChangedTarget`; `context` required in three editors; 21 keys (en) / 20 (zh-CN, which never had `enterImmersive`) removed; grep finds no reader left and no unused import | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Owner spec rows (1)..(6) and (1b) match the design's adoption table; gate spec per blocker; server e2e asserts the exact issue/cause set; mutation evidence IMP-05/IMP-12. Round 2: `ApplicationLaunchSetupPanel.staleChoice.spec.ts` covers the stale saved agent and the invalid pick through the real owner, panel, bar and slot editor (profile editors stubbed; the team form is CR-003's spec) | covered by CR-003 for the team form |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | `test-support/applicationSetupFixtures.ts` shared fake node; shared server e2e helper for startup and import | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Pass | Old panel/gate specs rewritten on the new owner; probes updated | — |
| API/E2E readiness for the next workflow stage | Pass | Server path proven red→green; web owner and views covered; remaining real-runtime checks listed for API/E2E | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Effective Before | Effective After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `components/applications/ApplicationShell.vue` | 473 | 425 (raw 528→474) | Pass | over 220, shrank | Pass | Pass | OK | — |
| `components/applications/ApplicationLaunchSetupPanel.vue` | 487 | 202 (raw 524→215) | Pass | shrank under 220 | Pass (view) | Pass | OK | — |
| `setup/ApplicationTeamLaunchProfileEditor.vue` | 479 | 479 (raw 506→504) | Already over in raw lines, not grown — follow-up (FU-005) | assessed | Pass | Pass | FU-005 | CR-003 (keep it from growing: decide in the slot editor, pass one flag) |
| `setup/ApplicationExecutionResourceSlotEditor.vue` | 424 | 284 (raw 298) | Pass | shrank | Pass | Pass | OK | CR-003 (the slot editor knows the baseline is missing) |
| `setup/ApplicationAgentLaunchProfileEditor.vue` | 235 | 245 | Pass | +10, one concern | Pass | Pass | OK | — |
| `utils/application/applicationLaunchProfile.ts` | 385 | 374 | Pass | shrank | Pass | Pass | OK | — |
| `composables/useApplicationConfiguration.ts` | 175 | 182 | Pass | small | Pass | Pass | OK | — |
| `composables/useApplicationLaunchSetup.ts` (A) | 0 | 195 | Pass | under 220 | Pass | Pass | OK | — |
| `composables/useApplicationSetup.ts` (A) | 0 | 159 | Pass | under 220 | Pass | Pass | OK | — |
| `utils/application/applicationLaunchReadinessNotice.ts` (A) | 0 | 146 | Pass | — | Pass | Pass | OK | — |
| `utils/application/applicationSetupChanges.ts` (A) | 0 | 138 | Pass | — | Pass | Pass | OK | — |
| `utils/application/applicationSetupGate.ts` | 107 | 110 | Pass | — | Pass | Pass | OK | — |
| `utils/application/applicationSetupTarget.ts` (A) | 0 | 56 | Pass | — | Pass | Pass | OK | — |
| `setup/ApplicationSlotTechnicalDetails.vue` (A) | 0 | 154 | Pass | — | Pass | Pass | OK | — |
| other new web views (entry bar 106, sign-in fix 86, notice 75, workspace line 72, resource select 70, more options 47, mark 13) | 0 | as listed | Pass | — | Pass | Pass | OK | — |
| server: readiness 110→126, validator 180→197, adapter 166→192, guard 49→52; contracts 230→242 | — | — | Pass | small | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `cause` optional, no web parsing of server sentences; no old gate kept |
| No legacy old-behavior retention in changed scope | Pass | per-part save buttons, old gate, old emits, pre-entry card removed |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | CR-002 resolved in round 2 |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`; no stored shape changed |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None remain. The round 1 list (CR-002: `isSameSetupTarget`, `revealedSlotPart`; `setup.isChanged`, `setup.slotHasUnsavedEdits`, `setup.kind` and header `kind`/`ApplicationSetupKind`; optional `context` with `DEFAULT_SLOT_SETUP_CONTEXT` in three editors; 21 dead keys) was removed in `3c37eed92a`, together with `hasEffectiveResourceSelection` and `isChangedTarget`, which the removals left without a reader. Verified by grep over `autobyteus-web` (`*.ts`, `*.vue`, specs included) at `a252815143`.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the server module docs state the new rule (done, AC-015). `autobyteus-web/docs/applications.md` still describes the old panel/shell owners and header gate texts.
- Files or areas likely affected: `autobyteus-web/docs/applications.md` (l.84, 117, 134, 161-193, 219 per handoff) — Delivery's documentation sync.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

None reclassified.

### `CR-P1` — a slot's saved choice that no longer works reaches the setup page's default view

- Origin: `New`
- Related approved requirement or established contract: REQ-014, REQ-015, AC-016, AC-020 (alternate outcome), REQ-006, REQ-018
- Relevant behavior ID(s): BEH-008, BEH-009
- Coherent product goal or governing event: the user opens an application's setup to use it after its saved slot choice stopped working
- Scenario validity: `Supported Explicit Edge Scenario` (REQ-015 names it)
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: Lead Radar (allows shared agents, AC-020) saved to a shared agent via "More options"; the user later deletes that agent on Studio's Agents page; opens Applications → Lead Radar
- Support evidence: Studio's Agents page delete action; the setup's "Use another agent or team" select
- Forward path: `GET …/execution-resource-configurations` → `evaluateStoredOverride` baseline build fails → `SAVED_RESOURCE_UNAVAILABLE` (HOST_OVERRIDE), `selectedResourceBaseline: null`, `savedOverride` kept (`invalidStored(raw, null, …)`) → readiness `HOST_REQUIREMENT_MISSING` → app stays ACTIVE (this ticket) → panel → `ApplicationExecutionResourceSlotEditor` (`isPersistedSelection` true, `selectedBaseline` null) → error box with `view.issues[0].message`; `savedChoiceUsesMoreOptions` true → More options open → disabled option with ref and message
- Lifecycle preconditions and material consequence: default view shows `Agent definition '<id>' was not found.` twice and `AGENT · shared · <id>`, contrary to "No internal identifier is in the default view"
- Reachability: `Reachable` (more so after this ticket: the app is no longer quarantined at startup for it)
- Review consequence: CR-001

### `CR-P2` — the same stale choice for a TEAM slot

- Origin: `New` (raised by the implementer in IR-002 as an open observation)
- Related approved requirement or established contract: REQ-015 ("the page stays correct for every kind of slot: agent or team … a saved choice that no longer works"), AC-020 alternate outcome, REQ-014
- Scenario validity: `Supported Explicit Edge Scenario`
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: Brief Studio or Socratic Math Teacher (manifests allow `AGENT_TEAM` from `bundle` and `shared`) saved through "More options" to a shared team; the user later deletes that team on Studio's Agent Teams page and opens the app
- Forward path: GET view with `SAVED_RESOURCE_UNAVAILABLE`, `selectedResourceBaseline: null` → slot editor (`isPersistedSelection`, `selectedBaseline` null, `preserveInvalidSavedTeamOverride` false) → team editor with `inheritedProfiles=[]` → loading line in More options, which opens by itself
- Material consequence: the default view says members are loading, forever, right under "This choice isn't available right now."
- Reachability: `Reachable` (shown in the implementer's own probe screenshot)
- Review consequence: CR-003

## Review Scorecard (Mandatory)

- Overall score (`/10`): 9.5
- Score calculation note: simple average of the ten rows; the decision follows the findings and my standing bar (every category ≥ 9.4). Round 2 rescored rows 7, 8 and 10; the others carried forward from CRR-001 (unaffected by the delta).

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.6 | Every spine traced to code; save and reveal sequences each have one owner | — | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.6 | One page owner, parts own their requests, components never bypass the owner | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.5 | Tagged `cause`, explicit targets, `adopt(response, subjectSlotKey)`; `context` now required | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.5 | Panel and shell are views; over-limit files shrank; small single-purpose views | Team editor kept under the raw limit by joining attributes (FU-005) | — |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | One issue builder, one change list, one target scheme | — | — |
| `6` | `Naming Quality and Local Readability` | 9.4 | Vocabulary consistent and documented | Small doc/code drift (C-12) | — |
| `7` | `API/E2E Readiness` | 9.4 | Stale-choice spec through the real owner, panel, bar and slot editor, mutation 5/5 red | Profile editors stubbed there, so the team form of the stale choice is untested (CR-003) | Add the team case with CR-003 |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.2 | CR-001 resolved: plain texts in the card, option, "Now:" line and bar; server sentence only in technical details | CR-003: a TEAM slot whose team is gone shows a permanent "Loading current team members…" that contradicts the red line above it (REQ-015) | Show no loading line when the baseline is known to be missing |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.6 | Clean cut: old gate, emits, buttons, card removed | — | — |
| `10` | `Cleanup Completeness` | 9.5 | CR-002 resolved, plus two names the removals left without a reader; no unused imports | — | — |

## Findings

### CR-001 — Raw server text with internal identifiers for a saved choice that no longer works — Resolved (round 2)

- Resolution verified at `a252815143`: `selectionProjectionError` returns `slotChoiceUnavailable` (persisted, no baseline) or `slotChoiceInvalid` (invalid pick); the raw preview sentence goes only to `ApplicationSlotTechnicalDetails` `previewError`; `ApplicationSlotResourceSelect` labels the gone option `pageResourceSavedGone`; `describeSlotNow` returns `nowSavedUnavailable`; the editor's `blockingReason` is the plain text, so the bar never carries the server sentence. EN and zh-CN texts present. Spec `ApplicationLaunchSetupPanel.staleChoice.spec.ts` asserts the default view and the bar carry no ID or server sentence and the sentence is behind the toggle; mutation 5/5 red (IMP-14). The four new texts join the REQ-010 list.

### CR-002 — Dead and test-only code in touched files — Resolved (round 2)

- Resolution verified: see "Dead / Obsolete / Legacy Items" above.

### CR-003 — A TEAM slot whose team is gone shows a permanent "Loading current team members for this resource…" (Local Fix, implementation; Low)

- Requirements protected: REQ-015 ("every kind of slot: agent or team … a saved choice that no longer works"), AC-020 alternate outcome; the plain-words rule CR-001 applied to the agent form.
- Candidate: C-14; premise CR-P2. Scope: this ticket — the case is in REQ-015, More options opens by itself in this state because of this ticket's layout, and leaving it makes the delivered stale-choice view contradict itself.
- Evidence: implementer's probe screenshot `evidence/IMP-09-en-brief-studio-stale-choice.png` (red line "This choice isn't available right now.", option "Your saved choice (no longer available)", then "Loading current team members for this resource…"); path: `ApplicationExecutionResourceSlotEditor.vue` passes `selectedBaseline?.leaves ?? []` and `preserveInvalidSavedTeamOverride` (false without `SAVED_MEMBER_TOPOLOGY_STALE`) → `ApplicationTeamLaunchProfileEditor.vue` l.85 shows `loadingMembers` whenever there are no members. The same happens after picking a team whose preview is `INVALID`. Loading is right only while a preview is `PENDING`.
- Required action: show the loading line only while members can still arrive; when the slot editor already knows there is no baseline (the case behind `selectionProjectionError`), show nothing in its place (the red line and "Reset to package defaults" already tell the user what to do, so no new text is needed). Decide it in the slot editor and pass one flag, so the team editor (FU-005, raw 504) does not grow. Add the team case to the stale-choice spec (or to the team editor's spec) asserting no loading line.

## Follow-ups

- Follow-ups this review added: None (round 2 included). Existing FU-005 (team editor split) reviewed and kept: the effective size did not grow and the delivered design is no worse without the split.

## Classification

- `Local Fix` (implementation-owned): CR-003. CR-001 and CR-002 resolved.

## Recommended Recipient

- `/implementation_engineer` (rule: source review identifies an implementation-owned Local Fix before executable coverage). After the fix: a targeted source review of CR-003, then API/E2E.

## Residual Risks

- Real sign-in (AC-006/AC-007) and the real-application checks (AC-009 API-24 rerun, Brief Studio, Socratic) are API/E2E's; the browser probe rewrites one response for the signed-out state (stated in the probe).
- AC-003's "a launch from it starts a run" is not exercised by SU-03/SI-03 (they stop at `RUNNABLE`; the test name says "saves and runs"): API/E2E should launch after the switch.
- Narrow viewport of the sticky bar not inspected.
- `autobyteus-web/docs/applications.md` still describes the old owners (Delivery's sync).
- REQ-010 items for the Solution Designer / Ryan: zh-CN pill `应用准备` vs TXT-PAGE-PILL `应用设置`; new texts `nowMixed`, `barIncompleteFallback`, and the four CR-001 texts (`slotChoiceUnavailable`, `slotChoiceInvalid`, `pageResourceSavedGone`, `nowSavedUnavailable`).
- Suggestions (not findings): disable "Refresh setup" while saving (C-06); show nothing in the sign-in fix until the first runtime reading (C-11); align `slotLetsUserChoose`'s comment with its check (C-12); a local array instead of `hostIssuesByApplicationId` (C-08).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (CR-P1, CR-P2 reachable, supported explicit edges)
- Score Summary: 9.5 overall; Runtime Correctness 9.2 (CR-003) below the 9.4 bar; every other category ≥ 9.4.
- Failure Origin: implementation (Local Fix)
- Recommended Recipient: `/implementation_engineer`
- Notes: CR-001 and CR-002 are resolved as asked. The only open item is the implementer's own team observation, ruled into this ticket as CR-003 (small, local).
