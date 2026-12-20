# API/E2E Revision Record
## Revision Index
| ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | code_reviewer, code-review-report.md round 2 | SR-029–031, ARCH-REV-003, IR-001/002, CRR-001/002 | N/A | Fail 55% |
| API-REV-002 | code_reviewer CRR-004 after API-F01 | SR-032–035, ARCH-REV-004–007, IR-003/004, CRR-003/004 | API-REV-001 Fail 55% | Fail 76% |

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
