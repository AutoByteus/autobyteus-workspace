# Delivery / Release / Deployment Report · autobyteus-162 `application-folder-reinstall`

**State: Blocked at the base refresh (DR-001). `Local Fix` for the implementation engineer.** Nothing was merged, pushed, released or changed on any node.

## Release / Publication / Deployment Scope

Finalize into `personal` on `origin`. No release or tag (task limit, requirements "Out of scope").

## Project Release Guide

- Release guide: `RELEASE.md` on `origin/personal` `02fd3a1d79` (last changed at `9147b96a56`). To be read in full before finalization.
- Deviations from the guide and why: none so far
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: not written; there is no integrated state yet
- Handoff summary status: `Blocked`
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md)
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `9e355bd872`
- Latest tracked remote base reference checked: `origin/personal` `02fd3a1d79` (2027-01-01)
- Base advanced since bootstrap: `Yes`, 637 commits
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed` (the branch is committed at `76b5d9554f`)
- Integration method: `Merge` (to be done by implementation)
- Integration result: `Blocked`. Read with `git merge-tree`, not applied: [DEL-01](evidence/DEL-01-trial-merge.log)
- Delivery edits started only after integrated state was current: `N/A`, no docs edit yet
- Handoff state current with latest tracked remote base: `No`

### Blocker

1. **One conflict**, `autobyteus-server-ts/src/application-orchestration/services/application-catalog-transition-service.ts`, the `commitAndRecover` call. Both sides are needed: this branch's name `oldUnlistedApplicationIds` and the base's `recoverPreviouslyInactive` option.
2. **One break git does not report.** The base's `installOrReloadFolder` (autobyteus-1028, `beb8d879c4`: `autobyteus-app install` over the node's local socket) calls `importFolderPackage`, which this branch replaced with `installFolder(rootPath, replace)`.

### Both sides' approved behavior (no requirement change needed)

| Trigger | Installed folder | Source |
| --- | --- | --- |
| Applications page, "Install from file or folder" | Asks "Replace …?"; broken contents are refused before anything changes | autobyteus-162 REQ-001–REQ-003, DEC-004 |
| `autobyteus-app install` / `dev --host studio` | Reloads without a question; a build AutoByteus cannot use is reported as `problem`, and a corrected one recovers the application | autobyteus-1028 REQ-011, DEC-009, AC-018, AC-023 |

So the terminal path keeps reloading an installed folder. Sending it through `installFolder(…, true)` would validate first and change what autobyteus-1028 AC-018 and AC-023 describe.

Two points for the implementer to settle:

- "Installed already" is asked two ways: the base by the ID built from the path (`findRegistryEntryById`), this branch by root path (`findRegistryEntryByRootPath`). They differ for a root that a list or file install keeps, or one set only by `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS`.
- `recoverPreviouslyInactive: true` merges into the `reload` that Reload and folder Replace share, so Replace now recovers an inactive application too.

### Rerun plan for the integrated base commits

Validated before the merge: `df63240059`. Merged commit: to be recorded by implementation. `pnpm install` first: the base changed the lockfile, the workspace file and the SDK contracts.

| Group | What runs | Result |
| --- | --- | --- |
| 1 Cheap gates (TESTING.md) | Server and web typecheck; web `codegen:check` (generated types changed on both sides); `check:contract-dist` (contract package changed on the base); licensing; artifact hygiene; test catalog; `pnpm check:module-cycles` on the merged commit; Secret Gate | Pending |
| 2 Files resolved or adapted by hand | Unit suites of the transition service and the package command service (both command-service files); the base's `local-application-install` unit and integration tests; `local-control-socket` unit test | Pending |
| 3 This ticket's tests on code the base changed | `application-listing-lifecycle` and `application-configuration` E2E (`ALL-162-01/02`, `API-31`); `application-catalog-transition-secrets` integration; the transition-plan and journal-recovery units | Pending |
| 4 Base tests on code this ticket changed | `autobyteus-application-devkit/tests/local-application-install.test.mjs`; `application-framework-boundaries` architecture test; `applicationsPageStore.spec.ts` | Pending |

Stands: the earlier results on code the merge does not reach. API/E2E listed wider folders (its report, "Merge With Today's `origin/personal`"); a stage widens to them only where the merge reaches.

The base also changed `application-definition-runtime-readiness.ts`, which FU-004 names; that follow-up should be re-read against the merged code.

- Post-integration verification result: `Blocked`

## Verification

- Evidence judged: not yet. The API/E2E Pass (API-REV-001, 95%) is for `df63240059`, not the merged state; acceptance criteria are judged after integration.
- Release Decision: `No release` (task limit)

## Docs Sync Result

- Not started. `autobyteus-server-ts/docs/modules/applications.md`, `autobyteus-web/docs/applications.md`, `docs/custom-application-development.md` and `GLOSSARY.md` changed on both sides and merged cleanly by git; delivery reads them for contradictions after integration.

## Ticket State Transition

- Ticket moved to `tickets/done/application-folder-reinstall`: `No`

## Repository Finalization

- Bootstrap context source: requirements-doc.md, solution-handoff.md
- Ticket branch: `codex/application-folder-reinstall` (not pushed)
- Finalization target: `origin` `personal`
- Repository finalization status: `Blocked` (base refresh)
- Release / publication / deployment: not applicable
- Post-finalization cleanup: not started

## Escalation / Reroute

- Classification: `Local Fix`
- Recommended recipient: `/implementation_engineer`
- Why final handoff could not complete: the base cannot be integrated without a source decision and a code change, which need implementation and its checks.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Final Status

- Verification complete: `No`
- Repository finalization complete: `No`
- Unresolved blocker: base integration (above)
- Successful terminal package eligible for return: `No`
