# API/E2E revision record — autobyteus-792

| Revision ID | Trigger | Related | Prior result | Result |
|---|---|---|---|---|
| API-REV-001 | /implementation_engineer, Part A implementation-handoff.md, round 1 | SR-001 / IR-001, Small / Low, direct | N/A | Pass, 95% |
| API-REV-002 | /implementation_engineer, Part A rework, Linux SR-014 A1 | SR-002 / IR-002, Small / Low, direct | API-REV-001, DR-001 superseded for the rebuild rule | Pass, 95% |
| API-REV-003 | /implementation_engineer, Part A2, Ubuntu network wait | SR-003 / IR-003 / DEC-010, Small / Low, direct | API-REV-002 and DR-002 for Part A | Pass, 95% |
| API-REV-004 | /code_reviewer, first Windows Part B round | IR-006 / CRR-002, Large / High, DEC-022/023 | API-REV-003 Part A2 only, no previous B validation | Fail, 61.0% after DEC-023 (59.0% at earlier checkpoint) |
| API-REV-005 | /code_reviewer, rerun both Windows Part B failures | IR-007 / CRR-003 → CRR-004, Large / High, DEC-022/023 | API-REV-004 Fail (61.0%) | Fail, 67.4%; two prior findings closed, three new |
| API-REV-006 | /code_reviewer, IR-008 after Windows findings | CRR-005 → SR-021 / ARCH-REV-007 / SR-022 → IR-008 / CRR-006, Large / High | API-REV-005 Fail (67.4%) | Fail, 65.0%; new joined archive gate fails before PC rechecks |

## API-REV-001 — preserve setup data on read errors (Part A only)

- Initial baseline, former 819. Reviewed the approved Part A requirements, design and self-review at a357cf33a6; validated extensions 9784eb741c on 43c5911aff. No prior failure reroute; IMP-01 is a baseline negative control, not an open finding.
- Reused IMP-02 (66/66), IMP-03 and the implementation evidence. No new durable path. Added A-REC only as ticket evidence: executed the actual packed module with test pins and scripted tools. A permission failure, access restoration and interrupted selective update converged on the same simulated disk. A-ART for staged ticket paths passed.
- Canonical records: api-e2e-coverage-investigation.md, api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof AC-A1…A4) and api-e2e-test-progress.md. 93.3% repository → 95% final; no blocked proof. Test review Not Required — direct low-risk route.
- Delivery Engineer: separate extensions main merge and remote hash first; README wording needs sync. No Windows, catalog or release action. Part B remains open and unvalidated.

## API-REV-002 — narrow the destructive rebuild exception (Part A only)

- Trigger: Linux SR-014 A1 after DR-001 at d46741823d. SR-001 and API-REV-001 mistook absence of a top-level image for sufficient evidence of 770. SR-002 corrected REQ-A1 and AC-A2. Validated IR-002 b6c7c1d plus test expansion 5b097d9 on the landed base, superrepo records at 892fed7158. No merge or independent review selected.
- First checked IMP-05 vs IMP-08 #11–16. All six destructive cases now refuse without mutation. Reused IMP-06 except #14, IMP-07, IMP-02's unaffected 37 and IMP-09. Repeated A-REC because the reader changed: packed refusals, historical four-hash rebuild, access restoration and a real interruption marker before selective retry. A-ART passed. No additional durable edits.
- See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md, API-REV-002 Cases and Acceptance-Criteria Proof. All four proven. 93.3% repository → 95% final. Broader validation Required, completed. Pass; Not Required — direct low-risk route for test review.
- Delivery to extensions main separately, README sync and corrected remote hash needed by Linux and 801. No Windows, catalog or release; keep Part B open.

## API-REV-003 — Ubuntu network wait (Part A2 only)

- Trigger: SR-003 / IR-003 after the Linux team's two failed boots and DR-002's 331725ecd9 Part A landing. Independent reviews not selected; no base merge. Tested X 8b1482dc2be817ffb62d5efb911100964f44d036. No change to prior record policy. DEC-010 permitted running above load 20 with load recorded; no waiver.
- Reused IMP-10–14 and unaffected IMP-02 subset. A-PINS verified 5 archives. First shell preflight corrected before Node. A-BOOT first install passed, then the probe assumed the scripted disk name; it failed before Update and removed the VM. With DEC-010 clarification, replaced only the fixture and corrected the observer per SKL-11. The fresh complete pair passed: 15.2278 s and 6.1062 s with distinct serial and guest receipts, same disk. A-ART passed. No product failure; no inference about the cause of SKL-11.
- See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md, API-REV-003 Cases and Acceptance-Criteria Proof. AC-A5 proven, A1–A4 stand. Repository 72.5% → final 95%, broader validation Required, completed. Pass; test review Not Required — direct low-risk route.
- Delivery: independent extensions main integration before Linux rebase / 801. No Windows, release, catalog, personal merge or ticket archive. Part B open.

## API-REV-004 — Windows Part B, local and authorized validation (2026-12-13)

CRR-002 Pass, reviewed code through 2be8978256, records 2f95912384 on base 0c5c22e231; no base refresh. New focused coverage through 1d47f58ce8; six paths and execution receipts in the Part B report. Scripted WSL tests, fresh Mac desktop and SDK jobs, packaged launch, devkit, HTTP/WebSocket, two-server network and browser journeys. Repaired the stale network assertion and, separately by Solution Designer direction, PN-08 on both trees' obsolete query (baseline fix f8e930896d on this branch, ordered file 10/10). Setup issues resolved by supplying the frontend SDK, preserving pairing order and warming the Nuxt optimizer; no baseline or error exemption. No open local failure. Post-repository 56.4%, broader Required, local checkpoint 59.0% Blocked. DEC-022 defines partial substitutions and future gates. No handoff at that checkpoint; DEC-023 awaited. Keep Part B open; test review follows a Pass.

DEC-023 continuation of the same round (SR-020 ae327b1f13, no new implementation). Delivery dispatched the three CI surfaces at that exact commit, no publication. Server and SDK green; independently observed by API/E2E and Delivery on both Linux CPUs, the strict workflow drift check was red on this tree and green on base. Added its portable pre-CI rule in TESTING.md 29c4a1db2d; no trust update. The independent Windows and archive jobs passed; verified both artifacts. WSL-on first launch and the retry failed under the limited interactive profile on D: before import. Original WslArchive fresh, partial and complete probes: Windows 0/3 EPERM ftruncate; same bytes Mac 3/3. App exited 0; exact task and root removed; no distribution or networking change. B-NET and post-import proofs Next Round. B2/B10 Accepted Unverified Risk for beta (DEC-023c / FU-792-11); DEC-022/023 future gates stand. No delivery. Final 61.0%, Fail; F-792-B1 preliminary Local Fix for implementation. F-792-B11 Design Impact: Solution Designer identified and corrected the omission in B.5 at 9e3edd79c7 before handoff; workflow trust entry and explicit non-signing review remain due. No change to executable inputs or prior failure evidence. Targeted failure-origin review requested. See the continuation Cases, Acceptance-Criteria Proof and logs in evidence/. Rerun both failures first, then the newly reachable Windows cases.

## API-REV-005 — Windows Part B, IR-007 recheck (2026-12-13)

CRR-003 failure-origin review, then IR-007 246ab8bf94 and 65dccd40ae, CRR-004 Pass at ace5b3d1dd. No merge; 0b3317931a is Delivery's CI receipt only. F-792-B1 and F-792-B11 resolved first: IMP-80–87, Desktop 49116622140 all six builds and both Linux suites, verified new Windows/WSL pair, real unelevated transfer, import and Running. Previous SDK, server and unchanged local work stand. No API/E2E durable changes this round; retain the six paths from API-REV-004 for review after Pass.

67.6% repository → 67.4% final. Broader Required. Fail: F-792-B14 unexpected desktop services (Design Impact); F-792-B6 forced stop and server exit 1 (Unclear); F-792-DS10 absent engine state and own row (Design Impact). Preliminary classifications only. Closed the isolated window, verified the fallback stop and removed the exact test registration, disk, task and directory. No mirroring, sign-in or firewall change. See the investigation and execution report, API-REV-005 Cases and Acceptance-Criteria Proof, for evidence, remaining gates and rerun scope. Request focused failure-origin review; no delivery. Next Round: recheck the failures first on a corrected guest before continuing desktop and network work. DEC-022/023 unchanged.

## API-REV-006 — Part B, new archive gate and Windows rechecks (2026-12-13)

CRR-005 identified CR-8 Local Fix and CR-9/10 Design Impact. SR-021 / ARCH-REV-007 and SR-022, IR-008 through 7f7b6d3d8d, CRR-006 Pass at cee95ba020. Merge 298d58fe27 brought 1.5.16 metadata, no logic intersection. Rechecked affected evidence first (B-REUSE-006.log): PID guards discriminate, exact allowlist regression passes and absent-entry UI matrix covers both platforms. No live clearance of F-792-B6, F-792-B14 or F-792-DS10 inferred.

65.6% repository → 65.0% final. Broader Required. Fail, F-792-B14-CI: Desktop 49124166445 job 151112487998 aborted while opening Chromium after desktop readiness. No post-open listener proof, no WSL artifact. Local fresh source attempt documented in B-CI-006-local.log: Linux launcher absent here; no local Docker use. Added the general archive-layer pre-merge requirement to TESTING.md in f7edbbcc89. No API/E2E executable test edit this round; retain prior six paths for proportional review only after Pass. Server Docker 49124169120 green; SDK reused. See execution report, API-REV-006 Cases and Acceptance-Criteria Proof. PC preflight only; no launch, task, transfer or network changes. Mac staging and clone removed. No release.

Focused failure-origin review requested (preliminary implementation Local Fix). Need a successful new signed-off tree's real archive gate before any Windows run. Recheck all three prior findings on the resulting matched pair before remaining B-PC and B-NET. DEC-022/023 and FU-792-11 unchanged.
