# Delivery / Release / Deployment Report: Desktop Control (autobyteus-60)

Status (`DR-004`): **released.** AutoByteus `v1.5.21-beta.8`, extension `desktop-control` 1.0.0 (contract version 7) in
the signed catalog, and the Computer Use Operator update. Task size `Large`, architectural risk `High`, reviewed route.
History (`DR-001` blocked on the contract number, `DR-002` and `DR-003`) is in `delivery-revision-record.md`.

## Release decision

`Beta`, decided by the user (DEC-009, DEC-013, 2026-12-25): release now, without waiting for his desktop check.

## Release guide

`RELEASE.md` on `origin/personal` (last changed by autobyteus-945) and the extensions repository's `RELEASE.md`.
Deviations: none. The ticket-documents notice to the Project Task Manager went out before the merge, without waiting
(the Solution Designer confirmed no clearance is needed).

## Verification before the merge

Evidence `Sufficient` (API/E2E rounds 1 to 5; `handoff-summary.md`). `origin/personal` `19397e0ec8` and extensions
`origin/main` `3dc7559` were the validated bases, so no rerun was owed. Contract version 7 was free.

## Repository finalization

| Repository | Merge into target | Pushed |
| --- | --- | --- |
| core, `origin/personal` | `0316e1c40b` (ticket tip `f1b965dcae`), then release commit `1ef51a4a18` | Yes |
| extensions, `main` | `4a15cc4` (ticket), `3fead52` (catalog entry) | Yes |
| agents, `main` | `48ab026` | Yes, after the app release |

Ticket folder moved to `tickets/done/` before the merge. No ticket branch was pushed.

## Checks before the tag (merged state `0316e1c40b`)

| Check | Result |
| --- | --- |
| Licensing, artifact hygiene | Pass |
| Secret Gate `v1.5.21-beta.7..HEAD`, 60 commits | Pass |
| Desktop signing readiness | Pass |
| Release smoke | First run failed, second passed all 15 rows (`evidence/delivery/DR-004-release-smoke-summary.log`) |
| Signed-in Grok 2.0.25 turn | Pass; on-demand use unchanged |
| Extensions catalog key and assets | Pass |
| Applications listing | `verified`, 2 entries |

First smoke run: the two Grok version rows failed with `SECRET_VAULT_UNAVAILABLE`. Cause: an earlier test run in the
worktree had left the test database template group-writable, which the vault refuses. The ignored file was removed and
the whole smoke rerun under `umask 022`. No product change.

## AutoByteus release

`v1.5.21-beta.8`, pre-release, https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.21-beta.8

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 51731933304 | Success |
| Server Docker Release | 51731933412 | Success (`amd64`, `arm64`) |
| Android APK Release | 51731933392 | Success |
| iOS App Store Connect Release | 51731933328 | Success |

30 release files; the four `latest*.yml` are newer than the six server package files. Generated notes; no ticket in the
release has a user action.

## Extension, catalog and operator

- Package: tag `desktop-control-v1.0.0` on `4a15cc4`, run 51737664795, published 06:14:35 UTC, not "Latest". SHA-256
  `618194f2dd7b9eb18030b28f82af08d51262e7ce2f5b1a6a31025a9f51bd6b12`: equals its `.sha256` and the package built during
  implementation; its 6 files equal the tagged source.
- Catalog: run 51737998313, published 06:17:02 UTC. The public file equals `main`; the signature verifies with the
  repository key and with beta.8's built-in key; 6 earlier entries unchanged, `desktop-control` added.
- Operator: `autobyteus-agents` `main` `48ab026` lists the six desktop tools.

### Pipeline failures and triage

| Run | Failing test (Shared File System, not changed by this ticket) | Classification | Action and result |
| --- | --- | --- | --- |
| 51737664795 (package) | `turned off while an unmount that fails is still going on...`: a 5-second wait timed out | Unclear | One rerun: pass. Locally 8 of 8 |
| 51737998313 (catalog) | `a disk macOS refuses is said at the form...`: `A folder is being shared.`; the test does not wait for the first attempt to end | Unclear (test timing) | One rerun: pass |

Both failed in the test step, so nothing was packed, signed or published by the failed attempts. Follow-up FU-014.

## Acceptance criteria after release

- AC-011: **proven** on the released versions with the real signed catalog
  (`evidence/delivery/DR-004-ac011-released-versions.log`): beta.7 says it needs a newer AutoByteus, refuses the install
  and writes nothing; beta.8 verifies the catalog and installs the version 7 package. In a container it reports "Not
  available on this desktop", as expected. Published server images, `/.dockerenv` removed so the node is offered the
  extension, the server started directly with a throwaway owner credential.
- AC-007, AC-010, last part of AC-002: **after release, by the user** (DEC-013). Not verified on his desktop. He updated
  to beta.8 at about 06:23 UTC.

## Known gaps

Physical screens and GPU are untested until the user tries it. FU-011 (a look without a picture, cause unknown). One
`CEL-01` test server start failed without a known cause during validation, then passed twice. Remove of an Off Shared
File System connected to another computer was run by validation with a stand-in only.

## Environment or persisted data

`Not Affected`; no delivery action.

## Rollback

A fault is fixed forward: a new beta, or a new package version and catalog entry. Published tags are not moved. Users can
press Remove on the card, which takes away the permission and the extension's files.

## Cleanup

Removed: the test virtual machine (10 GB), the tickets' scratch folders, the test desktop image, my two release test
containers and their images, the extensions ticket clone and the agents ticket worktree. The user's `autobyteus-agents`
and `autobyteus-extensions` checkouts are at `main`. After this record is pushed: the core ticket worktree, the local
ticket branches, delivery's temporary folder, and a fast-forward of the user's main checkout.

## Safety

Nothing from delivery opened a prompt, took a picture or sent input on the user's desktop. Release tests ran without
desktop session variables.

## Final status

Verification, repository finalization, release and deployment: complete. The user's own check stays open by DEC-013 and
does not block completion.
