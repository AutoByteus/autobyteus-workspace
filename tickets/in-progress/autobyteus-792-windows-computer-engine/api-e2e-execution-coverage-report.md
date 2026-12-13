# API/E2E execution coverage report — autobyteus-792 Part A

Current assessment: API-REV-002 below. The SR-001 interpretation of AC-A2 was too broad; do not use the earlier result as clearance for d46741823d.

## Round and routing — historical baseline

2026-12-13, API-REV-001, initial after SR-001 / IR-001, no prior failure reroute or base merge. **Small / Low, direct.** Only Part A (former 819). See api-e2e-coverage-investigation.md for authority and inventory, api-e2e-revision-record.md for history.

## Tested builds and environments

- X = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-stamp-read, extensions 9784eb741cf048fd11589029e6c7c284486cfa9d on 43c5911aff. T = tickets/in-progress/autobyteus-792-windows-computer-engine in sibling autobyteus-792-windows-computer-engine, superrepo a357cf33a6. Evidence relative to T/evidence.
- macOS arm64, Node 22.23.1 non-root. IMP commands and versions in log headers. The scripted Lima and Docker binaries are real child processes with test-only state, not a virtualization test. File access, file contents, archive handling, program placement and the package's public lifecycle are real. No published catalog or provider.
- No superrepo product or build changes. Workspace runtime, module graph and web gates are not the extension project's test/build surface. Ticket-record checks only in the superrepo; delivery here is an independent extensions merge, not a merge into personal.

## Cases — repository

| Case | Requirement / mode | Command / directory | Result | Evidence and interpretation |
|---|---|---|---|---|
| IMP-01 | A1/A3, reused prior negative control | X at 43c5911aff + initial tests, node --test --test-name-pattern="792 REQ-" tests/computer-engine.test.mjs | Expected Fail (baseline) | IMP-01-reproduce.log: rm EISDIR instead of explicit refusal, Downloading Lima (1 of 3) on unchanged pins. Not a current failure. |
| IMP-02 | A1…A3, reused entire package on exact candidate | X: node --test --test-concurrency=1 "tests/*.test.mjs" | Pass | IMP-02-package.log: 66 passed, 0 skipped. Tests 3/5/13 setup and rebuild, 6–12 update and recovery, 14–16 both fixes, 17 start. uid 501 exercises mode 000. |
| IMP-03 | A4, reused plus source inspection | X: git diff --check and --numstat 43c5911aff HEAD; node --check both files; count per log | Pass | IMP-03-review.log: 2 files, 587 nonblank, 500 effective vs 490. IMP-02 tests 1/2 for role and layout. |
| IMP-04 | ticket baseline only | superrepo 860e41a744 + staged IR evidence: both Python guards | Pass | IMP-04-ticket.log: licensing and repository artifact hygiene passed. IMP-02 and IMP-04 initial temp rmdir failures followed by verified cleanup per each receipt. |

## Post-repository confidence and broader decision

| Category | Repository | Why / remaining uncertainty |
|---|---:|---|
| Requirements and AC | 95% | All four have matching evidence; independent sequence would confirm recovery. |
| Changed-boundary directness | 95% | Calls the actual server part with real on-disk failures; packed layout inspected but not executed. |
| Integration realism | 90% | Actual commands and archives with scripted VM; test retained disk through the next successful invocation. |
| Environment and fixtures | 95% | Correct OS, Node and non-root permissions; no real machine needed for the pre-command boundary. |
| Failure and lifecycle | 90% | Negative checks stop at rejection; confirm transient fault then retry on the same state. |
| User surface | N/A | No browser or desktop code changed. Exact public status/refusal message is checked in A1. |
| Durable regressions | 95% | Both prior defects reproduced, suite covers the approved rebuild exceptions and marker retry. |

**93.3% (560/6). Broader validation Required:** use A-REC against the packed server part. A user may retry after access returns. Prove no mutation, then same disk and engine-only update with unchanged source archives unavailable. A real guest, desktop or Windows action adds no evidence about the package's read decision and is outside this scope.

## Cases — supplemental

| Case | Requirement / mode | Command / directory | Result | Evidence and interpretation |
|---|---|---|---|---|
| A-REC | A1/A3 recovery; A4 packaged identity | X: env -i PATH=<PATH> node T/evidence/A-REC.mjs | Pass | A-REC.log exit 0. Temporary scripted harness from X/tests/computer-engine.test.mjs before its first test; executed the actual packed module. |
| A-ART | Updated ticket artifacts | superrepo: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | A-ART.log exit 0, staged ticket paths. |

## Acceptance-Criteria Proof — API-REV-001

| ID | Status | What shows it |
|---|---|---|
| AC-A1 | Proven | IMP-02-package.log #14–15 with X/tests/computer-engine.test.mjs:382–422. EISDIR, mode 000, invalid JSON, null, null/array pins and bad/present-null image give identical install and start errors and status ready:false with the reason. No tool calls; disk sentinel and original image survive. A machine list failure still throws separately. A-REC.log: non-root EACCES, zero commands or progress and no partial cleanup, unchanged disk, image, installed CLI and Lima inode/hash. Restoring only permissions returned readiness on the exact same stamp. |
| AC-A2 | Proven | IMP-02 #3, #5 and #13: first setup downloaded all four pins; a missing stamp after interruption, and a 770 pins object without image, each permitted the expected teardown and rebuild. #14 distinguishes invalid records with an image key. |
| AC-A3 | Proven | IMP-02 #16: no fetch for identical pins with absent Lima/CLI archives, then Docker Engine 2 (1 of 1). #6–12 preserve original image, atomic writes and interrupted replacement handling. A-REC.log: all three program archives removed from cache, only engine-2.tgz available at origin. Unchanged install succeeded without downloads; only engine selected before and after a failed boot with a replacing marker. Retry worked with that archive evicted again. Start and stop succeeded, same four identities. |
| AC-A4 | Proven | IMP-03-review.log and diff 43c5911aff..9784eb741c: only the package module and one test file changed. 500 effective lines (587 even including standalone comments) under 600. IMP-02 #1–3, #17 and A-REC: contract 4, same C-2 actions/endpoint, C-D pins and image shape; packed server byte-identical to reviewed source. |

## Final validation confidence

| Category | Repository | Final | Evidence and limit |
|---|---:|---:|---|
| Requirements and AC | 95% | 95% | Explicit refusals, preserved exceptions, selective downloads and scope all proven. This does not recover an already missing file. |
| Changed-boundary directness | 95% | 95% | Tested the shipped module layout and original package lifecycle using local pins; no publication. |
| Integration realism | 90% | 95% | Cross-step recovery used real file modes, child processes, archives and checksums. The VM disk is a sentinel; no guest behavior inferred. |
| Environment and fixtures | 95% | 95% | Non-root Darwin permission enforcement and missing archives at both cache and origin. Hardware I/O errors not induced. |
| Failure and lifecycle | 90% | 95% | Recovered access, repeated only interrupted replacement, restarted the same scripted instance. No stop/delete in the refused operations. |
| User surface | N/A | N/A | Exact text checked at the package boundary; no claim about UI rendering. |
| Durable regressions | 95% | 95% | Direct red/green package tests exercise both changes. Compound retry is a ticket-only diagnostic. |

**93.3% → 95.0% (570/6)**, equally weighted applicable categories. Broader validation **Required, completed** at the packed package boundary. No critical missing proof or evidence decision pending. No real VM or desktop check needed for these package-local rules; no claim about them or Windows.

## Persistence, scope and cleanup

- Current records are directly usable without migration. No compatibility shim: only ENOENT and the explicitly approved pins object lacking image mean set up again. A physically absent record still permits destructive rebuild by design. An unreadable record is not repaired; a retry after the access problem is resolved is safe. Marker semantics and cleanup after a successful operation are unchanged.
- IR-001 changed X/tests/computer-engine.test.mjs. No additional durable tests or production files changed by API/E2E. T/evidence/A-REC.mjs uses the existing scripted harness in a temporary directory, local packer and test files, with no external clients. The probe removed its exact private directory and verified absence. A-ART's private HOME removed from active paths. X clean. No background jobs.
- No new defects. Delivery docs-sync: update X/README.md:69–71 (“no valid stamp”, “every pin”) to distinguish unreadable vs missing/770, and first setup vs selective updates. Scope of the code fix remains two files.

## Historical result — API-REV-001

**API-REV-001, Part A: Pass, 95%. Small / Low. Test review: Not Required — direct low-risk route.** Hand off for separate delivery of the extension fix to extensions main. Linux and 801 need the remote hash. No release, catalog change or publication. Keep the workspace ticket open for Part B.

## API-REV-002 — revised Part A (2026-12-13)

SR-002 / IR-002 after API-REV-001 and DR-001. Small / Low, direct, no base merge. Trigger: Linux SR-014 A1 exposed a gap in the previous rule and proof. Authorities and reuse decisions: api-e2e-coverage-investigation.md, API-REV-002. Same worktrees as above; T at 892fed7158, X at 5b097d97b5347cc5144d03ff65b84545239997be on b6c7c1d558428de8822fea1313fa40e18e2e548c. Evidence relative to T/evidence. Darwin arm64, Node 22.23.1 uid 501. X checks use a clean environment, temporary local files, test archives and scripted commands. The Linux diagnostic is historical evidence only.

### Cases — repository, API-REV-002

| Case | Mode / directory / command | Result | Evidence and interpretation |
|---|---|---|---|
| IMP-05 | Reused, X d46741823d + regression tests: node --test --test-name-pattern="792 REQ-A1: an unreadable" tests/computer-engine.test.mjs | Expected Fail | IMP-05-incomplete.log: missing expected rejection on empty pins. linux-sr014/d46741823d.txt A1 and finding.md identify six destructive paths, not six failures of the corrected build. |
| IMP-08 | Reused, X 5b097d9, same command as IMP-05 | Pass | IMP-08-record.log: parent plus 21/21 subcases, none skipped. #11–16 cover all six reported forms. The actual assertions check all three hooks, bytes, logs, calls, progress and retention. |
| IMP-06 | Reused, X b6c7c1d: node --test tests/computer-engine.test.mjs | Pass | IMP-06-engine.log 29/29, 0 skipped. Use #1–13 and #15–29; #14 replaced by IMP-08. #5 and #13 exercise the two allowed rebuilds. |
| IMP-07 | Reused, X b6c7c1d: git diff --check and --numstat d46741823d HEAD, node --check on both paths, count per receipt; inspected final git diff and git show ac4ed3d:computer-engine/server/index.mjs | Pass | IMP-07-review.log: same 500 effective lines, 586 nonblank. Diff b6c7c1d..5b097d9 is confined to #14. The historical writer used four nested hashes; the current writer still uses three pins plus a separate image. |
| IMP-02 | Reused subset, X 9784eb7, round 1 command | Pass | IMP-02-package.log: other 37 tests only. Since then only README, engine and engine tests changed. This is not a new whole-suite run. |
| IMP-09 | Reused, T c07e30eed5 + staged IMP logs: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | IMP-09-ticket.log, both checks passed before this round's API evidence. |

### Post-repository confidence — API-REV-002

| Category | Score | Basis and gap |
|---|---:|---|
| Requirements and AC | 95% | Negative matrix and both rebuild controls; verify the historical writer's own pin values. |
| Changed-boundary execution | 95% | Real file and public hooks; packing tested separately. |
| Integration realism | 90% | Verify the new reader through the packed module and an actual interrupted write sequence. |
| Environment and fixtures | 95% | Non-root Darwin, scripted clients; no guest needed to reach refusal. |
| Failure and lifecycle | 90% | No loss through refusal shown, not yet through restoration and subsequent retry on this build. |
| User surface | N/A | Package status and error text only, no UI change. |
| Durable regressions | 95% | Negative proof on old code, expanded positive and negative controls at the exact boundary. |

**93.3% (560/6). Broader validation Required:** rerun A-REC using local packExtension, verified module bytes and test pins. Test the six rejected forms before the positive controls, then check recovery including a real marker written by the package. Local archives, private HOME/TMPDIR and one worker. No guest or remote services: the decision precedes a real program call. This replaces the earlier packed proof, not the Linux team's independent checks.

### Cases — supplemental, API-REV-002

| Case | Mode / directory / command | Result | Evidence and interpretation |
|---|---|---|---|
| A-REC | X 5b097d9: env -i PATH=<PATH> node T/evidence/A-REC-r2.mjs | Pass | A-REC-r2.log exit 0: six “refused” lines followed by “complete v4 restored”, “separate ac4ed3d four-hash control”, then the actual failed update marker and “inodes and hashes identical”. A-REC-r2.mjs loads the packed module and scripted helpers. |
| A-ART | T worktree root: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | A-ART-r2.log exit 0: “Licensing is consistent.” and “Repository artifact hygiene check passed.” on staged paths. |

### Acceptance-Criteria Proof — API-REV-002

| ID | Status | What shows it |
|---|---|---|
| AC-A1 | Proven | IMP-08-record.log #1–10 and X/tests/computer-engine.test.mjs #14: injected EIO on this file only, real EACCES, EISDIR, malformed JSON and other invalid shapes. Identical error on install/start and status ready:false; no call, log or transfer; data preserved. A-REC-r2.log “fault” through “restored permission only”: mode 000 preserved record bytes, partial download, disk, image, installed CLI (data/docker) and Lima. IMP-06-engine.log #15 still propagates unrelated list errors. |
| AC-A2 (revised) | Proven | IMP-08 #11–16 and A-REC-r2.log: incomplete v4, interrupted v4, empty pins, wrong fourth key, null image pin and extra pin all gave “Its setup record cannot be read: its content is not a setup record. Nothing was deleted.” across status, start, Update and same-version Install. No commands or cleanup even with all replacement archives available. Bytes and inode/hash checks in A-REC-r2.mjs. IMP-08 #17–21 reject a marker in place of a hash, uppercase, short and array values and an extra outer key. IMP-06 #3/5/13 and separate packed fixture: absence permits setup; ac4ed3d's four nested hashes give not set up, then force-stop/delete, fresh setup and current ready record on Install. No other tested shape permitted clearing. |
| AC-A3 | Proven | IMP-06 #6–12 and #16 plus A-REC-r2.log: unchanged install with all program archives absent fetched nothing. Only engine-2.tgz available upstream. Boot interruption wrote a real engine marker; with its image removed it refused and preserved the machine. Fixture restored the exact marker bytes; retry after archive eviction downloaded Docker Engine 2 (1 of 1) only. Packaged start/stop succeeded, same disk/image/CLI/Lima inodes and hashes. |
| AC-A4 | Proven | X diff d46741823d..5b097d9 confined to computer-engine/server/index.mjs and tests/computer-engine.test.mjs. IMP-07-review.log 500 effective / 586 nonblank, under 600. IMP-06 #1–3, #17 and A-REC-r2.log: contract 4, packed server SHA-256 58aed841c1c30190da5fdee922e54e00ded94c1b45a0c8a622fb8cb5694d5b91 matches source. Same C-2 endpoint/actions and C-D marker and final record. |

### Final validation confidence — API-REV-002

| Category | Repository → final | Basis and residual |
|---|---:|---|
| Requirements and AC | 95% → 95% | Rejected incomplete forms and confirmed both allowed rebuilds. The exception recognizes structure, not the file's origin. |
| Changed-boundary execution | 95% → 95% | Actual packer, package bytes and public hooks. Not a published artifact. |
| Integration realism | 90% → 95% | Real filesystem, permissions, cache, checksums and subprocesses; scripted machine and disk marker, not a guest. |
| Environment and fixtures | 95% → 95% | Correct Darwin architecture and non-root permissions. I/O fault injected, not a hardware test. |
| Failure and lifecycle | 90% → 95% | Repeated refusal on retained state, then restoration and interrupted Update retry through a working start/stop. Not automatic repair. |
| User surface | N/A | Exact package messages tested; no UI behavior changed or inferred. |
| Durable regressions | 95% → 95% | Corrected positive control and all six durable regressions in IR-002. The compound packed journey is evidence only. |

**93.3% → 95% (570/6)**, equally weighted applicable categories. Broader validation **Required, completed**. No critical unproven behavior, accepted gap or user-only step for Part A.

- **Transition:** current records directly usable. Missing (ENOENT) and the precise four-hash 770 shape remain destructive rebuild cases by design. There is no migration or repair. The fixture restoration demonstrates behavior once valid bytes are available; it is not advice to delete or rewrite user data.
- **Scope and cleanup:** IR-002 updated X/tests/computer-engine.test.mjs only for durable coverage; no API/E2E durable test edits. A-REC-r2.mjs is ticket evidence, not a parallel suite. Scratch removal verified in both receipts; no running services. X stayed clean. As in round 1, the workspace holds records only, not a software integration. No workspace runtime, typecheck, graph or fresh-build gate for this independent extension check; no owner data, real VM, Docker, credentials, Windows or publishing used.
- **Delivery:** sync X/README.md:72–75 to require only pins at the top level, and exactly lima, image, engine, cli (all lowercase 64-hex) inside pins for the historical exception. Return the corrected extensions main hash for Linux and 801; the older d46741823d receipt is not clearance. This run does not satisfy Linux's own gates.

## Latest Authoritative Result

**API-REV-002, Part A only: Pass, 95%. Small / Low. Test review: Not Required — direct low-risk route.** All six Linux SR-014 A1 regressions resolved on 5b097d97b5. Deliver separately to extensions main. No catalog, publication or release. Leave this ticket open for Part B.
