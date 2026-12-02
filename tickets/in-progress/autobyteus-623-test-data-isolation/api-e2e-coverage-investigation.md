# API/E2E Coverage Investigation — autobyteus-623

## Investigation Meta

- Ticket: autobyteus-623 (no test, probe or isolated launch reaches the founder's live data). Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation`, branch `codex/autobyteus-623-test-data-isolation`, base origin/personal `fb5ee68322`.
- Commit under test: **374783f33c** (implementation 78c968b28a + CR-001 fix 374783f33c; docs bae1c2f342, 1b6edfd31a).
- Trigger: `/code_reviewer` CRR-001 + CRR-002 (Pass). Classification: **Medium / High** (reviewed route). Revision `API-REV-001`.
- Basis: requirements SR-002 (REQ-001…009, AC-001…009, QR-001/002), design spec SR-002 (DS-1…DS-4), implementation handoff (IR-001, IR-002), code review report.
- Guidelines: root `TESTING.md` (server test isolation; clean environment elsewhere; gates; node credentials), `autobyteus-server-ts/AGENTS.md`, `autobyteus-web/AGENTS.md`.
- Run rules: the PM's safety rule (env -i allowlist; synthesized paths only; never read `~/.autobyteus`, a keychain or a `.env`; any isolated desktop with a scratch HOME) and load rule (one heavy run at a time, `--maxWorkers=2`, `uptime` before each, no wait loops).

## Scope from the diff: what is already tested, what is needed

| Change | Already tested (by whom) | Needed here, and why |
| --- | --- | --- |
| DS-1 `AppConfig.initialize()` refusal (`live-data-folder-guard.ts`) | Implementation IMP-01 (unit, with an injected account home and a stubbed account record), red on the old code (IMP-04) | Nothing more: a separate process cannot get a fake account home without a test-only override (design, DESIGN.md rule 11), and a real-home run is forbidden. The Docker start (below) proves the guard does not refuse a supported layout |
| DS-2 setup strip (`test-environment-isolation.ts`) | IMP-01 unit cases of `isolateTestEnvironment` (red on old) | **AC-001 by its real entry**: a vitest child run of a file in `tests/e2e` and in `tests/real-release` from a polluted parent (the setup runs as vitest runs it). **QR-002**: the whole `tests/e2e` folder from a polluted shell (nobody ran it); a gated suite still selected |
| DS-3 `startBuiltTestServer` refusal | IMP-01 (8 cases, red on old) | Nothing more as a unit; the polluted e2e run exercises the helper's normal path in every built-server suite |
| DS-4 launch environment + secret-store switch + baseline JSON | IMP-02/03 unit, IMP-08 (isolated-app main env, macOS), IMP-09 (mock keychain live, macOS), IMP-10 (CR-001) | **macOS**: the Electron e2e launch (`test:e2e:electron:isolation`, `test:e2e:electron`) has not been run; `isolated-app start` again on 374783f33c with a scratch HOME and a polluted caller. **Linux**: `basic_text` and the window with `XAUTHORITY`: never run (no Linux access here; evidence decision requested from the Solution Designer) |
| BEH-002 preserved: Docker node starts as today | — | **Docker image start** from this commit |
| `tests/real-release` | — | The gate `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` survives the strip (probe file in that folder); the 2 GB real run itself is not needed for this change |

## Changed Surface And Boundary Classification

- Test harness (server vitest setup) — process environment boundary.
- Server startup configuration — production refusal (unit-proven).
- Test support (built-server helper).
- Desktop launch tooling and Electron main startup switches — desktop shell, OS secret store.

## Planned Cases

| Case ID | What | Kind | Command / steps |
| --- | --- | --- | --- |
| API-623-01 | AC-001 by the real entry: a temporary file in `tests/e2e` and one in `tests/real-release` report which of the synthesized variables they see; the parent sets `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_AGENT_PACKAGE_ROOTS`, `ENABLE_X`, `AUTOBYTEUS_SERVER_HOST`, `DB_TYPE`, `APP_ENV`, and the kept `AUTOBYTEUS_E2E_MODEL`, `AUTOBYTEUS_LIVE_STRICT`, `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`, `RUN_AGY_FAILURE_E2E`. Red with the setup of fb5ee68322 | Temporary probe (child vitest) | `env -i … <polluted> vitest run <probe files>` |
| API-623-02 | QR-002: the whole server `tests/e2e` folder from the polluted shell; every failure rerun under a clean `env -i` to classify | Existing suites | `vitest run tests/e2e --maxWorkers=2` |
| API-623-03 | Gated selection survives: the PN two-server suite with `RUN_AGY_FAILURE_E2E=1` from the polluted shell (PN-08 runs) | Existing | `vitest run tests/e2e/private-network/private-network-two-server.e2e.test.ts` |
| API-623-04 | `tests/real-release` from the polluted shell without its gate (skipped, as clean) | Existing | `vitest run tests/real-release` |
| API-623-05 | macOS Electron e2e launch with a scratch HOME and a polluted caller: the repository's isolation probe, then a direct e2e launch | Existing probes | `test:e2e:electron:isolation`, `test:e2e:electron --skip-build` |
| API-623-06 | macOS `isolated-app start` on 374783f33c with a scratch HOME and a polluted caller: the main's environment, no SecurityAgent, no keychain under the scratch HOME | Reused IMP-08/09 + rerun | `isolated-app start --from-worktree`, `ps eww` |
| API-623-07 | Docker: the server image of this commit starts on a test-owned volume, healthy, no refusal | Existing image build | `docker buildx … --target server-package --load` |
| API-623-08 | Linux isolated launch: `basic_text`, the window opens (CR-001) | Pending the Solution Designer's evidence decision | — |

## Durable Coverage

- To add: none planned (AC-001's child-run probe is temporary: the setup's own unit tests stay the durable proof; the probe proves the real entry once).
- To update / remove: none.

## Investigation Decision

- Broader validation: Required (QR-002 and the desktop/Linux/Docker boundaries have never run).

## Updates after the plan (2026-12-02)

- **History rewritten (implementation, no code change):** 78c968b28a → ec52666872 (all but DS-1) + b79ce6a949 (DS-1 only, last); 374783f33c → 85c55fe2de; head b79ce6a949. Checked: the head's tree equals 374783f33c outside `tickets/`; `autobyteus-web` and `test-support` are identical at 85c55fe2de and the head. The desktop and Linux checks run on **85c55fe2de** (what survives if DS-1 is dropped).
- **Scope change (Solution Designer, SR-003 coming):** the server guard DS-1 (AC-002/003) is superseded by a root fix (the data folder becomes the single source of the database, memory and log locations; the server sets `DATABASE_URL` itself). Consequence for this plan: the server-side runs (API-623-02/03/04 polluted e2e and real-release, API-623-07 Docker start) are **deferred to the revised package**; running them now would be repeated on it. AC-001's probe (API-623-01) also waits: the revised server may change what the e2e setup must strip.
- **DEC-007 (Solution Designer) for API-623-08:** option (b), a local Linux container with `xvfb-run` (an X authorization file), dbus and gnome-keyring; the lightest run that executes this branch's Electron main (unpackaged `electron .`, the e2e launch profile, scratch HOME). Evidence: the backend without the switch (`gnome_libsecret`) and with it (`basic_text`); the window opened; no keyring item created.
- Finding while planning API-623-08: the isolated baseline passes `DBUS_SESSION_BUS_ADDRESS` but not `XDG_CURRENT_DESKTOP` / `DESKTOP_SESSION`, from which Chromium picks libsecret. Through either launcher (`isolated-app`, the Electron e2e preparation, both use `buildIsolatedLaunchEnvironment`) the desktop variables are stripped, so `basic_text` also follows from the strip; the switch decides it only for a launch that keeps the desktop variables. The container run therefore has four variants: `isolated` (the branch's launcher env from a polluted caller with `XDG_CURRENT_DESKTOP=GNOME`), `isolated-no-xauth` (CR-001 red), `direct-e2e` (desktop variables kept: the switch alone), `direct-production` (no switch: `gnome_libsecret` and a keyring item, what the switch prevents).
- macOS launches (API-623-05/06): IMP-08/09 already ran the isolated app on macOS with a scratch HOME (main env, mock keychain); the app code is unchanged since. The Electron e2e launch (`test:e2e:electron:isolation`) has not run; it starts the embedded server, so it is deferred with the server-side runs to the revised package.

---

# Round 1 (executed) — the revised package: IR-003 + IR-004 (CRR-003, CRR-004)

- Code under test: **a28445e787** (IR-003 1b7be45124 + IR-004 a28445e787 on ec52666872, 85c55fe2de); docs to 8c96d0cbc9. Large / High. Revision `API-REV-001` (the first API/E2E result of this ticket).
- Basis: SR-004 (DEC-008: the data folder is the server's one source of its database, memory and logs), CRR-003/004's list.

## What the implementation already ran (reused) and what is needed here

| Area | Already run (implementation, clean env -i) | Needed here, and why |
| --- | --- | --- |
| Server unit, integration, migrations | IMP-12 (full), IMP-11/22 config | — |
| Server e2e / real-release / release, ungated | IMP-13 + IMP-14/15 (fixed or explained; FU-623-02/03), AC-010 `ls db` absent | Only the **polluted-shell** difference: the strip proven at its real entry (a probe file in `tests/e2e` and `tests/real-release`), and a representative polluted set (the AC-002 built-server test, a built-server suite, an in-process suite, a gated scripted suite for gate selection), with the made-up folders untouched and AC-010 after. A full polluted rerun adds nothing the clean run lacks: every file goes through the same setup, which is what the probe proves |
| AC-002 built-server test | IMP-16 (clean env) | Run once more from the polluted shell (in the set above) |
| Red on the base | IMP-18 | — |
| Typechecks, server build | IMP-19/20/23 | — |
| Desktop unit tests, launch env, CR-001 | IMP-02/03/10/17 | — |
| **Web probes after IR-004** | none (IMP-21 is `node --check` only) | `test:e2e:electron:isolation` (asserts no location setting reaches the backend and `<serverData>/db/production.db` exists), `test:e2e:isolated-app`, `token-statistics-ui`, `blocked-team-root-reason`, `delegated-launch-defaults`, and of the 26 pre-migrations removed: `chat-entry-live`, `run-settings-live`, `cross-scope-agent-mentions-live`, `agent-runtimes-settings` |
| **Docker image start** | none | The released image writes a data volume (old launcher with `DB_TYPE`); this commit's image starts on it: same `production.db`, no `DB_TYPE`, `.env` location lines retired |
| **PowerShell launcher on the Windows runner** | none | Needs a push or PR to trigger the workflow: evidence decision requested from the Solution Designer |
| **Linux isolated launch (DEC-007)** | none | Rebuild the container image at a28445e787 (the embedded server the e2e window waits for changed), then the four variants |

- Order (one heavy run at a time): clone + builds → polluted server set → web probes (one at a time) → macOS desktop build → the two desktop probes → Docker → Linux image → Linux variants.

## Carried to the next round (after CRR-005)

- CRR-005 (test-code review of round 1): Pass. Its optional suggestion is taken for the next round: add `DATABASE_URL` (the INC-2 variable) to `droppedSentinels` in `electron-launch-profile-probe.mjs`, and rerun `test:e2e:electron:isolation` on that round's packaged build (no build is kept from round 1).
- Next round's scope comes with SR-005/SR-006: REQ-013 (launcher tests only against a fake docker that cannot reach the daemon) and REQ-014 (the launcher manages only its own state folder's containers), once implemented and reviewed. Docker on the real daemon only as DEC-012 allows.

---

# Round 2 — IR-005: launcher ownership (REQ-014) and fake-docker isolation (REQ-013); CRR-006

- Code under test: **294ded8254** (docs 2cffeaccb0, equal outside `tickets/`), on f1f229d24d. Large / High. Revision `API-REV-002`.
- Changed: `scripts/public/docker/**` (bash `state-ownership.sh`, PowerShell `StateOwnership.ps1` and callers), `scripts/tests/test_public_docker_launcher_*.py` (new `…_state_ownership.py`; `fake_docker_environment` with an unreachable `DOCKER_HOST`, no `DOCKER_CONTEXT`, a temporary `DOCKER_CONFIG`), the Windows smoke and fake docker, TESTING.md, docs. No server, web or desktop code.

| Need | Already run (implementation, same content as 294ded8254, env -i, resolved temp HOME) | Here |
| --- | --- | --- |
| Launcher suites (bash, the PowerShell parse) | IMP-24: `Ran 71 tests`, `OK (skipped=1)` (the native port-collision case); baseline 64/3 on f1f229d24d | Reused |
| AC-011 | IMP-24/25: the durable test `test_ac011_the_helper_environment_cannot_reach_a_real_docker_daemon` (the real `docker` CLI, `docker version` and `docker ps -a`, with the helper's environment, fail) | Reused; no Docker command here (DEC-012 does not allow it) |
| AC-012 (a)–(d), PowerShell twin | IMP-26: the smoke on portable `pwsh` 7.7 on macOS, all PASS | Reused; the Windows run is delivery's (DEC-010) |
| Red on the base launcher | IMP-27: `FAILED (failures=4, errors=28)` | Reused |
| Every launcher run in the tests enters through the helper | — | **API-623-10**: static trace of every `subprocess` call in `scripts/tests/test_public_docker_launcher_*.py` |
| TESTING.md matches REQ-013 / DEC-012 | — | **API-623-11**: read; the committed text still allowed single-node launcher commands on the real daemon: aligned (API/E2E owns TESTING.md) |
| Real daemon | — | Not allowed (DEC-012, REQ-013): the launcher's behavior on existing nodes is proven only on the fake docker and the Windows runner |

- Carried suggestion (CRR-005: `DATABASE_URL` in the isolation probe's `droppedSentinels`): **not taken**. This round changes no desktop code, the probe needs a packaged macOS build to rerun, and AC-005's unit test covers `DATABASE_URL`.
