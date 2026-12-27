# Code Review Report — autobyteus-979

Server paths are under `autobyteus-server-ts/src/` unless written in full. Documents without a folder are in this ticket folder.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-009)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-009)
- Supplemental Task Artifacts Reviewed As Context: `evidence/IMP-01` to `IMP-10`, `follow-ups.md`, `docs/design-cases.md` Case 88
- Relevant Solution Revision IDs: SR-005 to SR-009
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003 (Pass)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`. The source delta `fda422b4b4..832d608a54` is 4 files, all in the two findings' own places; one optional argument is added to `LimitStoppedRuns.find`, no spine, stored data or dependency edge changes. Unaffected checks of round 1 (`e8533edfec..fda422b4b4`) are carried forward.
- Trigger: IR-002 ready for source review
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- API/E2E and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none

## Review Scope

- Changed implementation and behavior reviewed: `fda422b4b4..832d608a54`: `restart-resume/{limit-stopped-runs,runtime-account-restart,account-change-notice}.ts`, `agent-tools/agent-runtimes/switch-agent-runtime-account-contract.ts`, their three unit test files, `GLOSSARY.md` and three module documents
- Explicit exclusions: real accounts and live runtimes; no web code changes
- Run for this review: round 1's throwaway end-to-end file again, on the built `832d608a54` (`evidence/CRR-002-claude-asking-agent-at-limit.txt`, file removed), because nobody had run CR-001's case against the fix; `git merge-tree` with `origin/personal` `9b4e5689df` (not moved since round 1): clean; `git diff --check`: clean; `scripts/check_secrets.sh origin/personal..HEAD`: pass. No recorded check was run again.

## Use Cases And Behavior Basis

- Approved requirements basis understood: he asks an agent what every account has left and to switch; the agent that asked finishes its answer, and its work goes on.
- Design spec's use cases and production paths verified against the implementation: yes; the code follows the design in all of them.
- Design review report and round confirmed: round 3
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: DEC-006 (SR-007, SR-009): the asking agent is continued after any failed turn. The user gave this case low priority and accepted the fix as long as it is reasonable
- Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `listAvailableAgentRuntimesFor` -> `readAccounts` -> shared or focused reading -> each other account's sign-in, then limits -> `toAccountsEntry` | |
| UC-002 | Confirmed | `switchAgentRuntimeAccount` -> `useAccount` -> `accounts.use` -> `restartOutdatedRuns(kind, askedBy)`. Row unchecked: installed version read before the refusals; no wait between the `BUSY` check and the claim | |
| UC-003 | Confirmed | `restartAfterItsTurn`. The end of the turn is decided by `AgentTurnLifecycleState` the same way on every runtime, and an ended turn is never reopened by a snapshot, so an idle end, one minute, a background task and a failed turn hold on all four. After the stop, `continueRuns(..., askedBy)` -> `find(..., askedBy)` takes that one run by its open failure | |
| UC-004 | Confirmed | Every refusal is thrown before `accounts.use`; a record over every `AccountRefusal`; `BUSY` now names its cause | |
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
| C-1 | An asking agent on Claude, Grok or Antigravity whose turn fails at the old limit is stopped before its failure is known as a usage limit | S-1 | The user, once, for the ordinary reason to switch. One event: the next request is refused. No coincidence | See CR-001 | Code and a run with its control | Promote (round 1) | This ticket | CR-001, resolved |
| C-2 | The words for `BUSY` name an update and a sign-in, which never cause it | S-2 | The user presses Switch while an agent asks for one; one overlap | See CR-002 | Code | Promote (round 1) | This ticket | CR-002, resolved |
| C-3 | Two switches by one run in one turn start two waits (handoff, Known Risks) | UC-003 | He would have to correct himself within one turn, with three accounts, and a background task still running at its end | Switched back: left alone. After one minute: the second wait finds another run object and returns. Idle end: a stop of a stopped run | Read | Reject | | Several coincidences; no guard needed |
| C-4 | The cyclic group of server files grows from 439 to 446 | `DESIGN.md`, dependency rules | N/A (structure) | The new edge, tool contract to status service, is the design's own; no new reciprocal folder pair; the group is old | `evidence/IMP-05-module-cycles.log` | Reject | | The recorded disposition holds |
| C-5 | The page's Switch pressed while the classification of a fresh failure still runs loses it the same way | autobyteus-959 | He sees the error, opens Settings and switches within a second or two | As CR-001 | Read | Reject | | Not this change, and hardly reached by hand; the decision for CR-001 may cover it at no cost |
| C-6 | The asking agent also goes on once after a failure that was no limit | DEC-006 | He asked for a switch and the turn broke for another reason: ordinary, but rare | One continue on the new account; a failure there is not taken up again (claim; tested) | `limit-stopped-runs.ts`; unit test | Reject | | Decided behavior, bounded to one run and one continue |
| C-7 | The design's Guidance For Implementation asks for a built-server case on Claude; none was added | AC-005 | N/A (test) | Unit tests use the real search and claims with a failure without a kind | This review's run on the built server passes | Reject | | The user wants no further work on this case (DEC-006); the outcome is shown once |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-001 resolved: shown on the built server; every other condition of the search still applies to the asking run | |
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
| Naming and readability | 8 | Pass | CR-002 resolved | |
| Patch-on-patch control | 9 | Pass | The fix extends the one owner of "which stopped runs are continued"; no wait, timer or signal added | |
| Test scenarios and assertions | 11 | Pass | They prove what they name; the new cases run the real search and claims over real trace files | |
| Fixtures and helpers | 11 | Pass | Built-node start shared by two tests | |
| No stale tests | 11 | Pass | `ba051d7d96` follows autobyteus-97's rule and cleans up after a failed case; test code only | |
| Tests outside the picked groups | 11 | Pass | None | |
| Added tests' folder and name | 11 | Pass | All three in their group's folder | |
| Catalog | 11 | Pass | IMP-09; no test file added or moved | |
| API/E2E readiness | 11 | Pass | IMP-09 (170 unit), IMP-10 (69/69 built server) on `7f33774440`; only documents after it | |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 497 | 497 | Pass | Pass | Pass | Pass | | |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts` | 434 | 445 | Pass | Pass | Pass | Pass | | |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | 408 | 420 | Pass | Pass (106/95) | Pass | Pass | | |
| `restart-resume/runtime-account-restart.ts` | 97 | 160 | Pass | Pass | Pass | Pass | | |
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

- Docs impact: `Yes`, done and correct
- Why: `restart_resume.md`, `agent_runtimes.md`, `agent_tools.md` and `GLOSSARY.md` say what the code now does

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | Confirmed | |
| MP-002 | Confirmed | The revised answer (DS-004, SR-007) holds on every runtime |

New or reclassified: None.

## Review Scorecard (Mandatory)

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

Overall: 10 / 10. Pass bar: 9.2 in every category.

## Findings

No open finding.

| Finding | Round 1 | Now | Evidence |
| --- | --- | --- | --- |
| CR-001: an asking agent on Claude, Grok or Antigravity whose turn fails at the old account's limit is not continued | High, `Design Impact` | Resolved | `10eb0f1242`: `limit-stopped-runs.ts` takes the run that asked for any open failure of the runtime, so it no longer depends on when the limit is known. The same run as in round 1 on the built server, stand-in Claude: continued 1 (was 0); control 1 |
| CR-002: the words for "busy" name causes that never occur | Low, `Local Fix` | Resolved | `7f33774440`: "Another account change of this runtime is in progress. Try again when it has ended."; the test asserts the whole text |

## Follow-ups

- Follow-ups this review added: None

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`

## Residual Risks

- The failed turn is shown on the built server for Codex (durable test) and Claude (this review, once). Grok and Antigravity go the same way in the code. No further work on it (DEC-006).
- Real second accounts of Codex, Grok and Antigravity, live models with the tool's text, and one minute on a real clock: not run, as the handoff says.
- The delivery report must name `ba051d7d96` (FU-002, test code only).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 2
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CR-001 and CR-002 resolved; no open finding
