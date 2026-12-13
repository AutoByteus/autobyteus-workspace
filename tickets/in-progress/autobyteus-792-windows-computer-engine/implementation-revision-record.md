# Implementation revision record — autobyteus-792

## Revision index

| ID | Trigger / round | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, implementation-handoff-request.md, Part A round 1 | N/A | Initial Baseline, Small / Low | SR-001 | Ready for direct API/E2E |
| IR-002 | Solution Designer, SR-002 after DR-001 | Linux SR-014 A1 | Design Impact resolved, Small / Low | SR-002, prior API-REV-001 / DR-001 | Ready for direct API/E2E |
| IR-003 | Solution Designer, Part A2 SR-003 | Ubuntu 26.04 NIC wait, no formal ID | Initial Part A2, Small / Low | SR-003, prior API-REV-002 / DR-002 | Ready for direct API/E2E |

## IR-001 — Protect the machine on a failed setup-record read

- Trigger: Solution Designer's Part A handoff at d70355bb15, incorporating former 819. Prior result and triggering findings: N/A. ARCH-REV, CRR, API-REV and DR: N/A.
- UC-A1…A3 / REQ-A1…A2: extensions 9784eb741cf048fd11589029e6c7c284486cfa9d on 43c5911aff. In computer-engine/server/index.mjs, separate missing/770 from unreadable, preserve the reason across install, status and start, and use changed programs for downloads and replacement. Updated tests/computer-engine.test.mjs.
- IMP-01 reproduced both defects; IMP-02 passed 66/66; IMP-03 syntax, scope and size passed; IMP-04 ticket licensing and hygiene passed. Evidence and limits in implementation-handoff.md. No live VM, app or Windows testing.
- Current result: implementation checked, ready for direct API/E2E. No merge or publication; delivery must land Part A independently of Part B.

## IR-002 — Only the genuine 770 shape may trigger rebuild

- Trigger: Solution Designer SR-002 (`solution-revision-record.md` and `design-spec.md` at 205ad52072, Linux SR-014 A1 in `evidence/linux-sr014/finding.md`). Prior result IR-001 / SR-001, API-REV-001 Pass, DR-001 completed on d46741823d. ARCH-REV and CRR N/A.
- Design Impact resolved, UC-A1/A3, REQ-A1, AC-A2. In extensions b6c7c1d, `computer-engine/server/index.mjs` no longer treats any pins object without image as 770. Require exact outer and nested keys and four lowercase SHA-256 strings. Expanded `tests/computer-engine.test.mjs` further at 5b097d9 to assert all six Linux regressions and refusal controls with unchanged bytes, no VM calls or downloads.
- IMP-05 failed as expected before the fix. IMP-06 passed 29 engine tests; IMP-07 passed size and syntax; IMP-08 passed 21 named refusal subtests plus parent after the test-only delta; IMP-09 ticket checks passed. See implementation-handoff.md for reuse, limits and evidence.
- Ready for direct API/E2E, Small / Low confirmed. No live VM, Windows, merge or publication. Linux and 801 need a new extensions main hash from delivery.

## IR-003 — Boot network parameter (Part A2)

- Trigger: Solution Designer's SR-003 at cee2b8e387 (`design-spec.md` Part A2), following two failed Linux first boots. No formal finding ID. Prior IR-002 / API-REV-002 / DR-002 delivered at 331725ecd9. ARCH-REV and CRR N/A.
- REQ-A3 / AC-A5: extensions 8b1482dc2be817ffb62d5efb911100964f44d036, `computer-engine/server/index.mjs` vmYaml sets Lima's internal_netplanOptional string. Preserved containerd booleans in a flow mapping. `tests/computer-engine.test.mjs` checks both YAML paths with optional TEST_LIMACTL validation.
- IMP-10 red on original, IMP-11 both valid with pinned Lima 2.3.1, IMP-12 51 engine checks passed, IMP-13 size and syntax, IMP-14 ticket hygiene. See implementation-handoff.md. No Linux-specific change.
- Small / Low confirmed, ready for direct API/E2E. Real Mac first and update boot times and serial logs remain mandatory under DEC-040. No VM started at this stage, no merge or release.
