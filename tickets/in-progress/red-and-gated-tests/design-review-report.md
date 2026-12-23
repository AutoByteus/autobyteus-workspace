# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E19)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, records commit `382c29f526`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-003); `evidence/SD-01-trial.diff`, `SD-02-base.md`, `SD-03-outside-lookups.md`, `SD-04-results.md`
- My evidence: `evidence/AR-01-probe-fix.diff` (applies after SD-01; 10 files, +24 / −27; the whole change is then 44 files)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete (Task autobyteus-153)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - branch on `origin/personal` `9705dc1c2d`, current at review time;
  - I applied SD-01 in a throwaway worktree, installed and built it, and ran the checks there. It applies cleanly: 40 files, +318 / −216;
  - this computer is an AutoByteus image host and I run as root, as the designer did;
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Medium`. 40 files, no production file.
- Architectural risk: `Low`. One shared rule reaches about 130 test files.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the integration run is green) | Changed | Pass | The repaired case passes. `null` is an allowed answer of the real interface | Pass | Confirmed | None |
| UC-002 (tests behind scripted gates pass) | Changed | Pass | I ran the repaired suites again, except those named under Residual Risks: all pass | Pass | Confirmed | None |
| UC-003 (tests pass in a container as root) | Changed | Pass | The repaired cases pass as root and as an ordinary user | Pass | Confirmed | None |
| UC-004 (a started server is an ordinary computer's node) | Changed | Pass | `runtime-account-switch-restart-built-server` passes here without its own preload | Pass | Confirmed | None |
| UC-005 (Prisma's version service is not asked) | Changed | Pass | SD-03; both starters and the global setup set the variable | Pass | Confirmed | None |
| UC-006 (live suites) | Preserved | Pass | Their own Node options are kept; not run | Pass | Confirmed | None |
| UC-007 (the TPS probe and the shutdown suite) | Changed | Pass | SD-04, runs 8–10 | Pass | Confirmed | None |

## The Designer's Four Points

1. **Changed expectations (§2): accepted.** I compared each changed expectation with the old one. None checks less than before. Three check more: the tool names in NAT-1 and NAT-2, the count in C14-01, and the root stream in `agy-failure-transport`. One older check in an edited function no longer shows anything; see Suggestion 1.
2. **One environment for started servers (§4): accepted.** All 51 uses of `builtServerLaunchEnvironment()` spread it last, and no suite sets `NODE_OPTIONS` in a way that would now be lost. The standalone hosts that some suites start do not read the image marker for installs, so they need nothing.
3. **The two root-only cases (DEC-004): accepted, and the limit is smaller than stated.** They pass on this very computer when the tests run as an ordinary user: 4 of 4. See Suggestion 2 for the command.
4. **The server start that failed once (E19): accepted as a follow-up.** Nothing shows that this change caused it, and FU-003 asks for what is missing to explain the next one.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass. It applies cleanly and matches the spec | Pass | Changes with AR-001 |
| `evidence/SD-02`, `SD-03`, `SD-04` | Pass | Pass | Pass | Pass. My runs agree | Pass | None |
| `follow-ups.md` | Pass | Pass | One row missing (AR-002) | Pass | Pass | AR-002 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | E1–E19, each with its deciding ticket | None |
| Decision explicit | Pass | Five alternatives rejected with reasons | None |
| Decision supported | Pass, except one claim | AR-002 | AR-002 |

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`Pass`. Command on the root's stream → server → the member's own stream → suite. Suite → starter → preload → node policy.

## Boundary Encapsulation Verdict

`Pass`. Suites get the shared environment through the two starters only.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. `isLoopbackHost`, `contentTextOf`, `delegatedRunsTree`, `reserveLoopbackPort` and `user-install-node.mjs` are reused.

## Ownership Overlap Verdict

`Pass`, with AR-002 (Low). `builtTestServerProcessEnvironment` is the one owner of what a started server gets.

## Dependency Graph Verdict

`Pass`. New edges: `tests/e2e/helpers` → `test-support/live-e2e`, and test helpers and one fixture → `test-support/node-access`. `test-support` names the preload by path only. None closes a cycle. No production edge.

## Interface Boundary Verdict

`Pass`. `builtServerLaunchEnvironment(nodeOptions?)` stays one call for every suite.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

`Pass`. No new file; each helper went to the file that already owns its subject.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Fail` (AR-001). What the change itself replaces is gone.

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One diff, then the checks in the design | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and a table of each changed expectation.

## Design Walk Verdict

`Pass`. My runs, with SD-01 applied:

| Run | Result |
| --- | --- |
| `runtime-switch-members-extended`, `lost-session-renewal-built-server`, `read-file-large-built-server`, `episodic-catalog`, `agy-failure-transport` (with AR-01 applied too) | 42 passed, 1 skipped |
| `stored-router-launch`, `background-task-status-count`, `native-application-tool-search`, `deepseek-harness-standalone-host`, `runtime-account-switch-restart-built-server`, `node-vocabulary-stored-names-startup` | 15 passed, 2 skipped |
| `history-list-read-timing`, `stop-nothing-to-stop`, `controlled-org-publication-http`, `collaboration-prompt-wording`, `on-demand-stored-models-startup`, `agy-interrupt-resend-transport`, `agy-native-image-multi-artifact-preview` | 24 passed |
| Unit `computers`, `e2e-helpers`, `setup`; `server-package-contents`; the integration case of UC-001 | 264 passed |
| The five suites that pass `address`: `hand-started-run-refusal`, `collaboration-prompt-wording`, `daily-assistant-collaborator`, `delegation-runtime-choice`, `delegation-forest-restore` (with AR-01 applied) | 28 passed |
| As an ordinary user (`nobody`): `computer-kept`, `computer-agent-kept`, `episodic-catalog`, `remove-built-in-project-task-manager-startup` | 49, 7 and 4 passed, none failed |
| Server type gate, with and without AR-01 | PASS (production 0, tests 773 in 265) |

## Material Premise Validation

No finding rests on an assumed scenario. AR-001 and AR-002 are about the structure of the code.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, Design Impact.

## Findings

### AR-001 — Unused code stays in five files that the change edits

- Severity: `Medium`. Category 10. Protects REQ-007 (cleanup) and the rule that a change leaves no dead code in the files it touches (principle 17 of the team's design principles, and the user's standing direction).
- **Problem.** The type checker, asked for unused names, reports these in edited files. All were there before:

  | File under S/tests/e2e | Unused |
  | --- | --- |
  | `memory/memory/episodic-catalog.e2e.test.ts:61` | `CATALOG_TIME` |
  | `tools/read-file-large-built-server.e2e.test.ts:48` | `readJson` |
  | `runtime/agent-runs/lost-session-renewal-built-server.e2e.test.ts:74` | `database`, and then the import of `testRuntimeDatabase` |
  | `runtime/runtime-switch/runtime-switch-members-extended-built-server.e2e.test.ts:109` | the same |
  | `helpers/collaboration-root-harness.ts:264` | the parameter `address` of `conversationOf` |

- **Cause.** The design's removal list covers only what this change replaces. The edited files were not checked for older unused names.
- **Required update.** Remove all five. `AR-01` does. Without `address`, 13 calls in five suites lose an argument that nothing read, and one more parameter in `daily-assistant-collaborator` goes with it. Four of these suites are new to the change. With `AR-01` the type gate passes, no unused name is left in the edited files, and the suites pass.

### AR-002 — The design says one place holds the member stream's address; 13 files still write it themselves

- Severity: `Low` (a statement in the design and a missing follow-up). Category 5. Protects REQ-003.
- **Problem.** The Health Assessment says of `memberStreamPath`: "a change of the protocol would change at once". That holds for the suites repaired here. 13 other server test files still build the same address by hand. Leaving them is right for this ticket, because they pass. But nothing records them, so the next protocol change would again be repaired file by file, as here.
- **Required update.** Correct the sentence, and add a follow-up row for the 13 files (`git grep -lE "root_kind=" -- autobyteus-server-ts/tests`, without the helper).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 9.5 | AR-002 |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 8 | AR-001 |
| 11 | Design Walk | 10 | — |

Overall: **9.72 / 10** (9 applicable categories). Every category needs at least 9.5 to pass.

## Classification

`Design Impact`. No requirement changes.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

**Suggestions, not required:**
1. **EX-01 looks for the turn on the wrong stream.** `attempt()` in `runtime-switch-members-extended` listens only to the Org's root stream, so `expect(failed.completed).toBe(false)` cannot fail any more (the cause of E3). The case still proves the refusal through its other checks. The change edits this function, and `AR-01` already has the repair: it also opens the member's stream. The suite passes with it.
2. **Say how to run the root-only cases.** They pass on this computer as an ordinary user, with `setpriv --reuid 65534 --regid 65534 --clear-groups env -i PATH=… HOME=<a folder that user owns> TMPDIR=<the same> node_modules/.bin/vitest run <file>`, after giving that user `tests/`, `tests/.tmp`, `prisma/` and Vitest's cache folders. That turns "cannot run here" into "run it as an ordinary user".
3. **One more way to start a server.** `environment-key-source.e2e.test.ts` starts the built server from its own script, so it does not get the shared environment. FU-002 could name it.

**Risks:**
- C14-01 depends on the names of two web constants. A rename fails the test and names what is missing.
- **Not run by me:** the 100-minute Antigravity run as a whole, the full integration run, `token-meter-tps-transport` and its probe, `busy-run-stop-now`, and the live suites. For the first four I rely on SD-04.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass`
- Score: 9.72 / 10 (category 10 at 8, category 5 at 9.5)
- Notes: if the revision is SD-01 plus `AR-01` plus the records, the next round needs to check only that difference.
