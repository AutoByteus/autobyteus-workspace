# Implementation Handoff: autobyteus-738 (ios-1515-demo-fixes-738)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct implementation route (`Medium` / `Low`); no architecture review selected
- Requirements doc: `requirements-doc.md` (Approved, SR-003)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001, SR-002, SR-003)
- Design spec (required on every route): `design-spec.md` (Ready)
- Supplemental task artifacts: `probe-rerun-guide.md`; `evidence/d1/*` (the D-1 measurement and its probe copies); `follow-ups.md`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: `N/A` (initial implementation)

All paths are in `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738/tickets/in-progress/ios-1515-demo-fixes-738/`. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738`, branch `codex/ios-1515-demo-fixes-738`.

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

The four items of the design plus SR-003:

- **D-4:** the demo's `/ws/agent/` route reads the optional root. No root: a standalone (or delegated) agent run, as before. `root_kind=agent_team|agent_org` with `root_run_id` naming the run that holds the agent: `openAgentStream(…, { member: true })`, which answers as before (CONNECTED, AGENT_STATUS, the snapshot, the member's frames) and answers every command with `ERROR COMMAND_NOT_ON_MEMBER_STREAM` (the node's payload shape). A root named partly or with another kind: `ERROR AGENT_NOT_FOUND` then close 4004 (as the node's route); a root that does not hold the agent, or an unknown member: close 4004. iOS UI test `DemoUITests.testTheDemoOpensATeamAMemberAndAnOrg` in the smoke set.
- **D-3:** the demo's Messages answers the contract: newest first (the node's order), the page after `before` (at most 50), `counterparts: []`, `hasMore`; `pastParticipants` is gone from the content and the answer; the GraphQL handler passes `before` (parsed with the contract's cursor schema).
- **D-1:** `.composer-text` and `.mention-mirror` take `font-size: var(--composer-font-size, 0.9375rem)`; only the `/mobile` root (`MobileRemoteAccessShell`) sets `--composer-font-size: 1rem`; the pairing paste field is `text-base`; `useMobileKeyboardScrollRestore` (mounted once by the shell) puts the document scroll back when focus has left every text field and again at each visual-viewport resize until the keyboard is gone.
- **D-2:** `AgentRunStreamReconnection` counts retryable losses since the last bind; at the second it marks its run in `agentRunStreamReachabilityStore`; `bound`, a non-retryable loss and `dispose` clear it. `MobileRunTargetView` passes `unreachable: remote unreachable || the store's mark for state.runId` to `mobileRunSubjectLine`, for the bar only (the body stays the conversation).
- **SR-003 (FU-REL13-01):** `testScanningTheDemoCodeOpensTheDemo` taps Scan and passes on `waitForDemo`; the wait, assert and screenshot for "Demo code found" are gone; the scanner is unchanged.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 15 source files (2 new, both small) and their specs in the four planned areas plus the iOS test file and README; no server, contract, persistence or native app change; the one shared-code addition (the reachability fact) is written only by the reconnection and read only by the phone's run header. None of the escalation triggers fired: (b) a member's stream id is its view's `state.runId` (the header spec and the design's reading of `teamMemberStreams.ts`/`agentOrgContextsStore.ts` hold); (c) the client opened the demo member stream unchanged; (a) see the D-1 measurement row.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (per `get_handoff_rules`)
- Lightweight implementation self-review completed for the direct route: `Yes` (below, Legacy / Compatibility Removal Check and Known Risks)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001/002 (DS-001) | Demo serves a member's own stream; refusals as the node | `autobyteus-web/demo/streams/index.ts` `openAgentRoute`, `rootNamedPartly`; `demo/streams/agentStream.ts` `openAgentStream(…, { member })`, `demoStreamError` | Implemented. IMP-01 red on base, IMP-02 green; iOS test passed alone (IMP-12) and in the full smoke (IMP-13) |
| BEH-002 preserved | Standalone route's answers; Team/Org stream answers | standalone branch unchanged (`unknownRun` for an unknown run); `teamStream.ts`, `orgStream.ts` untouched | Existing demo stream cases green (IMP-02) |
| BEH-003 (DS-002) | Messages contract page | `demo/world/participantMessages.ts` `participantMessagesOf(…, before)`, `allMessagesOf`, `messageOrder`; `demo/world/content/messages.ts`; `demo/graphql/collaboration.ts`, `operations.ts` | Implemented. `participantMessageOf` (reference content) searches the whole list |
| BEH-004 (DS-003) | No focus zoom on `/mobile`; scroll back when the keyboard closes; desktop composer unchanged | `components/agentInput/AgentUserInputTextArea.vue`, `ComposerMentionMirror.vue`; `components/mobile/MobileRemoteAccessShell.vue`; `components/mobile/MobilePairingBootstrap.vue`; `composables/mobile/useMobileKeyboardScrollRestore.ts` | Implemented. iOS: zoom 1.00 throughout, scrollY 0 after the keyboard hides, "Back to runs" at y 65 (IMP-10 demo, IMP-11 real node); desktop width unchanged (IMP-07: 15 px, same metrics, byte-identical before/after screenshot) |
| BEH-005 (DS-004/005) | Header "Not reachable" at the second loss since bind; cleared on bind / non-retryable loss / dispose | `services/agentStreaming/agentRunStreamReconnection.ts` (`lostRetryably`, `reachable`); `stores/agentRunStreamReachabilityStore.ts`; `components/mobile/runScreen/MobileRunTargetView.vue` | Implemented; QR-001 (no flicker on one loss, on a gap reopen, on a re-synchronisation) in the spec |
| REQ-011 / AC-016 | Scan test waits for the demo | `autobyteus-ios/AutoByteusMobileUITests/DemoUITests.swift` | Implemented; passed in the full smoke (IMP-13, 7.962 s) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Nothing in the server, contracts, native app code, DESIGN.md, TESTING.md or RELEASE.md changed. The custom property is set only on the `/mobile` root (SR-002; guarded by `composerFontSize.spec.ts`).

## Key Files Or Areas

- Demo: `autobyteus-web/demo/streams/index.ts`, `agentStream.ts`, `demo/world/participantMessages.ts`, `content/messages.ts`, `demo/graphql/collaboration.ts`, `operations.ts`
- `/mobile`: `components/mobile/MobileRemoteAccessShell.vue`, `MobilePairingBootstrap.vue`, `runScreen/MobileRunTargetView.vue`, `composables/mobile/useMobileKeyboardScrollRestore.ts` (new)
- Composer: `components/agentInput/AgentUserInputTextArea.vue`, `ComposerMentionMirror.vue`
- Streaming: `services/agentStreaming/agentRunStreamReconnection.ts`, `stores/agentRunStreamReachabilityStore.ts` (new)
- iOS: `autobyteus-ios/AutoByteusMobileUITests/DemoUITests.swift`, `autobyteus-ios/README.md` (smoke list)
- Specs: `demo/__tests__/demoStreams.spec.ts` (member route), `demo/__tests__/demoParticipantMessages.spec.ts` (new), `services/agentStreaming/__tests__/agentRunStreamReconnection.spec.ts` (not reachable), `components/mobile/runScreen/__tests__/MobileRunScreen.spec.ts` (header), `composables/mobile/__tests__/useMobileKeyboardScrollRestore.spec.ts` (new), `components/agentInput/__tests__/composerFontSize.spec.ts` (new)

## Important Assumptions

- The node's message order is the authority for the demo: `participantMessageOrder` (`autobyteus-server-ts/src/run-history/services/participant-messages-reader.ts:18–20`) is `createdAt` descending, then `messageId` **ascending**. The design spec's file row says "then `messageId` desc"; the requirement says "then `messageId`" and the demo must answer as the node does, so the demo uses the node's comparator. No demo message shares a `createdAt`, so nothing a user sees depends on it. Recorded for the Solution Designer as a wording note, not a behavior change.
- Refusals: the design's answers are followed (partly named → `ERROR AGENT_NOT_FOUND` + 4004; a root that does not hold the agent → 4004 without a message). The node also sends `AGENT_NOT_FOUND` before its 4004 in the second case (`closeWithAgentNotFound`); the client treats both the same (a refused open), so this is not a difference a user sees.
- The phone's Text size never makes `1rem` smaller than 16 px: Standard (root 100 %) is the smallest step (`display/fontSize/phoneTextSizeSteps.ts`).

## Known Risks

- ASM-002 stays open (a socket that is not closed when the node goes away shows nothing until the socket notices): the re-check's AC-010.
- `useMobileKeyboardScrollRestore` restores the document scroll at focus-out and at each visual-viewport resize until the viewport is back to its height at the focus. If WebKit moves the document after the last resize event, the restore would miss it. On iOS 26 (simulator) it does not: the diagnostic shows scrollY 0 at willHide, didHide and 1 s after (IMP-10, IMP-11).
- Two streams of the same agent run id at once would share one mark (the later `bound`/`dispose` wins). The client keeps one stream per shown run (standalone by run id, member by root), so this does not arise in a supported flow.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (D-4, D-3, D-1) and small `Behavior Change` (D-2)
- Reviewed root-cause classification: local implementation defects (D-4, D-3, D-1); missing invariant-like gap (D-2)
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: each change landed in its owner; the store holds data only; the reconnection is its only writer (grep: `markNotReachable` is called only in `agentRunStreamReconnection.ts`).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No` (`pastParticipants` removed from the content and the answer; the route's member refusal replaced)
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (the content builder's `| null` return and the `?? []` fallbacks it needed are gone)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (one optional `member` flag on the demo agent stream; a four-line store)
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (largest changed source file `AgentUserInputTextArea.vue`, 392 effective lines; the source diff is 694 insertions over 22 files incl. specs, no single source file above +40 lines)
- Notes: the composer's font is one custom property read by both the textarea and its mirror, so their metrics cannot drift apart.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Direct-use evidence or discard/rebuild result: N/A (in-memory demo world; page state)
- Migration implementation: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- Fresh worktree setup: `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts run prepare:source`, `pnpm -C autobyteus-web exec nuxi prepare` (again after the base merge).
- `prepare:source` leaves untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` in the worktree; they are build output and not committed.

## Checks Run

All evidence is in `evidence/implementation/`. macOS 26.5.2, Node v22.23.1, Xcode with the iOS 26.1 simulator ("738 impl iPhone 17", deleted afterwards). The base is origin/personal 127bc64358, merged as 8bb13c28c3.

| ID | Check | Commit / tree | Result | Look for |
| --- | --- | --- | --- | --- |
| IMP-01 | Red on base: the 12 changed production files put back to 127bc64358 (`run-red-on-base.sh`), the ticket's 6 specs run, the files restored and compared | 8bb13c28c3 | 17 failed / 51 passed; 5 of 6 files red. The keyboard-restore spec stays green because its composable is new and kept by the script | `Tests  17 failed \| 51 passed`, `restored and identical` |
| IMP-02 | The ticket's 6 specs (`--maxWorkers=2`) | 8bb13c28c3 | 68/68 | `Tests  68 passed` |
| IMP-03 | `pnpm -C autobyteus-web typecheck` | 8bb13c28c3 + the spec fix later committed as 6b50ef8590 | PASS; 0 production errors, 85 test-file errors = the baseline | `[typecheck] PASS` |
| IMP-04 | `pnpm -C autobyteus-server-ts typecheck` (the web tests import server code; no server change) | same | PASS; 924 = the baseline | `[typecheck] PASS` |
| IMP-05 | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | 6b50ef8590 | all exit 0 | `exit 0` |
| IMP-06 | Demo operation coverage (`scripts/__tests__/mobileBuildChecks.spec.ts`) | 6b50ef8590 | 8/8 | `Tests  8 passed` |
| IMP-07 | Desktop-width composer, before/after (AC-011, SR-002) | after: 64c6f0c1ba (source = 8d84962915); before: the same tree with the composer, mirror and shell at 127bc64358 (`run-imp07-before.sh`, restored and identical to HEAD) | Desktop composer unchanged: 15 px, line height 24 px, the mirror with the same 7 metrics, the same mention-highlight box (397.25, 70, 116.1 × 18); the composer PNGs are byte-identical; no browser errors. Under a 1rem root: 15 px before, 16 px after, mirror still the same metrics. Headless Chrome 1440 × 900 on a Nuxt dev server with no node; load about 50–60 (system processes) | `IMP-07-*-result.json`, `IMP-07-*-composer.png` |
| IMP-08 | Specs of the touched components and the demo (10 files) | 6b50ef8590 | 89/89 | `Tests  89 passed` |
| IMP-09 | Demo build `autobyteus-ios/scripts/prepare-demo-web.sh --build` | 6b50ef8590 | exit 0 | `The demo answers all 272 compiled operations` |
| IMP-10 | D-1 in the demo on iOS: a demo variant of the evidence/d1 probe (kept as `IMP-10-Ticket738KeyboardDemoProbe.swift.probe-copy`) and a temporary native diagnostic, both installed only while it ran and removed before committing | 8d84962915 + the uncommitted probe | zoom 1.00 throughout; scrollY 475 with the keyboard open, 0 at willHide, didHide and 1 s later; "Back to runs" y 65 before and after sending; it goes back to the runs | `BACK-FRAME demo after-send (4.0, 65.0…)`, `CHECK demo back-returns true`, `zoom=1.00` |
| IMP-11 | The same D-1 check on a throwaway real node (`IMP-11-start-node.sh`: env -i, temp HOME and data, LAN address; stopped afterwards, its folder removed; raw log and xcresult deleted, only filtered lines kept) | 8d84962915 (+ IMP-11a server and mobile-web builds) | the same as IMP-10 | `BACK-FRAME none after-send (4.0, 65.0…)`, `CHECK none back-returns true` |
| IMP-12 | The new iOS test alone (`testTheDemoOpensATeamAMemberAndAnOrg`) | 8d84962915 | passed; screenshots of the Team, the member and the Org | `** TEST SUCCEEDED **` |
| IMP-13 | Full iOS simulator smoke (`ios-simulator-smoke.sh`, fake node on port 29738) | 8d84962915 | 9 tests, 0 failures; the scan test passed in 7.962 s (SR-003) and the new test in 24.056 s | `Executed 9 tests, with 0 failures`, `** TEST SUCCEEDED **` |
| IMP-14 | Whole web suite `pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2` | 1014aab5b0 (source = 8d84962915) | 860 files passed, 1 skipped; 6742 tests passed, 3 skipped, 0 failed; 727 s; load about 33 at start (system processes). The log keeps the per-file lines and the summary | `Tests  6742 passed \| 3 skipped (6745)`, `exit 0` |
| IMP-15 | `pnpm test:conversation-order` under `env -i` | 1014aab5b0 (source = 8d84962915) | 3 files, 76/76; the guard step before it passed; load about 30 at start | `Tests  76 passed (76)`, `exit 0` |

**After the base refresh** (TESTING.md "After a base refresh"): origin/personal moved to 127bc64358 during the round and was merged as 8bb13c28c3 before any check was recorded. No check ran on the pre-merge commit 66de618cbc, so nothing needed a rerun. The only file changed on both sides was `autobyteus-ios/README.md` (the smoke list), and it merged cleanly. Commits after the merge change only a spec (6b50ef8590) and the iOS test (8d84962915); the iOS checks (IMP-10..13) ran on 8d84962915.

**Not run by me:** the mobile-shell probe (`test:e2e:mobile-shell`), AC-015 on Android, and the REQ-009 re-check. These are API/E2E's. I did not rerun the iOS red-on-base: on base, the 734 demo check probe in `evidence/d1` and the solution's investigation already show the member, Messages and zoom failures, and IMP-01 shows the web side red.

## Frontend Rendered-Result Check (When Applicable)

- Applies: yes (the /mobile run screen, the pairing field, the run header; the desktop composer must not change).
- **Phone (iOS 26.1 simulator, WKWebView):**
  - The demo and a real node show the same result (IMP-10, IMP-11): no zoom when the composer takes focus (zoom 1.00); with the keyboard open the page scrolls up as on base (header y −410); after sending, the keyboard closes and "Back to runs" is back at y 65 (≥ 62).
  - Screenshots: `IMP-10-demo-keyboard-open.png`, `IMP-10-demo-after-send.png`, `IMP-10-demo-after-back.png`, `IMP-11-node-none-after-send.png`, `IMP-11-node-none-after-back.png`.
  - The Team, the Team member and the Org open in the demo with their own lines (`IMP-12-demo-team.png`, `IMP-12-demo-team-member.png`, `IMP-12-demo-org.png`; the list: `IMP-12-demo-run-list-for-rows.png`).
- **Desktop width (AC-011, SR-002):** IMP-07 renders the real `AgentUserInputTextArea` with a mention at 1440 × 900 as a desktop run view has it (no custom property), and next to it under a root with `--composer-font-size: 1rem`. Before (base files) and after: the desktop composer is 15 px with the same metrics and highlight box, and `IMP-07-before-desktop-composer.png` and `IMP-07-after-desktop-composer.png` are byte-identical. Under the 1rem root the text and its mirror are 16 px together, and the highlight still sits on "@Code Reviewer" (`IMP-07-after-mobile-root-composer.png`). The Electron app itself was not launched; the composer component is the same.
- **Run header "Not reachable":** covered by `MobileRunScreen.spec.ts` (the bar's subject line; the body keeps the conversation). It was not rendered against a stopped node: that is AC-010, part of API/E2E's re-check.

## Downstream Coverage Hints / Suggested Scenarios

- The re-check (REQ-009, AC-012..014) in a detached worktree of the merged commit, following `probe-rerun-guide.md`: the 734 demo check probe should now give `CHECK opens …` true for the Team, Org and member rows, `messages-error-shown` false, and `BACK-FRAME` y ≥ 62.
- AC-010 on a real node: idle on a standalone run, then on a Team member; stop the node: "Not reachable" within about 1–2 s (the first retry after 1 s fails); start the node again: the status returns at the next attempt (the scheduler's backoff is 1, 2, 4… s, so up to that wait).
- AC-015 (Android WebView): the same walk; the restore is a no-op when the scroll did not move.
- AC-011: IMP-07's before/after screenshots and metrics are the desktop-width record (byte-identical); the desktop app itself (Electron) was not launched.
- The mobile-shell probe (`test:e2e:mobile-shell`) is API/E2E's: possible new cases `MSP-738-<n>` for the 16 px composer on the phone bundle and the header when the probe's node stops.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The whole phone probe (`pnpm -C autobyteus-web test:e2e:mobile-shell`), TESTING.md "Cheap gates and whole suites" (API/E2E's).
- The re-check of REQ-009 / AC-012..014 and AC-015, as the solution handoff says (its own detached worktree of the exact commit).
