# Code Review Report — autobyteus-979

Server paths are under `autobyteus-server-ts/src/` unless written in full. Documents without a folder are in this ticket folder.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-006)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed As Context: `evidence/IMP-01` to `IMP-08`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-005, SR-006
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (Pass)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: IR-001 ready for source review
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- API/E2E and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none

## Review Scope

- Changed implementation and behavior reviewed: `e8533edfec..fda422b4b4`, 19 source files, their tests, fixtures and module documents
- Also read, because the change relies on it: `agent-execution/domain/{agent-run,agent-run-termination}.ts`, the turn lifecycle state, the four backends' snapshots, `backends/shared/late-usage-limit-classification.ts`, `restart-resume/limit-stopped-runs.ts`, `turn-failure-records.ts`, `RuntimeAccounts`, `RuntimeAccountActions`
- Explicit exclusions: real accounts and live runtimes; no web code changes
- Run for this review: one throwaway end-to-end file on the built server for CR-001 (`evidence/CRR-001-claude-asking-agent-at-limit.txt`, file removed); `git merge-tree` with `origin/personal` `9b4e5689df`: clean, no file changed on both sides; `git diff --check`: clean; `scripts/check_secrets.sh origin/personal..HEAD`: pass; every address in the diff is `@example.com` or `@example.invalid`. No recorded check was run again.

## Use Cases And Behavior Basis

- Approved requirements basis understood: he asks an agent what every account has left and to switch; the agent that asked finishes its answer, and its work goes on.
- Design spec's use cases and production paths verified against the implementation: yes; the code follows the design in all of them.
- Design review report and round confirmed: round 2
- Behavior-basis status: `Confirmed`. The code misses one approved outcome of UC-003 (CR-001); what is approved is clear.
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `listAvailableAgentRuntimesFor` -> `readAccounts` -> shared or focused reading -> each other account's sign-in, then limits -> `toAccountsEntry` | |
| UC-002 | Confirmed | `switchAgentRuntimeAccount` -> `useAccount` -> `accounts.use` -> `restartOutdatedRuns(kind, askedBy)`. Row unchecked: installed version read before the refusals; no wait between the `BUSY` check and the claim | |
| UC-003 | Confirmed | `restartAfterItsTurn`. The end of the turn is decided by `AgentTurnLifecycleState` the same way on every runtime, and an ended turn is never reopened by a snapshot, so an idle end, one minute and a background task hold on all four | A turn that fails at the old limit is continued on Codex only (CR-001) |
| UC-004 | Confirmed | Every refusal is thrown before `accounts.use`; a record over every `AccountRefusal` | Words of `BUSY`: CR-002 |
| UC-005 | Confirmed | GraphQL, Remove and sign-in pass no `askedBy`: all stopped together, also an asking agent that is still waiting | |
| UC-006 | Confirmed | `toRuntimeEntry` keeps fields and order; peers and the page never reach `readAccounts` | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-003, REQ-005, AC-005; MP-002 | User | The user, to his manager agent, which runs on Claude | "Switch to B, A is almost used up" | A message to the agent; `switch_agent_runtime_account` | Normal | The tool answers; the agent's next request on A is refused; the turn fails; `turnEndOf` ends; stop; second search | It continues on B with the notice | AC-005 names this outcome; MP-002 judged it reachable; requirements UC-003: "his manager runs on ... Claude" | Supported Normal Scenario | Use |
| S-2 | UC-004, AC-006 | User | The user on the page and an agent, or two agents | A switch or Remove runs while another is asked | The tool | Explicit Edge | `useAccount`: `row.changingAccount` -> `BUSY` | The reason in words he can use | AC-006; requirements: "another account change in progress" | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | An asking agent on Claude, Grok or Antigravity whose turn fails at the old limit is stopped before its failure is known as a usage limit | S-1 | The user, once, for the ordinary reason to switch. One event: the next request is refused. No coincidence | See CR-001 | Code and a run with its control | Promote | This ticket | CR-001 |
| C-2 | The words for `BUSY` name an update and a sign-in, which never cause it | S-2 | The user presses Switch while an agent asks for one; one overlap | See CR-002 | Code | Promote | This ticket | CR-002 |
| C-3 | Two switches by one run in one turn start two waits (handoff, Known Risks) | UC-003 | He would have to correct himself within one turn, with three accounts, and a background task still running at its end | Switched back: left alone. After one minute: the second wait finds another run object and returns. Idle end: a stop of a stopped run | Read | Reject | | Several coincidences; no guard needed |
| C-4 | The cyclic group of server files grows from 439 to 446 | `DESIGN.md`, dependency rules | N/A (structure) | The new edge, tool contract to status service, is the design's own; no new reciprocal folder pair; the group is old | `evidence/IMP-05-module-cycles.log` | Reject | | The recorded disposition holds |
| C-5 | The page's Switch pressed while the classification of a fresh failure still runs loses it the same way | autobyteus-959 | He sees the error, opens Settings and switches within a second or two | As CR-001 | Read | Reject | | Not this change, and hardly reached by hand; the decision for CR-001 may cover it at no cost |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-001; every other path traced holds | CR-001 |
| Matches behavior-defining supplements | 1 | N/A | none exist | |
| Data contract followed | 2 | Pass | Both answers as the contract's tables; limits only inside accounts, `accountIdentityId` left out; a reading keeps the ID of the account it was read for | |
| Persisted-data decision followed | 2 | Pass | `Not Affected` | |
| Reusable owned structures | 2 | Pass | `AccountUsage` for both places; sign-in and limits steps once | |
| Shared-structure tightness | 2 | Pass | `inUse` holds only the signed-in half; two views, neither made from the other | |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-006 | |
| Off-spine concern clarity | 3 | Pass | `runtime-read-steps.ts` | |
| Task design health assessment preserved | 4 | Pass | Step 1 is the decided refactor | |
| Ownership boundaries | 4 | Pass | The tool says who asked; the restart decides when to stop | |
| Existing capability reuse | 4 | Pass | `useAccount`, `stopNotingWork`, `continueRuns` | |
| Repeated coordination | 4 | Pass | `readInstalledVersion` shared with `startSignIn` | |
| No unjustified duplication | 4 | Pass | | |
| Empty indirection | 4 | Pass | Tool class and adapter are the frameworks' own | |
| Authoritative Boundary Rule | 4 | Pass | The tool uses neither `RuntimeAccounts` nor `RuntimeAccountRestart` | |
| Dependency graph | 5 | Pass | Edges as in Dependency Rules; none of the forbidden ones; checker: 0 new reciprocal pairs; C-4 | |
| Visible dependencies | 5 | Pass | `findAgentRuntimeStatusService`: missing means "not available on this server", as the design records | |
| Interface clarity | 6 | Pass | `askedBy` is optional because people switch too | |
| Separation of concerns | 7 | Pass | | |
| File placement | 7 | Pass | | |
| Flat vs over-split | 7 | Pass | | |
| Naming and readability | 8 | Fail | CR-002 | CR-002 |
| Patch-on-patch control | 9 | Pass | | |
| Test scenarios and assertions | 11 | Pass | They prove what they name; the limit case names Codex only. The missing runtime belongs to CR-001 | with CR-001 |
| Fixtures and helpers | 11 | Pass | Built-node start shared by two tests | |
| No stale tests | 11 | Pass | `ba051d7d96` follows autobyteus-97's rule and cleans up after a failed case; test code only | |
| Tests outside the picked groups | 11 | Pass | None | |
| Added tests' folder and name | 11 | Pass | All three in their group's folder | |
| Catalog | 11 | Pass | IMP-08: 3830 files, 66 groups, OK | |
| API/E2E readiness | 11 | Pass | Waits for CR-001 | |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 497 | 497 | Pass | Pass | Pass | Pass | | |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts` | 434 | 445 | Pass | Pass | Pass | Pass | | |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | 408 | 420 | Pass | Pass (106/95) | Pass | Pass | | |
| `restart-resume/runtime-account-restart.ts` | 97 | 143 | Pass | Pass | Pass | Pass | | |
| The other 15 files | up to 156 | up to 156 | Pass | Pass | Pass | Pass | | |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The by-runtime format has live readers with their own question |
| No legacy old-behavior retention in changed scope | Pass | |
| Dead code removed in the touched files and modules | Pass | The moved helpers left the service with no re-export |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done, and correct except for one sentence
- Why: `autobyteus-server-ts/docs/modules/restart_resume.md` says the asking agent "is also continued when its turn failed at the old account's limit"; true for Codex only (CR-001)

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | Confirmed | |
| MP-002 | Confirmed | Reachable as judged. The answer given to it in the design (the second search finds the run once it is no longer live) holds for Codex only: CR-001 |

New or reclassified: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 (High) |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 9.5 | CR-002 (Low) |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.7 / 10. Pass bar: 9.2 in every category.

## Findings

### CR-001 — An asking agent on Claude, Grok or Antigravity whose turn fails at the old account's limit is not continued

- Severity and category: `High`, category 1
- Protects: UC-003, REQ-005, AC-005 ("its turn fails at the old account's usage limit: it is stopped and continues with the account change notice"); candidate C-1, scenario S-1, MP-002
- The problem:
  - Only Codex says at once that a failure is a usage limit. For Claude, Grok and Antigravity the `ERROR` goes out without a kind. `LateUsageLimitClassification` then reads the runtime's limits, detached, and delivers `ERROR_CLASSIFIED` when the model is blocked (`agent-execution/backends/shared/late-usage-limit-classification.ts:63-72`; `docs/modules/run_events.md`, "Who decides 'usage limit'"). That read has the caps of a runtime read, up to 18 s.
  - `turnEndOf` ends at the first status that is neither `initializing` nor `running` (`restart-resume/runtime-account-restart.ts:40`), so at `error`, before that read has ended. The run is stopped, and the stop detaches it from its backend (`agent-execution/domain/agent-run-termination.ts:206`), so the late classification never reaches its record.
  - The second search then sees a failure without a kind and leaves the run out (`restart-resume/limit-stopped-runs.ts:54`).
  - The user sees a failed turn, no answer, and an agent that stays stopped, although the tool's text and AC-005 say its work goes on. His manager runs on Claude, and a nearly used-up account is the reason to switch.
- Proof (`evidence/CRR-001-claude-asking-agent-at-limit.txt`; built server, stand-in Claude, real Agent Tools MCP): the same failed turn, with the switch made 8 s after the failure: continued once. Asked for by the failing agent itself: continued 0 times, still `offline` 25 s later. The implementer's own case for this passes because it runs on Codex, and the unit test's finder answers as soon as the run is stopped.
- Required action: the design decides how the restart learns the kind of a failed turn before it stops the asking agent, or how the kind still reaches the record after the stop. Then the code, a case on a runtime that classifies late, and the sentences in DS-004, the design walk and `restart_resume.md`. For that decision: a run's listeners get `ERROR_CLASSIFIED`, but nothing says that the read ended with "not a limit"; so a wait needs either that signal from the classification's owner or a time limit.
- Why proportionate: one approved outcome, on three of the four runtimes, for the reason the feature exists. The other ends of a turn need no change.
- Classification and owner: `Design Impact`, Solution Designer. The code does what DS-004 says; DS-004 assumes that the failure's kind is on record when the run is stopped.

### CR-002 — The words for "busy" name causes that never occur, and leave out one that does

- Severity and category: `Low`, category 8
- Protects: UC-004, AC-006 ("the answer names the reason"); candidate C-2
- The problem: `agent-tools/agent-runtimes/switch-agent-runtime-account-contract.ts:49` says "an update, a sign-in or another switch". `useAccount` refuses only while the runtime's account is being changed (`agent-runtime-status-service.ts:232`), which is another switch or the removal of an account. An update or a sign-in does not refuse a switch, so the agent would send the user to look for something that is not there.
- Required action: name what it is, for example "Another account change of this runtime is in progress. Try again when it has ended."
- Classification and owner: `Local Fix`, Implementation Engineer, in the same round

## Follow-ups

- Follow-ups this review added: None

## Classification

`Design Impact` (CR-001). CR-002 is a `Local Fix` that goes along.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- Real second accounts of Codex, Grok and Antigravity, live models with the tool's text, and one minute on a real clock: not run, as the handoff says.
- The delivery report must name `ba051d7d96` (FU-002, test code only).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`, round 1
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.7 / 10; category 1: 7 (CR-001); category 8: 9.5 (CR-002)
- Failure Origin: `N/A`
- Recommended Recipient: `/solution_designer`
- Notes: everything else in the package holds; the next round can be a targeted one if the fix stays in the restart and the classification.
