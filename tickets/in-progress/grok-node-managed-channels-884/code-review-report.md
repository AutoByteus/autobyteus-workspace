# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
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
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the change stays in the files and behavior of CR-001 and CR-002: the status service, its composition's one call, one test file and two documents. No shared interface or stored shape changed. Results of round 1 for everything else are carried
- Trigger: IR-002, after `CRR-002`
- Coverage Investigation Reviewed: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report Reviewed: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Relevant API/E2E Revision IDs: API-REV-001
- Failing Case IDs: none open here; APIF-001 (API-05c, API-05p) must be rerun by API/E2E
- Exact Failing Commands / Execution Mode: in the coverage report
- Failure Evidence Paths: `evidence/API-checks.txt` (05c, 05p), `evidence/IMP-29.txt`; repair in `evidence/IMP-30.txt`
- Reviewed code: round 3 `a62b1548d1..d5ea0fe881`; round 1 `127a5beb90..8d285a3fa8`. HEAD `c43437e939` adds documents only
- Prior Review Round Reviewed: 2 (`CRR-002`, Fail)
- Latest Authoritative Round: 3

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the image's system part, the stored `state.json` and shared turn ending.

## Round 3: The Repair Of CR-002

The composition now sends a copy change to `recheckChangedCopy`, not to the scheduled check. I traced it in `agent-runtime-status-service.ts`:

- **A check is running:** a new check takes the next generation number, so the old one can write nothing more: no version, channel, sign-in state, finish or announcement. The new check reads everything from the new copy.
- **The kind of check is kept.** A replaced page check reads the account again, so it does not stay on "checking". A replaced background check still reads versions only.
- **No check is running:** the old offer is cleared and a versions check starts, as before.
- **A version change is running:** its own re-check follows, as before.
- **A scheduled check** is still skipped while another runs.

The background check is now the same `check` with a scope, so two copies of the sequence became one. The file stays at 477 non-blank lines. There is no wait, retry or Grok-specific code.

IMP-29 shows three of the four new tests failing before the repair, and IMP-30 shows 84 of 84 passing after it, from both kinds of check and with late answers. I reran nothing. The origin of APIF-001 is in `CRR-002` of the revision record.

## Review Scope

All 18 changed server source files, the web types, card text and generated types, the Dockerfile layer and system level, the unit tests, the smoke script and the documentation. I read the recorded checks (IMP-01 to IMP-27) and reran none: the code did not change after them and no result was unclear. I read xAI's current unified install script as text; I did not run it. No Grok, container, account or key was used.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Grok on image nodes comes from xAI. The installed copy's channel decides the row, its updates and the Switch. A restart changes nothing. Two turn faults from #882 are fixed. SR-004 adds one beta after the merge.
- Design spec's use cases and production paths verified against the implementation: yes, UC-001 to UC-009. UC-010 has no code.
- Design review report and round confirmed: ARCH-REV-003
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `Dockerfile.monorepo:102-110`: unified script to scratch, `#!` check, scratch home, real program to `/usr/local/bin/grok`, then the ELF, version and `command -v` checks. A failure fails the layer | |
| UC-002 | Confirmed | `readNewest` reads the active copy through its shim, then that channel's feed. `startUpdate` reads it again in the queue, refuses a skipped version and installs that channel's exact version. The start check requires equality | |
| UC-003 | Confirmed | `startUsePrevious` swaps the copies and checks through the shim. `programOf` finds both folder layouts, for `copyExists` and `runArgv` alike | |
| UC-004 | Confirmed | `reconcileCommand` takes the image only when it is newer, differs from `seenImage` and is not skipped. Rollback sequences A and B hold. AR-007: an unreadable active image clears `seenImage`; with a store copy active it is kept. The change then replaces any running check of the row (round 3) | |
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
| C-7 | A copy change announced during a check was dropped | S-1, AC-008 | Node owner recreates the container; a check runs while the node starts | The row settled on two different copies | API-05c, API-05p | Promote | This ticket | CR-002, resolved in round 3 |
| C-8 | When a check is replaced, `checkAll` can settle before the replacement has read the installed version, so on a new server the row can say "not installed" until the next reading, at most 2 s later | S-1 | The page opens while the node starts | The same happens at the base when the page opens during the first background check, because `checkAll` does not wait for that check. It corrects itself | `checkAll`, `AgentRuntimeRow.vue` (the not-installed text comes before "checking"), `useAgentRuntimes.ts` (2 s poll) | Promote | Follow-up | FU-003; read from the code, not reproduced |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table above; CR-002 repaired | |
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
| No unjustified duplication | 4 | Pass | The old private `newerUnified` is gone; round 3 merged the two check sequences | |
| Empty indirection | 4 | Pass | None added | |
| Authoritative Boundary Rule | 4 | Pass | The status service uses only the installer interface | |
| Dependency graph | 5 | Pass | IMP-34 at `d5ea0fe881`: 0 new reciprocal pairs. One new edge, `agent-runtime-install-catalog.ts:2` → `grok/grok-release-channels.ts`, reported at depths 2 and 3 inside the existing groups (243 and 276 members, unchanged). It is the planned edge | |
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
| Tests changed outside the picked groups | 11 | Pass | None; round 3 changes one file of `runtime-management` | |
| New tests' folder and name | 11 | Pass | `grok-node-channels`, `home-script-install` in `runtime-management/agent-runtime-installs` | |
| Catalog entries and check | 11 | Pass | IMP-31: 3,666 files, no regrouping | |
| API/E2E readiness | 11 | Pass | | |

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
| `agent-runtime-status-service.ts` (round 3) | 477 | 477 | Pass | Pass | Pass | Pass | None | |
| Other changed source files | up to 219 | up to 219 | Pass | Pass | Pass | Pass | None | |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `earlierEntry` locates copies users already have; approved in REQ-006 and tracked for removal in FU-002 |
| No legacy old-behavior retention | Pass | npm Grok is gone from the image and the node |
| Dead code removed in the touched files | Pass | `installEnvironment`, `.grok-home`, `newerUnified` and the node's Switch refusal are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: node contacts, channels, sizes, level 4, turn failure and compaction trigger
- Files or areas likely affected: updated. `TESTING.md` belongs to API/E2E.

## Additional Material Premise Validation (When Required)

None new or reclassified. The upstream decisions stand.

## Review Scorecard (Mandatory)

Categories 1 and 10 are scored again because CR-002 and CR-001 are resolved in the current code. Categories 4, 5 and 11 were checked again and stay at 10. The others are carried from `CRR-001`.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

## Findings

None open. CR-001 and CR-002 are resolved; `CRR-003` in the revision record has the evidence.

## Follow-ups

- Follow-ups this review added: FU-003

## Classification

N/A — the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; then an informational note to `/implementation_engineer`

## Residual Risks

- The repair has not run on a real image. API/E2E must rerun 05c, 05i and the status checks. One good run does not prove a race is gone; the unit tests prove the order.
- API/E2E also has its deferred checks: the full real-version suite, the shared checks and the unsigned desktop build.
- RK-001: a signed-in Grok turn in Docker is unproven.
- `origin/personal` keeps moving, with key-vault changes near this code. The merge needs its own rerun plan.
- SR-004 approves one beta after the merge (DEC-010, the user's words). This review authorizes no merge, release or deployment. Earlier the user asked to hold releases from `personal` until two other fixes were ready, so Delivery should confirm that hold has ended.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 `/10`; no category below 10
- Recommended Recipient: `/api_e2e_engineer`
- Notes: replaces `CRR-002`'s `Fail`.
