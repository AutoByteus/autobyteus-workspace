# API/E2E Revision Record
## Revision Index
| ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | code_reviewer, code-review-report.md round 2 | SR-029–031, ARCH-REV-003, IR-001/002, CRR-001/002 | N/A | Fail 55% |
| API-REV-002 | code_reviewer CRR-004 after API-F01 | SR-032–035, ARCH-REV-004–007, IR-003/004, CRR-003/004 | API-REV-001 Fail 55% | Fail 76% |
| API-REV-003 | code_reviewer CRR-006 after API-F02 | SR-035 ARCH-REV-007, IR-005, CRR-005/006 | API-REV-002 Fail 76% | Fail 86% |
| API-REV-004 | code_reviewer CRR-008 after API-F03 | SR-036 ARCH-REV-008, IR-006, CRR-007/008 | API-REV-003 Fail 86% | Blocked 93%, awaiting DEC-044 |
| API-REV-005 | solution_designer DEC-044 bccc8056cf | SR-036 ARCH-REV-008, IR-006, CRR-008 unchanged | API-REV-004 Blocked 93% | Pass 96% for beta scope |
| API-REV-006 | code_reviewer CRR-009 TR-001–004 beb549fa05 | SR-036 ARCH-REV-008, IR-006, CRR-008; test corrections 4f47aebf99 | API-REV-005 Pass 96%, test review Fail | Pass 96% for beta scope, re-review requested |
| API-REV-007 | code_reviewer CRR-011 d700965e0d after DR-001 | SR-036 ARCH-REV-008, IR-007, CRR-010 tests / CRR-011 source | API-REV-006 Pass 96% | Pass 96% beta scope, evidence reuse |

### API-REV-001 — First Key Vault validation
- First execution of part 2; no prior failure to resolve. API-01 reuses selected checks; API-02–04 add and adapt
  C8/C13, owner lifecycle, run selection, refusal and recovery fixtures. See 893692109b; exact paths in execution report.
- On macOS arm64, clean temporary HOME, test-owned DB, scripted providers, real studio and built HTTPS nodes,
  04g,h expose API-F01 (REQ-017, AC-006) in live and historical messages. Recommend Local Fix by implementation,
  subject to failure-origin review. API-05 server and hygiene subset no longer shows IMP-20 excess.
- Coverage investigation, progress log, execution report and evidence/api-e2e updated. Recheck 04h first;
  remaining API-02–05 coverage and 06–08 (fresh desktop, UI, network and live) await rework. No broader result.

### API-REV-002 — C11 recheck and live gates
- API-F01 resolved: 04h unmodified first, 04i owner ERROR, 04m agent and member refusal and missing key,
  04n conversation order. 02c outage, cold start and timer passed. 05g selected gates clean. 07a wide EN
  browser writes and 08a,b,g2 live server/core/Codex passed. Test changes 4aed9e40e5, cf2bda28d2, 08865b1917.
- API-F02: 08h to 08h4 Grok 2.0.25 API-key activation fails at MCP readiness, blocking AC-015.
  Preliminary Requirement Gap (likely prerequisite in Grok integration), for focused failure-origin review.
  No base merge. Post-repository confidence 70%, broader partial 76%; no delivery.
- 08c–f Claude quota: Not Tested, DEC-043 beta only. 08i Google 429: Not Tested; DEC-044 pending.
  No additional real calls to either. Next Round: rerun Grok first; Linux, desktop build, UI matrix,
  network, relay, upgrade and regression remainder in report Cases. Current files: investigation,
  execution coverage report, progress and evidence/api-e2e (logs by ID, 07a screenshot).

### API-REV-003 — Grok intersection resolved; newly exercised MCP consumer fails

- CR-006 / PRE-001: merge 08450c177b includes autobyteus-882; reviewed follow-up 58b7928b5c.
  Reran original live Grok 08h first; 08h-r3 passed on 2.0.25. CLI coverage repair cc3b9c8399;
  08k 50 passed including 1.0.116, 08k2 selector refused. 04o and IMP-31 cover the proxy. 08m3,
  08n2 real Linux Grok and Codex tools. DEC-045 GitHub accepted gap, FU-007. DEC-043 still applies
  to Claude. No unapproved retry; DEC-044 Antigravity awaits the founder.
- First independent outstanding checks: 02d,e LAN and offline, 03e upgrade failure and retry, 04p–r
  simulated peer, Team/Org and sticky C11, 06 fresh package and isolated renderer, 07b–j both
  languages, refusal UI, owner storage and Model Routing. Fixed a stale style locator in 957a5431e0.
  05h–j type checks at baseline, no excess. No production edits. The report lists scope and skips.
- API-F03 (AC-019): dd3105ac9e, 03f ordered MCP E2E 3 passed/1 failed. Next gateway use still
  reports old primary value. 03g separate clients and rediscovery unchanged; new after restart only.
  Preliminary Local Fix, Implementation Engineer, subject to Code Reviewer failure-origin review.
  No passing-test review yet. Recheck 03f first. Post-repository confidence 77%, broader 86%.
- Updated investigation, execution report, progress and case evidence in evidence/api-e2e. See
  API-03f.log, API-03g.log for failure and differential; API-07f.log is storage evidence only.

### API-REV-004 — MCP save lifecycle
- CRR-007 Design Impact → SR-036, ARCH-REV-008, IR-006 31c37f4ffa, CRR-008 17e68a5119.
  Fresh dist; unchanged API-03f first, now 4/4. 03g-r4 all four samples return the replacement;
  03h connected-client MCP configuration works on next use. API-F03 resolved, AC-019 Proven.
  Reused IMP-35/36 for scoped close, failed save, interrupt and late connect. API-F01/F02 stay resolved.
- 988b5fd221 test-only scope import; API-04s 5/5, API-05k server back to baseline, catalog and
  hygiene pass. Evidence in evidence/api-e2e/API-{03f-build,03f-r4,03g-r4,04s,05k}.log. No live calls.
- Repository 84%, final 93%. Blocked after independent work; DEC-044 already requested, no handoff.
  08i Not Tested (429), AC-015 Antigravity and AC-016 Not Proven. Resume with approved real evidence
  or documented acceptance, then rescore. No retry of DEC-043 or DEC-045. See execution report for
  Cases, Acceptance-Criteria Proof, prior-round evidence and the full durable change manifest.

### API-REV-005 — Evidence decision received
- Founder accepted DEC-044 for beta on 2026-12-21. Keep API-08i Not Tested, AC-015 live
  Antigravity Mac/Linux and AC-016 real relayed run Accepted Unverified Risk. FU-008 before stable.
  No further real call; DEC-043/FU-006 and DEC-045/FU-007 unchanged.
- Reused API-04p, 08j and IMP-30/31. Verified actual no-key and relay assertions against the retained
  probe and result. Added API-04p-assertions.log. No product/test delta, no unresolved failure.
- 85% repository, 96% final over the approved scope; broader validation Required, complete for beta.
  Large / High, request proportional review of the 80 distinct durable paths in the execution report.

### API-REV-006 — Test review local fix
- API-REV-005 results retained. CRR-009 TR-001–004: updated the three sign-in saves, Claude
  process and session relay wiring, gated private-home setups and instructions including TESTING.md.
  Commit 4f47aebf99, path manifest in execution report. No product, baseline or accepted-risk change.
- API-09abc2 synthetic setup 4/4 after 09abc module-resolution correction. 09d server at baseline,
  catalog 3665, 09g hygiene green after tracking the installer. 09e web at baseline. 09f clean
  header/syntax and private-home setup audit. See evidence/api-e2e/API-09*.log.
- 85% repository, 96% final over beta scope; broader validation Required, reuse approved evidence.
  No additional live calls or completed journey reruns. DEC-043/044/045 remain Not Tested in the
  affected cases. FU-007 owner clarified at 0dfae4e950. Request review of only these four fixes.

### API-REV-007 — DR-001 base conflict resolved
- API-REV-006 and CRR-010 at 270bf036a7 → 08ec816f3a, 5a3af08238, b711fb347e;
  IR-007 (81c9b3ef8f), CRR-011 (d700965e0d). No unresolved findings. No API test edits.
- API-01r7 compared merge inputs, affected runtime and the 91 durable paths. IMP-39–43
  and API-04p, 08j, 09b, 04e/o/q and MCP evidence still hold; see Cases, Round 7 and
  evidence/api-e2e/API-01r7.log. No repeated suite or live calls. No change to the exceptions.
- 85% repository, 96% final, Pass for beta scope. Broader validation Required, reused.
  Large / High reviewed route: request proportional review of reuse only. Release not performed.
