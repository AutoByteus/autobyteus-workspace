# Delivery / Release / Deployment Report (autobyteus-760)

## Release / Publication / Deployment Scope

Release request, no change to the software: beta v1.5.16-beta.1 (736 Your VPN, 739 Computers, 101 any file type
as a context file), then the Your VPN extension 1.0.0 and the signed extensions catalog. Paths below are relative
to this folder.

## Project Release Guide

- `RELEASE.md` at the repository root, last changed in `f40cb87d18`; for the extension, also the
  `AutoByteus/autobyteus-extensions` README.
- Deviations: the beta notes carry "What changed" and "Known gaps" besides the guide's "What you need to do" (the
  generated notes were only the changelog line); the Docker step of the Computers notes was worded for a beta
  (FU-001).
- Proposed guide fixes: none.

## Handoff Summary / Docs Sync / Integration Refresh / Verification

Not applicable to a release request. The finalization branch started at `origin/personal` `91bbf0131f`, which did
not move before the tag. The guide's checks are the verification.

## Release Decision

- Beta, extension and catalog. The founder (2026-12-08, to the Project Task Manager): "Let's do the tickets on 760
  please", covering all three public steps (`release-request.md`).
- The founder merged the skills PR `AutoByteus/autobyteus-skills#12` on 2026-12-08, which the Computers delivery
  named as needed before the release that ships it.

## Checks Before Tagging (on `91bbf0131f`)

| Check | Result | Evidence (`evidence/delivery/`) |
| --- | --- | --- |
| Desktop signing readiness | Pass (witness v1.5.15-beta.14, run 47835900380) | `pre-tag-signing.log` |
| Licensing, repository hygiene | Pass | `pre-tag-licensing.log`, `pre-tag-hygiene.log` |
| Secret Gate `v1.5.15..HEAD` | Pass | `pre-tag-secret-gate.log` |
| Release smoke check | Pass, 13/13 (claude haiku, codex gpt-5.6-luna, grok grok-4.7) | `pre-tag-release-smoke.log` |
| Extensions catalog and applications listing | Pass | `pre-tag-lists-check.log`, `pre-tag-listing-node-check.log` |

No new Docker build-only run: the only image and dependency-manifest changes are Computers', whose delivery ran
one (48008276273) and no later merge touched them.

## Version / Tag / Release Commit

- `1808cfa4f2` (ticket folder), `3761d5333e` (`chore(release)`: 1.5.16-beta.1 and `20261207_sandboxes_to_computers`
  recorded as released), annotated tag `v1.5.16-beta.1`. Pushed to `personal` and the tag at 2026-12-08 13:30 UTC.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: Project Release Guide.

| Pipeline | Run | Result |
| --- | --- | --- |
| Desktop Release | 48070871565 | success on attempt 2 |
| Android APK Release | 48070871481 | success |
| iOS App Store Connect Release | 48070871445 | success on attempt 2; uploaded as 1.5.16 (383) |
| Server Docker Release | 48070871632 | success |

| Failed Run And Job | Classification | Log Lines | Action | Result |
| --- | --- | --- | --- | --- |
| 48070871565, Build macOS ARM64 | Platform | "The job was not acquired by Runner of type hosted even after multiple attempts"; no runner, no steps | `gh run rerun --failed` after the run ended | Passed |
| 48070871445, Build And Test iOS App | Platform | "The test runner hung before establishing connection"; no test failed | `gh run rerun --failed` | Passed |

- Published artifacts (`public-side-check.log`): GitHub pre-release with 27 assets, update files uploaded after the
  server packages and naming 1.5.16-beta.1; "Latest" stays v1.5.15; Docker `:1.5.16-beta.1` = `:beta`
  (`sha256:889d5a50…`), `:latest` unchanged (`sha256:a5e0ed79…`); the Linux ARM64 AppImage's signed record
  verifies; the macOS ARM64 app is notarized and stapled; the server package's signature verifies.
- The two runs left "queued" since v1.5.15 (47900418451, 47900420621; 756's FU-006) still have no jobs.

### Your VPN extension and catalog

- Tag `private-network-own-vpn-v1.0.0` (annotated) on `ad34684`; run 48086079291 success. The package
  (SHA-256 `c1b7414359f38b81eb4a4c61d20710e16e8018ad7cedea071d79c761ceccad37`) holds three files, identical to the
  tagged commit.
- Before publishing the list, the released 1.5.15 server was given a throwaway-signed catalog with the new entry: it
  verified it, left Tailscale as before and marked Your VPN `newerAutoByteus`
  (`catalog-1515-server-candidate-check.json`).
- Catalog entry `627cf13` on the extensions `main` (repository check ok, 37/37 tests); "Release the catalog" run
  48086298861 success. Published bytes equal `catalog.json`; signature valid under the app's built-in key; the
  Voice Input and Tailscale entries are unchanged (`catalog-published-check.log`). The public address served the
  previous list from GitHub's cache for about 90 seconds.

### Checks of the released versions (test setups only)

| What | Where | Seen |
| --- | --- | --- |
| Beta lists and installs Your VPN; Voice Input and Tailscale unchanged | released macOS ARM64 beta, isolated instance | Listed under Network providers, installed; "Not ready: No VPN found on this computer" (`screens/mac-beta-*.png`) |
| What 1.5.15 shows | released 1.5.15 macOS app, isolated | "Not available", "Needs a newer AutoByteus. Update AutoByteus to install Your VPN 1.0.0."; no Install (`screens/mac-1515-extensions.png`) |
| Every label in Alex's steps, and the connection | released Linux ARM64 desktop beta and released server package in two throwaway containers on a real WireGuard network | Install, Use this network, Visible on my VPN, Found on your VPN, Create access code, Control, Add node by code (address filled in), open the node's window, Pair ("Paired over Your VPN") (`screens/lab-*.png`) |

- The test "Mac mini" was a bare server, so its row reads "Server version unknown"; a desktop app's node reports
  its version (`node-update-routes.ts`).
- On macOS only listing, installing and the "no VPN" state were seen. This Mac's Tailscale address (100.64/10) does
  not count as a VPN, by design.
- One test screenshot of the access-code panel showed the code's QR form, which my text masking did not cover. It
  was shown in this run's tool output, was deleted before any commit, and the test node it belonged to was removed
  minutes later.
- The test containers and network are removed. After the tests the founder's three nodes, volumes and networks
  were as before
  (`docker-before-tests.txt`, `docker-after-tests.txt`; the two containers that differ belong to other work).
  The test apps' sandbox migration was skipped ("This node has no sandbox data").

### Not tested

- The official WireGuard app on macOS; Windows with all traffic through the VPN; phones over a VPN.
- A real connection between two Macs.
- A switch between the real Tailscale extension and Your VPN.
- AutoByteus in Docker cannot use Your VPN (by design).

## Release Notes Summary

- `release-notes.md` is the published beta body without the changelog line. Status: `Updated`.
- Short steps for Alex: `steps-for-alex.md`.

## Deployment Steps / The founder's own machines

- His desktop updated itself to 1.5.16-beta.1 at 2026-12-08 15:01 UTC and restarted AutoByteus. Not done by this
  delivery.
- His three Docker nodes refused the in-place update at 15:03 UTC (`NEEDS_NEW_IMAGE`: system level 3 needed, 2
  provided). He then asked for the update himself ("could you do the update please"; "you can run the autobyteus
  command i think"; about open agent sessions on 8001: "no worries, dont care about them, our application support
  hot start. just do the update"). This replaces the request's "no change to his Docker nodes".
- `autobyteus-docker upgrade --all`, 15:04:39 to 15:07:29 UTC, exit 0: all three containers recreated on
  `:beta` (`sha256:889d5a50…`), named volumes kept; the launcher removed two unused old server images. At
  15:07:33 all three answered; each reports 1.5.16-beta.1 running (8001, 50433, 8003);
  `20261207_sandboxes_to_computers` found nothing to convert and no migration entry failed.
- Plain `upgrade --all` was used instead of the app's suggested `--tag 1.5.16-beta.1`, so the nodes stay on the
  `beta` channel (FU-005).
- Not checked: whether the agent sessions that were open on 8001 resumed.

## Environment Or Persisted-Data Transition Notes

- `20261207_sandboxes_to_computers` ships for the first time in this beta (approved in 739). Going back to an older
  version is not supported; the notes say so.

## Rollback Criteria

Fix forward with the next beta. The catalog entry can be removed and the catalog released again; installed copies
of the extension stay installed.

## Repository Finalization

- App repository: finalized on `finalize/release-beta-vpn-760` from `origin/personal`; the ticket folder and the
  release commit are on `personal` (`1808cfa4f2`, `3761d5333e`), and these records in the commit after them. The
  founder's checkout (`autobyteus-workspace-superrepo`, `personal`) is fast-forwarded after that push; its own
  uncommitted work is left alone.
- Extensions repository: `main` at `627cf13`; the founder's checkout there is fast-forwarded to it.

## Post-Finalization Cleanup

- Done right after this record's push: the ticket worktree, the local `finalize/` and `codex/` branches and
  `/private/tmp/dlv760` (test apps, downloads, clone) are removed. The test containers and their network were
  removed after the tests.

## Final Status

- Verification complete (the guide's checks): `Yes`.
- Release complete: `Yes` (beta, extension, catalog). Unresolved blocker: `None`.
- Successful terminal package eligible for return: `Yes`.
