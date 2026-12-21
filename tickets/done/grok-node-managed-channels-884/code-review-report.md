# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) at SR-009
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), design SR-008
- Supplemental Task Artifacts Reviewed As Context: `evidence/`, `probes/`, [handoff.md](handoff.md)
- Relevant Solution Revision IDs: SR-001 to SR-009; new here SR-009 (evidence only)
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-004 to ARCH-REV-006 (Pass; AR-008 and AR-009 resolved)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md) at `d9c4b84017`
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-004 (after IR-001 to IR-003)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: 5
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the merge brings many files, but the ticket's own change is the same as in round 4. For each of the 22 files both sides changed, I compared the lines the ticket changes against its old base with the lines it changes against `personal`. 20 are identical; the other two are the resolver test and the generated client, both reviewed below. Every other file equals one side exactly. So I reviewed the resolutions, the places the two sides meet, and the three cleanups; the round 4 evidence is carried for the rest
- Trigger: IR-004, the merge of `origin/personal` after Delivery's DR-001, and the fixes for CR-003 to CR-005
- Coverage Investigation Reviewed: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report Reviewed: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Relevant API/E2E Revision IDs: API-REV-003 (Pass, before the merge)
- Failing Case IDs: none for this ticket; the NAS-83 to NAS-89 name check fails (FU-006)
- Exact Failing Commands / Execution Mode: N/A
- Failure Evidence Paths: N/A
- Reviewed code: merge `eda121ce6c` (parents `867516839f` and `673baca1f7`) and `4ac3a41ebc`. HEAD `d9c4b84017` adds records only
- Prior Review Round Reviewed: 4 (`CRR-004`, Pass)
- Latest Authoritative Round: 5

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the image's system part, the stored `state.json` and shared turn ending.

## Round 5: The Merge With `personal`

- **Five conflicts, all resolved correctly.** The row keeps the incoming `auth-changed` event and loses `use-previous`. Both languages keep the new account texts and lose "you went back from it". The resolver test waits for the rows, which are now read asynchronously, and still checks the skipped version and its refusal.
- **Generated client.** It comes from the merged schema and operations (IMP-58, IMP-59), and the project's own check confirms it is current (IMP-62).
- **Where the two sides meet.** `readAuth` only reads the choice and touches no row, so it can't disturb the check numbering or `recheckChangedCopy`. Choosing an account refreshes the page and starts no install. Switch is off while a choice is being saved.
- **Grok on an API key.** The incoming launch change picks the relay per run and doesn't depend on the Grok version. The real-CLI test now makes that choice through the setting for both Grok lines; API/E2E must rerun it.
- **Leftovers.** The removed action has no name, text or caller in the merged tree. The old field names appear only in the test for released state files.
- **Image.** `personal` changed only `docker/README.md` under `docker/`, so system level 4 and its hash still fit.
- **CR-003 to CR-005** are fixed in `4ac3a41ebc`, which changes nothing else.

The one failing check is not from this ticket: 779's contract lists NAS-83 to NAS-89, and no test names them, on `personal` as well (IMP-62, IMP-63). It is FU-006 and was already sent on.

## Round 4: What Changed, And What I Traced

"Use previous version" is gone for all five agent runtimes, and so is all code for Grok copies from npm. A node now records one copy in use and, at most, one version that did not start.

- **Server start.** `open` runs the recorded copy when its program exists, else the image's. `reconcileCommand` then takes the image's copy when it is newer or no store copy is usable. An active image copy that can't be read stays in use.
- **The replaced copy (REQ-013).** At start, `prune` spares the store copy `open` began with. An install prunes before its download, not after, so the copy just replaced stays until the next install or start.
- **Its private Node.** `applyNodePin` removes Nodes only when no unused Codex or DeepSeek Harness folder is left. The check and the removal run without a pause between them.
- **A new version that fails** still returns to the copy in use and is skipped. That holds before and after the switch.
- **Old state files.** `previous`, `wentBack` and `seenImage` are not read, and the next write drops them. No branch names them.
- **The CR-002 repair is intact.** `recheckChangedCopy`, the generation number and the kind of check are unchanged, and a start that changes the copy still announces it.
- **The page.** Button, operation, announcements and texts are gone in both languages, with the query, mutation, generated types and the demo's list.

IMP-38 shows 23 tests failing before the change, and IMP-39 shows 156 of 156 passing after it. I reran no recorded check.

## Review Scope

Round 5: the merge and `4ac3a41ebc`, as described above. Round 4: the full source, test and documentation delta of IR-003, and API/E2E's two container test files (`9a8fb125bc`) as context; those passed their own review in CRR-005. I used `git`, file reads and searches only. No Grok, container, account or key was used.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Grok on image nodes comes from xAI, and the installed copy's channel decides the row, its updates and the Switch. A newer image copy is always used. Nobody goes back to an older version (DEC-013), and npm copies are not supported (DEC-012). Removing an old copy must not break a running agent (REQ-013).
- Design spec's use cases and production paths verified against the implementation: yes, UC-001 to UC-009. UC-010 has no code.
- Design review report and round confirmed: ARCH-REV-006, round 6
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `Dockerfile.monorepo:102-110`: unified script to scratch, `#!` check, scratch home, real program to `/usr/local/bin/grok`, then the ELF, version and `command -v` checks. A failure fails the layer | |
| UC-002 | Confirmed | `readNewest` reads the active copy through its shim, then that channel's feed. `startUpdate` reads it again in the queue, refuses a skipped version and installs that channel's exact version. The start check requires equality | |
| UC-003 | Confirmed removed | No `startUsePrevious`, mutation, field, button or text is left. `skippedVersionOf` is the one method that stays. A version the user once went back from is a normal update again | |
| UC-004 | Confirmed | `open` → `reconcileCommand` → `prune` → `applyNodePin`, as described above. Volume with an npm copy: its program is not at `entry`, so the image runs from `open` on and the folder goes at `reconcile` | |
| UC-005 | Confirmed | Agents start through the same shim. The installer's home is inside staging, and `keepProgram` keeps one real file from inside it | |
| UC-006 | Confirmed | `interpretGrokTurnCompleted` → `onPromptCompleted` → `turnFailure` → `settle`. Only the agent's own running prompt counts; a waiting message is answered first; `openTurn` clears the failure for the next turn | |
| UC-007 | Confirmed | `send` marks the message; `promptRuns` moves the mark to the running prompt; the converter fixes the trigger at the start and keeps it to the end. `buildAcpPromptBlocks` sends one trimmed text block, so `prompt[0]` is the user's text | |
| UC-008 | Confirmed | The Grok strategy keeps the vendor check and command, and now shares `readNewerGrokChannel` | |
| UC-009 | Confirmed | The offer has no command; `startSwitchChannel` installs the offered version, with no skip check. The status service refuses while agents run | |
| UC-010 | Confirmed, no code | Belongs to Delivery after the merge | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-004 | Operational | Node owner | Recreates the container and keeps its volumes | Docker | Normal | start → `reconcileCommand` | New image's Grok; the old folder stays for this start | requirements | Supported Normal Scenario | Use |
| S-2 | REQ-013, AC-016 | Operational | Agent resumed at start, or started during a download | Keeps working while its runtime is replaced | Server start, update | Explicit Edge | agent runs from the store copy → copy replaced → later cleanup | The agent's folder and Node stay | AR-009, DEC-014 | Supported Explicit Edge Scenario | Use |
| S-3 | UC-002, REQ-010 | System | Update check or user | An install hangs or is stopped | Row, server close, time limit | Explicit Edge | `RuntimeProcessOperation.stop` | Everything it started ends | AR-001 | Supported Explicit Edge Scenario | Use |
| S-4 | UC-006 | System | Grok | Its own prompt fails, perhaps with a message waiting | `turn_completed` | Normal | DS-003 | Failed, with the reason | #882 FU-008 | Supported Normal Scenario | Use |
| S-5 | REQ-012 | Contract | Reader of the documentation | What a node keeps on disk | `docs/modules/computers.md` | Normal | - | No kept version is described | requirements | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-9 | `NODE_INSTALL_COMMANDS` is still imported but no longer used | Engineering contract: no dead code | IR-003 rewrote its only user, `applyNodePin` | None at run time; a leftover | `agent-runtime-node-installs.ts:12` | Promote | This ticket | CR-003, `Low`; remove the name |
| C-10 | The Computers documentation still says that "previous versions are kept" | S-5 | REQ-012 removes the feature from the documentation | The same sentence was corrected in `docker/README.md`, so the two now disagree | `docs/modules/computers.md:200` | Promote | This ticket | CR-004, `Low`; one phrase |
| C-11 | An Update queued before the start's `reconcile` reached that runtime replaces a copy, and `reconcile` then deletes it, although an agent began on it during the download | S-2 | none found | It needs a click on Update in the first seconds of a start and an agent started during that download. The automatic pass waits at least 60 s (`FIRST_TICK_DELAY_MS`) | `prepare-agent-runtime-node-installs.ts`, `update-check-scheduler.ts` | Reject | | Contrived order; more state for it would be out of proportion |
| C-12 | With no usable store copy and an unreadable image, the node records no copy and the row says "not installed" | UC-004 | Image program fails once | The same as before this change; the next start takes the image, and automatic installs can fill the gap | `reconcileCommand`; design, "existing rule for a missing copy" | Reject | | Approved behavior |
| C-13 | An older app can't show the Agent Runtimes page of a new node | UC-003 | App and node of different versions | Named in the design and in the release note | DESIGN rule 9; handoff, release notes | Reject | | Accepted: no compatibility between versions |
| C-14 | A new pinned Node with an unchanged copy removes the old Node at once | S-2 | New server with another pin | Exists without this ticket | FU-004 | Reject | | Already a follow-up |

C-1 to C-8 of earlier rounds are closed. C-1 and C-7 were repaired in IR-002, C-8 is FU-003, and the others stay rejected.

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table above; IMP-39 | |
| Matches behavior-defining supplemental artifacts | 1 | Pass | `evidence/no-previous-version-prototype.txt`, and AR-009's case | |
| Data contract followed | 2 | Pass | Only `active` and `skipped`. `reason` exists on disk only and is written and read in `node-installs-state.ts` | |
| Persisted-data transition decision followed | 2 | Pass | No migration and no version-specific code; npm copies are discarded (DEC-012) | |
| Reusable owned structures | 2 | Pass | Channel facts in one file | |
| Shared-structure tightness | 2 | Pass | `homeScript` is its own kind; it adds no optional fields to the others | |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-005 run through the planned owners | |
| Off-spine concern clarity | 3 | Pass | Version reading in `runtime-newest-version.ts` serves the store owner | |
| Task design health assessment | 4 | Pass | Channel rule now has one owner, as planned | |
| Ownership boundaries | 4 | Pass | Stop stays in `RuntimeProcessOperation`; turn end stays in the session | |
| Existing capability reuse | 4 | Pass | `signalProcessGroups`, `describeAcpError`, `turnFailure` | |
| Repeated coordination ownership | 4 | Pass | One `installVersion`; the skip check sits with the two callers that need it | |
| No unjustified duplication | 4 | Pass | One image rule for all five runtimes | |
| Empty indirection | 4 | Pass | None added | |
| Authoritative Boundary Rule | 4 | Pass | The status service uses only the installer interface | |
| Dependency graph | 5 | Pass | IMP-68, strict, on the merged tree against `personal`: 0 new reciprocal pairs. One new edge, `agent-runtime-install-catalog.ts:2` → `grok/grok-release-channels.ts`, inside the existing groups (243 and 277 members, unchanged). It is the planned edge | |
| Visible dependencies | 5 | Pass | `fetchText` is passed in; no new lookup | |
| Interface clarity | 6 | Pass | The installer interface loses `startUsePrevious` and `copiesOf` and gains `skippedVersionOf`, which answers one question | |
| Separation of concerns | 7 | Pass | | |
| File placement | 7 | Pass | Vendor facts under `runtime-management/grok` | |
| Flat-vs-over-split | 7 | Pass | Two new files, each with one job | |
| Naming | 8 | Pass | The glossary no longer has "Previous version" | |
| Patch-on-patch control | 9 | Pass | The image memory and the second skip reason are removed, not extended | |
| Test scenarios clear and aligned | 11 | Pass | Released state, unreadable image, failed version from an image, folder and Node cleanup with a changed pin | |
| Fixtures reusable | 11 | Pass | Existing harness extended | |
| No stale tests in changed scope | 11 | Pass | The cases for going back are removed; no npm fixture is left | |
| Tests changed outside the picked groups | 11 | Pass | None. The plan was extended for the demo list and the generated client | |
| New tests' folder and name | 11 | Pass | No new test file | |
| Catalog entries and check | 11 | Pass | IMP-78: 3,667 files, no regrouping | |
| Merge rerun plan covers the four places the sides meet | 11 | Pass | IMP-60 to IMP-65: 391 passed, 1 unrelated failure (FU-006). Types stay at the baseline (IMP-70, IMP-72) | |
| API/E2E readiness | 11 | Pass | The compiled demo now builds (IMP-67). The affected executable checks are named in the handoff | |

The planned rules hold: no command or channel name in `agent-runtime-node-installs.ts` or `runtime-package-install.ts`, no Grok name in the ACP layer, and `grok-release-channels.ts` imports only `runtime-version.ts`.

## Source File Size And Structure Audit (If Applicable)

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-runtime-status-service.ts` | 477 | 459 | Pass | Pass | Pass | Pass | None | |
| `agent-runtime-node-installs.ts` | 411 | 358 | Pass | Pass (100 of its changed lines are removals) | Pass | Pass | None | |
| `AgentRuntimeRow.vue` | 324 on `personal` | 311 | Pass | Pass | Pass | Pass | None | |
| Other changed source files | - | up to 204 | Pass | Pass | Pass | Pass | None | |

Nonblank lines. The first three were counted again on the merged tree; the rest are from IMP-55.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `earlierEntry` and `programOf` are gone. Nothing names npm's Grok |
| No legacy old-behavior retention | Pass | Old fields are only ignored, as every unknown field is |
| Dead code removed in the touched files | Pass | CR-003 is fixed |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None left. CR-003 to CR-005 were removed in `4ac3a41ebc`.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the removal, the start rule, the stored fields and when old folders go
- Files or areas likely affected: all updated

## Additional Material Premise Validation (When Required)

None new or reclassified. The upstream decisions stand.

## Review Scorecard (Mandatory)

Category 10 rises because its findings are fixed and checked in the code. The merged tree gave no reason to change another score.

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

None open.

| ID | Severity | Status | Evidence |
| --- | --- | --- | --- |
| CR-003 | `Low` | Resolved | The import in `agent-runtime-node-installs.ts` no longer names `NODE_INSTALL_COMMANDS` |
| CR-004 | `Low` | Resolved | `docs/modules/computers.md:200` says "before old folders are removed" |
| CR-005 | `Low` | Resolved | `TEST-CATALOG.md:147` no longer lists "going back" |

CR-001 and CR-002 stay resolved.

## Follow-ups

- Follow-ups this review added: none. FU-006 (the NAS-83 to NAS-89 names) came from Implementation and was already sent; I agree it lies outside this ticket

## Classification

N/A — the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; then an informational note to `/implementation_engineer`

## Residual Risks

- API-REV-003 ran before the merge. API/E2E still has to rerun what the merge touches: the runtime GraphQL, both real Grok lines, the rebuilt package, and the fresh and recreated node.
- The live Computers, private GitHub and Codex relay suites were checked by reading only.
- RK-001: a signed-in Grok turn in Docker is unproven. So are both architectures and the published beta.
- DEC-015 records that no release hold applies any more. This review authorizes no merge, release or deployment.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 `/10`; no open finding
- Recommended Recipient: `/api_e2e_engineer`
- Notes: replaces `CRR-004` after the merge with `personal`.
