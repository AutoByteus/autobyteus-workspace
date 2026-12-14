# API/E2E revision record — autobyteus-792

| Revision ID | Trigger | Related | Prior result | Result |
|---|---|---|---|---|
| API-REV-001 | /implementation_engineer, Part A implementation-handoff.md, round 1 | SR-001 / IR-001, Small / Low, direct | N/A | Pass, 95% |
| API-REV-002 | /implementation_engineer, Part A rework, Linux SR-014 A1 | SR-002 / IR-002, Small / Low, direct | API-REV-001, DR-001 superseded for the rebuild rule | Pass, 95% |
| API-REV-003 | /implementation_engineer, Part A2, Ubuntu network wait | SR-003 / IR-003 / DEC-010, Small / Low, direct | API-REV-002 and DR-002 for Part A | Pass, 95% |
| API-REV-004 | /code_reviewer, first Windows Part B round | IR-006 / CRR-002, Large / High, DEC-022/023 | API-REV-003 Part A2 only, no previous B validation | Fail, 61.0% after DEC-023 (59.0% at earlier checkpoint) |
| API-REV-005 | /code_reviewer, rerun both Windows Part B failures | IR-007 / CRR-003 → CRR-004, Large / High, DEC-022/023 | API-REV-004 Fail (61.0%) | Fail, 67.4%; two prior findings closed, three new |
| API-REV-006 | /code_reviewer, IR-008 after Windows findings | CRR-005 → SR-021 / ARCH-REV-007 / SR-022 → IR-008 / CRR-006, Large / High | API-REV-005 Fail (67.4%) | Fail, 65.0%; new joined archive gate fails before PC rechecks |
| API-REV-007 | /code_reviewer, IR-009 after hosted archive failure | CRR-007/008, Large / High, SR-023/024 evidence decisions | API-REV-006 Fail (65.0%) | Fail, 81.9%; residual guest sessions and false implicit share state |
| API-REV-008 | /code_reviewer, IR-010 after PC findings | CRR-009/010, SR-025, ARCH-REV-008, Large / High | API-REV-007 Fail (81.9%) | Fail, 80.4%; mirrored bind and error-state quit |
| API-REV-009 | /code_reviewer, IR-011 after the CR-15 / CR-16 findings | CRR-011/012, SR-026/027, ARCH-REV-009, DEC-026 (SR-028), Large / High | API-REV-008 Fail (80.4%) | Fail, 81.4%; both prior failures resolved; Restart Server fails after the mirrored switch |
| API-REV-010 | /code_reviewer, IR-012/IR-013 after CR-17…CR-20 | CRR-013/014/015, SR-029/030, ARCH-REV-011, Large / High | API-REV-009 Fail (81.4%) | Pass, 95.4%; both prior failures resolved on the PC |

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

## API-REV-007 — Part B, corrected joined archive and real PC (2026-12-13)

CRR-007 → IR-009 7d064d3609 → CRR-008 Pass 05604f6fe0. No merge; Delivery receipt 8447871238 and SR-023/024 decisions 7f8e88e69c and 6aaeeb155c are records only. B-REUSE and corrected Desktop 49128267056 first: F-792-B14-CI resolved. Server Docker 49128269929 passed; SDK retained. Verified matched Windows 16682561634 and WSL 16682292622; B-PC first start, isolated screen and active control, missing-entry card, shares and Restart, normal and 605 s idle held exits 0. F-792-B14, F-792-DS10 and the original F-792-B6 exit fault resolved. Files, native picker, upload, PC network, pairing and mDNS executed. DEC-024/025 accept other evidence and assign the remaining coexistence checks to FU-792-12. Earlier beta/stable and 800 gates stand.

64.1% repository → 81.9% final, Broader Required and executed, **Fail**. B-PC-007-cold, quit and idle reproduce F-792-B6-residual (preliminary implementation Local Fix): the server exits cleanly but WSL and residual session processes persist. B-PC-007-link shows F-792-B3-display (preliminary Design Impact): link refusal safe, failed folder still shown as always shared. Assess ~146 s WSL-wide mirrored transition separately; not a failed later reopening. See report Cases and Acceptance-Criteria Proof. Recheck failures first after origin review. Scoped cleanup complete, no credentials retained, no app installation or release. No durable test changes this round; retain API-REV-004's six paths for proportional review after a pass. Focused failure-origin review requested, no delivery.

## API-REV-008 — Part B, corrected quit and share state, mirrored transition (2026-12-13)

CRR-009 → SR-025 / ARCH-REV-008 → IR-010 f5e0ffba17 → CRR-010 c1d87651fd. Large / High, reviewed; merge d510c48fcd brought tickets only. B-REUSE-008 and fresh Desktop 49138647100 / Server Docker 49138649896, receipt de28581e84, SDK unchanged. Matched Windows 16686579720 + WSL 16686623106. Both prior defects resolved on the PC: healthy quits reach Stopped even after Restart, 605 s idle or active browser use; actual mount failure reports Missing and Restart restores the folder. Both links and original content preserved.

77.6% repository → 80.4% final. Broader Required and executed. **Fail**: B-NET F-792-B15-bind (AC-B15/B5; Unclear): EADDRINUSE on confirmed restart into mirrored, offered retry and fresh launch. After Windows TCP entries cleared, same profile opened in 8.695 s. F-792-B6-error (AC-B6; preliminary implementation Local Fix): quit after child failure leaves the desktop running, reproduced twice on Windows and isolated as an omitted stop request by a temporary Electron differential. No changes to durable tests this round. See API-REV-008 Cases, Findings and Acceptance-Criteria Proof. Exact teardown and NAT restoration verified. Prior DEC-022…025 decisions, future gates and six test paths remain. Request focused failure-origin review; recheck both failures first after correction. No delivery.

## API-REV-009 — Part B, mirrored transition and quit after failed start rechecked (2026-12-13)

IR-011 5f2444b299 → CRR-012 110d5077873a03486ddc71da9f6c64a73399a9c6, Large / High, reviewed; no merge. Desktop 49147711947 and Server Docker 49147715603 (build_only) through Delivery, SDK unchanged. AC-B11 extended at the user's request (Mac build and launch, Linux startup checks, starter in the archive and Docker-mode boot; DEC-026 accepts `entrypoint.sh` in a container as Not Tested).

Prior failures: F-792-B15-bind resolved (the switch reaches a healthy node), F-792-B6-error resolved (quit from the failed screen, also after a post-health server death, stops the Linux without force).

80.6% repository → 81.4% final. **Fail**: F-792-B5-restart (AC-B5; preliminary Design Impact): after the NAT → mirrored switch, Restart Server ends on "Backend port 42817 is in use" 5 of 5, from the desktop's own Windows-side check; the refusal lasts while the WSL VM stays up, and a Linux listener is still reachable then. F-792-B15-ws (AC-B15, DS-B12; preliminary Design Impact): `closeAllConnections` leaves WebSockets open, so the switch takes about 2 minutes. No durable test changed. PC test resources removed; four original distributions Stopped, no setting or rule left. See the API-REV-009 Cases, Findings and Acceptance-Criteria Proof.

## API-REV-010 — Part B, Windows port check and waiting note (2026-12-14)

IR-012 and IR-013 → CRR-015 ab74281aebd4dc53683c52a84272fba3e3a69165, Large / High, reviewed; no merge. Desktop 49205296751 and Server Docker 49205299916 (build_only) through Delivery. Rerun delta: whole starter and Electron suites, server and web runs of the six earlier test changes, new artifacts, Mac shell with a port conflict added, and on the PC two isolated setups: a Windows program on 42817 (first install, later opening, NAT and mirrored), WSL's relay, slow start, the switch, restarts, a failed start, reopens, restore and cleanup.

Prior failures: F-792-B5-restart resolved (Restart Server after the switch 3 of 3; was 0 of 5). F-792-B15-ws resolved as CR-18 decided (the wait stays, announced, inside 300 s).

72.0% repository → 95.4% final. **Pass**, no failing case. Observations O-1…O-4 (wording of the shared guidance on Windows; the wait after a foreign program releases the port; Windows refusing that program the port while the VM is up; SO_REUSEPORT no help). B2 and B10 remain accepted unverified (DEC-023(c)). No durable test changed this round; proportional review requested for the six earlier ones. PC test resources removed; four original distributions Stopped, no setting or rule left. See the API-REV-010 Cases, Findings and Acceptance-Criteria Proof.

## API-REV-011 — Part B, IR-014 port guidance and the base merge (2026-12-14)

IR-014 → CRR-017 7def4fb3e076423f508339ddf4027e77e07a75ec (last source commit 01057df23e), base merge 17e97c25ce (base 2102e534b9), Large / High, reviewed. Desktop 49225904656 and Server Docker 49225908790 (build_only) through Delivery (DEL-B-CI-r8.md). Rerun delta: the gated private-network E2E with PN-08/PN-10, new CI builds and artifacts, the shipped Windows renderer for the new guidance in en and zh-CN, the merged Mac app. Implementation's whole web and Electron runs and API-REV-010's PC cases reused. The Windows PC was not used (DEC-029/030).

87.7% repository → 95.1% final. **Pass**, no failing case. O-1 of API-REV-010 resolved. No durable test changed; the CRR-016 test review stands. Limit: the new sentence was not seen inside the installed app on Windows. See the API-REV-011 Cases, Findings and Acceptance-Criteria Proof.

## API-REV-012 — Linux run on a real Linux system (2026-12-14)

User request after API-REV-011; Delivery holds v1.5.17-beta.2 on it. Ubuntu 24.04 arm64 VM on the Mac: the CI AppImage journey, the upgrade from v1.5.17-beta.1, and the public Docker launcher with the new server image. **Pass, 95.0%**, no failure from the ticket. Corrects API-REV-011's "all platforms build and start". Not run: x64 Linux, the GNOME desktop, the dialog's managed-install path (code unchanged). No durable test changed.
