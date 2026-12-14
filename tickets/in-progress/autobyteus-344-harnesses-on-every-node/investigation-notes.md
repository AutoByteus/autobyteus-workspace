# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-344-harnesses-on-every-node`
- Request / ticket: Project Task `autobyteus-344` (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node`
- Repository mode: `Git`
- Task worktree / branch: the path above, branch `codex/autobyteus-344-harnesses-on-every-node`
- Resolved base remote / branch / revision: `origin/personal` at `76002e753d` (rebased 2026-12-14 from `3ffdc89654`; the new upstream commits touch none of the code the design cites, only the Windows packaging guide, whose Updates paragraph moved to lines 278-282)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from refreshed `origin/personal`
- Bootstrap blocker: None
- Current solution revision ID: `SR-001` (requirements draft, decisions with the founder)
- Authorities read (requirements reading gate, 2026-12-14, after the skill update): `SKILL.md`, `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/project-documents.md`, `templates/requirements-doc-template.md`, `templates/investigation-notes-template.md`
- Investigation status: requirements and architecture investigation done (SR-002; F-21 added at SR-003); U-02's full run and U-05 are left to validation and implementation
- Authorities read (design reading gate, 2026-12-14): `references/design-principles.md` (in full), superrepo `DESIGN.md` (in full), `templates/design-spec-template.md`, `references/handoff.md`; `references/design-examples.md` headings only (no example applied)

## Initial Request And Clarifications

- Original request: the founder's three voice messages (2026-12-14) in the Task: every harness AutoByteus supports installed on the node automatically, "so that user don't have to install by themselves", and the harnesses "automatically updates"; "it should have all the harnesses we support"; start with the Docker node (DeepSeek Harness missing).
- Task leads: Docker first; say what "on every node" means for the Mac, Linux and Windows desktop; check each vendor's terms; an update waits while agents run; a bad new version must be recoverable; design first and show him. Two Docker follow-ups of autobyteus-305 (FU-004, FU-006) and a third (FU-009, comment).
- Constraints: tests on isolated nodes with test data only, never his Docker nodes, containers or volumes; no keys in files, chat or logs; no release, tag or image publication without his word.

## Product And Domain Understanding

- Product area: agent runtimes (external harnesses) on AutoByteus nodes.
- Supported harnesses (agent runtimes): Codex, Claude Code, Antigravity (`agy`), Grok Build (`grok`), DeepSeek Harness (`dsh`) — the five rows of Settings → Agent Runtimes (`docs/modules/agent_runtimes.md` Scope).
- Node kinds: the desktop app's own node ("Embedded Node", `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1`), Docker nodes (the server image, created by the public launcher), and standalone/remote servers (`docs/modules/extensions.md`: "the desktop's own node, a Docker node, a Linux server").

## Source Log

| Date | Type | Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14 | Code | `autobyteus-server-ts/docker/Dockerfile.monorepo:74-121` | What the image installs | Runtime stage `FROM autobyteus/chrome-vnc@<digest>`; `npm install -g @openai/codex@latest @anthropic-ai/claude-code@latest`, `@xai-official/grok@latest` (npm), `agy` from `https://antigravity.google/cli/install.sh` into `/usr/local/bin`; versions verified at build. No dsh. Installed into the image's system folders (not volumes) | F-01 |
| 2026-12-14 | Doc | `autobyteus-server-ts/docker/README.md:365-367` | Stated scope | "ZCode and DSH are not included" | F-01 |
| 2026-12-14 | Runtime | `docker run --rm --entrypoint bash autobyteus/autobyteus-server:beta` (1.5.16-beta.1, a throwaway container, temp HOME) | Real versions | node v22.23.5 (`/usr/bin/node`, from the base image), npm 10.9.9, global root `/usr/lib/node_modules`; claude 2.1.337, agy 1.5.26, grok 1.0.106, codex present; **dsh missing**; Ubuntu 24.04, aarch64, root | F-01, F-02 |
| 2026-12-14 | Command | `npm view @deepseek-ai/dsh version engines license dist-tags` | dsh requirements | latest `0.3.0-rc.1` (dist-tags latest = next = `0.3.0-rc.1`, alpha `0.3.0-alpha.1`); engines `node ^24.22.3 \|\| >=26.13.1`; license MIT; bin `lib/bin.js` (`#!/usr/bin/env node`) | F-02, F-07 |
| 2026-12-14 | Runtime | `dsh --version` from the founder's `~/.local` install (0.3.0-rc.1, read only) with a temporary HOME/DSH_HOME, on his PATH Node 22.23.1 and on the desktop's Electron Node (`ELECTRON_RUN_AS_NODE=1`, Node 24.19.0, Electron 42.11.16) | Does dsh start below its engine range | Both print `0.3.0-rc.1`, exit 0. Only `--version` was run; a real ACP session below the engine range is unproven | F-02 |
| 2026-12-14 | Runtime | `du -sh` in the beta image; `du -sh ~/.local/lib/node_modules/@deepseek-ai/dsh` | Disk per harness | codex 392 MB, claude-code 393 MB, grok 221 MB, agy 287 MB; dsh 742 MB (+ a Node 24 runtime when the node has none) ≈ 2 GB together | F-06 |
| 2026-12-14 | Doc/Code | `docs/modules/agent_runtimes.md`; `strategies/*-agent-runtime-strategy.ts` | Install, find, update | AutoByteus never installs a runtime: each row links to vendor instructions. Executable from PATH (or `*_COMMAND` env). Update = the vendor's command: `codex update`, `claude update`, `agy update`, `grok update`, `npm install -g @deepseek-ai/dsh@latest`. Update refused while that runtime's agents run (`AGENT_RUNTIME_AGENTS_RUNNING`). Newest-version sources per runtime (GitHub redirect, Claude channel, agy manifest, `grok update --check`, `npm view`) | F-03 |
| 2026-12-14 | Doc/Code | `docs/modules/update_notifications.md`; `src/compositions/update-notifications-composition.ts:36`; `src/config/desktop-embedded-node.ts` | Who updates | Background checks (default 60 min) and automatic updates exist, but runtimes are a source only on the desktop's own node (`isDesktopEmbeddedNode()`); automatic updates per kind default **off**; Docker and standalone servers never check, list or update runtimes. Web: `canUpdateHere = access === 'own'` (`agentRuntimesPresentation.ts:10`) | F-04 |
| 2026-12-14 | Doc | `update_notifications.md` Scope lists Codex, Claude, Antigravity, Grok | Is dsh in it | dsh is the fifth status row (agent_runtimes.md); whether the update source includes it is to be read in design | U-03 |
| 2026-12-14 | Code | `src/runtime-management/deepseek-harness/deepseek-harness-identity.ts`; `docs/modules/deepseek_harness_runtime.md` | dsh specifics | Command `DEEPSEEK_HARNESS_COMMAND` or `dsh`; "dsh is a developer preview. AutoByteus has no version gate for it: a change that breaks the integration is handled as a bug." Runs only where the credential proxy runs (studio) | F-07 |
| 2026-12-14 | Doc | `docs/modules/extensions.md` | Existing node-managed installs | The Extension Manager installs signed AutoByteus extensions into the node's own folder (`ctx.dir`), on every node kind, with install progress, update and remove. Harnesses are not extensions (core runtimes, vendor sources), but it is the precedent for "the node installs programs into its own folder" | F-05 |
| 2026-12-14 | Web | https://code.claude.com/docs/en/legal-and-compliance | Claude Code terms | "preinstalling or running Claude Code in your products or services … requires agreeing to our Commercial Terms of Service and complying with the conditions below": the binary must not be modified (installed and run as published; no authentication method removed), and each end user authenticates with their own credentials; no reselling or intermediating usage | F-08 |
| 2026-12-14 | Web | https://antigravity.google/terms; Chocolatey package pages | Antigravity terms | Proprietary (Google). No redistribution or preinstall clause found; Section 6 forbids using its credentials outside the official runtime and "repurposing the Antigravity harness"; permits "running the unmodified Antigravity harness through its supported interfaces". Community packages download the binary from Google at install time rather than ship it | F-08 |
| 2026-12-14 | Web/npm | https://raw.githubusercontent.com/xai-org/grok-build/main/README.md; npm | Grok, Codex, dsh terms | Grok Build: first-party code Apache-2.0. Codex: Apache-2.0 (open source). dsh: MIT | F-08 |
| 2026-12-14 | Code/Doc | `autobyteus-server-ts/docker/wsl/Dockerfile.wsl` (`FROM ${RELEASE_IMAGE}`), `autobyteus-wsl-start:209,217`; `autobyteus-web/electron/server/windowsServerManager.ts:110`; `computers.md:14,168,190-205,302-306`; `credential_proxy.md:249-305,349-368`; extensions repo `computer-engine/extension.json` | Where the AutoByteus image runs | The Windows app's own node runs in a WSL Linux built from the release image, as `vncuser` (HOME `/home/vncuser`), with `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1` (so its update checks are on, but the image's global npm folder is root's). A computer with AutoByteus runs `autobyteus/autobyteus-server:<release>` in the Computer Engine (Lima VM; `darwin-arm64` only); a kept one keeps `/root` and its data in volumes and is rebuilt on a new release; a temporary one is removed after 30 min unused. Relayed computers use the host's provider keys; subscription logins (Claude, Codex, Grok) relay only when the host sets `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS=true`, and Codex/Grok then read the host's own CLI login; Antigravity cannot run relayed | F-12 |
| 2026-12-14 | Code | `scripts/public/docker/autobyteus-docker.d/powershell/DockerRuntime.ps1:113-128`; `git log` | FU-006 | Already fixed: `return ,$ports` (commit `17cb3dc5b8`, autobyteus-661 Windows smoke, DEC-661-03). Whether a pwsh-executed test covers it is to be checked | F-09 |
| 2026-12-14 | Code | `container-config.sh:65,91`; `ContainerConfig.ps1:79,101` | FU-004 | Both launchers still mount `<node>-workspace` at `/app/autobyteus-server-ts/workspace` ("existing build/runtime workspace volume") | F-10 |
| 2026-12-14 | Code | `grep -i "newer launcher"` in the launcher | FU-009 | No check for a newer launcher exists | F-11 |
| 2026-12-14 | Code | `scripts/server-package/check-system-level.mjs:1-60`; `docker/README.md:545-612`; `docker/starter/system-facts.mjs:2-19`; `git log -- docker/system-level.json` | What changing the image's harness installs costs | Any change to the runtime stage up to `# ---- end of the system part (system-level.json) ----` (which holds today's harness installs, `Dockerfile.monorepo:76-118`) must raise the level; every server package then needs that level, and a node whose image is older refuses it (`it needs system level N, this image provides M`). Levels so far: 1 → 2 (autobyteus-598) → 3 (autobyteus-739) | F-13 |
| 2026-12-14 | Code/Doc | `autobyteus-web/electron/server/windowsServerManager.ts:134-168`; `autobyteus-web/docs/electron_packaging.md:278-282` | What a Windows node does with a package that needs a higher level | The WSL Linux is set up once from the archive; later app updates only switch the server package. A refused switch ends in `update-failed`; there is no path that rebuilds the WSL Linux from a newer image. A level raise would leave every existing Windows node on its old server | F-13 |
| 2026-12-14 | Code | `docker/Dockerfile.monorepo:118-151` | What follows the system part | After the marker: the server package, `/opt/autobyteus/system-level`, the starter and `ENV … AUTOBYTEUS_DATA_DIR=/home/autobyteus/data`. Every image that runs a server package has `/opt/autobyteus/system-level` (since `01c56f1b95`), the WSL image included (`FROM ${RELEASE_IMAGE}`) | F-14 |
| 2026-12-14 | Code | `src/computers/computer-container-spec.ts:11-75`; `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:61-91` | Which folders persist per node kind | Docker node: `<node>-data` → `/home/autobyteus/data`, `<node>-root-home` → `/root`, kept on recreate, destroy and reset. Kept computer: named volumes for `/home/autobyteus/data`, `/root`, server packages, home. Temporary computer: anonymous volumes, removed with it. Windows: the WSL Linux persists, `/home/autobyteus` owned by `vncuser` (`Dockerfile.wsl:10`). So `/home/autobyteus/data` persists and is writable by the server's user on every long-lived image node | F-15 |
| 2026-12-14 | Code | `src/computers/computer-container-spec.ts:27-39` | What a computer's node is told | Environment: Chromium switch, relay peer and offer, temp workspace, server host. Nothing says "temporary" | F-15 |
| 2026-12-14 | Code | `src/runtime-management/agent-runtimes/agent-runtime-status-service.ts:273-305` (`check`), `:328-359` (`beginUpdate`; lines corrected at SR-003, AR-010); `agent-runtime-strategy.ts:41-46`; `strategies/*.ts` | The update path | One owner (`AgentRuntimeStatusService.beginUpdate`) checks the refusals (not installed, busy, agents running), runs `strategy.updateArgv(executable)` as a `RuntimeProcessOperation`, then reads the version again: newer → `updated`, else `failed`. Newest version per runtime: Codex GitHub latest release tag, Claude `downloads.claude.ai/claude-code-releases/<channel>`, agy updater manifest, `grok update --check --json`, dsh `npm view` | F-16 |
| 2026-12-14 | Code | `strategies/create-agent-runtime-strategies.ts:10-18`; `update-notifications/services/runtime-update-source.ts`; `update-pass.ts:148-166` | U-03 | All five strategies, dsh included, are rows of the status service; the runtime update source and the automatic pass take every row. dsh is in the update source | F-16 (U-03 resolved) |
| 2026-12-14 | Code | `src/compositions/update-notifications-composition.ts:36`; `update-automation-settings-service.ts:13-80`; `domain/settings.ts:14-19`; `api/graphql/types/update-notifications.ts:80,109`; web `utils/ownNodeWindow.ts`, `components/settings/agent-runtimes/agentRuntimesPresentation.ts:4-11` | Gates and defaults | Runtimes take part only when `isDesktopEmbeddedNode()`; `AUTO_UPDATE_AGENT_RUNTIMES` absent = off; GraphQL exposes `desktopEmbeddedNode`; the web shows the runtime category only in the own node's window and offers Update only for access `own` | F-17 |
| 2026-12-14 | Code | `codex-app-server-launch-config.ts:56`; `grok-build-launch-profile.ts:40`; `antigravity-cli-capability.ts:48`; `deepseek-harness-identity.ts:17`; `claude/client/claude-sdk-executable-path.ts:13-54` | How each harness is found | Codex, Grok, agy and dsh: their command name (or `*_COMMAND`) through `PATH` at each start. Claude: env paths or `which claude`, the found path cached for the process's life, a `--version` probe per path cached too | F-18 |
| 2026-12-14 | Probe | `probes/managed-store-probe.sh` in a throwaway container of `autobyteus/autobyteus-server:beta` as uid 1000, temp HOME; log `evidence/managed-store-probe-run1.log` | Can the server's user install and run all five in its own versioned folders | Node v24.24.0 from nodejs.org, SHA-256 ok (4 s); codex 0.177.4 (402 MB, 25 s), claude 2.1.346 (313 MB), grok 1.0.112 (226 MB), dsh 0.3.0-rc.1 (834 MB, 55 s), agy 1.5.30 (310 MB, `install.sh --dir`); 134 s, ≈2.1 GB in total. Versions read through per-command shims. Claude's and Grok's npm bins are native ELF (`bin/claude.exe`, `bin/grok-native`) and run directly; Codex's and dsh's are JS and run with the private Node | F-19 |
| 2026-12-14 | Probe | Same run: dsh `--profile acp`, `initialize` over stdio on Node 24.24.0 | U-01, U-02 (handshake) | `{"protocolVersion":1,"agentInfo":{"name":"deepseek-harness-acp","version":"0.0.1"},…,"sessionCapabilities":{"close":{},"list":{},"resume":{}},"authMethods":[]}` | F-19 |
| 2026-12-14 | Probe | `probes/selfupdate.sh` (throwaway container, temp HOME); `evidence/self-update-switches.txt` | Does each harness update itself, and how is that turned off | Strings in the binaries: Claude `DISABLE_AUTOUPDATER`; Grok `GROK_DISABLE_AUTOUPDATER`; agy `AGY_CLI_DISABLE_AUTO_UPDATE` (string read from the binary, to confirm by running it) and an `update` command; Codex only `check_for_update_on_startup` (a notice); dsh's package has no self-update (read-only grep of the founder's install) | F-20 |
| 2026-12-14 | Command | `which pwsh` (absent on this Mac); `scripts/tests/test_public_docker_launcher_access_code.py:425-434` | FU-006 test | Only a parse test runs under pwsh, and it skips without pwsh; no test runs the port selection | F-09 |
| 2026-12-14 | Code | `scripts/public/docker/autobyteus-docker.sh:5-34,168-202` | FU-009 | The launcher installs from `raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker` into `~/.local/bin`; it has no version or revision of its own | F-11 |
| 2026-12-14 | Code | `src/update-notifications/services/update-notification-records.ts:30-98`; `update-pass.ts:100-162`; `src/persistence/file/atomic-json-sync.ts`; `GLOSSARY.md:749-790`; `autobyteus-server-ts/docs/design/data_migration_guideline.md:95-110` | ARCH-REV-001 findings AR-001, AR-004, AR-008, AR-009 | A waiting record whose source reports latest = installed = its `fromRevision` is deleted (`:64-71`); a waiting record with the same latest is kept with its outcome (`:52-59`). Refusals other than agents running map to `skipped` and record nothing. `writeAtomicJsonSync` owns temp/fsync/rename. The glossary allows only "agent runtime", no short forms. The guideline forbids schema version fields (read tolerantly, write exactly) | F-21 |

## Existing Use Cases And Supported Product Paths

| UC | Kind | Trigger | Current path | Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | A Docker node is created (launcher `new-container`) | Image already holds codex, claude, grok, agy (latest at image build) | 4 of 5 harnesses ready; dsh shows "not installed" | Dockerfile, beta image | Measured |
| UC-002 | Operational | The desktop app's own node starts | Nothing is installed; Settings → Agent Runtimes shows each harness's state with a link to the vendor's instructions | The user installs each harness himself | agent_runtimes.md | Read |
| UC-003 | System | Hourly background check (desktop's own node only) | Newer version → notification; with the per-kind switch on (default off) the node runs the vendor's update, waiting while that runtime's agents run | Updated or waiting; no recovery if the new version is broken | update_notifications.md | Read |
| UC-004 | User | Update on Settings → Agent Runtimes | Desktop's own node only; refused while agents run | Vendor command result | agent_runtimes.md | Read |
| UC-005 | Operational | A Docker node is upgraded (new image) | The container is recreated from the new image; harnesses come from the new image | Harness versions jump to the image's | 305 follow-ups FU-002 | Read |
| UC-006 | Operational | A Docker node's server is updated in place (autobyteus-305) | The container is kept; harnesses stay at the image's versions | Harnesses age between image upgrades | 305 FU-002 | Read |

## Relevant Codebase And Technical Facts

| Path / Contract | Current Behavior | Requirement Implication | Design Question |
| --- | --- | --- | --- |
| Dockerfile runtime stage | Harnesses in system folders of the image; Node 22 from the base image | dsh needs Node ≥ 24.22.3 by its engine | Node 24 for dsh only, or the whole image on Node 24 |
| Agent runtime strategies | Find on PATH; vendor update commands | A node-managed install must be what the strategies find and update | Where installs live; how the update command targets the managed copy (e.g. dsh's npm, not Node 22's npm) |
| Update notifications composition | Runtimes only on the desktop's own node | Self-updating on every node needs this gate lifted | Per node kind defaults |
| Running-agent rule | Update refused while that runtime's agents run | Preserved (Task) | — |
| No version gate / no rollback | A broken new version stays | "A bad new version must be recoverable" is new behavior | Keep the previous version; check after update; roll back |
| Extension Manager | Installs into the node's own folder with progress, on every node kind | Precedent for node-managed installs | Reuse its words and UI patterns, not its machinery (harnesses are core) |

## Structural And Payload Surface Inventory

- Payload: the Docker image (`Dockerfile.monorepo`, `system-level.json` level 3 and base digests), the harness programs (≈2 GB), harness login folders in the user's home (`~/.codex`, `~/.claude`, …; on Docker in the `<node>-root-home` volume).
- Structural: `runtime-management/agent-runtimes/` (status service, strategies), `update-notifications/` (pass, scheduler, settings), desktop shell (Electron 42, Node 24.19), Docker launcher (bash and PowerShell), release workflows (image build).
- Potential impacts: a new node-level capability (installing and updating programs), system level change of the image, new settings defaults, disk use on desktops, vendor-terms compliance of the published image.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| Throwaway container of `autobyteus/autobyteus-server:beta` | What a new Docker node has | 4 harnesses, no dsh, Node 22 | Measured | UC-001 | Source Log |
| `dsh --version` on Node 22 and Electron Node 24.19 (temp home) | dsh below its engine range | Starts and prints the version | Measured (version only) | Engine range is the vendor's requirement; an ACP session below it is unproven (U-01) | Source Log |
| `du -sh` | Disk | ≈2 GB for five harnesses | Measured | Desktop auto-install costs ≈2 GB | Source Log |
| RT-01: managed-store probe as uid 1000 (F-19) | All five into versioned folders of a writable store, private Node 24, per-command shims | Works as a normal user in ≈2 min, ≈2.1 GB | Measured | The node can install and update its harnesses itself, as `vncuser` too | `evidence/managed-store-probe-run1.log` |
| RT-02: shim kinds (F-19) | `node <bin>` for every harness | Fails for Claude and Grok (native ELF); exec directly works | Measured | A shim runs native bins directly and JS bins with the private Node | same log |
| RT-03: dsh ACP initialize on Node 24 (F-19) | dsh 0.3.0-rc.1 handshake | Answers protocol 1 | Measured (handshake only; a full run needs a test key) | U-02 narrowed; a full dsh run is AC-001's validation | same log |
| RT-04: self-update switches (F-20) | Strings and help of each binary | Claude, Grok, agy have a switch; Codex notices only; dsh none | Read from binaries | Shims set the switches | `evidence/self-update-switches.txt` |

- Temporary diagnostics: None (probe containers were `--rm`; `/tmp/ab344` is removed at the end of the ticket).
- Reproduction for implementation: `docker run --rm --entrypoint bash autobyteus/autobyteus-server:beta -lc 'command -v dsh || echo missing'` prints `missing`.

## Stakeholder And User Evidence

| Source | Need | Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder, voice 2026-12-14 | Every supported harness on the node, the user installs nothing | Direct words | REQ: preinstalled/installed by the node | Desktop: install on the user's computer automatically? (DEC-002) |
| Founder | Harnesses update automatically ("gets rid of tons of problems for the user") | Direct words | Automatic updates on by default, every node | Default and recovery (DEC-003) |
| Founder | "it should have all the harnesses we support" | Direct words | dsh in Docker | — |

## External Contracts, Standards, And Dependencies

| Dependency | Authority | Constraint | Evidence | Risk |
| --- | --- | --- | --- | --- |
| Claude Code | Anthropic legal page | Preinstall in a product allowed under the Commercial Terms if unmodified and users sign in themselves | Source Log | AutoByteus must not modify it or intermediate sign-in (it does not) |
| Antigravity CLI | Google terms | Proprietary; no redistribution grant found; run unmodified through supported interfaces | Source Log | Shipping the binary in our published image is redistribution without a grant (DEC-004) |
| Codex, Grok Build, dsh | Apache-2.0, Apache-2.0, MIT | Redistribution allowed with notices | Source Log | Notices if shipped |
| dsh | npm engines | Node ^24.22.3 \|\| ≥26.13.1; npm `latest` currently points to a release candidate | Source Log | Updating to `latest` takes prereleases (U-02) |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-01 | Unknown | Does a dsh ACP session work on Node 22 / Node 24.19? | Whether the image (Node 22) or the desktop's Electron Node can run dsh without a separate Node 24 | Design follows the vendor's engine range: dsh runs on a private Node 24.24.0 (RT-01, RT-03) | Closed by design |
| U-02 | Unknown | Does dsh 0.3.0-rc.1 (now npm `latest`) still work with the AutoByteus integration built on 0.2.2-rc.x? | It is the live example of a "bad new version"; an automatic update would take it | Handshake answers (RT-03). A full agent run needs a test key: API/E2E AC-001, isolated, the founder asked before any key is used | Narrowed; open for validation |
| U-03 | Unknown | Is dsh in the runtime update source? | Automatic updates for all five | Yes (F-16) | Resolved |
| U-05 | Unknown | Is `AGY_CLI_DISABLE_AUTO_UPDATE` the exact name agy reads? | A managed copy must not replace itself | Google documents it: `export AGY_CLI_DISABLE_AUTO_UPDATE=true` turns off the background self-updater (15-minute check, lock `~/.gemini/antigravity-cli/updater/update.lock`), https://antigravity.google/docs/cli/troubleshooting (read 2026-12-14). Value `true`, not `1` | Resolved (SR-004) |
| R-02 | Risk | A raised system level strands existing Windows nodes (F-13) | Changing the image's system part would block every Windows user's server updates | Design keeps the system part unchanged; follow-up FU-001 | Open (follow-up) |
| U-04 | Unknown | What `<node>-workspace` holds on the founder's nodes (FU-004) | Removing a mount may hide user files | Read-only inspection needs his approval (DEC-006) | Open |
| R-01 | Risk | ≈2 GB of downloads on a desktop | User experience, disk | DEC-002 | Open |

## Requirement Implications

- dsh in Docker requires a Node ≥ 24.22.3 for it (F-02).
- "Update themselves" on every node requires lifting the desktop-only gate and changing the default (F-04).
- "Recoverable" is new: today nothing keeps or restores a previous version (F-03).
- The desktop part is a product decision: installing ≈2 GB of vendor programs on the user's own computer (F-06, DEC-002).
- Vendor terms differ: Antigravity has no redistribution grant (F-08, DEC-004).
- FU-006 is already fixed (F-09); FU-004 needs his approval (F-10); FU-009 is open (F-11).

## Notes For Architecture Design

- Verify U-01…U-03 with probes in throwaway containers built from the beta image; never his nodes.
- Read how strategies resolve executables and how the desktop passes PATH to the embedded server.
- Read the image's system-level rules (`check-system-level.mjs`, README "system part") before changing the image.
