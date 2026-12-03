# Handoff Summary — autobyteus-721 (round 1 delivered; round 2 held)

## What this ticket does

- **The desktop signing-readiness gate now checks the commit it is about to tag.** Before, it compared the five reviewed signing files only with an old release it used as a witness, so a changed release workflow was never noticed (13 releases were checked against v1.5.14-beta.6). Now `check-release-trust.mjs` refuses before any version change or tag when a signing file at HEAD is not the latest reviewed version, naming the file. A witness is accepted when its code equals any reviewed version, so a reviewed change never leaves the gate without a witness.
- `reviewedSigningCode` lists two reviewed versions: `a728fbcad3` and `7ad305aeb0` (the clean-image check added to the two Linux build jobs; reviewed by implementation and the code reviewer: no signing environment, no secrets, the AppImage mounted read-only).
- A repository test (drift test (f)) fails until a changed signing file's review is appended, so the ticket that changes a file records its review.
- **Both Windows check workflows** (`docker-launcher-windows.yml`, `private-network-windows.yml`) can be started by hand: `workflow_dispatch`; the dead `codex/autobyteus-661-**` pushes are gone. `permissions: contents: read`, no secrets, a fake Docker.
- The published Linux signatures of v1.5.14-beta.6 through v1.5.15-beta.8 were verified read-only: 14 releases, 28 records, all verified (the probe is in `probes/`). Nothing unsafe was shipped.

## Round 1 (delivered) and round 2 (held)

| In this round (merged to `personal`) | Held for round 2 |
| --- | --- |
| The gate, its tests, Case 38 (`9a68c5a725`); the two workflows and the TESTING.md row's trigger text (`394f4eaf76`); the ticket's documents and evidence | RELEASE.md (`2280db8890`): the asset count 27, the reviewed-versions sentence, the hand-start line: **the founder's yes** (SR-002, the PM's ruling) |
| | TESTING.md's new signing-file row (`8fdbab7fcc`): a new rule: **the founder's yes** (the PM's ruling) |

The held commits exist on the ticket branch `codex/autobyteus-721-release-procedure-follow-ups` (local; nothing of it is pushed). **That branch and its worktree must stay until round 2.**

## What the user/founder should know

- Nothing changes for an app user. The gate is a release-time tool.
- From the next beta or stable, `desktop-release.sh` runs `checkSigningCodeToTag` first. A change to a pinned signing file needs its reviewed version appended in the same change, or the gate refuses.
- Round 2 needs the founder's yes on the RELEASE.md and TESTING.md wording.

## Verification state

- Proven: AC-001, 002, 003, 004, 005, 006, 010 (API/E2E 96%; code review CRR-001 and CRR-002 Pass; delivery's own runs on the merged tree: the real gate exit 0, 84/84 desktop-package tests, 24/24 release script tests).
- AC-008 (the manual start): **proven** by delivery on `personal` @ `59294f2dde`: `gh workflow run docker-launcher-windows.yml --ref personal` → run 47093480477 success; `gh workflow run private-network-windows.yml --ref personal` → run 47093487149 success. The push-triggered Docker run 47093409075 failed once in the runner's `Get-NetIPConfiguration` (a flake in a file the ticket does not touch) and passed on rerun: FU-721-03.
- AC-007 and AC-009 (RELEASE.md wording) and the TESTING.md signing row: held, not delivered.
- Not tested: a real tag on a changed signing file (the gate's refusal is proven on a scratch commit and by tests; no tag was made).

## Follow-ups

- **FU-721-01 (urgent: fails on the base):** 27 cases of `desktop-trust-provision.test.mjs` fail on macOS with the default `TMPDIR` (`/var/folders/…` resolves to `/private/var`), also on the base. Sent to the Solution Designer with this result, per the PM's rule.
- **FU-721-03 (not urgent; a flake found by the AC-008 runs):** the Windows launcher smoke's real `Get-NetIPConfiguration` call failed once on the push-triggered run, passed on rerun and on the manual run; make the call tolerant (a `try`/`catch` and a fallback, or one retry). Sent with this result.
- **FU-721-02 (urgent: fails on the base; found by delivery):** 2 subtests of `scripts/tests/test_desktop_release_clean_image_step.py` fail on macOS with the default `TMPDIR` (same cause); sent with this result, best done in the same Task as FU-721-01.
- Design case number: autobyteus-708 Round 2 (held) must take **Case 39** when it merges.

## Paths

- Ticket folder (on `personal` after the merge): `tickets/in-progress/autobyteus-721-release-procedure-follow-ups/`. It stays in `tickets/in-progress/` until round 2.
