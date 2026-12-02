# Investigation Notes — Build an application outside the AutoByteus repository (autobyteus-45)

## Investigation Meta

- Package identifier: `application-sdk-npm-publishing` (Project Task `autobyteus-45`)
- Request / ticket: autobyteus-45, "Let an application be built outside the AutoByteus repository: publish the application SDKs and devkit, and show the outside-project path in the docs"
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`
- Repository mode: `Git`
- Task worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`, branch `codex/application-sdk-npm-publishing`
- Resolved base remote / branch / revision: `origin/personal` at `5dd41fbd33` (fetched 2026-12-02)
- Finalization target remote / branch: `origin` / `personal` (RELEASE.md, Finalization Target)
- Bootstrap result: worktree created from refreshed `origin/personal`; ticket folder `tickets/in-progress/application-sdk-npm-publishing/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate, 2026-12-02): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, `references/handoff.md`, `references/project-documents.md`; repository `AGENTS.md`, `RELEASE.md`, `LICENSING.md`
- Investigation status: Requirements investigation complete; architecture investigation pending (after approval)

## Initial Request And Clarifications

- Original request: Project Task autobyteus-45 (read in full with `get_project_task`, 2026-12-02), with the attached proposal `framework-task-proposals-application-distribution.md` (Task A).
- Clarifications received: none yet.
- User-supplied facts and constraints (Ryan, via the Task): each application is its own project in its own repository, runs standalone or, once installed, inside AutoByteus. Lead Radar is not to be built into AutoByteus. Owner actions (npm organization, publish credential) are Ryan's; the credential is never printed, copied into the repository or sent to anyone. Do not break in-repository applications or the current contract versions. autobyteus-39 item 2 touches the same standalone host.
- Initial ambiguity: how the devkit gets its standalone host (left to the worker); how to version and publish; how the docs and the template show the path.

## Product And Domain Understanding

- Product area: the AutoByteus Applications platform, specifically application authoring (the devkit CLI `autobyteus-app`, the frontend and backend SDKs, the shared contracts).
- Affected actors or systems: application developers (outside the AutoByteus repository), the AutoByteus maintainer (Ryan) as npm package owner and release owner, delivery (publishing process), in-repository sample applications, CI of an application's own repository.
- Existing purpose: author an application, pack it into an importable package, validate it, develop it against a real host (standalone, or Studio = a running AutoByteus), then import it into AutoByteus.
- Terminology: *standalone host* = the AutoByteus server composition that runs one application on its own (`startStandaloneApplicationHost`); *Studio host* = a running AutoByteus node the devkit imports the package into; *AutoByteus installation* = a desktop app install (macOS `.app`, Windows install, Linux AppImage) or a Docker node, each of which carries a built server.

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-02 | Command | `npm view @autobyteus/application-devkit` (and `-sdk-contracts`, `autobyteus-ts`, `autobyteus-server-ts`, `autobyteus`, `@autobyteus/server`) | Confirm the packages are absent | All E404 | — |
| 2026-12-02 | Command | `curl https://registry.npmjs.org/-/org/autobyteus/package` | Does the npm scope exist? | `{"error":"Scope not found"}`: the `@autobyteus` scope is unclaimed on npm | Owner action for Ryan, urgent (anyone can claim the scope) |
| 2026-12-02 | Code | `autobyteus-application-{sdk-contracts,frontend-sdk,backend-sdk,devkit}/package.json` | Publishability | All `0.1.0`, Apache-2.0, `files` set, ESM. SDKs depend only on `@autobyteus/application-sdk-contracts` (`workspace:*`). Devkit depends on `autobyteus-server-ts: workspace:*` plus `chokidar`, `esbuild`, `playwright-core` | — |
| 2026-12-02 | Code | `grep` external imports of the four packages' `src` | Which unpublished code they need | Only the devkit imports `autobyteus-server-ts` (4 imports); everything else is the contracts package, Node built-ins or public npm packages | — |
| 2026-12-02 | Code | `autobyteus-application-devkit/src/commands/validate.ts`, `start.ts`, `package/package-assembler.ts`, `development/standalone-development-session.ts` | Where the server is needed | `validateStandaloneApplicationPackage` (in `pack` and `validate`), `startStandaloneApplicationHost` (in `dev` standalone and `start`), imported in-process | — |
| 2026-12-02 | Code | `autobyteus-application-devkit/src/development/studio-development-session.ts`, `studio-application-client.ts` | Does Studio mode need the server source? | No: it talks to a running AutoByteus over HTTP GraphQL (`/graphql`) | — |
| 2026-12-02 | Code | `autobyteus-server-ts/package.json` | Can the server be published as-is? | `private: true`, AGPL, 33 dependencies including `@prisma/client`, `prisma`, `@anthropic-ai/claude-agent-sdk`, `onnxruntime-web`, `autobyteus-ts` and `repository_prisma` (both unpublished workspace packages) | — |
| 2026-12-02 | Code | `autobyteus-server-ts/src/standalone-application-host/start-standalone-application-host.ts` (436 lines; folder 1,061 lines) | What the standalone host is | It composes the full server: Prisma, migrations, vault, agent runtimes (Codex, Claude, AutoByteus), MCP host, model catalog, collaboration. It is the AutoByteus engine, not a small component | — |
| 2026-12-02 | Code | `autobyteus-server-ts/src/application-platform/launch-configuration/application-standalone-package-validator.ts` | Can the standalone check move into the devkit? | No: it uses the server's definition services, execution-resource resolver, runtime kinds and portable launch-config policy | — |
| 2026-12-02 | Doc | `LICENSING.md` | License boundary | Server, `autobyteus-ts`: AGPL-3.0-only or commercial. SDKs, contracts, devkit, samples: Apache-2.0 ("what you use to build your own applications"; your application may use any license) | Shipping the server inside the devkit would put AGPL code in the Apache devkit package |
| 2026-12-02 | Command | `du -sh autobyteus-web/resources/server` (main checkout); `du -sh squashfs-root/resources/server` (v1.5.14 AppImage) | Size of a packaged server | 1.1 GB (local dev build) / 521 MB (released arm64 desktop). `@anthropic-ai/claude-agent-sdk-linux-arm64` alone 295 MB; `prisma` 90 MB | Not reasonable as an npm dependency of a devkit |
| 2026-12-02 | Code | `autobyteus-web/scripts/prepare-server.mjs` l.185-260, 526-582 | How the desktop ships the server | `pnpm deploy` of the server, workspace deps packed as tarballs, `npm install`, `prisma generate`, then `electron-rebuild` of native modules for Electron's ABI | Native modules are per platform and per runtime ABI |
| 2026-12-02 | Code | `autobyteus-web/electron/server/macOSServerManager.ts` l.24-59, `serverRuntimeEnv.ts` l.137 | How the desktop runs its server | Spawns its own executable (`process.execPath`) with `ELECTRON_RUN_AS_NODE=1` and `dist/app.js` | Same runtime can run the standalone host |
| 2026-12-02 | Code | `autobyteus-server-ts/docker/Dockerfile.monorepo` l.50-71, 125-133; `docker/system-level.json` | Docker distribution | Docker image carries the server package at `/opt/autobyteus/server-package` with its Node; the GitHub release's `linux-<arch>` server packages depend on the image's system level, not usable on a developer machine by themselves | — |
| 2026-12-02 | Doc | `RELEASE.md` | Existing publishing | No npm publishing. `v*` tags drive desktop, Android, iOS, Server Docker workflows. Contract packages' tracked `dist/` rule. Secret Gate | New process needed |
| 2026-12-02 | Command | `git show v1.5.14:autobyteus-server-ts/src/index.ts`; `git show <tag>:autobyteus-application-sdk-contracts/src/manifests.ts` | Do released AutoByteus versions expose the host? | v1.5.14 (latest stable) already exports `startStandaloneApplicationHost` and `validateStandaloneApplicationPackage` from `dist/index.js`; manifest `5`, frontend `6`, backend definition `7`. Application configuration fields arrived in v1.5.15-beta.5 | Minimum host version depends on features used |
| 2026-12-02 | Doc | `docs/custom-application-development.md` l.1-135 | What developers are told | Lists the four packages as "the canonical external install path"; "Publishing/release automation … may still be handled separately"; starter via `pnpm dlx --package @autobyteus/application-devkit`; no prerequisite for the standalone host | Docs rewrite |
| 2026-12-02 | Code | `autobyteus-application-devkit/templates/basic/package.json`, `README.md`, `autobyteus-app.config.mjs` | Template | Depends on `^0.1.0` of the SDKs/devkit; scripts `build`/`validate`/`dev`/`dev:studio`/`start`; `standalone.enabled: true` | — |
| 2026-12-02 | Code | `applications/brief-studio/package.json`, `applications/socratic-math-teacher/package.json` | In-repo apps | `workspace:*` on the SDKs and devkit | Preserved behavior |
| 2026-12-02 | Doc | `docs/isolated-app-instances.md` l.40-60, 300-340 | Precedent for locating an installed app | macOS: `/Applications` or `~/Applications`; Linux AppImage must be extracted and given by path (`APPIMAGE_EXTRACTION_REQUIRED`); `--app <path>` override | Same locating rules fit the devkit |
| 2026-12-02 | Doc | `.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-spec.md` l.354-593 (autobyteus-39 Round B, not merged: HEAD `9cd1281f13` not in `origin/personal`) | Overlap | Round B adds `autobyteus-app config`, which imports a new server export `openStandaloneApplicationConfiguration` in-process, and a devkit `standalone-application-target.ts` | Coordination at merge (Task says the teams sort it out) |
| 2026-12-02 | Web | [npm trusted publishers](https://docs.npmjs.com/trusted-publishers), [GitHub changelog 2025-07-31](https://github.blog/changelog/2025-07-31-npm-trusted-publishing-with-oidc-is-generally-available/) | Credential-free publishing | Trusted publishing (OIDC from GitHub Actions) needs the package configured on npm; community reports say the package must exist first, so a first publish needs a token or a login; needs npm ≥ 11.5.1 and `id-token: write` | First publish by a credential Ryan holds |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | Developer installs the packages named in the docs | `npm install @autobyteus/application-…` | E404; scope does not exist | `npm view`, registry org query | High (Measured) |
| BEH-002 | User | Developer creates a starter (`autobyteus-app create`) via `pnpm dlx`/`npx` | Fails: package not on npm | No outside starter possible | Docs l.49-56, npm | High (Read + Measured) |
| BEH-003 | User | `autobyteus-app pack` | Builds frontend/backend, copies resources, validates with the devkit validator and, when standalone is enabled, the server's standalone validator (in-process) | Needs server source and build | `package-assembler.ts` | High (Read) |
| BEH-004 | User | `autobyteus-app validate` | Devkit validator, then the server's standalone validator in-process when standalone is enabled or `--target standalone` | Same | `validate.ts` | High (Read) |
| BEH-005 | User | `autobyteus-app dev` (default host standalone) | Atomic pack, `startStandaloneApplicationHost` in-process, browser opens, watcher rebuilds and restarts | Same | `standalone-development-session.ts` | High (Read) |
| BEH-006 | User | `autobyteus-app dev --host studio` | Pack, import/reload through Studio GraphQL | Needs only a running AutoByteus | `studio-development-session.ts` | High (Read) |
| BEH-007 | User | `autobyteus-app start` | Validate existing build, start standalone host in-process | Needs server source | `start.ts` | High (Read) |
| BEH-008 | Operational | In-repo sample apps | `workspace:*` deps; server and packages built first; FW-012 second offline install for the bin | Works inside the repository | app `package.json`s, Task FW-012 | High (Read) |
| BEH-009 | Operational | Release owner publishes SDKs | No process | — | `RELEASE.md` | High (Read) |
| BEH-010 | Contract | Contract versions | Manifest `5`, frontend SDK `6`, backend definition `7`, backend bundle `1` in `@autobyteus/application-sdk-contracts` | Unchanged by this ticket | `manifests.ts`, `index.ts` l.41-43 | High (Read) |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `autobyteus-application-devkit/src/**` (2,412 lines) | CLI, packing, validation, dev sessions | Must lose its server dependency | Where the boundary to the engine sits (separate process) |
| `autobyteus-server-ts/src/index.ts` | Exports `startStandaloneApplicationHost`, `validateStandaloneApplicationPackage` (+ Studio, server start) from `dist/index.js` | Already the server's public entry, present in released installs since at least v1.5.14 | Whether to add a dedicated, versioned entry for the devkit (protocol, capabilities) |
| Desktop install layout | `resources/server/dist/index.js`; executable runs as Node with `ELECTRON_RUN_AS_NODE=1`; `process.resourcesPath` points at `resources` | The devkit can find and run the engine of any desktop install | Locating installs per OS; AppImage extraction on Linux |
| `@autobyteus/application-sdk-contracts` | Contract versions, types | Published as-is | Whether the contracts package should expose the version table |
| `autobyteus-application-devkit/templates/basic` | Starter | Version pins must match the published version | — |
| `.github/workflows/` | Release workflows on `v*` tags | A new publishing workflow must not fire on app tags | Separate tag prefix |
| `scripts/check-contract-dist.mjs`, TESTING.md "Build outputs" | Tracked `dist/` of the three stream contract packages | Not the application packages; no change expected | Confirm in design |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- npm package tarballs of the four packages (contents governed by each `files`).
- The generated importable package (`dist/importable-package/…`): unchanged.
- Docs: `docs/custom-application-development.md`, devkit README, template README; `RELEASE.md`.

### Structural Surfaces

- Devkit ↔ AutoByteus engine boundary (today in-process imports; must become a process boundary).
- Release process (new publishing workflow, credential).
- Existing structural surfaces that can support it: the server's `dist/index.js` exports; the desktop's run-as-node mode; `docs/isolated-app-instances.md` locating rules.

### Potential Structural Impacts To Investigate

- API or external-contract change: a devkit ↔ engine invocation contract (new).
- Persistence schema or invariant change: none expected (standalone data dirs unchanged).
- Security or privacy boundary change: publishing credential handling; the devkit executes the installed AutoByteus executable (local, user-chosen).
- Concurrency or lifecycle change: host becomes a child process (start, restart on rebuild, shutdown, orphan prevention).
- Deployment / ownership: new npm publishing; AGPL/Apache boundary kept.
- Confirmed: present (process boundary, publishing).

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| `gh release download v1.5.14 --pattern 'AutoByteus_personal_linux-arm64-1.5.14.AppImage'`; `--appimage-extract` | Get a released AutoByteus engine with no repository | Extracted; `resources/server/dist/index.js` present; 521 MB | Measured | A released install carries the engine | `/tmp/abx-probe/download/` (scratch, not kept) |
| `ELECTRON_RUN_AS_NODE=1 squashfs-root/autobyteus /tmp/abx-probe/scripts/host-runner.mjs <resources/server> validate <pkg> socratic-math-teacher` | The released engine checks a current (manifest 5) package from outside any checkout | Prints the exports; `validateStandaloneApplicationPackage` → `VALID` | Reproduced | The host's check can run in an installation's engine | probe script below |
| Same runner, `start` on port 18731 | The released engine hosts the package standalone | `READY http://127.0.0.1:18731`; `GET 200 <!doctype html>…`; `CLOSED`; exit 0 | Reproduced | `dev`/`start` can run in an installation's engine as a child process | `/tmp/abx-probe/start.log` |
| `ELECTRON_RUN_AS_NODE=1 <exe> where.mjs` | Locate the server from inside the engine | `process.resourcesPath` = the install's `resources` folder (extracted AppImage) | Measured | The runner can find the server from the executable alone | — |
| `ELECTRON_RUN_AS_NODE=1 ./AutoByteus…AppImage where.mjs` | Run the packed AppImage directly | Fails here: no FUSE in this container | Measured (environment limit) | Linux: extracted AppImage given by path (as `isolated-app` does) | — |
| `electron -e` (repo Electron 42.4.1) | Runtime of the desktop engine | Node 24.16.0, ABI 146 | Measured | The engine runs in Electron's Node, not the developer's Node | — |

- Temporary diagnostics: None in the repository. Probe files live only under `/tmp/abx-probe/` (scratch outside the worktree) and are not part of the package.
- Reproduction for implementation to start from: the probe runner (below) shows the shape of the engine-side runner.

```js
// /tmp/abx-probe/scripts/host-runner.mjs (probe; run with ELECTRON_RUN_AS_NODE=1 <AutoByteus executable>)
const [serverRoot, op, packageRoot, appId, dataDir, port] = process.argv.slice(2);
const server = await import(pathToFileURL(path.join(serverRoot, 'dist', 'index.js')).href);
// op 'validate' → server.validateStandaloneApplicationPackage({ packageRoot, localApplicationId: appId })
// op 'start'    → server.startStandaloneApplicationHost({ packageRoot, localApplicationId: appId, appDataDir: dataDir, host: '127.0.0.1', port, publicBaseUrl: null })
```

- Probe (Measured, SR-006, code review CR-003) — **Terminal close probe.** A real pseudo-terminal: Python `pty.fork()` runs `bash --norc -i`, which runs `node parent.mjs` as a foreground job; `parent.mjs` spawns `child.mjs` with `stdio: ['ignore','inherit','inherit','ipc']` (the controller/runner shape); after 2 s the pty master is closed (the terminal window closes). `child.mjs` has one idempotent close for IPC `stop`, SIGINT, SIGTERM, disconnect and (variant) SIGHUP, and writes a log line every 100 ms for 2 s while closing, as the host's `close()` logs. Events go to a file, not the terminal. System Node v22.23.5, scratch `/tmp/abx-sighup/` (`child.mjs`, `parent.mjs`, `pty-run.py`, `run.sh`). Results:
  - no SIGHUP handler (the IR-001 runner): parent and child die by the default action; no `closing` line (confirms CR-003);
  - SIGHUP handler only: `closing SIGHUP`, then `uncaught EIO: i/o error, write` on the first log line → the runner ends mid-close. A SIGHUP handler alone does not fix terminal close;
  - SIGHUP handler and `error` listeners on `process.stdout`/`process.stderr` (writes ignored) in the child: `closing SIGHUP`, 20 × `stdio error EIO`, `close() done`, `exit 0`; no process left;
  - the same plus a parent SIGHUP handler (IPC `stop`, wait for exit, 15 s force-kill) without guarded output: the parent dies (`exit 1`) on its own first write; with guarded output: `child exit 0`, then `parent exit 0`, no process left.
  - The parent received SIGHUP twice in one run (bash's forward and the hang-up): a `once` listener would leave the second to the default action.
- Read (SR-006): the host logs through `FanoutWritable`, which writes to `process.stdout` (`autobyteus-server-ts/src/logging/runtime-logger-bootstrap.ts` l.33-49, l.150-151); `start-standalone-application-host.ts` l.128 installs it. So the runner's own stdout error handling covers the host's log writes, with no server change.
- Read (SR-006): `waitForDevelopmentShutdown` (`development-process-lifetime.ts` l.31-51) listens with `process.once('SIGINT'|'SIGTERM')` and removes both on the first signal; shared by `start.ts` l.58, `standalone-development-session.ts` l.88 and `studio-development-session.ts` l.37. Node documentation (`process` signal events): on Windows, SIGHUP is emitted when the console window closes, and Windows ends the process about 10 seconds later.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (via Task, 2026-12-02) | One project per application; standalone or inside AutoByteus | Direct (relayed in the Task) | Outside-repository authoring must work | — |
| Ryan (via Task) | Owner actions only for org and credential; credential never exposed | Direct | Publishing designed around a credential only Ryan handles | — |
| autobyteus-36 designer | Lead Radar's own repository waits for this | Task | Must be usable end to end, incl. CI | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| npm registry, `@autobyteus` scope | npmjs.com | Scope unclaimed; an org must be created by Ryan; public scoped packages need `--access public` | registry query | Scope squatting until Ryan creates it |
| npm trusted publishing | docs.npmjs.com | OIDC from GitHub Actions; first publish needs an existing package (community reports) | web | Exact first-publish rule may have changed (stage publish) |
| AutoByteus desktop installs | v1.5.14+ | Carry the engine and expose it via run-as-node | probe | Windows/macOS install paths not tested here |
| Licensing | `LICENSING.md` | Devkit and SDKs Apache-2.0; server AGPL | doc | — |

## Persisted Data And State Facts

- Affected stored subject: the developer's standalone data dirs (`.autobyteus/dev/data`, `.autobyteus/standalone-data`), written by the host.
- Current readers/writers: the standalone host (server code). Unchanged by this ticket; the writer becomes the installation's engine instead of the repository's.
- Risk: a data dir migrated by a newer engine and then opened by an older one. Existing behavior of the server's migration runner applies; not changed here.
- Acceptable loss: dev data is disposable by nature; no migration needed.

## Product Design Request Context

- Product Design request in the current input: `Not stated` (no UI).

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `/home/autobyteus/data/projects/project_f34a9537-07d7-449a-b78f-16368f1aa619/tasks/project_task_6ef9c0a0-1066-48e8-8404-46ce288ff10e/context/ctx_4b8f19689bbb__framework-task-proposals-application-distribution.md` | autobyteus-36 Solution Designer | Task proposal (Task A) | Direction input | All | Read | Input, not requirements |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | `@autobyteus` npm scope is unclaimed | Someone else could take it | Ryan creates the org now (owner action) | Open |
| UNK-001 | Unknown | macOS and Windows desktop install paths and run-as-node behavior not run here (Linux arm64 container) | Default discovery on those OSes | Design: locator rules + unit tests; explicit path always works; DEC-006 | Open |
| UNK-002 | Unknown | Whether npm stage publish removes the token for a first publish | Ryan's part size | Design | Open |
| RSK-002 | Risk | autobyteus-39 Round B adds another in-process server import to the devkit | Whichever merges second must route it through the engine boundary | Coordination at merge | Open |
| RSK-003 | Risk | An application using newer contract features run with an older installed AutoByteus | Confusing failures | REQ-007 (clear compatibility message) | Open |

## Architecture Investigation Findings

- Authorities read (design gate, 2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`.
- DESIGN.md rule 9 (l.74-118): no compatibility between software versions; exceptions only for the node-update contracts (C1-C4) and the extension contract. A published devkit running an installed engine is a cross-version boundary → DEC-007 (Needs user).
- Probe (Measured): in Node mode, `process.resourcesPath` + `app.asar/package.json` gives the installation's AutoByteus version (`1.5.14`, Node 24.19.0). Script `/tmp/abx-probe/scripts/appver.mjs`.
- Probe (Reproduced): v1.5.14's engine refuses a package whose manifest has `configurationFields` with `Application manifest contains unsupported key 'configurationFields'.` (manifest version stayed `5` when the field was added in v1.5.15-beta.5).
- Read: `git diff v1.5.14 origin/personal` shows no change to `autobyteus-server-ts/src/index.ts` or the host config input since v1.5.14.
- Probe (Measured, SR-004): prototype runner `stop-child.mjs` with one idempotent close for IPC `stop`, SIGINT, SIGTERM, disconnect, run by the released v1.5.14 executable under `ELECTRON_RUN_AS_NODE=1` from a Node parent (`stop-parent.mjs`, IPC stdio, not detached). (1) IPC stop: `closing (ipc stop)` → `host close() ran` → `closed` → exit 0. (2) `setsid` parent, then `kill -INT -- -<pgid>` (what a terminal Ctrl-C does): parent `stop (SIGINT)` sends IPC stop; child `closing (SIGINT)` → close ran once → `closed` → exit 0; no process left. Windows not run (DEC-006); its graceful stop uses only the IPC path.
- Read (review evidence, ARCH-REV-001): `server-process-shutdown.ts` l.8 (`SERVER_SHUTDOWN_TIMEOUT_MS = 10_000`), l.45 (SIGINT, SIGTERM, IPC request); `managedBackendShutdownClient.ts` l.50; `codex-app-server-client.ts` l.106 (Codex app-server detached); GitHub: `workflow_dispatch` needs the workflow on the default branch (`personal`).
- Observed in the probe: the engine writes its own logs to stdout (`AgentFactory (Singleton) initialized.`), so runner events need a separate channel.
- Read: host input `{packageRoot, localApplicationId, appDataDir, host?, port?, publicBaseUrl?}` (`standalone-application-host-config.ts` l.12-19); handle `{config, applicationId, url, close}` (`start-standalone-application-host.ts` l.86-91).


## Requirement Implications

- Publishing the four packages is necessary but not sufficient: the devkit must first stop depending on the server.
- Shipping the engine with the devkit is unreasonable (size, per-platform native modules, AGPL in an Apache package); every AutoByteus installation already carries it, and the probe shows a released install can validate and host a package from outside any checkout.
- `pack` does not need the engine if its host-only check moves to `validate`; `dev --host studio` already needs only a running AutoByteus.
- The npm scope is unclaimed: Ryan's first owner action is urgent.

## Notes For Architecture Design

- Map SCN-001..SCN-007 to the devkit ↔ engine process boundary.
- Verify: engine invocation shape (runner shipped in the devkit importing the install's `dist/index.js`, vs. a new dedicated entry in the server); child lifecycle (restart on rebuild, Ctrl-C, orphan prevention); in-repo engine resolution; compatibility detection for older installs; Windows/macOS install paths; publishing workflow (tag prefix, dry-run mode, provenance, credential); template/docs.
