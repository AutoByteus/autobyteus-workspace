# API/E2E Coverage Investigation: autobyteus-852 (ios-privacy-dictation-852)

The plan. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-003)
- Investigation Notes: `investigation-notes.md` (S-1..S-20)
- Solution Revision Record: `solution-revision-record.md` (SR-001..003)
- Design Spec: `design-spec.md` (Ready; § "The Policy Text (target)" and its statement → evidence map)
- Supplemental Task Artifacts: `app-privacy-assessment.md` (for 851; the Solution Designer sends it, AC-005); `follow-ups.md` (FU-852-001..005)
- Design Review Report: `N/A — not applicable` (direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (IR-003)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report / Revision Record: `code-review-report.md`, `code-review-revision-record.md` (CRR-001, API-02 failure origin only; direct Small / Low)
- Delivery Revision Record: delivery-revision-record.md DR-001/002 (prior publication)
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-003`
- Current Investigation Round: 3
- Trigger: IR-003 after PM reopened 852 on 2026-12-15
- Prior Investigation Reviewed: API-REV-002 and DR-002
- Latest Authoritative Investigation: this file

All paths are relative to the ticket folder `tickets/in-progress/ios-privacy-dictation-852/` unless absolute.

**Round 2 commit:** `516ac0893e` (IR-002, policy `86a8509514`); R-IMP-06/07 replace R-IMP-01/03. See amendments below.

**Initial commit under test:** `5dbe8306b1` on `codex/ios-privacy-dictation-852`. The policy commit is `10a0fe0428`;
`git diff --name-only 10a0fe0428 5dbe8306b1` lists only ticket files. Base: `origin/personal` `a7ebaa88b0`.
`origin/personal` has since moved to `7fa69d388f`, which does not touch `docs/privacy/`. Validation runs in my own
worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852-api-e2e`, on branch
`codex/ios-privacy-dictation-852-api-e2e` created at `5dbe8306b1`, a fast-forward of the ticket branch.

**Shipped source:** build 404 is `v1.5.18-beta.3` (A-2). The dictation, media-cache and logging code in my worktree is
identical to that tag (`git diff --stat v1.5.18-beta.3 HEAD` over `autobyteus-ios/AutoByteusMobile/Shell`,
`AutoByteusMobileCore/Media`, `Info.plist`, `AppShellCoordinator.swift`, `autobyteus-web/stores/voiceInput*`,
`composables/voiceInput`, `services/extensions`, `autobyteus-server-ts/src/api/rest/extensions.ts` and `src/logging`:
empty). Tests run here therefore exercise the shipped code. External code: `autobyteus-extensions`
`voice-input-v1.0.0` (identical to `0b81a63` in `voice-input/server`), and `autobyteus-voice-runtime` `v0.3.2`, which
the extension pins (`RUNTIME_VERSION = '0.3.2'`).

## Current Requirement And Design Basis

- REQ-001 / AC-001: the "Microphone and dictation" section states only facts of the shipped app and node software.
- REQ-002 / AC-002: the media cache in the local-data list; "Your choices" (camera/microphone, removing a node,
  deleting the app, node-held data, the developer holds none).
- REQ-003: plain language; "Last updated" = the merge date.
- REQ-004 / AC-003: camera/QR, node and contact sections unchanged in meaning; same path.
- AC-004: the public blob and raw URLs serve the new text after the merge (delivery's).
- AC-005: the assessment reaches the PM (the Solution Designer's).
- Escalation trigger (design): a statement that differs from the shipped behavior goes back to the Solution Designer.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-004 (UC-003 is a message the Solution Designer sends).
- Real-use scenarios added from investigating the implemented behavior:
  - UC-001: a reader checks the policy's claims against what the app does. The "behavior" a policy has is its truth
    about the shipped app, so each statement is checked against the shipped source, and executed where tests exist.
  - UC-001/UC-002: the App Store's "Privacy Policy URL" opens the file's GitHub page. Its path must stay the one App
    Store Connect links to, and the page must render the new headings.
- Scenarios that fit no listed use case: `None`
- Contrived scenarios: none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 dictation section | Changed | REQ-001, design map | Statement-by-statement fact check against the tag (API-01); executed by the existing tests that assert those facts (API-04, API-05) |
| UC-002 local data, "Your choices" | Changed | REQ-002, design map | Fact check (API-01): cache, removal with the node, no Keychain (deleting the app removes everything), Settings name; tests (API-04, API-05) |
| UC-003 assessment | New | REQ-005 | Not API/E2E's (a message, AC-005) |
| UC-004 camera/QR, node, contact | Passing through | REQ-004 | Diff (R-IMP-02) and my own read of the word diff (API-01) |
| The public page | Passing through (path) | DS-001 | Render (R-IMP-03); public URL today serves the old text at the same path (API-06); after the merge: delivery (AC-004) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | Yes (documentation) | the policy page GitHub renders | GitHub GFM render (IMP-03) | the public URL after the merge | delivery (AC-004) |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron | No | — | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No (`Not Affected`) | — | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes (claims about it) | statements about the iOS app, the node, the Voice Input extension and the voice runtime | source at the shipped refs; existing tests of those facts | the physical microphone (848 FU-002, accepted there) | none: the claims are about code |

## Project Execution Discovery

- Assigned task worktree: my own worktree above.
- Project type: pnpm monorepo. The change is one Markdown file under `docs/privacy/`, which no code, script or test reads.
- Testing guidelines: `/TESTING.md` (root; the only one) and `/TEST-CATALOG.md`.
- Conflict: see rule 9 in amendments.
- Changed build-input paths: `None` (only `docs/privacy/ios-mobile-privacy-policy.md` and the ticket folder). No fresh-start build.
- Secrets: none needed.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Using the test catalog" | group pick | pick independently before reading the Test Impact Plan; `others` runs on every ticket |
| `TESTING.md` "Cheap gates and whole suites" | gates | `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:test-catalog`; `pnpm check:module-cycles --ticket` during API/E2E; web boundary and localization guards once per ticket |
| `TESTING.md` "Test layers" | layer commands | `scripts-node`: `node --test`; `server-unit`: `vitest run`; `server-integration`: after `test:integration:prepare`; `web-nuxt`: `test:nuxt <file> --run --maxWorkers=2`; `harness:<name>`: `pnpm test:<name>`; `ios`: `xcodebuild … -only-testing:<target>` after `generate-project.sh` |
| `autobyteus-ios/README.md` | iOS tests | `scripts/generate-project.sh`, own simulator, delete it afterwards |
| lessons (own semantic memory) | safety | one heavy run at a time, `--maxWorkers=2`; temp files under one root `/private/tmp/api852`, removed by exact name |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Workspace install | my worktree | `pnpm install --frozen-lockfile` | done, exit 0 | — | — |
| iOS project + simulator | `autobyteus-ios` | `scripts/generate-project.sh`; `xcrun simctl create "852 api iPhone 17" …` | one xcodebuild run | `** TEST SUCCEEDED **` | `simctl delete <UDID>`; derived data removed by name |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| None beyond the tests' own fixtures | — | no node started, no real data touched | — |

## Independent Group Pick

Written from `TEST-CATALOG.md` before I read the implementation handoff's Test Impact Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `others` | "Needed when: Every ticket" | — |

No feature group is picked. The change touches no feature's code, only a Markdown file that no code, script or test
reads (`git grep -I "ios-mobile-privacy-policy\|docs/privacy"` outside `tickets/`: none). No item of "Changes that reach
other features" applies. The groups whose code the policy describes (`ios-app`, `phone`, `extensions`) are not
changed, but some of their existing tests assert the facts the new text states; those are run as fact evidence
(API-04, API-05), not as a regression pick.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `others` | Both | Run the whole group, including the parts the implementation could not run without an install (API-02, API-03) |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `others` group (56 files) | whole-code-base rules, guards, test helpers | TESTING.md every ticket | Still Valid | none reads the policy (search) | run (API-02) |
| `autobyteus-web/composables/voiceInput/__tests__/useComposerVoiceTarget.spec.ts` | a transcript is appended to the draft; `send` not called | REQ-001 "nothing is sent until Send" | Still Valid | — | run (API-04) |
| `autobyteus-web/stores/__tests__/extensions/phoneDictation.spec.ts`, `voiceInputStore.spec.ts` | the phone dictates only on the page's own node with a credential; availability; the transcription flow | REQ-001 "only to the node you are connected to", button only with Voice Input on | Still Valid | — | run (API-04) |
| `autobyteus-web/services/extensions/__tests__/extensionActionClient.spec.ts` | transcribe posts the WAV to the node's `/voice-input/transcribe` | REQ-001 "where it goes" | Still Valid | — | run (API-04) |
| `autobyteus-server-ts/tests/unit/api/rest/extensions/voice-input-routes.test.ts`, `extensions-routes.test.ts`, `tests/unit/extensions/voice-input-availability.test.ts` | the node's dictation routes and availability | REQ-001 | Still Valid | — | run (API-04) |
| `autobyteus-server-ts/tests/unit/logging/http-access-log-policy.test.ts` | log levels, suppression and registration (field list checked in API-01) | REQ-001 "not written to its logs" | Still Valid | — | run (API-04) |
| `autobyteus-ios/AutoByteusMobileCoreTests/Media/VoiceWavTests.swift` | the WAV is capped at ten minutes | REQ-001 "at most 10 minutes" | Still Valid | — | run (API-05) |
| `autobyteus-ios/AutoByteusMobileCoreTests/Media/MediaRangeCacheTests.swift` | LRU drop above the limit; removing a node deletes its entries only | REQ-002 media cache | Still Valid | — | run (API-05) |
| `autobyteus-ios/AutoByteusMobileCoreTests/SavedNodeStoreTests.swift` | saved node entries and their removal | REQ-002 "removing a node deletes its saved entry" | Still Valid | — | run (API-05) |
| `autobyteus-ios/AutoByteusMobileAppHostedTests/VoiceAudioInputTests.swift` | input loss or old-device unavailability interrupts without partial audio | REQ-001 "microphone disconnected → ends" | Still Valid | — | run (API-05) |
| Tests made untrue by the change | — | — | none: no test reads the file | search above | — |

## Planned Cases

The reused checks ran on `10a0fe0428`; since then only ticket files changed.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| R-IMP-01 | UC-001, UC-002; AC-001, AC-002 (text = design target) | the file | Reused | IMP-01 | same file content |
| R-IMP-02 | UC-004; AC-003 | the diff | Reused | IMP-02 | same file content; my own read of the word diff agrees (API-01) |
| R-IMP-03 | REQ-003; AC-004's heading | GitHub GFM render | Reused | IMP-03 | same file content; GitHub's own renderer |
| R-IMP-04-05 | `others` (part) | guards, catalog check | Reused | IMP-04, IMP-05 | same tree outside tickets |
| API-01 | UC-001, UC-002, UC-004; AC-001, AC-002, AC-003 | every statement vs the shipped source | Journey (source read) | each statement against `v1.5.18-beta.3`, `voice-input-v1.0.0`, runtime `v0.3.2`, with file:line; written to `evidence/api-e2e/API-01-statement-check.md` | the design's escalation trigger is a statement that differs from the shipped behavior |
| API-02 | `others` | whole-code-base checks | Existing Test | every `others` file by its layer command (except `autobyteus-web/tests/e2e/others/native-video-node.mjs`, a long-running node fixture, not a test) | TESTING.md: `others` runs on every ticket; the implementation ran only the parts without an install |
| API-03 | cheap gates | licensing, hygiene, module cycles, localization literals | Existing Test | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket`; `pnpm -C autobyteus-web audit:localization-literals` | TESTING.md gates the implementation could not run |
| API-04 | UC-001; AC-001 (executed facts) | web and server code the statements describe | Existing Test | `test:nuxt` the four web specs; `vitest run` the four server tests | executable proof of "only to the connected node", "draft, no send", log-level behavior, button availability |
| API-05 | UC-001, UC-002; AC-001, AC-002 (executed facts) | iOS core and app-hosted tests | Existing Test | `xcodebuild … -only-testing:AutoByteusMobileCoreTests/VoiceWavTests -only-testing:…/MediaRangeCacheTests -only-testing:…/SavedNodeStoreTests -only-testing:AutoByteusMobileAppHostedTests/VoiceAudioInputTests test` on my own simulator | executable proof of the 10-minute cap, the cache, node removal, input loss |
| API-06 | UC-001, UC-002; AC-004 (pre-merge part) | the public URL | Journey | `curl` the blob and raw URLs on `personal`: HTTP 200 at the same path, still the old text ("June 28, 2026", no dictation heading) | shows the URL App Store links to is this file, and that AC-004's check after the merge will see the change |

- Test progress log needed: `Yes`.

## Durable Coverage To Add

None. A Markdown file has no executable surface. Its truth is the statement check (API-01), backed by the existing
tests that assert relevant runtime facts (API-04, API-05); its publication is AC-004 after the merge.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The public page after the merge (AC-004) | only exists after the merge | low | No | delivery |
| A physical microphone; the bridge's background/interruption cancel at runtime | simulator only; no unit test of the bridge's observers; 848 validated dictation on iOS (S-15) and accepted the physical microphone (848 FU-002) | low: the source is direct (`ShellBridgeHandler.swift` observers → `cancelRecording`) | No | none |

## Ambiguities Or Reroute Triggers

None that blocks validation. The Solution Designer resolved API-01 note 11 in SR-002.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`

## Round 1 amendments

- API-02: focused confirmation of two failures in the layer log. FU-852-004 is a valid architecture check; the FU-852-005 harness has an obsolete import (Out Of Scope). TESTING.md rule 9 diagnosis applies; its suggestion to fix unrelated tests here conflicts with the approved document-only scope and the team follow-up rule. Request failure-origin review instead.
- API-05: include `autobyteus-ios/scripts/prepare-demo-web.sh --build` before generating the project as required by the iOS README.
- API-07: the TESTING.md cheap gates include both package typechecks even for a document. Run `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck` separately. Package AGENTS.md instructions: server vitest --no-watch, web --run.
- During this run the designer adopted API-01 note 11 as SR-002 (a1fd1e1978, REQ-001/AC-001). Recheck both changed bullets, including the memory-only statement between them (API-01 rows 8, 10 and 11), with the shipped implementation and tests. Verify the policy delta and updated GFM render. Reuse unchanged cases if the tree outside docs and ticket artifacts is identical.

## Round 2 — failure-origin review

Recheck API-02 against CRR-001, the original focus evidence and tree identities. Keep both observed failures, excluding only F-1 (FU-852-004) and F-2 (FU-852-005) from this ticket’s verdict. No implementation, policy, fixture, environment or base changes since round 1. Reuse all cases: another run cannot change origin or add evidence for the policy. No test changes or wider validation needed.

## Round 3 — SR-003 / IR-003, current plan

- Current worktree /Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852, codex/ios-privacy-dictation-852-r2 at e309ac1839 (policy 68c4342dae), base ce9c8dbcb1. Reopen after DR-002. IR-003 legacy and persistence checks clean. Root TESTING.md and AGENTS.md unchanged. Only two policy insertions and ticket files since base. No fresh-start trigger.
- Same independent group selection as above: others, unchanged in implementation plan. DR-001/002 already addressed base integration and gates. Only the policy changed outside tickets since integrated e64f1c4fce. No code or test intersection; reuse per reusing-test-results.md. API-02 remains historical with CRR-001 exclusions, not a green run. API-04/05 stand for the tagged code and unchanged statements; reuse type gates from DR-001. API-03 rerun ticket-mode cycles for new base and candidate, path hygiene, licensing and catalog. API-06 previous publication superseded by DR-002; AC-004 now must show both additions, not just unchanged date/heading.
- R-IMP-08/09 replace R-IMP-06/07 for target, diff and GFM. API-01 recheck statement 14 and choices (UC-001/002 AC-001/002) against S-12/18/19, inspect S-17/20 build provenance and preservation AC-003. No new legal assessment by validation.
- API-08: server-unit, existing extension-manager.test.ts Remove success and stop-refusal cases, still valid. Frozen pnpm install, prepare:source, vitest --no-watch, no live credentials. Exercises real removal semantics without user storage.
- API-09: temporary Node probe with the unmodified released voice-input-v1.0.0 module, generated silence and a protocol worker fixture. Check success, ordinary error, sudden host interruption during transcription, restart and manual deletion in a fresh temporary directory. No real device, personal data or model installation. Stop only the probe's own child. Not durable: implementation belongs to an external extension; this documentation-only ticket changes no code. Distinguish abrupt loss from unmeasured normal quit. No prediction of a future fix.
