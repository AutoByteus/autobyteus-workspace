# Delivery Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Solution Designer: `Release Requested`, beta v1.5.15-beta.9, on the Project Task Manager's Task autobyteus-730 and the founder's go ("can we release a new beta") | N/A | Blocked at the pre-tag smoke: our own stale smoke tests (688 Part B); fixed by a test-only change under a one-change freeze lift; smoke 13/13 on `d9d3bf1d66` |
| DR-002 | The tag `v1.5.15-beta.9` pushed; its Server Docker Release failed (ours) | `DR-001` | Partial release `v1.5.15-beta.9` (Docker, server packages and updater files missing; INCOMPLETE notice; Desktop cancelled on the founder's word) |
| DR-003 | The PM's rulings after the failure; the founder: "you decide, you know best" | `DR-002` | Docker fix `92b2079c62` (one manifest COPY line), build-only run green, merged `c4552efb5b`; **v1.5.15-beta.10 released and verified** on `9ffd975a3b` |

## Revision Entries

### DR-001 — Pre-tag checks and the smoke fix

- Delivery round and trigger: the first delivery round, a release request with no software change (`handoff.md`).
- Prior authoritative result: N/A. Smoke run 1 failed because of my own `env -i` allowlist (no `USER` and `LOGNAME`); run 2 failed on the Team/Org member cases (stale after 688 Part B). Routed to API/E2E (Local Fix, test code); reviewed (CRR-001, CRR-002); the PM lifted the freeze for that one change; merged as `d9d3bf1d66` (hashes sent before and after).
- Current authoritative result: smoke 13 of 13 on `d9d3bf1d66`; both typechecks at baseline; the founder's Grok waiver ("Waive for grok obviously") recorded and not needed on the passing run.
- Docs sync report: Not applicable (a release request). Delivery changed no long-lived document.

### DR-002 — beta.9 partial release

- Trigger: Server Docker Release run 47290301859 failed on both architectures (`ERR_PNPM_WORKSPACE_PKG_NOT_FOUND` for `@autobyteus/application-frontend-sdk`). Classified **ours** (the same commit fails again); the Dockerfile did not copy the package's manifest after `822638dd26` added it as a web devDependency.
- Action: no rerun, no tag move or delete; Android and iOS and the installers were left; the INCOMPLETE notice was put on beta.9's body; the Desktop job was cancelled on the founder's word; the failure was handed to API/E2E (reproduction without Docker) and the Solution Designer (the small design).
- Result: `v1.5.15-beta.9` is a labelled partial pre-release; no node can update to it and no desktop is offered it.

### DR-003 — the fix and beta.10

- Upstream input: the Solution Designer's design (one manifest line), implementation's `92b2079c62`, API/E2E's pass report (`6c9fdcca12`).
- Verification: Docker build-only run 47293580155 green on both architectures (before the merge, as the PM required); `scripts/tests` family 278 OK; licensing, hygiene, Secret Gate, signing gate, catalog and listing checks rerun at the new head; the 13-case smoke, typechecks, fresh-start build, pair check and Windows run stood (nothing they read changed).
- Release/publication/deployment report: `release-deployment-report.md`.
- Messages to the Project Task Manager: heads and hashes before and after each push; the smoke window start and end; the Docker failure and the decision request; the build-only run; the family and by-impact result; the beta.10 publication; the heads-up that the founder's own app updated itself.
- Terminal return to the Solution Designer: `Delivery Completed`, sent after this record is pushed and the cleanup and record copy are done.
- Remaining blockers, rollback concerns, or untested scope: none blocking. Untested: the published beta.10 installed on real machines and nodes by delivery. The unmerged RELEASE.md/TESTING.md wording proposal (`cb52613be8`) is the PM's and the founder's decision.
