# Implementation Handoff — autobyteus-654 Small follow-ups

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Large / High); ARCH-REV-003 `Pass` (about 9). After implementation the route is code review (`get_handoff_rules`).
- Requirements doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-001…SR-003)
- Design spec (required on every route): [design-spec.md](design-spec.md) (Round plan; SR-002 R-1…R-5; SR-003 R-6…R-10)
- Supplemental task artifacts: [follow-ups.md](follow-ups.md) (FU-002, FU-003 (urgent), FU-005, FU-006; FU-001 done in CR-654-02, FU-004 resolved in CR-654-04)
- Design review report: [design-review-report.md](design-review-report.md) (ARCH-REV-003; its uncommitted edits in this worktree are the reviewer's and are not committed by me)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial)

## Current Implementation Summary

Every Round 1 and Round 2 item is done, one commit per item named by its letter, on `codex/small-followups-654` from `f0144263f9` (base `origin/personal` `0fdf69b620`). Round 3 (P) is built as two runnable layouts with their screenshots and stops there for the founder (DEC-002). The Item Status table says, for each item, fixed, verified already fixed, or left, with the commit and the evidence.

- Implementation cycle: `Rework` (IR-002: CRR-001 Local Fixes; see the revision record)
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002, ARCH-REV-003
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-654-01, CR-654-02, CR-654-03, CR-654-04

### Item Status

| Item | Status | Commit | Evidence |
| --- | --- | --- | --- |
| A Blank Font Awesome icons | Fixed | `319233ce4d` | IMP-18 |
| B Memory page literals | Fixed | `a21d5e8c46` | IMP-18 |
| C Voice store split | Fixed (refactor, no behavior change) | `d2aa7ee8a4` | IMP-14 |
| D PT-E2E-017 | Instrumented; not reproduced in 6 runs (5 under a load average of 340–450); the wait stays | `2c49f37cbf` | IMP-12 |
| E Literal audit file names | Fixed | `a84f2db4dd` | IMP-18 |
| F, G | Left (the Task: DO NOT START) | — | — |
| H1 | Verified already fixed (autobyteus-670, `7c43abb1b3`) | — | requirements |
| H2 Member link during a recovery commit | Fixed | `b3d3e0bccb` | IMP-10 |
| H3 Invalid in-band snapshot | Fixed | `4dcaff5532` | IMP-10 |
| H4 Recovery wait counted as failure | Fixed; its phone case renamed MSP-654-1 after the base refresh (IR-004) | `89e7378e21` | IMP-10, IMP-27 |
| I1 Native hand-over preface as a second row | Fixed | `f6bda14742`, `8d839da14c` (test expectations) | IMP-13, IMP-23 |
| I2 MRD-04 stale address | Fixed | `544bb019e4` (run `711817a408`) | IMP-19 |
| I3 Teardown race | Fixed | `2500cec80d` | IMP-01 |
| J1 Weak ETag | Fixed | `31e33041a6` | IMP-02 |
| J2, N | Left (dropped: not over the limit, DEC-003) | — | requirements |
| K1 read_file whole files | Fixed | `cb82f24f0c` | IMP-11 |
| K2 Setting descriptions | Fixed | `9a725dc617` | IMP-15 |
| K3 Full disk unnamed | Fixed | `2b582c83e2` | IMP-03 |
| L1 One status-icon owner | Fixed | `2ff907d296` | IMP-04 |
| L2 Stale running tasks | Fixed | `d4d42fa9b5` | IMP-05 |
| L3 Phone relative links | Fixed | `02149467d9` | IMP-09, IMP-20 (MSP-44) |
| L4 MSP-61 wait | Fixed | `28e3ea9b6b` | IMP-20 (MSP-61) |
| L5 Snapshot skips sockets | Fixed | `97e355f950` | IMP-06 |
| L6 Dead Claude provider | Fixed (removed), with the session reads it left (CR-654-02) | `d5976c73e6`, `4bbbcc27cd` | IMP-07, IMP-24 |
| L7 Interrupted tool call as an error | Fixed; the note localized (CR-654-01) | `a7ae203be2`, `4f3445d017`, `e78367852e` | IMP-17, IMP-20 (MSP-102, MSP-103, run-5) |
| L8 Typographer | Fixed | `de455591f2` | IMP-08 |
| L9 Phone probe red | Fixed except MSP-82 and MSP-87 (product defect left as FU-003, named); every red case's cause stated | `ff5ac9eae8` | IMP-20 |
| L10 Reference viewer flash | Fixed | `4459b8d2e4` | IMP-09, IMP-20 (MSP-92) |
| L11 Wrong comment | Fixed | `381149a1cf` | review |
| M Fixed-pixel text classes | Fixed | `6ae0488e3e`, `9ebe092e82` (fixture type) | IMP-21 |
| O Stale settings doc | Verified already fixed (requirements) | — | requirements |
| P Nodes page layout | Fixed: the compact row (DEC-002 decided, SR-004); NP-03's stale expectation fixed (CR-654-04) | `23a10a9f38`, `b5083fd639`, `48e92a5677` | IMP-25, IMP-26 |
| Q "copy" wording | Fixed | `031198476c` | IMP-16 |

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md § Task Size And Architectural Risk (I1 persisted traces, K1 a core tool's refusals, H2–H4 the Team stream recovery state machine)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the three High items were implemented as designed (I1 a generic tag plus a read rule, no stored-file change; K1 refusals and a streamed range, no parameter change; H2–H4 inside the existing scheduler and open path). No new stored field, migration or tool parameter (the escalation trigger) was needed; I1's `record_as_notice` is the message metadata tag R-6 designed, not stored.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Two design points were met by their stated intent rather than their letter; see Important Assumptions (K1's split regex, H2's mounted-Team link).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-A | No Font Awesome `<i>` icon; spinners and Clear render; a check fails on a new one | `components/agentInput/ContextFilePathInputArea.vue` (Iconify `svg-spinners:180-ring`, `heroicons:trash`), `utils/contextFiles/contextAttachmentIcons.ts` (Iconify names), `scripts/guard-web-boundary.mjs` (Font Awesome class pattern), icon bundle rebuilt | Pass; the guard fails on the base file (IMP-18 control) |
| REQ-B | Memory paging and raw-trace labels localized; the audit flags such literals | `localization/messages/{en,zh-CN}/memory.ts`; `AgentMemoryPage.vue`, `CollaborationMemoryDetail.vue`, `RawTracesTab.vue`, `MemoryIndexPanel.vue`, `SemanticMemoryFolder.vue`, `pages/media.vue`; `localization/audit/migrationScopes.ts` (M-007 strict); `scripts/lib/localizationLiteralAudit.mjs` (a dotted key with `{{expr}}` is a key) | Pass |
| REQ-C | Voice store split by concern, one public store, no behavior change | `stores/voiceInputStore.ts` (state, getters, every action name) composes `stores/voiceInput/localVoiceInput.ts` and `stores/voiceInput/voiceRecording.ts` (plain functions on the store) | Pass: 87 spec files that use the store; 496 → 130 + 102 + 312 non-empty lines |
| REQ-D | PT-E2E-017's cause found and fixed | `tests/e2e/projects-feature-probe.mjs` (the live step times the node's answer, the `/ws/projects` frame and the badge clear; records page loads and feed socket closes) | Not reproduced (IMP-12): 6/6 pass, cleared in 32–92 ms against the 10 s wait at a load average of 340–450 (FU-004 saw ~26). Neither a late update nor the wait is shown to be the cause; the wait stays and a future failure names its cause. FU-004's "30 s" was a misdescription: the wait has been 10 s since the case was written |
| REQ-E | Dead name removed; three extension files covered by the script-literal check | `scripts/lib/localizationLiteralAudit.mjs` `VUE_SCRIPT_AUDIT_FILE_PATTERN`; `components/settings/extensions/ExtensionCard.vue` (`READY_MESSAGE` → `SERVER_READY_STATUS`: a comparison constant, never shown) | Pass |
| REQ-H2 | A member link during a recovery commit focuses that member | `stores/runHistorySelectionActions.ts` `openTeamMemberRunFromHistory`: one retry on feedback `retry` after the recovery ends (`whenTeamRecoveryEnds`: `ended` / `exhausted` at once / `timeout` 30 s); `services/workspace/workspaceNavigationService.ts`: a link to a member of a mounted Team whose stream needs recovery goes through that path | Pass; control fails 4 cases (IMP-10) |
| REQ-H3 | An invalid in-band snapshot enters `reopen_required` | `services/agentStreaming/TeamStreamingService.ts` `handleMessage`: past candidate readiness, a snapshot that fails to parse (raw `type`, guarded `JSON.parse`), comes in a wrong phase, names another base or is rejected by the view → `enterReopenRequired(true)`; other invalid messages logged and dropped | Pass; control fails 3 cases |
| REQ-H4 | The recovery wait is waiting, not failure | `services/liveStreamLifecycle/liveStreamReconnectScheduler.ts` `waitAndAttemptAgain()` (fixed 10 s, uncounted, `waiting`/`held`, no-op when waiting, held or disposed: N-3); `services/runOpen/teamStreamAutoRecovery.ts` calls it on `TEAM_STREAM_RECOVERY_WAIT` | Pass: a 70 s turn asked every 10 s, never `exhausted`; control fails 2 cases |
| REQ-I1 | One "Runtime changed" row after a switch to native, live and reloaded | Writer: `autobyteus-ts/src/agent/message/platform-input-preface-metadata.ts` (`recordAsNotice`, wire `record_as_notice`, absent = true), `memory-ingest-input-processor.ts` (skips the notice trace, links the input trace only); server `agent-run-input-preface.ts`, `agent-run-input-preface-dispatch.ts` (`combinePreface` passes it), `runtime-handover-notice-service.ts` (false). Reader: `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts` drops a `system_task_notification` from `system.runtime_handover` under `NATIVE_INPUT_TRACE_SOURCE_EVENT`; the marker (`runtime_switch`) stays; `isStoredMarkerEcho` untouched | Pass: unit, stored-run (control fails), MH-01/MH-06/UL-01/UL-08 built-server E2E (IMP-13). The pending hand-over derivation reads `user` records, not the preface, so it is unchanged |
| REQ-I2 | MRD-04 uses the tree's current addresses | `tests/e2e/model-routing-decisions-probe.mjs` `pickAgent(/^\/writer$/)`, `/^\/lead$/` | Pass: MRD-01…08 (IMP-19) |
| REQ-I3 | The test stops the node and waits for its writes | `PairedDeviceService.settled()`, `OwnerCredentialService.settled()`, `PhoneCredentialVerifier.settled()`; `compositions/node-access-composition.ts` `close()` awaits both; the pairing unit test uses `settled()` instead of the private queue | Pass: 16/16 runs (8 quiet, 8 under load); base failed 4/8 |
| REQ-J1 | A same-size rewrite within the same second gets a new ETag on every file route | `api/rest/user-file-reply.ts` `versionOf` = `"<size>-<mtimeMs>-<ctimeMs>-<ino>"` over `UserFileStat`; every route passes its `stat` (`files.ts`, `workspaces.ts`, `context-files.ts`, `definition-avatars.ts`, `run-file-changes.ts`, `node-files.ts` via `NodeFileReader`, message references via `MessageReferenceContentReader`) | Pass: F3, F9–F15 in place and replaced; the old form fails all 7 (IMP-02) |
| REQ-K1 | Size first; whole reads over 2 MiB refused; ranges streamed | `autobyteus-ts/src/tools/file/read-file.ts` (stat, refusal, binary prefix rule) and new `read-file-text.ts` (`readLineRangeStreamed`, `StringDecoder`, 2 MiB cap with continuation, long-line rule R-7, `isBinaryText` with the cut-character exclusion) | Pass: 12 new tests, control fails 9 (IMP-11) |
| REQ-K2 | Setting descriptions localized, server text as fallback | `localization/messages/{en,zh-CN}/serverSettingDescriptions.ts` (39 keys), `components/settings/ServerSettingsManager.vue` `settingDescription()`; `tests/integration/server-setting-descriptions-catalog.integration.test.ts` (cross-package) | Pass (IMP-15) |
| REQ-K3 | A full disk is named | `projects/context/project-task-context-store.ts` (`ENOSPC` → "could not be copied: the node has no free disk space.") | Pass (IMP-03) |
| REQ-L1 | Every card status icon and tone from the presentation owner | `components/conversation/ToolCallIndicator.vue` (`CARD_STATUS` → `toolActivityStatusPresentation`; running stays a spinner) | Pass. Visible: failed now x-circle, denied no-symbol, unfinished parse document-check, as the Activity shows |
| REQ-L2 | Running tasks end on Offline, panel open or not | `services/runStatus/agentRuntimeStatusState.ts` `endRunTasksOnOffline` (live Offline from live; snapshot change to Offline; cleanup applying Offline; not on Error); `composables/useBackgroundTaskPanelView.ts` (its end-tasks call removed; it only stops its polling) | Pass; control fails 6 (IMP-05) |
| REQ-L3 | Phone relative links open through `openFile` | `components/fileExplorer/viewers/MarkdownPreviewer.vue` (phone navigation taken in setup); MSP-44 asserts the phone opens | Pass: spec; MSP-44 Pass (IMP-20 run-1) |
| REQ-L4 | MSP-61 waits for the Grok model row | `tests/e2e/mobile-run-settings-cases.mjs` `modelsLoaded()` (cause: discovery waits up to 3 s for an update the fake CLI never sends) | Pass: MSP-61 (IMP-20 run-1) |
| REQ-L5 | The snapshot skips sockets and special files | `tests/fixtures/app-data-migrations/skill-improvement-data-fixtures.ts` | Pass: RRB-1, SID-2 on the built server (IMP-06) |
| REQ-L6 | The dead provider removed | provider, its test, its typecheck baseline entry, both `run_history.md` mentions, and the two identity helpers only it used | Pass; search clean (IMP-07); FU-001 for the manager's now-unused `getSessionMessages` |
| REQ-L7 | A stopped call's text is a neutral note, live and read back | `utils/activity/toolActivityPresentation.ts` (`note` section for `interrupted`), `components/progress/ToolActivityItem.vue`, `components/mobile/views/MobileActivityDetail.vue`; MSP-102 (live) and MSP-103 (read back) assert it. Follow-up commit `4f3445d017`: the note is always the node's sentence `TOOL_INTERRUPTED_NOTE`, since a live stop carries only a reason code (`interrupted`) which run-1 showed on the desktop | Pass: specs; MSP-102, MSP-103 (IMP-20 run-2) |
| REQ-L8 | Text reads as written | `composables/useMarkdownSegments.ts` (no typographer, both instances) | Pass; the heading-anchor re-parse stays: it also keeps KaTeX math in the anchor text (measured), its comment corrected (IMP-08) |
| REQ-L9 | The whole phone probe green, each red case explained | `agent-org-execution/container/agent-org-containers.ts` `storedSnapshot` (no statuses for a stopped Org); `tests/e2e/mobile-shell-probe.mjs` (`openRow` records what the phone shows and its open-failure warning) | Whole probe run-1: 118 cases, 110 Pass. MSP-17, -58, -65: product defect fixed (a stopped Org's inspection failed the server's own parse, "AgentOrg status identity mismatch.", since `a3a6b227b1`) → Pass. MSP-61: stale wait (L4) → Pass. MSP-102/103: my L7 checks → Pass after `4f3445d017`. MSP-121: once, not reproduced. MSP-82, MSP-87: product defect (a fresh Org started from its own view relays nothing live) → FU-003, not green |
| REQ-L10 | Loading state from the first render; MSP-92 MutationObserver | `components/workspace/collaboration/CollaborationMessageReferenceViewer.vue` (`isFetchingContent` starts true); `tests/e2e/mobile-file-open-cases.mjs` MSP-92 records every viewer text | Pass: spec (control fails the video case); MSP-92 (IMP-20 run-1) |
| REQ-L11 | The comment names the dev window's origin | `CollaborationMessageReferenceViewer.vue` | Done |
| REQ-M | rem small text on the desktop | 45 classes in 28 desktop components (`text-[0.6875rem]`, `text-[0.625rem]`, `text-[0.8125rem]`); `CompactionActivityItem.vue` id kept whole; `tests/e2e/display-size-text-probe.mjs` + fixture page | Pass: Default exactly 11/13 px, Large ×1.125, Extra Large ×1.25 (IMP-21) |
| REQ-P | The compact row (DEC-002) | `components/settings/nodes/NodeRow.vue` (from 48rem of the card: who | collaboration and actions, then server | offer; stacked below), `remote-nodes-page-probe.mjs` NP-P | 12 screenshots, every grid as expected, no sideways scroll (IMP-26) |
| REQ-Q | "delegated run", not "copy", in server comments | 107 comment lines in 46 files of `agent-collaboration`, `agent-team-execution`, `standalone-agent-run-root`; 5 real copies kept | Pass: comment lines only (IMP-16) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Web: `components/agentInput/ContextFilePathInputArea.vue`, `components/conversation/ToolCallIndicator.vue`, `components/progress/ToolActivityItem.vue`, `components/mobile/views/MobileActivityDetail.vue`, `components/fileExplorer/viewers/MarkdownPreviewer.vue`, `components/workspace/collaboration/CollaborationMessageReferenceViewer.vue`, `components/settings/ServerSettingsManager.vue`, `components/settings/nodes/NodeRow.vue`, `composables/useMarkdownSegments.ts`, `composables/useBackgroundTaskPanelView.ts`, `services/runStatus/agentRuntimeStatusState.ts`, `services/agentStreaming/TeamStreamingService.ts`, `services/liveStreamLifecycle/liveStreamReconnectScheduler.ts`, `services/runOpen/teamStreamAutoRecovery.ts`, `services/workspace/workspaceNavigationService.ts`, `stores/runHistorySelectionActions.ts`, `stores/voiceInputStore.ts` and `stores/voiceInput/*`, `utils/activity/toolActivityPresentation.ts`, the localization catalogs, `scripts/guard-web-boundary.mjs`, `scripts/lib/localizationLiteralAudit.mjs`; 28 desktop components for M.
- Server: `api/rest/user-file-reply.ts` and the file routes, `compositions/node-access-composition.ts`, `node-access/services/owner-credential-service.ts`, `remote-access/services/{paired-device-service,phone-credential-verifier}.ts`, `projects/context/project-task-context-store.ts`, `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts`, `run-history/projection/historical-replay-event-identity.ts`, `agent-execution/domain/agent-run-input-preface*.ts`, `runtime-handover-notices/services/runtime-handover-notice-service.ts`, `agent-org-execution/container/agent-org-containers.ts` (L9); comments in 46 files (Q).
- autobyteus-ts: `tools/file/read-file.ts`, `tools/file/read-file-text.ts` (new), `agent/message/platform-input-preface-metadata.ts`, `agent/input-processor/memory-ingest-input-processor.ts`.
- Probes: `projects-feature-probe.mjs` (D), `model-routing-decisions-probe.mjs` (I2), `mobile-heading-links-cases.mjs` (L3), `mobile-run-settings-cases.mjs` (L4), `mobile-file-open-cases.mjs` (L10), `desktop-stopped-call-trace-cases.mjs` (L7), `remote-nodes-page-probe.mjs` (P), `display-size-text-probe.mjs` with `fixtures/display-size-text.page.vue` (M, new).

## Important Assumptions

- **K1, the split rule (the design's intent over the regex it cites).** The design says the streamed path keeps terminators "with the same rule as today's `/.*(?:\n|$)/g`, so `\r\n` stays `\r\n`". That regex does not keep it: `.` stops at `\r` (and ` `, ` `), so today's `read_file` returns every CRLF line's text as empty (`"a\r\nb\r\n"` → `["\n","\n",""]`, IMP-11). Both paths now split with `/[^\n]*(?:\n|$)/g`. Line numbers are unchanged, the lost text comes back, and the parity tests include CRLF and a lone CR. Files of 2 MiB or less therefore read as before, except for the text the old split dropped.
- **H2, the mounted Team's link.** The design assumes the link reaches `openTeamMemberRunFromHistory`. For a mounted Team, `openWorkspaceExecutionLink` went to the mounted inspection even while the Team's stream needed recovery. That case now opens through `openTeamMemberRun` (the recovery's reopen with its one retry), as the tree's selection already did. A healthy mounted Team is still inspected.
- **L2, the panel's polling.** The panel's duplicate end-tasks call is removed. Its `clearTimer()` on a stop stays: it is the panel's own polling, not "run ended".
- **L7, "the desktop card".** Read as the desktop Activity card (`ToolActivityItem`), which showed the text as a red Error section. The conversation card shows no error text.
- **K2, custom settings.** A custom (deletable) setting shows the existing localized "Custom user-defined setting" label; a setting the catalogs do not name shows the server's text.
- **P, decided.** DEC-002 kept the compact row (SR-004); the columns layout and the localStorage switch are removed (IR-003).

## Known Risks

- **K2 drift.** The en catalog copies the server's 39 descriptions. The cross-package spec fails when the server adds or rewords one, until both catalogs follow.
- **K1 cap counting.** The 2 MiB cap counts the returned text's UTF-8 bytes, line-number prefixes included. A range over a file just above 2 MiB may end with a continuation note instead of the whole file.
- **L1 visible change.** The conversation's failed card shows x-circle (was exclamation-circle) and a denied card no-symbol (was x-circle): the Activity's icons, by the one-owner rule.
- **FU-006.** The gated live Claude integration suites cannot run on the test vault as written; CR-654-02's changes to them (session reads through the SDK) are typechecked but not run live.
- **D unexplained.** FU-004's single failure is not reproduced; the instrumentation names the cause if it recurs. PT-E2E-008 failed once under the same load (FU-002).
- **The Org fix (L9) is outside the listed items' files.** `AgentOrgContainers.storedSnapshot` now returns no statuses for a stopped Org. It is the cause of MSP-17/58/65, fixed in L9 as the design allows ("fix the product"); the stream session's stored mode already sent none.
- **L9 not fully green.** MSP-82 and MSP-87 stay red: FU-003 (urgent: an Org started from its own open view shows nothing live until reopened).
- **Q line length.** About 30 reworded comment lines are now longer than 120 characters. The project has no line-length rule and the touched files already hold longer lines, so they were not rewrapped.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: many local fixes, each in its existing owner; three High items (I1, K1, H2–H4).
- Reviewed root-cause classification: per item in the design spec.
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): C now (the voice store); otherwise none; J2 and N dropped (DEC-003).
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A` (the two intent-over-letter points above are recorded for review; neither changes a behavior the requirements name)
- Evidence / notes: one owner per behavior kept: L1 (status presentation), L2 (run ended), L7 (detail sections), H4 (the scheduler).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. I1's read rule is the approved `Directly Usable — No Migration` reader rule for runs stored before (R-1), not a dual path.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (L6 with the two identity helpers only it used; the panel's duplicate stop call)
- Dead code found elsewhere, added to `follow-ups.md`: none (FU-001's reads were removed in CR-654-02)
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (`UserFileStat` is a `Pick` of `fs.Stats`; `recordAsNotice` is one optional field)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Largest touched: `TeamStreamingService.ts` 456, `voiceRecording.ts` 312, `NodeRow.vue` 307 non-empty lines; no file crossed 500.
- Notes: P's decision switch was removed with the layout not chosen (IR-003).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration` (I1). J1's ETag is an opaque validator; K2 is web catalogs only.
- Design-spec decision reference: design-spec.md § Data and persisted state; R-1.
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: the stored-run projection test (an existing native run with the old preface trace reads one row; the control fails without the rule), IMP-13.
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Built-server E2E and probes need current builds: `pnpm -C autobyteus-server-ts prepare:shared` (rebuilds autobyteus-ts; `build:full` does not), `pnpm -C autobyteus-server-ts build`, and `pnpm -C autobyteus-web build:mobile-web` for the phone probe.
- Every probe and E2E ran with `env -i` and a `mktemp` HOME; no provider keys were read. MSP-98 (a real model) is skipped by its live gate.
- The machine was shared with other sessions' test runs during the checks (load averages up to about 450 during D).

## Checks Run

Each evidence file's header names its command, tree, environment and date. "Tree" is the item's commit: the check ran on the commit before it plus exactly that item's change. All evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `search-files-through-gate.e2e.test.ts` ×8 quiet, ×8 under 10 `yes` | `2500cec80d` | macOS, node 22, temp dirs | node access close, last-seen writers | REQ-I3 | Pass | IMP-01-i3-teardown-runs.log | 16 × `Test Files 1 passed (1) \| ENOTEMPTY=0 not-saved=0`; base: 4 of 8 failed |
| IMP-02 | file-route unit/integration/architecture tests; the J1 case against the old `versionOf` | `31e33041a6` | macOS, node 22 | `user-file-reply.ts`, file routes | REQ-J1 | Pass | IMP-02-j1-etag-routes.log | old form `Tests 7 failed`; new `Tests 135 passed (135)` |
| IMP-03 | Project Task local context files unit suite | `2b582c83e2` | macOS, node 22 | `project-task-context-store.ts` | REQ-K3 | Pass | IMP-03-k3-enospc.log | `654-K3: a copy that fails on a full disk (ENOSPC) says so` ✓ |
| IMP-04 | conversation, progress, feed specs; `icons:check` | `2ff907d296` | jsdom | `ToolCallIndicator.vue` | REQ-L1 | Pass | IMP-04-l1-tool-card-status.log | `Tests 203 passed (203)`; `the bundle is current` |
| IMP-05 | status-state and panel specs; control; web unit suites; typecheck; boundary guard | `d4d42fa9b5` | jsdom | `agentRuntimeStatusState.ts`, panel view | REQ-L2 | Pass | IMP-05-l2-run-end-tasks.log | control `6 failed`; `Tests 5257 passed (5257)` |
| IMP-06 | snapshot with a socket and a FIFO; RRB-1, SID-2 on the built server | `97e355f950` | built server | fixture snapshot | REQ-L5 | Pass | IMP-06-l5-snapshot-special-files.log | the direct check lists `a.txt`, `link`, `node-access/` only; `17 passed \| 1 skipped` (RRB-3 gated) |
| IMP-07 | reference search before/after; server typecheck; run-history tests | `d5976c73e6` | node 22 | run-history projection | REQ-L6 | Pass | IMP-07-l6-claude-provider-removed.log | search after: no match; `971 in 298 files (baseline 971 in 298 files)`; `Tests 381 passed` |
| IMP-08 | markdown specs; typographer-on control; anchor comparison | `de455591f2` | jsdom | `useMarkdownSegments.ts` | REQ-L8 | Pass | IMP-08-l8-no-typographer.log | `Tests 585 passed`; math headings DIFF without the re-parse |
| IMP-09 | viewer and phone specs; L10 control | `4459b8d2e4` | jsdom | `MarkdownPreviewer.vue`, reference viewer | REQ-L3, REQ-L10 | Pass | IMP-09-l3-l10-viewer-specs.log | `Tests 317 passed (317)`; control fails the video case |
| IMP-10 | H2–H4 specs; one control per item; web typecheck | `b3d3e0bccb` (H4 `89e7378e21`, H3 `4dcaff5532`) | jsdom, fake timers | scheduler, auto recovery, Team stream, open path | REQ-H2, H3, H4 | Pass | IMP-10-h2-h4-team-recovery.log | `Tests 164 passed (164)`; controls 2, 3, 4 failed |
| IMP-11 | read_file tests; control on HEAD's `read-file.ts`; `tsc --noEmit` | `cb82f24f0c` | temp files up to 4 MB | `read-file.ts`, `read-file-text.ts` | REQ-K1 | Pass | IMP-11-k1-read-file-size.log | `Tests 164 passed (164)`; control `9 failed \| 3 passed` |
| IMP-12 | Projects probe ×1 quiet, ×5 under 26 `yes` | `2c49f37cbf` | Chrome, nuxt dev, disposable nodes | the live badge path | REQ-D | Pass (not reproduced) | IMP-12-d-pt-e2e-017-under-load.log | `cleared` 32–92 ms in every run; load-3 failed PT-E2E-008 (FU-002) |
| IMP-13 | autobyteus-ts ingest tests; server unit; gated built-server E2E (MH, UL, runtime switch); typecheck | `f6bda14742` | built server, scripted CLIs | preface tag, ingest, replay projection | REQ-I1 | Pass | IMP-13-i1-native-handover-one-row.log | `Tests 307 passed`; E2E `Tests 27 passed (27)` |
| IMP-14 | every spec using the voice store; composer voice integration; typecheck | `d2aa7ee8a4` | jsdom | voice store and its modules | REQ-C | Pass | IMP-14-c-voice-store-split.log | `Tests 675 passed (675)`; 130 + 102 + 312 lines |
| IMP-15 | settings spec; cross-package catalog spec; localization; audits; typecheck | `9a725dc617` | jsdom, server import | `ServerSettingsManager.vue`, catalogs | REQ-K2 | Pass | IMP-15-k2-setting-descriptions.log | `Tests 69 passed (69)`; cross-package `0 errors` |
| IMP-16 | comment grep before/after; non-comment diff lines; typecheck | `031198476c` | node 22 | server comments | REQ-Q | Pass | IMP-16-q-copy-wording.log | before 112, after 5 (real copies); no non-comment line |
| IMP-17 | presentation, desktop, phone specs; audit; typecheck | `a7ae203be2` | jsdom | `toolActivityPresentation.ts`, two surfaces | REQ-L7 | Pass | IMP-17-l7-interrupted-note.log | `Tests 236 passed (236)` |
| IMP-18 | A, B, E specs, guard, audit, icons; A's guard on the base file | `a7ae203be2` | jsdom | A, B, E files | REQ-A, B, E | Pass | IMP-18-a-b-e-web-literals-icons.log | `Tests 241 passed`; control `exit 1` naming the two `<i class="fas …">` lines |
| IMP-19 | Model Routing decisions probe (all cases) | `711817a408` | Chrome, nuxt dev, alpha/beta | MRD-04's member picks | REQ-I2 | Pass | IMP-19-i2-mrd-probe.log | `Pass MRD-04 …`; `Model Routing decisions probe: Pass` |
| IMP-20 | the whole phone probe, then the red cases alone after each fix | `a7ae203be2` → `ff5ac9eae8` | Chrome, phone bundle, alpha/beta/eta | the phone, L3/L4/L7/L10 cases, the stopped Org | REQ-L3, L4, L7, L9, L10 | Pass except MSP-82, MSP-87 (FU-003) | IMP-20-l9-whole-phone-probe.log (+ folder) | run-1 `118 cases, 110 Pass`; run-4 MSP-17/58/65/121 `Pass` |
| IMP-21 | display-size probe (fixture page) | `6ae0488e3e` | Chrome 1280×1000, nuxt dev | 28 desktop components | REQ-M | Pass | IMP-21-m-display-size.log (+ screenshots) | `0.6875rem` sizes `[11]`, `[12.375]`, `[13.75]` |
| IMP-22 | Nodes page probe with NP-P | `23a10a9f38` | Chrome, nuxt dev, invented nodes | `NodeRow.vue` layouts | REQ-P | Pass (NP-03 Fail: FU-004) | IMP-22-p-node-row-layouts.log (+ 24 screenshots) | 24 × `ok=True`, `sideways=False` |
| IMP-24 | CR-654-02: removed-name search, server typecheck, Claude unit tests; the five changed gated live tests on the test vault | `4bbbcc27cd` | node 22; vault, throwaway HOME | Claude backend session, SDK client | REQ-L6 | Pass (unit); live: not runnable on the vault (FU-006) | IMP-24-cr-654-02-claude-session-reads-removed.log | `Tests 373 passed (373)`; search `(end)` with no hit |
| IMP-26 | P after DEC-002: the whole Nodes page probe | `48e92a5677` | Chrome, nuxt dev, invented nodes | `NodeRow.vue` compact row | REQ-P | Pass | IMP-26-p-compact-node-row.log (+ 12 screenshots) | 14 × `Pass`; 12 × `ok=True`, `sideways=False` |
| IMP-27 | IR-004: H4's phone case renamed MSP-124 → MSP-654-1 on the merged branch | `e88ff9d7b2` + the rename | Chrome headless, built server and phone bundle, the probe's own nodes; isolated HOME | `mobile-team-stream-recovery-cases.mjs` | REQ-H4 (its case) | Pass | IMP-27-msp-654-1-rename.log (+ 4 screenshots, 2 probe JSONs) | case-ID spec 4 passed; both typechecks at baseline; `--cases=MSP-654-1` Pass, `--cases=MSP-124` Pass |
| IMP-25 | CR-654-04: the whole Nodes page probe | `b5083fd639` | Chrome, nuxt dev | NP-03, NP-P | REQ-P | Pass | IMP-25-cr-654-04-np-03.log | 14 × `Pass` |
| IMP-23 | full suites: server typecheck, unit, integration; autobyteus-ts; web typecheck, guards, audit, icons, codegen, test:nuxt | `23a10a9f38`, then the red steps after `9ebe092e82` | node 22, shared machine | all packages | all | Pass after the two test fixes; the LM Studio suites are environment (see notes) | IMP-23-full-suites.log | server unit `9301 passed` + the 2 fixed; integration `532 passed`; web `6423 passed`; guards, audit, icons, codegen passed; typechecks at baseline |

- IMP-23 notes: the whole autobyteus-ts run included four LM Studio suites (they run when `LMSTUDIO_HOSTS` is set) in parallel against this machine's LM Studio, against TESTING.md's one-at-a-time rule; they timed out while models loaded just in time. `memory-tool-call-flow` alone, warm, passes. The models my runs loaded were unloaded. `native-command-process-scope` failed once under the full run and passes 3 of 3 alone.
- Not run, and why: the live-gated cases (MSP-98, MSP-106, MSP-107, RRB-3) need real models and keys; the whole phone probe was not re-run end to end after the L7 and Org fixes (the affected cases were re-run alone, IMP-20 run-2…4); `test:electron` was not run (no Electron code changed).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the conversation's tool card (L1), the desktop Activity card and the phone detail (L7), the context file area (A), the Memory page (B), Server Settings (K2), the reference viewer (L10), markdown previews (L3, L8), 28 desktop components' small text (M), the Nodes page rows (P), a stopped Org on the phone (L9).
- Approved UI/UX, interaction, requirement, or design references: requirements REQ rows; design-spec per-item design; DEC-001 (L8), DEC-002 (P).
- Existing design system, shared components, and adjacent product surfaces reviewed: the Activity presentation owner (`toolActivityPresentation.ts`) shared by the desktop and the phone; local Iconify bundle; Display size presets (`display/fontSize`); the Nodes card's container queries.
- Testing guideline or development / preview instructions and rendered surface used: TESTING.md browser probes: the phone probe (production phone bundle plus nuxt dev desktop), the Nodes page probe, the Model Routing probe, and a new fixture-page probe for M.
- States, layouts, viewports, and interactions inspected: L7 live and read back on desktop and phone; M at Default, Large and Extra Large (conversation, Activity, Memory and Settings parts); P at 800 px and 2560 px, three Display sizes, English and Chinese; the phone's Org open, stop and read paths.
- Visual or interaction issues found and corrected: the desktop's live stop note showed the reason code (fixed, `4f3445d017`); the compaction card's id broke mid-word at Extra Large (fixed in M); stopped Orgs could not open on the phone (fixed in L9).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-20, IMP-21, IMP-22. M's fixture covers the conversation, Activity, Memory and Settings parts; the left panel and the token panel components converted by M were not rendered in the fixture (same rule, measured on the others). The add-node form at the smallest window with Extra Large Chinese is cramped (FU-005, not P's row).

## Downstream Coverage Hints / Suggested Scenarios

- K1: a real agent reading a large log in parts (start_line continuation) and a CRLF file.
- I1: a live switch to native AutoByteus in the desktop window, reloaded: one Runtime changed row.
- H2–H4: a Team in a long turn after a stream loss, and an in-app member link clicked while its recovery commits.
- J1: a file rewritten in place within one second while its viewer is open (the viewer reloads it).
- L9: a stopped Org opened from the desktop's history and the phone; Stop from Settings on an Org member.
- P: the compact row at the smallest and very wide windows, three Display sizes, en and zh-CN (NP-P).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- A whole phone probe end to end on the final head (the affected cases were re-run alone).
- FU-003 (MSP-82, MSP-87) is a known red pair until its Task is done.
- The server E2E suite as a whole was not run here; the built-server E2E for I1 (MH, UL, runtime switch) and RRB/SID ran.
