# Delivery / Release / Deployment Report — autobyteus-945, AutoByteus VPN

## Release / Publication / Deployment Scope

Repository finalization in three repositories; the VPN program's release (`vpn-v0.1.0`), its checksums in the extension
package, an AutoByteus beta, the package `private-network-autobyteus` 1.0.0, its catalog entry and the catalog; then a
check of the published parts. No stable release.

## Project Release Guide

- Release guides: `RELEASE.md` of this repository (as on `origin/personal` `250b265b04`), `RELEASE.md` of
  `AutoByteus/autobyteus-extensions` (`e971730`), and its `README.md` "Releasing".
- Deviations from the guides: see "Release / Publication / Deployment".
- Guide change in this ticket: new section "AutoByteus VPN program" in `RELEASE.md`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `personal` `480382a1bb` (merge base at delivery start)
- Latest tracked remote base reference checked: `origin/personal` `250b265b04`
- Base advanced since bootstrap or previous refresh: `Yes` (112 commits)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree was clean at the reviewed head)
- Integration method: `Merge`
- Integration result: `Completed`, `83958f1eb6`, no conflict
- Delivery edits started only after integrated state was current: `Yes`

### Rerun plan for the integrated base commits

Merged `250b265b04` into `fcc4a04f74` (validated code `9040f2c0ea`). Files changed on both sides: `GLOSSARY.md`,
`autobyteus-web/generated/graphql.ts`, the two localization indexes; read, separate additions.

| Group | What ran on `83958f1eb6` | Result |
| --- | --- | --- |
| 1. Cheap whole-tree gates | `pnpm install --frozen-lockfile --offline`; server `prebuild`; both typechecks; `codegen:check`; `check:contract-dist`; licensing; hygiene; `check:test-catalog`; `check:module-cycles`; server build | all exit 0 |
| 2. Hand-resolved files | none | — |
| 3. The ticket's own tests the base reaches (new migrations, new contract builds, merged catalogs) | server `tests/unit/{private-network,extensions,node-access}` and `computer-engine-role` (30 files, 287 tests); `added-phone-routes` and `phone-list-surface` e2e under `env -i` (2 files, 9 tests); the ticket's 13 web specs (162 tests) | all pass |
| 4. Incoming tests that exercise the ticket's code | none: the two text matches (a Docker-gated Codex relay test, a token statistics probe) share only the sign-in helper | — |

Extensions: merged `origin/main` `e971730` into `209cd1f` (`72fe959`, no conflict; only `README.md` on both sides);
`npm test` under `env -i`: 194 pass, 0 fail. Program: its `main` had not moved.

Before the cut `origin/personal` moved to `a03b3c7ab9`: one commit that changes only another ticket's records, so
nothing reruns. `SUPPORTED_CONTRACT_VERSIONS` there is still 1 to 5, so this ticket's 6 stands (`SR-016`).

What stands: everything else of API-REV-002 and CRR-007, including the Android, iOS, launcher and fresh-start results
(the base changed none of those paths).

`check:module-cycles` (integrated, target and base `250b265b04`, candidate `83958f1eb6`): no new reciprocal pair; two
review entries, one new edge inside an existing group (`utils/phoneAccess/ownNetworkAddress.ts` →
`utils/apolloClient.ts`), accepted by the source review.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report (API-REV-002, confidence 94%), the files below, and the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-12 log; API-24 log and pictures | real `vpn` on a clean Linux server, no tun device, not privileged; on macOS no password, interfaces and routes unchanged | Proven |
| AC-002, 012 | API-15 (report row), API-12, API-29 log | codes printed and redacted; `vpn` on a stopped node exit 0 ten of ten | Proven |
| AC-003 | API-23 row, API-24 log | 0 join codes and 0 keys in the logs | Proven |
| AC-004, 008, 009 | execution report rows (API-19, 26, 16, 25) | stand from round 1, reasons in the investigation | Proven |
| AC-005, 011 | API-21 r2 log; API-38, 20 rows | the connected computer back 2 s after `vpn`; the off one named "old", back after a new code under its name | Proven |
| AC-006 | API-22 r2 log | update accepted 16 s after the move, answering again 21 s after | Proven (test name server) |
| AC-007 | API-17 | lab only | User Check |
| AC-010 | API-31 log, API-33 picture | one press one code; "studio-server is on your VPN", one tap | Proven on the emulator; User Check on his phone |
| AC-013 | — | — | checked after publishing (below) |
| AC-014 | API-27 and API-28 pictures | no Start, the sentence; VPN block above the WSL card | Proven with a node told it is in the Windows app; real PC: Accepted Risk (DEC-012) |
| AC-015 | API-24 r2 pictures | the Mac sentence in the port note from Start; macOS's own question; refused, then joined after Allow | Proven |
| AC-016 | API-32 r2 log | a wrong name: back over the old address in seconds, also after a restart and with a new port | Proven (lab router) |
| AC-017 | API-33 log | the computer's name on member and phone, also after the container was made anew | Proven (Linux Docker) |

- More evidence requested: `None`
- User check needed before the beta: `No`. `AC-007`, `AC-010` and `AC-012` on his own devices and server need the
  published beta; `DEC-011` releases the beta first so that he can try it.

## Release Decision

- Decision: `Beta` of AutoByteus, and the release of the VPN program, its package, catalog entry and catalog. No stable.
- Decided by: the user, 2026-12-24 (`REQ-016`, `SR-007`): "this ticket includes the release of the extension … We should
  have release for both our core product and our extension"; `DEC-011` (beta first, stable on his word).

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `README.md`, `docs/android_mobile_access.md`, `autobyteus-server-ts/README.md`,
  `autobyteus-server-ts/docs/features/remote_access.md`, `RELEASE.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, before the final commit
- Archived ticket path: `tickets/done/autobyteus-945-vpn-server/`

## Version / Tag / Release Commit

- VPN program: `vpn-v0.1.0` at `316b242` (`AutoByteus/autobyteus-tailscale`).
- AutoByteus beta and the extension package: pending.

## Repository Finalization

- Bootstrap context source: the ticket's investigation notes and design spec ("Release order").
- **Program** (`AutoByteus/autobyteus-tailscale`): ticket branch `316b242` pushed to `main` by fast-forward
  (`c0ab487..316b242`). `Completed`.
- **Extensions** (`AutoByteus/autobyteus-extensions`): pins committed on the ticket branch (`1a5c8b4`), gitleaks over
  `origin/main..HEAD` clean, ticket branch pushed, merged `--no-ff` off fresh `main` (`c368313`, parents `e971730` and
  `1a5c8b4`, tree equal to the ticket branch), pushed to `main`. `Completed`.
- **Workspace**: pending.
- Commit identity: delivery commits are `Delivery Engineer <delivery-engineer@localhost>`. Commits the other roles made
  carry this computer's default git address, as earlier work on these repositories does (a fact already recorded for
  the user to decide, `autobyteus-944`'s `FU-001`); history was not rewritten.

## Release / Publication / Deployment

### 1. VPN program `vpn-v0.1.0` — `Completed`

- CI on `main` `316b242`: run 51695084989, success (macOS, Ubuntu, Windows, every platform built).
- Release: `release.yml` run 51695932522 (`program=autobyteus-vpn`, `version=0.1.0`, `publish=true`), success.
- Published: five archives and `SHA256SUMS`; downloaded and checked (`shasum -c` all OK); each archive holds the program,
  `THIRD_PARTY_NOTICES.txt` and `README.md`; the macOS arm64 and Linux x64 programs report `vcs.revision`
  `316b24243cdc7d1f9ffaf8aa8971b41a1388790e`, `vcs.modified=false`. The repository's "Latest" is still Tailscale's
  `v0.2.0`.

### 2. Pins — `Completed`

`PROGRAM_SHA256` filled from the published `SHA256SUMS` (`1a5c8b4`); the test now requires a real pin per platform.
Clean clone of `1a5c8b4`: `npm test` 194 pass, 0 fail; `scripts/pack.mjs private-network-autobyteus --expect-version
1.0.0` builds `server/`, `ui/`, `extension.json`. In the worktree run one `computer-engine` test failed once
(`a stop during a start cancels it`, the known intermittent `FU-004`, not this ticket's code); its file then passed
86 of 86.

### 3 onwards — AutoByteus beta, package, catalog, published checks

Pending.

## Post-Finalization Cleanup

Pending.

## Release Notes Summary

- Release notes artifact: `release-notes.md` (for the stable release); `beta-actions.md` ("What you need to do" for the
  beta's notes)
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `network.json` new; `paired-devices.json` directly usable; a new visibility key;
  optional launcher `VPN_PORT`
- Delivery action required: `None`

## Rollback Criteria

A defect in the published VPN parts: remove the catalog entry by publishing the earlier catalog again, then fix forward
with a new package or program version. A defect in the app: revert the merge on `personal` and cut the next beta. No
app-data migration is in this ticket's change. Published tags are never moved.

## Final Status

- Verification complete: `Yes` (user-only checks open, above)
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: `No`
- Applicable safe cleanup complete or not required: `No`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `No`
