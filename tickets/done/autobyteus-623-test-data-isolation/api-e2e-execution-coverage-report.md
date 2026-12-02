# API/E2E Execution Coverage Report — autobyteus-623

Latest result: **Round 2 (API-REV-002) on 294ded8254: Pass**, 95%. REQ-013 and REQ-014 hold on the fake docker; TESTING.md aligned with REQ-013. REQ-012 and AC-012's Windows run: pending delivery's pre-merge run (DEC-010). Round 1 follows unchanged.

# Round 2 — IR-005 (CRR-006) on 294ded8254: Pass

- Commit under test: **294ded8254** (docs 2cffeaccb0, equal outside `tickets/`). Large / High. Plan: investigation → "Round 2".
- Reused (same content, env -i, resolved temp HOME, evidence `evidence/implementation/ir-005-*.log`): IMP-24 launcher suites `Ran 71 tests`, `OK (skipped=1)`; IMP-24/25 AC-011's durable test (the real `docker` CLI with the helper's environment fails `docker version` and `docker ps -a`); IMP-26 the PowerShell smoke on portable `pwsh` 7.7 (AC-012 (a), (d), all PASS); IMP-27 red on the base launcher (`FAILED (failures=4, errors=28)`).
- No Docker command was run (DEC-012 does not allow this use; REQ-013).

| Case ID | Criteria | Result | Command / steps | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-623-10 | REQ-013 / AC-011: every launcher run in the tests enters through the fake-docker helper | **Pass** | static trace of every `subprocess.run`/`Popen` in `scripts/tests/test_public_docker_launcher_*.py` and the environment each call gets | Every launcher call is inside `with fake_docker_environment(...) as env` (direct or `run_launcher(env, …)`); the rest cannot reach a daemon: module-level `access-code`/`stop` tests override `docker` with a shell function with `PATH=/usr/bin:/bin` (no docker); `node` socket clients; a `pwsh` parse of the sources only |
| API-623-11 | REQ-013 / DEC-012 in TESTING.md | **Fixed** (durable doc change) | read the committed rule; edit | The committed text still banned only multi-node commands and allowed "single-node launcher commands on the node your run created" on the real daemon. Aligned: no launcher command against the real daemon at all (REQ-013); launcher changes only on the fake docker (`fake_docker_environment`) and the Windows runner; an image on the real daemon only by plain `docker run` with the DEC-012 rules (named objects removed, `docker ps -a`/`docker volume ls` before and after, no `--all`/label filters/prune) |
| REQ-012 / AC-012 Windows | the launcher on the Windows runner | **Pending: delivery's pre-merge run (DEC-010)** | — | — |

- Not taken: CRR-005's optional `DATABASE_URL` in the isolation probe (no desktop code changed; it needs a packaged build to rerun; AC-005's unit test covers it).
- Confidence: unchanged categories from round 1; REQ-013/014 rest on the fake docker by requirement. **95%**.
- Durable change: `TESTING.md` (the launcher rule, aligned to REQ-013).
- **Result: Pass.** Next: `/code_reviewer` (the TESTING.md change).

---


# Round 1 — IR-003 + IR-004 (CRR-003, CRR-004) on a28445e787: Pass

- Commit under test: **a28445e787** (IR-003 1b7be45124, IR-004 a28445e787 on ec52666872 and 85c55fe2de). Large / High. Clone `/tmp/623-api/clone` (frozen install, server build, integration prerequisites, `nuxi prepare`, macOS desktop build); base clone `/tmp/623-api/base` at fb5ee68322 for comparisons (kept for autobyteus-697).
- Plan and reuse: `api-e2e-coverage-investigation.md` → "Round 1 (executed)". Reused, not rerun: IMP-11…IMP-23 (server unit/integration/migrations, the clean ungated e2e/real-release/release run and its fixes, AC-002's built-server test, red on the base, typechecks, server build, desktop unit tests).
- Run rules: env -i allowlist, synthesized paths, scratch HOMEs; one heavy run at a time.
- Evidence: `evidence/api-e2e/` (`logs/`, `probes/` (head), `probes-base/` (fb5ee68322), `linux/`, `scripts/`, `docker-incident/`, `docker-dec-012/` (the before/after listings)).

## Cases

| Case ID | Criteria | Result | Command / environment | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-623-01 | AC-001 at its real entry: a file in `tests/e2e` and in `tests/real-release` from a polluted parent | **Pass** | temporary probe file in each folder; `polluted.sh` (made-up `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_X`, `AUTOBYTEUS_DATA_DIR`, `_MEMORY_DIR`, `_LOG_DIR`, `_AGENT_PACKAGE_ROOTS`, `_SERVER_HOST`, `OPENAI_API_KEY`, kept knobs, `RUN_AGY_FAILURE_E2E=1`) `vitest run <probe files>`; red with fb5ee68322's setup file | `ac001-green.log`: the eight live-data variables absent, `DATABASE_URL` is the test database set by `prisma-env` (`databaseUrlFromParent: false`, `…server-data/db/test.db`); kept knobs and the gate present. `ac001-red-base-setup.log`: all eight visible |
| API-623-02a | QR-002 from the polluted shell: the AC-002 built-server test and an in-process suite; AC-010 | **Pass** | `polluted.sh vitest run tests/e2e/startup/data-folder-state-locations.e2e.test.ts tests/e2e/server-settings` | `polluted-set-1.log`: 2 files, 13/13; the made-up folder empty afterwards; `autobyteus-server-ts/db` absent |
| API-623-09 | REQ-012 bash launcher (offline, fake Docker) | **Pass** | `python3 -I -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` | `launcher-offline.log`: `Ran 64 tests`, `OK (skipped=3)` |
| API-623-03 | Web probes after IR-004 | **Pass** for this change; 3 pre-existing failures (FU-623-04, urgent) and 1 order dependency (FU-623-05) | each probe under env -i, a scratch HOME, `PLAYWRIGHT_BROWSERS_PATH` / `PLAYWRIGHT_CHROME_EXECUTABLE_PATH` set | `token-statistics-ui` Pass; `memory-search` Pass (23 checks); `extensions-page` Pass (a throwaway extensions clone); `delegated-launch-defaults` 7/8 in the full run, LRL-001 Pass alone (FU-623-05); `blocked-team-root-reason` BTR-01, `agent-runtimes-settings` ARP-11, `model-routing-settings` MRP-01/02/04/05/06 fail identically on fb5ee68322 (`base-*.log`, FU-623-04) |
| API-623-05 | `test:e2e:electron:isolation` (CR-002 and REQ-004) | **Pass** after a durable probe update | `node tests/e2e/electron-launch-profile-probe.mjs --skip-build` on this commit's packaged app | First run Fail: E2E-PKG-001 expected the pre-623 rule (main keeps the caller's environment), a test this ticket made untrue. Updated: the main keeps only the baseline, never the caller's keys, settings or locations. Then E2E-PKG-001…005 Pass; with fb5ee68322's `launchEnvironment.mjs` → Fail naming the 10 leaked keys (`electron-isolation-mutation.log`) |
| API-623-06 | `test:e2e:isolated-app` | **Pass** | `node tests/e2e/isolated-app-lifecycle-probe.mjs` | `isolated-app-lifecycle-evidence.json`: passed |
| API-623-07 | REQ-002/AC-010 and REQ-012 on the image: a Docker data folder written by the released image keeps its database; the retired `.env` lines go; no `DB_TYPE` | **Pass** | DEC-012 use 3, `scripts/server-image-check.sh` (`set -euo pipefail`, plain `docker run`, never the launcher): volume `api623-data`; `api623-released-seed` = `autobyteus/autobyteus-server:1.5.15-beta.7` with `-e DB_TYPE=sqlite` (as the released launcher passed it); marker table + an older installation's `DB_TYPE`/`DATABASE_URL`/`AUTOBYTEUS_MEMORY_DIR`/`AUTOBYTEUS_LOG_DIR` lines; then `api623-server-check` = this branch's image (`api623-server:a28445e787`) on the same volume without `DB_TYPE`; all removed by the trap | `logs/server-image-check.log`: released: env `APP_ENV AUTOBYTEUS_DATA_DIR DB_TYPE`, `production.db` inode 629401, 270336 bytes, marker written. This branch: env without `DB_TYPE`; healthy in 6 s; the same `production.db` (inode 629401, 270336 bytes), marker present; `db` holds only `production.db` + its secret key; `.env` keys `APP_ENV AUTOBYTEUS_SERVER_HOST LOG_LEVEL AUTOBYTEUS_MEMORY_DIR`: `DB_TYPE` (both lines), `DATABASE_URL`, `AUTOBYTEUS_LOG_DIR` retired; `AUTOBYTEUS_MEMORY_DIR` stays by design ("not an input; an output", design-spec; retired list `app-config-setting-policy.ts:25`); starter `"source":"builtIn"` (this image's server). The first attempt (10:58, the launcher) caused INC-4 (below) |
| API-623-08 | AC-006 Linux half (REQ-005) and CR-001 (`XAUTHORITY`), DEC-007 | **Pass** | DEC-012 use 1: image `api623-linux-probe:a28445e787` (node 22 bookworm arm64, Xvfb via `xvfb-run` with an auth file, dbus, an unlocked gnome-keyring with python3-secretstorage; this branch's source, `pnpm install --frozen-lockfile`, server build, `prepare-server.sh`, `transpile-electron`); four variants, each `docker run --rm --name api623-linux-<v>` (`linux/run-variants.sh`), unpackaged `electron .` with `--no-sandbox` (a container artifact) and the main's inspector | `logs/linux-variants.out`, `logs/linux-<v>.log`: **isolated** (the branch's `buildIsolatedLaunchEnvironment` from a polluted caller with `XDG_CURRENT_DESKTOP=GNOME`): window visible 1200×800, `backend: basic_text`, switch `password-store=basic`, keyring before/after `[]`. **isolated-no-xauth** (the list before CR-001): "Authorization required, but no authorization protocol specified … Missing X server or $DISPLAY", exit 1. **direct-e2e** (desktop variables kept: the switch alone): `basic_text`, keyring `[]`. **direct-production** (no switch): `gnome_libsecret`, encryption available, keyring after: **"Chromium Safe Storage"** (`application: autobyteus`, schema `chrome_libsecret_os_crypt_password_v2`): what the switch prevents. With `basic_text` Electron reports encryption unavailable, so the e2e app keeps node credentials in memory (`NodeCredentialStore`). `/proc/<pid>/environ` of the main read empty in the container: the main's environment rests on API-623-05 (macOS) and the unit tests |
| REQ-012 Windows half | PowerShell launcher on the Windows runner | **Pending: delivery's pre-merge run (DEC-010)** | — | — |

## Durable coverage changed

- `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs`: REQ-004 for the Electron main (`expectedMarkers` = the baseline's `CODEX_HOME`; `mainDroppedKeys` = every caller value outside the baseline, asserted absent from the prepared environment, the running main and each parallel main). Uncommitted in the worktree.
- `TESTING.md`: the rule "The public Docker launcher reaches every node on the machine" (after "Docker server nodes"), at the founder's request; ships with REQ-013 (the implementation engineer commits it).

## Incident INC-4 (this round)

- My Docker check ran this commit's launcher `upgrade --all --image <test image>` with its own state folder; the launcher found the founder's three real nodes through Docker and recreated them on the test image. Restored at about 11:05 CET with the founder's OK through his own launcher and saved state; verified (`:beta`, ports 8001/50433/8003, his workspaces, health 200). Full account: the message to the Solution Designer and `evidence/api-e2e/docker-incident/` (originals and marked reconstructions).

## Docker under DEC-012

- Uses: the Linux container (API-623-08), the image check (API-623-07), removing 623's own images. Rules kept: never the launcher; `set -euo pipefail`; every created object named `api623-*` and removed; no `--all`, label filters or prune. `docker-dec-012/before.txt` and `after.txt`: containers and volumes identical (the founder's nodes, the Dify stack, the buildx builder untouched); the only difference is `autobyteus-623-linux-probe:85c55fe2de`, removed. Not removed: the buildx build cache of 623's builds (removing only ours needs `docker buildx prune --filter`, a prune command DEC-012 forbids); left for the Solution Designer.

## Acceptance-Criteria Proof

| AC | Proved by | Notes |
| --- | --- | --- |
| AC-001 (REQ-001) | API-623-01 (child vitest run, red with the base setup); IMP-11 unit cases | — |
| AC-002/003/010 (REQ-002, REQ-010/011) | IMP-16 (built server, clean env), API-623-02a (the same from the polluted shell), API-623-07 (the Docker image on released data); IMP-13/14 | — |
| AC-004 (REQ-003) | IMP-01/11 unit cases (red on old) | built-server helper path also runs in every built-server e2e (IMP-13, API-623-02a) |
| AC-005 (REQ-004) | IMP-02/03 unit; IMP-08; API-623-05 (packaged app: prepared env and the running main hold none of 10 caller values; red with the base launcher env); API-623-06 | — |
| AC-006 (REQ-005) | macOS: IMP-09 (mock keychain, no SecurityAgent); Linux: API-623-08 | Windows needs no switch (DEC-003) |
| AC-007 (REQ-006) | IMP-02 unit | — |
| AC-008 (REQ-007/008) | IMP-02/03 unit | — |
| AC-009 (REQ-009) | IMP-04/IMP-18 red on fb5ee68322 | — |
| REQ-012 (launchers pass no location) | bash launcher offline 64 tests (API-623-09); the image on released data (API-623-07); web probes (API-623-03) | **Windows half pending: delivery's pre-merge run (DEC-010)** |
| QR-001 | IMP-01 message tests | — |
| QR-002 | IMP-13/14 (full clean run) + API-623-02a (polluted representative set) + API-623-03/05/06 | pre-existing probe failures FU-623-04 (urgent), FU-623-05 |

## Confidence

| Category | Score | Why |
| --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | Every AC proven directly, most with a red on the base; REQ-012 Windows half delegated by DEC-010 (not counted as a gap) |
| Changed-boundary execution directness | 95% | The setup strip by a real child run; the server by built servers and the real image; the desktop by the packaged app (macOS) and the real Electron main (Linux) |
| Cross-boundary integration realism and mock gap | 94% | Linux by Xvfb + gnome-keyring in a container (DEC-007's decision), not a desktop session; the image check by `docker run`, not a launcher (DEC-012) |
| Environment, configuration, identity, fixture fidelity | 95% | Polluted shells with made-up live-data variables; released image and released-shape data; scratch HOMEs |
| Failure, edge-case, lifecycle and recovery | 95% | Reds: base setup, base launcher env, no `XAUTHORITY`, no switch (a keyring item appears); retired `.env` lines on released data |
| User surface, browser and desktop shell | 95% | Seven web probes judged (the failing ones proven pre-existing on the base), both desktop probes, the Linux window |
| Durable regression coverage | 95% | The isolation probe now asserts REQ-004 and fails on the base launcher env; the TESTING.md rule (REQ-013) |
| **Overall** | **95%** | — |

- Broader validation: Required, run.
- Durable coverage changed by API/E2E: `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs` (REQ-004 for the Electron main). The TESTING.md rule is in the worktree for the implementation engineer to commit with REQ-013.
- Cleanup: no process of this round left; Docker as above. Kept for autobyteus-697: `/tmp/623-api/base` and the head/base probe logs (also copied into `evidence/api-e2e/probes*`).

## Result

- **Pass**, 95%. Next: `/code_reviewer` (Large / High: test-code review of the changed probe). REQ-012's Windows half: delivery (DEC-010). REQ-013 (SR-005) is a later round.
