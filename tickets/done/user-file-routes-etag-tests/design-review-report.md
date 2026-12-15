# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/user-file-routes-etag-tests/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/user-file-routes-etag-tests/investigation-notes.md` (E1–E6)
- Upstream Solution Revision Record: `tickets/in-progress/user-file-routes-etag-tests/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/user-file-routes-etag-tests/design-spec.md` (SR-002, commit `bdfcb4aea0`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01-stale-etag-production-probe.log`, `evidence/SD-02-test-fix-feasibility.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/user-file-routes-etag-tests/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-111 (Task 98 Round 16, urgent), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `ef1543f079`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests`, HEAD `bdfcb4aea0` (ticket documents only);
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one test file, with no src, build, gate or data change. The product defect found on the way is split out as autobyteus-113.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the in-place step waits, bounded, until the real change time leaves the tick of the version before, and then asserts that it did.
  - REQ-002: an added case drives the real `sendUserFile` with a test-built stat, pinning each part of the version alone.
  - REQ-003: no src change, no changed assertion, and the product question answered with evidence and named as autobyteus-113.

### The version and the route cases

- `src/api/rest/user-file-reply.ts:33–34`: `versionOf` is `"size-mtimeMs-ctimeMs-ino"`, and `If-None-Match` naming it gets 304. `UserFileStat` (`:24`) is exactly `Pick<fs.Stats, "size" | "mtimeMs" | "ctimeMs" | "ino">`, and `UserFileContent.stat` is the routes' input. So a test-built stat is a real input to the real function, not a stand-in (DEC-003).
- The route cases (`user-file-routes.test.ts:121–155`) do the following:
  - set `utimes(second)`, then read `original`;
  - rewrite in place, set `utimes(second)` again, and expect a new ETag;
  - send a stale `If-None-Match` and expect 200 with the new bytes;
  - rewrite by replacing, and expect a new ETag.
- The in-place ETag differs from `original` only through `ctimeMs`, which the kernel sets in ticks. That is the flake (E1, E2).
- In the design, `before` is read inside `rewrite` before the write, so it is the change time that `original` was computed from: GETs do not move ctime. The loop ends when `ctimeMs !== before` or at the deadline, and then asserts. That is exactly the condition under which `afterInPlace` differs from `original`.

### The product question

- **Answered YES, with evidence.** SD-01 shows 168–179 of 200 same-tick rewrites keeping the same stat on overlayfs `/tmp`. End to end through the real `sendUserFile`, 43 of 100 tries answered 304 for changed bytes.
- **Reported at once.** `follow-ups.md` FU-001 went to the Project Task Manager and became autobyteus-113 (TODO, not part of 98), with its callers listed. The callers I see by grep are `workspaces.ts`, `definition-avatars.ts`, `run-file-changes.ts` and `context-files.ts` ×4, among others. FU-001's own list is 113's concern.
- **Not hidden.** The ticket neither fixes nor hides it: the route cases still use the real kernel time, and the comment names autobyteus-113.

### Scope

- In scope: the one test file.
- Out of scope: src (113), other tests and rule files.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (deterministic route cases) | Changed | Pass | Pass (E1, E2; SD-02 30/30) | Pass | Confirmed | None |
| UC-002 (each version part pinned) | Added | Pass | Pass (E5, E6; mutations caught every run) | Pass | Confirmed | None |
| UC-003 (existing assertions) | Preserved | Pass | Pass | Pass | Confirmed | None |
| UC-004 (product question) | Answered | Pass | Pass (SD-01; FU-001 → autobyteus-113) | N/A | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-stale-etag-production-probe.log` | Pass | Pass (E3) | Pass. It states what was not measured: coarser filesystems, APFS and NTFS. | Pass | Pass | None |
| `evidence/SD-02-test-fix-feasibility.log` | Pass | Pass (E1, E5, E6) | Pass (the trial diff, 30 runs and the mutations) | Pass | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass (FU-001 → autobyteus-113, sent) | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The test's in-place step relied on the kernel's change time moving between two steps that can fall in one tick. The same fact is a product defect, which is split out (113). | None |
| Decision explicit | Pass | DEC-002, DEC-003 | None |
| Decision supported | Pass | E2, E5, E6 | None |

## Data Contract Verdict

`N/A`. The change is test-only.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Route case: `utimes` → original → in-place write, `utimes` until ctime leaves the tick → new ETag → stale `If-None-Match` gets 200 → replaced → new inode | Pass | Pass | N/A | Pass (`untilChangeTimeMoves`) | Pass | Pass | N/A | Pass |
| Stat case: test-built stat → real `sendUserFile` → ETag per part | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The routes' `stat` → `sendUserFile` | Pass | Pass | Pass | Pass | The route cases keep the routes' own `stat`, with no stand-in. The stat case uses the function's declared input. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A deterministic in-place step | Pass | Pass. Waiting for the observed condition, bounded and then asserted, is better than a fixed sleep, which would guess the tick. | Pass | Pass | |
| Pinning each part of the version | Pass. No existing test pins it (E5: `user-file-ranges.test.ts:117` uses real times, and the e2e compares against the formula). | Pass | Pass. One added case. | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "A rewrite changes the ETag", through the routes | The route cases | They keep the end-to-end statement under real kernel times, past the tick | Pass | None |
| "Each part of the version tells rewrites apart" | The added stat case | The single owner of the per-part proof | Pass. E5 shows the route cases pinned the inode only when ctime tied. Forcing the replaced step past the tick would make that zero, so leaving it unforced and pinning the inode here is right. | None |
| "Same-tick rewrites are told apart" | autobyteus-113 (product) | Not owned by this ticket; named in the comment | Pass | None |

**DEC-002 holds, and it is the decisive choice.** A `stat` stand-in across the routes would give same-tick rewrites distinct change times. That would make the routes look correct for exactly the case autobyteus-113 is about, and it would have to cover several src stat sites. The bounded wait keeps the real kernel time. It asserts only what the product guarantees today (a rewrite in a later tick changes the ETag), and the comment points the same-tick case at 113. The wait costs at most one tick: about 1 ms here, nothing on fine-grained filesystems, and up to 1–2 s on coarse ones, under the 3 s deadline and vitest's 5 s per-case timeout.

**DEC-003 holds.** The real function with test-built input proves mtime, ctime and inode each alone. SD-02's mutations show each part caught in every run, which the route cases could not show for the inode.

## Dependency Graph Verdict

`N/A`. The change is test-only. The added dynamic import of `user-file-reply.js` is from a test file, outside the checker's `src` scope, so AC-004's 0 new pairs follows.

Rule 12 is not triggered: `Pass`.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/api/rest/user-files` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `user-file-routes.test.ts` | Pass | Pass | N/A | Pass | The stat case uses its own fastify instance, closed in `finally`, and the file's existing dynamic-import style. |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`N/A`.

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Test change → 30 runs of the file and the suite ×3 → fine-grained `TMPDIR` run and nobody run → mutations, including removing the wait → diff, typecheck and cycle check | Pass | Pass (none) | Pass. `finally` restores the file, and the local instance is closed. | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The bounded wait and the stat case (the SD-02 trial diff) | Yes | Pass | Pass (a stat stand-in, a fixed sleep, retries or a skip, forcing the replaced step) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Here (1 ms ticks):** `before` is the change time behind `original`. The write and `utimes` repeat until ctime moves, which takes ≤ 1 ms, and then the assertion runs. `afterInPlace` differs from `original`, the stale `If-None-Match` gets 200 with the new bytes, and the replaced step's new inode gives a new ETag.
- **Fine-grained filesystem:** there is no wait, and the result is the same.
- **Coarse filesystem:** the step waits up to one tick, under the deadline.
- **A src regression in `versionOf`:** dropping ctime fails the route cases and the stat case; dropping the inode or the mtime fails the stat case, every run.
- **Same-tick product behavior:** unchanged and untested here, by decision. It is autobyteus-113, named in the test.

## Material Premise Validation

None. SD-01 supports the product premise, and it is routed out of scope.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (test-only) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 (no graph effect; verified by scope) | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | N/A | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (7 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **autobyteus-113 (product, not this ticket).** Same-tick in-place rewrites can be served stale through every `sendUserFile` route. When 113 changes `versionOf`, the stat case and the ETag format check at `:118` will need updating with it. That is expected.
- **Coarse filesystems.** On one, the in-place step can spin for up to one tick. That is bounded and asserted.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - DEC-002 (wait past the tick, so the real kernel time stays and autobyteus-113 is not hidden) and DEC-003 (the real `sendUserFile` with a test-built stat, pinning each part) are sound.
  - The product question was answered with evidence and split out as autobyteus-113.
