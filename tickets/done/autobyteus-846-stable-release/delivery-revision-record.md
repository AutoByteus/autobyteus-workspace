# Delivery revisions — autobyteus-846

| Revision | Trigger | Prior | Result | Records |
|---|---|---|---|---|
| DR-001 | Release Requested | N/A | Blocked before heavy checks by the Task's load rule | release-deployment-report.md |
| DR-002 | Founder exception (e85abaf7d9) | DR-001 scheduling resolved | Blocked: hosted Windows rejected mirrored WSL2, FU-840-02 unproven | release-deployment-report.md; evidence/FU-840-02.* |
| DR-003 | Windows decision from founder | DR-002 | v1.5.17 released: four workflows passed; Codex and FU-840-02 waived, unproven | release-deployment-report.md, upgrade-test-report.md, release-notes.md, evidence/ |

DR-001: Base 243af4955b. No publication or cleanup claim. Scheduling decision to Solution Designer for PM. No exception carried over from a previous task. No terminal completion.

DR-002: Same base. One Windows diagnostic; Actions 49479977963 stopped at platform setup. Diagnostic removed. No tag or rollout. Solution Designer to relay to PM for an isolated runner decision. Codex smoke alone waived; no other proof waived.

DR-003: Release Requested. 243af4955b → stable 875e43a795, all workflows successful. See evidence/publication.log.txt and release-deployment-report.md for rollout, verification, limitations, target update and cleanup. No implementation handoff, design, review or docs sync required.
