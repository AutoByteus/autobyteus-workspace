# Code Review Report — autobyteus-770 T-1 (macOS, Apple silicon)

Paths are relative to the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker`; `S/` = `autobyteus-server-ts/`; `EXT/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions`; `SK/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-skills`. Line numbers are those of the reviewed commits below.

History: CRR-001 (Fail: F-1…F-3), CRR-002 (Pass with F-4 Low), CRR-003 (failure-origin review of API-REV-001: FO-1 Design Impact, FO-2 Unclear). Each is in `code-review-revision-record.md`. This report holds the latest result, CRR-004.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004 basis + DEC-011, DEC-012)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-008, SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (SR-009: C-2 provider stop rule; DS-004 steps 1–5, l.193-198; walk rows l.359-365; "SR-008 changes" and "SR-009 changes")
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; API/E2E's CEL-11 and CEL-10 evidence (on `codex/autobyteus-770-api-e2e`)
- Relevant Solution Revision IDs: SR-007, SR-008, SR-009
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-005 Pass; notes 6–10)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-004, ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-004
- Current Review Round: 3 (source review)
- Review Scope: `Full Re-Audit` of the round-3 changes; the parts unchanged since CRR-002 are carried forward
- Review Scope Evidence (round >1): SR-008/009 change the DS-004 spine (stop notice before the part's stop, awaited), shared interfaces (`ExtensionManager.onStopping`, `ComputerEngine.release`, `unload`'s result, `ComputerManager.engineStopping`), the engine's queue rules (epoch, `startsPending`) and the package's action queue. So every structural check was rerun for these files, madge was rerun over the whole tree, and the full scorecard was rescored. Unchanged since `c8481d8492`, carried from CRR-002: the migration, web, SDK, skill, folders, docker, role, the store's short folder and the sweep. Checked with `git diff --stat c8481d8492 5c8e5f0a48`.
- Trigger: implementation engineer, IR-003 ready for source review (Large / High)
- Prior Review Round Reviewed: CRR-003 (failure-origin), CRR-002 (source)
- Latest Authoritative Round: 3
- Reviewed commits: superrepo code head `5c8e5f0a48` (base `526161cb80`; `45d22ebd5f` adds only ticket documents); `EXT/` `ac4ed3d` over `c41988b`; `SK/` `6145f6a` (unchanged). Both worktrees had no uncommitted tracked changes. CRR-003 (`a28a44cfe5`, on the API/E2E branch) was cherry-picked onto the ticket branch as `311268268f`, so that the record is complete here.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed, unchanged.

## Review Scope

- Changed implementation reviewed:
  - `S/src/extensions/services/extension-manager.ts`
  - new `S/src/extensions/services/extension-stopping-listeners.ts`
  - `S/src/extensions/domain/extension-error.ts`
  - `S/src/api/rest/extensions.ts`
  - `S/src/computers/computer-engine.ts`
  - `S/src/computers/computer-manager.ts`
  - `S/src/compositions/computer-composition.ts`
  - the docs `S/docs/modules/computers.md` and `extensions.md`
  - `EXT/computer-engine/server/index.mjs`
  - `EXT/README.md`
  - the handoff's Known Risks
- Tests read for readiness:
  - `computer-engine.test.ts`: note 9; release during a start; older-epoch items; released while the host folders resolve.
  - `computer-manager.test.ts`: `engineStopping`; FO-1 with a container start; stopping during the engine's start.
  - `extension-manager.test.ts`: listeners before the stop at Off, Update and Remove, awaited, not at node stop; step 5 for Remove and Update.
  - `extension-stopping-listeners.test.ts`: in turn; 5 s bound; failure logged.
  - `EXT/tests/computer-engine.test.mjs`: a stop during a start cancels it; the wait for Docker ends; the lifecycle stop cancels within the bound; it joins and forces a stop action; otherwise call order.
- Checks I ran:
  - madge 8.0.0 on the base and the new head (`evidence/code-review/CR-03-madge-graph-r3.txt`).
  - Sweeps for the removed names (`onStopped`, `engineStopped`, `StoppedExtension`, `announceStopped`, `forget()`, `stoppedListeners`). There are no hits in this ticket's code, docs or tests on this branch; the remaining hits are unrelated, same-named symbols in file-explorer, run-stop and application code.
  - How the new error code reaches clients: GraphQL passes `ExtensionError` codes through (`S/src/api/graphql/types/extensions.ts:67`); REST maps it to 500.
  - How the desktop app stops the server, now that the package detaches its programs: `autobyteus-web/electron/server/serverProcessTree.ts` `selectServerTreeTargets` also signals groups led by a descendant, so the detached `limactl` groups are still reached.
  - Line counts with `git show`.
- Reused, not rerun. They ran on the reviewed commits:
  - IMP-18: typecheck, production errors 0, tests at their baseline.
  - IMP-19: 311/311.
  - IMP-20: integration, 596 passed, 72 skipped, 0 failed.
  - IMP-21: extensions, 56/56.
  - IMP-22, IMP-23.
- Explicit exclusions: the real VM (CEL-10 as a durable case, CEL-11 rerun), the host agent's behaviour under a cancel. Both are API/E2E's, as the handoff and design say. T-2.

## Use Cases And Behavior Basis

- Approved requirements basis understood: AC-007 "Off / Update / Remove with a live computer → computers removed, VM stopped; Remove leaves no extension file". SR-008 decides FO-2: Off, Update and Remove during a computer start, or during the VM's boot, are supported.
- Design paths verified against the code: DS-004 steps 1–5, C-2's stop rule, and the six new or re-walked walk rows. The trace is below.
- Design review report and round confirmed: ARCH-REV-005 Pass. Notes 6 (epoch checked before and after `role.start`), 7 (the cancel covers the `limactl` group, the wait for Docker and the forced stop), 8 (after a failed stop the part stays loaded; an Update that stopped there does not start it), 9 (a start in flight counts as pending) and 10 (wording) were checked in the code.
- Behavior-basis status: `Confirmed`
- Remaining material ambiguity: none.

| UC / walk row | Status | Path traced in the code |
| --- | --- | --- |
| UC-007 Off while a computer's container starts (FO-1, CEL-11) | Confirmed | 1. `setEnabled(false)` runs inside `reserve`, which marks it busy (`extension-manager.ts:390-393`). `enabled: false` is written, then `tellStopping` (l.191) runs before `part.stop()` (l.192).<br>2. The composition's listener returns `manager.engineStopping()` (`computer-composition.ts:62`), and `ExtensionStoppingListeners.tell` awaits it, bounded at 5 s.<br>3. `engine.release()` runs at once (`computer-engine.ts:96-100`): disconnect, `running=false`, epoch+1, `startsPending=0`.<br>4. Each record is claimed: the `starting` one becomes `removing`. In `removeClaimed`, `whenRunning` resolves at once (l.73: not running, none pending), so no `docker rm` is sent. Then the peer is removed and the record deleted.<br>5. Only then the part stops. The VM goes, `docker run` fails, and the create's cleanup claim returns `null`, so the create ends `COMPUTER_REMOVED_WHILE_STARTING` (`computer-manager.ts:158-164`). No record is left `removing`. |
| Off/Update/Remove during the engine's boot | Confirmed | 1. `release()` runs while the old-epoch `ensureRunning` waits in `role.start`. The removals skip at once, so the listener returns without waiting on the engine queue (note 9's count was reset by the release).<br>2. The part's lifecycle `stop(ctx)` cancels the `start` action (`EXT/…/index.mjs:473-474`). `run` kills the `limactl start` group (l.128-158, `detached: true`), the start rejects, and the force-stop follows (l.309-319, `forced`).<br>3. When `role.start` answers anyway, `ensureRunning` checks the epoch after it (l.45-58) and rejects `COMPUTER_ENGINE_UNAVAILABLE` without connecting. |
| Remove (FO-2, CEL-10) | Confirmed in code; real VM to API/E2E | `remove` → `unload` (l.521-529): `tellStopping` → bounded `part.stop`. Only when it finished: delete `loaded`, `shortDir`, `<id>/`, then the state entry (l.152-160). Otherwise `EXTENSION_STOP_FAILED` is thrown (l.153), nothing is deleted, the part stays loaded, and `removed` listeners are not called (the throw leaves `reserve` first). |
| Update | Confirmed | `runUpdate`: when `unload` returns `false`, `EXTENSION_STOP_FAILED` goes into the card's failure text and the log (l.446-449, 455). The installed version stays, and it is not started again (l.462). |
| Remove/Update during a `stop` action (AR-010) | Confirmed | The lifecycle stop cancels `start` and `stop` actions (l.474). The cancelled `stop` action awaits `lifecycleStop` and answers with it (l.509-516). `lifecycleStop` is assigned synchronously, before any continuation of the aborted action runs. |
| Node stop | Confirmed | `stopAll` does not tell the listeners (unchanged, l.297); the records stay for DS-006. |
| Engine's own `stop()` enqueued by the last removal | Confirmed | It runs at once, or after the cancelled old start. `role.stop` → `callAction` finds the extension busy (every path runs under `reserve`, or `removing`), so it is refused and logged. A queued `stop` cannot outlive the busy window: it waits only behind the old start, which the same `unload` cancels. |
| UC-001…006, 008…012 | Carried from CRR-002 | unchanged code |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-3 | UC-007, AC-007, SR-008 | User + agent | the owner presses Remove, Update or Off while an agent's computer or the VM is starting | stop or replace the extension | Extensions card | Explicit edge (SR-008 decided it is supported) | computers removed, VM and host agent gone; Remove leaves no file, or refuses and deletes nothing | SR-008 "FO-2 (Unclear → decided)"; walk rows l.359-365 | Supported Explicit Edge Scenario | Use (passes in code; real VM with API/E2E) |
| S-6 | DS-004 step 5 | System | the part's stop fails or runs over 5 s | Remove or Update | Extensions card | Explicit edge | `EXTENSION_STOP_FAILED`; nothing deleted or replaced | DS-004 step 5 | Supported Explicit Edge Scenario | Use (passes) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-12 | `runInstall` ignores `unload`'s answer | DS-004 step 5 names Remove and Update only | Install over an extension whose files failed, while its part is loaded and does not stop | `runInstall` requires the item not `installed` (`extension-manager.ts:114`); a loaded part exists only for an installed package. The handoff names it as a risk | l.111-119, 414-419 | Reject | Not reachable in a supported flow; follows the design's scope |
| C-13 | The Update failure on the card omits "; the installed version stays" (design step 5 text) | DS-004 step 5 | a failed stop on Update | The card shows "Update to <v> failed: <name> could not be stopped" while the installed version stays on the card. The log has the full sentence, as for every Update failure (l.454-456) | handoff deviation | Reject | Recorded deviation; it keeps the one existing Update-failure pattern, and the card still shows the installed version |
| C-14 | Every program runs detached, so a group kill of the server could miss them | the desktop's quit | quitting the app while `limactl` runs | the desktop force-stop signals the groups led by descendants (`serverProcessTree.ts` `selectServerTreeTargets`); the graceful path runs `stopAll`, whose lifecycle stop cancels and force-stops | code read | Reject | Covered by the existing process-tree stop |
| C-15 | A `limactl hostagent` launched in its own session survives the group kill of `limactl start` | S-3 | Remove during the VM's boot | the forced `limactl stop --force c` reaches it through Lima's pid file; a host agent caught between launch and writing its pid file could be missed | handoff Known Risks; Lima behaviour on a real VM | Hold for Evidence (API/E2E) | Only a real VM shows it; CEL-10 as a durable case with a process listing is the check, as the design and handoff say. Not scored |
| C-16 | REST status 500 for `EXTENSION_STOP_FAILED` | contract | — | a server-side failure; GraphQL passes the code and message through | `api/rest/extensions.ts:23` | Reject | Fitting; the client shows the message |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | every DS-004 and walk path above; FO-1 and FO-2 resolved in code (real-VM confirmation with API/E2E) |
| Data contract followed | 2 | Pass | `onStopping(listener: (stopping: {id, provides}) => Promise<void> \| void)`, `release(): void`, `engineStopping(): Promise<void>`, `EXTENSION_STOP_FAILED` and its texts, all as in the design's interfaces |
| Data-flow spine preserved | 3 | Pass | DS-004's order is now mark → tell, awaited → release → remove records → stop the part → delete only after a finished stop. No listener awaits the engine queue: `release()` is synchronous, and `whenRunning` returns at once after it |
| Ownership boundary preservation | 4 | Pass | the engine state and epoch live only in `ComputerEngine`; the records only in `ComputerManager`; when to tell, and whether to go on after a stop, only in `ExtensionManager`; the bounded listener calls in their own small owner (`ExtensionStoppingListeners`); cancel and force only in the package. No duplicate of the queue rules |
| Dependency graph | 5 | Pass | madge (`CR-03-madge-graph-r3.txt`): against CR-02, three edges more, all from the new `extension-stopping-listeners.ts` (manager → it; it → `extension-description` (T), `extension-error`), inside `extensions/`. `computer-engine → computer-refusal` already existed, now as a value import (deviation 6). Forbidden edges: 0. File SCCs: 22 at base and head, identical. Module level: only `computers → extensions` (planned); the 78-folder SCC does not grow |
| Visible dependencies | 5 | Pass | the listener is subscribed in the composition and released with it |
| Interface clarity | 6 | Pass | `unload(): Promise<boolean>` "did the part stop" (one meaning); `whenRunning` documents its at-once rule |
| Separation of concerns / file placement | 7 | Pass | the listeners file was split out to keep `extension-manager.ts` at 497 (≤ 500). It is in `extensions/services/` beside its one user |
| Naming | 8 | Pass | `onStopping`, `engineStopping`, `release`, `EXTENSION_STOP_FAILED` match the design and docs |
| No legacy retention | 9 | Pass | `onStopped`, `engineStopped` and `forget` are removed, not aliased |
| Cleanup completeness | 10 | Pass | docs (`computers.md`, `extensions.md`, `EXT/README.md`) describe the new order; the old call-order test was replaced |
| Tests and API/E2E readiness | 11 | Pass | unit cases cover each new rule (above). The real-VM residuals are named for API/E2E (C-15). The handoff's Known Risks are accurate: CRR-002 F-4's bullet is replaced by "A stop during the engine's start", which matches the code |

## Source File Size And Structure Audit (If Applicable)

| Source File | Base (non-blank) | Head (non-blank) | `>500` | `>220` delta | Classification |
| --- | --- | --- | --- | --- | --- |
| `S/src/extensions/services/extension-manager.ts` | 471 | 497 | Pass (3 lines below the limit) | Pass | — |
| `S/src/computers/computer-manager.ts` | 499 | 494 | Pass | Pass | — |
| `S/src/computers/computer-engine.ts` | new | 109 | Pass | — | — |
| `S/src/extensions/services/extension-stopping-listeners.ts` | new | 33 | Pass | — | — |
| `EXT/computer-engine/server/index.mjs` | new | 491 | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | no alias for `onStopped`; contract v3 is unreleased |
| No legacy retention | Pass | carried |
| Dead code removed | Pass | `StoppedExtension`, `announceStopped` and `forget` are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in IR-003 (`S/docs/modules/computers.md`, `extensions.md`, `EXT/README.md`). Nothing is left for delivery from this round.

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Evidence |
| --- | --- | --- |
| ARCH-REV-005 notes 6–9 | Confirmed in code | note 6: `computer-engine.ts:45-58`; note 7: `index.mjs:128-158`, the `waitForDocker` signal, `stopVm` `forced`; note 8: `extension-manager.ts:527`, 462; note 9: `startsPending` counts the start in flight, and `release` resets it |
| `limactl stop --force` succeeds on a stopped instance and reaches a host agent left by a killed start | Not shown in source review | C-15, with API/E2E |

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — (F-4 resolved) |

- Overall: 10 / 10 (summary only). Pass bar 9.2 in every category: **met**.

## Findings

- F-1, F-2, F-3: resolved in CRR-002.
- F-4: resolved. The Known Risk it corrected is replaced by "A stop during the engine's start (IR-003…)", whose statements match the code.
- FO-1 (CRR-003): resolved in code, through SR-008/009. `release()` acts before the part's stop, so a starting record is removed without a Docker call. API/E2E reruns CEL-11.
- FO-2 (CRR-003): decided as supported (SR-008) and resolved in code. The package's stop cancels the boot, and Remove deletes only after a finished stop; otherwise it refuses with `EXTENSION_STOP_FAILED`. API/E2E turns CEL-10 into a durable case; C-15 is its real-VM check.
- No new findings.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Pass`.

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then `/implementation_engineer` (informational).

## Residual Risks

- C-15: a host agent between launch and its pid file, and `limactl stop --force` on a stopped instance, on a real VM. CEL-10 as a durable case with a process listing.
- The API/E2E branch (`codex/autobyteus-770-api-e2e`) predates IR-003. When it takes this code, its own changes need the new names:
  - `computer-engine-live.e2e.test.ts` l.722, a comment that names `engineStopped`;
  - `run-binding-deletion-computers.integration.test.ts` l.122, a `forget` stub that IR-003 also changed on this branch.
  - The two sides meet in that integration test and in the computers' e2e.
- The 65-byte app data bound and the base merge: as in CRR-002.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (C-15 held for API/E2E's real-VM case, not scored)
- Score: 10 / 10 in every category.
- Recommended Recipient: `/api_e2e_engineer`
- Notes: FO-1 and FO-2 are resolved in code as SR-008/009 designed. madge shows three new edges inside `extensions/` from the split file, no forbidden edge and no new cycle.
