# Code Review Report

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (round 2). The source-review sections below are round 1's (`CRR-001`), corrected where this round changes them
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) at SR-004
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), design SR-003
- Supplemental Task Artifacts Reviewed As Context: `evidence/`, `probes/`, [handoff.md](handoff.md)
- Relevant Solution Revision IDs: SR-001 to SR-004
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-003 (Pass, with AR-007)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md), with the SR-004 correction in `c09fb42b74`
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `N/A` (failure-origin round); round 1 was a `Full Review`
- Trigger: API-REV-001 `Fail`, APIF-001
- Coverage Investigation Reviewed: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report Reviewed: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Relevant API/E2E Revision IDs: API-REV-001
- Failing Case IDs: APIF-001, cases API-05c and API-05p (AC-008 with AC-006, UC-004)
- Exact Failing Commands / Execution Mode: in the coverage report; 05c on a real linux/arm64 image of this branch, 05p with the real status service and controlled command timing
- Failure Evidence Paths: `evidence/API-checks.txt` (05c, 05i, 05p), `evidence/API-node.txt`, `probes/api-status-at-adoption.ts`
- Reviewed code: `127a5beb90..8d285a3fa8`; last executable change `4de5735244`. HEAD `c09fb42b74` adds documents only
- Prior Review Round Reviewed: 1 (`CRR-001`, Pass)
- Latest Authoritative Round: 2

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the image's system part, the stored `state.json` and shared turn ending.

## Failure Origin — APIF-001 (Round 2)

**Origin: an implementation defect that this review missed.** The failing scenario is approved behavior: recreating a node with the new image is how existing nodes get Grok 2.x (UC-004), and its row must then say "Up to date on the unified channel" with no Switch (AC-008).

How it happens, traced in `25e0ae5271`:
1. A check starts, from the page or the background pass, and reads the installed version from the old copy: `agent-runtime-status-service.ts:328` or `:234`.
2. Meanwhile `reconcileCommand` takes the image's copy and announces the change. `agent-runtime-status-composition.ts:55-57` passes it to `checkInBackground`.
3. `checkInBackground` returns at once because the row is checking (`:230`). The announcement is dropped, and nothing remembers it.
4. The running check goes on to read the newest version. On this branch that read runs the launcher again (`readNewest`), which now starts 2.x.
5. The row settles on installed 1.0.106, newest 2.0.25, channel unified, "update available". It stays so until another check.

05p shows these steps with controlled timing. 05c saw the same mixed row on a real image, but does not show the exact timing.

**Consequence.** The stored copy and the launcher are right. The row offers an Update to a version that already runs, and update notifications and automatic updates read the same row. From the code, that Update would end with "2.0.25 is already the newest version"; I did not reproduce that part.

**Why it belongs to this ticket.** The guard at `:230` is older than the ticket and unchanged. The loss of the announcement is therefore not new. But the ticket makes this recreation the way every existing node gets 2.x, it makes the newest version depend on the active copy, and AC-008 fails on it. So it is `This ticket`, not a follow-up.

**Review gap.** Round 1 confirmed UC-004 up to the announcement and did not follow it into `:230`. The dropped announcement could be seen in the source. The invariant to check was: a changed copy always leads to a row read after the change. The timing on a real node was only shown by the run.

**Not the origin:** the test, its fixture or the environment. 05c waited for a row that was no longer checking. The separate AR-04 test fix (`39c5859a9d`) is for the later test-code review.

## Review Scope

All 18 changed server source files, the web types, card text and generated types, the Dockerfile layer and system level, the unit tests, the smoke script and the documentation. I read the recorded checks (IMP-01 to IMP-27) and reran none: the code did not change after them and no result was unclear. I read xAI's current unified install script as text; I did not run it. No Grok, container, account or key was used.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Grok on image nodes comes from xAI. The installed copy's channel decides the row, its updates and the Switch. A restart changes nothing. Two turn faults from #882 are fixed. SR-004 adds one beta after the merge.
- Design spec's use cases and production paths verified against the implementation: yes, UC-001 to UC-009. UC-010 has no code.
- Design review report and round confirmed: ARCH-REV-003
- Behavior-basis status: `Contradicted` for UC-004's row (CR-002); the rest is `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `Dockerfile.monorepo:102-110`: unified script to scratch, `#!` check, scratch home, real program to `/usr/local/bin/grok`, then the ELF, version and `command -v` checks. A failure fails the layer | |
| UC-002 | Confirmed | `readNewest` reads the active copy through its shim, then that channel's feed. `startUpdate` reads it again in the queue, refuses a skipped version and installs that channel's exact version. The start check requires equality | |
| UC-003 | Confirmed | `startUsePrevious` swaps the copies and checks through the shim. `programOf` finds both folder layouts, for `copyExists` and `runArgv` alike | |
| UC-004 | Contradicted (round 2) for the row; confirmed for the copy | `reconcileCommand` takes the image only when it is newer, differs from `seenImage` and is not skipped. Rollback sequences A and B hold. AR-007: an unreadable active image clears `seenImage`; with a store copy active it is kept | The row can keep the old installed version after the change: APIF-001, CR-002 |
| UC-005 | Confirmed | Agents start through the same shim. The installer's home is inside staging, and `keepProgram` keeps one real file from inside it | |
| UC-006 | Confirmed | `interpretGrokTurnCompleted` → `onPromptCompleted` → `turnFailure` → `settle`. Only the agent's own running prompt counts; a waiting message is answered first; `openTurn` clears the failure for the next turn | |
| UC-007 | Confirmed | `send` marks the message; `promptRuns` moves the mark to the running prompt; the converter fixes the trigger at the start and keeps it to the end. `buildAcpPromptBlocks` sends one trimmed text block, so `prompt[0]` is the user's text | |
| UC-008 | Confirmed | The Grok strategy keeps the vendor check and command, and now shares `readNewerGrokChannel` | |
| UC-009 | Confirmed | The offer has no command; `startSwitchChannel` reuses the kept copy or installs, with no skip check. The status service refuses while agents run | |
| UC-010 | Confirmed, no code | Belongs to Delivery after the merge | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-004 | Operational | Node owner | Recreates the container and keeps its volumes | Docker | Normal | start → `reconcileCommand` | New image's Grok, old copy previous | requirements | Supported Normal Scenario | Use |
| S-2 | UC-003, UC-009 | User | Node owner | Goes back, later switches or updates, then the node restarts | Settings → Agent Runtimes | Normal | row action → node installs → restart | The user's choice stays | AR-004 | Supported Normal Scenario | Use |
| S-3 | UC-002, REQ-010 | System | Update check or user | An install hangs or is stopped | Row, server close, time limit | Explicit Edge | `RuntimeProcessOperation.stop` | Everything it started ends | AR-001 | Supported Explicit Edge Scenario | Use |
| S-4 | UC-006 | System | Grok | Its own prompt fails, perhaps with a message waiting | `turn_completed` | Normal | DS-003 | Failed, with the reason | #882 FU-008 | Supported Normal Scenario | Use |
| S-5 | REQ-009 | Contract | Reader of the documentation | Which services a node contacts | `autobyteus-web/docs/settings.md` | Normal | - | xAI is named | requirements | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A second list of a node's contacts in the Settings documentation leaves out xAI | S-5 | REQ-009 | The page's documentation contradicts itself 12 lines apart | `autobyteus-web/docs/settings.md:747` against `:735-736` | Promote | This ticket | `Low`; one phrase |
| C-2 | `[unified]` is matched at the end of stdout and stderr together, so text on stderr would make a 2.x copy look stable | UC-002 | none found | - | 2.0.25 prints one line in every recorded case (`version-names-channel.txt`, `arch-rev-002-checks.txt`) | Reject | | No evidence that a real copy prints to stderr |
| C-3 | The installer's environment drops everything else of the server's, proxy settings included | UC-002 | none | The version check uses Node's `fetch`, and no document or image supports a proxy on a node | repository search; IMP-18 | Reject | | Isolation is intended |
| C-4 | After a Switch to the kept copy, 1.x becomes the skipped version and the 2.x skip is gone | S-2 | User | The row shows a skip only when it equals the channel's newest version, and `seenImage` guards the restart | `agentRuntimesPresentation.ts:36`, `reconcileCommand` | Reject | | No wrong text, no wrong version |
| C-5 | Stop, pressed after an own prompt failed and while a message waits, ends the turn as failed instead of interrupted | S-4 | User | The recorded failure wins, as it already does for a refused message | `acp-agent-session.ts`, `settle` | Reject | | The existing rule; DEC-005 |
| C-6 | The image runs the installer without its own `bin` first on `PATH` | UC-001 | Image build | The 1.x script would leave links in `/usr/local/bin`; the unified script links only under `$HOME`, which is the scratch home | the current script; `latest-in-image.txt` | Reject | | Matches the design |
| C-7 | A copy change announced during a check is dropped, and the row settles on two different copies | S-1, AC-008 | Node owner recreates the container; a check runs while the node starts | Failure Origin above | API-05c, API-05p, `agent-runtime-status-service.ts:230` | Promote | This ticket | `High`; the status service must not lose the change |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail (round 2) | CR-002 | Fix CR-002 |
| Matches behavior-defining supplemental artifacts | 1 | Pass | The `seenImage` prototype's three cases, plus AR-007 | |
| Data contract followed | 2 | Pass | `seenImage` is written only by `switchTo`, and read tolerantly with a version check | |
| Persisted-data transition decision followed | 2 | Pass | No migration. `earlierEntry` is the approved answer for stored 1.x copies | |
| Reusable owned structures | 2 | Pass | Channel facts in one file | |
| Shared-structure tightness | 2 | Pass | `homeScript` is its own kind; it adds no optional fields to the others | |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-005 run through the planned owners | |
| Off-spine concern clarity | 3 | Pass | Version reading in `runtime-newest-version.ts` serves the store owner | |
| Task design health assessment | 4 | Pass | Channel rule now has one owner, as planned | |
| Ownership boundaries | 4 | Pass | Stop stays in `RuntimeProcessOperation`; turn end stays in the session | |
| Existing capability reuse | 4 | Pass | `signalProcessGroups`, `describeAcpError`, `turnFailure` | |
| Repeated coordination ownership | 4 | Pass | One `installVersion`; the skip check sits with the two callers that need it | |
| No unjustified duplication | 4 | Pass | The old private `newerUnified` is gone | |
| Empty indirection | 4 | Pass | None added | |
| Authoritative Boundary Rule | 4 | Pass | The status service uses only the installer interface | |
| Dependency graph | 5 | Pass | IMP-26: 0 new reciprocal pairs. One new edge, `agent-runtime-install-catalog.ts:2` → `grok/grok-release-channels.ts`, reported at depths 2 and 3 inside the existing groups (243 and 276 members, unchanged). It is the planned edge | |
| Visible dependencies | 5 | Pass | `fetchText` is passed in; no new lookup | |
| Interface clarity | 6 | Pass | Null `switchCommand` has one meaning: AutoByteus switches by itself | |
| Separation of concerns | 7 | Pass | | |
| File placement | 7 | Pass | Vendor facts under `runtime-management/grok` | |
| Flat-vs-over-split | 7 | Pass | Two new files, each with one job | |
| Naming | 8 | Pass | `seenImage` and channel are in the glossary | |
| Patch-on-patch control | 9 | Pass | | |
| Test scenarios clear and aligned | 11 | Pass | A, B and C cases, both layouts, joined failure, trigger table | |
| Fixtures reusable | 11 | Pass | Existing harness extended | |
| No stale tests in changed scope | 11 | Pass | `agent-runtime-node-installs-container.e2e.test.ts:293` still slows npm's Grok; the plan gives it to API/E2E | |
| Tests changed outside the picked groups | 11 | Pass | None | |
| New tests' folder and name | 11 | Pass | `grok-node-channels`, `home-script-install` in `runtime-management/agent-runtime-installs` | |
| Catalog entries and check | 11 | Pass | IMP-20: 3,666 files, no regrouping | |
| API/E2E readiness | 11 | Pass (round 1) | | |

The planned rules hold: no command or channel name in `agent-runtime-node-installs.ts` or `runtime-package-install.ts`, no Grok name in the ACP layer, and `grok-release-channels.ts` imports only `runtime-version.ts`.

## Source File Size And Structure Audit (If Applicable)

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `acp-agent-session.ts` | 435 | 439 | Pass | Pass | Pass | Pass | None | |
| `agent-runtime-node-installs.ts` | 402 | 411 | Pass | Pass (108 lines) | Pass | Pass | None | |
| `acp-session-update-converter.ts` | 316 | 320 | Pass | Pass | Pass | Pass | None | |
| `runtime-package-install.ts` | 98 | 114 | Pass | Pass | Pass | Pass | None | |
| `runtime-newest-version.ts` (new) | - | 38 | Pass | Pass | Pass | Pass | None | |
| `grok-release-channels.ts` (new) | - | 27 | Pass | Pass | Pass | Pass | None | |
| Other changed source files | up to 219 | up to 219 | Pass | Pass | Pass | Pass | None | |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `earlierEntry` locates copies users already have; approved in REQ-006 and tracked for removal in FU-002 |
| No legacy old-behavior retention | Pass | npm Grok is gone from the image and the node |
| Dead code removed in the touched files | Pass | `installEnvironment`, `.grok-home`, `newerUnified` and the node's Switch refusal are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None in code. For the documentation line, see CR-001.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: node contacts, channels, sizes, level 4, turn failure and compaction trigger
- Files or areas likely affected: already updated, except the phrase in CR-001. `TESTING.md` belongs to API/E2E.

## Additional Material Premise Validation (When Required)

None new or reclassified. The upstream decisions stand.

## Review Scorecard (Mandatory)

Round 1's scorecard, with category 1 corrected by CR-002. The next source review scores again.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-002 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

## Findings

### CR-001 — The Settings documentation still lists a node's contacts without xAI

- Severity and category: `Low`, category 10
- Protects: REQ-009 (candidate C-1)
- Problem: `autobyteus-web/docs/settings.md:747` says a node contacts "the npm registry, nodejs.org, Antigravity's installer". Lines 735-736 of the same section, and the page itself, also name xAI.
- Required action: add xAI (Grok) to that list. It changes no code and needs no new source review. Delivery can do it in its documentation sync, or Implementation if it returns to this branch first.
- Classification and owner: `Low`; the review passes with it.

### CR-002 — A node that takes the new image can keep showing the old Grok version

- Severity and category: `High`, category 1
- Protects: UC-004, AC-008, AC-006 (candidate C-7, case APIF-001)
- Problem: `agent-runtime-status-service.ts:230` drops the copy change while the row is checking, and the running check mixes the old installed version with the new copy's channel and newest version. See Failure Origin.
- Required action, in the status service, which owns the row:
  - A copy change that arrives during a check must lead to a row whose installed version, channel and newest version are all read after the change, without another click.
  - Do not publish the mixed row, and do not announce it to the update notifications, before that read.
  - The page's check also reads the sign-in state; the background check does not. If the running check is replaced or repeated, the account must not stay on "checking".
  - An ordinary background check may still be skipped while a check runs. Only a copy change must not be lost.
  - No waiting, no retry loop and no Grok-specific code. The rule holds for all five agent runtimes.
- Tests: add 05p's sequence as a unit test beside the other node-install status tests, for a check from the page (with the account settled) and one from the background pass. Update the check text in `agent_runtimes.md` if it no longer fits.
- The file has 477 non-blank lines, so the fix must stay small (limit 500).
- Classification and owner: `Local Fix`, `/implementation_engineer`. The design already says that a copy change re-checks the row (DS-008 of autobyteus-344), so no redesign is needed.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`, owned by implementation (CR-002). CR-001 (`Low`) stays open and can be fixed in the same change.

## Recommended Recipient

- `/implementation_engineer`. The fix returns through source review and API/E2E.

## Residual Risks

- API/E2E left for the corrected build: the full real-version suite, the remaining shared checks and the unsigned desktop build.
- RK-001: a signed-in Grok turn in Docker is unproven.
- `origin/personal` was 99 commits ahead at round 1, with key-vault changes near this code. The merge needs its own rerun plan.
- SR-004 approves one beta after the merge (DEC-010, the user's words). This review authorizes no merge, release or deployment. Earlier the user asked to hold releases from `personal` until two other fixes were ready, so Delivery should confirm that hold has ended.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: category 1 is corrected from 10 to 7 (CR-002); category 10 stays 9.5 (CR-001); overall 9.7 `/10`
- Failure Origin: implementation defect, missed in round 1
- Recommended Recipient: `/implementation_engineer`
- Notes: round 1's `Pass` no longer holds.
