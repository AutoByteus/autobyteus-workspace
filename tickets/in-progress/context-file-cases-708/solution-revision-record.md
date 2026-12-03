# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-007 | CRR-007 Fail (CR-003, Design Impact) on K5 (2026-12-03) | SR-006 | K5 limited to a delegated run (`delegatedFrom`, no `containedIn`); Org agent units' served Org-route links never touched; AC-R2-3 extended with an Org unit's current link; description wording | `design-spec.md`, `requirements-doc.md` |
| SR-006 | Implementation's IR-002 Design Impact DI-R2-1 and known risks (2026-12-03) | SR-005 | DI-R2-1 → an urgent follow-up Task; the Team-route link of a moved task run checked this round, with K4 added to the repair if it is not served; the episodic exclusion accepted; task records and message logs → the follow-up | `design-spec.md` |
| SR-005 | ARCH-REV-002 Fail (AR-007) (2026-12-03) | SR-004 | `inFlight` is the one owner of "is it running": the 15-minute window, its option and its tests removed or rewritten; recovery actions for RUNNING with or without `inFlight` | `design-spec.md` |
| SR-004 | ARCH-REV-001 Fail (AR-001…AR-006, MP-001 Unclear) (2026-12-03) | SR-003 | MP-001 decided (one live server per data root); R2-a: an interrupted migration resumes first at start-up; R2-b frozen; owner proof per kind K1–K3; the audit's selection rule; the status mapping; the hashed scope | `design-spec.md`, `round-2-proposal.md` |
| SR-003 | The PM's go for Round 2 review and implementation (2026-12-03) | SR-002 | Round 2 requirements (REQ-R2-1…6) and design (R2-a…d); Large / High, architecture review; the founder decides at merge time | `requirements-doc.md`, `design-spec.md`, `round-2-proposal.md` |
| SR-002 | Implementation confirms case 2 as (A) (2026-12-03) | SR-001 | A product data defect in migration ordering, reported urgent; the ticket splits into Round 1 (case 1, FU-707-03; case 2 red as documentation) and Round 2 (the fix, architecture review, founder decision) | `solution-revision-record.md` |
| SR-001 | Task autobyteus-708 from `/project_task_manager` (2026-12-03) | N/A | Case 2's "rejects" is the test's injected SIGKILL during the locator migration, not a product refusal. "Resolves" means the migration did not commit through the patched writer: (A) the product does not convert old Team member traces, or (B) the wrapper patches the wrong writer. Designed Small–Medium / Low, direct, with a Design Impact stop for (A) | all |

### SR-002 — Case 2 is (A), a product data defect; the ticket splits (2026-12-03)

- **Confirmed by implementation** (`evidence/implementation/IMP-04-case2-interrupted-upgrade/`, `IMP-02-bisect/`):
  1. An upgrade from a release before 2026-09-26 is interrupted during `20260926_team_context_file_execution_locators_v1` and restarted within its 15-minute lease.
  2. The runner skips the leased migration (`AppDataMigrationDuplicateRunError`, caught in `runPending`) and runs the later released `20261111_delegated_runs_own_runs_v1` (461, "with no hold", AR-005), which reshapes the Team tree (no `taskExecutions`).
  3. When `20260926` resumes, its frozen `ReleasedRootRunPackageValidator` rejects the package and skips it. Trace files it had not reached keep old `/members/%2F…/` locators, and no later migration converts them.
  4. 461's follow-up migrations (SR-078/079) convert what a predecessor *produces* after 461's; this predecessor produces nothing.

  The effect: that run's attached files are unreachable (bytes kept). It appeared with 461's merge `d5d4fc7c81`. Reported to the PM as urgent at once.
- **Case 2's "resolves" on the base:** a tree the current server writes is skipped by `20260926` from the start, so the injected kill never fired. The wrapper patches the frozen writer the migration really uses, so (B) is false.
- **Split:**
  - **Round 1:** case 1 (test drift: 469 `1ee1ea61cf`, then 461) and FU-707-03, with case 2 left red with its assertions as the documented defect.
  - **Round 2:** the fix, designed separately (a new registered migration that converts remaining old member locators in own-run folders, and repairs affected installs; and/or a runner rule). It goes to architecture review, and to the founder for the data decision (a migration, its backup, whether a read-only count of the founder's data root is allowed to size it).

### SR-003 — Round 2 designed for review

- **The PM's go:** architecture review and implementation proceed on the ticket branch; the founder decides at merge time. Accepted:
  - (a) a held lock blocks, a FAILED migration does not;
  - (b) the repair with the 677 backup rule;
  - (c) a synthetic late-run check for each of the four audited migrations.
- **Two added requirements:** untouched installs stay byte-identical; the new id comes after every released one.
- **Classification:** Large / High, so the package goes to `/architecture_reviewer`.

### SR-004 — After ARCH-REV-001

- **AR-001 / MP-001:** one live server process per data root is the supported model (desktop 284, Docker one container per volume, the standalone host's own root). At start-up a `RUNNING` record not in this process's `inFlight` is from a gone process, so it resumes at once, in order. There is no new record field. "Waits for the lock" is gone, and the proposal text is aligned.
- **AR-002:** the repair is frozen; HTTP serving is proof only.
- **AR-003:** the owner proof per kind (K1 Team member, K2 461 own run, K3 a 29 Org unit's Team) follows `20261119`'s folder-plus-file rule. The old locator's team id is not authority. Cross-member references are allowed only through a Team tree.
- **AR-004:** the selection rule is stated and applied to the released list. Implementation runs each non-prerequisite pair as a synthetic late run and records fine or repaired (where).
- **AR-005:** the existing summary fields; `SUCCEEDED_WITH_WARNINGS` when unprovable.
- **AR-006:** the hashed scope excludes the DB record and the migration log.
- **Design-case note:** 461's predecessor classification judged a late predecessor by what it *writes*, not by whether it can still *run* on the new shape. It is to be recorded as a design case with this ticket's final result.

### SR-005 — After ARCH-REV-002

- **AR-007 accepted:** under MP-001 the time window decides no supported case and gives the wrong answer where it is still read. `inFlight` becomes the one owner.
- The window, the `staleRunningMs` option and `isCurrentlyRunning`'s time check are removed. A `RUNNING` record without `inFlight` reruns; its recovery action matches `FAILED`'s by execution policy. The runner tests pinned to the window are rewritten or deleted (DESIGN.md rule 11).

### SR-006 — Decisions on IR-002

- **DI-R2-1** is out of this ticket, as an urgent follow-up: four tree and Org predecessors lose their work when FAILED while the sealed `20261111` runs. A fix needs its own design and the founder's word.
- **The Team-route link of a task run moved by `20261017`** may break ordinary upgrades: checked now. If it is not served, K4 is added (folder plus file, as K2).
- `memory/episodic/` is excluded from the byte-identical hash.

### SR-007 — K5 limited to an Org member's delegated runs (after CRR-007)

- **My gap:** I added K5 in a message to the implementation ("the run's own folder") without a design entry, and without saying which runs of their own it covers. It therefore also caught Org agent units, whose Org-route links are current, served and still written by today's app. That would have backed up and rewritten correct user data on every install with Org attachments, against REQ-R2-2, REQ-R2-3 and SR-006's own "if served, not needed".
- **Fix:** K5 applies only where the run's `run_metadata.json` has `delegatedFrom` and no `containedIn`, read with a frozen reader. Units, and runs with missing or unreadable metadata, are never touched. AC-R2-3's fixtures gain an Org unit's current link.
- **Lesson** (for my memory): a repair rule added after review gets its own design entry, and states which owners it must **not** touch, checked against what today's app still writes.
