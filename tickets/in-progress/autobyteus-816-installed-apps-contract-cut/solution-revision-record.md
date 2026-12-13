# Solution Revision Record: autobyteus-816

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements + Design | Task autobyteus-816 (2026-12-13); the founder's screenshot; the operator's view of his desktop; the founder: "fix both applications … you are the solution designer" | N/A | N/A | Requirements Approved (within the direction); Design complete | UC-001..UC-012, REQ-001..REQ-011, AC-001..AC-012, DEC-001..DEC-006 | To architecture review |

## Revision Entries

### SR-001: Refused installed apps become visible with Update; Proofline 0.3.0; Lead Radar upgrade proof

- Trigger: Task autobyteus-816, the founder's phone screenshot ("No applications"), and the operator's desktop view (no cards; "All applications are installed").
- Urgent findings, sent before design:
  - the update path keeps the data (package id kept);
  - correction: on beta.9 there is no Update button for a refused app, so no workaround that installs from a file;
  - the manual `updateListedApplication` path is to be proven on an isolated node first.
- Requirements approved within the direction. The founder is informed in this conversation. DEC-001 (contract policy) and DEC-006 (publication) are his.
- Premise corrected: Proofline keeps no dossiers (D-09); its kept state is its settings and keys.
- Design: the refusal kind on catalog diagnostics; a new `listUnavailableApplications` read; a desktop card with Update from the listing view; a phone row; Proofline bumped to SDK 0.4.1 / contract 7 / 0.3.0.
- Classification: Medium / High, so architecture review.
- Remaining gaps: U-1 (proof), U-2 (Proofline on 0.4.1), U-3 (Nebius key in the test vault).

### SR-002: Releases in scope

- Trigger: the founder (2026-12-13): "Please design solution this ticket needs release as well".
- Changes:
  - DEC-006 decided: release, beta channel under the standing delegation;
  - REQ-012 and AC-013 added;
  - the design gains a "Release Plan": AutoByteus beta → Proofline 0.3.0 → listing PR and signed list.
- Approval: the founder's words. The intended app behavior is unchanged.
- Routing: the revised package goes to the architecture reviewer, who already holds SR-001.
