# Release Report — release-v1.5.15-beta.5 (autobyteus-686): beta v1.5.15-beta.5

Status: **checks before tagging passed; tag not yet pushed** (this pre-tag version is replaced by the final report after publication).

## Release / Publication / Deployment Scope

- Release request (`handoff-release.md`): the Solution Designer, 2026-12-01 ~02:00 CET, for the Project Task Manager's Task autobyteus-686 and the founder's words of 2026-11-30 ~22:50 CET (every release = the latest `origin/personal`; the new version to include autobyteus-675 and the peer runtime switch). The gate was met (PM-verified 2026-12-01 01:52 CET). It replaces a Phase 1/Phase 2 request that was withdrawn the evening before; nothing of that request had run.
- Base `origin/personal` @ `8f293d0440`, 225 commits since `v1.5.15-beta.4` (`evidence/delivery/pretag-tickets.txt`); no `v1.5.15-beta.5` tag existed locally or on `origin`. The previous beta is `v1.5.15-beta.4`; GitHub Latest is `v1.5.14`.
- Content (first-parent merges): **autobyteus-675** one Model Routing switch (`4e56764bba`), **autobyteus-677** message sender and "New task" notice with the one-time `message-sender-marks` migration (`f47c335a44`), **autobyteus-18** peer runtime switch (`e9363062cb`), **autobyteus-654** small fixes (`40d4e0c4e3`), **autobyteus-37** application configuration and secret vault (`44bc84cd20`), **autobyteus-622** Claude Monitor/TaskStop (`5de1f1dc16`), **autobyteus-546** Rounds A and B, tests only (`5ef0fec8a4`, `24b80073db`), **autobyteus-680** Windows launcher (`a57e77f03e`), **autobyteus-674** person avatar (`fb7d6eadd9`), **autobyteus-673** context-file limit removed (`970df995c0`). Not in it: autobyteus-681 and the open follow-ups (`follow-ups.md`).
- Release-relevant files outside `tickets/` since beta.4 (`evidence/delivery/pretag-diff-scan.txt`): the `message-sender-marks` migration (5 files) and its registry entry (the first migration since beta.4); `RELEASE.md` (one paragraph, from 680); `scripts/public/docker/.../DockerRuntime.ps1` (680); the iOS app icon set drops the iPad @1x slots (546 Round A; `ios-icon:check` passes); the demo's GraphQL lists (`autobyteus-web/demo/`). **No Prisma, workflow, Docker, extensions-catalog or Android file changed.** The released migration order (`released-migration-order.json`) did not yet hold the new migration at `8f293d0440`; the release script records it.
- **Irreversible migration:** `20261130_message_sender_marks` converts stored runs once at a node's first start and cannot be rolled back (the founder's DEC-002 of 2026-11-30); the notes say so plainly in "What you need to do".

## Project Release Guide

- `RELEASE.md` at `8f293d0440` (one paragraph newer than beta.4's, from 680, about the public launcher scripts), followed end to end: the desktop signing-readiness check, the Extensions catalog check, the Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the live release smoke, then `scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.5 --no-push`.
- Deviations: none so far. Proposed fixes to RELEASE.md: none.
- Every test process ran under `env -i` with an allowlist (PATH, HOME, USER, LOGNAME, TMPDIR, `AUTOBYTEUS_TEST_VAULT`); this shell holds the host server's environment, including `DATABASE_URL`, which a test server must never inherit. No process touched the founder's app, database or nodes.

## Checks Before Tagging

| Check | Result |
| --- | --- |
| `node scripts/desktop-package/check-release-trust.mjs` (process-only HTTPS rewrite of the `github.com-ryan` alias; the shared remote is unchanged), 2026-12-01 00:55Z | exit 0; witness `v1.5.14-beta.6`, run 44901757001, fingerprint `e26a2e74…`, attempt 1 (`preflight-signing-trust.txt`) |
| **Extensions catalog check** (`catalog-check.sh`), 2026-12-01 00:56Z | **PASS**: the built-in `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` is not empty and equals the extensions repository's `catalog-public-key.pem`; the release `catalog` holds `extensions-catalog.json` (894 bytes, sha256 `3ec9b391…f96f`) and its `.sig`; the catalog lists `voice-input` 1.0.0; the signature verifies with the built-in key; the source file is unchanged since beta.4. Public data only; the private key was never opened (`preflight-extensions-catalog-check.txt`). Repeated right before the tag push and after publication |
| Provider usability (`preflight-provider-*.txt`) | Claude signed in, one tiny turn on haiku answered; Codex signed in, one tiny turn on gpt-5.6-luna answered; Grok logged in (no probe turn: quota kept for the smoke) |
| Machine and GitHub | 370 GiB free on `/`; 10 CPUs, 64 GB; `gh` signed in with `repo`, `workflow`, `read:org`; 15 of 15 required release secrets present; the last runs of the four release workflows are beta.4's, all success; nothing queued or running |
| `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild` | exit 0 / exit 0 |
| `node scripts/server-package/check-system-level.mjs` | exit 0: "System level 2: the system part is unchanged (61cd87f9…)" |
| `python3 scripts/check_licensing.py` / `check_repository_artifact_hygiene.py` | exit 0 ("Licensing is consistent") / exit 0 (107686 tracked files) |
| `scripts/check_secrets.sh v1.5.15-beta.4..HEAD` | **PASS** (the Secret Gate over everything the release adds, 225 commits) |
| `pnpm --dir autobyteus-web ios-icon:check` | exit 0: every slot matches the logo |
| The iOS job's bundled-demo gate, reproduced locally (`build:mobile-web --demo`) | exit 0: "The demo answers all 266 compiled operations" (265 in beta.4) |
| `pnpm test-vault status` under `env -i` | `STATE READY`; the provider keys the smoke needs are configured (IDs only, never values) |
| **Live release smoke**, run 1 (2026-12-01 00:59:19Z to 01:01:28Z, on `8f293d0440`, no load imposed, under `env -i`) | **exit 0, 13 of 13 PASS**: Claude 3/3, **Codex 3/3**, **Grok 3/3**, Antigravity 2/2, AutoByteus 2/2; models `claude haiku, codex gpt-5.6-luna, grok grok-4.7`; durations live 100 s, antigravity 19 s, autobyteus 8 s. The host's own load: 1-minute average 32.45 before, 21.99 to 34.39 during, 38.84 at the end (`pretag-release-smoke-run1.log`, `.load-samples.log`, `.grok-startups.jsonl`) |

- **No waiver was asked for or needed:** Claude, Codex and Grok all ran for real and passed (Grok's standing usage-limit waiver was not used).
- Evidence: `evidence/delivery/`. A passing smoke deletes its own step logs, so the printed summary in `pretag-release-smoke-run1.log` is the record.
