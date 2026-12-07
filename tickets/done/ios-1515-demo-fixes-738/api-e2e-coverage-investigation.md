# API/E2E Coverage Investigation: autobyteus-738 (ios-1515-demo-fixes-738)

The plan. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-003)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001..SR-003)
- Design Spec: `design-spec.md` (Ready, SR-003)
- Supplemental Task Artifacts: `probe-rerun-guide.md` (SR-001), `evidence/d1/*`, `follow-ups.md`
- Design Review Report: `N/A — not applicable` (direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (IR-001)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report / Revision Record: `N/A — not applicable` (direct `Medium` / `Low` route)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation complete (IR-001), message from `/implementation_engineer`, 2026-12-07
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

All paths are relative to the ticket folder `tickets/in-progress/ios-1515-demo-fixes-738/` unless absolute.

**Commit under test:** `1171aff2e5` on `codex/ios-1515-demo-fixes-738` (source = `8d84962915`; the two later commits change only
the ticket folder). It already contains the base `origin/personal` `127bc64358` (merge `8bb13c28c3`), which is still the tip of
`origin/personal` on 2026-12-07 08:30. Validation runs in my own worktree
`/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738-api-e2e`, branch
`codex/ios-1515-demo-fixes-738-api-e2e` created at `1171aff2e5`; my test and document commits go on that branch (a fast-forward
of the ticket branch).

## Current Requirement And Design Basis

- D-4 (REQ-001/002/004, AC-001..004): the demo's `/ws/agent/` route serves a Team's or Org's member named with its root, refuses
  commands on it (`COMMAND_NOT_ON_MEMBER_STREAM`), refuses a partly/wrongly named root (4004). iOS test
  `testTheDemoOpensATeamAMemberAndAnOrg` in the smoke.
- D-3 (REQ-003/004, AC-005): the demo's Messages answers the strict contract (newest first, page of 50 after `before`,
  `counterparts: []`, `hasMore`).
- D-1 (REQ-005/006, AC-006/007): `/mobile` text fields 16 px (composer through `--composer-font-size` on the `/mobile` root only;
  pairing field `text-base`); `useMobileKeyboardScrollRestore` puts the document scroll back when the keyboard closes.
- D-2 (REQ-007, AC-008..010): the run header shows the error dot and "Not reachable" at the second retryable loss since bind;
  the run's status returns at the next bind. No flicker on one loss or a re-synchronisation (QR-001).
- REQ-008 (AC-011, AC-015): the desktop composer and run views unchanged; Android WebView walk unharmed.
- REQ-009/010 (AC-012..014): re-check of the commit on the iOS simulator: demo walk (iPhone + iPad), smoke, real-node Team and
  member, D-1 and D-2 on a real node, store screenshot candidates, verdict; follow `probe-rerun-guide.md`, no pairing link in kept
  evidence (QR-002).
- REQ-011 (AC-016): the scan test waits for the demo, not for the 0.7 s hint.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001..SCN-005.
- Real-use scenarios added from the implementation:
  - SCN-004 for an **Org member** too (the reconnection is per shown stream; an Org member's stream is its own
    `AgentRunStreamReconnection`, as a Team member's): the phone shows an Org's member, its node goes away.
  - SCN-004 with the node's **process stopped** (SIGTERM: the node closes its sockets itself, then refuses connections) as well
    as the **path refused** (Wi-Fi/LTE switch; connections reset): the first can end the stream with a close the client treats
    as non-retryable, the second only with retryable losses.
  - SCN-004 preserved half: a short path blip that reconnects at the first attempt, and the page hidden ≥ 30 s then visible
    (the page's re-synchronisation): no "Not reachable" at any moment (QR-001, BEH-005 preserved).
- Contrived scenarios: none recorded by the designer.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001/002 demo member stream | Added | design DS-001; `demo/streams/index.ts`, `agentStream.ts` | Demo specs (reused) + the demo on iOS (check probe, walk, smoke test) |
| BEH-002 preserved: standalone route, Team/Org streams | Preserved | handoff trace | Demo specs (reused), iOS demo walk |
| BEH-003 demo Messages contract | Changed | DS-002 | Demo spec (reused) + iOS demo Messages screens |
| BEH-004 `/mobile` 16 px, scroll restore | Added | DS-003 | Unit specs (reused), phone bundle case (new), iOS demo + real node, Android |
| BEH-004 preserved: desktop composer 15 px | Preserved | SR-002 | IMP-07 (reused), whole web suite (reused) |
| BEH-005 header "Not reachable" | Added | DS-004/005 | Unit specs (reused), phone bundle cases (new), iOS real node |
| BEH-005 preserved: no flicker on resync / one loss | Preserved | QR-001 | Unit spec (reused) + phone bundle case (new) |
| `pastParticipants` | Removed | Removal plan | Demo spec parses the strict schema (unknown keys refused) |
| Scan test hint wait | Removed (test) | DEC-007 | Smoke (reused IMP-13) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — (no server change) | — | — | — |
| API / transport / contract | Yes | the demo's stand-in of the node's member stream and Messages contract | demo specs drive the demo transport and the contract schema | the real client opening the demo member on WKWebView, the production demo bundle | iOS demo probes |
| Frontend component / state | Yes | composer CSS, shell, run header, reconnection, store, composable | unit specs (happy-dom) | real browser CSS, real sockets, real node stop | phone probe on the production phone bundle |
| Browser integration / user journey | Yes | `/mobile` run screen, keyboard, header | — | WebKit zoom/scroll, Chromium on Android | iOS simulator (demo + real node), Android emulator WebView |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Preserved | composer default 15 px | IMP-07, test:nuxt | — | none needed beyond IMP-07 |
| Desktop shell / Electron | No | — | — | — | — |
| Process / lifecycle | Yes | node process stop/restart seen by an open run | reconnection spec (fake socket) | the real close codes and timing of a stopped node | phone probe (stopped node), iOS real node |
| Persisted-data transition | No (`Not Affected`) | — | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes | iOS WKWebView, Android WebView | — | platform behavior | simulator / emulator |

## Project Execution Discovery

- Assigned task worktree: my own worktree above (the ticket worktree is implementation's: nothing runs there).
- Project type: pnpm monorepo; Nuxt web (`autobyteus-web`) incl. the phone bundle and the iOS demo; server `autobyteus-server-ts`;
  iOS wrapper `autobyteus-ios` (Xcode 26.1.1, iOS 26.1 simulator runtime only); Android `autobyteus-android`.
- Testing guideline: `/TESTING.md` (root; the only one). Also `autobyteus-ios/README.md`, `autobyteus-android/README.md`,
  `docs/android_mobile_access.md`, `probe-rerun-guide.md`.
- Conflicts or unclear instructions: none so far (corrections to the guide are recorded in the report, "Probe re-run").
- Changed build-input paths: `None`. `git diff --name-only 127bc64358...1171aff2e5` touches `autobyteus-web` components,
  composables, demo, services, stores and their specs, `autobyteus-ios/AutoByteusMobileUITests/DemoUITests.swift` and
  `autobyteus-ios/README.md`; none is in TESTING.md's Fresh-start list (no manifest, lockfile, tsconfig, scripts, generated,
  workflow or new workspace import). No fresh-start build case.
- Secrets: none needed (scripted runtimes, no model, no vault). Pairing links are secrets: they go only to mode-600 files
  outside the evidence.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Choosing the path, Cheap gates and whole suites | which layers | web source → `test:nuxt`, `test:conversation-order`, the whole phone probe (API/E2E); demo → demo coverage + demo build; renderer the phone offers → a case `MSP-<ticket>-<n>` on the phone bundle |
| `TESTING.md` Rerun by impact | reuse | records stand for the code they ran on; the commits after `8d84962915` change documents only |
| `TESTING.md` Machine load | load | one heavy run at a time, `--maxWorkers=2`, `uptime` first, no wait loops |
| `TESTING.md` Android emulators | Android | my own AVD, its own `-port`, `-no-window`, address only its serial, delete afterwards |
| `TESTING.md` Browser probes | phone probe | fresh `--output-dir`; probes fail on browser errors |
| `autobyteus-ios/README.md` | iOS | `scripts/generate-project.sh`, `ios-simulator-smoke.sh`, `prepare-demo-web.sh --build` |
| `probe-rerun-guide.md` | REQ-010 re-check | detached worktree of the commit, Release build with store versions, `ENABLE_TESTABILITY=YES`, probes untracked, redact pairing links |
| lessons (own semantic memory) | safety | servers under `env -i` with an allowlist, temp HOMEs under one root `/private/tmp/api738`, delete by exact name; never the founder's nodes (8001/50433/8003), Docker, or `~/.autobyteus` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Workspace install | my worktree | `pnpm install --frozen-lockfile` | — | exit 0 | — |
| Server dist (probe nodes, real node) | `autobyteus-server-ts` | `prepare:source`, `build` | heavy | `dist/app.js` | — |
| Phone bundle | `autobyteus-web` | `build:mobile-web` (after the demo build: both write `dist/public`) | heavy | `dist/public` served at `/mobile` | — |
| iOS demo bundle | root | `autobyteus-ios/scripts/prepare-demo-web.sh --build` | heavy | "The demo answers all … operations" | — |
| Phone probe | `autobyteus-web` | `env -i … node tests/e2e/mobile-shell-probe.mjs --output-dir=<fresh>` | ~60 min, its own stack | its receipt | probe's own `finally` |
| iOS Release build + probes | `autobyteus-ios` | xcodebuild per the guide, own simulators | heavy | `** TEST SUCCEEDED/FAILED **`, `CHECK` lines | delete simulators by UDID, derived data by name |
| Throwaway real node | my worktree | `ticket-734-node.mjs` probe copy under `env -i`, LAN address | — | `NATIVE_VIDEO_NODE_READY` | `POST /stop` on its control port |
| Android emulator + app | `autobyteus-android` | own AVD, `-no-window -port <p>`, `./gradlew :app:assembleDebug` | heavy | `adb -s emulator-<p> shell getprop sys.boot_completed` | kill my emulator, `avdmanager delete avd` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Phone probe data | the probe's own seed (public GraphQL) + my module's own node (`reach738`) with an agent, a Team and an Org run on the scripted AGY CLI | temp data roots inside the probe's root | removed by the probe |
| Real node for iOS / Android | `ticket-734-node.mjs` (runs, Team, files, media; fake runtime) | env -i, temp HOME/data under `/private/tmp/api738` | `/stop`, folder removed by exact name |
| Pairing links | the node writes them to a mode-600 secrets file | never in evidence; redact xcodebuild logs / xcresult or keep screenshots only | secrets file removed |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/demo/__tests__/demoStreams.spec.ts` (member route cases) | CONNECTED/status/snapshot for every Team and Org member; Team send → member frames; Org member frames; command refused; 4004 refusals | AC-001, AC-004 | Still Valid | read the diff: asserts the node's shapes, red on base (IMP-01) | reuse IMP-02 |
| `autobyteus-web/demo/__tests__/demoParticipantMessages.spec.ts` | contract parse for standalone/Team/Org participants, newest first, `before` page, unknown root/participant | AC-005 | Still Valid | red on base (IMP-01) | reuse IMP-02 |
| `services/agentStreaming/__tests__/agentRunStreamReconnection.spec.ts` (not reachable) | two losses → mark; bind → clear; one loss / gap reopen / resync → never; non-retryable close and dispose clear | AC-008, AC-009, QR-001 | Still Valid | read the diff | reuse IMP-02; real-socket proof on the phone bundle added (API-01) |
| `components/mobile/runScreen/__tests__/MobileRunScreen.spec.ts` (header) | the bar's subject line from the store; the body keeps the conversation | AC-008 | Still Valid | read the diff | reuse |
| `composables/mobile/__tests__/useMobileKeyboardScrollRestore.spec.ts` | restore at focus-out / resize; field-to-field keeps the first position | AC-007 | Still Valid (happy-dom: no real keyboard) | — | reuse; real proof on iOS |
| `components/agentInput/__tests__/composerFontSize.spec.ts` | the default 15 px; the property only on the `/mobile` root | AC-006, AC-011 | Still Valid | — | reuse |
| `autobyteus-ios/AutoByteusMobileUITests/DemoUITests.swift` `testTheDemoOpensATeamAMemberAndAnOrg`, `testScanningTheDemoCodeOpensTheDemo` | Team/member/Org open in the demo; scan passes on the demo opening | AC-002, AC-003, AC-016 | Still Valid | IMP-12, IMP-13 | reuse IMP-13 |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` + modules | the phone bundle's whole behavior | REQ-008 (no regression) | Still Valid; no case asserts the removed behavior (search below) | search: no probe case reads `pastParticipants`, the composer's 15 px, or a member refusal; MSP-21/22 drop paths and assert replies, not the header | run whole (API-02) |
| Tests made untrue by the change | — | — | none found | `grep -rn "pastParticipants\|0.9375rem\|kind !== 'agent'"` over `autobyteus-web` tests and `autobyteus-ios` tests: only the ticket's own specs and unrelated sizes | — |

## Planned Cases

Reused cases ran on `8d84962915` (or later commits whose only additions are ticket documents); `git diff --name-only 8d84962915 1171aff2e5` lists only `tickets/…` files, so each still holds.

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| R-IMP-02 | AC-001, AC-004, AC-005, AC-008, AC-009, QR-001 | demo source, reconnection, header, composable, composer | Reused | IMP-02 (68/68), IMP-08 (89/89), red on base IMP-01 | same source; its log has the summary line |
| R-IMP-03 | cheap gates | both typechecks, guards | Reused | IMP-03, IMP-04, IMP-05 | same source |
| R-IMP-06 | REQ-001/003 operations | demo operation coverage, demo build | Reused | IMP-06, IMP-09 | same source; I also rebuild the demo for the iOS build (API-03) |
| R-IMP-07 | AC-011 | desktop-width composer | Reused | IMP-07 | byte-identical before/after; the desktop run header does not read the store (grep, API-10) |
| R-IMP-13 | AC-003, AC-016 | iOS smoke (9 tests) | Reused | IMP-12, IMP-13 | same source and iOS test file; one smoke run per round (TESTING.md "One run per case") |
| R-IMP-14 | whole web suite | `test:nuxt` | Reused | IMP-14, IMP-15 | whole suites once per ticket; ran on the source of this commit |
| API-01 | AC-006, QR-003, AC-008, AC-009, AC-010 (phone bundle), QR-001, BEH-005 preserved | production phone bundle, real node, real sockets | Durable | new module `autobyteus-web/tests/e2e/mobile-run-reachability-738-cases.mjs`: MSP-738-1 (16 px text fields on the run screen and the pairing field; viewport keeps pinch zoom), MSP-738-2 (node process stopped while an agent run, a Team member and an Org member are shown: "Not reachable" + error dot within 10 s, body kept; node back: status again), MSP-738-3 (a short path blip and a ≥ 30 s hidden page: never "Not reachable"); run alone with `--cases=` first | renderer behavior the phone offers is proven on the phone bundle (TESTING.md) |
| API-02 | REQ-008 (no regression), all phone behavior | production phone bundle | Existing Test | the whole phone probe `pnpm -C autobyteus-web test:e2e:mobile-shell` under `env -i` | TESTING.md: renderer code the phone bundle includes changed |
| API-03 | AC-012 (build identity) | iOS Release build 1.5.15 | Journey | prepare-demo-web `--build`, `generate-project.sh`, xcodebuild Release with `MARKETING_VERSION=1.5.15 CURRENT_PROJECT_VERSION=380`, Info.plist read | the store build's settings (guide step 3) |
| API-04 | AC-002, AC-005, AC-007 (demo), D-4, D-3 | iOS demo, iPhone 17 | Temporary Probe | `Ticket734DemoCheckProbe` (guide step 5) | the 734 probe, never committed (guide) |
| API-05 | AC-012, AC-013 | iOS demo, iPhone 17 portrait + iPad landscape | Temporary Probe | `Ticket734DemoWalkProbe` on both; export + name screenshots; iPad rotated upright | store candidates |
| API-06 | AC-012 (real-node Team and member open and talk; 734's real-node steps) | iOS app against a throwaway node of this commit | Temporary Probe | `Ticket734RealNodeWalkProbe` with `ticket-734-node.mjs` (guide step 7) | the 734 walk |
| API-07 | AC-007 and AC-010 on a real node (standalone run, Team member) | iOS app, real node stopped | Temporary Probe | a 738 probe copy `Ticket738RealNodeReachabilityProbe`: open a run, type, send, keyboard closes: "Back to runs" y ≥ 62 and returns; idle on the run, `/node-stop`: "Not reachable" within 10 s; `/node-start`: status back; then the same on a Team member | AC-010 needs the native app on a real node |
| API-08 | AC-015 | Android app (WebView), own emulator, node of this commit | Journey | own AVD, `assembleDebug`, pair by intent, raw CDP to the WebView: open a run, type, send, keyboard closes, back; zoom 1, scrollY unchanged, composer 16 px, ← returns | PM condition SR-002 |
| API-09 | QR-002, AC-014 | kept evidence | Journey | search my evidence for `pairing%3DeyJ`, `pairing=eyJ`, `autobyteus://open?input=` | security |
| API-10 | AC-011 (no header on desktop; D-1/D-2 under `/mobile` only) | source | Journey | grep readers of `useAgentRunStreamReachabilityStore` and setters of `--composer-font-size` | static proof beside IMP-07 |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`).

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-01 (MSP-738-1..3) | `autobyteus-web/tests/e2e/mobile-run-reachability-738-cases.mjs`, wired into `mobile-shell-probe.mjs` | the header's rule on real sockets and a really stopped node, and the 16 px on the production phone bundle, are what a later change to the reconnection, the shell or the composer could break; unit specs use a fake socket and happy-dom |

Changed while running (2026-12-07): two MSP-738 checks first passed without a subject and were made real. MSP-738-1's
mirror check passed with no mirror on screen (the mirror renders only after a chosen mention): the Team phone now chooses
`@mate` from the menu, and its mirror is required. MSP-738-3's blip did not show that it reached the streams: it now counts
the connections it resets and each phone's WebSocket reopens, and requires both. The header recorder is anchored on
`mobile-run-subtitle`, because the run list stays mounted under the run screen and its rows also use `mobile-run-title`.

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-01 | `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | import and run the new module after the other modules; list the cases in its header | no change to existing cases |

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Order (one heavy run at a time): server build → demo build → iOS Release build + demo probes (API-03..05) → phone bundle build
  → API-01 alone → whole phone probe API-02 → real node for iOS (API-06, API-07) → Android (API-08).
- Environment: every server under `env -i` (PATH, HOME=<fresh under /private/tmp/api738>, TMPDIR, USER) and the run's own vars;
  iOS nodes at this Mac's LAN address (pairing links may not name loopback); Android at `10.0.2.2`.
- Evidence: the probe receipt and screenshots, `CHECK` lines from xcodebuild logs (redacted), exported named screenshots,
  WebView CDP readings; no xcresult kept unless redacted.
- Cleanup: probes removed from the worktree after use; simulators/AVD deleted by UDID/name; `/private/tmp/api738` removed by exact
  name; my worktree kept until delivery.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| iOS 27 runtime | only iOS 26.1 on this Mac (FU-738-002) | WebKit 27 might zoom/scroll differently; the fix does not depend on the version | No | FU-738-002 |
| A real iPhone/iPad (hardware keyboard, device WebKit) | no device here | low: same WebKit as the simulator | Yes (founder's devices) | named for delivery |
| A silent network loss | Non-Goal | — | No | — |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Design spec says "then `messageId` desc"; the node and the demo order `messageId` ascending at equal `createdAt` | Unclear (wording; no user-visible effect, no demo message shares a `createdAt`) | handoff "Important Assumptions"; `participant-messages-reader.ts:18–20` | Solution Designer (wording only) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added: `Yes` (API-01)
- Reroute Required Before Validation Execution: `No`
- Notes: the verdict "safe to submit the build from <commit>" is given for `1171aff2e5` (this branch's source). A later merge into
  `personal` needs delivery's rerun by impact before the build is made from the merged commit.
