# API/E2E Coverage Investigation — autobyteus-22 (small follow-ups: A, B, C, D.1, D.2, E)

The plan. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/autobyteus-22-small-follow-ups/requirements-doc.md` (SR-001..SR-003; D.3 waits for DEC-005)
- Investigation Notes: `…/investigation-notes.md`
- Solution Revision Record: `…/solution-revision-record.md`
- Design Spec: `…/design-spec.md` (SR-003)
- Supplemental Task Artifacts: `handoff-SR-001..003.md`, `follow-ups.md` (FU-001..FU-004), `evidence/SD-*`, `evidence/IMP-*`
- Design Review Report: `…/design-review-report.md` (ARCH-REV-003 Pass)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Implementation Handoff: `…/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `…/implementation-revision-record.md`
- Code Review Report: `…/code-review-report.md` (CRR-001 Pass, 9.5/10)
- Code Review Revision Record: `…/code-review-revision-record.md`
- Delivery Revision Record: N/A (first API/E2E entry)
- API/E2E Revision Record: `…/api-e2e-revision-record.md` (written with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 2
- Trigger: round 1 code review pass CRR-001; round 2 implementation review pass CRR-003 (9.5/10) of IR-002 (SR-004, CR-001 resolved) from `/code_reviewer`, 2026-12-03
- Prior Investigation Reviewed: round 1 (this file) and `api-e2e-execution-coverage-report.md` round 1 (Fail on API-07b)
- Latest Authoritative Investigation: this file, round 2
- Validated commit: branch `fix/autobyteus-22-small-follow-ups` at `4caada6c88` = `ce22b7819e` (product code identical to `9139303080`; later commits are ticket documents only) + this round's three test files. Planned at `e400c9d69a`. Implementation diff base: `162e9680ea` (CRR-001 CAND-06), not `ba27a95bfb`.

## Round 2 Plan (IR-002 / SR-004)

- Validated commit: `e59cd3e6b5` (code; docs in `69dd211d42`). No base merge since round 1 (`git log --merges 4caada6c88..HEAD` empty). Code changed since round 1 (`git diff --name-only 4caada6c88 e59cd3e6b5 -- . ':!tickets'`): 7 server source files (`runtime-not-signed-in-error.ts`, `launch-usability-check.ts`, `runtime-availability-service.ts`, the four backends' text call sites), server tests, `docs/modules/agent_execution.md`. No web, watcher, build-input, launcher or settings file.
- Basis changes: REQ-B1 (launch-check refusals say signed out in the same terms, DEC-010), AC-B6 (adds `delegate_task` to an agent on another node and on the same node), DEC-011 (glossary names: Codex App Server, Claude Agent SDK, Grok Build, Antigravity CLI). Launch-check detail: "<Name> isn't signed in on the node the agent would run on (sign in to <Name> in Settings → Agent Runtimes for that node)."

| Case | Round 2 decision | Why |
| --- | --- | --- |
| API-01 | Reused for web, watcher, E (IMP-07..IMP-11, IMP-C1); server rows superseded by IMP-12..IMP-15 (`e59cd3e6b5`, Reused) | SR-004 changes no web or watcher file |
| API-02 | Rerun | test file and the Grok text changed (names) |
| API-03 | Reused (round 1) | settings code and test unchanged |
| API-04 | Rerun | Codex text and test file changed (names) |
| API-05, API-06 | Rerun in the same probe as API-07 | every text changed (names); the probe runs them together |
| API-07 | Rerun: 07a, 07b (peer), **07c new: same-node delegation to a signed-out Antigravity agent** | the fix; AC-B6 now names the same-node form |
| API-08, API-09, API-10, API-13, API-16 | Reused (round 1) | no launcher, web, desktop, build-input or settings change |
| API-11, API-12 | Run (owed) | whole suites once per ticket, on this commit |
| API-14 | Reused: server = IMP-13 (`e59cd3e6b5`); web = round 1 (no web change) | — |
| API-15 | Reused (round 1) with API-04 for the new text | the web renders the run ERROR's message unchanged; the text at the WebSocket boundary is API-04's |
| API-17 (new) | Run: live Claude with no login (`RUN_CLAUDE_E2E=1 … claude-agent-auth-marker-reply.e2e.test.ts -t "without credentials"`) | IMP-03's test now expects "Claude Agent SDK" and was not rerun live (implementation handoff) |
| API-18 (new, added during the round) | Run: the two gated delegation suites (`RUN_AGY_FAILURE_E2E=1`): `model-routing-delegation` and `remote-delegation-two-server` | they exercise delegation admission and Model Routing over real HTTP/WS/GraphQL with several server processes; SR-004 changes that admission; they need the real `claude` on PATH, signed out in the disposable HOME |

- API-07c method (temporary probe): on node alpha, `ANTIGRAVITY_CLI_COMMAND` is a small switch script beside the scripted delegator CLI: `agy models` answers from the scripted CLI until a flag file exists in the container, then from the image's **real** agy (signed out); every other call goes to the scripted CLI. The delegator run starts while the flag is absent, the flag is set, then the delegator calls `delegate_task` for alpha's own Antigravity agent. Admission therefore reads the real signed-out agy, as it does for a real delegator on another runtime (Codex, Claude) with a signed-out Antigravity beside it. Emulated part: the delegator's own runtime (no non-agy scripted tool-calling CLI exists).
- Model Routing's signed-out form (`facts.signedOutRuntimes`): unit-tested (IMP-12, `launch-usability-check.test.ts`); the gated `model-routing-delegation` suite (API-18) runs Model Routing's delegation paths live with the scripted AGY.
- Evidence decisions (Solution Designer): DEC-012: AC-B6's same-node form is proven by IMP-12 plus the live peer form API-07b; untested scope: the live same-node fallback note in the delegating agent's tool result (no test vault, no local model, no non-agy scripted delegator on this host). DEC-013: API-07c (inherited launch on a signed-out runtime) is outside the ticket's scenarios: an observation, FU-006, not routed.

## Current Requirement And Design Basis

- **A** (REQ-A1/A2, AC-A1/A2): `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` and `…_LOGIN_TOKENS` save and list through `updateServerSetting`/Settings, checked at save (unknown runtime → the startup message; switch not `true`/`false` → "must be true or false"); every other sensitive name stays refused and hidden.
- **B** (REQ-B1..B4, AC-B1..B6, QR-002/003): one `RUNTIME_NOT_SIGNED_IN` error when Codex/Claude/Grok/Antigravity is not signed in on the node the agent runs on. Codex/Claude: run `ERROR` with the runtime's text as `details`, turn ends, no "Reconnecting… n/5" segments, user can send again. Grok/Antigravity: start failure whose message is the shared text + "(<Runtime> said: …)" except Antigravity's availability check (shared text only, DEC-009); shown the same for a standalone run, a team member and a delegated agent (also on another node). No sign-in URL anywhere. REQ-B2: a signed-in transient 401 makes no claim.
- **C** (AC-C1/C2): watcher test waits on conditions; 20+20 runs; mutation check.
- **D.1** (AC-D1): "Needs connecting" hint names `autobyteus-docker status` (with the node's port) and `access-code --name <node>`, en and zh-CN.
- **D.2** (AC-D2a/b): a container node at this computer's own address (Tailscale/LAN/VPN/loopback) is `local_container` in Phone Setup; others unchanged.
- **E** (AC-E1/E2): `CHROME_DEVEL_SANDBOX` passes into an isolated launch; the doc's steps give a sandboxed isolated instance with no host change.
- **D.3** (AC-D3): not implemented (DEC-005 `Needs user`); out of this round.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-A1, SCN-B1, SCN-C1, SCN-D1, SCN-D2, SCN-E1 (SCN-D3 excluded until DEC-005).
- Real-use scenarios added from the implemented behaviour:
  - SCN-B1-restore (CRR-001): reopening a saved Grok / Antigravity run while signed out (trigger: the next message to a stopped run).
  - SCN-B1-team / SCN-B1-delegated: the same start failure seen by a team member and by an agent another agent delegated to (trigger: a message to the member; the delegator's `delegate_task` tool call).
  - SCN-B1-peer: an agent delegated to a peer node whose runtime is not signed in (trigger: `delegate_task` with that node), the "team member on another node" of AC-B6.
  - SCN-B1-resend: after the Codex not-signed-in error the user sends again (trigger: a second message on the same run).
- Contrived / unsupported (not tested): none recorded by the designer.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-A1 two relay settings save/list, checked at save | Changed | REQ-A1, DEC-001 | GraphQL settings boundary (durable e2e case) + Settings page on a disposable instance |
| BEH-A1 other sensitive names refused/hidden | Preserved | REQ-A2 | GraphQL near-miss refusal in the same durable case; unit (IMP-05) |
| BEH-B1 Codex not signed in → one ERROR | Changed | S-B1 | Real `codex app-server` with a signed-out `CODEX_HOME` through the real server and WebSocket (new gated durable e2e) |
| BEH-B1 transient signed-in 401 → no claim | Preserved | REQ-B2 | Unit (IMP-02, recorded payloads); live reproduction not feasible on demand |
| BEH-B2 Claude no login | Changed | S-B2 | IMP-03 live (reused) |
| BEH-B3 Grok `Authentication required` at start / restore | Changed | S-B3, D-3 | Recorded-wire Grok replay e2e (stale case rewritten) + real Grok in a disposable container (start, restore, team member, delegated, peer) |
| BEH-B4 Antigravity availability check / start refusal | Changed | S-B4, DEC-009 | Real agy in a disposable container (start, restore, team member, timing) |
| Start-failure carriers (standalone, team member, delegated, peer) | Preserved carriers, new text | Data Contract §2 | Live forms in the container pair |
| BEH-C1 watcher test | Changed (test) | REQ-C1 | IMP-C1a/b/c reused |
| BEH-D1 hint text | Changed | REQ-D1, DEC-007 | Web unit (IMP-10) + rendered in a worktree desktop build + the command it names |
| BEH-D2 kind rule | Changed | REQ-D2 | Web unit (IMP-07/10) + Phone Setup in a worktree desktop build with a disposable Docker node at this computer's Tailscale address |
| BEH-E1 sandbox launch | Changed | REQ-E1/E2 | IMP-11 + the documented steps with this worktree's extracted AppImage |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | settings rule; four runtime failure paths | IMP-02, IMP-05 (unit, recorded payloads) | real CLIs' current output and process behaviour | Live API with real CLIs (signed out) |
| API / transport / contract | Yes | `updateServerSetting`/list; run `ERROR` `details`; command ack / activation cause messages | unit + IMP-03 (Claude WS) | GraphQL boundary for A; WS for Codex; activation carriers in a real server | Server E2E (in-process / built) and container nodes |
| Frontend component / state | Yes | `NodeAccessNotice`, `phoneConnectionWays`, `phoneAccessStore` | IMP-07, IMP-10 | live `/remote-access/network` facts and a real Docker node | Desktop instance |
| Browser integration / user journey | Yes | Manage Nodes notice, Phone Setup, Settings, chat error | component mounts only | rendered result in the real app | Isolated desktop instance of a worktree build |
| Authentication / session / permissions | Yes | which setting names are secret | unit | GraphQL listing | GraphQL e2e |
| Desktop renderer / web-equivalent UI | Yes | as above | as above | as above | Isolated instance |
| Desktop shell / Electron-specific integration | Yes | `isolatedBaselineEnv.json` (launch env), Chromium sandbox helper | IMP-08, IMP-11 | real Chromium accepting Chrome's helper; renderer sandboxed | Documented steps with an extracted AppImage |
| Process / lifecycle | Yes | Codex turn interrupt and resend; agy/grok start refusal and process release | unit | real app-server/agy/grok processes | Live CLIs |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | Yes | activation failure across nodes (delegation to a peer) | unit of carriers | real two-node path | Two disposable container nodes |
| External integration | Yes | Codex 401 from api.openai.com; Grok ACP; agy | recorded payloads | wording/shape drift | Live CLIs (signed out, no provider spend) |

## Project Execution Discovery

- Assigned worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`
- Stack: pnpm monorepo; server `autobyteus-server-ts` (Fastify, GraphQL, Prisma/SQLite, vitest); web `autobyteus-web` (Nuxt + Electron); Docker server image `autobyteus/autobyteus-server:beta`.
- Testing guideline: `TESTING.md` (root). No closer `TESTING*.md` on the changed paths.
- Conflicts / discrepancies:
  - AC-D1 asks to run the launcher command live "against a disposable launcher node"; TESTING.md ("The public Docker launcher can reach the user's nodes", REQ-013 of autobyteus-623) forbids running the launcher against the real Docker daemon with any command. Followed TESTING.md: the launcher's `access-code --name` is proven by its fake-Docker suite (real node client against a real Unix socket), and the code the launcher asks the container for is produced by the same in-container command on a disposable container. Recorded as a deviation from the AC's verification intent, not from its outcome.
  - The handoff's diff base `ba27a95bfb` is wrong (CRR-001 CAND-06); `162e9680ea` used.
- Changed build-input paths: `autobyteus-web/scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs` (matches `*/scripts/**`). Fresh-start case API-13 (Linux x64 desktop job from a fresh clone); its AppImage is also the build used by API-09/API-10/API-15/API-16.
- Required secrets: none. Every B check is signed-out by construction; no provider key, no user login is read (`CODEX_HOME`, `CLAUDE_CONFIG_DIR`, container volumes are throwaway).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Global testing rules | layers; whole suites once per ticket (server E2E and phone probe are API/E2E's); `env -i` for E2E; one heavy run at a time, `--maxWorkers=2`; Docker nodes only test-owned on fresh volumes; never run the launcher on the real daemon; never the user's app or docker-8001/8002; fresh-start build rules; isolated instance rules |
| `docs/isolated-app-instances.md` | Isolated instance, Linux recipes, new E section | `isolated-app start --app <dir>/squashfs-root/autobyteus`; sandbox confirmation steps |
| `AGENTS.md` (root) | test vault rule | no keys needed here |
| `.github/workflows/release-desktop.yml` (Build Linux x64) | fresh-start build commands | `pnpm install --frozen-lockfile`; `prepare-build-trust.mjs build-only`; `node --test scripts/desktop-package/*.test.mjs`; `go test ./...` (linux-install); `pnpm build:electron:linux:x64` (flavor personal); verify steps |
| implementation handoff "Environment Or Dependency Notes" | toolchain | `PATH=/tmp/ab22-bin:~/.nvm/…/v22.23.2/bin`; `nuxi prepare` once |
| My semantic memory (relay pair, two-node harness) | container owner access, pairing, server package image build | `node-access-cli.js access-code` in container + `/rest/node-access/setup-exchanges`; buildx `--target server-package` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| In-process server (E2E files) | `autobyteus-server-ts` | `env -i … pnpm exec vitest run <file> --no-watch` | one vitest at a time per worktree (shared Prisma test DB) | test output | test teardown |
| Server E2E suite | repo root | `env -i … pnpm test:e2e` after `pnpm -C autobyteus-server-ts build` | heavy, ~1 h | vitest summary | process end |
| Worktree server image | repo root | `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --output type=local,dest=<dir> .` | heavy | folder holds `dist/app.js` | remove folder at end |
| Disposable container nodes | — | `docker run -d --name ab22-api-<x> -v ab22-api-<x>-…:… -p 127.0.0.1:<port>:8000 -v <pkg>:/opt/autobyteus/server-package:ro autobyteus/autobyteus-server:beta` | fresh named volumes → every CLI signed out | `/rest/health` or GraphQL | `docker rm -f -v` + `docker volume rm` by name; `docker ps -a`/`volume ls` before/after |
| Fresh clone desktop build | `/home/ryan-ai/hdd_drive/ab22-api-scratch/fresh` (executed; planned `/tmp/ab22-api-fresh`) | release job commands, inside disposable `ubuntu:22.04` container `ab22-api-fresh-build` (the host has no C toolchain; the runner has) | heavy | AppImage present + verify steps | remove clone and image at end |
| Isolated desktop instance | repo root | `pnpm --silent isolated-app start --app <squashfs-root>/autobyteus` | own data, own ports; never the user's app | `start` JSON | `isolated-app stop <id>`; `list` shows none |
| Phone probe | `autobyteus-web` | `pnpm -C autobyteus-web test:e2e:mobile-shell` | heavy, ~25 min | ledger | probe cleanup receipt |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Signed-out Codex | empty temp `CODEX_HOME` (no `auth.json`) | never the user's `~/.codex` | removed by the test |
| Signed-out Grok / agy | fresh container volumes (`/root` holds CLI sign-ins) | never docker-8001/8002 volumes | `docker rm -f -v`, volumes removed by name |
| Owner credential for container nodes | in-container `node-access-cli.js access-code` → `/rest/node-access/setup-exchanges` | never written to evidence | discarded with the container |
| Scripted delegator agent | `tests/fixtures/agy-failure-cli.mjs` (`ANTIGRAVITY_CLI_COMMAND`, `CALL_TOOL:{…}`) mounted read-only | no provider calls | — |
| Grok recorded wire | `tests/fixtures/grok-acp` replay (`GROK_BUILD_COMMAND`) | no provider calls | — |
| Docker node at this computer's Tailscale address | disposable container published on `100.100.151.112:<free port>` (as the user's own nodes are) | owner credential required for every request; removed after the check | removed by name |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/runtime/grok-build-runtime-replay.e2e.test.ts` "fails run creation with Grok's own authentication error text when Grok is not logged in (AC-012)" | `createAgentRun.message` contains `"Grok Build: Authentication required: no auth method id provided"` | REQ-B1/B4, AC-B3/AC-B5 | `Needs Update` (made untrue by this ticket: the message is now the shared text + "(Grok said: …)") | design Data Contract §2; `acp-session-launcher.ts` outer catch | Rewrite to the new text; keep "no workspace path in the message" |
| `tests/e2e/runtime/claude-agent-auth-marker-reply.e2e.test.ts` | updated by implementation (IMP-03) | AC-B2 | `Still Valid` | IMP-03 | reuse |
| `tests/e2e/runtime/agy-runtime-availability-graphql.e2e.test.ts` | Settings availability reason "Not signed in on this node. Run `agy` to sign in." | capability DIAGNOSTICS (unchanged by design, DEC-009) | `Still Valid` | design S-B4 step 0 ("Settings and model listing still use their fixed diagnostic") | runs in the E2E suite |
| `tests/e2e/server-settings/server-settings-graphql.e2e.test.ts` "keeps credential-like settings out…" | sensitive name refused | REQ-A2 | `Still Valid` | — | add a case for A next to it |
| `tests/integration/services/server-settings-service.integration.test.ts`, `tests/unit/services/server-settings-service.test.ts` sensitive cases | other credential keys refused | REQ-A2 | `Still Valid` | IMP-05/IMP-06 passed | none |
| `tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` | writes the two settings through the container `.env` (they were refused by the API) | REQ-A1 | `Still Valid` (the `.env` path still works; the API path is now an option, not a requirement) | — | none (gated Docker suite, not rerun) |
| unit tests listed in the handoff (Codex, Claude, ACP, agy, capability, coordinator, secret names, watcher) | per IMP rows | AC-A*, AC-B*, AC-C1 | `Still Valid` | IMP-02, IMP-05, IMP-C1* | reuse |
| web specs `NodeAccessNotice`, `phoneConnectionWays`, `phoneAccessStore` | D.1 text, D.2 kind rule | AC-D1, AC-D2a/b | `Still Valid` | IMP-07, IMP-10 | reuse |
| `scripts/tests/test_public_docker_launcher_access_code.py` | `access-code --name autobyteus-server-0` prints a code through the real node client and socket (fake Docker) | AC-D1 (the command the hint names) | `Still Valid` (launcher unchanged) | — | run as API-08a |
| `autobyteus-web/scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs` | baseline list includes `CHROME_DEVEL_SANDBOX` | AC-E2 | `Still Valid` | IMP-11 | reuse |
| Every other server E2E file | — | preserved behaviour | `Still Valid` unless the suite shows otherwise | — | API-11 whole suite |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-A1, AC-A2, AC-B1..B5 (unit), AC-B2, AC-C1, AC-C2, AC-D1 (text), AC-D2a/b (unit), AC-E2 | unit, live Claude, suites | Reused | IMP-02, IMP-03, IMP-05, IMP-06, IMP-07, IMP-08, IMP-09, IMP-10, IMP-11, IMP-C1a, IMP-C1b, IMP-C1c | Ran on `9139303080` or on the `dc47365179` tree; `git diff --name-only 9139303080 e400c9d69a` lists only `tickets/`; for the `dc47365179` rows (IMP-02, IMP-03) the later commits touch only the watcher test, web and E files, none of the code they exercise. IMP-04 (server typecheck) is rerun as API-14 because later commits and this round change test files |
| API-02 | AC-B3, AC-B5 (standalone, GraphQL) | GraphQL `createAgentRun` → ACP launcher → recorded real Grok wire | Durable (update) | `env -i … vitest run tests/e2e/runtime/grok-build-runtime-replay.e2e.test.ts -t "AC-012"` | Stale case made untrue by B |
| API-03 | AC-A1, AC-A2 | GraphQL `updateServerSetting` / `getServerSettings` → service → relay normalizers → `.env` | Durable (add) | `env -i … vitest run tests/e2e/server-settings/server-settings-graphql.e2e.test.ts` | No GraphQL-boundary coverage of the two settings |
| API-04 | AC-B1, AC-B5 (Codex details), REQ-B3, QR-002, SCN-B1-resend | real `codex app-server` (signed-out `CODEX_HOME`) → Codex backend → run stream → agent WebSocket | Durable (add, gated `RUN_CODEX_E2E=1`) | `env -i … RUN_CODEX_E2E=1 vitest run tests/e2e/runtime/codex-not-signed-in.e2e.test.ts` | The S-B1 sequence (401 → `account/read` → interrupt → one ERROR) depends on the real app server's notifications and interrupt answer; unit tests use recordings |
| API-05 | AC-B3, AC-B5, AC-B6, SCN-B1-team/delegated/restore | real `grok` signed out in a disposable container node running this worktree's server package; GraphQL, agent/team WebSockets, scripted agy delegator | Temporary Probe | container script in `evidence/` (start, first message, team member, delegated, restore) | Real Grok CLI and the image's environment; a probe because it needs Docker images and container lifecycles that the repository's gated suites do not own for Grok |
| API-06 | AC-B4, AC-B5, QR-002 (agy), SCN-B1-team/restore | real `agy` signed out in the same kind of container | Temporary Probe | as API-05 | Antigravity must never run on the host |
| API-07 | AC-B6 (peer), AC-B5 | two disposable container nodes paired; `delegate_task` to an agent on the peer whose Grok / agy is signed out | Temporary Probe | as API-05 | the cross-node activation failure path |
| API-08 | AC-D1 | launcher `access-code --name` (fake Docker); in-container `node-access-cli.js access-code` on a disposable container | Existing Test + Temporary Probe | `python3 -m unittest scripts/tests/test_public_docker_launcher_access_code.py -v`; `docker exec ab22-api-… node …/node-access-cli.js access-code …` | TESTING.md forbids the launcher on the real daemon |
| API-09 | AC-D1 (rendered), AC-D2a | worktree desktop build (isolated instance): Manage Nodes notice for a node added by `http://localhost:<port>`; Phone Setup for a disposable Docker node added from its access code at `100.100.151.112:<port>` | Journey | isolated instance + CDP DOM assertions + screenshots | live facts and rendering |
| API-10 | AC-E1, AC-E2 | the doc's steps with this worktree's extracted AppImage | Journey | doc steps verbatim; `/proc/<pid>/status` per renderer; `pgrep -- --no-sandbox`; log | the method's real proof |
| API-11 | all server (preserved) | whole server E2E suite | Existing Test | `env -i … pnpm test:e2e` after `pnpm -C autobyteus-server-ts build` | once per ticket (TESTING.md) |
| API-12 | AC-D1/AC-D2 preserved phone bundle | whole phone probe | Existing Test | `pnpm -C autobyteus-web test:e2e:mobile-shell` | renderer code in the phone bundle changed |
| API-13 | build inputs | fresh clone, Linux x64 desktop job | Journey (fresh-start) | `git clone --no-local`, `pnpm install --frozen-lockfile`, the job's steps in order | a `*/scripts/**` path changed |
| API-14 | cheap gates | both typechecks, guards | Existing Test | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; guards | test files changed this round |
| API-15 | AC-B1 (user surface) | worktree desktop build with a signed-out `CODEX_HOME`: Codex agent, send twice | Journey | isolated instance + CDP | the chat shows one error segment and the user can send again |
| API-16 | AC-A1 (Settings page) | worktree desktop build: Settings → server settings, save both values and the bad ones | Journey | isolated instance + CDP | the Settings path of AC-A1 |

- Test progress log needed: `Yes`.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-03 | `autobyteus-server-ts/tests/e2e/server-settings/server-settings-graphql.e2e.test.ts` (new case) | the settings API boundary of AC-A1/A2 |
| API-04 | `autobyteus-server-ts/tests/e2e/runtime/codex-not-signed-in.e2e.test.ts` (new, gated `RUN_CODEX_E2E=1`, no login, no provider spend) | the Codex sequence against the real app server; catches `codexErrorInfo` shape drift on a Codex upgrade (design risk) |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-02 | `grok-build-runtime-replay.e2e.test.ts` AC-012 case | expect the shared text closed by "(Grok said: Authentication required: no auth method id provided.)" | name updated to the new behaviour |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron (Linux), worktree AppImage extracted (`squashfs-root`).
- Instructions: `TESTING.md` (Isolated desktop instance, Linux), `docs/isolated-app-instances.md`.
- Web-equivalent behaviour: D.1 notice, D.2 Phone Setup, Settings (A), chat error (B1).
- Shell-specific: E (sandbox helper, launch environment).
- Approach: one isolated instance started exactly as the E doc says (it is also the sandbox-on instance for the journeys), driven over its control endpoint (CDP).
- No disturbance: the user's running AutoByteus and docker-8001/8002 are not touched; the instance has its own data root and ports.

## Live Environment And Fixture Plan

- Order (one heavy run at a time): API-02/03/04 single files → server-package image build → containers API-05..08 → server build + API-11 → API-13 fresh build → API-10/09/15/16 on the instance → API-12 phone probe → API-14 gates.
- Container nodes: `ab22-api-*` names, fresh named volumes, `127.0.0.1` ports (the D.2 node on the Tailscale address as the user's own nodes are published), this worktree's server package mounted read-only. `docker ps -a` / `docker volume ls` recorded before and after.
- No credentials, setup codes, grants or node keys in evidence.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-B1 alternate: a signed-in Codex receiving a transient 401 | cannot be produced on demand against the real service without a login and a server-side failure | low: unit-tested with recorded payloads (IMP-02: transient signed-in 401, failed read, `notRequired`) | No | none |
| AC-D3 | not implemented (DEC-005 `Needs user`) | — | — | next revision |
| macOS/Windows desktop packaging (fresh start) | needs the runners | low: change is a JSON entry and a test file | No | — |
| AC-B6 same-node: the live fallback note in the delegating agent's tool result | needs a real non-agy tool-calling delegator (provider key or local model); no test vault on this host | low: resolver and note unit-tested (IMP-12); the peer form proven live (API-07b) | No | Accepted Unverified Risk (DEC-012) |
| API-12 media cases MSP-89/90/91/92/114; API-11 `node-vocabulary-stored-names-startup` | `ffmpeg` and `sqlite3` not installed on this host | none for this ticket (unrelated code) | No | — |

## Ambiguities Or Reroute Triggers

- Planning time: none.
- Execution (round 2): none; every broad-run failure predates the ticket (base comparisons) or comes from the environment.
- Execution (round 1): API-07b, an execution failure, routed through failure-origin review (`/code_reviewer`). A delegation to an Antigravity agent whose agy is signed out is refused at delegation admission (`CollaboratorLaunchResolver.checkConfigured` → `LaunchUsabilityCheck.runtimeVerdict`) with the capability's fixed diagnostic ("…cannot run there: Not signed in on this node. Run `agy` to sign in, and Model Routing is off…"), before any run starts, so the shared text of AC-B5 never appears. The design (Data Contract §2) walks the delegated form only through activation. Preliminary classification `Design Impact`.

## Deviations Recorded During Execution

- API-07: the same-node Antigravity delegated form was not run live (the only scripted tool-calling delegator is itself an agy CLI sharing the node's `ANTIGRAVITY_CLI_COMMAND`); read from code (`delegator-catalog.ts`, `catalog-delegation.ts`): same admission, same text.
- API-09: AC-D2a's add at this computer's Tailscale address needs the desktop's node joined to the user's private network (Private Network extension, user account); proven via this computer's LAN address (same kind rule), Tailscale-address form Only The User Can Check.
- API-13: run in a disposable `ubuntu:22.04` container (host lacks `make`); `GITHUB_REPOSITORY` added as every runner sets it.
- API-11/API-12: `Next Round` in round 1; run in round 2 on `e59cd3e6b5`.
- Round 2: API-07c run as an emulated same-node probe (method above); its result is the inherited-launch refusal, an observation (DEC-013, FU-006). API-18 added. Base comparisons on `162e9680ea` in a disposable worktree for every failure in API-11, API-12 and API-18 (FU-007, FU-008, FU-009). CON-007: the shared two-server test file is not changed; the RC-34 diagnosis used a separate copy, deleted, kept only as a diff in evidence.
- Safety: one `docker image prune -f --filter dangling=true` while rebuilding the runner image (see the report's Cleanup).

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (API-02 update, API-03 and API-04 add)
- Reroute Required Before Validation Execution: `No`
- Notes: the ticket is `High` risk, so changed test code goes to code review for proportional test review on a pass.
- Round 1 outcome (2026-12-03): `Fail` on API-07b (AC-B5, AC-B6); failure-origin review requested from `/code_reviewer`. Next round: rerun API-07 (both forms, plus a same-node delegated form if the fix makes one feasible), API-11, API-12, and whatever the fix touches; reuse the rest by the changed-files rule.
- Round 2 outcome (2026-12-04): `Pass` at `e59cd3e6b5`. API-07b proves the peer form with the exact glossary text; API-02/04/05/06/17 the renamed texts live; API-18 the delegation suites; API-11 and API-12 pass for this change (failures with causes, base-checked, FU-007..FU-009). No durable test change by API/E2E this round; the three round-1 files go to proportional test-code review (`/code_reviewer`).
