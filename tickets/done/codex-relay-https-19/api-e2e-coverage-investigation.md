# API/E2E Coverage Investigation: autobyteus-19 (codex-relay-https-19)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md).

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-002, user 2026-12-02: DEC-001 = B, DEC-006 = a)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md) (SR-001..SR-004)
- Design Spec (required on every route): [design-spec.md](design-spec.md) (SR-003 with SR-004 corrections)
- Supplemental Task Artifacts: [evidence/P19-probe-summary.md](evidence/P19-probe-summary.md), `evidence/P19-*`, `probes/`
- Design Review Report: [design-review-report.md](design-review-report.md) (ARCH-REV-001 Pass, N-1..N-5)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md) (IR-001, commit `ccc09d2282`)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md)
- Code Review Report: [code-review-report.md](code-review-report.md) (CRR-001 Pass, no findings)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Delivery Revision Record (delivery re-entry only): [delivery-revision-record.md](delivery-revision-record.md); [release-deployment-report.md](release-deployment-report.md)
- Relevant Delivery Revision IDs: `DR-001` (Local Fix: the base's autobyteus-623 change to `test-support/live-e2e/test-runtime-bootstrap` broke this ticket's gated suite; fixed in IR-002 `1435d16b90`, test-code review CRR-003 Pass)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: round 1, CRR-001 Pass, routed by `/code_reviewer` (Medium / High). Round 2, CRR-003 Pass of delivery's DR-001 Local Fix (IR-002 `1435d16b90`, on merge `bc23191b1a` of `origin/personal` @ `8e1609ec00`), routed by `/code_reviewer`: rerun the gated suite once on the merged state
- Prior Investigation Reviewed: round 1 (this document)
- Latest Authoritative Investigation: this document, round 2

## Current Requirement And Design Basis

Codex becomes a login-token runtime again (REQ-001). On a relayed node that lists `codex_app_server` in `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` (C1), the Codex app-server launches as the custom provider `autobyteus_relay` on the ChatGPT login (`requires_openai_auth`, no WebSocket, `remote_compaction="v2"`, apps/plugins off) against the existing plain-HTTP loopback relay, with `CODEX_HOME=<app-data>/codex-relay-home` holding a placeholder `auth.json` (node pass + fixed placeholders; REQ-002, REQ-005). The relay node attaches its own Codex login (read per call, never written or renewed) on the `openai` login-token route to `https://chatgpt.com` (`codex/*` GET/POST, `wham/*` GET), or refuses with C2 off / missing / expired (REQ-003). The sandbox offer lists Codex (REQ-004). Everything else is unchanged (REQ-006). Codex on the relayed node does normal agent work: turns, shell tools, compaction (REQ-007).

The code reviewer and the implementation handoff leave to API/E2E: AC-001's container side and AC-002 in a product run on the DEC-006 (a) pair, and AC-005 live; AC-003/AC-004 live parts optionally.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (Codex agent on a relayed Docker node on the relay node's ChatGPT login), SCN-002 (multi-turn, shell, compaction), SCN-003 (relay node refuses: C2 off, login missing; expired by repository evidence), SCN-005 (other runtimes unchanged: Claude login token, Gemini API-key relay). SCN-004 (sandbox offer) by repository evidence only (Linux sandboxes are out of scope, FU-581-02; sandboxes run only on macOS Docker Desktop).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - SCN-001a, the owner's configuration step itself: before `codex_app_server` is listed, Codex on the Docker node is signed out (docker-8001's state today); the owner lists it in the node's `.env` and restarts the container. Trigger: settings-file edit + container restart. (The settings API refuses the two `TOKEN`-named relay settings as sensitive, so `.env` is the owner's only way, as docker-8001 has it; pre-existing, FU-003.)
  - SCN-003a, recovery: after a refusal because the relay node's Codex login is missing, the owner signs in on the relay node again and the next turn of the same run answers without any change on the relayed node (the login is read per call). Trigger: the login file reappears.
  - SCN-003b, the relay node's owner turns C2 off and on while the relayed node's Codex run stays open. Trigger: the relay node's `.env` edited and the relay node restarted (same port, data and pairing; the settings API refuses this name, FU-003).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 C1 accepts `codex_app_server` | Changed | design DS-004; `provider-relay-settings.ts` | Unit (reused IMP-02); live: the container starts with it listed |
| BEH-002 Codex on the relayed node runs on the relay node's login | Added | design DS-001; launch config | Live on the DEC-006 pair (new durable gated suite) |
| BEH-003 relay node `openai` login-token route, Codex login source, refusals | Added | design DS-002 | Integration (reused IMP-03); live product refusals on the pair |
| BEH-004 sandbox offer lists Codex | Added | design DS-003 | Unit (reused IMP-02) |
| BEH-005 Claude, Gemini, Codex API key, unrelayed | Preserved | REQ-006 | Unit (reused IMP-02, IMP-08); live on the pair needs credentials (see Not Tested) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | C1 list, relay table, login reader, handler, offer, launch config | IMP-02, IMP-03, IMP-08 | none beyond the boundaries below | — |
| API / transport / contract | Yes | relayed Codex's HTTP calls through local relay → signed peer channel → relay node → chatgpt.com | IMP-03 (fake provider), IMP-05 (real Codex and chatgpt.com, in one process) | real network between two processes in different network namespaces (container ↔ host), the image's own Codex 0.172 started by the product | DEC-006 pair (live) |
| Frontend component / state | No (description strings only) | — | IMP-04 | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | Yes | credential attached on the relay node; the relayed node holds a node pass only | IMP-03, IMP-05 | a real container's files and processes holding no credential | DEC-006 pair: value scan of the container |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | the product's app-server launch (per workspace folder), container restart after the C1 change | IMP-02 (shape) | the product's own run creation and app-server launch in a container | DEC-006 pair |
| Persisted-data transition | No (`Not Affected`) | placeholder home regenerated per launch | IMP-02 | — | live: the file the product wrote |
| Worker / queue / distributed coordination | Yes | two nodes, pairing, relay peer | IMP-03 | real pairing over Docker networking | DEC-006 pair |
| External integration | Yes | chatgpt.com via the relay node's login | IMP-05 | Codex 0.172 in the image, started by the product (R-1) | DEC-006 pair |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19`, branch `feature/codex-relay-https-19`
- Project type and runtime stack: pnpm monorepo; Fastify/GraphQL server (`autobyteus-server-ts`, Node 22), Nuxt/Electron web; Docker server image `autobyteus/autobyteus-server:beta`
- Project testing guideline path(s): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19/TESTING.md` (no closer `TESTING*.md` under `autobyteus-server-ts/`)
- Conflicting, missing, or unclear project instructions:
  - TESTING.md "Forcing compaction early" says a live compaction run is not required proof and runs only when the user asks. AC-002 (user-approved requirements) requires a live compaction ("Live"), so the user asked for it; this run follows AC-002.
  - TESTING.md's Docker-node recipe assumes a host node reachable from the container. On Linux, `host.docker.internal` (host-gateway) is the `docker0` address, where a built test node bound to `127.0.0.1` does not listen. The suite adds a test-owned TCP forwarder on the `docker0` address at the relay node's port, so the node's own Docker-host-alias address (`http://host.docker.internal:<port>`) works as on Docker Desktop.
  - The test vault (`~/.autobyteus-test/vault`) does not exist on this machine (`pnpm test-vault status`: `TEST_VAULT_NOT_FOUND`). AC-005 live needs a Gemini API key and a Claude login token on the relay node; see Not Tested.
- Changed build-input paths: `None` (`git diff --name-only 44170f7e25...HEAD` touches `src/**`, `tests/**`, `docs/**`, `GLOSSARY.md`, `autobyteus-web/localization/**`; no manifest, lockfile, tsconfig, script, workflow, Docker or contract-package path, and no new cross-package import). No fresh-start build case.
- Required environment variables or secrets available: Codex login on this machine `Yes` (read only under DEC-006 a); test vault `No`.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Test layers, Choosing the path | layers | server unit/integration commands; both typechecks for any TS change |
| `TESTING.md` § Environments: Docker server nodes | test-owned containers | own container from the image, `127.0.0.1` free port, fresh volumes, worktree server package over `/opt/autobyteus/server-package`; `docker rm -f -v` |
| `TESTING.md` § Test-only runtime CLI settings | Codex login use | throwaway `CODEX_HOME` with a symlink to `~/.codex/auth.json`; never edit `~/.codex`; per-run `-c` override |
| `TESTING.md` § Forcing compaction early | compaction | `model_auto_compact_token_limit` |
| `TESTING.md` § Node credentials | owner access | built node: `startBuiltTestServer`; container: access code from `node-access-cli.js access-code` exchanged at `/rest/node-access/setup-exchanges` |
| `TESTING.md` § Live Codex model | model | `gpt-6.1-terra` preferred |
| `autobyteus-server-ts/tests/e2e/restart-resume/running-runs-docker-node.e2e.test.ts` | container harness pattern | `docker run` args, access-code exchange, agent WebSocket |
| `autobyteus-server-ts/tests/e2e/helpers/pair-nodes.ts` | pairing | one-click `own` grant |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` § Provider Relays | C1/C2/activity log contract | C2 read per call; C5 activity fields |
| `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh` | the launcher's real `docker run` shape | `--cap-add SYS_ADMIN --security-opt seccomp=unconfined`, volumes |
| `/home/ryan-ai/.autobyteus/server-data/memory/semantic/.../autobyteus-two-node-e2e-and-runtime-switch.md` | own notes | `.env` kept across restarts by the harness; commit identity |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Relay node (built `dist/app.js` of the worktree) | `autobyteus-server-ts` | `startBuiltTestServer` with throwaway `HOME`, `CODEX_HOME` (symlink to `~/.codex/auth.json`), remote collaboration on, C2 on; `PATH` without the host's `codex` so the relay node never runs Codex itself (it would renew the user's login) | own data root and DB under `tests/.tmp`, `db/` | "Server listening" | `stop()`, `removeOwnedTestRuntime` |
| docker0 forwarder | test process | `net.createServer` on the `docker0` gateway address at the relay node's port → `127.0.0.1:<port>` | test-owned | container reaches `host.docker.internal:<port>` | closed in `afterAll` |
| Relayed Docker node | — | `docker run` of `autobyteus-server:api19-<commit>` (published `beta` + this worktree's server package), `127.0.0.1:<free>:8000`, anonymous volumes, `--add-host host.docker.internal:host-gateway` | Codex 0.172.0 in the image | `/rest/health` | `docker rm -f -v` |
| Test image | worktree root | `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --platform linux/amd64 --load -t api19-server-package:<commit> .`, then `FROM beta` + `COPY --from=pkg / /opt/autobyteus/server-package/` | local only | image exists | `docker rmi` at the end |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| The relay node's Codex login | symlink in a throwaway `CODEX_HOME` to `~/.codex/auth.json` (TESTING.md) | read only (DEC-006 a consent); content hash and mtime recorded before/after; never printed | symlink removed with the temp folder |
| Owner credential for each node | `startBuiltTestServer`; container access code exchange | never printed or stored | dies with the nodes |
| Pairing | `pairNodes` (`own`) | test-owned nodes only | removed with data roots/containers |
| Agent definitions and runs | GraphQL `createAgentDefinition`, `createAgentRun` | test-owned nodes only | removed with the container |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected`
- Design-spec and implementation-handoff references: design-spec § Persisted Data / State Transition Decision; handoff § Persisted Data Transition Check
- Representative existing-data setup and required behavior: the relayed node's `codex-relay-home` is created by the product at the launch; checked live for its mode and placeholder content (no real value).
- Evidence planned: CRD-01 container checks.
- Migration-specific scenarios: N/A
- Upstream ambiguity or reroute required: none

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/credential-proxy/provider-relays.test.ts` | C1 accepts Codex; route paths; `ps/*` refused; attach | AC-008, BEH-003 | Still Valid | IMP-02 at `ccc09d2282` | Reuse |
| `tests/unit/credential-proxy/relay-login-token-reader.test.ts` | reader found/missing/expired; never writes | AC-003, AC-004 | Still Valid | IMP-02 | Reuse |
| `tests/unit/credential-proxy/relayed-launch-shapes.test.ts` | Codex login-token and API-key launch shapes, unrelayed | AC-005 (Codex API key), AC-006, AC-009 | Still Valid | IMP-02 | Reuse |
| `tests/unit/sandboxes/sandbox-manager.test.ts`, relay offer tests | offer lists Codex only when C2 on and login found | AC-007 | Still Valid | IMP-02 | Reuse |
| `tests/integration/credential-proxy/provider-relay-peer.integration.test.ts` | two-node relay with fake provider: Codex attach over placeholder; refusals off/missing/expired; nothing upstream | AC-003, QR-003 | Still Valid | IMP-03 | Reuse |
| `autobyteus-web/tests/integration/server-setting-descriptions-catalog.integration.test.ts` | server descriptions = en/zh-CN catalogs | AC-010 | Still Valid | IMP-04 | Reuse |
| `tests/e2e/sandboxes/sandbox-live.e2e.test.ts` | sandboxes on macOS, API-key relays | — | Out Of Scope (no login-token assertion; macOS only) | grep: no Codex login-token assertion | none |
| Other layers (search for `LOGIN_TOKEN_RUNTIMES`, `codexLogin`, `codex-relay-home`, "not a login-token", `PROVIDER_RELAY_SETTINGS_INVALID` in `tests/e2e`, `tests/integration`, `test-support`) | — | — | none found besides the files above | grep, 2026-12-02 | none |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | all (types) | server typecheck | Reused | IMP-01 | ran on `ccc09d2282`; `git diff --name-only ccc09d2282 HEAD` = only `tickets/**` |
| API-02 | AC-004, AC-005 (unit), AC-006, AC-007, AC-008, AC-009 (shape) | unit | Reused | IMP-02 | same commit reasoning; log names the tests |
| API-03 | AC-003, QR-003 | two-node integration, fake provider | Reused | IMP-03 | same |
| API-04 | AC-010 (descriptions) | web catalog parity | Reused | IMP-04 | same |
| API-05 | REQ-006 | whole server unit suite | Reused | IMP-08 | same |
| API-06 | AC-001 (relay side), AC-002, AC-003, AC-004, AC-009 | in-process live, real Codex 0.172/0.173, real chatgpt.com | Reused | IMP-05, IMP-06, IMP-07 | same commit; supporting evidence for the product run |
| API-07 | all (web types) | `pnpm -C autobyteus-web typecheck` | Existing Test | `pnpm -C autobyteus-web typecheck` | TESTING.md "Both typechecks"; not run by implementation; the web typecheck compiles server source through cross-package tests |
| API-08 | AC-001, AC-009, AC-004, REQ-002, QR-001, QR-003 | DEC-006 pair: built relay node + relayed container | Durable (CRD-01) | gated suite, CRD-01: before C1 lists Codex, Codex is signed out; owner lists it (settings) and restarts; Codex run answers; relay node activity `openai`/`loginToken` 200 incl. `POST /backend-api/codex/responses`; container: every `auth.json` free of the real login's values, no `OPENAI_API_KEY`/`CODEX_API_KEY` in any process, the app-server's command line on the loopback HTTP relay, `codex-relay-home` 0700/0600; value scan of the container's changed files, volumes, process environments and logs; the relay node's login file unchanged | the container side has no repository evidence; durable so a later Codex image can be re-checked (R-1) |
| API-09 | AC-002, REQ-007 | same pair | Durable (CRD-02) | same run: a shell tool turn (command output in the run), then a turn whose input crosses `model_auto_compact_token_limit` (per-run `-c` override through `CODEX_APP_SERVER_ARGS`), `COMPACTION_STATUS` `compacted`, then a turn that recalls the shell output | AC-002 "Live" in a product run |
| API-10 | AC-003, SCN-003a/b | same pair | Durable (CRD-03) | the relay node's login removed (symlink gone): the next turn of the same run fails with "not signed in to Codex" visible in the run; login back: the next turn answers; relay node's owner sets C2 `false`: the next turn fails with the login-token-off text; C2 back `true` | product surface of the refusal; per-call read |
| API-11 | AC-005, REQ-006 | same pair | Durable (CRD-04) | Claude Agent SDK run on the login token and a native (AutoByteus) run on a Gemini model through the `gemini` API-key relay; each answers with `anthropic`/`loginToken` and `gemini`/`apiKey` 200 lines. Needs the test vault with `provider.anthropic.login-token` and the Gemini key on the relay node; skipped with its reason otherwise | AC-005 "Live" |
| API-12 | AC-005 (routing part) | same pair | Durable (CRD-05, the same test as CRD-04 when the vault is missing) | Claude and Gemini on the pair without the credentials: each turn shows the relay node's refusal (`RELAY_LOGIN_TOKEN_NOT_SET`, `RELAY_KEY_NOT_SET`) and the matching activity line, which shows the unchanged routing reaches the relay node with the right kind; never a pass for "answers" | AC-005 evidence under DEC-007 |
| API-13 | — (suite hygiene) | `tests/architecture` (node credential paths in E2E, tracked imports) | Existing Test | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture --no-watch` | the new E2E file must pass the architecture rules about how E2E reaches nodes |

Round 2 (merged state `1435d16b90`). The rerun plan is delivery's, recorded in [release-deployment-report.md](release-deployment-report.md) (Initial Delivery Integration Refresh): after the fix only the server typecheck, API-13 and the gated suite rerun; every other result stands.

| Case ID | Round 2 decision | Why |
| --- | --- | --- |
| API-01 | Reused: IMP-09 (server typecheck on `1435d16b90`, 965 in 296 = the base's baseline) | ran on the commit under test |
| API-13 | Reused: IMP-10 (`tests/architecture` 73/73 on `1435d16b90`) | ran on the commit under test |
| API-02..API-07 | Stand (round 1 and delivery's DEL-01..07 on `bc23191b1a`) | delivery's rerun plan; `1435d16b90` changes only the gated suite file and `tickets/**` |
| API-08..API-10, API-12 (CRD-01, CRD-02, CRD-03, CRD-05) and CRD-06 | Rerun, all cases in one run | the incoming bootstrap helper (data-root database, `removeOwnedTestRuntime`, account-data-folder guard) and the incoming server package, `docker/entrypoint.sh` and `docker/starter/self-check.mjs` reach the suite. Relay node: `dist/app.js` built from `1435d16b90`. Image: `autobyteus/autobyteus-server:beta` (system level 2, Codex 0.172.0) + the server package built from `1435d16b90` + this worktree's `entrypoint.sh` and `starter/*.mjs` (compared with `beta`: only `entrypoint.sh` and `self-check.mjs` differ, both the base's `DB_TYPE` removal; `system-level.json` level 2 on both) |
| API-11 | Not Tested (DEC-007) | unchanged |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-08..API-12 | `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` (gate `RUN_CODEX_RELAY_DOCKER_E2E=1`, image `CODEX_RELAY_DOCKER_E2E_IMAGE`) | The container side of the relay (a relayed node in its own network namespace, the image's Codex started by the product) has no repository coverage; Codex internals can change (R-1), so a re-runnable check against a new image is the mitigation the design names |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: build the image (above); start the relay node; start the forwarder; `docker run` the container; exchange its access code; pair (container grants, relay node asks); list C1 on the container through `updateServerSetting`, `docker restart`.
- Environment choices that materially affect the run: relay node `PATH` holds no directory with a `codex` (no Codex on the relay node: it must not renew the user's login); container `CODEX_APP_SERVER_ARGS="app-server -c model_auto_compact_token_limit=20000"`; container C1 in its `.env` as docker-8001 plus Codex: `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES=claude_agent_sdk,codex_app_server`, `AUTOBYTEUS_PROVIDER_RELAYS=gemini` (no `openai`); relay node C2 in its `.env`; Codex model `gpt-6.1-terra` (TESTING.md).
- Health / readiness checks: relay node "Server listening"; container `/rest/health`; `agentRuntimes` after `checkAgentRuntimes`.
- Seed data / fixtures: agent definitions created through GraphQL; no fixtures.
- Test identities: test-owned owner credentials; node keys from pairing; the user's Codex login read only.
- Requirement-linked journeys: SCN-001, SCN-001a, SCN-002, SCN-003/003a/003b, SCN-005.
- Evidence: value-free JSON summary per case (frames' types, answers, tool outputs, activity lines, container checks, hashes compared in memory), the suite's console output.
- Owned processes and temporary state to clean up: relay node + data root + DB, forwarder, container + anonymous volumes, temp folder, test images.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-005 live answers (Claude on the login token, Gemini on the API-key relay) | No test vault on this machine: no Gemini key and no Claude login token (`provider.anthropic.login-token`) for the test-owned relay node. Keys are never read from `.env`, the environment or the user's app vault | The routes are unchanged in code (CRR-001), and the unit/integration suites pass; a live regression would show only on the user's nodes | No (the user provides credentials once; the suite then runs here) | DEC-007 (Solution Designer, SR-005): accepted unverified; API-12 is the routing evidence; FU-002 closes it after the release |
| AC-003 expired login live | Cannot make the user's real login expired without changing it; IMP-03 covers the handler with a real expired JWT shape | low | No | none (repository evidence accepted by the AC's "Integration test" intent) |
| AC-007 sandbox offer live | Sandboxes run only on macOS Docker Desktop (FU-581-02) | low; unit covers the offer | No | none (AC intent "Unit") |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one gated E2E suite added)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Round 2: proceed, no reroute; no durable coverage change by API/E2E (IR-002 already changed the suite).
- Notes: the AC-005 evidence decision was requested as soon as the plan was written and decided as DEC-007. During execution the settings path changed from the settings API to `.env` (FU-003), and API-13 was added.
