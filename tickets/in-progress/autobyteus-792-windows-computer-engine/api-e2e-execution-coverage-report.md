# API/E2E execution coverage report — autobyteus-792 Part A

## Round and routing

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

## Latest Authoritative Result

**API-REV-001, Part A: Pass, 95%. Small / Low. Test review: Not Required — direct low-risk route.** Hand off for separate delivery of the extension fix to extensions main. Linux and 801 need the remote hash. No release, catalog change or publication. Keep the workspace ticket open for Part B.
