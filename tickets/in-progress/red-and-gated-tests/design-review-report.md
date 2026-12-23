# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E19)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-003, records commit `cff032217e`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-004); `evidence/SD-01-trial.diff`, `SD-02-base.md`, `SD-03-outside-lookups.md`, `SD-04-results.md`
- My evidence: `evidence/AR-01-probe-fix.diff` (round 1; now part of the design)
- Relevant Solution Revision IDs: SR-001–SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003, the Design Impact revision for AR-001 and AR-002
- Prior Review Round Reviewed: ARCH-REV-001 (Fail 9.72, AR-001, AR-002)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - branch on `origin/personal` `9705dc1c2d`, current at review time;
  - the change is SD-01, then AR-01. Neither file nor the base has changed since I built and tested them in round 1, so those runs still hold and I did not repeat them. This round I checked that both apply cleanly (44 files, +340 / −241) and reviewed the changed records;
  - this computer is an AutoByteus image host and I run as root, as the designer did;
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Medium`. 44 files, no production file.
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

1. **Changed expectations (§2): accepted.** I compared each changed expectation with the old one. None checks less than before. Three check more: the tool names in NAT-1 and NAT-2, the count in C14-01, and the root stream in `agy-failure-transport`. In EX-01 one older check could no longer fail; the change now repairs it.
2. **One environment for started servers (§4): accepted.** All 51 uses of `builtServerLaunchEnvironment()` spread it last, and no suite sets `NODE_OPTIONS` in a way that would now be lost. The standalone hosts that some suites start do not read the image marker for installs, so they need nothing.
3. **The two root-only cases (DEC-004): accepted, and the limit is smaller than stated.** They pass on this very computer when the tests run as an ordinary user: 4 of 4. The command is under Suggestion 2, and the design now records it.
4. **The server start that failed once (E19): accepted as a follow-up.** Nothing shows that this change caused it, and FU-003 asks for what is missing to explain the next one.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass. Together with AR-01 it applies cleanly and matches the spec | Pass | None |
| `evidence/SD-02`, `SD-03`, `SD-04` | Pass | Pass | Pass | Pass. My runs agree | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass. FU-004 is added and FU-002 names the fourth starter | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | E1–E19, each with its deciding ticket | None |
| Decision explicit | Pass | Five alternatives rejected with reasons | None |
| Decision supported | Pass | E1–E19 | None |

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

`Pass`. `builtTestServerProcessEnvironment` is the one owner of what a started server gets. The design now says that 13 other files still write a member stream's address themselves, and FU-004 records them.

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

`Pass`. What the change replaces is gone, and so are the five older unused names. The type checker reports no unused name in the edited files.

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One diff, then the checks in the design | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and a table of each changed expectation.

## Design Walk Verdict

`Pass`. My runs from round 1, with SD-01 applied:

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

No finding is open, and none rested on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open.
- **AR-001 (round 1): `Resolved`.** AR-01 is part of the change, and design-spec.md §5 and Legacy Removal list the removals.
- **AR-002 (round 1): `Resolved`.** The Health Assessment is corrected and FU-004 records the 13 files.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10 / 10** (9 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

**Suggestions of round 1, all taken:**
1. **EX-01 looks at the member's own stream too.** Without it, `expect(failed.completed).toBe(false)` could not fail any more.
2. **Say how to run the root-only cases.** They pass on this computer as an ordinary user, with `setpriv --reuid 65534 --regid 65534 --clear-groups env -i PATH=… HOME=<a folder that user owns> TMPDIR=<the same> node_modules/.bin/vitest run <file>`, after giving that user `tests/`, `tests/.tmp`, `prisma/` and Vitest's cache folders. That turns "cannot run here" into "run it as an ordinary user".
3. **One more way to start a server.** FU-002 names `environment-key-source.e2e.test.ts`.

**Risks:**
- C14-01 depends on the names of two web constants. A rename fails the test and names what is missing.
- **Not run by me:** the 100-minute Antigravity run as a whole, the full integration run, `token-meter-tps-transport` and its probe, `busy-run-stop-now`, and the live suites. For the first four I rely on SD-04.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 / 10 (9 applicable categories)
- Notes: no finding is open. The change to implement is `evidence/SD-01-trial.diff`, then `evidence/AR-01-probe-fix.diff`.
