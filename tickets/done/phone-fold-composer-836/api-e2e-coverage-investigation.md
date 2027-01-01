# API/E2E coverage investigation — phone-fold-composer-836

## Independent Group Pick

Recorded before opening the implementation records, from SR-009 requirements, SR-010 design, Product round 3, TESTING.md and TEST-CATALOG.md, checked against b48cd48868...b36f784b30 paths.

|Group|Reason|Cross-cutting kind|
|---|---|---|
|phone|New touch and keyboard behavior on the run screen, both orientations; all other screens revert|3 (previously always open)|
|conversation-view|Feed size, gestures, renderers, scroll position|3|
|composer|Draft, attached files, tags, voice and Stop UI|3|
|agent-runs|Monitor and interrupt caller|—|
|user-action-requests|Request choice redraw and keyboard|—|
|web-shell|Viewport lifetime, localization and layout spec|—|
|computers|Desktop viewer uses keyboard measurement|—|
|android-app, ios-app|Check device coverage of keyboard interaction in each host|—|
|user-files|Remote files monitor test and tap guards|—|
|orgs|Org submission spec changed|—|
|others|Always|all tickets|

No change to the status or stop a run **reports** (#4), stored attachments, skill definitions, transport, shared test infrastructure or other cross-cutting kinds.

## Investigation meta and current basis
Round 1, IR-001 direct handoff; baseline API-REV-001 (api-e2e-revision-record.md). Worktree /Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836. In this directory: requirements-doc.md SR-009 + SR-011, investigation-notes.md B-01–13, solution-revision-record.md, design-spec.md SR-010, solution-handoff.md, product-design-request-2.md, follow-ups.md, implementation-handoff.md and implementation-revision-record.md IR-001. Product round 3 /Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md (9871168d, TR-001–014). Architecture/source review reports and revisions N/A, Medium Low direct; December superseded. No DR. Approval is for the phone fold, not redesign of the form, global viewport, settings or native changes. SR-011 supersedes earlier release wording.

### Union after reading the Test Impact Plan
- Both: phone, composer, conversation-view, user-action-requests, web-shell, orgs, user-files, agent-runs, others. No assertion requiring the box always open on plain touch found; #3 search precaution only. No changed server inputs. Implementation also searched builder/app/project/team consumers; retain.
- Implementation only: extensions (voice store, include checked web tests). build-release icon checks from search. API only: computers (node desktop keyboard specs actually in phone); iOS and Android (wrapper insets and demo screen, use more direct implementation device journeys; no native changes). All catalog groups listed via pnpm -s test-catalog:files; no other affected layer from cross-repo search for changed owners (monitor, feed, mobile target, keyboard/field helpers, voice, primary action, phone CSS); no removed external name.
- Unpicked: other feature pages have no new viewport setting; runtimes, tools, services, shell, stored data, deployment have no changed contract or callers affected. Skills/attachments are kept on context, not reimplemented.

## Supported scenarios, changed behavior and coverage
All approved UCs; no missing UC. Exclude remembered fold and fold-on-send. Added combined sequences below.
|UC|Status|Basis and proof|
|---|---|---|
|001|New|DS-001 touch and corner placement|
|002|New|DS-002 focus, same form and contents|
|003|New|DS-001L selection, gesture and live card|
|004|New|DS-003/R stop, busy, ACK|
|005|New|DS-001 waiting dot and names|
|007|Preserved|Diff and mounted tests|
|008|Preserved|Desktop/tablet gates|
|009|Preserved|DS-006 no box|
|017|New|DS-001L Gboard/Back|
|018|New|DS-001L voice stages|
|019|New|DS-004 card field and keyboard|
|020|New|DS-005 pinned or reading, header|
|021|New|DS-002 second touch|
|022|New|DS-006 recovery|
|023|Passing through|Existing viewer height tests|
Frontend state and shared desktop monitor: affected, verify opt-in via mounted units. Browser integration: affected; units can't prove pointer retargeting, rendering or scroll, so run production paired phone and use actual emulator IMEs. Interrupt transport used, not changed: inspect real node ACK. Backend/domain, wire contract, authentication, process, desktop shell, workers, persistence and external providers unchanged. No migration or compatibility path (IR-001 health and design Data Contract agree).

## Project execution discovery and fixture plan
Root AGENTS.md, TESTING.md (no closer web guideline), TEST-CATALOG.md; autobyteus-web/{AGENTS.md,README.md,package.json,tests/e2e/phone/mobile-shell-probe.mjs}, autobyteus-server-ts/{AGENTS.md,package.json,tests/fixtures/agy-failure-cli.mjs}, root package.json. No conflict. Root commands; Node 22 macOS, Nuxt/Vue, Playwright Chrome, pnpm frozen install/prepared worktree and built server from IR. No Fresh-start path or new workspace package import in b48cd48868...HEAD. No secrets or live gates. Check load, serialize, use env -i PATH TMPDIR and private resolved HOME for harnesses and probes. Rebuild mobile; mobile-shell serves production assets through disposable alpha, beta, ephemeral ports/data, phone pairing and scripted AGY. Wait for health, rows, visible fields, ACK. Desktop dev process is harness setup only. Check probe cleanup, remove scratch, retain safe traces/selected screenshots. No live app.
## Existing durable coverage inventory
|Path (web unless noted)|Intent and scope|Decision|
|---|---|---|
|components/workspace/agent/__tests__/phone/{AgentEventMonitor.phoneFold,PhoneFoldedComposer,AgentEventMonitor.mobileFileOpen}, composables/mobile/__tests__/{usePhoneComposerFold,useKeyboardHeight,useMobileKeyboardScrollRestore}, MobileRunScreen|AC-001–006,009,011–014: redraw, controls, notices, voice, pending stop, form mount, keyboard and viewport restore|Still Valid, reuse|
|AgentConversationFeed, agentPrimaryAction, remoteRunFiles, associated IMP-01 selection incl. voice, request, layout and Org fixes|DS-003/005, current handled refusals and file subjects|Still Valid, reuse|
|tests/e2e/phone/mobile-{stop-generation,send-delivery,dictation,run-settings,file-open}-cases, ../user-action-requests/mobile-request-cases|open composer, scaling, requests and delivery, not folding|Still Valid, keep; add real fold cases|
|others 59 entries|always; native-video-node is a long-lived fixture, check ready/stop only|Still Valid|
|native signing, provider and other feature probes|no changed behavior|Out Of Scope|

## Planned cases
|ID|UC/AC|Reality check|Surface and kind|Steps and reason|
|---|---|---|---|---|
|R1|all UI|No user sequence|Reused|IMP-01/02/03/04 units, gates, builds; only isolated spec fixes after production, rerun in IR|
|R2|004/005/009/012/016/017 AC|No user sequence|Reused|IMP-07/08 device evidence review; identical production, including demo, not repeating|
|OTH|others|No user sequence|Existing Test|core others, server integration others with prepare, both root harnesses, native-video-node ready and stop|
|BUILD|all|No user sequence|Existing Test|build:mobile-web for production MSP, not demo|
|MSP-836-1|001/002/003 AC|Passed|Durable|touch prose/code/table/space, landscape, guards|
|MSP-836-2|002 AC|UC-003, as written|Durable|request question and choice|
|MSP-836-3|003/006/013 AC|Passed|Durable|draft + file (skill via R1 only, DEC-011), two taps, no send|
|MSP-836-4|005 AC|UC-004, as written|Durable|working ± draft, stop and pending|
|MSP-836-5|015/017 AC|Passed|Durable|Largest, latest on growth and reading up|
|GATE|all|No user sequence|Existing Test|catalog, licensing/hygiene, types, ticket cycles; post-commit secrets at handoff|

### Reality Checks
|ID|Whole sequence and user motivation|Coincidences|Timing/script|Result|
|---|---|---|---|---|
|MSP-836-1|Reader scans formatted reply, selects text, swipes and switches between reading and composing (including wider view for tables)|0|fixture markdown; press >500 ms is ordinary selection|Passed|
|MSP-836-3|User preparing a review with attachment reads back, habitually double-taps to resume|0|two touches within 500 ms; IMP-05 95 ms|Passed|
|MSP-836-5|Largest user reads latest, starts multiline response then looks back to quote earlier context and resumes|0|ordinary page scroll; no delayed event|Passed|

### Durable coverage to add/update/remove
Add tests/e2e/phone/mobile-composer-fold-cases.mjs for MSP-836-1…5, register in mobile-shell-probe.mjs. No removals or altered assertions. Progress log required.
### Not tested / deferred
Physical iPhone only founder DEC-007 after beta; AC-018/019 delivery and Solution Designer. No ambiguities or reroute now; proceed, return design triggers per SR-010.

**AC-003 clarification:** MobileRunTargetView.vue:30–43 supplies no skillTagging and no phone writer of requestedSkillNames exists. The mounted test explicitly supplies the prop. Do not invent a tag entry point or modify the form. MSP-836-3 now uses text and uploaded file; the skill part of R1 stands at the component boundary. Request evidence decision on production skill part.
Resolution SR-012 DEC-011: Solution Designer accepts skill tag production part as untested in AC-003/006; use mounted and dot tests. No phone trigger.

GATE also reruns tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts (reads every imported module); JS probe additions only, no TS or production change. Preserve R1 unit and R2 device results (cc1473d258..4fdab77827 outside tickets = only new module and registration). Run cheap gates on final test commit, no GraphQL or contract trigger.

MSP-836-5 A: correction to my test. AgentConversationFeed.vue:159 shows Jump for unseen activity or older pages loaded, not every upward scroll. The one-turn reply has neither. The test also issued the scroll right after the icon attached, before waiting for the feed resize (A failure screenshot still at end). Wait for the settled folded layout, scroll like a reader, and observe actual distance and stable scroll event instead. No production change; rerun only 5.

## Group Evaluation
Independently listed whole groups with pnpm -s test-catalog:files phone composer conversation-view user-files orgs web-shell after registration. No moves, splits or new groups. All agree with IR-001, except higher phone count explained by this round.
|Group|Now|Decision and reason|
|---|---:|---|
|phone|117|Still one feature. Mobile navigation, native boundaries and viewport behaviors connect the screens in the paired phone experience. The new journey uses that setup, not a second composer policy.|
|composer|36|Still one feature. Button states, voice and draft owners all determine how input is prepared or submitted.|
|conversation-view|56|Still one feature. Feed resize belongs with item rendering, activity and maintaining visible history.|
|user-files|39|Still one feature. Opening run links in the monitor exercises file ownership and preview like the other viewers.|
|web-shell|64|Still one feature. Adaptive layout, shared controls and locale/display policies support the same application frame. Drawer state isolation is specific to its layout host.|
|orgs|50|Still one feature. Org member rejection belongs with Org routing, store and history rather than shared Send policy.|

## API-REV-002 • Independent Group Pick (SR-013, before IR-002 records)

From the approved UC-017 correction (DEC-012), design change section, TESTING and TEST-CATALOG: phone (type 3: replaces first-tap-dismisses-only rule in the phone owner and its tests), composer (active field, draft and dictation), conversation-view (gesture handling and two resizes), user-action-requests (focused card), android-app and ios-app (each host must exercise real software keyboard), others (always). No changes intended to runs, viewer, files, shell viewport, desktop or transport. Earlier pick applies to the original round only.

### Union, scope and reach
SR-013, IR-002, prior API-REV-001, DR-001 (beta.6 delivered, no open failure). Small / Low direct. Read the second handoff, revised TR-004 (52b6eadf), IR-002, previous Cases and progress. DEC-012 supersedes *only* the old UC-017 interaction. In the phone monitor, after path/selection/time guards, the tap blurs a field, including a card, then folds in the same click except during dictation or if already folded. Watcher still hides buttons for folded card input; two size changes reach the unchanged feed. Critical risk: bad corner or displaced content (design return). No change to native code, API, model, stores, stop command, viewport policy, run lifetime, migration, or other platform.

Listed with pnpm -s test-catalog:files phone composer conversation-view user-action-requests android-app ios-app others. Shared picks phone 117 and others 59. Additional callers/boundaries in independent pick (not separate edited features in IR): composer 36, conversation-view 56, user-action-requests 13, android-app 36, ios-app 37. Retain all: exercise field, feed, request and app at their intersection in the phone cases and paired previews. Standalone composer, transport, native onboarding and media suites do not call the changed gesture. No missing affected group or wholesale suite trigger.

- Compared earlier validation to d8564b8bde (new personal baseline, not a local merge). DR-001 integrated round 1. Intervening app installation/catalog, generated application operations and version bump do not change these assertions; source readers and both type gates rechecked on new base. No manual resolutions or incoming fold tests. d8564b8bde..daacd60c3e outside tickets: only usePhoneComposerFold.ts, its spec and remote_access.md. 40bb835e09..HEAD ticket-only. No build input, generated or contract change in this round.
- Searched tests, mobile case modules and native suites for removed flags, tap wording, TR-004 and owner. Needs Update → updated in IR-002: composables/mobile/__tests__/usePhoneComposerFold.spec.ts, old first-tap-only-dismiss and early-blur assertions replaced by blur + fold, repeat, already-folded, dictation. Still Valid: Back, 80px, gestures, AgentEventMonitor.phoneFold, PhoneFoldedComposer, useKeyboardHeight, AgentConversationFeed, all five mobile-composer-fold-cases and other earlier selections. No residual obsolete assertion. Durable regression added by IR-002 catches old behavior. Use Temporary Executable Probe Only for real keyboard evidence (IMP-12/13): headless viewport changes cannot prove OS dismissal. No duplicate test or production edit planned.

### Planned cases, API-REV-002
|ID|UC/AC|Reality check|Kind and boundary|Action / rationale|
|---|---|---|---|---|
|R1|001–006,009,011–014,017 AC|No user sequence|Reused, components|IMP-09 red/green + original R1 unchanged isolation, viewer and desktop results; no reuse of old tap expectations|
|OTH|others|No user sequence|Reused, source readers|IMP-10 includes affected architecture and web files. Retain prior OTH and IR-001 server/script results for unaffected tools, core, video fixture, input/order harnesses and integration; none drives phone gestures|
|BUILD|all|No user sequence|Reused, production|IMP-11 build:mobile-web and owned server JS for this worktree|
|GATE|all|No user sequence|Reused + Existing Test|IMP-10, IMP-14; unchanged GATE ID uniqueness. Run pnpm check:module-cycles --ticket on clean evidence commit, diff hygiene and postcommit secret scan|
|R2|004/012/016/017 AC|No user sequence|Reused, paired devices|IMP-12 app and Chrome, IMP-13 iPhone Simulator. Reconcile two scratch failures with corrected locator, keyboard facts, rendered pairs. No device restart|
|OBS|004/012/017 AC|No user sequence|Temporary measurement|Independently verify Android JSON events and iOS paired attachments, compare rendered anchor and back states, not absolute AX origin|
|MSP-836-1|001/002/003 AC|Passed|Existing Test, paired production|Touch reply, rotate, select, swipe and guard controls|
|MSP-836-2|002 AC|UC-003, as written|Existing Test, paired production|Choice redraw path still skips tap handler|
|MSP-836-3|003/006/013 AC|Passed|Existing Test, paired production|File, focus and two taps; no send|
|MSP-836-4|005 AC|UC-004, as written|Existing Test, paired production|Stop with draft and pending ACK|
|MSP-836-5|015/017 AC|Passed|Existing Test, paired production|Largest and retained place|

Reality Checks 1/3/5 above stand unchanged (same journeys, zero coincidences); 4 still uses HOLD_TURN plus 800 ms return delay for a normal slow stop, not delayed user input. Rerun 1–5 because all drive the edited feed handler, including guards. Use TESTING.md mobile-shell --cases with fresh output under clean env (private HOME, PATH, TMPDIR, pnpm cache; no user node or provider), one Chrome probe. Physical iPhone DEC-007 and production skill DEC-011 unchanged; release AC-018/019 after pass and merge.

### Group Evaluation, API-REV-002
Re-listed all phone files after execution. 66 Nuxt + 46 phone modules + 5 probes = 117. Still one feature: navigation, session, keyboard and screen-level interactions for the phone shell. The amended gesture spec is phone-specific (short side, keyboard and tap path); its monitor integration and mobile-shell cases share that boundary. The five paired cases drove the same owner across layouts, attachment, card and interrupt interactions. Agree with IR-002; no move/split, new group or catalog edit. No other group has changed tests in this round.
