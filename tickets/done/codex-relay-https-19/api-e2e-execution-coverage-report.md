# API/E2E Execution Coverage Report: autobyteus-19 (codex-relay-https-19)

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-002`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: round 2. Trigger: CRR-003 Pass (test-code review of delivery's DR-001 Local Fix, IR-002 `1435d16b90`) from `/code_reviewer`: rerun the gated suite once on the merged state. Round 1: CRR-001 Pass, continued on 2026-12-03 at the user's request (`handoff-api-e2e-continue.md`).
- Prior round reviewed: round 1 (API-REV-001, Pass 95.3%)
- Base merged since the prior round: `Yes`. Delivery merged `origin/personal` @ `8e1609ec00` (merge `bc23191b1a`) and recorded the rerun plan in [release-deployment-report.md](release-deployment-report.md) (Initial Delivery Integration Refresh). After the fix only the server typecheck (IMP-09), API-13 (IMP-10) and the gated suite rerun; every other result stands. This round ran the gated suite: all of CRD-01..06 in one run (r5), on ENV-3.
- Deviations from the investigation's plan, and why:
  - The relayed node's C1 login-token runtime list and the relay node's C2 are set in each node's `.env`, then the node restarts. The investigation planned the settings API. The settings API refuses both names as sensitive because they contain `TOKEN`. That is pre-existing behavior, recorded as FU-003, and docker-8001 holds them in its `.env` too.
  - API-11 is `Not Tested` under DEC-007. API-12 (CRD-05) is the AC-005 routing evidence.
  - API-13 (architecture tests) was added because the new E2E file must pass the rules on how E2E code reaches nodes.
  - Round 1: the suite ran four times (r1 to r4). r1 hit the settings-API refusal (harness). r2 hit the ChatGPT plan's usage limit (environment). r3 hit two harness assertion faults. r4 reran only the two cases that failed in r3, plus CRD-06. Origins are under Cases.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19/tickets/in-progress/codex-relay-https-19/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (new gated E2E suite)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | code `ccc09d2282` (HEAD `766024702f` → `0076ccdac7`: later commits are only `tickets/**`) | Linux x86_64 (Ubuntu), 8 CPU, 30 GiB | Node 22.23.2, pnpm 10.28.2 (corepack) | worktree build; repository checks |
| ENV-3 | `1435d16b90` (merge `bc23191b1a` + IR-002); relay node `dist/app.js` built from it (`pnpm install --frozen-lockfile`, `prebuild`, `pnpm -C autobyteus-server-ts build`); image `autobyteus-server:api19-1435d16b90` = `autobyteus/autobyteus-server:beta` (`6afd5fcec183`, system level 2, Codex 0.172.0) with `/opt/autobyteus/server-package` replaced by the package built from `1435d16b90` (`Dockerfile.monorepo --target server-package --platform linux/amd64`), plus this worktree's `docker/entrypoint.sh` and `docker/starter/*.mjs` | Linux x86_64, Docker 29.8.1, Node 22.23.2 | As ENV-2. The relay node's database is now inside its data root (`<runtimeRoot>/db/test.db`, autobyteus-623) | Compared with `beta`, only `entrypoint.sh` and `starter/self-check.mjs` differ, both the base's `DB_TYPE` removal; `system-level.json` is level 2 on both. So the image is what the merged `Dockerfile.monorepo` builds, apart from the agent CLIs' install-time versions (kept at docker-8001's Codex 0.172.0) |
| ENV-2 | same code; relay node `autobyteus-server-ts/dist/app.js` built from it; container image `autobyteus-server:api19-766024702f` = `autobyteus/autobyteus-server:beta` (`6afd5fcec183`) + this worktree's server package (`docker buildx … --target server-package --platform linux/amd64`, then `COPY` over `/opt/autobyteus/server-package`) | Linux x86_64, Docker 29.8.1 | Relay node: built server, own data root/DB, throwaway HOME, `CODEX_HOME` = throwaway folder with `auth.json` → symlink to the user's `~/.codex/auth.json` (read only, DEC-006 a), no `codex` on its PATH, C2 `true` in its `.env`. Relayed node: test container, Codex 0.172.0 (same as docker-8001), `127.0.0.1:<free>:8000`, anonymous volumes, `--add-host host.docker.internal:host-gateway`, `CODEX_APP_SERVER_ARGS="app-server -c model_auto_compact_token_limit=20000"`, C1 in its `.env`: peer = relay node, `AUTOBYTEUS_PROVIDER_RELAYS=gemini`, login-token runtimes `claude_agent_sdk` (before) → `claude_agent_sdk,codex_app_server` (after) | A test-owned TCP forwarder `docker0:<relay port>` → `127.0.0.1:<relay port>` lets the node's own Docker-host alias (`http://host.docker.internal:<port>`) reach the relay node on Linux, as Docker Desktop does by itself. Pairing is one click (`own`). Codex model `gpt-6.1-terra`. No test vault (no Anthropic login token, no Gemini key) |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all (types) | server typecheck | Reused: IMP-01; round 2: IMP-09 | — | Pass | (IMP-01); `IMP-09-server-typecheck-dr001.log` | (IMP-01); IMP-09: `[typecheck] production errors: 0; test-file errors: 965 in 296 files (baseline 965 in 296 files)`, `[typecheck] PASS` | Round 2: IMP-09 ran on `1435d16b90`, the commit under test. Round 1: Ran on `ccc09d2282`. `git diff --name-only ccc09d2282 0076ccdac7` lists only `tickets/**`. Also rerun on ENV-1 with the new suite: `[typecheck] production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`, `[typecheck] PASS` |
| API-02 | AC-004, AC-005 (Codex API-key launch), AC-006, AC-007, AC-008, AC-009 (shape) | unit | Reused: IMP-02 | — | Pass | (IMP-02) | (IMP-02) | Same commit reasoning as API-01 |
| API-03 | AC-003 (incl. expired), QR-003 | two-node integration, fake provider | Reused: IMP-03 | — | Pass | (IMP-03) | (IMP-03) | Same commit reasoning |
| API-04 | AC-010 (descriptions) | web catalog parity | Reused: IMP-04 | — | Pass | (IMP-04) | (IMP-04) | Same commit reasoning |
| API-05 | REQ-006 | whole server unit suite | Reused: IMP-08 | — | Pass | (IMP-08) | (IMP-08) | Same commit reasoning |
| API-06 | AC-001 (relay side), AC-002, AC-003, AC-004, AC-009 | in-process live, real Codex 0.172/0.173 | Reused: IMP-05, IMP-06, IMP-07 | — | Pass | (IMP-05..07) | (IMP-05..07) | Same commit reasoning. Supporting evidence; API-08..10 repeat it in a product run on the real pair |
| API-07 | all (web types; the web typecheck compiles server source) | `pnpm -C autobyteus-web typecheck` (repository root) | `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `API-07-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS` | Not run by implementation; TESTING.md "Both typechecks" |
| API-08 | AC-001, AC-009, AC-004, AC-008 (live), REQ-001, REQ-002, REQ-005, QR-001, QR-003, SCN-001, SCN-001a | DEC-006 (a) pair: product Codex agent run on the relayed container; relay node attaches the real login; real chatgpt.com | CRD-01 of `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts`; command in `API-08-12-live-r4.log` header (r4: `-t "CRD-01\|CRD-04\|CRD-06"`) | ENV-3 (r5); ENV-2 | Pass (r5, round 2); round 1 Pass (r4) | `API-08-12-live-r5/CRD-01.json`, `API-08-12-live-r5.log`; `API-08-12-live-r4/CRD-01.json`, `API-08-12-live-r4.log` | `"statesBefore": {"codex_app_server": "SIGNED_OUT", …}` and `"statesAfter": {"codex_app_server": "SIGNED_IN", …}`; `turn1` `"text": "RELAY19-DOCKER-OK"`, `"openai/loginToken POST /backend-api/codex/responses -> 200"`; `activity.distinct` contains only `openai/loginToken … -> 200` lines (no `ps/`, no `GET …/codex/responses`); `authFiles`: one file, `/home/autobyteus/data/codex-relay-home/auth.json`, with `"tokenHits": [], "accountHits": []`; `placeholder` `"account_id": "autobyteus-relay"`, `"last_refresh": "2099-01-01T00:00:00Z"`, `"accessTokenIsLogin": false`; `modes` `["700 …/codex-relay-home", "600 …/auth.json"]`; `"keyVariables": ""`; `appServers`: `CODEX_HOME=/home/autobyteus/data/codex-relay-home :: … codex app-server … base_url=\"http://127.0.0.1:40367/relay/openai/backend-api/codex\" … supports_websockets=false,capabilities={remote_compaction=\"v2\"} … features.apps=false -c features.plugins=false`; `"addedKeyOrCertificateFiles": []`; `scans` `files` `{"hits": [], "bytes": 155306974}`, `processes` and `containerLogs` `"hits": []`; `relaySide` `relayNodeLogHits: []`, `activityHits: []` | Round 2 (r5, ENV-3, merged state): the same look-for values hold: `statesBefore` codex `SIGNED_OUT` → `statesAfter` `SIGNED_IN`; `turn1` `"RELAY19-DOCKER-OK"` with `openai/loginToken POST /backend-api/codex/responses -> 200`; `activity.distinct` only `openai/loginToken … -> 200` (codex/models, wham/accounts/check, wham/settings/user, codex/analytics-events, codex/responses); one `authFiles` entry `/home/autobyteus/data/codex-relay-home/auth.json` with no hits; placeholder `autobyteus-relay`/`2099-01-01T00:00:00Z`/`accessTokenIsLogin: false`; modes 700/600; `keyVariables` `""`; app-server on `http://127.0.0.1:43897/relay/openai/backend-api/codex`, `supports_websockets=false`; `addedKeyOrCertificateFiles: []`; scans `files` 155306951 bytes, processes, container logs: no hits; relay side no hits. Round 1: r1: the settings API refused C1/C2 (`"Sensitive settings must use their write-only credential editor."`, `API-08-12-live-r1/CRD-01.json`). That was the harness's way of setting them, not the product under test; FU-003. r2: every Codex turn got chatgpt.com's `429` "You've hit your usage limit…" forwarded through the relay (`API-08-12-live-r2/CRD-01.json`), an environment limit (the user's ChatGPT plan). r3: the turn answered, but `find / -xdev` skips the data volume, so it found no `auth.json`. Harness cause, reproduced in a control container (`-xdev`: none; `-prune` form: found). Fixed, and r4 passed |
| API-09 | AC-002, REQ-007, SCN-002 | same pair, same run | CRD-02 (same suite) | ENV-3 (r5); ENV-2 | Pass (r5, round 2); round 1 Pass (r3) | `API-08-12-live-r5/CRD-02.json`, `API-08-12-live-r5.log`; `API-08-12-live-r3/CRD-02.json`, `API-08-12-live-r3.log` | `shell` `"toolFrames": ["TOOL_EXECUTION_STARTED", "TOOL_EXECUTION_SUCCEEDED"]`, `"toolOutputHasValue": true`, `"text": "relay19-shell-42"`; `long` `"text": "OK DUMP"`; `"compactionStatuses": ["compacting", "compacted"]`; `promptTokens` `32462 → 29400 (reading) → 32619`; `after` `"recalledShellOutput": true`; every relay line `openai/loginToken … -> 200` | Round 2 (r5): `"text": "relay19-shell-42"` with the two tool frames, `"compactionStatuses": ["compacting", "compacted"]`, `promptTokens` 32464 → 29398 → 32443, `"recalledShellOutput": true`, every relay line `-> 200`. Round 1: Five turns across CRD-01 and CRD-02, with one shell tool call and one compaction. The compaction ran remotely over the relay, `capabilities.remote_compaction="v2"` in effect on Codex 0.172 (CRD-03's errors name Codex's "remote compact task"). This resolves R-1/N-3 for this Codex. r4 did not run CRD-02: nothing it exercises changed between r3 and r4 (only CRD-01's file search and CRD-05's assertions changed) |
| API-10 | AC-003, REQ-003, SCN-003, SCN-003a, SCN-003b | same pair, same run | CRD-03 (same suite) | ENV-3 (r5); ENV-2 | Pass (r5, round 2); round 1 Pass (r3) | `API-08-12-live-r5/CRD-03.json`, `API-08-12-live-r5.log`; `API-08-12-live-r3/CRD-03.json`, `API-08-12-live-r3.log` | `missing.errors`: `"CODEX_TURN_FAILED: Error running remote compact task: unexpected status 403 Forbidden: The relay node is not signed in to Codex: sign in to Codex on the relay node., url: http://127.0.0.1:46473/relay/openai/backend-api/codex/responses"`, relay lines `-> RELAY_LOGIN_TOKEN_NOT_SET`, no 200; `back` `"text": "RELAY19-BACK"`, lines `-> 200`; `off.errors`: `"… 403 Forbidden: The relay node's login-token setting is off, so it does not attach login tokens. …"`, lines `-> RELAY_LOGIN_TOKENS_OFF`; `"c2On": "restarted with C2 true"` | Round 2 (r5): `missing` "…403 Forbidden: The relay node is not signed in to Codex…" with lines `-> RELAY_LOGIN_TOKEN_NOT_SET`, `back` `"RELAY19-BACK"` `-> 200`, `off` "…login-token setting is off…" with lines `-> RELAY_LOGIN_TOKENS_OFF`, `"c2On": "restarted with C2 true"`. Round 1: Login missing: the symlink was removed on the relay node; it is read per call. C2 off: the relay node's `.env` was edited and the node restarted (FU-003). Expired: repository evidence only (API-03); the user's real login cannot be made expired. Each refusal turn compacts first because the conversation is above the test's 20K limit, so the refusal shows through the compact task. Either way it is the same `codex/responses` call and refusal |
| API-11 | AC-005 (live answers) | same pair | CRD-04 (same suite; runs with a test vault holding `provider.anthropic.login-token` and `provider.google.ai-studio.api-key`) | — | Not Tested | — | — | DEC-007 (Solution Designer, SR-005): no test vault on this machine (`TEST_VAULT_NOT_FOUND`), and live answers are accepted unverified. FU-002 (one Claude turn and one Gemini turn on docker-8001 after the release). If the user creates the vault, the suite runs CRD-04 instead of CRD-05 unchanged |
| API-12 | AC-005 (routing) | same pair | CRD-05 (the same test without the vault) | ENV-3 (r5); ENV-2 | Pass (r5, round 2); round 1 Pass (r4) | `API-08-12-live-r5/CRD-05.json`, `API-08-12-live-r5.log`; `API-08-12-live-r4/CRD-05.json`, `API-08-12-live-r4.log` | `claude.relayLines`: `"anthropic/loginToken POST /v1/messages -> RELAY_LOGIN_TOKEN_NOT_SET"`; `claude.text`: `"Failed to authenticate. API Error: 403 The relay node has no Anthropic login token. …"`; `gemini.relayLines`: `"gemini/apiKey POST /v1beta/models/gemini-3.8-flash:streamGenerateContent -> RELAY_KEY_NOT_SET"`; `gemini.errors`: `… "code":"RELAY_KEY_NOT_SET","message":"The relay node has no Google AI Studio API key."` | Round 2 (r5): `anthropic/loginToken POST /v1/messages -> RELAY_LOGIN_TOKEN_NOT_SET` with the Claude 403 text; `gemini/apiKey POST /v1beta/models/gemini-3.8-flash:streamGenerateContent -> RELAY_KEY_NOT_SET` with `"code":"RELAY_KEY_NOT_SET"` in the errors. Round 1: Shows that Claude (login token) and native Gemini (API-key relay) on the docker-8001-shaped node still go through the relay with the right kind and show the relay node's refusal. It shows nothing about answers. r3 failed on an assertion that assumed the native runtime fails the turn, but it reports a provider refusal as an `ERROR` frame and completes the turn. Harness cause; fixed to assert the refusal in the errors |
| API-13 | — (suite hygiene) | `tests/architecture` | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture --no-watch`; round 2: Reused IMP-10 | ENV-1 | Pass | `API-13-architecture-tests.log`; `IMP-10-architecture-tests-dr001.log` | `Test Files  14 passed (14)`, `Tests  73 passed (73)` | Round 2: IMP-10 ran on `1435d16b90` (`Test Files  14 passed (14)`, `Tests  73 passed (73)`). Round 1: Includes `e2e-node-credential-paths` and `tracked-imports` with the new suite present |
| API-08/CRD-06 | AC-004 | relay node's login file | CRD-06 (same suite) | ENV-3 (r5); ENV-2 | Pass (r5, round 2); round 1 Pass (r2, r3, r4) | `API-08-12-live-r5/CRD-06.json`, `API-08-12-live-r5.log`; `API-08-12-live-r4/CRD-06.json`, `API-08-12-live-r3/CRD-06.json`, `API-08-12-live-r2/CRD-06.json` | `{"unchanged": true, "stillSymlink": true, "relayedCallsSeen": 13}` (r4); `35` (r3), `23` (r2), all `"unchanged": true`; the file's mtime `1795760285` (2026-11-27) stayed the same after the round | Round 2 (r5): `{"unchanged": true, "stillSymlink": true, "relayedCallsSeen": 35}`; mtime still `1795760285` after the run. Round 1: sha256 and mtime of `~/.codex/auth.json` before the pair started and after every relayed call |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-08 (live, container side and relay side), API-06 | Proven | — |
| AC-002 | Yes | API-09 (product run: turns, shell tool, remote compaction, recall after it), API-06 | Proven | — |
| AC-003 | Yes | API-10 (live: missing, back, C2 off; text shown in the run, nothing forwarded), API-03 (expired, all three texts) | Proven | — |
| AC-004 | Yes | API-02 (unit: reader never writes), API-08/CRD-06 (live: content and mtime unchanged after every relayed call) | Proven | — |
| AC-005 | Yes | API-02 (Codex API-key launch shape), API-12 (live routing of Claude login token and Gemini API key) | Codex API-key part: Proven. Live Claude/Gemini answers: `Accepted Unverified Risk (DEC-007)` | No test vault on this machine; I asked for the evidence decision at the start of the round. FU-002 closes it after the release on docker-8001 |
| AC-006 | Yes | API-02 | Proven | — |
| AC-007 | No | API-02 | Proven (unit, the AC's intent) | Linux sandboxes are out of scope (FU-581-02) |
| AC-008 | Yes | API-02 (accepts Codex; unknown name stops startup), API-08 (the container starts with `codex_app_server` listed and Codex is signed in) | Proven | — |
| AC-009 | Yes | API-02 (shape), API-08 (live: app-server arguments on `http://127.0.0.1:<port>/relay/openai/backend-api/codex`, `supports_websockets=false`; no key or certificate file added; no `GET …/codex/responses` in the activity) | Proven | — |
| AC-010 | No | API-04; documents reviewed in CRR-001 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 96% | API-02..06 (repository), API-08..10, API-12 (live) | AC-005 live answers (DEC-007) | the test vault, then CRD-04 |
| Changed-boundary execution directness | 80% | 97% | API-08..10: the product's own run, app-server launch and relays in a real container, to real chatgpt.com | — | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | Real pairing over Docker networking, signed peer channel, real login, real Codex 0.172 from the image | The docker0 forwarder stands in for Docker Desktop's host alias on Linux | a run on Docker Desktop (macOS) |
| Environment, configuration, identity, and fixture fidelity | 75% | 94% | Image = published `beta` + branch package, Codex 0.172.0 as on docker-8001; C1 as docker-8001 plus Codex; the user's real Codex login | The relay node is a built server, not the desktop app (DEC-006 a accepts this) | After the release: the user's desktop and docker-8001 (FU-002) |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | API-10 (missing → back, C2 off with restart), API-03 (expired), container restart after the C1 change, r2's forwarded `429` | Expired login is not live | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No UI change. The refusal texts were observed on the run's stream (API-10) | — | — |
| Durable regression coverage quality and relevance | 85% | 95% | New gated suite (CRD-01..06), existing unit and integration suites | The suite needs Linux, Docker, a signed-in Codex and ChatGPT quota | — |

- Overall post-repository confidence: 80%
- Overall final confidence: 95.3%
- Calculation method: simple average of the six applicable categories (96, 97, 95, 94, 95, 95)
- Round 2: the scores stand. r5 repeated every live case (CRD-01..06) on the merged state in one run with the same look-for values, and the repository reruns delivery's plan calls for (IMP-09, IMP-10) pass. Nothing new is uncertain: the incoming bootstrap helper, server package, entrypoint and starter self-check were all in the loop.
- Every critical acceptance criterion directly proven, apart from parts accepted as unverified risk: `Yes` (AC-005 live answers: DEC-007)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - R-1: a newer Codex may change custom-provider ChatGPT use or ignore `capabilities`/`features`. It is checked on 0.172 (live product run) and 0.173 (IMP-05). The gated suite is the re-check for a new image.
  - R-2: the relay node's login expires after about ten days without use; the refusal text is proven.
  - The ChatGPT plan's usage limit is the login owner's quota. Relayed Codex shares it, and Codex shows its message (r2).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Worker or Distributed` (two nodes, Docker, live provider)
- Confidence gap or residual risk it addresses, and the expected gain: the container side of AC-001, and AC-002 in a product run. Neither had any repository evidence; that raised confidence from 80% to 95%.
- Browser validation needed, and why or why not: No. No UI change, and the owner-visible refusal text was checked on the run's stream.
- If `Blocked`: N/A

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: a fresh relayed node; the product created `codex-relay-home` at the first login-token launch
- Approved transition followed without an unnecessary migration: `Yes`
- Cases: API-08 (folder 0700, file 0600, placeholder contents)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: round 2: `No` by API/E2E. The suite was updated by IR-002 (`1435d16b90`, delivery's DR-001 Local Fix: no `databaseUrlOverride`, one-argument `removeOwnedTestRuntime`), already reviewed in CRR-003. Round 1: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` (gate `RUN_CODEX_RELAY_DOCKER_E2E=1`, `CODEX_RELAY_DOCKER_E2E_IMAGE`) | Added | API-08, API-09, API-10, API-11 (CRD-04), API-12 (CRD-05), CRD-06 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The user's desktop app as the relay node | A built server of this worktree reading the same Codex login (DEC-006 a) | Never test against the user's running app; the change is unreleased | Electron's embedded server is not in the loop. The relay code path is the same server code |
| Docker Desktop's `host.docker.internal` → host loopback | TCP forwarder `docker0:<port>` → `127.0.0.1:<port>` | Linux Docker's host-gateway is the docker0 address | Network plumbing only; the node chose the address itself |
| Anthropic login token, Gemini key | Not available | No test vault | AC-005 live answers: DEC-007 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Containers `api19-codex-relay-*` and their anonymous volumes (r1..r4) | Yes | suite `afterAll`: `docker rm -f -v` | `docker ps -a --filter name=api19` empty after each run |
| Relay node data roots `tests/.tmp/codex-relay-docker-*` and DBs | Yes | `removeOwnedTestRuntime` | none left (`ls tests/.tmp \| grep codex-relay` empty) |
| Temp HOME / CODEX_HOME with the login symlink | Yes | `fs.rmSync` in `afterAll` | removed; the user's `~/.codex/auth.json` unchanged (CRD-06) |
| docker0 forwarder | Yes | closed in `afterAll` | closed |
| Images `autobyteus-server:api19-766024702f`, `api19-server-package:766024702f` (round 1); `autobyteus-server:api19-1435d16b90`, `autobyteus-server-pkg:api19-1435d16b90` (round 2) | Yes | `docker rmi` at the end of each round | removed |
| `/tmp/api19` (build logs, run logs, overlay Dockerfile; run-log copies are in `evidence/`) | Yes | removed at the end of each round | removed |
| Container, volumes, relay data root, temp HOME, forwarder of r5 | Yes | suite `afterAll` | `docker ps -a` and `docker volume ls` show no `api19` items; no `tests/.tmp/codex-relay-docker-*` |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-005 live Claude and Gemini answers, `Accepted Unverified Risk (DEC-007)`, closed by FU-002
- Evidence decisions requested: AC-005 live part, sent 2026-12-02, decided `DEC-007`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (Pass, architectural risk High: proportional test-code review; round 2 adds no durable test change by API/E2E)
- Round 2 (merged state `1435d16b90`): `Pass`, 95.3%. r5 ran all of CRD-01..06 in one run, exit 0.
- Notes: follow-up FU-003 was recorded (the settings API refuses the two `TOKEN`-named relay settings; pre-existing, outside this ticket).
