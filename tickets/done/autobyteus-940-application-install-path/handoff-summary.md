# Handoff Summary — autobyteus-940 Install an application by one absolute path

- `task_size`: `Medium`; `architectural_risk`: `High`; route: reviewed (SR-004, ARCH-REV-002, IR-001, CRR-001,
  API-REV-001, CRR-002).
- Base: `origin/personal` `959f3da568`, not moved; no merge needed, nothing rerun.
- Validated head received: `7f952ea6c3`.

## What Changed

"Install from file or folder" takes one absolute path on the window's node, of a folder or of a `.tar.gz`/`.tgz`
file. The node asks before it installs an unchecked file and before it replaces an installed application. The upload
route, the file button and Browse… are gone. No stored data changes.

## Verification (from the evidence)

Judgement: sufficient. AC-001 to AC-008 are directly proven (API/E2E confidence 95%). Delivery opened the logs of
E2E-01, 02, 03, 05, 07, 08 and DUR-01 and screenshots of the field, the warning and the added node. AC-009 is the
beta release itself and is recorded in `release-deployment-report.md`. No user check needed. No accepted-risk `DEC-*`.

## Known Limits

- Update the desktop app and the nodes together: an older app connected to an updated node still shows the file
  button and its upload gets "not found" (read from the code, not run; no compatibility was asked for).
- A file on one's own computer must first be on the node's machine (DEC-001).
- Not run: Windows and Linux desktop apps (no shell code changed). The Windows path in the release note comes from
  `autobyteus-web/docs/electron_packaging.md` (Shared folders), not from a run.
- Follow-ups FU-001 (devkit sends no credential), FU-002 (an open application keeps its old page after Replace or
  Reload) and FU-003 (Lead Radar and Proofline still name the removed upload; one Lead Radar test posts to it): not
  urgent; the Solution Designer sends them.

## Release Decision

Beta, asked for by Ryan in this ticket (REQ-008, DEC-006). No stable release.

Done: `v1.5.21-beta.2` published (release commit `7f29ff0217`); all four release workflows succeeded.
