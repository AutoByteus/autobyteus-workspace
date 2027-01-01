# API/E2E Revision Record · autobyteus-162 `application-folder-reinstall`

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, [code-review-report.md](code-review-report.md), round 1 | SR-003, ARCH-REV-002, IR-002, CRR-002 | N/A | Pass / 95% |
| API-REV-002 | code reviewer, [code-review-report.md](code-review-report.md), round 2 (merged tree) | DR-001, IR-003, CRR-003 | Pass / 95% | Pass / 95% |

## Revision Entries

### API-REV-001 — baseline validation of folder reinstall, reload refusal and removal

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (`CRR-002` Pass), round 1
- Triggering finding or case IDs: none
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-003`, `ARCH-REV-002`, `IR-002`, `CRR-002`
- Why this baseline was recorded: first completed API/E2E result, on `df63240059`
- Coverage decisions or durable test paths changed: none; no durable coverage added
- Cases added, changed, removed, or rechecked: baseline `REU-01`–`04`, `REPO-01`–`04`, `API-01`–`06`, `API-09`, `BRW-01`, `REL-01`, all `Pass`. `API-07` and `API-08` dropped at the reality check
- Commands, environment, fixture, or broader-validation delta: see the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log, `follow-ups.md` (FU-004, FU-005)
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: delivery engineer
- Remaining risks, blocked evidence, or untested scope: Linux only; the release job's clean-image smoke step needs Docker; the merged state with `origin/personal` `02fd3a1d79` (one conflict, and a call to a method this branch replaced) is not validated

### API-REV-002 — the tree with `origin/personal` merged

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (`CRR-003` Pass), round 2
- Triggering finding or case IDs: delivery `DR-001` (the base no longer fitted the branch)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `DR-001`, `IR-003`, `CRR-003`
- Why this revision was recorded: the Pass of `API-REV-001` was for `df63240059`; the branch now holds `origin/personal` `02fd3a1d79`, with the terminal install (autobyteus-1028) calling the command this ticket changed
- Coverage decisions or durable test paths changed: none; no durable coverage added
- Cases added, changed, removed, or rechecked: added `REU-05`, `REU-06`, `REPO-05`, `API-10`, `API-11`; rerun `REPO-01`-`04`, `API-02`, `API-03`, `API-06`, `API-09`; `REU-01`-`03` replaced by `REU-05` and `REU-06`; `API-01`, `04`, `05`, `BRW-01`, `REL-01` still hold (reasons in the execution report); `API-12` dropped at the reality check
- Commands, environment, fixture, or broader-validation delta: server suites in four vitest processes, each with its own test database; the real `autobyteus-app install` against a built node as uid 65534

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation ("Round 2"), execution coverage report, progress log, `follow-ups.md` (FU-004 widened, FU-005 fixed by the merge)
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: delivery engineer
- Remaining risks, blocked evidence, or untested scope: Linux only; not run on the merged tree: real Claude and Codex, computers on Docker, the released-build upgrade suites; `origin/personal` is at `1f362658e1`, 20 commits past the merged base, and that tree is not built

