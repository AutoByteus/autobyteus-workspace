# Implementation Handoff — autobyteus-836: phone composer fold

## Upstream Artifact Package

January scope replaces December. Approved requirements SR-009 + **REQ-REL-001** SR-011, design SR-010, investigation B-01…13, round 3 Product ui-ux-spec.md (9871168d), solution-handoff.md and solution-revision-record.md. No architecture review selected; ARCH-REV-002 and any December evidence are superseded. Target personal, base b48cd48868 on codex/phone-fold-composer-836. Direct Medium / Low.
Delivery: one beta **after validation and merge** per RELEASE.md (AC-018 GitHub pre-release incl. Android, TestFlight upload, server image; AC-019 tell founder version and how to try). A beta already containing the change from another ticket counts; no duplicate, stable release or store review.

## Test Impact Plan

Initial plan before source edits (2027-01-01). TESTING.md / TEST-CATALOG.md; enumerated with pnpm -s test-catalog:files phone composer conversation-view user-action-requests others, plus extensions agent-runs. All existing cases Still Valid except updates named here. No obsolete guarantees. No catalog reach trigger: no removal, change to reported Stop/status, server input, shared test infrastructure, stored data, runtime or contract.

- phone: run screen, viewport, keyboard, request interaction. **Add** AgentEventMonitor.phoneFold.spec.ts (real region/textarea and local + remote form variants, focus within tap, run reset, no box, desktop and iPad AC-001/003/009/014), usePhoneComposerFold.spec.ts (selection, controls, redraw, long press, rotation, keyboard and Android Back, dictating, card typing, notice, settling AC-001/002/004/011–014), PhoneFoldedComposer.spec.ts (dot, accessible name, Stop with and without draft AC-005/006). Exercise keyboard shown with the fold; keep node desktop height and scroll restore suites unchanged; check run viewport entry/exit. **Needs Update** AgentEventMonitor.mobileFileOpen.spec.ts if its target lacks the read subject.
- composer: **update** agentPrimaryAction.spec.ts to add Stop independent of draft, waiting vs sendable (AC-005/006). Keep form, submission, interrupt, upload, voice and menu contracts; no diff in the form (AC-009).
- conversation-view: **add** opt-in feed resize, pending scroll and reader position (AC-017). Keep touch, history, latest and message rendering tests.
- user-action-requests: keep web request cards and field-in-view cases (AC-002/012); no change to answers or server.
- extensions: exercise the voice getter through the monitor and keep voice store tests (AC-011); no extension changes. agent-runs: monitor hosts and file links; **update** remoteRunFiles fixture if needed, not lifecycle.
- others: required whole-tree checks. Run script, server unit and web units; integration, harness and probe layers to API/E2E.
- Cross-group search: git grep across specs/tests and probe sources for AgentConversationFeed, AgentEventMonitor, MobileRunTargetView, agentPrimaryAction/resolveAgentPrimaryAction/hasSendableDraft, useMobileKeyboardScrollRestore/useKeyboardHeight/useKeyboardResizesContent/isTextField, voiceInputStore and phone-conversation. Include extra web spec hits (builder, app, workspace, project, Team/Org, interrupt and input-state consumers). Keep font audit, composer voice lifetime, extension, avatar, project and settings probe hits; behavior they assert unchanged. No public name removed or renamed.
- Real actions: a reader frees space, starts a draft while work continues, answers a card, dictates, reopens with a habitual double tap or scrolls back. Ordinary sequences; only notice recovery needs one coincidence (lost delivery). Real keyboard, touch and layout cannot be proved in jsdom: inspect production phone at standard/largest, Android Chrome and Android app (AC-004/012/017), iPhone Simulator (AC-016); request independent MSP-836-* coverage incl. AC-013/015. Founder checks physical iPhone. No server, native wrapper, release code, provider, other screen or unrelated feature behavior changes; leave their suites to their owners. No new workspace import/build input.
- Search correction: remoteRunFiles is now in user-files (not agent-runs); added user-files to the catalog selection. Keep the existing file-opening checks and supply both phone fixtures with a live target's browse subject. Add viewport entry/exit in MobileRunScreen.spec.ts; monitor uses voice store's real getter.
- Final selection: IMP-01 (214 catalog web-nuxt files plus 26 cross-group hits incl. build-release/buildIconBundle; no additional behavior change), IMP-03 (others script and server unit); IMP-02 both typechecks; IMP-04/05/07/08 builds and implementation previews. The icon generator's inputs now include ph:keyboard: regenerate the local bundle, not a network lookup. No contract, GraphQL, runtime order, launch profile, or workflow change. See Checks Run for the layers not run.

### Group Evaluation

Listed via `pnpm -s test-catalog:files phone composer conversation-view user-action-requests others extensions agent-runs user-files` before and after the additions. Count includes the non-unit layers.

| Group | Files before → after | Answer | Reason |
| --- | --- | --- | --- |
| phone | 113 → 116 | Still one feature | How phone screens and gestures work together. Add monitor, folded controls and gestures; extend run viewport and fix live subject in mobile file-open fixture. |
| composer | 36 → 36 | Still one feature | Action and draft decisions belong to message composition, not the general phone shell. |
| conversation-view | 56 → 56 | Still one feature | The feed keeps the same content visible when its viewport changes; resize cases sit with history and pinned-state cases. |
| user-files | 39 → 39 | Still one feature | Remote file-open fixture supplies the real browse subject; the behavior under test is still opening a run's files. |

No split, move or new catalog feature. Cross-group hits remain with their current owner. Unpicked groups have no changed route, UI behavior or input from this work: native packaging and deployments, backend runtimes/data, and other feature pages and tools. API/E2E owns the independent group pick and executable checks.

## Current Implementation Summary

Initial baseline **IR-001**, [implementation-revision-record.md](implementation-revision-record.md). Solution [SR-009/010/011](solution-revision-record.md) per [solution-handoff.md](solution-handoff.md), [requirements](requirements-doc.md), [investigation](investigation-notes.md), [design](design-spec.md) and [round 3 Product spec](/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md). Architecture review and record, ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. Ported selected December work, not the branch. Code and tests 95e30af6fe; 462ed975db strengthens the mounted draft/return test only.

## Routing Classification

**Confirmed: task_size Medium, architectural_risk Low** (design §Task Size And Architectural Risk). Multiple connected web owners but one run-screen behavior, no persistent or network contract, product API, security, native app, deployment or cross-screen setting change. Direct API/E2E; lightweight implementation self-review completed. Checked the diff against the owner map, gesture ordering, keyboard lifetimes, opt-in feed scroll, unchanged form and references. No new design impact. Android app resizes and the iPhone Simulator opens its keyboard; desktop and node desktop rules preserved.

## Reviewed Behavior Implementation Trace / Key Files

Paths relative to autobyteus-web, by owner in design §Target File Mapping.

| UC | Approved change or preservation | Actual production path and result |
| --- | --- | --- |
| 001, 003 | Plain tap only; space to read | AgentEventMonitor → usePhoneComposerFold checks pointer-start selection/time and original click path through the feed (including redrawn choices and entire request cards), not the document. Hides the mounted region; phone-conversation.css adds a scaled 3.75rem end clearance. |
| 017, 018 | Keyboard first; no fold while dictating | useKeyboardHeight.ts supplies useKeyboardShown from the existing per-width measure, paired with utils/textField and the tap start. Android Back restores the window even with focus retained. voiceInputStore.isDictating covers starting through transcription. |
| 002, 021 | Restore immediately, don't send | PhoneFoldedComposer → monitor region shown synchronously and its sole textarea focused in that click. For 500 ms pointer events on the box are off and mousedown cannot steal focus. Same instance, attachments and chips; no send call. |
| 004, 005 | Stop while working, signal any draft | Folded controls use the live composer target, agentPrimaryAction.resolveRunStopAction and the existing MessagePrimaryActionButton. Interrupt pending is disabled/busy. hasUnsentInput includes files without making them sendable. Dot plus localized EN/zh-CN accessible name; icon bundled. |
| 019 | Clear a request card's field and Send | Fold watches the keyboard with a focused field; v-show hides both buttons until the keyboard is gone, including after the card blurs. |
| 020 | Keep latest or reader position | MobileRunTargetView mounts useKeyboardResizesContent for this screen. AgentConversationFeed opts in via keepLatestInView, observes its own size via useSizeChange and guards early scroll events with pending(). Only the feed scrolls to latest; reader further up stays put. |
| 022, 009 | Return, run change, no composer | Watch notice, run ID and eligibility. hasComposer drives both the region and folding. No icon for read-only, application or missing-builder notices. |
| 007, 008, 023 | Preserve the form, desktop, iPad and node desktop | Form files unchanged. Phone runtime AND phone size (short side or window width under 600 CSS px) required. Existing MobileDesktopViewer keeps the focus-sensitive height and return-space callback. |

Scope Guardrail: **Yes**. No change to attaching, including the existing cross-node limitation FU-001. No other phone screen takes the setting.

## Task Design Health, Compatibility And Data

Feature; no underlying design fault found, no additional refactor needed. Confirmed the planned owner extractions: Stop, field recognition and keyboard measurement are shared, not copied. The one encapsulation exception is the approved DEC-004 region query, tested for a single textarea. No new design deviations or escalation. No fallback, wrapper, second draft model, old behavior branch or import-time listeners. Replaced the inline Stop predicate and the private text-field helper; no unused production symbols identified in the touched code or new follow-ups. Shared types remain focused. Per design §Data Contract And Persisted Data: **Not Affected**; state dies with the screen, no persisted or versioned reader, no migration.

Shared design guidance reapplied; source limits checked in IMP-03-scope.log. Largest changed source: AgentConversationFeed 496 → 500 nonempty lines, every production delta ≤125. The longer gesture spec is a test. Review of module-cycle warnings (ticket mode, origin/personal 02fd3a1d79, base b48cd48868, HEAD cc1473d258): both depth 2 (100 members) and depth 3 (117 members) report the same edges within unchanged groups. Accept both: composables/agentInput → composables/mobile/useKeyboardHeight (Vue only), → utils/textField (leaf). Neither imports the fold; these are the approved dependencies, no new reciprocal pair. Integrated gate still due after base refresh.

## Environment And Dependencies

Reinstalled with pnpm install --frozen-lockfile (pnpm 10.28.2, Node 22.23.1, macOS 26.7.5 arm64); rebuilt local contracts, frontend SDK and autobyteus-ts and prepared Nuxt. Existing pnpm workspace bin warnings for application tools and ignored @google/genai postinstall did not prevent the relevant builds. No changed dependency, codegen input, workflow or build configuration, so no fresh-start release-build trigger. Don't stage the local application's three SDK dist directories. Preview clients and servers used test-only data. Local temporary logs below are under /tmp/fold836-jan; durable excerpts and screenshots are under [evidence/implementation/january](evidence/implementation/january), **not** the December directory parent. No IMP-06 global viewport check: withdrawn.

## Frontend Rendered-Result Check

Inspected against the round 3 Product spec, existing phone run/list, Context Files and textarea, interrupt button, request cards, phone text size, jump-to-latest, icons and localization. Used the TESTING.md production mobile bundle and isolated server for IMP-05/08, and the same screen in the iOS app's packaged demo for IMP-07. Exercised by touch, not only snapshots.

- Standard: hierarchy and type unchanged in the open region. The right white circle, dark keyboard, blue dot and adjacent red Stop are clear without covering the last row; Stop goes away without moving the icon. The local bundle needed ph:keyboard (added via pnpm icons:build and checked). Largest 360×800: 54.34 CSS px button, last content bottom 707.73, icon top 725.91; the gap scales. A 95 ms second touch kept focus and the 71-character draft. No send.
- Android 15 phone: in both app and Chrome, Gboard opens, box sits above it, header remains fixed, latest gap 0 even after growing from 121 to 169 px. Reader position around 142 px survives. First plain tap dismisses the keyboard, second folds; after Back focus remains but one tap folds. A request answer hides the buttons until Back. Inspected running with a draft and tapped Stop in the app. List viewport restored.
- iPhone Simulator: one real XCTest icon tap opened the software keyboard; typed “Review” directly. iOS pans the header out of view while showing the last message and focused box, per Product's explicit Safari/iPhone keyboard exception (not Android's resizes-content behavior). AC-016 device confirmation remains with the founder on the beta.
- Dictation stages, delivered-back notice, pending Stop semantics, accessible name keys, disabled state, selection, landscape and no-composer states covered by component/state checks rather than a live microphone, screen reader, physical rotation or network outage. No claim of live provider, hardware or independent E2E validation.

## Test Impact Plan — Rule 9 Addendum

IMP-01 at 462ed975db found failures in two pre-existing cross-group hits. Before changing their tests, listed `pnpm -s test-catalog:files orgs web-shell` and inspected both groups. Only the two hits need updates; preserve exact failure text and the stale-preview assertions. No change to a product contract. Additional group evaluation:

| Group | Files before → after | Answer | Reason |
| --- | --- | --- | --- |
| orgs | 50 → 50 | Still one feature | Member submission, continued or active, is one use of the Org run under test. Align agentOrgComposerSubmission.spec.ts with the member's current handled rejection (not an exception). |
| web-shell | 64 → 64 | Still one feature | Layout hosts, navigation, common labels and localization exercise the shared shell. Isolate WorkspaceToolShell.spec.ts cases for the real Files drawer. |

- Result: Rule 9 baseline fixes in their own test-only commits. ec0b1716a8 disposes the per-test Pinia after unmount, and answers the profile query. Tracing found Pinia 9 becoming active after resetting the route for case 10: its open file used the non-blocking reload path, revealing the drawer before the intended run switch, then later cases read the wrong Org store. cc1473d258 verifies the exact member-local rejection in the conversation, distinct errors on successive refused sends and disposal on completion. Since 8c1c3343e5, agentOrgContextsStore.submit handles a refused ACK and returns not_delivered instead of throwing; activeContextStore.send awaits delivery and resolves. These were test issues; no product behavior changed. Rerun the two affected files and add the other 15 localization catalog/runtime files for the changed words. The remaining Org and shell paths do not import the fixtures; keep their original selection.

## Checks Run

All on 2027-01-01, macOS 26.7.5 arm64, Node 22.23.1. Evidence links below are relative to evidence/implementation/january. Commands, full file selections and excerpts are in those files. These are implementation checks, not independent validation.

| ID | Command / steps | Commit | Code and criteria | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | pnpm -C autobyteus-web test:nuxt (240 paths as listed) --run --maxWorkers=2 | 462ed975db | Eight groups + search hits. AC-001–006, 009, 011–014, 017 | Fail → corrected below | IMP-01-nuxt.log: 238 files pass; 9 failures in two other fixtures. IMP-01-diagnosis.log: narrow reproduction, wrong Pinia and outdated throws. All fold files passed; untouched keyboard height 10, restore 4. |
| IMP-01 | Same, two corrected files + 15 new localization selections | cc1473d258 | Shared shell, Org send refusal, words | Pass | IMP-01-nuxt.log second block: 17 files, 81 tests; with unchanged 238 files, **2,407 distinct tests in 255 files passed**. |
| IMP-02 | pnpm -C autobyteus-web typecheck; pnpm -C autobyteus-server-ts typecheck | cc1473d258 | Both TS gates, including affected tests | Pass | IMP-02-typechecks.log: 0 production errors; web 84 in 34 test files, server 711 in 242, both at their existing baselines. |
| IMP-03 | Commands in IMP-03-guards.log and IMP-03-scope.log | cc1473d258 (scope 462ed975db) | Icons, boundaries, localization, licensing, artifact hygiene, test catalog, ticket cycles, AC-009 diff | Pass | 8 rc=0; check scope diff exit=0, no new reciprocal pair. |
| IMP-03 | node --test --test-concurrency=1 (eight catalog scripts); isolated pnpm -C autobyteus-server-ts exec vitest run (others server-unit) --no-watch | 95e30af6fe; cc1473d258 | Catalog, module tool and shared source rules (incl. generated GraphQL) | Pass | IMP-03-guards.log: 116/116 scripts; IMP-03-server-units.log: 185 tests in 37 files passed. |
| IMP-04 | pnpm -C autobyteus-web build:mobile-web; pnpm -C autobyteus-server-ts build; ./gradlew :app:assembleDebug --max-workers=2 --no-daemon in autobyteus-android; pnpm -C autobyteus-web build:mobile-web --demo | 95e30af6fe | Mobile node bundle, test server, app and demo preview prerequisites | Pass | IMP-04-builds.log: no demo code on /mobile, bootstrap passed, BUILD SUCCESSFUL, 285 demo operations. |
| IMP-05 | IMP-08-preview-steps.md steps 1–2, Chrome 159 touch | 95e30af6fe | Production /mobile Largest, focus and last row, AC-001/003/013/015/017 | Pass | IMP-05-largest.log and IMP-05-{draft,double}.png: 71 chars, TEXTAREA, gap 0, top 142 when reading up. |
| IMP-07 | iPhone 17 Pro, iOS 26.1 software keyboard, native demo WKWebView. Scratch XCUITest; code and xcodebuild command in log | 462ed975db (bundle 95e30af6fe) | Production run UI in packaged demo; AC-016 Simulator | Pass | IMP-07-ios.log: TEST SUCCEEDED. IMP-07-{open,folded,keyboard,draft}.png: cursor, keyboard and then “Review” without touching the field. |
| IMP-08 | IMP-08-preview-steps.md steps 1,3–5: API 35 AVD, Gboard, adb taps in app WebView 159 and Chrome 124 | 95e30af6fe | Actual Android app + production phone route, AC-004/005/009/012/017 | Pass | IMP-08-android.log: five PASS lines; app height 841→529, Chrome 786→474. IMP-08-app-*.png and IMP-08-chrome-*.png show keyboard, reader, draft/Stop, clear card and Back. |

- Base merged this round: **No**. Diff after 95e30af6fe: only AgentEventMonitor.phoneFold.spec.ts (rerun in IMP-01), then WorkspaceToolShell.spec.ts and agentOrgComposerSubmission.spec.ts (rerun in IMP-01 second block). The other passing files, script-tool tests and rendered builds/observations exercise unchanged production code. Both type gates and cheap guards cover final test changes. Secret gate after committing evidence; see handoff message.
- Not run: independent phone cases, API/E2E, other catalog non-unit layers or unrelated server features, physical phones, live providers, release workflows and the founder's beta check. There is no model, server behavior, native development or packaging change. The two mobile preview surfaces use isolated app data; no real user node, credential or pairing traffic is in the evidence.

## Downstream Coverage Hints And Remaining Work

API/E2E: independently validate the user paths, including new `MSP-836-<n>` cases on the rebuilt production mobile bundle. Reuse unchanged results under TESTING.md. Check plain text, code/table, whitespace, landscape and selection/scroll vs a true tap (AC-001/002). A card redraws its choice before bubbling; tap inside the choice, then well away from controls. Confirm one-tap focus and draft/file/skill continuity (AC-003), working Stop ± draft and pending state (AC-005), two touches at the same icon location with text waiting (AC-013; no send), scaled clearance and latest vs scrolled-back reading (AC-015/017). A mobile touch may be retargeted to a nearby button; don't test whitespace next to one. Keep the approved iPhone exception separate from Android evidence. Release path: carry **REQ-REL-001**, AC-018/019 through delivery. One beta containing this change after validation and merge, not a second if already included by another ticket. Solution Designer tells the founder the version and steps; he checks his iPhone. No stable release or store submission.
