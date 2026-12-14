# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 3, the Solution Designer's evidence decisions DEC-010 (a real dsh turn) and DEC-011 (the Computer Engine, temporary and kept), founder's word 2026-12-14, recorded in `requirements-doc.md` (`f22c4c0b49`); round 2 was triggered by CRR-004 (the CR-002 fix), round 1 by CRR-002
- Prior round reviewed: round 2 (API-REV-002, Blocked on two evidence decisions; every check run passed). Round 3 runs only the two decided checks (API-11, API-12) on the round-2 code; nothing in the code changed since (`f22c4c0b49` adds only the decisions to the requirements), so every round-2 result is reused.
- Base merged since the prior round: `No`. Round 2's rerun by impact: the fix changes only `agent-runtime-installs` (install, staging, per-install npm cache, start-time leftovers) and its tests. Rerun: API-05 (all cases, NI-02 first), API-10, API-07 (with default settings, so concurrent), new API-10b (leftovers after a killed server). Reused from round 1: API-01…API-04, API-04b, API-06 (reconcile also covered by the rerun NI-06), API-08 (no installs on computers; built-image facts unchanged).
- Deviations from the investigation's plan, and why:
  - API-05 was reworked after its first run. On a node with node installs, the newest version comes from the vendor
    itself (`readNewest`: `https://registry.npmjs.org/<pkg>/latest`), so a test registry cannot offer test versions
    as "newest". The cases now use the vendors' real newer versions, which are newer than `:beta`'s copies. A broken
    copy of Codex's real newest version is served to the npm install (installs do read `npm_config_registry`). AC-004
    stays with the design's planned server e2e with fake sources (reused IMP-08/IMP-09).
  - API-07 (AC-002) ran the server package as uid 1000 on the `:beta` image, as the WSL starter does
    (`setpriv --reuid=1000`, `/home/autobyteus` owned by vncuser), not the WSL image itself. Reason: `:beta`'s copies
    are older than their vendors' newest, so real updates exist. The WSL archive from the new image is built and
    checked by API-02's "Build and verify Windows Linux archive" job.
  - API-08 (AC-003) ran the built image with a computer's exact container environment (`environmentOf` in
    `computer-container-spec.ts`), not through a Computer Engine. Round 3 then ran the real Computer Engine (API-12, DEC-011).
  - API-10 is a case found during execution.
- Evidence folder:
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node/tickets/in-progress/autobyteus-344-harnesses-on-every-node/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (new durable test), after the failure is fixed

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `9eb7b53e5b` (code `3260c9deb0`) | GitHub runners (ubuntu amd64/arm64, Windows Server 2025, macOS) | release workflows, build-only | `build_only=true`, nothing published or tagged |
| ENV-2 | `9eb7b53e5b` | macOS 26 arm64, Docker Desktop (linux/arm64) | `ab344-built-image:arm64` = Server Docker build-only arm64 digest `sha256:01841871…ddd7a` (server package 1.5.17-beta.3) | test-owned containers on `127.0.0.1:<free port>`, fresh volumes |
| ENV-6 | `f22c4c0b49` (code `6405ebe65a`) | macOS 26 arm64; test Computer Engine (Lima VM, Docker inside) from `autobyteus-extensions` `c279b6a` `computer-engine` | host: this worktree's built `dist/app.js`; computers: `ab344-built-image:arm64` loaded into the engine | test vault (Anthropic, OpenAI, xAI, DeepSeek keys; DEC-010/011), test-owned runtime root and HOME |
| ENV-3R2 | `101dad6637` (code `6405ebe65a`) | same | as ENV-3 with the server package rebuilt from `101dad6637` (`/tmp/ab344/server-package-r2`) | round 2 |
| ENV-3 | `9eb7b53e5b` | same | `autobyteus/autobyteus-server:beta` (1.5.16-beta.1: codex 0.174.0, claude 2.1.337, agy 1.5.26, grok 1.0.106, no dsh) + this worktree's server package (`--target server-package`, linux/arm64) mounted over `/opt/autobyteus/server-package` | the "Docker node updated in place" (T-1); real npm, nodejs.org and vendor sources |
| ENV-4 | `9eb7b53e5b` | same, Chrome via the browser tool | `autobyteus-web` Nuxt dev server, proxy to an ENV-3 node with its owner credential | `AUTOBYTEUS_ALLOWED_ORIGINS` = the frontend origin |
| ENV-5 | `9eb7b53e5b` | arm64 container (`:beta`) | PowerShell 7.4.6 linux-arm64 | `Write-LauncherRevisionNotice` against a local manifest server |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-00 | all (repository) | typechecks, units, e2e, gates | Reused: IMP-01…IMP-16, IMP-20…IMP-23 | — | Pass | — | — | Ran on `0aa8dca914`/`3260c9deb0`; only docs after `3260c9deb0`. |
| API-01 | build (`docker/**`), UC-001, T-1 | Server Docker Release build-only | `gh workflow run release-server-docker.yml --ref codex/autobyteus-344-harnesses-on-every-node -f build_only=true` (run 49308052601) | ENV-1 | Pass | `API-01-server-docker-build-only.log`, `API-01-server-docker-build-only-excerpt.txt`, `API-01-03-remote-runs.log` | `System level 3: the system part is unchanged (09a0a182…)`; all jobs `success` | Digests arm64 `sha256:01841871…ddd7a`, amd64 `sha256:48801be7…a759c`. |
| API-02 | UC-002 (archive), build inputs | Desktop Release build-only | `pnpm release:test --ref <branch>` (run 49308090787) | ENV-1 | Pass | `API-02-desktop-build-only.txt` | `Build and verify Windows Linux archive: success`; all six builds `success` | The WSL archive is built from the new release image and checked (`check-archive.sh`). |
| API-03 | AC-010…AC-012, UC-010…UC-012 | Windows launcher workflow (pwsh 7) | `gh workflow run docker-launcher-windows.yml --ref <branch>` (run 49308060122) | ENV-1 | Pass | `API-03-windows-launcher-workflow.log` | smoke `55 PASS`, `0 FAIL`; parse test passed | FU-004 steps (no workspace volume for new nodes, kept for existing), three nodes on three ports. |
| API-03b | AC-011, UC-011 | `Write-LauncherRevisionNotice` under pwsh | `API-03b-probe.ps1` against a local manifest: revision 2, 1, bad JSON, unreachable | ENV-5 | Pass | `API-03b-pwsh-revision-notice.log`, `API-03b-probe.ps1` | `A newer AutoByteus Docker launcher is available (revision 2; this one is 1).` once; 0 lines for the other three | The workflow's smoke has no positive notice path. |
| API-04 | AC-001, AC-009, UC-001 | the built arm64 image | `python3 scripts/tests/server_docker_cli_smoke.py --image ab344-built-image:arm64 --platform linux/arm64`; offline login-shell probe as root and vncuser | ENV-2 | Pass | `API-04-image-pull.log`, `API-04-cli-smoke.log`, `API-04-login-path.txt` | `PASS: clean/reused-home default and login shells; offline versions; preserved fixtures`; `VERSION dsh 0.3.0-rc.2`; `login PATH: /home/autobyteus/data/agent-runtimes/bin:/usr/local/sbin:…`; `dsh node: v24.24.0` | GraphQL "five installed with versions" on this image: API-08 (kept) and API-06. vncuser's `~/.local/bin` is empty, so nothing hides the store's shims. |
| API-04b | AC-006 (web), UC-005, UC-006 | Settings → Agent Runtimes, rendered | ENV-3 node (automatic off, claude updated once); open the page; read the DOM; click "Use previous version (2.1.337)" | ENV-4 | Pass | `API-04b-agent-runtimes-page.txt`, `API-04b-agent-runtimes-page-after-use-previous.png` | `Use previous version (2.1.337)` only on Claude; after the click `Version 2.1.346 skipped: you went back from it.` and `Went back from 2.1.346 to 2.1.337.`; dsh `Not installed` with `This node installs it at its next check while automatic updates are on` | Header "Embedded Node · This computer" is the dev-mode harness (the window's node is the frontend origin). |
| API-05 | AC-005, AC-006, AC-007, T-1, C-10, C-11, UC-001, UC-004, UC-006…UC-009 | real image node through GraphQL, real vendor versions | `RUN_NODE_INSTALLS_CONTAINER_E2E=1 NODE_INSTALLS_CONTAINER_SERVER_PACKAGE=/tmp/ab344/server-package-r2 NODE_INSTALLS_CONTAINER_EVIDENCE_DIR=<evidence>/API-05-run4-cases pnpm exec vitest run tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts --no-watch` (in `autobyteus-server-ts`) | ENV-3R2 | Pass | `API-05-run4-node-installs-container-e2e.log`, `API-05-run4-cases/*.json`; round 1: `API-05-run3-*` (Fail), `API-05-run2-*` | run 4: `Tests  6 passed (6)`; NI-02 `grokWhenOtherFinished: RUNNING`, grok/claude/agy `UPDATE` `SUCCEEDED`, `left []` | Round 1 run 3 failed NI-02 on the shared cache (CR-002); the same deterministic overlap now passes. NI-01 (AC-007), NI-03 (AC-006), NI-04 (AC-005: broken newest Codex rolled back, `FAILED_CHECK`), NI-05 (T-1: dsh INSTALL, private Node, available), NI-06 (restart) pass. |
| API-05b | UC-001 alternate (no network to the source) | dsh install on a check with an unreachable npm registry | ENV-3 node with `npm_config_registry=http://host.docker.internal:9/…` | ENV-3 | Pass | `API-05b-install-failure-unreachable-registry.json` | dsh `INSTALL` `FAILED`, error `npm error code ECONNREFUSED …` | The row shows the failure with its reason. |
| API-06 | AC-008, UC-009 | the same volumes moved from `:beta` + new server to the built image | node on named volumes (automatic off), markers in the four home folders, claude updated to 2.1.346; container removed; recreated from `ab344-built-image:arm64` on the same volumes; check | ENV-3 → ENV-2 | Pass | `API-06-upgrade.txt` | after: codex `image 0.177.4`, claude `store 2.1.346`, agy/grok/dsh image `1.5.30`/`1.0.112`/`0.3.0-rc.2`; four `ab344` markers; all `UP_TO_DATE` after a check | Newer image copies win; no downgrade. Before the first check the rows read `installed:false`/`NOT_CHECKED` for 1–2 min (the status service's start state, unchanged by this ticket). |
| API-07 | AC-002, UC-002 | the server as vncuser (uid 1000) | `:beta` + round-2 package, `docker run --user 1000:1000 -e HOME=/home/vncuser`, data volume owned by 1000, default settings: the first pass updates four and installs dsh at once (round 1: automatic off, one at a time) | ENV-3R2 | Pass | `API-07-r2-vncuser-concurrent.txt`; round 1: `API-07-vncuser-store.txt`, `API-07-vncuser-graphql.json` | `uid=1000(vncuser)`; four `UPDATE` `SUCCEEDED`, dsh `INSTALL` `SUCCEEDED`; `staging: []`; store owned `1000 1000`; five shims print the versions | — |
| API-08 | AC-003, UC-003 | temporary and kept computer nodes | `ab344-built-image:arm64` with `CHROMIUM_NO_SANDBOX=1`, `AUTOBYTEUS_TEMP_WORKSPACE_DIR`, and `AUTOBYTEUS_TEMPORARY_COMPUTER=1` for the temporary one; check; wait a pass | ENV-2 | Pass | `API-08-temporary-computer.txt`, `API-08-kept-computer.txt` | temporary: `checksAgentRuntimes:false`, `automaticUpdates:false`; both: five installed from the image, store holds only `bin`/`state.json` | No Computer Engine; evidence decision requested. |
| API-09 | AC-013, UC-013 | user installs | Reused: IMP-10 | — | Pass | — | — | Unchanged path. |
| API-11 | AC-001 (U-02, DEC-010) | a real dsh agent turn on a node from the built image | node from `ab344-built-image:arm64`; `/tmp/ab344/dsh-turn.mjs`: the vault's DeepSeek key → the node's `saveProviderApiKey` (never printed); agent run on `deepseek_harness`, `deepseek-v4-flash`, low effort; one `SEND_MESSAGE` over `/ws/agent/<run>`; terminate | ENV-2 | Pass | `API-11-dsh-turn.json`, `API-11-dsh-turn-node.txt` | `"turnEnd": {"type": "TURN_COMPLETED", … "provider_stop_reason": "end_turn"}`; `"text": "AB344-DSH-OK"`; process `/opt/autobyteus/agent-runtimes/node/bin/node /opt/autobyteus/agent-runtimes/dsh/node_modules/@deepseek-ai/dsh/lib/bin.js --profile acp` | The image's dsh through the store shim, on its own Node; availability enabled; models `deepseek-v4-flash`, `deepseek-v4-pro`, `deepseek-flash`. |
| API-12 | AC-003 (DEC-011), UC-003 | real computers in the test Computer Engine, temporary and kept, from the built image | engine: `node tests/e2e/computers/helpers/test-engine-host.mjs --package <extensions>/computer-engine --dir /tmp/ab344/engine --short-dir /tmp/ab344e --share-rw <server>/tests/.tmp --share-rw $TMPDIR --remove`; `docker save ab344-built-image:arm64` loaded into it; `env -i … AUTOBYTEUS_TEST_VAULT=… RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_IMAGE=ab344-built-image:arm64 COMPUTER_LIVE_E2E_DOCKER_HOST=… COMPUTER_LIVE_E2E_DOCKER_COMMAND=… COMPUTER_LIVE_E2E_DOCKER_CONFIG=… pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-live.e2e.test.ts --no-watch` | ENV-6 | Pass | `API-12-computer-live.log`, `API-12-computer-live-cases/*.json` (`CMP-01-agent-runtimes.json`, `CMP-09-agent-runtimes.json`, `CMP-09-delete.json`), `API-12-engine-host.log`, `API-12-engine-image-load.log`, `API-12-host-build.log` | `Tests  9 passed (9)`; temporary (CMP-01): `flag 1`, `checksAgentRuntimes: False`, `automaticUpdates: False`, five installed `0.177.4 / 2.1.346 / 1.5.30 / 1.0.112 / 0.3.0-rc.2`, all `source: image`, store `['bin', 'state.json']`; kept (CMP-09): `flag None`, both switches `True`, the same five from the image, store `['bin', 'state.json']`; Delete `204`, `containerLeft: False` | CMP-01's AC-003 assertions and CMP-09 added to the suite this round. The relayed turns on native, Claude, Codex and Grok in the computer (CMP-01) ran on the image's copies. Load average 28–39 at start (founder rule: recorded, ran). |
| API-10 | UC-001, UC-004, C-10, AC-001, AC-004 (REQ-003) | concurrent installs on a real image node | fresh node, default settings (automatic on): its first pass updates four and installs dsh at once; read every row and notification; list `.staging` | ENV-3R2 | Pass | `API-10-r2-first-pass.json`, `API-10-r2-store.txt`; round 1 (Fail): `API-10-concurrent-installs-enotempty.json`, `API-10-staging-leftovers.txt`, `API-10-manual-retry.txt`, `API-10-codex-isolated-install.txt` | five operations `SUCCEEDED`, notifications `AUTO_UPDATED`, no `skippedVersion`; `staging: []`; no `.npm-cache` in the store; five shims print 0.177.4 / 2.1.346 / 1.5.30 / 1.0.112 / 0.3.0-rc.2 | Round 1: `ENOTEMPTY … .npm-cache/_cacache/content-v2/sha512`, 712 MB left, a good codex skipped. Fixed by CR-002. |
| API-10b | C-10, UC-009 (start after a crash) | per-install caches left by a killed server | fresh node, default settings; while two npm installs run (`.staging` holds `codex-*`, `codex-*.npm-cache`, `dsh-*`, `dsh-*.npm-cache`, 351 MB) `docker kill`; `docker start`; wait for the next pass | ENV-3R2 | Pass | `API-10b-killed-mid-install.txt` | after the restart `.staging` empty; then all five `SUCCEEDED`, no skip, `staging: []` | New in round 2 (the fix's start-time cleanup). |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-04, API-05 (NI-05), API-05b, API-06, API-08, API-10, API-11 | Proven | — (DEC-010: the dsh turn ran with the vault key) |
| AC-002 | Yes | API-07 (rounds 1 and 2), API-02 | Proven | Windows PC itself not run (the plan's evidence: the WSL image as `vncuser`). |
| AC-003 | Yes | API-12, API-08 | Proven | — (DEC-011: the real Computer Engine, temporary and kept) |
| AC-004 | Yes | API-00 (IMP-08/IMP-09, server e2e with fake sources and CLIs), API-10, API-05 NI-02 | Proven | Real automatic updates (concurrent) on real nodes; the waiting-while-running rule by the design's planned server e2e with fakes. |
| AC-005 | Yes | API-05 (NI-04), API-00 | Proven | — |
| AC-006 | Yes | API-05 (NI-03), API-04b, API-00 | Proven | — |
| AC-007 | Yes | API-05 (NI-01, NI-05), API-00 | Proven | — |
| AC-008 | Yes | API-06, API-05 (NI-06) | Proven | — |
| AC-009 | Yes | API-01, API-04, API-00 (IMP-13) | Proven | — |
| AC-010 | Yes | API-03, API-00 (IMP-13) | Proven | — |
| AC-011 | Yes | API-03b, API-00 (IMP-13) | Proven | — |
| AC-012 | Yes | API-03 | Proven | — |
| AC-013 | Yes | API-09 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 96% | API-00…API-12 | AC-004's wait rule proven with fakes only (the design's planned evidence) | — |
| Changed-boundary execution directness | 60% | 96% | API-04…API-12 | — | — |
| Cross-boundary integration realism and mock gap | 55% | 95% | real images, real vendor versions, real Computer Engine, real provider turns | — | — |
| Environment, configuration, identity, and fixture fidelity | 60% | 93% | root and vncuser, temporary/kept computers, upgrade, crash | WSL on a Windows PC itself (the plan's evidence: uid 1000 + the archive job) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 95% | NI-02, NI-04, API-05b, API-10b, NI-06, API-06 | — | — |
| User-surface, browser, and desktop-shell confidence | 70% | 92% | API-04b, IMP-07 | desktop window not opened (dev page) | — |
| Durable regression coverage quality and relevance | 70% | 94% | API-05 (deterministic NI-02, red before CR-002, green after), API-12 (CMP-01 assertions, CMP-09) | gated: Docker, network, the test engine | — |

- Overall post-repository confidence: 63%
- Overall final confidence: 94%
- Calculation method: average of the categories; every critical criterion proven
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%; the remaining gaps are the WSL run on a Windows PC and the desktop window, both covered by the plan's stated evidence)
- Confidence-limiting residual risks: none blocking.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Lifecycle`, `CLI`, `Browser`, `Other` (release workflows, containers)
- Confidence gap or residual risk it addresses: node installs run only on Linux image nodes, and the repository tests use fake installers and CLIs. Real containers on the image under test, with real sources, raised the boundary directness and exposed API-10. Round 3 adds a real provider turn on the image's dsh (API-11) and real computers in a Computer Engine (API-12).
- Browser validation needed: yes, the Agent Runtimes page actions in node mode (API-04b).
- If `Blocked`: N/A

## Persisted-Data Transition Checks

- Approved persisted-data decision: `<data>/agent-runtimes/state.json`; missing or unreadable reads as empty (direct use, no migration).
- Representative existing data used: a data volume from a `:beta` + new-server node (store copy, image references, home markers).
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: API-06, API-05 NI-06
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: an image whose copy is older than a store copy (no-downgrade with a strictly newer store copy). With today's versions, equal versions were used.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` | Added | API-05 | — |
| `TEST-CATALOG.md` (`runtime-management`: Proves / Needed when) | Updated | API-05 | — |
| `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts` | Updated: CMP-01 asserts AC-003 for a temporary computer (flag, both switches off, five image copies, nothing installed); new CMP-09 creates a kept computer through `/rest/computers`, asserts AC-003 for it (switches on, image copies), deletes it | API-12 | — |

- Added or updated paths attached for proportional test-code review: `Yes` (all three, with this Pass)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| npm registry (installs only) | test registry proxying registry.npmjs.org; a broken copy of Codex's real newest version; Grok's tarballs streamed over 120 s | a version that does not start, and a deterministic overlap | none for the node's behavior |
| WSL on Windows | server as uid 1000 in a container (WSL starter's `setpriv`) | no Windows PC | Windows-specific mounts |
| desktop window | Nuxt dev server with the owner credential in its proxy | page check without a desktop build | header label in dev mode |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| containers `ab344-m1`, `ab344-m2`, `ab344-vnc`, `ab344-up1/2`, `ab344-cmp-*`, `ab344-page`, `ab344-node-installs-*`, smoke `cli-smoke-*` | Yes | `docker rm -f -v <name>` (the test's afterAll; the smoke script's own) | none left (`docker ps -a`) |
| volumes `ab344-vnc-data`, `ab344-up-data`, `ab344-up-root`, anonymous volumes | Yes | `docker volume rm <name>`; `-v` | none left (`docker volume ls`) |
| image `ab344-built-image:arm64` | Yes | kept until the next round (API-04/06/08 rerun), then `docker rmi ab344-built-image:arm64` | kept |
| `/tmp/ab344` (server package, node client, credentials mode 600, temp Docker config) | Yes | kept for the next round; removed at the ticket's end | kept |
| Nuxt dev server, browser tab | Yes | stopped, closed | done |
| round 2: containers `ab344-r2a`, `ab344-r2b`, `ab344-vnc2`, `ab344-node-installs-*`; volume `ab344-vnc2-data`; `/tmp/ab344/server-package-r2` | Yes | `docker rm -f -v <name>`, `docker volume rm <name>`; the package folder kept for later rounds | none left (`docker ps -a`, `docker volume ls`) |
| round 3: node `ab344-dsh` (API-11), `/tmp/ab344/dsh-turn.mjs` | Yes | agent run terminated; `docker rm -f -v ab344-dsh` | none left |
| round 3: test Computer Engine (`/tmp/ab344/engine`, `/tmp/ab344e`), the image loaded into it, its computers (temporary and kept CMP-09) | Yes | the suite's afterAll and CMP-09's DELETE; engine stopped (SIGTERM) with `--remove` | engine folders gone, no Lima processes; real Docker unchanged (`docker ps -a`, `docker volume ls`) |
| founder's nodes `autobyteus-server-0/1/2`, `:beta` tag, buildx builder | No | not touched | untouched |

## Preliminary Classification (On `Fail`)

Round 1's failure (API-10, API-05 NI-02) was confirmed as CR-002 by failure-origin review (CRR-003). The fix `6405ebe65a` (each npm install with its own `<staging>.npm-cache`, removed in a `finally`; staging removed on every failure path; leftovers removed at start) passes NI-02, API-10, API-10b and API-07 this round. No failure is open.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: AC-001 (U-02) → DEC-010, AC-003 → DEC-011 (founder, 2026-12-14); both executed (API-11, API-12).
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (Large / High: proportional test-code review of the durable tests)
- Notes:
  - Durable tests to review: `agent-runtime-node-installs-container.e2e.test.ts` (added), `computer-live.e2e.test.ts` (CMP-01 AC-003 assertions, CMP-09 added), `TEST-CATALOG.md` (runtime-management text).
  - Observation, not a failure of this ticket: right after a start, rows read `installed:false`/`NOT_CHECKED` until their first check (API-06), the status service's existing start state.
