# Delivery / Release / Deployment Report — autobyteus-945, AutoByteus VPN

## Release / Publication / Deployment Scope

Repository finalization in three repositories; the VPN program's release (`vpn-v0.1.0`), its checksums in the extension
package, an AutoByteus beta, the package `private-network-autobyteus` 1.0.0, its catalog entry and the catalog; then a
check of the published parts. No stable release.

## Project Release Guide

- Release guides: `RELEASE.md` of this repository (as on `origin/personal` `250b265b04`), `RELEASE.md` of
  `AutoByteus/autobyteus-extensions` (`e971730`), and its `README.md` "Releasing".
- Deviations from the guides: one. The beta's action steps were added to its notes while the iOS upload was still
  waiting for a runner, not after all four workflows had succeeded. The iOS workflow does not write to the release.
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
| AC-013 | `evidence/DLV-*` (section 6 below) | the released signed app and a clean server, from the public catalog, package and program, no override | Proven, with section 6's limits |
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
- AutoByteus beta: `v1.5.21-beta.7`, release commit `7a89634bf0`.
- Extension package: `private-network-autobyteus-v1.0.0` at `c368313` (`AutoByteus/autobyteus-extensions`).
- Catalog: released from `3dc7559`.

## Repository Finalization

- Bootstrap context source: the ticket's investigation notes and design spec ("Release order").
- **Program** (`AutoByteus/autobyteus-tailscale`): ticket branch `316b242` pushed to `main` by fast-forward
  (`c0ab487..316b242`). `Completed`.
- **Extensions** (`AutoByteus/autobyteus-extensions`): pins `1a5c8b4` merged `--no-ff` into `main` as `c368313`; catalog
  entry `a27ef15` merged `--no-ff` as `3dc7559`. Each merge off a freshly fetched `main`, tree equal to the ticket
  branch, gitleaks over `origin/main..HEAD` clean before each push. `Completed`.
- **Workspace** (`AutoByteus/autobyteus-workspace`): ticket branch pushed (`a13a44adc3`), merged `--no-ff` into fresh
  `origin/personal` `a03b3c7ab9` as `17cc2d2746`, release commit `7a89634bf0`, pushed to `personal`, then the tag.
  These records follow in a later commit on `personal`. `Completed`.
- Commit identity: delivery commits and tags are `Delivery Engineer <delivery-engineer@localhost>`. Commits the other
  roles made carry this computer's default git address, as earlier work on these repositories does (a fact already
  recorded for the user to decide, `autobyteus-944`'s `FU-001`); history was not rewritten.

## Checks Before Tagging

On the merged state: licensing and artifact hygiene exit 0; secret gate `v1.5.21-beta.6..HEAD` PASS (98 commits);
release-trust check passed; Extensions catalog key and assets present. The release smoke ran on `ba0d244d14`; the tagged
merge `17cc2d2746` differs from it only under `tickets/` (checked by diff).

```
Release smoke check
runtime     scenario                                      result
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    ba0d244d14853090479de3306a1383660392f8bd
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 107s, antigravity 19s, autobyteus 9s, grok-versions 333s
result    PASS
```

The separate signed-in Grok 2.0.25 turn passed. Grok plan use stayed within 80% and on-demand use did not change.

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

### 3. Contract number — `Completed`

`SUPPORTED_CONTRACT_VERSIONS` on `origin/personal` `a03b3c7ab9`, read right before the merge: 1 to 5. Ours adds 6.

### 4. AutoByteus beta `v1.5.21-beta.7` — `Completed`

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 51697565039 | success |
| Android APK Release | 51697565213 | success |
| Server Docker Release | 51697565152 | success |
| iOS App Store Connect Release | 51697565123 | success on attempt 8: build 1.5.21 (430) uploaded |
| Docker launcher access code (Windows), on the `personal` push | 51697559337 | success |

The ticket-branch push also ran "Application SDK Release" (51697554200): its verification only, nothing published.

iOS failures, all the platform's, triaged from the log or the job's message before each rerun of the failed job:
- Attempt 1: `DemoUITests.testTheDemoOpensATeamAMemberAndAnOrg`, `Failed to terminate org.autobyteus.mobile` at
  `DemoUITests.swift:140` (the simulator; the same line failed the same way on `beta.5`). The build and 106 unit tests
  had passed; nothing was archived or uploaded.
- Attempt 2: "The job was not acquired by Runner of type hosted even after multiple attempts", 0 steps.
- Attempts 3 to 7: the build and tests passed on attempt 3; the archive and upload job then got no `xcode-27` runner
  in 15 minutes five times in a row and was cancelled with the same message, 0 steps. GitHub's status page showed no
  incident; other projects report the same for `xcode-27`.
- Attempt 8 got a runner: archived, exported and uploaded to App Store Connect ("UPLOAD SUCCEEDED with no errors").
  Apple's processing and the build's appearance in TestFlight were not checked.

Published: 30 assets (as `beta.6`), prerelease, `latest*.yml` newer than the server packages, "Latest" still `v1.5.20`;
Docker `autobyteus/autobyteus-server:1.5.21-beta.7` and `:beta` are one image (`sha256:d08461c0020a`, amd64 and arm64),
`:latest` unchanged. The beta's notes begin with "What you need to do" from `beta-actions.md` (this ticket's section;
`autobyteus-834`'s went out with `beta.4`); one of two identical `Full Changelog` lines was dropped.

### 5. Package, catalog entry, catalog — `Completed`

- "Release an extension" run 51699214401, success. Downloaded anonymously: SHA-256
  `f12f56ce4e3d70135c6e4e9a4a1030f220d665c15ec17cfa6e4fd5d373c9e99c`, files equal to the tagged source, no placeholder.
- Rehearsal before the listing (the public catalog plus the new entry, signed with a throwaway key): the last stable
  server `1.5.20` shows the entry as needing a newer AutoByteus; the released beta server installed it, started the VPN
  and was joined by the released signed Mac app.
- `scripts/check-catalog.mjs` passed for all six entries. "Release the catalog" run 51703344063, success. The public
  list and signature, fetched anonymously, equal `main` byte for byte and verify with the repository's key and the key
  built into `v1.5.21-beta.7`. The five other entries are unchanged.

### 6. The published parts (`AC-013`) — `Completed`

Test machines of delivery's own, deleted afterwards; no catalog or program override.

- **Released app** (signed, notarized `arm64` disk image of `beta.7`, macOS 26.6 virtual machine): Settings →
  Extensions offers AutoByteus VPN 1.0.0; Install reads "Not set up"; Start shows "On, The VPN runs on this computer"
  with program 0.1.0 listening; Remove stops it; after a new Install it joined the server below.
- **Clean server** (Ubuntu 24.04 with Docker): the page's command with `--tag beta` pulled `beta.7`, started the node
  and the VPN, and printed the join code, the access code for `10.94.0.1:8000` and the UDP port. With both codes the
  Mac joined and added the server as a controlled node ("Server 1.5.21-beta.7").
- Limits: the two machines cannot reach each other or a router, so for the join the command ran a second time with its
  own `--address` and `--port` pointing at a relay between them. "As printed" without `--tag beta` holds only from the
  stable release on (design, "Release order"). The test Mac has System Integrity Protection and the firewall off, so
  macOS's incoming-connection question was not met here (`AC-015` covers it).
- Evidence: `evidence/DLV-server-command.txt`, `DLV-mac-public-install-card.png`, `DLV-mac-public-start-on.png`,
  `DLV-mac-found-on-your-vpn.png` (rehearsal), `DLV-mac-server-added-over-vpn.png`.

### 7 and 8. The user's trial and the stable release — not done, his to decide

`AC-007` and `AC-010` on his phone, `AC-012` on his server, each step with his yes. Stable only on his word.

## Post-Finalization Cleanup

- Program and extensions repositories: ticket worktrees and their folders removed; local and remote ticket branches
  deleted.
- Workspace: the ticket worktree removed (only ignored dependency, build and test outputs were left in it); local
  branches `codex/autobyteus-945-vpn-server` and `finalize/autobyteus-945-vpn-server` and the remote ticket branch
  deleted, all merged into `personal`.
- Delivery's test machines (`dlv945-mac`, `dlv945-linux`) and relay removed; other machines untouched. Delivery's
  scratch files and the record worktree go once this record is pushed.

## User's Checkouts

- VPN program (`autobyteus-network`), `main`: `c0ab487` to `316b242`.
- `autobyteus-extensions`, `main`: `e971730` to `3dc7559`.
- `autobyteus-workspace-superrepo`, `personal`: `a03b3c7ab9` to `7a89634bf0`, then `1786c35703`, and again after this
  record is pushed (the commit is in the terminal message). Its uncommitted changes are unchanged.

## Release Notes Summary

- Release notes artifact: `release-notes.md` (for the stable release); `beta-actions.md` ("What you need to do", added
  to `v1.5.21-beta.7`'s notes)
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
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
