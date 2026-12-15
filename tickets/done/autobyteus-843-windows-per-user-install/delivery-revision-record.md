# Delivery revisions — autobyteus-843

| Revision | Trigger | Prior | Result | Records |
| --- | --- | --- | --- | --- |
| DR-001 | CRR-004 after API-REV-001 | N/A | Beta.2 released; Design Impact, terminal held | docs-sync-report.md, handoff-summary.md, release-deployment-report.md, release-notes.md |
| DR-002 | SR-006 / CRR-006 after API-REV-002 | DR-001 | Beta.3 published; AC-11 installed, screen residual DEC-9 | docs-sync-report.md, handoff-summary.md, release-deployment-report.md, release-notes.md |

## DR-002 · 2026-12-15

Small / High reviewed, ARCH-REV-006 and CRR-005 Pass, CRR-006 N/A.
Integrated 0c6fd3a63b at 44c3c5f8e5. AC-9/10 prove the desktop fix and
real peer on the isolated build; DEC-6 remains. See the [report](release-deployment-report.md)
for the merge plan, evidence judgement and release record.

Merge 17f2b474d0, beta.3 at 7570ade7f8, all four pipelines and
30 assets verified. DEC-9 accepts only the unobserved released screen.
Installed payload hash matches, AC-10 peer and UI proven, DEC-6 stands.
This supersedes DR-001's Design Impact hold.

## DR-001 · 2026-12-15

Initial Small / High reviewed delivery, ARCH-REV-005, CRR-001/003 Pass,
CRR-004 not applicable. Integrated ed51757be7 at 07472eb516; pre-tag checks
sufficient for installer and AC-8 server cases (DEC-6 residual). See the delivery report for checks,
testing isolation deviation, release decision and final state. Merged fd65cceef6,
tag v1.5.18-beta.2 at 9498dbb4fc; four successful workflows. The founder’s
released desktop still shows Tailscale unavailable. REQ-8 not met; known
issue published. Blocked — Design Impact to Solution Designer, not a
terminal return. Hold cleanup for approved round 2.
