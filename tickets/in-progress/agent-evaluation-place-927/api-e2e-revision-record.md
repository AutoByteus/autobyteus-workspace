# API/E2E Revision Record

autobyteus-927. API-REV-001 to 003: part 1, the tools `start_evaluation_instance` and `stop_evaluation_instance`.
API-REV-004 and 005: part 3, the page Agent Builder.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code review / `code-review-report.md` / round 1 | SR-047, SR-049, SR-050, ARCH-REV-003, IR-001, CRR-001 | N/A | Fail / 91% |
| API-REV-002 | Code review / `code-review-report.md` / round 3 | SR-054, ARCH-REV-006, IR-002, IR-003, CRR-002, CRR-003 | Fail / 91% | Pass / 96% |
| API-REV-003 | Solution Designer / `handoff-windows-pc-check.md` / round 3 | SR-060 to SR-063 (DEC-038, DEC-044, DEC-045; DEC-046 withdrawn) | Pass / 96% | Pass / 96% |
| API-REV-004 | Code review / `code-review-report.md` (CRR-006) / round 4 | SR-087, SR-088, ARCH-REV-008, IR-004, IR-005, CRR-006 | N/A for part 3 | Fail / 91% |
| API-REV-005 | Code review / `code-review-report.md` (CRR-008), then Solution Designer (merge, SR-090) / round 5 | SR-089, SR-090, IR-006, CRR-007, CRR-008 | Fail / 91% | Pass / 95% |

## Revision Entries

### API-REV-001 — first validation of the two tools

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1 (Pass, 9.9/10).
- Triggering finding or case IDs: AC-012, AC-013, AC-023, AC-025; the reviewer's seven untested areas.
- Related upstream revision IDs: SR-047, SR-049, SR-050 (DEC-037, DEC-038), ARCH-REV-003, IR-001, CRR-001.
- Why this was recorded: baseline.
- Coverage decisions or durable test paths changed: added
  `autobyteus-server-ts/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` (DUR-01, 4 tests) and
  its folder to the `evaluation-instances` group in `TEST-CATALOG.md`. No test updated or removed.
- Cases added, changed, removed, or rechecked: API-01 to API-22 and DUR-01; API-21 and API-22 added during the run.
- Commands, environment, fixture, or broader-validation delta: built server, built desktop app, arm64 Linux release
  image and WSL layer image; real Claude, Antigravity and Grok sign-ins; invented keys.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution coverage report, test progress log, `follow-ups.md`
  (FU-004).
- Prior result and confidence: `N/A`.
- Current result and confidence: `Fail`, 91%.
- New or remaining failure IDs: API-22 (AC-012): a tested Grok agent's long command output stays in the user's home.
- Recommended owner: Solution Designer (`Design Impact`, preliminary).
- Remaining risks, blocked evidence, or untested scope: a real provider accepting a copied key (DEC-037); Windows app,
  WSL kernel, x64 (DEC-038); a second signed-in Grok or added Claude account (only the user can check); the pre-existing
  force-quit limit (FU-004); CR-001, CR-002, CR-003 open.

### API-REV-002 — the removal that deletes nothing in the runtimes' folders

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 3 (CRR-003, Pass, 10/10).
- Triggering finding or case IDs: AC-012 changed (DEC-040), AC-013 names a limit (DEC-039), CR-001; the reviewer's three
  untested points.
- Related upstream revision IDs: SR-054, ARCH-REV-006, IR-002, IR-003, CRR-002, CRR-003.
- Why this was recorded: validation of the changed source (`556e7b04d2`).
- Coverage decisions or durable test paths changed: `evaluation-instance-lifecycle.e2e.test.ts` gains EVI-5 (API-24; 5
  tests now). Probes: `long-output.mjs` became `chats-stay.mjs`; `team-and-chats.mjs` removed; three probes expect the
  chats to stay; removal checks look at the whole process tree; `codex-snapshot-control.mjs` added.
- Cases added, changed, removed, or rechecked: added API-23 to API-26; removed API-22 (its expectation was dropped by
  DEC-040); rerun API-04, API-07, API-10, API-13, API-14, API-15, API-17, API-21, DUR-01/API-19; the rest reused with the
  reason in the report's Cases.
- Commands, environment, fixture, or broader-validation delta: desktop app and Linux release image rebuilt from the new
  source; kill of the app's server with real vendor runtimes, on macOS and in the Linux container, new.

#### Prior Failure Resolution

| Failure | Prior Result | Now | Evidence |
| --- | --- | --- | --- |
| API-22 (AC-012): Grok's long command output stayed in the user's home | Fail | No longer a failure: the requirement changed (DEC-040), the outputs and chats are meant to stay; API-23 passes | `evidence/R2-API-23-25-chats-stay-after-stop-and-kill.log` |

- Canonical artifacts and sections updated: investigation (section "Round 2"), execution coverage report, test progress
  log.
- Prior result and confidence: `Fail`, 91%.
- Current result and confidence: `Pass`, 96%.
- New or remaining failure IDs: none.
- Recommended owner: none; code reviewer for the test-code review.
- Remaining risks, blocked evidence, or untested scope: a real provider accepting a copied key (DEC-037); Windows app,
  WSL kernel, x64 (DEC-038); a second signed-in Grok or added Claude account (only the user can check); the pre-existing
  force-quit limit (DEC-039, FU-004).

### API-REV-003 — the released build on Windows

- Triggering role, report path, and round: Solution Designer, `handoff-windows-pc-check.md` (evidence decision), round 3.
- Triggering finding or case IDs: AC-025 on Windows, with AC-012 and AC-013 as far as they concern start, one run, stop
  and a quit.
- Related upstream revision IDs: SR-060 to SR-063; release `v1.5.22-beta.9`.
- Why this was recorded: the Windows evidence DEC-038 made a condition of part 2.
- Coverage decisions or durable test paths changed: none. The script and workflow of the throwaway branch are kept in
  `evidence/R3-test-branch-d6b26c3/`.
- Cases added, changed, removed, or rechecked: added API-27 to API-32. No earlier case rerun.
- Commands, environment, fixture, or broader-validation delta: GitHub-hosted `windows-2025` in place of a Windows PC
  (DEC-045); published installer; stand-in model. Correction to earlier notes: WSL 2 does run on hosted Windows runners.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation (section "Round 3"), execution coverage report, test progress
  log, `follow-ups.md` (FU-009).
- Prior result and confidence: `Pass`, 96%.
- Current result and confidence: `Pass`, 96%.
- New or remaining failure IDs: none.
- Recommended owner: none.
- Remaining risks, blocked evidence, or untested scope: Windows 11 Home and a signed-in person's session (DEC-045); on
  Windows, vendor runtimes with a real sign-in, an upgraded installation, the first WSL setup's permission prompts and
  restart, a force quit; a real provider accepting a copied key (DEC-037); a second signed-in Grok or added Claude
  account (only the user can check); the force-quit limit (DEC-039, FU-004).

### API-REV-004 — first validation of part 3, the page Agent Builder

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, source review of part 3 passes
  (CRR-006), round 4.
- Triggering finding or case IDs: AC-004, AC-006, AC-009, AC-010, AC-018, a first send without a key, and a Team builder
  on two runtimes, all named as untried.
- Related upstream revision IDs: DEC-064, DEC-065, SR-087, SR-088, ARCH-REV-008, IR-004, IR-005, CRR-006.
- Why this was recorded: baseline for part 3.
- Coverage decisions or durable test paths changed: added
  `autobyteus-server-ts/tests/e2e/agent-builder/agent-builder-runs-built-server.e2e.test.ts` (AB-E2E-001 to 005),
  `autobyteus-web/tests/e2e/agent-builder/agent-builder-page-probe.mjs` (ABP-001 to 008), the script
  `test:e2e:agent-builder`, and both folders in the group `agent-builder` of `TEST-CATALOG.md`.
- Cases added, changed, removed, or rechecked: R4-01 to R4-15 and R4-R1; R4-15 added during the run.
- Commands, environment, fixture, or broader-validation delta: built desktop app with the real package and a real
  builder; the same app without developer tools; released 1.5.23 on the same data folder.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation (section "Round 4"), execution coverage report (round 4 first,
  earlier rounds below), test progress log, `follow-ups.md` (FU-017, FU-018).
- Prior result and confidence: none for part 3.
- Current result and confidence: `Fail`, 91%.
- New or remaining failure IDs: F-1 (R4-15), with R4-05 and R4-06 waiting for its fix. AC-006 not proven in part (OB-3).
- Recommended owner: implementation engineer (`Local Fix`); failure-origin review first.
- Remaining risks, blocked evidence, or untested scope: Windows, Linux, a computer that never had developer tools, a
  signed build; after the merge with autobyteus-1050, one real evaluation from the page and two at once with a full node.
- Cleanup: instances stopped, the test chats in the Claude and Codex folders removed, the disposable folder deleted
  after the commit.

### API-REV-005 — the fix of F-1, on the code merged with the newest personal

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, source review passes again (CRR-008),
  round 5; paused for a rebase at the user's word, resumed by the Solution Designer on the merged code.
- Triggering finding or case IDs: F-1 (CR-006); R4-15, R4-06, R4-05; the two meeting points with autobyteus-1050.
- Related upstream revision IDs: DEC-066, SR-089, SR-090, IR-006, CRR-007, CRR-008.
- Why this was recorded: completed result of round 5.
- Coverage decisions or durable test paths changed: none; no test code changed since `5ccd9b7c6b`.
- Cases added, changed, removed, or rechecked: rechecked R4-01, R4-04, R4-05, R4-06, R4-15; added R5-01 (Linux), R5-02 (one
  evaluation from the page, sandboxed), R5-03 (full node, two conversations), R5-04 (incoming phone cases).
- Commands, environment, fixture, or broader-validation delta: all on `bd54d4d0b7` (0 behind `origin/personal`): fresh
  desktop build, built app with real builders, a Linux container.

#### Prior Failure Resolution

| Failure | Resolution | Evidence |
| --- | --- | --- |
| F-1: the app did not start on the development server (R4-15, R4-06) | Resolved by `27b9c9fb92`: five routes load, send-delivery SDD-10 passes, the page probe passes 8/8 without a patch | `R4-15-round5-merged-dev-server.log`, `R4-06-round5-merged-page-probe.log` |
| AC-006 not proven in part (OB-3) | `Requirement Gap` (CRR-007); decided by the user: accepted as open for this beta (DEC-066, FU-020) | `requirements-doc.md`, DEC-066 |

- Canonical artifacts and sections updated: investigation (sections "Round 5" and "Round 5 resumed"), execution coverage
  report, test progress log, `follow-ups.md` (FU-018: U03 passes on the merged code).
- Prior result and confidence: `Fail`, 91%.
- Current result and confidence: `Pass`, 95%.
- New or remaining failure IDs: none. Five outdated live probe steps remain (FU-018), and the stale dock probe (FU-017).
- Recommended owner: none; test-code review next.
- Remaining risks, blocked evidence, or untested scope: Windows; a computer that never had developer tools; a signed and
  notarized build.
- My own mistakes this round, with no effect on the result: the first try of R5-03 was mistimed and repeated; two image
  downloads hung in Docker's login helper before I used an empty Docker configuration.
- Cleanup: instance stopped, evaluation instances gone, the runs' Claude chats removed, Linux container and image removed,
  the disposable folder deleted after the commit.
