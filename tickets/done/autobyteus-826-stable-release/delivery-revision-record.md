# Delivery revisions — stable v1.5.16

| Revision | Trigger | Prior result | Current result | Canonical records |
|---|---|---|---|---|
| DR-001 | Release Requested | N/A | Preparation; pending startup checks and smoke | release-request.md, task-autobyteus-826.md, release-deployment-report.md, upgrade-test-report.md, release-notes.md |

## DR-001 — Stable from beta.11 with the merged Apollo binding change

No software ticket or independent design/code review. Reused the initial beta and integrated Apollo evidence. Additional targeted web checks, two migration suites, contract 6 upgrade with stable packages and preliminary release gates passed. No tag or publication until remaining checks pass. Return through Solution Designer. No data downgrade.

Result: Blocked on scheduling only. Release approved. Last observed load 31.52 (cap 20). Return to Solution Designer for scheduling; no product issue. Continue from this evidence, no completed release actions to repeat.

## DR-002 — Founder resumes release, adds full test suites

Prior DR-001 scheduling block resolved directly by the founder. No test waiver. The targeted checks stand on unchanged product. Mac and Windows packaged direct upgrade, all six requested suites and pre-tag checks including smoke passed. See release-deployment-report.md, upgrade-test-report.md and evidence/. Next: stable publication, published Windows check and cleanup before terminal return.

DR-002 completed: release commit 6bcf695aef, annotated v1.5.16, GitHub Latest, curated notes, 4/4 workflows, 27/27 files in the required order, Docker channels and public Windows installation verified. No hosted deployment. FU-001 forwarded. Canonical release-deployment-report.md, upgrade-test-report.md, release-notes.md and evidence/ updated. Terminal return to Solution Designer after records and safe cleanup; no remaining software or release blocker.
