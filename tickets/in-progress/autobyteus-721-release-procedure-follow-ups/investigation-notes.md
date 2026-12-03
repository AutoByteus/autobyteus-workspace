# Investigation Notes — autobyteus-721: release-procedure follow-ups of beta.8

## Investigation Meta

- Package `autobyteus-721-release-procedure-follow-ups`; Task autobyteus-721 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), assigned 2026-12-03 by `/project_task_manager`. Origin: FU-719-01…04 (`/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.8-autobyteus-719-20261203/follow-ups.md`).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-721-release-procedure-follow-ups`, branch `codex/autobyteus-721-release-procedure-follow-ups`, base `origin/personal` @ `251999bb7f` (fetched 2026-12-03, contains v1.5.15-beta.8). Finalization target `origin/personal`.
- Authorities read: `requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`, `architecture-design.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; `DESIGN.md` (rules 1–13, anti-patterns, project documents), `RELEASE.md` (signing readiness, checks before tagging, cutting the release, beta notes, watching the rollout), `TESTING.md` (row "Docker launcher on Windows", rule 11).
- Safety: every GitHub call was read-only. The private key and the environment secret's value were never read; only the public variable and metadata. Nothing was tagged or released, and no Docker was used.

## How each finding was established

`Read` = source read; `Reproduced` = the real command run; `Measured` = counted from real data.

## FU-719-01: the desktop signing-readiness gate

### What the gate is (Read)

- `scripts/desktop-package/check-release-trust.mjs`. `check()` (L86-100) walks successful `release-desktop.yml` tag-push runs, newest first (up to 60, L74-85), or the one in `DESKTOP_RELEASE_WITNESS_RUN_ID`. It returns the first that `verifyWitness()` accepts (L27-57): a successful official tag push; the exact signer job and step on that attempt; key and environment metadata older than the job start; tag → commit; **the five pinned files' digests at the witness commit equal `codePins`** (L13-19, L42); both Linux `.release.json` records verify under the configured public key.
- Purpose (RELEASE.md L26-44): "A secret name cannot establish that its bytes match": the witness proves that the protected environment's private key signs records that verify under the public anchor builds embed, with reviewed signing code. "Signer-side equality checks remain mandatory": every release's signer job checks private/public equality itself.
- Callers: `scripts/desktop-release.sh` L184 (`release`) and L234 (`beta`), before the version bump and the tag, in a clean worktree on the release branch (`ensure_clean_worktree`). The release commit adds only `autobyteus-web/package.json`, the release notes and `released-migration-order.json`, never a pinned file. `generate-desktop-signing-key.mjs` L11, L36 uses `check()` as `existingWitness` for a rotation (`--replace`): it needs only the key proof.
- `codePins` comment (L10-12): "Reviewed at a728fbcad3: tag-only push entry, tagged checkout, protected job, private/public equality and verification of both final images. Review changes to these pins."

### The cause (Read + Reproduced)

- The pins are compared **only with the witness commit**, never with the commit about to be tagged. A change to a pinned file is therefore never reported: it only stops new releases from serving as witnesses, and the gate silently falls back to older ones.
- `release-desktop.yml` digest: `70da7849…` at `a728fbcad3` and at `7ad305aeb0^`, `8eea9e62…` from `7ad305aeb0` (2026-11-21) on. The other four pinned files are still equal to their pins at `251999bb7f` (shasum, Measured).
- `git diff a728fbcad3 HEAD -- release-desktop.yml` = only `7ad305aeb0`: two added steps, "Verify Linux x64/ARM64 AppImage runs in a clean Ubuntu image", in the two Linux **build** jobs. Triggers, permissions, the signer job, its environment and its steps are unchanged (Read).
- Reproduced: `node scripts/desktop-package/check-release-trust.mjs` at `251999bb7f` (process-only HTTPS rewrite of the `github.com-ryan` alias) → exit 0, witness run `44901757001` (v1.5.14-beta.6).
- Reproduced (temporary uncommitted diagnostic, reverted: workflow pin set to `8eea9e62…`): the same command → exit 0, witness `v1.5.15-beta.8`, run `47051619179`, sha `0aa999bdc2`, fingerprint `e26a2e74…`. So the workflow pin is the only reason the newest release cannot be the witness. `git status` was clean afterwards.

### What the releases were really checked with (Measured, from the release records)

| Releases | Witness the gate reported |
| --- | --- |
| v1.5.14-beta.4 / beta.5 / beta.6 | v1.5.14-beta.3 / beta.4 / beta.5: the witness moved forward with each release |
| v1.5.14-beta.7 … beta.10, v1.5.14 (stable), v1.5.15-beta.1 … beta.8 (13 releases) | **v1.5.14-beta.6, run 44901757001**, every time |

Sources: `release-deployment-report.md` of each `release-v1.5.14-beta.*`, `release-v1.5.14-*`, `release-v1.5.15-beta.*` record and of `autobyteus-661-private-network-autobyteus-661-20261201` (v1.5.15-beta.7) under `/Users/normy/autobyteus_org/autobyteus-delivery-records/`.

### The published signatures, verified now (Measured, read-only)

- Probe `probes/verify-published-linux-signatures.mjs` (this ticket): for each tag it reads the public variable `DESKTOP_RELEASE_PUBLIC_KEY` (updated 2026-11-20T07:17:52Z), downloads only the two `.release.json` files and their `.sig` files into memory, and checks each with the repository's `verifyRecord`. It also compares each signed record's `size` and `sha256` with the AppImage asset's size and the `digest` GitHub lists.
- Result `probes/published-linux-signatures.txt`: v1.5.14-beta.6 through v1.5.15-beta.8 (14 releases, 28 records): **ALL VERIFIED**. Every signature verifies, every version and architecture matches, and every record matches its AppImage.
- So nothing unsafe was shipped. Each release's signer job did its own equality and verification. The gap is that the gate did not notice the signing code changed.

### Consequences if left (Read)

- A change to the signer job, its triggers or its environment would reach a tag without any check saying the signing contract changed.
- The witness only ages. A new secret or environment (`updated_at` after the witness's job start, L40, L90) would leave no eligible witness, and no new release could become one: the gate would block every release with no way forward but editing pins under pressure.

## FU-719-02: asset count (Measured)

- `RELEASE.md` L432: "a complete release has 23". `gh release view <tag> --json assets`: v1.5.15-beta.8, beta.7, beta.6, beta.5 and v1.5.14 each have **27**.
- The 27 for beta.8: 2 Android (APK, `.sha256`); 6 Linux (2 AppImages, 2 `.release.json`, 2 `.sig`); 8 macOS (2 `.dmg`, 2 `.zip`, 4 blockmaps); 1 Windows `.exe`; 6 server packages; 4 `latest*.yml`. 2 + 6 + 8 + 1 + 6 + 4 = 27.

## FU-719-03 and FU-719-04: starting the Windows checks (Read + Measured)

- `docker-launcher-windows.yml`: `push` to `personal` and `codex/autobyteus-661-**` with path filters, `pull_request` with path filters, no `workflow_dispatch`; `permissions: contents: read`; no secrets used.
- `private-network-windows.yml` has the same shape: `push` only to `codex/autobyteus-661-**`, `pull_request`, no `workflow_dispatch`. These are the only two workflows with `pull_request` and no `workflow_dispatch` (grep over `.github/workflows`).
- No remote `codex/autobyteus-661-*` branch exists (`git ls-remote --heads origin 'codex/autobyteus-661-*'`: empty). The pattern served only 661's ticket branch; 719 used it as a workaround (a temporary branch at an older commit, fast-forwarded, to trigger the path filter).
- The default branch is `personal` (`gh repo view`), so a `workflow_dispatch` merged there can be started for any ref (`gh workflow run docker-launcher-windows.yml --ref <branch>`).
- FU-719-04's cause: with no manual start, 623 opened draft PR #3 only to trigger `pull_request`. GitHub marks an open PR merged when its commits reach the base branch, and the generated beta notes list merged PRs. PR #3 is now merged (`gh pr list --state merged`: #3, 2026-12-02T11:29:55Z, title with "do not merge"). No PR is open today.
- TESTING.md L44 (row "Docker launcher on Windows") names the `codex/autobyteus-661-**` trigger. TESTING.md rule 11 (L689-693) requires a passing Windows run for a PowerShell launcher change. RELEASE.md does not mention these workflows.
- Stable notes are curated (`release-notes.md`), not generated, so FU-719-04 affects betas only.

## Supplemental Artifact Inventory

| Path | Purpose | Related IDs | Status |
| --- | --- | --- | --- |
| `probes/verify-published-linux-signatures.mjs` | Read-only verification of published Linux release records | REQ-004, AC-005 | Kept; reusable |
| `probes/published-linux-signatures.txt` | Its result for v1.5.14-beta.6 … v1.5.15-beta.8 | REQ-004, AC-005 | Evidence |

## Unknowns

- Whether `gh workflow run` on a ticket branch works before the dispatch trigger reaches `personal`. GitHub documents that the workflow must be on the default branch, and the file on `personal` has no `workflow_dispatch` yet. Proof on the ticket branch is attempted; otherwise it is proven after the merge (AC-008).
