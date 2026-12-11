# Code Review Report — autobyteus-774

## Implementation Review (round 4, CRR-004): the latest source-review result

- Review Entry Point: `Implementation Review`
- Trigger: implementation IR-003 (API/E2E round 2's product findings F-1 and F-2). API/E2E asked for it together with the test-code review; that review is in `api-e2e-test-review-report.md` (CRR-005).
- Range reviewed: `8702f3694a..cef56b449e`. Code: `2183723713`, 4 web files. `11080024f2` and `cef56b449e` change ticket documents only.
- Classification: `Large` / `High`, unchanged.
- Review Scope: `Targeted Delta Review`. Evidence: two files of the Applications page change, `ApplicationInstallDialog.vue` and `applicationsPageStore.ts`, plus their specs. `markNewInstalls` keeps its signature; only the meaning of its third argument changes (name → package ID), and its one caller is updated. No contract, data or other module is touched.
- Behavior basis:
  - F-1 traces to REQ-002 and AC-005 (after Replace, the card shows "✓ Replaced"; UI spec UXJ-003 / TR-007).
  - F-2 traces to the UI spec's Dialogs rule ("Esc closes, not while installing").
  - Both are Supported Normal Scenarios that the API-02 probe reached through the real owner steps.

| Check | Result | Evidence |
| --- | --- | --- |
| F-1 correctness | Pass | `installChosen` passes `installed.packageId` from the node's install answer (`ApplicationInstallDialog.vue:199`). `markNewInstalls` marks a row that is new or whose `packageId` equals it (`applicationsPageStore.ts:160-166`). The old match compared a file install's `displayName` (its folder) with the application's name, so it never matched. The new key is the node's own identity for the package, which is the one owner of that fact. If Replace keeps the package ID, the explicit ID marks it; if it gives a new one, the "new row" rule marks it. Either way exactly the replaced package is marked |
| F-2 correctness | Pass | `watch([chosen, replaceFor], …, { flush: 'post' })` refocuses the dialog panel (`tabindex="-1"`, where the `@keydown.esc` handler sits) only when focus has left it (`ApplicationInstallDialog.vue:242-246`). Both swaps of the file part are covered: the refusal clears `chosen` (`clearChosen`), and the Replace question sets `replaceFor`. `flush: 'post'` runs after the pressed button has left the DOM. A focus already inside the dialog is left alone |
| Ownership / dependencies / interface | Pass | No new import beyond Vue's `watch`; no new module pair |
| Dead code / legacy | Pass | The parameter is renamed and the name match is removed, not kept alongside |
| Tests | Pass | The specs press buttons with focus, as a user does, and send Esc to the focused element. They cover Replace marking by package, Esc after the Replace question, and Esc after a refusal (IMP-19). Real-browser proof: API-02 P08 after the fix, `replacedMark: true`, `escClosed: true` (`API-02/result-r2.json`), against before-fix evidence (`result-r2-before-fix.json`) |

Scorecard (round 4): 10 in every category; overall 10/10. No findings.

- Review Decision: `Pass`.
- API/E2E has already validated this code: its round 2 (`b1a5a5a52f`) sits on `cef56b449e` and reran API-02 after the fix. So no further API/E2E round is needed for IR-003. Together with the test-code Pass (CRR-005), the package goes to delivery.

## Implementation Review (round 3, CRR-003)

- Review Entry Point: `Implementation Review`
- Trigger: implementation IR-002 (CR-005 built as designed in SR-008 and SR-009, ARCH-REV-004 Pass; Low findings CR-001..CR-004 fixed)
- Range reviewed: `b710b3f65c..bfa2dfe0d6`. Code commits: `030d00ebc7` (CR-005) and `a8db055ba1` (CR-001..CR-004). Ticket documents: `bfa2dfe0d6`.
- Relevant revisions: SR-008, SR-009 (design); requirements SR-004 plus REQ-017 (release, SR-007, delivery-only); ARCH-REV-004; IR-002.
- Classification: `Large` / `High`, unchanged.
- Review Scope: `Targeted Delta Review`. Evidence:
  - The code delta is 7 source files. Each one belongs to a prior finding's files or behavior:
    - the readiness adapter and validator (CR-005, whose origin review already read them);
    - the bundle provider (CR-001);
    - the page store, the team editor and the localization files (CR-002);
    - `RunMemberRow` and `RunMembersSection` (CR-003);
    - three server docs (CR-004, plus CR-005's doc lines).
  - No data shape outside the adapter changes. The authority union is internal to the adapter and its one caller, the validator. No REST, SDK or GraphQL contract and no persisted data changes.
  - The unaffected checks of round 1 carry forward.

### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-005 (High, Design Impact) | Resolved as designed | Adapter: Claude, Antigravity and Grok resolve to `runtime_sign_in { runtimeKind }`, read through `signInReader.read(runtimeKind, { cwd: process.cwd() })` with cache key `[kind, runtimeKind]`, as design line 646 says. `unsupported` remains only for an AutoByteus model whose runtime has no credential owner (adapter `:177, :188`). Validator: availability `{ enabled: false, signedOut: true }` → `RUNTIME_AUTHENTICATION_UNAVAILABLE` + `SIGN_IN_REQUIRED`, then `continue`; any other disabled runtime is unchanged (design line 645, SR-009). The issue code and cause are the ones the credential branch already gives for a missing sign-in (validator `:190-202`), so the web notice shows `agy` and `grok login --oauth` (`applicationLaunchReadinessNotice.ts:12-17`). This follows the normal launch rule "a signed-out runtime is never unavailable" (`launch-usability-check.ts:222-231`). No `claude_process` reference remains in source or docs |
| CR-001 (Low) | Resolved | The parameter and the map are gone (`file-application-bundle-provider.ts:273-275, 337-345`); oxlint is clean on the file |
| CR-002 (Low) | Resolved | `applicationsPage.card.reloadFailed` / `removeFailed` through `localizationRuntime.translate` (the stores' existing pattern, e.g. `appUpdateStore.ts`); `ApplicationLaunchSetupPanel.modelsNotVerified` through `useLocalization` (the components' pattern, 23 files); en and zh-CN keys added together |
| CR-003 (Low) | Resolved | The `narrowFullWidth` prop on `RunMembersSection` and `RunMemberRow` defaults to `false`. Off gives `pl-[3.25rem]`, exactly the base class (`f527ea0a18` `RunMemberRow.vue:118`), and nested rows pass it on (`:174`). Only `ApplicationTeamLaunchProfileEditor.vue:30` sets it, so design R-005 holds |
| CR-004 (Low) | Resolved | `applications.md:299` now says the line "is removed at start and never read". `grok_build_runtime.md` › Known limits drops "Application launch is not yet runnable". `agent_runtimes.md` › Application Launch Readiness describes the new rule. A search of the docs for the old "unsupported" claim (outside `tickets/`) finds none |

### Delta Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of the widened readiness check | 1 | Pass | Each newly reached runtime, traced through the validator's whole sequence (registered → availability → catalog → credential):<br>• Antigravity signed in: runnable. Signed out: stops at availability with the sign-in issue, without reading the catalog (the test asserts `catalog` is not called). Another `agy` failure: unavailable, as before.<br>• Grok: availability is not sign-in based, so the credential read decides. Signed out → `SIGN_IN`; unknown → no cause.<br>• Relayed node: the reader's relayed reading decides (R-007, accepted). |
| One owner per fact | 4 | Pass | Sign-in is read only by `AgentRuntimeSignInReader` (the adapter passes it through; no new command runs in the adapter); a signed-out verdict reuses the launch rule's meaning, not a copy of its code |
| Dependency graph | 5 | Pass | No new module pair. The source imports added are `stores → localization/runtime` and `components/applications → composables`, which earlier modules already use (`appUpdateStore.ts`, 23 components). The adapter already imported `RuntimeKind` and the reader type. The tests import `AgentRuntimeSignInReader` (test code). |
| Interface | 6 | Pass | `SignInRuntimeKind` narrows the authority to the three login-owned runtimes; the `switch` statements stay exhaustive (Codex per workspace and DeepSeek key unchanged) |
| Dead code / legacy | 9, 10 | Pass | oxlint `no-unused-vars` over the 7 changed source files: no hits. No compatibility branch: the old `claude_process` kind is replaced, not aliased |
| Tests | 11 | Pass | Adapter: signed in, signed out and unknown for both runtimes; distinct cache keys; the relayed reading through a real `AgentRuntimeSignInReader`. Validator: signed out vs another disabled runtime; no cause for an unknown reading or a runtime without an owner. The Grok registration expectation was rewritten. Web specs cover the prop default and the localized texts. The handoff records 13 of the 56 cases failing with the two readiness files set back (IMP-14 control) |
| Recorded checks reused | — | Reused, not rerun | IMP-14..IMP-18 ran on the delta's code (`bfa2dfe0d6` changes only ticket documents after `a8db055ba1`). My checks: reading the diff, oxlint on the changed files, and greps for stale references |

Candidate rejected: the adapter comment and `agent_runtimes.md` say "read once per process", while the cache is per check (R-006). In context the phrase contrasts process scope with Codex's per-workspace scope (`cwd: process.cwd()`). It does not claim a process-wide cache, so there is no material consequence: Reject.

### Review Scorecard (round 3)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10/10. Each score rose only because its cited finding is resolved and verified in the code at `bfa2dfe0d6`.

### Latest Result

- Review Decision: `Pass`. No open findings.
- Recommended Recipient: API/E2E (primary); implementation engineer (informational).
- API/E2E readiness:
  - Rerun API-06 (the whole server E2E). It needs the scripted Antigravity to answer `agy models` as signed in under QR-003's clean HOME; the standalone host's "Not signed in" refusal came from that read.
  - Then run the Next Round cases API-01, API-02, API-03, API-05, API-07 and API-08.
  - Readiness behavior worth a real run: an app whose team is set to Antigravity or Grok, signed in → runnable; signed out → the sign-in notice (`agy` / `grok login --oauth`), not "unavailable".
- Follow-ups added by this review: none. FU-004 (whether to keep the pre-start check) was recorded by the Solution Designer.

## Failure-Origin Review (round 2, CRR-002): resolved by round 3

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-001 Fail, case API-06: the whole server E2E. Branch `codex/autobyteus-774-api-e2e` at `5ea061bc80`; it validated `1c7177b39f`, whose code is `19d767ec23`.
- Failure context:
  - Reports (on the API/E2E branch, and in their clone):
    - `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/api-e2e-execution-coverage-report.md`
    - `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/api-e2e-coverage-investigation.md`
  - Evidence: `evidence/api-e2e/API-06/failures-excerpt.txt` and `control-required-skip.log`.
  - Result: `Test Files 6 failed | 147 passed`, `Tests 12 failed`.
  - Every launch was refused with `Credential readiness is unsupported for model runtime 'antigravity_cli'`. The standalone host refused with `configuration-probe/slot:probeTeam: Not signed in on this node. Run \`agy\` to sign in.`
- Scope: only the readiness path and the failing fixture. No general review of the suite.

### Scenario Basis

- The failing suites exist at base: application run control, deletion, request, configuration, runs outside collaboration and standalone configuration. They launch an app whose agent and team run on the scripted Antigravity CLI. They pass at base.
- The supported product scenario behind the cause is a Supported Normal Scenario:
  - REQ-013: "The owner can always change runtime … of every application's agent, team and team members".
  - So an owner can set an app's agent or team to Antigravity or Grok in Configure. The app's next run must then start when that runtime is signed in.
  - Witness: REQ-013 itself, and the Configure runtime menu, which lists every runtime of the node. The test does not establish this scenario.

### Origin

How each fact was established:

| Fact | Evidence | How |
| --- | --- | --- |
| At base only slots declaring `required: true` were checked; a slot declaring `required: false` or no key skipped readiness | base `application-launch-configuration-service.ts:113-124` (`views.filter((view) => view.slot.required)`); base parser `application-manifest.ts:397` (`required` → `null` when absent) | Read |
| This change checks every entry, as approved | head `application-launch-configuration-service.ts:109-122`; REQ-014; design spec lines 112 and 439 ("every entry counts toward readiness") | Read |
| The fixture's two slots declare `required: false` and run on the Antigravity CLI | base and head `tests/fixtures/application-configuration/build-package.mjs:121, 151` | Read |
| Credential readiness answers `unsupported` (not configured, no `missing`) for `antigravity_cli` and `grok_build` | `application-provider-credential-readiness-adapter.ts:104-106, 151-155`; unchanged since autobyteus-55 (`017ab39c28`), as is `application-launch-host-capability-validator.ts:163-188` | Read |
| The node can already read both runtimes' sign-in | `AgentRuntimeSignInReader` (`runtime-management/agent-runtimes/agent-runtime-sign-in-reader.ts:46-50`) dispatches to every strategy, including `antigravity-agent-runtime-strategy.ts:43` and `grok-agent-runtime-strategy.ts:34` `readSignIn`. Settings › Agent Runtimes uses it (`agent-runtime-status-composition.ts:42`). The web readiness notice already names their sign-in commands (`applicationLaunchReadinessNotice.ts:12-17`) | Read |
| Skipping the readiness loop turns the suites green | API/E2E control in dist, restored and `cmp` identical: run-deletion 4/4, run-request 1/1 | Measured (API/E2E) |

Conclusions:

- **Cause.** The approved "every entry counts" makes the readiness check cover the fixture's `required: false` Antigravity slots. Credential readiness has always answered `unsupported` for Antigravity and Grok, and `unsupported` counts as not runnable. So every app whose agent or team runs on Antigravity or Grok is refused, even when that runtime is signed in.
- **Not an implementation defect.** The code does exactly what the design says.
- **Not only a stale test.** No Antigravity-backed fixture can ever pass the check. The six suites need the scripted Antigravity's `HOLD_TURN`, `ECHO_INPUT` and `CALL_TOOL`.
- **Pre-existing for shipped apps.** Shipped apps declare `required: true`, so they were already checked. At base, an owner who set Lead Radar to Antigravity or Grok was refused the same way. AC-016's "every shipped app unchanged" holds.
- **What this ticket did.** It removed the only path on which an Antigravity-run app could start: an optional slot. It also states, in REQ-013, that the owner can choose any runtime. Since the requirements and design approve both, the gap belongs to the design: the design kept the adapter ("Keep", design spec line 644) without checking which runtimes it cannot answer for.

### Review Gap

- This is partly an earlier review gap. My implementation review (CRR-001) traced readiness as designed but did not check which entries the widened check newly covers.
- Source evidence that should have been caught:
  - the removed `requiredViews` filter (base `application-launch-configuration-service.ts:113`);
  - the fixture's `required: false` slots on Antigravity (`build-package.mjs:121, 151`);
  - the adapter's `unsupported` branch (`:104-106`).
- All three were in the repository at review time.
- The design review missed it too.

### Finding

- **CR-005 (High, Design Impact).** Readiness refuses every app agent or team on Antigravity CLI or Grok Build, now including the fixture slots the change brought under the check. It blocks API-06 (six server E2E files) and the next round's browser probes. It also blocks REQ-013's normal path for those two runtimes.
- Protects: REQ-013, REQ-014, and the preserved behavior of the application run suites.

### Classification And Routing

- Classification: `Design Impact`. Owner: Solution Designer.
- The Solution Designer decides:
  1. **The behavior.** The founder's statement (relayed by API/E2E, 2026-12-11) is that `required` stays retired and the owner sets the runtime in Configure before running. Two options were given:
     - (a) read Antigravity and Grok sign-in as Codex and Claude are read;
     - (b) let "cannot tell" not block a start.
   - I recommend (a). It uses the existing sign-in strategies, and the web notice already expects `SIGN_IN` for both.
   - (b) weakens a refusal that exists to stop runs that would fail, for a fact the node can already read. It would also need approval as a behavior change.
  2. **Scope.** The adapter answer is old code, in credential readiness rather than in what this ticket changes. But this ticket's change makes it block the ticket.
     - Under ticket-scope.md ("An old bug in code the ticket calls makes an in-scope acceptance criterion fail"), it is this ticket if the Solution Designer counts readiness as functionality the ticket changes (the ticket changed which entries count). Otherwise it is a prerequisite with its own Task first.
     - My reading: this ticket. The fix is one adapter mapping plus its unit spec, inside the readiness path the ticket already changed.
  3. **The fixture.** With (a), the E2E fixtures' scripted Antigravity must read as signed in under QR-003's clean HOME. The standalone host's "Not signed in" refusal shows it does not do so today. The fixture work belongs to API/E2E.
- CR-001..CR-004 (Low) are unchanged.
- The implementation-review result of round 1 (below) stays as the record of the source review. Its Pass no longer stands as the latest result.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/autobyteus-774-applications-page/requirements-doc.md` (approved SR-004; QR-003 added at `01d0276b97`)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (AF-01..AF-24, via the design's citations)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-006), in full
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md` (Implementation Fidelity Boundary)
- Relevant Solution Revision IDs: SR-004 (requirements), SR-006 (design)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass, AR-005 Low)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (including the QR-003 environment section at `01d0276b97`)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff IR-001, range `f527ea0a18..0ea17e3b9c`, extended to `01d0276b97` (ticket documents only, QR-003)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Five packages, a published SDK contract, the REST surface and a persisted-data read rule changed, as the design classifies. No escalation trigger fired: no new run-settings prop beyond the two additions; no app backend reads a removed field (IMP-12, and my grep of `applications/*/backend-src` and `computer-desk/src`: they read only `effectiveConfiguration.executionResourceRef`, whose shape is unchanged).

## Review Scope

- Changed implementation and behavior reviewed: every changed source file in `f527ea0a18..01d0276b97` outside `tickets/` (196 files; 4,054 insertions, 8,090 deletions), read from the commit (`git show`/`git diff`), not the working tree. The worktree had only untracked build output (`*/dist/`) and a server log.
- Files and areas reviewed:
  - SDK contracts `manifests.ts` and `execution-resources.ts`;
  - server manifest parser and bundle provider; launch configuration (service, normalizer, baseline builder, stored reader, standalone validator, diagnostics); override store; REST route, platform-runtime contract and binding; host service; GraphQL types; capability removal; retired setting; server-settings registration;
  - web page store, page, cards, menu, info, install and remove dialogs; always-on removals (stores, middleware, navigation, full mode, strip, left panel); Settings and `ApplicationRunsCard`; the Configure panel, slot, agent and team editors, folder row, `applicationRunSettings.ts`, `applicationLaunchProfile.ts`, the readiness notice; `RunMemberRow.vue`; localization;
  - devkit template, in-repo manifests, docs.
- Explicit exclusions: test and probe files are read only for readiness and stale references. Generated `generated/graphql.ts` and the icon bundle were not reviewed line by line (guarded by `codegen:check` and `icons:check`, IMP-04).

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes (UC-001..UC-014, REQ-001..REQ-016, AC-001..AC-018, QR-001..QR-003).
- Design spec's use cases and production paths verified against the implementation: Yes, every DS-001..DS-011 and design walk, including (a)–(c), traced to code (table below).
- Design review report and round confirmed: ARCH-REV-002 Pass. AR-005 is fixed: `application-standalone-package-validator.ts:83-95` resolves with its own resolver.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `pages/applications/index.vue` `onMounted` → `applicationsPageStore.open()` (`stores/applicationsPageStore.ts:53-80`): catalog fetch first (all windows), `access.initialize()`, then `listing.open()` and packages for owner windows. Installed cards come from the catalog; Available is listing items with `installedPackageId === null && version !== null`. Banners for UNVERIFIED, UNREACHABLE, error, loading, empty and all-installed are in the Available section (`index.vue:94-129`) |
| UC-002 | Confirmed | `ApplicationAvailableCard` (`:disabled="!canInstall"`, needs-newer branch) → `page.install` (`applicationsPageStore.ts:89`) → `listing.install` (returns the listing after the install) → catalog and packages refresh → `mark('installed')` |
| UC-003 | Confirmed | `ApplicationCard` Update shows when `listingItem.updateAvailable`. The server sets it only when the entry is runnable and newer (`application-packages/listing/application-listing-service.ts:115`); unverified records carry `false` (`:132`). `page.update` → refresh; `failedUpdateOf` adds "Version x is still installed." |
| UC-004 | Confirmed | `ApplicationCardMenu` Remove (only when `pkg.isRemovable` and not built-in) → `askRemove` kinds listing / file / folder / folderMany (`applicationsPageStore.ts:119-131`) → `ApplicationRemoveDialog` → `confirmRemove`: `listing.remove` or `removeApplicationPackage` + `listing.read(false)`, then the catalog. The node path is unchanged, so data is kept |
| UC-005, UC-006 | Confirmed | `ApplicationInstallDialog`: file → `installFile(file, replace)`; `APPLICATION_ALREADY_INSTALLED` → Replace prompt; folder → `importApplicationPackage`; Browse… only where `canUseLocalFolderPicker`; `markNewInstalls`. Reload: menu → `page.reload` → "Reloaded" for 4 s |
| UC-007 | Confirmed | `isOwner` (`applicationsPageStore.ts:43-51`): `needs_connecting` (non-embedded) or `notOwner` of listing or packages. `open()` returns before owner-only reads for `needs_connecting`. The card hides source, menu, Update, needs-newer and not-listed for a non-owner window (`ApplicationCard.vue` `props.owner &&`); the owner note names the node with the Nodes link |
| UC-008 | Confirmed | `useShellPrimaryNavigation.ts:127` keeps `isFeatureAvailableInRuntime('applicationIframe')`; the full-mode feed is retained only under the same gate (`fullMode/ApplicationFullModeHost.vue:177`) |
| UC-009 | Confirmed | `retiredSettingNames` + `ENABLE_APPLICATIONS` (`app-config-setting-policy.ts:19-20`) → `discardRetiredSettings` → `AppConfig.delete` removes the `.env` line (`app-config.ts:501-516, 527-531`); writes refused (`:546-548`). Tested for true/false with the file content (`app-config.test.ts:408-425`) |
| UC-010 | Confirmed | `pages/settings.vue`: section, nav item and import removed; `validSections` no longer has `applications`, so the old query falls to the default. `ApplicationRunsCard` keeps the base card's save and rollback logic line for line |
| UC-011 | Confirmed | Capability gates removed from `applicationStore`, `applicationHostStore`, full mode, strip and left panel; nothing else in those paths changed |
| UC-012 | Confirmed | Nothing reads the listing at start. `ensurePrimaryNavigationReady` (capability read) is gone. The listing is read only by `page.open/refresh/install/update` and `listing.read` |
| UC-013 | Confirmed | `index.vue` watch on `windowNode.bindingRevision` → `page.open()`; `listing.open()` resets its state on a new binding revision (`applicationListingStore.ts:62-69`) |
| UC-014 | Confirmed | Server: `getApplicationLaunchConfigurationView` → `buildPackageBaseline` (resolver once, `resourceName`, `PACKAGE_RESOURCE_UNAVAILABLE` with `localId`) → stored reader (launch profile only) → `normalizeApplicationLaunchOverride` (no restriction; `realignSavedMembers`) → overlay → host capability. PUT `{launchOverride}` → same evaluation → store writes `resource_ref_json` NULL. Web: panel (GET; PUT `{launchOverride: buildLaunchProfile(draft)}`; DELETE) → slot editor (`resourceName`, initials) → agent or team editor on `RunSettingsCard` / `RunMembersSection` with `applicationRunSettings` W1–W6 |

Design walks traced to code:

- W1: `applyRunChange` model.
- W2: `withConfig`.
- W3: `applyRunReset`. A Thinking reset is offered only when the model follows, because `runMemberTree.customization` sets `thinking: !model && …`.
- W4: the card compares `values` and `parentValues`.
- W5: `followTeamModelChange`, wired in `ApplicationTeamLaunchProfileEditor.updateTeam`.
- W6: `buildTeamLaunchProfile` filters with `hasOwnRunFields`.
- The web member parent matches the node overlay rule by rule:
  - `profileValues(defaults, leaf)` against `applyTeamLeafOverride`;
  - the member's own `llmConfig` wins;
  - otherwise the defaults' `llmConfig` applies unless the member owns a model;
  - otherwise an own runtime or model gives `null`, and the leaf's config applies last.
- Walks (a) and (b) end with `/writer` cleared, because its effective model equals the team's previous model.
- In walk (c), the member keeps its own model, and W4 shows it as customized.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001..UC-006 | User | Owner | Manage apps on one page | Applications page | Normal | DS-001..DS-004 above | As AC-001..AC-006 | Requirements | Supported Normal | Use |
| S-02 | UC-007, REQ-005 | User | Window without credential, or one whose credential the node refuses | Use installed apps | Applications page | Normal | `isOwner` false; no owner requests | Owner note, no controls | NA-7 | Supported Normal | Use |
| S-03 | UC-005/006, REQ-002 | User | Owner (zh-CN) whose reload or remove of a file or folder install is refused for lack of the owner credential | Reload or remove | ⋯ menu | Explicit Edge | `packages.run` owner refusal sets `notOwner` with an empty `error` (`applicationPackagesStore.ts:83-87`) → `page.failures` fallback text | Failure line on the card | Code; credential revoke exists (Nodes) | Supported Explicit Edge | Use |
| S-04 | UC-014, REQ-010/013/015 | User | Owner | Configure the app's agent or team | Configure panel | Normal | DS-007/DS-008 | Saved; next run uses it | Requirements | Supported Normal | Use |
| S-05 | REQ-010, design R-005 | Contract | Design R-005 | Normal runs keep today's member rows | Run settings of any normal team run below 640 px | Contract | `RunMemberRow.vue:119` | Unchanged for normal runs | Design spec `:824` | Supported (contract) | Use |
| S-06 | UC-003 then UC-004 | User | Owner | Updates, then a Remove of the same app fails | Card | — | `updateFailed[listingId]` is never cleared (`index.vue:182-193`), so a later remove failure also shows "Version x is still installed." | The extra line is true (the version is still installed) | Code | Technically possible, no material consequence | Reject |
| S-07 | UC-014 | User | Owner | A saved row of an earlier other-resource choice of the other kind (agent ↔ team) | Configure | — | Kind mismatch → `SAVED_OVERRIDE_MALFORMED` | — | REQ-014: every app lists one entry of one fixed kind; no mixed-kind entry ever existed | Not Reachable | Reject |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Unused parameter `applicationIdByTeamId` and the map built only for it, in a file the change edits | Principle 17 (dead code in touched files) | — | Dead code in a touched file | oxlint `no-unused-vars` at head and at base, `file-application-bundle-provider.ts:275, 341-353` | Promote | This ticket | CR-001 |
| C-02 | New and kept English literals on user-visible failure and readiness lines | S-03; REQ-002 (every message as Settings showed it, localized) | Owner refusal, or a catalog read error | Card failure line / Enter blocking reason in English in a zh-CN window | `applicationsPageStore.ts:113,147`; `ApplicationTeamLaunchProfileEditor.vue:207` | Promote | This ticket | CR-002 |
| C-03 | Addition 3 (no avatar indent below 640 px) is unconditional, which changes every normal run's opened member rows | S-05 | Opening a member's row below 640 px in a normal run | Visible change outside UC-014, with no recorded deviation from R-005 | `RunMemberRow.vue:119`; design `:824` | Promote | This ticket | CR-003 |
| C-04 | Server doc says the `.env` line is "left untouched"; the code removes it | UC-009, AC-008 | Reading the doc | A wrong statement in a doc this ticket wrote | `docs/modules/applications.md:299` vs `app-config.ts:527-531`, `app-config.test.ts:417` | Promote | This ticket | CR-004 |
| C-05 | `projects-feature-probe.mjs` still queries `applicationsCapability` and waits for `applications-feature-toggle` | Removal plan (probes of removed behavior) | Running the Projects probe | The probe fails at `:627` / `:633` | `projects-feature-probe.mjs:151, 627, 633, 639` | Promote as API/E2E readiness item (API/E2E-owned probe work, as the handoff already defers the other two probes); not an implementation-source finding | This ticket | Named for API/E2E |
| C-06 | `updateFailed` flag kept in the page component, never reset | S-06 | — | No material consequence | — | Reject | — | — |
| C-07 | Brief owner-flash: before `access.initialize()` resolves, `isOwner` reads true and the Available section shows "Loading…" | S-02 | — | Cosmetic; no owner request is sent (`open()` awaits access first) | `applicationsPageStore.ts:53-62` | Reject (no material consequence) | — | — |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass (one Low) | All UCs traced (table above); W1–W6 and walks (a)–(c) traced; web member parent equals the node overlay. CR-002 on an edge failure path | CR-002 |
| Matches behavior-defining supplements | 1 | Pass | Labels, states and the Info-only-for-list rule match the spec; `RunSettingsCard`/`RunMembersSection`/`RunMemberRow` are reused, not copied; no `emptyModelLabel` (AF-21) | — |
| Data contract followed | 2 | Pass | Entry `{slotKey, defaultExecutionResourceRef}` (`manifests.ts`); view `resourceName` added and `selectedResourceBaseline` removed; PUT `{launchOverride}`; issue codes and `staleMembers` removed; store writes `resource_ref_json` NULL (`application-launch-override-store.ts:128`) | — |
| Persisted-data decision followed | 2 | Pass | No migration. The reader ignores `resource_ref_json`; realignment happens on read and on PUT; tolerant entry reader inside entries only (deviation recorded, reason holds) | — |
| Reusable owned structures | 2 | Pass | One `applicationRunSettings.ts` for three scopes; reuses `modelOptions.ts` and `modelConfigsEqual` | — |
| Shared-structure tightness | 2 | Pass | `ApplicationSlotDraft` is an Agent \| Team union; the SDK types are cut to the used fields | — |
| Spines preserved | 3 | Pass | DS-001..DS-011 as designed. The resolver is called once per entry in the service (`application-launch-configuration-service.ts:211-240`); the builder takes the resource | — |
| Off-spine concern clarity | 3 | Pass | Owner predicate in the page store; readiness notice off-spine | — |
| Design health assessment preserved | 4 | Pass | The two files at or over the limit shrank (configuration service 498 → 328; team editor 515 raw → rewritten, 200 effective) | — |
| Ownership boundaries / one owner per fact | 4 | Pass | The package shape is decided by the parser alone (the service and validator checks are gone); realignment by the normalizer alone; the web shows what it gets; the page store owns page-only action state; listing busy and failures stay in the listing store | — |
| Capability reuse | 4 | Pass | Listing, packages and catalog stores reused; the retired-setting mechanism extended | — |
| Repeated coordination | 4 | Pass | — | — |
| No duplication | 4 | Pass | The member-parent rule mirrors the overlay by the design's pass-2 verdict (the node applies, the web decides what to save); checked equal rule by rule | — |
| Empty indirection | 4 | Pass | `ApplicationFolderRow` lays out a row (a facade the design lists); no forwarding layers | — |
| Authoritative Boundary Rule | 4 | Pass | REST → host service → configuration service; cards → page store; editors → card family (no `ChatModelMenu` imports) | — |
| Dependency graph | 5 | Pass | `ts.preProcessFile` module graph (type-only imports included) of base `f527ea0a18` vs head `01d0276b97`, collapsed to modules. Added edges are all planned: `components/applications → components/run-settings, utils/runSettings, types/runSettings, services/applications, types`; `utils/application → utils/runSettings, types/runSettings`. Removed edges: everything to `application-capability`, the middleware, `components/applications → components/agentTeams`. There is no reverse edge from `components/run-settings`, `utils/runSettings` or `types/runSettings` into `components/applications` or `utils/application`, so no new cycle | — |
| Visible dependencies | 5 | Pass | The resolver is passed to the service by `create-application-orchestration-services.ts:171`; the validator builds its own; no new lookup | — |
| Interface clarity | 6 | Pass (one Low) | REST per `(applicationId, slotKey)`; page-store actions name listing vs package IDs. CR-003: the shared row's new behavior has no switch, so normal runs change too | CR-003 |
| SoC / file responsibility | 7 | Pass | Audit below | — |
| File placement | 7 | Pass | Moved `ApplicationRemoveDialog` under `components/applications`; `components/settings/applications/` gone | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming | 8 | Pass — deviation recorded, reason holds | `slotKey` / `executionResourceSlots` kept as frozen package names (design Terminology); new code says `resourceName`, `resourceNames` | — |
| Patch-on-patch | 9 | Pass | Rewrite, not layering | — |
| Test scenarios clear | 11 | Pass | Specs for parser (Lead Radar-shaped entry), normalizer realign, service `resourceName` / old shared row, app-config retirement, page store owner and non-owner, W1–W6 walks | — |
| Fixtures and helpers | 11 | Pass | `applicationSetupFixtures.ts`, `applicationsPageTexts.ts` | — |
| No stale tests in changed scope | 11 | Pass | Tests that assert the removal (`projects-schema.test.ts:56-57`, REST 404s, settings nav absent) are behavior assertions, not stale | — |
| API/E2E readiness | 11 | Pass, with a required API/E2E item | Whole web suite, server unit and integration, devkit and contracts ran (IMP-03, -05, -09, -11, -07). Probe work beyond the handoff's two: `autobyteus-web/tests/e2e/projects-feature-probe.mjs:151, 627, 633, 639` queries the removed `applicationsCapability` and waits for the removed `applications-feature-toggle` (C-05) | API/E2E |

## Source File Size And Structure Audit

Effective lines (non-blank lines not starting with a comment marker, `/tmp/cr774/eff.sh`), base → head, for the largest changed source files. Every other changed file is smaller.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/services/server-settings-service.ts` | 478 | 473 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/application-bundles/providers/file-application-bundle-provider.ts` | 454 | 451 | Pass | Pass | Pass | Pass | CR-001 (dead parameter) | Remove |
| `autobyteus-server-ts/src/application-orchestration/services/application-orchestration-host-service.ts` | 451 | 437 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/pages/settings.vue` | 421 | 407 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue` | 453 | 372 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/application-platform/launch-configuration/application-launch-configuration-service.ts` | 498 | 328 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/stores/applicationHostStore.ts` | 347 | 328 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/applications/ApplicationCard.vue` | 119 | 259 | Pass | Pass (+140) | Pass (one card) | Pass | — | — |
| `autobyteus-web/components/applications/setup/ApplicationTeamLaunchProfileEditor.vue` | 482 (515 raw) | 200 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/pages/applications/index.vue` | 68 | 190 | Pass | Pass (+122) | Pass | Pass | — | — |
| `autobyteus-web/stores/applicationsPageStore.ts` | new | 135 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | The tolerant entry reader is the recorded, version-agnostic reader (design deviation; Principle 4). Ignoring `resource_ref_json` is a read rule, not a dual path. No version branch |
| No legacy old-behavior retention | Pass | Grep of `supportedLaunchConfig`, `selectedResourceBaseline`, `SAVED_MEMBER_TOPOLOGY_STALE`, `applicationsCapability`, `setApplicationsEnabled`, `SELECTED_RESOURCE_`, `staleMembers`, `previewSelectedApplicationResource`, `selection-preview`, `available-execution-resources`, `hasDiscoverableApplications`, `slotLetsUserChoose`, `PACKAGE_DEFAULT_MISSING`, `PACKAGE_RESOURCE_NOT_ALLOWED`, `SAVED_RESOURCE_` over source finds only the retired list, the parser's comment and docs that name them as retired |
| Dead code removed in touched files | Pass (one Low) | oxlint `no-unused-vars` over the 54 changed source files finds two hits, both pre-existing: CR-001 (dead) and an unused `catch (error)` binding in `server-settings-service.ts:438` (logging style, not dead code). Localization: every `applicationsPage.*` key is used, en and zh-CN match, and no orphaned keys remain in `applications.ts` |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Action |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/application-bundles/providers/file-application-bundle-provider.ts:275` parameter `applicationIdByTeamId`, and its map built at `:341-347` and passed at `:353` | DeadCode | oxlint `no-unused-vars` (base and head); the parameter is never read in `validateApplicationOwnedRecord` | Dead code in a file this change edits (Principle 17) | Remove the parameter and the map (CR-001) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the ticket rewrites the application docs (AC-011). One line it wrote is wrong.
- Files or areas affected:
  - `autobyteus-server-ts/docs/modules/applications.md:299`: "an existing `.env` line is left untouched and not read" — the code removes the line at start (`app-config.ts:527-531` → `delete` → `removeEnvironmentAssignmentFromFile`; `app-config.test.ts:417` asserts it). It should say the line is removed at start (CR-004).
  - `RELEASE.md`: wording change only ("the Applications page"), as the handoff notes for delivery.
  - Comments that say a component "holds what Settings → Applications did" are history notes, not stale descriptions; they are acceptable.

## Additional Material Premise Validation

None new or reclassified.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 9.5 | CR-002 (Low) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 9.5 | CR-003 (Low) |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 9.2 | CR-001 (Low), CR-004 (Low) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 9.8/10. Every category is at or above 9.2.

## Findings

### CR-001 — Dead parameter and map in the bundle provider (Low, category 10)

- Protects: Principle 17 (no dead code in touched files); candidate C-01.
- Problem: `validateApplicationOwnedRecord(record, applicationIdByTeamId)` never reads its second parameter. `finalizeValidRecords` builds `applicationIdByTeamId` (`file-application-bundle-provider.ts:341-347`) only to pass it (`:353`). The file is edited by this change (base `:156-158` removed). oxlint reports it at base and at head.
- Action: remove the parameter and the map.
- Classification: `Local Fix`, implementation.

### CR-002 — English literals on user-visible failure and readiness lines (Low, category 1)

- Protects: REQ-002 (the page's messages as Settings gave them, in the window's language); scenario S-03; candidate C-02.
- Problem:
  - `applicationsPageStore.ts:113` (`'The folder could not be reloaded.'`) and `:147` (`'The application could not be removed.'`) are new fallbacks. They show on the card when `packages.error` is empty. That happens on an owner refusal (`applicationPackagesStore.ts:83-87` sets `notOwner` and leaves `error` empty), so a zh-CN window shows English.
  - `ApplicationTeamLaunchProfileEditor.vue:207` keeps the old English blocking reason `'Current model descriptors could not be verified.'` in a file this change rewrote. It shows under Enter when a runtime catalog read fails.
- Action: use localized texts (catalog keys, as the components do).
- Classification: `Local Fix`, implementation.

### CR-003 — Addition 3 changes every run's member rows, contrary to design R-005 (Low, category 6)

- Protects: design R-005 ("The two additions are prop-driven and default to today's behavior"); the Scope Guardrail (in configuration only UC-014 changes); candidate C-03.
- Problem:
  - `RunMemberRow.vue:119` changes the opened member's indent to `pl-3 sm:pl-[3.25rem]` for every member row.
  - Normal agent-team runs on a window under 640 px therefore lose the avatar indent too.
  - The handoff lists this as one of "the two designed additions" without noting that it is not prop-driven.
  - Addition 2 does default to today: it is driven by `node.fields`, and every normal row's fields include `approval` (`MEMBER_RUN_SETTING_FIELDS`, `PLACED_TEAM_RUN_SETTING_FIELDS = ALL`).
- Action: either drive it by a prop or field (the application editors opt in), or record the deviation and its reason in the handoff. A recorded reason, such as "the spec states it for the shared row on a phone", is for the Solution Designer to accept.
- Classification: `Local Fix`, implementation.

### CR-004 — Server doc misstates the retired `.env` line (Low, category 10)

- Protects: UC-009 and AC-008 (the line is removed at start); candidate C-04.
- Problem: `autobyteus-server-ts/docs/modules/applications.md:299` says the line "is left untouched and not read". The code and its test remove it.
- Action: correct the sentence. Delivery's documentation sync can do this if no implementation round comes first.
- Classification: `Local Fix` (doc).

## Follow-ups

- Follow-ups this review added: None. (FU-001..FU-003 already recorded upstream.)

## Classification

- N/A (Pass). The four Low findings are bounded implementation and doc corrections.

## Recommended Recipient

- `Pass` → API/E2E (primary), with the implementation engineer notified (informational).

## Residual Risks

- R-003 (old llmConfig-only rows read with the overlay's rule) stays as the design accepted it.
- The web member-parent rule mirrors the node overlay. They agree today, rule by rule. A future change to `applyTeamLeafOverride` must change `profileValues` callers in `ApplicationTeamLaunchProfileEditor.vue` too (the design's pass-2 "separate owners" verdict). The W1–W6 specs and an AC-013/AC-017 probe reading the launched config are the guard.
- Probes not yet rewritten: `application-listing-probe.mjs` and `application-setup-without-default-runtime-probe.mjs` (named by the handoff), plus `projects-feature-probe.mjs` (C-05).

## Latest Authoritative Result

- **Superseded.** The latest result is round 3 (CRR-003) at the top of this report: Pass, 10/10, with CR-001..CR-005 resolved.

Round 1 implementation-review result, kept as a record:

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.8/10. Category 1: 9.5 (CR-002). Category 6: 9.5 (CR-003). Category 10: 9.2 (CR-001, CR-004). Every other category: 10.
- Recommended Recipient: API/E2E
- Notes:
  - Reviewed at `01d0276b97` (code unchanged since `19d767ec23`). No node was started by this review; QR-003 does not apply to it.
  - Checks run by the reviewer: oxlint `no-unused-vars` over the 54 changed source files, plus the base versions of the two hit files; the module-graph diff with a `ts.preProcessFile` parser; greps of removed names; the localization-key sweep; effective-line counts.
  - The implementer's recorded suites were reused: no code changed after their runs except `2b1e2aa870`, which IMP-13 covers.
  - The 1-minute load was about 52, so no heavy suite was rerun (TESTING › Machine load).
