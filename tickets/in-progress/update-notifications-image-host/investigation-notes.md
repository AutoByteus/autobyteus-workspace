# Investigation Notes · autobyteus-149 · update-notifications-image-host

## Initial Request And Clarifications

- Task **autobyteus-149** from /project_task_manager, IN_PROGRESS 2026-12-21. It started as an urgent finding from the Round 34 measurement (autobyteus-150): `update-notifications-live.e2e.test.ts` failed on the base commit on this host.
- The Project Task Manager widened it after the diagnosis: "widen it to the three suites … the pin lives in ONE small shared test helper used by the three files (no copies); test setup only; no production change; no assertion changed, weakened or skipped; after the fix the suites must not reach the real npm registry … keep the proof that flipping the pin to an image node fails the suites as on base. If you see other tests that reach the real network or read the host's image marker, send them as follow-ups (not in 149)."
- Constraints: no release or tag; no node touched; no rule file; never commit `dist/`.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host`, branch `codex/update-notifications-image-host`, created right after `git fetch origin personal` from origin/personal `61c1561f6d370ae21e0aa6a6a2f0b1ee5e169848`. The first base runs (SD-01) were on `150b52b217`; the commits between the two touch only a module doc and ticket records.

## Host

This host is a linux-arm64 Docker container **and** an AutoByteus image: `/opt/autobyteus/system-level` exists and `AUTOBYTEUS_TEMPORARY_COMPUTER` is unset (evidence/SD-00-host-facts.txt). A developer's desktop has no marker.

## Evidence

| ID | Finding | Source |
| --- | --- | --- |
| E1 | The node policy reads its facts from the host once per process: node installs (`mode: "node"`) where the marker exists, temporary where `AUTOBYTEUS_TEMPORARY_COMPUTER=1`. On a node with node installs that is not temporary, `installsAgentRuntimesByDefault()` is true and `checksAgentRuntimes()` is true. | `src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts:5`, `:14–47` |
| E2 | Every update pass first checks every kind (agent packages, skill sources, then agent runtimes when the node checks them), then applies automatic updates. | `src/update-notifications/services/update-pass.ts:12`, `:67–73` |
| E3 | A runtime check reads the newest version from `https://registry.npmjs.org/<package>/latest` through the global `fetch`. | `src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts:330` |
| E4 | The suites' fetch stubs answer GitHub hosts themselves and pass every other host to the real `fetch`. | `tests/e2e/update-notifications/update-notifications-live.e2e.test.ts:187–191`; `tests/e2e/personal-settings/package-personal-settings.e2e.test.ts:184–188`; `tests/e2e/helpers/agent-runtimes-e2e-harness.ts:122–150` |
| E5 | Base, `update-notifications-live`: 12 of 12 fail within milliseconds. The suite expects the default settings of a node that is not the desktop's (`automaticUpdates.agentRuntimes: false`, `checksAgentRuntimes: false`, test `:261–262`); the image facts give `true`. Later cases see no expected automatic update frames. | evidence/SD-01 (`:362`, `:394`, `:416`, `:565`) |
| E6 | Base, `package-personal-settings`, alone, twice: 3 failed, 4 passed each time. API-04 took 21.4 s and 21.3 s, API-05 25.6 s and 22.8 s (time-outs while the update pass waited on the runtime checks); API-06 fails after them. An earlier single pass under lighter load was luck. | evidence/SD-04, SD-05, SD-durations-ps-image*.txt |
| E7 | Base, `agent-runtime-update-notifications`: 3 of 3 fail. The suite is the desktop's embedded node (flag set in `vi.hoisted`, `:31`) and expects runtime checks on but automatic runtime updates off (`:138`); the image facts turn automatic runtime updates on. | evidence/SD-07 (`:262`, `:290`) |
| E8 | Hosts reached on base by `package-personal-settings`: 127.0.0.1, `registry.npmjs.org` (6), `nodejs.org` (1), `antigravity.google` (1), `antigravity-cli-auto-updater-…run.app` (2). | evidence/SD-11-network-hosts.txt (host recorder included) |
| E9 | With the fix (evidence/SD-10-fix.diff), each suite alone: personal-settings 7/7, update-notifications-live 12/12, agent-runtime-update-notifications 3/3 passed. Each reached only 127.0.0.1. API-04 took 106 ms. | evidence/SD-14-fix-*.log, SD-11 |
| E10 | The same fix with the helper's facts flipped to an image node (`mode: "node"`): 3 failed / 4 passed, 12 failed, 3 failed. These are the base counts. | evidence/SD-12-pin-flipped.txt |
| E11 | The typecheck gate with the fix: PASS, production 0, tests 840 in 272 (the baseline). The no-unused check (`tsconfig.tests.json --noUnusedLocals --noUnusedParameters`) reports nothing in the four touched files. | evidence/SD-13-typecheck.log |
| E12 | The image node's own defaults stay covered at unit level, unaffected by the pin. The unit tests are: `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts` (rule tables and a real marker read that passes on both host kinds), `tests/unit/update-notifications/update-automation-settings-service.test.ts` ("autobyteus-344 C-8") and `tests/unit/compositions/update-notifications-composition.test.ts`. | those files |
| E13 | The suites that start the update pass's ticks (`FIRST_TICK_DELAY_MS` / `TICK_INTERVAL_MS` in `tests/e2e` and `tests/integration`) are exactly these three. | `git grep` |
| E14 | Server startup alone does not reach the network: `tests/e2e/node-access/node-access-model.e2e.test.ts` on base code passed 23/23 and reached only 127.0.0.1. | evidence/SD-11 (probe) |
| E15 | The other tests that mention `system-level` are not about the host marker, with one exception. `computer-images-and-records`, `server-package-contents`, `node-installs-files` and `application-computers-live` read the shipped `docker/system-level.json` or the Dockerfile. `agent-runtime-node-installs-container.e2e.test.ts` is about an image host on purpose (`:8`). | `git grep -n system-level -- autobyteus-server-ts/tests` |

## Cause

On an image host the real node facts make the server an image node (E1). The runtime switch is then on by default and every update pass checks the agent runtimes (E2) against the real npm registry (E3). The suites' stubs let those requests out (E4, E8). The suites describe a desktop or standalone node, so their default-settings assertions fail at once (E5, E7). Where the pass must finish before an assertion, the real network time pushes cases past their time limit (E6). The production rule is correct for an image node (E12). The suites take their facts from whatever host runs them.
