# Delivery Revision Record — autobyteus-950

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Validated package from the Code Reviewer | N/A | Blocked: ready to merge, push waits for the user | docs sync report, handoff summary, release/deployment report, release notes |
| DR-002 | Solution Designer's decision DEC-009 (and DEC-008) | Blocked | Delivery Completed | handoff summary, release/deployment report, docs sync report |

## Revision Entries

### DR-001 — Integrated, verified, not pushed

- Delivery round and trigger: first round; validated package (CRR-002, API-REV-001, CRR-003 all Pass)
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md`, `api-e2e-test-review-report.md`
- Prior authoritative result: `N/A`
- Current authoritative result: `Blocked` (one user decision)
- Docs sync report: `docs-sync-report.md`
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: merged `origin/personal` `7dfee81983` (`2b93441f90`); one docs conflict; all cheap gates pass; no test rerun needed
- Verification and finalization state: evidence `Sufficient`; no push, merge or release
- Terminal return to the Solution Designer: `Blocked`
- Terminal return message/reference: a `Blocked` result, not `Delivery Completed`
- Why this baseline was recorded: initial integrated delivery state
- Next recipient/action: the user decides the commit author address; then finalize
- Remaining blockers, rollback concerns, or untested scope: the address decision. Not run: Windows, Mac Intel and Linux packaged apps; two physical computers; a real screen reader. Account names and pre-node-key pairs by tests only. An off node keeps its own record after Unpair.

### DR-002 — Identity decided, commits rewritten, finalized

- Delivery round and trigger: the Solution Designer's decision on the DR-001 hold (SR-005)
- Triggering upstream report, verification, or evidence: `solution-revision-record.md` SR-005; `requirements-doc.md` DEC-008, DEC-009
- Prior authoritative result: `Blocked`
- Current authoritative result: `Delivery Completed`
- Docs sync report: `docs-sync-report.md` (unchanged in substance)
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: `origin/personal` still `7dfee81983`; nothing to rerun. DEC-008 changes words only, already proven by J-06 and J-07
- Verification and finalization state: author and committer of all 22 unpushed commits set to `delivery-engineer@localhost`; trees, full messages and dates identical; no tree difference to the old tip; no published commit touched; no git identity set on this computer. Merged into `personal` as `62dad33f8e` and pushed; branches and worktree removed; user's checkout fast-forwarded
- Terminal return to the Solution Designer: `Sent`, right after this record is pushed
- Terminal return message/reference: `Delivery Completed`
- Why this delivery revision was recorded: the hold is lifted and the commit hashes changed
- Next recipient/action: the Solution Designer verifies the receipt and sends the remaining follow-ups; no release
- Remaining blockers, rollback concerns, or untested scope: none blocking. Untested scope as in DR-001

Commit hashes, old to new (the ticket's earlier reports cite the old ones):

| Old | New | Commit |
| --- | --- | --- |
| `781e7e4c94` | `9d6d89ec77` | docs(autobyteus-950): requirements and design SR-004, review, investigation |
| `b465174ae8` | `f94b828d97` | fix(autobyteus-950): the pair records of a node this app controls say own |
| `447dbf5e41` | `9282b06962` | merge: origin/personal into codex/autobyteus-950-controlled-node-actions |
| `ab07820624` | `cacad677f4` | fix(autobyteus-950): the Nodes page goes by control, with Open, Remove, Control and Unpair in words |
| `626db6221c` | `aa32eb17e8` | docs(autobyteus-950): implementation handoff, revision record and evidence (IR-001) |
| `c862383ffd` | `13567a3eab` | fix(autobyteus-950): the local-network question keeps autobyteus-944's wording (DEC-007) |
| `d7fead706b` | `688ff40cef` | docs(autobyteus-950): IR-002 record and evidence (DEC-007) |
| `3fdc190de9` | `8cd95a716a` | docs(autobyteus-950): source review CRR-001 (Fail, one Medium, two Low) |
| `9349ea771f` | `fb074d5f5c` | fix(web): the list store ends a row's moved line; a paired node is not called someone else's |
| `be2cd9294d` | `cb4eb28b6f` | test(web): use a file constant in the moved-line list-store test |
| `1485a98d56` | `7d02310bb5` | docs(autobyteus-950): IR-003 record, handoff and evidence (CRR-001) |
| `60bd785259` | `81040df483` | docs(web): the vault name field points to NodeRowName.vue, where a node is renamed |
| `de17b53387` | `e76315c73b` | docs(autobyteus-950): record the vault comment fix (IR-003) |
| `815c181e8f` | `5b74532e1b` | docs(autobyteus-950): note the author addresses to check before a push |
| `190c94563e` | `1fce73cac4` | docs(autobyteus-950): count the comments changed in IR-003 |
| `3cf9a4473e` | `c1286b479c` | docs(autobyteus-950): source review round 2 passes (CRR-002) |
| `d20860b19c` | `8b95bad6f4` | test(autobyteus-950): API/E2E validation passes (API-REV-001) |
| `a695a2cda1` | `fc0c348b73` | docs(autobyteus-950): test-code review passes (CRR-003) |
| `2b93441f90` | `da88adad73` | Merge origin/personal (7dfee81983) into codex/autobyteus-950-controlled-node-actions |
| `65ee0069ee` | `3246f12687` | docs(autobyteus-950): sync docs after the merge; add release notes |
| `2652f7940e` | `21c3b39b63` | docs(autobyteus-950): delivery reports |
| `2e56bcab66` | `9af4845e3b` | docs(autobyteus-950): SR-005, AC-005 wording and commit identity |
