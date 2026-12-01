# Release Report — release-v1.5.15-beta.6 (autobyteus-689): beta v1.5.15-beta.6

Status: **checks before tagging passed; tag not yet pushed** (this pre-tag version is replaced by the final report after publication).

## Release / Publication / Deployment Scope

- Release request (`handoff-release.md`): the Solution Designer, 2026-12-01, for the Project Task Manager's Task autobyteus-689. The gate message was "START NOW": autobyteus-688 found that the conversation-order bug the founder saw in beta.5 fails on the `v1.5.15-beta.5` tag and passes on `origin/personal` `e11a7373a2`, and the founder's standing word is to release immediately when it is already fixed.
- Base `origin/personal` @ `e11a7373a2`, 32 commits since `v1.5.15-beta.5` (`evidence/delivery/pretag-tickets.txt`); no `v1.5.15-beta.6` tag existed locally or on `origin`. The previous beta is `v1.5.15-beta.5`; GitHub Latest is `v1.5.14`.
- Content (first-parent merges): **autobyteus-681** one agent response is one block (`585526d725`), **autobyteus-684** an Org started from its own view keeps a working composer (`d8df477ad6`), **autobyteus-685 Round A** test code plus `TESTING.md` +12 lines (`08dae358b0`, `9f39fa40e3`). Not in it: autobyteus-685 Round B and later and the open follow-ups (`follow-ups.md`).
- Release-relevant files outside `tickets/` since beta.5 (`pretag-tickets.txt`): `autobyteus-web` (services, stores, types, utils, tests, docs), one server type file (`run-projection-types.ts`), server tests, and `TESTING.md`. **No app-data migration, Prisma, workflow, script, Docker, extensions, iOS, Android or `RELEASE.md` file changed**, so no new migration is recorded and the release can be rolled back safely (nothing stored changes).

## Project Release Guide

- `RELEASE.md` at `e11a7373a2` (unchanged since beta.5), followed end to end: the desktop signing-readiness check, the Extensions catalog check, the Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the live release smoke, then `scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.6 --no-push`.
- Deviations: none. Proposed fixes to RELEASE.md: none.
- Every test process ran under `env -i` with an allowlist (PATH, HOME, USER, LOGNAME, TMPDIR, `AUTOBYTEUS_TEST_VAULT`); this shell holds the host server's environment, including `DATABASE_URL`, which a test server must never inherit. No process touched the founder's app, database or nodes.

## Checks Before Tagging

| Check | Result |
| --- | --- |
| `node scripts/desktop-package/check-release-trust.mjs` (process-only HTTPS rewrite of the `github.com-ryan` alias; the shared remote is unchanged), 2026-12-01 09:05Z | exit 0; witness `v1.5.14-beta.6`, run 44901757001, fingerprint `e26a2e74…`, attempt 1 (`preflight-signing-trust.txt`) |
| **Extensions catalog check** (`catalog-check.sh`), 2026-12-01 09:06Z | **PASS**: the built-in `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` equals the extensions repository's `catalog-public-key.pem`; the release `catalog` holds `extensions-catalog.json` (894 bytes, sha256 `3ec9b391…f96f`, identical to beta.5's) and its `.sig`; the catalog lists `voice-input` 1.0.0; the signature verifies with the built-in key; the source file is unchanged. Public data only; the private key was never opened (`preflight-extensions-catalog-check.txt`). Repeated right before the tag push and after publication |
| Provider usability (`preflight-providers.txt`) | Claude signed in, one tiny turn on haiku answered; Codex signed in, one tiny turn on gpt-5.6-luna answered; Grok logged in on grok-4.7 (no probe turn) |
| Machine and GitHub | 338 GiB free on `/`; `gh` signed in with `repo`, `workflow`, `read:org`; 15 of 15 required release secrets present; the last runs of the four release workflows are beta.5's, all success; nothing queued or running. The host's own load was 38 to 45 before the checks |
| `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild` | exit 0 / exit 0 |
| `node scripts/server-package/check-system-level.mjs` | exit 0: "System level 2: the system part is unchanged (61cd87f9…)" |
| `python3 scripts/check_licensing.py` / `check_repository_artifact_hygiene.py` | exit 0 ("Licensing is consistent") / exit 0 (108031 tracked files) |
| `scripts/check_secrets.sh v1.5.15-beta.5..HEAD` | **PASS** (the Secret Gate over everything the release adds, 32 commits) |
| The iOS job's gates, reproduced locally (`pretag-ios-gates.log`) | `ios-icon:check` exit 0 ("all 14 slots match the logo"); the bundled-demo build exit 0: "The demo answers all 266 compiled operations" (as in beta.5) |
| **Live release smoke**, run 1 (2026-12-01 09:08:33Z to 09:12:38Z, on `e11a7373a2`, no load imposed by this delivery, under `env -i`) | **exit 0, 13 of 13 PASS**: Claude 3/3, **Codex 3/3**, **Grok 3/3**, Antigravity 2/2, AutoByteus 2/2; models `claude haiku, codex gpt-5.6-luna, grok grok-4.7`; durations live 139 s, antigravity 71 s, autobyteus 33 s (longer than beta.5's 100/19/8 s because the host's own load rose from 65 to 220 during the run, from other work on this machine; Grok's 7 processes started in at most 581 ms). `pretag-release-smoke-run1.log`, `.load-samples.log`, `.grok-startups.jsonl` |

- **No waiver was asked for or needed:** Claude, Codex and Grok all ran for real and passed (Grok's standing usage-limit waiver was not used).
- Evidence: `evidence/delivery/`. A passing smoke deletes its own step logs, so the printed summary in `pretag-release-smoke-run1.log` is the record.
