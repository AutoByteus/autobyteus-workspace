# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, code review CRR-002 Pass (Large / High)
- Prior round reviewed: N/A
- Base merged since the prior round: `No`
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
    `computer-container-spec.ts`), not through a Computer Engine. Evidence decision requested.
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
| API-05 | AC-005, AC-006, AC-007, T-1, C-10, C-11, UC-001, UC-004, UC-006…UC-009 | real image node through GraphQL, real vendor versions | `RUN_NODE_INSTALLS_CONTAINER_E2E=1 NODE_INSTALLS_CONTAINER_SERVER_PACKAGE=/tmp/ab344/server-package NODE_INSTALLS_CONTAINER_EVIDENCE_DIR=<evidence>/API-05-run3-cases pnpm exec vitest run tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts --no-watch` (in `autobyteus-server-ts`) | ENV-3 | Fail | `API-05-run3-node-installs-container-e2e.log`, `API-05-run3-cases/*.json`; run 2: `API-05-run2-*` | run 3: `Tests  1 failed \| 5 passed (6)`; NI-02 grok `npm error ENOENT: no such file or directory, rename '/home/autobyteus/data/agent-runtimes/.npm-cache/_cacache/tmp/***' -> '…/content-v2/sha512/ce/21/…'` | NI-02 fails on the product defect of API-10. Run 2 (same cases, no held download) passed 6/6 because the timing happened to miss the race. Run 3 holds Grok's tarball download open for 120 s, so Claude Code's and Antigravity's updates finish first (`grokWhenOtherFinished: RUNNING`): deterministic. NI-01 (AC-007), NI-03 (AC-006), NI-04 (AC-005: `codex 0.177.4 did not start on this node; 0.174.0 stays in use.`, `FAILED_CHECK`, shim `codex-cli 0.174.0`), NI-05 (T-1: dsh INSTALL `SUCCEEDED` 0.3.0-rc.2, private Node `24.24.0`, availability `enabled: true`), NI-06 (restart) pass in both runs. Run 1 (first design, test versions as "newest") is in the progress log. |
| API-05b | UC-001 alternate (no network to the source) | dsh install on a check with an unreachable npm registry | ENV-3 node with `npm_config_registry=http://host.docker.internal:9/…` | ENV-3 | Pass | `API-05b-install-failure-unreachable-registry.json` | dsh `INSTALL` `FAILED`, error `npm error code ECONNREFUSED …` | The row shows the failure with its reason. |
| API-06 | AC-008, UC-009 | the same volumes moved from `:beta` + new server to the built image | node on named volumes (automatic off), markers in the four home folders, claude updated to 2.1.346; container removed; recreated from `ab344-built-image:arm64` on the same volumes; check | ENV-3 → ENV-2 | Pass | `API-06-upgrade.txt` | after: codex `image 0.177.4`, claude `store 2.1.346`, agy/grok/dsh image `1.5.30`/`1.0.112`/`0.3.0-rc.2`; four `ab344` markers; all `UP_TO_DATE` after a check | Newer image copies win; no downgrade. Before the first check the rows read `installed:false`/`NOT_CHECKED` for 1–2 min (the status service's start state, unchanged by this ticket). |
| API-07 | AC-002, UC-002 | the server as vncuser (uid 1000) | `:beta` + package, `docker run --user 1000:1000 -e HOME=/home/vncuser`, data volume owned by 1000, automatic off; Update claude, agy, codex, grok one at a time; then automatic on and a check | ENV-3 | Pass | `API-07-vncuser-store.txt`, `API-07-vncuser-graphql.json` | `uid=1000(vncuser)`; four `UPDATE SUCCEEDED`; dsh `INSTALL SUCCEEDED` 0.3.0-rc.2; store owned `1000 1000`; five shims print the versions; `.staging` empty | Updates one at a time on purpose (API-10). |
| API-08 | AC-003, UC-003 | temporary and kept computer nodes | `ab344-built-image:arm64` with `CHROMIUM_NO_SANDBOX=1`, `AUTOBYTEUS_TEMP_WORKSPACE_DIR`, and `AUTOBYTEUS_TEMPORARY_COMPUTER=1` for the temporary one; check; wait a pass | ENV-2 | Pass | `API-08-temporary-computer.txt`, `API-08-kept-computer.txt` | temporary: `checksAgentRuntimes:false`, `automaticUpdates:false`; both: five installed from the image, store holds only `bin`/`state.json` | No Computer Engine; evidence decision requested. |
| API-09 | AC-013, UC-013 | user installs | Reused: IMP-10 | — | Pass | — | — | Unchanged path. |
| API-10 | UC-001, UC-004, C-10, AC-001, AC-004 (REQ-003) | concurrent installs on a real image node | fresh ENV-3 node, default settings (automatic on): its first pass updates four and installs dsh at once; read every row; list `.staging`; Update codex and agy together; install `@openai/codex@0.177.4` alone in a temp folder with the private Node | ENV-3 | Fail | `API-10-concurrent-installs-enotempty.json`, `API-10-staging-leftovers.txt`, `API-10-manual-retry.txt`, `API-10-codex-isolated-install.txt` | codex and agy: `ENOTEMPTY: directory not empty, rmdir '/home/autobyteus/data/agent-runtimes/.npm-cache/_cacache/content-v2/sha512'` (notifications `AUTO_FAILED`); `402M …/.staging/codex-41BqCX`, `310M …/.staging/agy-VYq0BX`; retry: `codex 0.177.4 did not start on this node; 0.174.0 stays in use.`, `skippedVersion {'version': '0.177.4', 'reason': 'FAILED_CHECK'}`; alone: `codex-cli 0.177.4` | See Preliminary Classification. |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-04, API-05 (NI-05), API-05b, API-06, API-08; API-10 fails | Not Proven | The first pass on an older image (what installs dsh and updates the rest) fails under concurrency (API-10). The dsh agent run (U-02) is waiting for an evidence decision. |
| AC-002 | Yes | API-07, API-02 | Proven | Windows PC itself not run (the plan's evidence: the WSL image as `vncuser`). |
| AC-003 | Yes | API-08 | Proven (computer environment emulated) | Computer Engine create not run; evidence decision requested. |
| AC-004 | Yes | API-00 (IMP-08/IMP-09, server e2e with fake sources and CLIs); API-10 fails | Not Proven | Automatic updates fail when they overlap (API-10); the waiting rule itself is proven by the reused server e2e. |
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
| Requirement and acceptance-criteria proof | 70% | 60% | API-00…API-09 | AC-001/AC-004 fail under concurrent installs (API-10); dsh run waits for a decision | the fix, then API-05 NI-02 and API-10 rerun |
| Changed-boundary execution directness | 60% | 90% | API-04…API-08, API-10 | Computer Engine create | evidence decision |
| Cross-boundary integration realism and mock gap | 55% | 85% | real images, real vendor versions, GraphQL, page | AC-004 only with fakes | — |
| Environment, configuration, identity, and fixture fidelity | 60% | 85% | root and vncuser, temporary/kept, upgrade | WSL on Windows, Computer Engine | — |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 50% | NI-04, API-05b, NI-06, API-06 | concurrent installs fail and leave staging behind | fix + NI-02 |
| User-surface, browser, and desktop-shell confidence | 70% | 90% | API-04b, IMP-07 | desktop window not opened (dev page) | — |
| Durable regression coverage quality and relevance | 70% | 85% | API-05 (gated container e2e, deterministic NI-02) | gated, needs Docker and network | — |

- Overall post-repository confidence: 63%
- Overall final confidence: 60% (the failing critical criteria cap it)
- Calculation method: the lowest-scoring critical category bounds the result; categories averaged otherwise (79% before the cap)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-001, AC-004)
- Any final applicable category below `90%`: `Yes` — requirement proof 60%, integration 85%, fidelity 85%, failure evidence 50%, durable coverage 85%
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: API-10 (product failure); U-02; Computer Engine create.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Lifecycle`, `CLI`, `Browser`, `Other` (release workflows, containers)
- Confidence gap or residual risk it addresses: node installs run only on Linux image nodes, and the repository tests use fake installers and CLIs. Real containers on the image under test, with real sources, raised the boundary directness and exposed API-10.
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

- Added or updated paths attached for proportional test-code review: `Yes` (with the failure package; the review of the test follows the fix)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| npm registry (installs only) | test registry proxying registry.npmjs.org; a broken copy of Codex's real newest version; Grok's tarballs streamed over 120 s | a version that does not start, and a deterministic overlap | none for the node's behavior |
| WSL on Windows | server as uid 1000 in a container (WSL starter's `setpriv`) | no Windows PC | Windows-specific mounts |
| Computer Engine | the computer's container environment on the built image | evidence decision pending | create path unit-tested only |
| desktop window | Nuxt dev server with the owner credential in its proxy | page check without a desktop build | header label in dev mode |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| containers `ab344-m1`, `ab344-m2`, `ab344-vnc`, `ab344-up1/2`, `ab344-cmp-*`, `ab344-page`, `ab344-node-installs-*`, smoke `cli-smoke-*` | Yes | `docker rm -f -v <name>` (the test's afterAll; the smoke script's own) | none left (`docker ps -a`) |
| volumes `ab344-vnc-data`, `ab344-up-data`, `ab344-up-root`, anonymous volumes | Yes | `docker volume rm <name>`; `-v` | none left (`docker volume ls`) |
| image `ab344-built-image:arm64` | Yes | kept until the next round (API-04/06/08 rerun), then `docker rmi ab344-built-image:arm64` | kept |
| `/tmp/ab344` (server package, node client, credentials mode 600, temp Docker config) | Yes | kept for the next round; removed at the ticket's end | kept |
| Nuxt dev server, browser tab | Yes | stopped, closed | done |
| founder's nodes `autobyteus-server-0/1/2`, `:beta` tag, buildx builder | No | not touched | untouched |

## Preliminary Classification (On `Fail`)

- `Local Fix` (implementation). `AgentRuntimeNodeInstalls` queues work per command, so installs of different runtimes run at the same time (`enqueue(command, …)`, `agent-runtime-node-installs.ts:392`). They share one npm cache (`layout.npmCache` = `<store>/.npm-cache`, passed as `npm_config_cache`). Every install, npm or script, ends `installIntoStaging` with `removeFolder(this.layout.npmCache)` (`:246`), whether or not another install is using it. Three observed outcomes:
  1. The finishing install throws `ENOTEMPTY` from `rmSync`. Its operation fails; its staging folder is left (712 MB until the next start).
  2. A running npm install loses its cache. Either its `rename` fails (`ENOENT`, NI-02) or its copy is incomplete, which then fails the check and records a good version as `skipped(failedCheck)` until a newer one (API-10 retry).
  3. A node's first pass on an older image, which updates several runtimes and installs dsh at once, hits this routinely: 2 of 5 operations failed on a fresh node.
- If the design intended one install at a time in the store, this is `Design Impact`. The layout comment "the npm cache of an install in `.npm-cache/`" reads that way, while C-10 queues per command.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-001, AC-004 (API-10). Evidence decisions pending: AC-001's dsh agent run (U-02), AC-003's Computer Engine create.
- Evidence decisions requested: AC-001 (U-02) and AC-003, sent 2026-12-14 to the Solution Designer.
- Preliminary classification and recommended owner: `Local Fix`, implementation engineer (see above).
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes:
  - Next round:
    - API-05 with NI-02 first, and API-10 on a fresh default node (its first pass), on a rebuilt server package. Both rerun because the fix touches the install path.
    - API-07 if the fix changes how an install runs as a user.
    - The rest is reused unless the fix touches it.
  - Observation, not a failure of this ticket: right after a start, rows read `installed:false`/`NOT_CHECKED` until their first check (API-06), the status service's existing start state.
