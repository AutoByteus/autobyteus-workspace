# Phone dictation — autobyteus-848

Large / High, reviewed route. Architecture ARCH-REV-006 passed; source 5f48dfda01 passed CRR-003; API-REV-002 passed; CRR-004 passed the durable MSP-848-1 phone layout case (13a0e373fe). Delivery DR-001.

The Android and iOS apps can now record a draft for a standalone agent, Team member or Org member. The connected computer must have Voice Input ready. Its paired page sends the stopped clip there, never to another node. The transcript remains editable and unsent. Leaving the conversation during recording discards the clip; a late result cannot follow a user to another draft. Desktop dictation still uses its own computer.

Delivery merged the validation branch through eba268f8f5 and origin/personal d8e37e680b into the ticket (4d877f82ca). No conflict or behavior change; integrated gates passed. See [delivery report](release-deployment-report.md) for proof, merge and cleanup; [docs sync](docs-sync-report.md) and [release notes](release-notes.md) for the documentation changes.

AC-001…008 verified within DEC-012/013/014. Real WebViews and signed Voice Input with synthetic speech. No physical microphone or physical accessory change was verified (DEC-012, FU-002). FU-001: the recording and response stop buttons can look identical. Both are for the Solution Designer to forward. No user retest needed before merge. No release, deployment or data migration.
