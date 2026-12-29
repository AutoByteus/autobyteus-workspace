# Code Review Report: autobyteus-784, parts B, C and D

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream documents reviewed (this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md` (SR-003), `design-spec.md`, `design-review-report.md` and `architecture-review-revision-record.md` (ARCH-REV-002), `implementation-handoff.md`, `implementation-revision-record.md` (IR-001), `follow-ups.md`, `evidence/`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1. Prior round: `N/A`. Latest authoritative round: 1
- Review Scope: `Full Review`
- Trigger: implementation handoff IR-001
- Reviewed code: `git diff 0398aec419..88eea59460 -- . ':!tickets'` (35 files)
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`. Selected route: `Implementation Review`
- Independent source review required: `Yes`
- Evidence: the classification holds. Part B changes what the owner of live runs answers during a stop; the menu and the probes are Low.

## Review Scope

- Reviewed: the five server source files and their tests, `ChatModelMenu.vue` and its spec, the two new probe fixtures, every changed probe, two docs.
- Followed beyond the diff: every reader of `getActiveRun`, `getRetiredRun`, `listActiveRuns`, `snapshotForStop` and `removeIfCurrent`; the stop of each runtime backend; the other tests with run doubles.
- Excluded: Task part A (its own package); the extensions repository.

## Use Cases And Behavior Basis

- Behavior-basis status: `Confirmed`. No new behavior, no open ambiguity.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `AgentRunTermination.finishCommittedTerminationOnce` sets the flag before `backend.terminate()` and clears it in `finally`, after the last status was delivered inside the queued step (`agent-run-termination.ts:190-211`; `dispatchCanonicalStatus` delivers at once, `agent-run.ts:530-539`). In between, `getActiveRun` answers null and releases nothing (`agent-run-activation-registry.ts:189-201`). A backend goes inactive in its own `terminate()`, or when its program dies or can't be used (Claude, Codex, native, Antigravity, ACP read), never from the interrupt of a stop, so the gap of a stop lies inside the flag |
| UC-001, stop fails | Confirmed | The flag ends with the attempt, accepted, refused or thrown; the next read judges the run by `isActive()` as before |
| UC-002 | Confirmed | No stop under way: the read retires it as before |
| UC-003 | Confirmed | `standalone-agent-run-lifecycle-service.ts:201-210`: `getActiveRun` null, then `releaseRetiredRun` → `releaseExactRun` → `forceTerminate`, which shares `finishing`; its attachments are released only after that finish. The second remover finds the run in `released` and succeeds. A claim before that is refused as pending |
| UC-001 at node shutdown | Confirmed | `snapshotForStop` lists the run, and `prepared` / `finishing` are shared. The callers of `listActiveRuns` that then read the run accept a null `getActiveRun` (workspace removal guard, busy-run recorder, account restart, application shutdown, runtime status) |
| UC-004 | Confirmed | `ChatModelMenu.vue`: the list scrolls, the side menu is its sibling with a measured `bottom` that leaves the border out. Checked in Chrome, below |
| UC-005 | Confirmed | The helper is registered first and so asked last; a request it doesn't know is refused and named, and all 13 probes that use it require the list to be empty |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Basis | Kind | Actor And Goal | Entry | Shape | Path And Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 | User / Agent | Someone watches a run while it is stopped or its Task is set DONE | Stop, Task DONE | Normal | As UC-001 | BSV | Supported Normal Scenario | Use |
| SC-2 | UC-003 | User | Sends to a run right after Stop | Composer | Normal | As UC-003 | `agent-run-manager.test.ts` | Supported Normal Scenario | Use |
| SC-3 | UC-004 | User | Picks a model with most runtimes unavailable | Model menu | Normal | As UC-004 | U03 and my run | Supported Normal Scenario | Use |
| SC-4 | UC-005 | Operational | Runs a named probe | Command line | Normal | As UC-005 | IMP-14, IMP-15 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Reality Check | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A read between the end of the finish and the removal still retires the run | SC-1 | Only microtasks lie between the two | `agent-run-manager.ts:367-390` | Reject | — | All events are out by then; the removal finds the run among the retired (design, DS-001) |
| C-2 | A joined release that fails lets go of the viewers | SC-2 | A failed stop while someone sends | `agent-run-manager.ts:394-408`; `getRetiredRun` hands out only a run whose runtime has ended | Reject | — | As before the change; the runtime is gone |
| C-3 | A scroll event could close a side menu that was just opened by click or key | SC-3 | Ordinary use | My run: click, ArrowLeft, ArrowRight and ArrowDown at 1512×952 and 1280×720 keep it open; a wheel step closes it | Reject | — | Does not happen |
| C-4 | A console error does not fail the composer menus and extensions probes; no follow-up named them | SC-4, `TESTING.md` | — | Handoff, Known Risks; my run | Promote | Follow-up: FU-006 | Never watched, nothing weakened. REQ-005 says "still fails" |
| C-5 | The same for `fresh-run-auto-approval` | SC-4 | — | FU-005 | Promote | Follow-up: FU-005 (exists) | About 400 console errors from thin fixtures; not a small change |
| C-6 | ArrowDown from the search box lands on the second row; the side menu is cut in a window with no room on either side | SC-3 | — | FU-003, FU-004: the same at the base | Promote | Follow-ups (exist) | Every row and model stays reachable, AC-003 passes |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness, each changed path traced | 1 | Pass | Table above |
| Behavior-defining supplements | 1 | N/A | None |
| Data contract | 2 | N/A | No stored or exchanged shape changes |
| Persisted-data decision | 2 | Pass | `Not Affected`, and nothing is written |
| Reusable structures | 2 | Pass | The shell's answers have one file; the repaired probes' copies are gone (AR-007) |
| Shared-structure tightness | 2 | Pass | `answerAppShell` returns one live list; single components' questions stay in their probe |
| Spines preserved | 3 | Pass | DS-001 to DS-005 run through the owners and in the order of the design |
| Off-spine concerns | 3 | Pass | — |
| Design health assessment kept | 4 | Pass | Handoff matches the code |
| Ownership | 4 | Pass | "A stop is under way" is known only to `AgentRunTermination`; the registry asks the run |
| Capability reuse | 4 | Pass | `finishing` stays set after an accepted stop, so a flag of its own is right |
| Repeated coordination | 4 | Pass | — |
| Duplication | 4 | Pass | `claim` now asks `getRetiredRun` instead of a second look into the map |
| Empty indirection | 4 | Pass | `isTerminating()` is the boundary of an internal owner |
| Authoritative Boundary Rule | 4 | Pass | The registry does not reach into the termination |
| Dependency graph | 5 | Pass | No production import was added or removed (diff). IMP-16: `new reciprocal folder pairs: 0`. The two fixtures import nothing of the probes |
| Visible dependencies | 5 | Pass | No lookup or late connection added |
| Interfaces | 6 | Pass | `isTerminating()`, `answerAppShell(target, { navigation, server })`, `provideFullScreen(browser, context)` each have one subject |
| File responsibility and placement, layout | 7 | Pass | — |
| Naming and vocabulary | 8 | Pass | The "released SDK" of HL-13 is now called what it is, an SDK from before autobyteus-749 |
| Patch-on-patch | 9 | Pass | The extensions probe's retry has a stated cause and an end; with a dead button R3 fails (IMP-15) |
| Tests clear and requirement-aligned | 11 | Pass | Registry, run, manager and menu cases fail without their line (IMP-01, IMP-06) |
| Fixtures reusable, structure coherent | 11 | Pass | — |
| No stale tests kept | 11 | Pass | `HEADING_TOP`, the in-row selector and the −5 px style check are gone |
| Tests outside the picked groups | 11 | Pass | None |
| Placement and names of added tests | 11 | Pass | New cases sit in existing files of their groups; the fixtures in `tests/e2e/fixtures/` |
| Catalog | 11 | Pass | IMP-16: `check:test-catalog … OK` |
| API/E2E readiness | 11 | Pass | — |

Changed assertions: I compared the table "Changed Assertions" with the diff. Every changed assertion is there. None is weaker, except "exactly once" → "at least once" for the one blocked link (D-4), which is approved and joined by a new check that nothing was opened.

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Placement |
| --- | --- | --- | --- | --- | --- |
| `configured-agent-execution-handle.ts` | 499 | 499 | Pass | Pass | Pass (comment) |
| `agent-run-termination.ts` | 186 | 194 | Pass | Pass | Pass |
| `agent-run.ts` | 496 | 498 | Pass | Pass | Pass |
| `agent-run-activation-registry.ts` | 299 | 303 | Pass | Pass | Pass |
| `agent-run-manager.ts` | 400 | 401 | Pass | Pass | Pass (comment) |
| `ChatModelMenu.vue` | 456 | 466 | Pass | Pass | Pass |

`agent-run.ts` and the execution handle are two lines or fewer below the limit: the next change to either has to split it.

## Legacy / Backward-Compatibility Verdict

- No compatibility mechanism: `Pass`. No old behavior kept: `Pass`. Dead code removed in touched files: `Pass`.
- Items requiring removal: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done: `agent_execution.md` and `chat.md` describe the new behavior, and no other document describes the old one.
- Suggestion for the docs sync, not a finding: `TESTING.md` "Browser probes" could name `fixtures/app-shell-stub.mjs` where it says that a probe supplies every boundary its page reaches. The gap came back in five tickets because each author wrote his own copy.

## Additional Material Premise Validation

MP-1 and MP-2 of the design review: `Confirmed`. New or reclassified: None.

## Checks By The Reviewer

- The composer menus probe with a console listener and one more case, in a temporary copy that was removed afterwards (cleared environment, Chrome, `88eea59460`): U01 to U05 pass. The side menu opens on hover level with its row (+5 px), closes on a wheel step in either direction, reopens on click, and keeps working with ArrowLeft, ArrowRight, ArrowDown and Escape.
- Trial merge with `origin/personal` as of today: no conflict. The base's new commits touch iOS, its workflow, release docs and ticket records only, so no recorded result is affected.
- The recorded checks IMP-01 to IMP-16 were read, not repeated.

## Review Scorecard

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

Overall: 10.

## Findings

None.

Not a finding, fix it when the file is next touched: a missing space in `system-instruction-activity-probe.mjs` (`const mobile =await`).

## Follow-ups

- Added by this review: FU-006

## Classification

`Pass`: no failure classification.

## Recommended Recipient

`/api_e2e_engineer`, then a notice to `/implementation_engineer`.

## Residual Risks

- AC-005 and the console: three probes do not fail on a `console.error` (FU-005, FU-006). For the four with a warm-up, an error of the first load alone goes unseen, as at the base.
- UC-001 is proven with a scripted Antigravity, not with a real provider. The other runtimes were read, not run, during a stop with a view open.
- U06 needs a Claude sign-in for tests.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; no category below 10
- Recommended Recipient: `/api_e2e_engineer`
