# API/E2E Coverage Investigation

The plan. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001 approved, SR-002 wording)
- Investigation Notes: `investigation-notes.md`, `probes/`
- Solution Revision Record: `solution-revision-record.md` (SR-001…SR-004)
- Design Spec: `design-spec.md` (SR-003 + SR-004 fact correction)
- Supplemental Task Artifacts: `follow-ups.md`, `solution-designer-handoff.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-002, Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report / Revision Record: `code-review-report.md`, `code-review-revision-record.md` (CRR-002, Pass)
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: code review CRR-004 Pass of the CR-002 fix (`6405ebe65a`); round 1: CRR-002 Pass (Large / High)
- Round 2 rerun plan: the fix changes only `autobyteus-server-ts/src/runtime-management/agent-runtime-installs/` (and its tests, docs); rerun API-05 (NI-02 first), API-10, API-07 (default settings), new API-10b; reuse API-01…API-04, API-04b, API-06, API-08
- Prior Investigation Reviewed: N/A
- Latest Authoritative Investigation: this file

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node`, branch
`codex/autobyteus-344-harnesses-on-every-node`, code under test `3260c9deb0` (head `9eb7b53e5b`, docs only after it),
base `origin/personal` `76002e753d`.

## Current Requirement And Design Basis

On a node that runs the AutoByteus image (marker `/opt/autobyteus/system-level`: Docker nodes, computers, the Windows
app's WSL node), the server owns a store `<data>/agent-runtimes/` (state, versioned copies, shims, a private Node 24.24.0
for JS runtimes). At start it writes five shims to the image copies and puts the store `bin` first on its `PATH`
(DS-001); in the background it refreshes image references, installs a missing runtime (dsh on an older image, DS-009),
and the update pass updates automatically (on by default there) into the store, checks the new copy and rolls back on a
failed check (C-10, `skipped(failedCheck)`); "Use previous version" swaps back and skips the left version (C-11,
`skipped(wentBack)`); the switch `AUTO_UPDATE_AGENT_RUNTIMES` off stops installs and automatic updates (manual Update
still works). A temporary computer (`AUTOBYTEUS_TEMPORARY_COMPUTER=1`) uses its image copies only. The image gains the
private Node, dsh and a login-shell `PATH` profile after the system-part marker (system level 3 unchanged). The Mac/Linux
desktop node and standalone servers keep user installs (UC-013). Launcher: `<node>-workspace` only when it exists
(UC-010), a revision notice (UC-011). GraphQL C-7; web page actions from any window of a node-installs node.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001…UC-007, UC-009…UC-013 (UC-008 sign-in: passing through, only ASM-001's shared
  login folders are checked here; real sign-ins need the founder's consent).
- Real-use scenarios added, with their real trigger:
  - UC-001: an existing Docker node on today's `:beta` image whose server is updated in place to this server package
    (the starter runs a newer package from `<node>-server-packages`): the first check installs dsh into the store (T-1).
  - UC-004/UC-005/UC-006/UC-007 on a real image node through GraphQL with the vendors' real versions: `:beta`'s
    copies are older than their vendors' newest, so real updates exist. A node with node installs reads each newest
    version from the vendor itself (`readNewest`: `https://registry.npmjs.org/<pkg>/latest`, not npm's registry setting),
    so no test version can be offered as "newest"; its npm installs do read `npm_config_registry`, so a test-owned
    registry serves a broken copy of Codex's real newest version (AC-005). Several updates at once (what a node's first
    pass does on an older image) are a real trigger too.
  - AC-004 (an update waits while an agent of that runtime runs) needs a newer version while an agent of that runtime
    is open; on a real node that means a real sign-in or a real key for a runtime with a real newer version (U-02,
    consent). It stays with the design's planned evidence, the server e2e with fake sources and CLIs (reused IMP-08/09).
  - UC-009: the same data volume restarted, then recreated on the image built from this commit.
- Scenarios that fit no listed use case: none.
- Rejected scenarios not tested: ZCode; per-node version pinning; updating another owner's node.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | DS-001/002/008/009 | built image: five commands, login PATH, page lists five; beta image + new server: dsh installed by the first check |
| UC-002 | Changed | F-12, F-15 | the image's server run as `vncuser` (uid 1000) with `/home/autobyteus/data`; the WSL archive from the CI build-only desktop run |
| UC-003 | Changed | C-8 | temporary computer: flag set, no checks/installs; kept computer like a Docker node |
| UC-004 | Changed | DS-003/005, C-10 | real update into the store; wait while an agent runs; broken version rolled back, notification `failed` kept |
| UC-005 | Changed | C-7 | manual Update through GraphQL on a node-installs node |
| UC-006 | New | DS-004, C-11 | Use previous through GraphQL; the left version is not reinstalled by the next pass; no previous → not offered |
| UC-007 | Changed | C-8 | switch off: no installs, no automatic update; manual still works |
| UC-008 | Passing through | ASM-001 | the copies read the same home folders (a marker file in each harness's home survives; no real login) |
| UC-009 | Changed | DS-002/008 | store and logins survive restart and image upgrade; newer image copy wins; no downgrade |
| UC-010, UC-011 | Changed / New | DS-006/007 | launcher tests with fake docker (bash here, PowerShell on the Windows workflow) |
| UC-012 | Passing through | F-09 | Windows workflow (pwsh) |
| UC-013 | Passing through | — | existing user-install E2E (reused) |
| Image build (`docker/**`) | Changed | T-1, RELEASE.md | Server Docker Release build-only run on the ticket branch |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised | Candidate Broader Validation |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | store, installer port, status service, policy | unit with fake installer/CLIs; IMP-17 (codex, real, outside the server) | the server composition on a real image node | container node |
| API / transport / contract | Yes | C-7 GraphQL | resolver unit; codegen check | real mutations and refusals on a node-installs node | container node |
| Frontend component / state | Yes | Agent Runtimes row actions | component tests | rendered on a real node | browser on the node's served UI or desktop window |
| Authentication / session | Indirect | harness logins in home folders | none | login folders shared by copies | marker files |
| Process / lifecycle | Yes | start step, `PATH`, background reconcile, update pass | e2e lifecycle (user installs) | on an image node | container node, restart |
| Persisted data | Yes | `<data>/agent-runtimes/` | unit codec | restart and image upgrade on one volume | container node |
| Packaging / image | Yes | Dockerfile after the marker, private Node, dsh, profile | hermetic layer test; system-level check | the real build on both architectures | Server Docker build-only run; pulled arm64 image |
| Launcher (bash, PowerShell) | Yes | FU-004, FU-009 | python tests (bash) | PowerShell under pwsh | Windows launcher workflow |
| Desktop / WSL | Indirect | WSL archive from the release image | none | the archive builds | Desktop build-only run |
| Computers | Yes | temporary flag | unit | a real computer from the new image | computer from a test-owned host |

## Project Execution Discovery

- Testing guideline: `TESTING.md` (root) and `TEST-CATALOG.md`; release rules `RELEASE.md`.
- Conflicts or gaps: none in the guideline. The design asks server e2e "with fake sources and fake CLIs" for AC-004…AC-007;
  node installs need the Linux private Node, so on this Mac they run only inside a container.
- Changed build-input paths: `autobyteus-server-ts/docker/**`, `scripts/**`, `autobyteus-web/generated/**`. Fresh-start
  cases: the Server Docker Release build-only run (required by RELEASE.md for `docker/**`) and the Desktop Release
  build-only run (`pnpm release:test`, which builds the Windows Linux archive from the new image) on the pushed ticket
  branch: both are runner fresh starts.
- Secrets: the test vault holds a DeepSeek key, but no case needs it (the dsh agent run uses a synthetic key in the
  node's own vault and makes no model call). No real sign-ins (founder's consent required).
- Safety: the founder's nodes `autobyteus-server-0/1/2` (image `:beta`), their volumes and the `:beta` tag are never
  touched; the launcher is never run against the real daemon (TESTING.md); every test container, volume and image has its
  own `ab344-` name and is removed by name; `docker ps -a` and `docker volume ls` recorded before and after.

| Instruction / Configuration Path | Authority | Learned |
| --- | --- | --- |
| `TESTING.md` Docker server nodes | test nodes | `docker run` on fresh named volumes, `127.0.0.1:<free port>`; this worktree's server package via `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --output type=local,dest=<dir> .`, mounted read-only over `/opt/autobyteus/server-package` |
| `TESTING.md` Fresh-start build, `RELEASE.md` Build-only release run | build proof | `gh workflow run release-server-docker.yml --ref <branch> -f build_only=true`; `pnpm release:test --ref <branch>` |
| `TESTING.md` Docker launcher on Windows | pwsh | `gh workflow run docker-launcher-windows.yml --ref <branch>` |
| `TESTING.md` Computers | computers | test-owned host; `AUTOBYTEUS_COMPUTER_NODE_IMAGE`; remove by exact container name |

## Independent Group Pick

Made from `TEST-CATALOG.md` and the design's file mapping. (The implementation handoff, which holds the Test Impact Plan,
had been read in full before this pick; the pick below is reasoned from the catalog and the change, not copied.)

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `runtime-management` | store, installer port, status service, policy, C-7, the page | 5, 10 |
| `updates` | `AUTO_UPDATE_AGENT_RUNTIMES` default, `checksAgentRuntimes` replaces `desktopEmbeddedNode`, update pass on image nodes | 3, 5 |
| `computers` | temporary flag in the computer's environment | — |
| `server-lifecycle` | `buildStudioServer`'s new first step, process `PATH` | 9 |
| `migrations`, `projects`, `remote-collaboration`, `app-runtime` | kind 9 (startup / composition) | 9 |
| `desktop-shell` | Electron readers of `desktopEmbeddedNode` (removed name) | 3 |
| `web-shell` | localization, notification center | 3 |
| `build-release` | Dockerfile, launcher, smoke, release scripts | — |
| `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `grok-runtime`, `deepseek-runtime`, `app-config` | kind 10: which program a command name resolves to changes on image nodes (shims first on `PATH`) | 10 |
| `others` | always | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| runtime-management, updates, computers, server-lifecycle, migrations, projects, remote-collaboration, app-runtime, web-shell, build-release, others | Both | reuse IMP results (IMP-05…IMP-16, IMP-20…IMP-23); add the container node E2E (runtime-management); real node runs |
| `desktop-shell` | API/E2E only (the plan ran its tests as `web-electron` picked, IMP-07) | reuse IMP-07 (the `desktopEmbeddedNode` readers ran and passed) |
| `*-runtime` groups, `app-config` | API/E2E only (the plan judged them unaffected: unchanged code, names still resolve through `PATH`) | their repository tests never run on an image node (no marker), so nothing to rerun there; the real effect (each runtime resolved through its shim) is proven on real nodes: every command answers through the shim and the page reads each version and availability |

## Existing Durable Coverage Inventory

| Path / Test | Intent | Related | Decision | Action |
| --- | --- | --- | --- | --- |
| `tests/unit/runtime-management/agent-runtime-installs/*.test.ts`, `agent-runtimes/agent-runtime-status-node-installs.test.ts`, `agent-runtime-rollback-notifications.test.ts` | the mechanism with fake installer and CLIs | AC-004…AC-007, C-1…C-11 | Still Valid | reuse IMP-08/IMP-20 |
| `tests/e2e/runtime/runtime-management/agent-runtimes-*.e2e.test.ts` | user installs through GraphQL | AC-013 | Still Valid | reuse IMP-10 |
| `tests/e2e/update-notifications/*.e2e.test.ts` | the pass and notifications (desktop node) | DS-005, UC-007 | Still Valid | reuse IMP-09/IMP-22 |
| `scripts/tests/test_public_docker_launcher_*.py`, `test_server_docker_dsh_layer.py`, `server_docker_cli_smoke.py` | launcher, image layer, smoke | AC-009…AC-011, AC-001 | Still Valid | reuse IMP-13; run the smoke against the built image |
| `scripts/tests/windows/launcher-access-code-smoke.ps1` | PowerShell launcher | AC-010…AC-012 | Still Valid | Windows workflow run |
| none | node installs through GraphQL on a real image node (AC-005…AC-007, concurrent installs, DS-009, C-11, UC-009) | AC-005…AC-007, AC-001 (T-1) | Add Durable Coverage | new gated container E2E |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-00 | all (repository) | typechecks, units, e2e, gates | Reused | IMP-01…IMP-16, IMP-20…IMP-23 | ran on `0aa8dca914`/`3260c9deb0`; nothing after `3260c9deb0` but docs |
| API-01 | build (`docker/**`), UC-001 | Server Docker Release build-only run | Journey | push the ticket branch; `gh workflow run release-server-docker.yml --ref codex/autobyteus-344-harnesses-on-every-node -f build_only=true` | RELEASE.md; both architectures; the image under test |
| API-02 | UC-002 (archive), build inputs | Desktop Release build-only run | Journey | `pnpm release:test --ref <branch>` | fresh start of the web/desktop build; the Windows Linux archive from the new image |
| API-03 | AC-010…AC-012, UC-010…UC-012 | Windows launcher workflow | Journey | `gh workflow run docker-launcher-windows.yml --ref <branch>` | pwsh is not available here |
| API-04 | AC-001, AC-009, REQ-001/002, UC-001 | the arm64 image from API-01 | Journey | pull by digest; `scripts/tests/server_docker_cli_smoke.py`; a test node: five commands and versions, `dsh --version`, a login shell's `PATH`, the private Node, GraphQL `agentRuntimes` five installed, `agentRuntimeInstallMode NODE`; the page rendered | the built image itself |
| API-05 | AC-005…AC-007, T-1, C-10, C-11, UC-001, UC-004…UC-007, UC-009 (restart), UC-008 (home markers) | today's `:beta` image + this server package, through GraphQL, real vendor versions | Durable (gated container E2E) | build the server package (`--target server-package`, linux/arm64); new test `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts`: NI-01 switch off, NI-02 three updates at once, NI-03 use previous, NI-04 broken newest Codex, NI-05 switch on installs dsh, NI-06 restart | design's AC-005…AC-007 server e2e; only a Linux container runs node installs |
| API-10 | UC-001, UC-004, C-10 (found in execution) | `:beta` + this server package, default settings (automatic on) | Journey | a fresh test node; its first pass updates four runtimes and installs dsh at once; every operation's outcome, the store's `.staging`, a manual retry of two together, Codex's newest installed alone in a temporary folder | a node's first pass on an older image runs installs of several runtimes at the same time |
| API-10b | C-10, UC-009 (round 2: the fix's start-time cleanup) | `:beta` + the fixed package, default settings | Journey | kill the node (`docker kill`) while npm installs run; start it; `.staging` at start and after the next pass | a server killed mid-install must not leave staging or caches, nor skip versions |
| API-11 | AC-001, U-02 (round 3, DEC-010) | a node from the built image, the vault's DeepSeek key | Journey | save the key through GraphQL (never printed), create a `deepseek_harness` run, send one message over the agent WebSocket, terminate | the image's dsh answers a real turn through the store shim on its own Node |
| API-12 | AC-003, UC-003 (round 3, DEC-011) | test Computer Engine with the built image loaded; vault Anthropic, OpenAI, xAI keys | Journey | `computer-live.e2e.test.ts`: CMP-01 (temporary) with AC-003 assertions; new CMP-09 creates, checks and deletes a kept computer | temporary and kept computers use the image's five copies, install nothing, and have the right switches |
| API-06 | AC-008, UC-009 | a node's volumes moved from `:beta` + new server to the image of API-01 | Journey | recreate the API-05 node on the new image with the same volumes | upgrade keeps store, versions (no downgrade) and logins |
| API-07 | AC-002, UC-002 | the new image's server run as `vncuser` (uid 1000) | Journey | `docker run --user 1000:1000` of the new image with `/home/autobyteus/data` volume; an install/update through GraphQL | updates as `vncuser` |
| API-08 | AC-003, UC-003 | a temporary and a kept computer from the new image | Journey | a test-owned host (in-process studio server) with `AUTOBYTEUS_COMPUTER_NODE_IMAGE` = the new image | the computer path |
| API-09 | AC-013, UC-013 | user installs | Reused | IMP-10 | unchanged path |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why |
| --- | --- | --- |
| API-05 | `autobyteus-server-ts/tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (gate `RUN_NODE_INSTALLS_CONTAINER_E2E=1`, image and server package by variables) | the only test that runs node installs through the server, GraphQL and the real installer; future image or store changes rerun it |

## Durable Coverage To Update / Remove

- Round 3: `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts`: AC-003 assertions in CMP-01, a new CMP-09 for a kept computer (API-12).

## Not Tested / Infeasible / Deferred

| Behavior | Reason | Risk | User-only? | Follow-up |
| --- | --- | --- | --- | --- |
| Per-runtime sign-ins | the founder's consent required | ASM-001 is checked with home markers only; the real dsh run (U-02) was decided (DEC-010) and ran as API-11 | Yes (consent) | — |
| The WSL node on a real Windows PC | no Windows here; archive by the build-only run, `vncuser` by API-07 | — | No | evidence decision if AC-002 needs more |

## Ambiguities Or Reroute Triggers

- API-10 (execution): installs of different runtimes run at the same time (one queue per command), and every install
  ends by removing the one shared `<store>/.npm-cache`. A removal while another npm install writes there fails the
  finishing operation (`ENOTEMPTY … rmdir '…/.npm-cache/_cacache/content-v2/sha512'`, its staging folder left behind),
  or breaks the running npm install, whose good version is then recorded `skipped(failedCheck)`. Product failure,
  routed to failure-origin review.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Durable coverage added: `Yes` (API-05)
- Reroute Required: round 1 `Yes` (API-10, failure-origin review: CR-002, fixed in `6405ebe65a`); round 2 `No`
