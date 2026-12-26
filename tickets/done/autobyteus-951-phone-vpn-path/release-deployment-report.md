# Delivery / Release / Deployment Report — autobyteus-951, connecting a phone over AutoByteus VPN

## Release / Publication / Deployment Scope

Repository finalization in three repositories; the VPN program's release (`vpn-v0.2.0`), its checksums in the extension
package, an AutoByteus beta, the package `private-network-autobyteus` 1.1.0, its catalog entry and the catalog; then a
check of the published parts. No stable release.

## Project Release Guide

- Release guides: `RELEASE.md` of this repository (as on `origin/personal` `41c3abd729`), and the "Releasing" section of
  `AutoByteus/autobyteus-extensions`' `README.md` (`main` `8c817ef`).
- Guide change in this ticket: "AutoByteus VPN program" in `RELEASE.md` (docs sync report).

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `personal` `422c4228d3` (merge base at delivery start)
- Latest tracked remote base reference checked: `origin/personal` `41c3abd729`
- Base advanced since bootstrap or previous refresh: `Yes` (one commit)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree was clean at the reviewed head)
- Integration method: `Merge`
- Integration result: `Completed`, `2cf0e04a0d`, no conflict
- Delivery edits started only after integrated state was current: `Yes`
- Rerun plan: the commit changes only another ticket's records (`tickets/done/extension-tools-and-skills/`), so
  nothing reruns. Everything of API-REV-002 and CRR-004 stands.
- Extensions `1689baa` already held `origin/main` `8c817ef`; the program's `main` had not moved.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report (API-REV-002, confidence 95%) and the files below.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-20 round 2: log, panel and app pictures | at contract 9 the page moved to "The phone is on your VPN. Next: connect AutoByteus" 2.0 s after the switch; the app offered "Connect to Home Mac"; one code at a time | Proven (emulator, real WireGuard app and program) |
| AC-002 | API-21 row | one button, one press to AutoByteus's code | Proven |
| AC-003 | API-22 log, off-VPN picture | "This code is for the WireGuard app", Open WireGuard; no key in the device log | Proven; iPhone by its tests |
| AC-004 | API-23 log | app 1.5.20 ends "Home Mac, Connected" | Proven |
| AC-005 | API-24 log, picture | a saved Tailscale entry with our VPN on: says so, Scan, no "Open Tailscale" | Proven |
| AC-006 | API-25 log | warning while never reached; a new port gives a new code | Proven; "gone after outside" by tests |
| AC-007 | API-26 log | one unused entry at most, never listed; "(2)" for the second of a model | Proven |
| AC-008, 010 | API-27, API-31 rows | stand from round 1, reasons in the report | Proven |
| AC-009 | API-40 log | a model as first-time user connected the phone without a wrong scan | Proven as the criterion asks |
| AC-011 | — | — | User Check, with the beta |
| AC-012 | — | — | checked after publishing |
| Upgrade (D-6, D-7) | API-10, 11, 12 round 2; IMP-14 | beta 13 keeps 1.0.0 ("needs a newer AutoByteus"); the new node asks to update the extension; after the update the phone stays connected | Proven |

- More evidence requested: `None`
- User check needed before the beta: `No`. `AC-011` is his own phone with the published beta.

## Release Decision

- Decision: `Beta` of AutoByteus, and the release of the VPN program, its package, catalog entry and catalog. No stable.
- Decided by: the user, 2026-12-25 (`DEC-006`, `REQ-010`): the ticket ends with a beta that carries everything the path
  needs; a stable release needs his word.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `RELEASE.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, before the final commit
- Archived ticket path: `tickets/done/autobyteus-951-phone-vpn-path/`

## Version / Tag / Release Commit

- VPN program: `vpn-v0.2.0` at `00d00b5` (`AutoByteus/autobyteus-tailscale`).
- AutoByteus beta: `v1.5.21-beta.14`, release commit `df43c6d928`.
- Extension package: not released. The tag `private-network-autobyteus-v1.1.0` is at `dbd64c6a8e`; its release failed and
  published nothing.

## Repository Finalization

- Bootstrap context source: the design spec's Change Sequence, "Release order".
- **Program** (`AutoByteus/autobyteus-tailscale`): `00d00b5` pushed to `main` by fast-forward from `316b242`.
  `Completed`.
- **Extensions** (`AutoByteus/autobyteus-extensions`): pins `5223671` on the ticket branch, merged `--no-ff` into `main`
  `8c817ef` as `dbd64c6a8e`, tree equal to the ticket branch; gitleaks and privacy scan clean before the push.
  `Completed` for the source; the package release is below.
- **Workspace** (`AutoByteus/autobyteus-workspace`): ticket branch pushed (`d8866112dd`), merged `--no-ff` into
  `origin/personal` `41c3abd729` as `d538f35f71`, release commit `df43c6d928`, pushed to `personal`, then the tag.
  These records follow in a later commit on `personal`. `Completed`.
- Commit identity: delivery commits and tags are `Delivery Engineer <delivery-engineer@localhost>`. Commits the other
  roles made carry this computer's default git address, as earlier work on these repositories does (`autobyteus-944`
  `FU-001`); history was not rewritten.

## Checks Before Tagging

On the merged state `d538f35f71`: licensing and artifact hygiene exit 0; secret gate `v1.5.21-beta.13..HEAD` PASS
(39 commits); Extensions catalog key matches and assets present; applications listing verified by a built node
(2 entries).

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

commit    d538f35f711cd4195ea86488eeefdf6e95a6e7eb
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 128s, antigravity 19s, autobyteus 8s, grok-versions 414s
result    PASS
```

The separate signed-in Grok 2.0.25 turn passed. Grok plan use stayed within 80% and on-demand use did not change.

## Release / Publication / Deployment

### 1. VPN program `vpn-v0.2.0` — `Completed`

- CI on `main` `00d00b5`, run 51888546089. Attempt 1: on Ubuntu `TestSignInMachinesRelayAndHandOver` failed (the
  Tailscale program's package, not changed by this ticket; `FU-006`), and the macOS job was never given a runner.
  Attempt 2: all three systems and the build succeeded.
- Release: `release.yml` run 51890836563, success. Five archives and `SHA256SUMS`, `shasum -c` all OK; each archive holds
  the program, `THIRD_PARTY_NOTICES.txt` (with `rsc.io/qr`) and `README.md`; the macOS arm64 and Linux x64 programs
  report `vcs.revision` `00d00b5272c44f3c7ca1bcd8127c2f4708496501`, `vcs.modified=false`. "Latest" is still `v0.2.0`.

### 2. Pins — `Completed`

`PROGRAM_SHA256` filled from the published `SHA256SUMS` and the strict pin test restored (`5223671`). Clean clone:
`npm test` 261 tests, 260 pass, 0 fail, 1 skipped; `pack.mjs --expect-version 1.1.0` builds.

### 3. Contract number — `Completed`

Read right before the merges: `origin/personal` `41c3abd729` lists 1 to 8, the extension's `main` uses at most 8. Ours
is 9.

### 4. AutoByteus beta `v1.5.21-beta.14` — `Completed`

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 51891605640 | success on attempt 2 |
| Android APK Release | 51891605408 | success |
| Server Docker Release | 51891605559 | success |
| iOS App Store Connect Release | 51891605399 | success: build 1.5.21 (437) uploaded to App Store Connect; Apple's processing not checked |

Desktop attempt 1, the platform's: the two macOS jobs ran no step, "The job was not acquired by Runner of type hosted even
after multiple attempts". Only they were rerun.

Published: 30 assets, prerelease, `latest*.yml` (04:26:05Z) newer than the server packages (03:49:39Z), "Latest" still
`v1.5.20`; Docker `autobyteus/autobyteus-server:1.5.21-beta.14` and `:beta` are one image (`sha256:88a2c6061f59`, amd64
and arm64), `:latest` unchanged. The notes' "What you need to do" says that AutoByteus VPN 1.1.0 is not published yet
(added before the iOS workflow finished; that workflow does not write to the release).

### 5. Package, catalog entry, catalog — `Failed`, not published

- "Release an extension" run 51891634812, step "Test", attempts 1 and 2 identical on Node 22.24.0:
  `Test "install from a developer folder: the checksum, the binary only, its percent" ... generated asynchronous activity
  after the test ended ... TypeError: Cannot destructure property 'socket' of 'parser.deref(...)' as it is undefined`;
  261 pass, 1 fail. Pack and publish were skipped.
- Classification: ours (a second identical failure). The same commit passes on Node 22.23.1 here.
- Action: handed to API/E2E on 2026-12-26 to reproduce it locally and turn it into a local check. The tag stays; the
  corrected package goes out as the next version. The catalog is unchanged and still lists 1.0.0.

### 6. The published parts (`AC-012`) — open

Done so far, on a test machine of delivery's own, with the released Docker images and the public catalog, no override:

- `beta.13` with AutoByteus VPN 1.0.0, started; a phone added the old way connected over its tunnel.
- The same data on `beta.14`: `GET /rest/private-network/phones` answers `outdated: true`; the VPN keeps running; the
  phone is still `connected` and its tunnel still reaches the node; the catalog offers only 1.0.0.

Left: update to the fixed package, add a phone the new way, and the released app. For that, delivery keeps the three
ticket worktrees and its Linux test machine (`dlv951-linux`, stopped, holding the upgraded node).

## Post-Finalization Cleanup

Pending: delivery is still open.

## Release Notes Summary

- Release notes artifact: `release-notes.md` (its "What you need to do" goes onto the beta's notes)
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration`: `network.json` gets one optional field; a phone
  that never connected may be dropped
- Delivery action required: `None`

## Rollback Criteria

A defect in the published VPN parts: publish the earlier catalog entry again (1.0.0), then fix forward with a new
package or program version. A defect in the app: revert the merge on `personal` and cut the next beta. No app-data
migration is in this ticket's change. Published tags are never moved.

## Final Status

- Verification complete: `Yes` (the user-only check is open, above)
- Repository finalization complete: `Yes` (the records commit follows)
- Applicable release/deployment/rollout complete or not required: `No` (the extension package and catalog)
- Applicable safe cleanup complete or not required: `No`
- Unresolved blocker: the extension package's release test fails on the runner (`Local Fix`; recipient API/E2E first)
- Successful terminal package eligible for return: `No`
