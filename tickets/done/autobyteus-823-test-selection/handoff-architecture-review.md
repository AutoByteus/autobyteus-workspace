# Handoff: autobyteus-823, Architecture Design Complete (SR-007, for ARCH-REV-003)

**Package:** `autobyteus-823-test-selection`. Task autobyteus-823 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the founder.

**Classification:** `Architecture Design Complete`, `task_size` Large, `architectural_risk` High.

**Route:** `/architecture_reviewer`, as a re-review after ARCH-REV-001.

## Workspace

| Item | Value |
| --- | --- |
| Worktree | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection` |
| Branch | `codex/autobyteus-823-test-selection`, fast-forwarded to `origin/personal` at `2da2ce0824` on 2026-12-13 |
| Commits | None; the ticket folder is untracked |
| Finalization target | `personal` |
| Second repository | `/Users/normy/autobyteus_org/autobyteus-agents` (`main`) |
| Untracked build outputs | `autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/` |

## Approval basis

- **Requirements SR-006:** approved by the Solution Designer within the founder's direction. That direction is DEC-006 to DEC-008 and DEC-011, plus his words of 2026-12-13: "you're the solution engineer why are you asking me … the requirement is already clear".
- **AR-002:** settled as DEC-011. The newer TESTING.md (`de78c96233`) is the founder's own impact-based rule. It came from autobyteus-820 DEC-010: "don't blindly Test everything let's use the impact based testing approach". It governs unchanged, and the catalog becomes its map. His two directions agree, so no new decision from him is needed. He is told in the conversation.

## How each finding was answered

All changes are in the ticket folder `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/`.

| Finding | Answer | Where |
| --- | --- | --- |
| AR-001 | Lines never nest (DEC-013). A folder whose subtree mixes groups keeps no test of its own; each of its own tests moves to `<folder>/<group>/`. At `2da2ce0824`: 1,155 moves, 706 lines, 0 nested, 0 wrongly resolved, 0 folders outside the lines holding their own tests, 0 clashes. The check gains a nested-line refusal. The claims in the change sequence (step 2), Risks and DEC-009 were corrected | `catalog/move_list.py`, `probes/catalog_folder_lines.py`, `catalog/move-list.tsv`, `catalog/folder-lines.tsv`; design Data Contract 1 |
| AR-002 | DEC-011. `testing-md-proposal.md` now only adds to TESTING.md, without changing `de78c96233`. The additions are: the catalog as the map of "Choosing the path" steps 2–3, where each role records the plan, the layer keys, the method's limits, the librarian duty, and the cheap gate. DEC-005 is superseded; UC-009 is marked as removed upstream | requirements REQ-008, AC-009; the proposal |
| AR-003 | A refresh step, design sequence 1 and 12. The catalog was already refreshed: 10 JS tests added on `personal` were assigned, and the test-file definition was widened to Python and Go tests (36 files, from your residual risk) | design DS-005 |
| AR-004 | One plan shape, using the existing validity words, in three named sections: implementation handoff "Test Impact Plan", API/E2E coverage investigation "Independent Group Pick" (written before reading the handoff's plan), and code-review report "Test Plan And Placement". The three templates are in the file mapping | design Data Contract 2 |
| AR-005 | `tests/helpers/studio-services.ts` replaces `studio-reads.ts`. It holds a name list typed against `Parameters<typeof configureStudioApplicationApiServices>[0]` and one throwing fill. The E2E helper builds through it. The 8 construction sites are named, and `runViewChildren` is removed | design Ownership Map, file mapping; AC-008 |
| AR-006 | An ordered layer-key rule, `layerOf`, with 14 rows; TESTING.md "Test layers" owns each key's command. Exit codes are 0/1/2 for both commands, and parse problems give 1 | design Ownership Map |
| AR-007 | DEC-012: probes are proved by target equality and resolution, which works because every move goes exactly one level down. The phone probe and three groups' probes also run (AC-012). AC-006 is narrowed to Vitest and node-test suites, recorded as a requirement revision | requirements AC-006, AC-012 |
| AR-008 | `scripts/test-catalog/` goes under `others`. The comparison normalizes by the move tool's rewrite log, and the expected differences are the REQ-007 files. `folder-lines.tsv` now has a trailing `/` | design sequence 6, Data Contract 1 |

## Documents

In the ticket folder:
- `requirements-doc.md` (SR-006);
- `design-spec.md` (SR-006);
- `investigation-notes.md` (R15);
- `solution-revision-record.md` (SR-006);
- `testing-md-proposal.md`;
- `catalog/`;
- `probes/`;
- your own `design-review-report.md` and `architecture-review-revision-record.md`.

## Open risks

- Open branches meet the moves.
- About 2 hours of heavy runs.
- Path uses the move tool cannot read are reviewed by hand.
- DESIGN.md rule 12 proof: a fresh-clone gate run and a build-only release run.

## SR-007 answers to ARCH-REV-002

| Finding | Answer |
| --- | --- |
| AR-009 | The move tool moves `__snapshots__/<file>.snap` with its test; the after-run uses `CI=true` and requires Vitest's snapshot `added` and `unchecked` to be 0. `caseModulesOf` reads relative `*-cases.mjs` sub-paths and both callers resolve them, with a spec case for another folder. A reviewed search for pattern-based path use (design sequence 4) was done; its result is in R16: only the guard and one snapshot need changes |
| AR-010 | DEC-014: the 4 library modules move to `autobyteus-web/tests/e2e/helpers/` (`catalog/helper-moves.tsv`), which the definition excludes. Counts now 3,498 test files, 1,151 moves, 706 lines, 0 nested, 0 wrong, 0 stranded |
| AR-011 | The proposal lists `layerOf`'s 14 keys in the same order |

## Expected next action

ARCH-REV-003.

## Route record

On 2026-12-13, `get_handoff_rules` returned the rule for Large or High risk. The package was sent to `/architecture_reviewer`.
