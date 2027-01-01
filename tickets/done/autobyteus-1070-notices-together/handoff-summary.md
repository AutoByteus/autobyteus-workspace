# Waiting notices on the next input — autobyteus-1070

A restored run learns about tool and skill changes together, before it works on the first input. A restart wake can be that input. The conversation shows the input first and the notices as separate labelled rows in the same order after reopening.

Only eligible notices still waiting travel together. A runtime may require a turn start to change tools or accept new input. A notice already posted separately is not pending. An uncertain dispatch can retry; this is not an exactly-once transport guarantee.

- Medium / High, reviewed route: SR-003, ARCH-REV-002 Pass, IR-002, CRR-002 Pass, CRR-003 resolved, API-REV-002 Pass (96.6% confidence), CRR-004 Not Applicable (no durable API/E2E test edits).
- DR-001: verified against origin/personal c73c82f468, already current. No integration reruns. See [verification and finalization](release-deployment-report.md), [docs](docs-sync-report.md) and [revision record](delivery-revision-record.md).
- Real server, six runtime paths with local scripted models, restart and Chrome live/reopened proof. [DEC-007](requirements-doc.md): no live Grok Build 1 test. No user check, migration or release requested. The change can ship in a later release.
- [FU-001](follow-ups.md): the location of a short native tool call relative to later messages can differ on reopen even without notices. Solution Designer to forward separately.
- Earlier reports use pre-archive paths and original evidence commit IDs. Resolve files relative to this folder and use [the commit map](evidence/delivery-commits.txt) for public revisions.

Merged and pushed to personal at 2217d2534e. Ticket worktree and branches
removed. No release or deployment. See the DR-001 receipt for the subsequent
documentation-only commit.
