# Handoff Summary: autobyteus-961

## What this delivers

- Installing the Computer Engine and ticking it on an agent gives that agent the five computer tools and the skill.
  AutoByteus holds none of them. Extension contract version 10. Computer Engine 2.0.0.

## Classification and route

- `task_size` Large, `architectural_risk` High, reviewed route.
- Requirements SR-009; source review CRR-001 and CRR-003 (merge); API/E2E API-REV-002 `Pass` 94%; test-code review
  CRR-004 `Not Applicable`. No open finding after CR-001's correction.

## Integrated state

- Server: `origin/personal` `5712e96675` merged (`20629e2fb5`); since implementation's merge only ticket records came in.
- Extensions `27a54b9` (holds `main` `5395d69`); agents `211cbe3` (holds `main` `c083f6b`).

## Verification

- Judged from the evidence: sufficient. Details in `release-deployment-report.md`.
- On the merged state not repeated (the Solution Designer closed API/E2E without them, urgency): the tick clicked in the
  app's editor, Agent Package Creator, deleting a computer in Settings, whole tasks with a real model, a Team with a real
  model, Computer Desk live. All but the Team case passed before the merge.
- Accepted unverified risk: AC-007 on Linux x86_64 (DEC-010), checked by the Linux side after the release.

## Release

- Beta, Computer Engine 2.0.0, catalog entry and agent package (`release-request.md`). No stable release.
- The beta also carries autobyteus-959, 965 and 97.
- Done: `v1.5.21-beta.16`, `computer-engine-v2.0.0`, its catalog entry and agents pull request 244. A trial install of
  2.0.0 from the public catalog on an isolated node passed. Details in `release-deployment-report.md`.
- Users: update the desktop app and nodes together, then the Computer Engine, then tick it on agents. An installed
  application that names the old computer tools does not start until its author updates it.

## Follow-ups

- FU-961-01 (old names and public skill stay until a stable release). Delivery added none.
