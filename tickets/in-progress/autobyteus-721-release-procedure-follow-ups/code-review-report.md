# Code Review Report — autobyteus-721, round 1 (the release-procedure follow-ups of beta.8)

## Review Round Meta

- Entry point: Implementation Review (IR-001). Full review.
- Branch `codex/autobyteus-721-release-procedure-follow-ups`, base `251999bb7f`. Commits:
  - `9a68c5a725`: gate and tests;
  - `394f4eaf76`: workflows and TESTING.md row;
  - `2280db8890`: RELEASE.md, held for the founder's yes;
  - `d4bd1b5970`: docs.
- Nothing is pushed.
- Authority: requirements SR-002 (`Approved`), the design spec, and ARCH-REV-001. Medium / High, confirmed.

## Production paths traced

| Path | Result |
| --- | --- |
| SP-1, pre-tag gate (REQ-001) | **Correct.** The CLI main checks the origin URLs, then `checkSigningCodeToTag()`, then `check()`, all inside one `try`, so any refusal sets exit 1 before `desktop-release.sh` bumps or tags. `committedDigest` hashes `git -C <repo root> show HEAD:<file>`, so uncommitted edits cannot pass it. A git failure, including `ENOBUFS` past 1 MiB, refuses through `requireState` and never counts as a match. The refusal names every differing file and says "no tag created". HEAD is the right commit, because the release commit adds no pinned file (ASM-001, from the design's read of `desktop-release.sh`). |
| SP-1, witness (REQ-002, BEH-002) | **Correct.** `verifyWitness` reads the five digests at the witness commit and requires one listed version to equal all five (`proof`, so the refusal is the existing "not yet proven" one). Every other witness check is unchanged, and `signingCode` names the version. `check()`'s signature is unchanged, so rotation's `existingWitness` (`generate-desktop-signing-key.mjs`) is untouched (AC-010). |
| SP-2, drift test (REQ-005) | **Correct.** Test (f) hashes the files on disk and calls the same check. **Verified myself:** appending one line to `scripts/validate_linux_updater_metadata.py` made (f) fail with "…not the latest reviewed version: scripts/validate_linux_updater_metadata.py…". I reverted it, and the tree is clean. |
| Reviewed versions (REQ-002/003) | **Correct.** I computed the five files' sha256 at `a728fbcad3`, `7ad305aeb0` and HEAD myself. Version 1's digests equal `a728fbcad3`. Version 2 differs only in the workflow (`8eea9e62…`) and equals both `7ad305aeb0` and HEAD. `git log a728fbcad3..HEAD` over the five files lists only `7ad305aeb0`. |
| **My review of `7ad305aeb0` (REQ-003)** | **Agreed: nothing reviewed changed.** The diff adds one step to each Linux build job ("Verify Linux x64/ARM64 AppImage runs in a clean Ubuntu image", at `build-linux-x64` L449 and `build-linux-arm64` L568). Neither job has an `environment:` or `secrets.*`; those appear only in the macOS jobs and in `sign-linux-desktop` (L654-L673). The step runs `verify-clean-image-runtime.mjs` with the AppImage bind-mounted `readonly`. Triggers, permissions, the signer job, its environment and steps, and `publish-release` are unchanged. One note: `verify-clean-image-runtime.mjs` is not pinned, but the build jobs already run unpinned build code that produces the signed images. The signer job's own equality and verification checks are the trust boundary there (DEC-721-02). So it adds no new trust. |
| Workflows (REQ-007, QR-002) | **Correct.** `workflow_dispatch:` is added to both. The 661 patterns are removed; `private-network-windows.yml`'s `push:` block goes whole (it fired only on 661 branches), and `pull_request` stays. `permissions: contents: read` and the jobs are unchanged, and no secrets are used. actionlint is clean (handoff). |
| RELEASE.md (`2280db8890`, alone) | **Matches the design's three texts word for word** (23 → 27; the pin sentence; the hand-start/close-PR bullet after the Secret Gate block in Finalization Target). It is its own commit, as REQ-009 requires. |
| TESTING.md row | **Correct**, with the design's text. |

## Structural / Design Checks

- One owner (`check-release-trust.mjs`) holds the versions and both checks. `checkSigningCodeToTag` sits outside `check()` so that rotation is unaffected, as designed.
- No alias for `codePins`: `git grep codePins` finds only ticket documents.
- Dead code: none. `signerFiles` is the shared literal of the four unchanged files. `committedDigest` is exported and used by the CLI (the default `digest`).
- Size: the script is 139 lines.

## Checks I ran

- `env -i` with a resolved (`pwd -P`) TMPDIR and HOME: `node --test scripts/desktop-package/*.test.mjs`: **84/84 pass**.
- The drift mutation above, reverted.
- The digests at three commits; the `7ad305aeb0` diff and the job and secret map of `release-desktop.yml`.
- No GitHub call, no tag, no key; the real gate run (AC-002) and AC-001's scratch commit are API/E2E's.

## Nits (no action required)

- RELEASE.md L42 leaves a short line ("Signer-side equality") before the paragraph continues. Rewrapping it would read better, but the text is the founder's to approve as it stands.
- TESTING.md row: "pull requests" could say "pull requests touching the launcher", since the PR trigger is path-filtered.
- Test (f)'s refusal text says "at the commit to tag" while it checks the working tree. It is the shared message, and the test name says what it checks.

## Follow-ups

- FU-721-01 (the 27 provisioning cases fail with an unresolved macOS TMPDIR, also on the base) is correctly outside this ticket and marked urgent. Its empty "Sent" column was deliberate. Under the PM rule of 2026-12-03, a test that fails on the base goes into `follow-ups.md` and the handoff and is sent with the ticket's result; only a product data-loss or security defect goes at once. The row now says so (`362c25e0cb`). Resolved, no action.

## Findings

None.

## Latest Authoritative Result

- **Pass** (CRR-001). Medium / High. Next: `/api_e2e_engineer`:
  - AC-001: the real CLI on a never-pushed scratch commit;
  - AC-002: the real gate on the head;
  - AC-006: the drift mutation through the full suite;
  - AC-008: dispatch, possibly only after the merge;
  - TESTING.md's signing-file rule.
- RELEASE.md (`2280db8890`) stays unmerged until the PM passes on the founder's yes.
