# Delivery / Release / Deployment Report — autobyteus-951, connecting a phone over AutoByteus VPN

## Release / Publication / Deployment Scope

Repository finalization in three repositories; the VPN program's release (`vpn-v0.2.0`), its checksums in the extension
package, an AutoByteus beta, the package `private-network-autobyteus` (1.1.1; the release of 1.1.0 failed and published
nothing), its catalog entry and the catalog; then a check of the published parts. No stable release.

## Project Release Guide

- Release guides: `RELEASE.md` of this repository (as on `origin/personal` `41c3abd729`), and the "Releasing" section of
  `AutoByteus/autobyteus-extensions`' `README.md` (`main` `8c817ef`).
- `AutoByteus/autobyteus-extensions`' `RELEASE.md` (`4c58c8b`) for the package and catalog. The approval it asks for
  is `REQ-010` and `AC-012`, which cover both. No deviation.
- Guide change in this ticket: "AutoByteus VPN program" in `RELEASE.md` (docs sync report).

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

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
- Evidence relied on: the execution report (API-REV-002, confidence 95%) and the files below; for the release fix,
  API-REV-003 (95%) and CRR-006.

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
| AC-012 | section 6 below | beta published, 1.1.1 in the public catalog, notes name the new path, nothing stable | Proven |
| Release fix | API-50 to API-53, CRR-006 | the failure reproduced on Node 22.24.0; 261 of 261 with the fix; 1.1.1 differs from 1.1.0 in the version line | Proven |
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
- Docs updated: `RELEASE.md`; in autobyteus-extensions, `TESTING.md` (API/E2E's rules, reviewed in CRR-006; delivery
  corrected one sentence)

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, before the final commit
- Archived ticket path: `tickets/done/autobyteus-951-phone-vpn-path/`

## Version / Tag / Release Commit

- VPN program: `vpn-v0.2.0` at `00d00b5` (`AutoByteus/autobyteus-tailscale`).
- AutoByteus beta: `v1.5.21-beta.14`, release commit `df43c6d928`.
- Extension package: `private-network-autobyteus-v1.1.1` at `7767471e3c`, SHA-256
  `a8e0dbe37635e54e608c22c0995d189efb97b914fe5456a24a0923ff8b4de3be`. The tag `private-network-autobyteus-v1.1.0` stays at
  `dbd64c6a8e` with no release.
- Catalog entry: `4df5580`, on the extensions' `main` by `5b9ab29f50`.

## Repository Finalization

- Bootstrap context source: the design spec's Change Sequence, "Release order".
- **Program** (`AutoByteus/autobyteus-tailscale`): `00d00b5` pushed to `main` by fast-forward from `316b242`.
  `Completed`.
- **Extensions** (`AutoByteus/autobyteus-extensions`): pins `5223671` on the ticket branch, merged `--no-ff` into `main`
  `8c817ef` as `dbd64c6a8e`, tree equal to the ticket branch; gitleaks and privacy scan clean before the push.
  `Completed` for the source; the package release is below.
- **Extensions, second round:** `codex/autobyteus-951-release-test` merged as `7767471e3c`,
  `codex/autobyteus-951-catalog` as `5b9ab29f50` and `codex/autobyteus-951-testing-doc` as `ae4dba9a29`, each `--no-ff`
  with a tree equal to its branch, gitleaks and the privacy check clean before each push. `main` is `ae4dba9a29`.
- **Workspace** (`AutoByteus/autobyteus-workspace`): ticket branch pushed (`d8866112dd`), merged `--no-ff` into
  `origin/personal` `41c3abd729` as `d538f35f71`, release commit `df43c6d928`, pushed to `personal`, then the tag.
  These records follow in a later commit on `personal`. `Completed`.
- Commit identity: delivery commits and tags are `Delivery Engineer <delivery-engineer@localhost>`. Commits the other
  roles made carry this computer's default git address, as earlier work on these repositories does (`autobyteus-944`
  `FU-001`); history was not rewritten.
  Before their first push, the two fix commits (`561784c` to `1c1f6a6`, `d2067fe` to `e530b12`) and the two round 3
  record commits (`f7cd5353ef` to `14fd20f521`, `eb4a13cbbd` to `c39c374e55`) were moved to
  `AutoByteus Team <software-engineering-team@localhost>`; trees, dates and messages are identical. The round 3 reports
  cite the old IDs. The round 3 records and release notes reached `personal` in `45e6a95400`.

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

### 5. Package, catalog entry, catalog — `Completed` as 1.1.1

The release of 1.1.0 failed (ours, test code):

- "Release an extension" run 51891634812, step "Test", attempts 1 and 2 identical on Node 22.24.0:
  `... generated asynchronous activity after the test ended ... TypeError: Cannot destructure property 'socket' of
  'parser.deref(...)' as it is undefined`; 261 pass, 1 fail. Pack and publish were skipped.
- Classification: ours (a second identical failure). The same commit passed on Node 22.23.1 here.
- Action: API/E2E reproduced it: a test downloaded while `setTimeout` was faked. It now installs first and the file
  refuses the old order on every Node version (`1c1f6a6`); `TESTING.md` says to test with the job's Node. No product
  code changed. Reviewed: CRR-006. The tag stayed; the package went out as 1.1.1 (`e530b12`, the version line only).

Package:

- Before the tag: the manifest says 1.1.1, the tag was unused, all five program checksums are in the published
  `SHA256SUMS`.
- Run 51901948800, attempt 1, success: Node 22.24.0, 261 of 261, then Pack and Publish.
- Public download: the checksum matches and the six files equal the tag's. GitHub shows this release as the repository's
  "Latest" despite `--latest=false`; nodes read the fixed `catalog` release, not "Latest".

Catalog:

- The entry goes from 1.0.0 (contract 6) to 1.1.1 (contract 9) with the new address and SHA-256; the other six entries
  are unchanged. `check-catalog` ok for all seven; `npm test` on the branch 260 pass, 1 skipped.
- Rehearsed before listing: the released `beta.14` server on a copy of the test node's data, the new list signed with a
  throwaway key. Update 1.0.0 to 1.1.1, the earlier phone the same device and connected, a new phone added and connected.
- Run 51902397337, success. The public list equals `main` byte for byte and its signature verifies with the repository's
  and the app's built-in public keys. A download seconds after the run returned the previous list with the new signature,
  which did not verify (cache propagation); the next one, at 06:24:05, was consistent.

### 6. The published parts (`AC-012`) — `Completed`

Released Docker images and the public catalog, no override, on a test machine of delivery's own:

- `beta.13` with 1.0.0: a phone added the old way connected. The same data on `beta.14` before 1.1.1 was listed:
  `outdated: true`, the VPN kept running and the phone stayed connected.
- With 1.1.1 listed: the update took about 2 s; `outdated: false`; the earlier phone reconnected as the same device; a
  phone added through the page's `addPhone`, its code read back from the QR rows, connected.

The published Mac app `beta.14` (notarized; the zip matches `latest-mac.yml`) on a macOS 26.6.2 virtual machine:

- Extensions offered AutoByteus VPN 1.1.1; Install and Start worked.
- **Add a phone** showed "Step 1 of 2" and one WireGuard code. A stand-in phone read it from a screenshot and connected;
  the page went on by itself to "The phone is on your VPN." with **Next: connect AutoByteus**.
- Phone Setup opened on the AutoByteus VPN tab. "Turn on and show QR code" showed "Step 2 of 2" and one code, which
  points at `http://10.94.0.1:8000/mobile`; that address opened over the VPN (HTTP 200).

The notes of `beta.14` name the update to 1.1.1 and the new way to add a phone. The workspace's "Latest" is still
`v1.5.20` and Docker `:latest` is unchanged.

Not tried: a real phone or the phone app against the published parts, the APK installed from the release, an iPhone, a
router or a connection from outside (the stand-in reached the test Mac through a relay between the two virtual
machines). The test Mac's System Integrity Protection was off (its base image), so nothing follows about macOS prompts.

## Post-Finalization Cleanup

- Removed the four ticket worktrees (one workspace, two extensions, one program) and deleted the ticket branches, local
  and remote, in the three repositories after checking each was merged; none is left on a remote. Only build outputs
  existed solely in the worktrees.
- Deleted both test machines. Delivery's scratch folder `/tmp/dlv951` is deleted after this commit.
- The user's checkouts, fast-forward only: `autobyteus-extensions` `3dc7559` to `ae4dba9`, `autobyteus-network`
  `316b242` to `00d00b5`, both clean. The workspace checkout follows this commit; the terminal message says to what.

## Release Notes Summary

- Release notes artifact: `release-notes.md` (its "What you need to do" is on `beta.14`'s notes)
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

- Verification complete: `Yes` (`AC-011`, trying it with his own phone, is the user's)
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: none
- Successful terminal package eligible for return: `Yes`
