# Design Spec — Build an application outside the AutoByteus repository (autobyteus-45)

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements baseline / revision, who approved, and approval reference: requirements at SR-003. REQ-001..REQ-012 and the SR-003 refinements (REQ-003, REQ-007, DEC-008) approved by the Solution Designer within the direction, Ryan informed; REQ-013 / DEC-007 approved by Ryan, 2026-12-02 (his words in requirements-doc.md, Document Status).
- Behavior-defining supplements: none
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for it); the data contract was shown to Ryan first and DEC-007 decided by him
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/investigation-notes.md`
- Authorities read (design reading gate, 2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `GLOSSARY.md` (checked: no "engine"/"installation" term in the Applications sections; "Managed Linux desktop installation" exists)
- Project design-principle conflicts or discrepancies: DESIGN.md rule 9 forbade the cross-version devkit ↔ engine boundary. Resolved by Ryan (DEC-007): this ticket adds the third exception to rule 9 (written in the worktree's `DESIGN.md`, committed with the ticket).

## Current-State Read

- The devkit calls the AutoByteus server in-process through four imports of `autobyteus-server-ts` (`validate.ts` l.7, `start.ts` l.2, `package-assembler.ts` l.12, `standalone-development-session.ts` l.2-5): `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost`, both exported from the server's main entry (`autobyteus-server-ts/src/index.ts` l.8-17).
- The server is unpublishable as a devkit dependency (private, AGPL, 0.5–1.1 GB packaged, per-runtime native modules; investigation notes, source log).
- Every desktop installation carries the server at `resources/server` and starts it with its own executable in Node mode (`macOSServerManager.ts` l.24-59, `serverRuntimeEnv.ts` l.137).
- Studio mode already crosses a process boundary (HTTP GraphQL; `studio-application-client.ts`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: about 25 files across the devkit (a new engine area of four files, five changed commands/sessions, package metadata, tests), the three other packages' metadata, two in-repo sample apps' scripts, two new release scripts, one new release workflow, and five documents (docs guide, two READMEs, RELEASE.md, DESIGN.md/GLOSSARY.md). Two subsystems (devkit runtime, release process).
- Architectural risk: `High`
- Risk rationale: a new process boundary replacing in-process calls (lifecycle, orphan prevention); a new cross-version contract (DESIGN.md rule 9 exception); a new publishing workflow that handles a registry credential and publishes irreversibly; Windows/macOS install discovery not runnable here (DEC-006).
- Escalation trigger: the engine entry needs any change in the server (it must not, R2); the runner cannot run under an installation's Node mode on macOS/Windows; the workflow needs the credential outside the protected environment; any change to the application package format.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Engine probe, validate | investigation notes, Runtime findings (`/tmp/abx-probe/scripts/host-runner.mjs`, v1.5.14 arm64 extracted AppImage) | Released engine validated a manifest-5 package from outside any checkout | Engine Entry contract (R2) | macOS/Windows not run here |
| Engine probe, host | same, `start.log` | `READY http://127.0.0.1:18731`, `GET 200`, `CLOSED` | R2 `startStandaloneApplicationHost` usable from a released install | Restart as a child process not yet run |
| Version probe | `/tmp/abx-probe/scripts/appver.mjs` under `ELECTRON_RUN_AS_NODE=1` | `process.resourcesPath` set; `<resources>/app.asar/package.json` → `{"name":"autobyteus","version":"1.5.14"}`; Node 24.19.0 | AutoByteus version read inside the engine | macOS/Windows asar path same by Electron convention, not run here |
| Older-engine probe | manifest with `"configurationFields": []` on v1.5.14 | `Standalone application 'socratic-math-teacher' is invalid: Application manifest contains unsupported key 'configurationFields'.` | Old engines refuse newer packages with a clear manifest message; the devkit adds the version notice (REQ-007) | — |
| Engine entry stability | `git diff v1.5.14 origin/personal -- autobyteus-server-ts/src/index.ts …/standalone-application-host-config.ts` | No change since v1.5.14 | Freezing the existing exports breaks nothing | — |
| Host input type | `standalone-application-host-config.ts` l.12-19; handle l.86-91 of `start-standalone-application-host.ts` | Input `{packageRoot, localApplicationId, appDataDir, host?, port?, publicBaseUrl?}`; handle `{config, applicationId, url, close}` | R2 fields | — |

## Intended Change

The devkit stops importing the server. A small runner, shipped inside the devkit, runs in the engine of an AutoByteus installation (a separate process) and calls the installation's existing engine entry. `pack` needs no engine. The four packages are published to npm through a GitHub Actions workflow with a dry run, and the docs and starter show the outside-project path.

## Change Scope (Mandatory)

- In scope: UC-001..UC-007. The devkit's engine boundary (new `src/engine/`), its commands and sessions that used the server in-process, the four packages' publish metadata, the in-repo samples' scripts, the SDK release scripts and workflow, and the docs (`docs/custom-application-development.md`, devkit and starter READMEs, `RELEASE.md`, `DESIGN.md` rule 9, `GLOSSARY.md`, `TESTING.md` lines on the devkit build order).
- Derived consumers: the server's exported entry (R2) gains a second kind of consumer (published devkits); its current consumers (none other than the devkit) are unchanged. The package format and its validators are unchanged.
- Deliberately left alone: the AutoByteus server (no change; R2 already exists), the desktop and Docker builds, the `v*` release workflows, Studio mode, the application package format and contract versions, autobyteus-39's `config` command (RSK-002), FW-012 (FU-001), managed Linux discovery (FU-002).
- Follow-ups: FU-001, FU-002.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Production Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002 | Contract / User | REQ-001, REQ-008, REQ-010 / AC-001, AC-011 | `npx -p @autobyteus/application-devkit autobyteus-app create`; `npm install` | Not on npm | Published, one version, no `workspace:` or server dependency | DS-005 (publish), then npm |
| BEH-003 | User | REQ-004 / AC-002 | `autobyteus-app pack` | In-process server check (`package-assembler.ts` l.98-103) | No engine; devkit checks only | DS-004 |
| BEH-004 | User | REQ-003, REQ-005, REQ-007, REQ-013 / AC-003, AC-004, AC-007 | `autobyteus-app validate` | In-process server check (`validate.ts` l.28-33) | Same checks; engine check in the installation's engine | DS-001 |
| BEH-005, BEH-007 | User | REQ-006 / AC-005 | `autobyteus-app dev`, `start` | In-process host | Host in the engine process; restart per rebuild; clean stop | DS-002, DS-003, DS-006 |
| BEH-006 | User | REQ-006 / AC-006 | `dev --host studio` | HTTP to Studio | Unchanged | unchanged |
| BEH-008 | Operational | REQ-011 / AC-008 | in-repo `pnpm validate/dev/start` | workspace server in-process | `--autobyteus ../../autobyteus-server-ts` (server folder, developer's Node) | DS-001..DS-003 with `serverFolder` |
| BEH-009, BEH-010 | Operational / Contract | REQ-008, REQ-009, REQ-012 / AC-009, AC-011 | tag `application-sdk-vX.Y.Z` or dry-run dispatch | none | Workflow publishes verified tarballs | DS-005 |
| BEH-011 | User | REQ-007 / AC-007 | any engine command | none | "Using AutoByteus …" line; refusal below the minimum | DS-001..DS-003 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (feature plus a boundary refactor in the devkit)
- Current design issue found: `Yes`
- Structural triggers that fire:
  - Data contract (17): R1–R4; designed and validated first (above).
  - Backward dependency / Ownership (9, 3): a published tool depends on an unpublishable server at build and run time. Response: a process boundary; the devkit depends only on R2, at run time, in another process.
  - Capability-area reuse (4): process lifetime and shutdown already have an owner (`development-process-lifetime.ts`); the engine process reuses `closeWithinTimeout` and `waitForDevelopmentShutdown`. Atomic pack, watch and browser session are reused unchanged.
  - Repeated coordination (13): engine use is needed by `validate`, `start` and `dev`; one owner (`autobyteus-engine-process.ts`) drives every runner lifecycle and the minimum check, so no command repeats spawn/stop logic.
  - Empty indirection (13): checked for the engine process owner: it owns a real I/O boundary (child process, IPC, lifecycle, refusal policy); not empty. No interface/port is added for it (one implementation; tests use a fake server folder at the real process boundary instead of a port).
  - Several kinds or forms (1): the engine location has kinds (macOS app bundle, Windows install folder, extracted Linux AppImage folder, an executable path, a built server folder, a packed `.AppImage` refused). Each is a row in the location rules and a unit test.
  - Behavior by absence (13): no installation found is an explicit refusal with its own message, never a silent skip of the engine check. `--target package` is an explicit choice, not a fallback.
  - Vocabulary drift (15): new words "AutoByteus installation" and "engine"; added to GLOSSARY (Applications) in this change.
  - Hidden dependency (16): none added; commands pass the location and inputs explicitly.
- Deliberate deviations: none.
- Root cause classification: `Boundary Or Ownership Issue` (the devkit reached into the server's code in-process, which ties a public tool to an unpublishable package).
- Refactor needed now: `Yes`
- Evidence: four server imports (investigation notes); server package facts; probes.
- Design response: move every engine use behind one devkit owner talking to a runner in the engine process; remove the server dependency.
- Refactor rationale: without it nothing can be published (REQ-001).
- Intentional deferrals and residual risk: FU-001, FU-002; RSK-002 (autobyteus-39 `config` will also need to run through the engine process when both land).

## Terminology

- **AutoByteus installation:** a place on the developer's machine that carries a built AutoByteus server the devkit can run: a desktop install (macOS `.app`, Windows install folder, extracted Linux AppImage) or a built server folder (a repository checkout's `autobyteus-server-ts`).
- **Engine:** the AutoByteus server code of an installation as the devkit runs it, in a separate process, through the engine entry (R2).
- **Engine entry:** R2; the cross-version part (DESIGN.md rule 9, third exception).
- **Runner:** the devkit's script that runs inside the engine process (R3 in, R4 out).
- **Minimum AutoByteus version:** per devkit version (DEC-008).

## Data Contract

- Contract location: this section; the cross-version part (R2) is also named in DESIGN.md rule 9, third exception.
- Shown to the user: the Solution Designer's message to Ryan, 2026-12-02 (DEC-007). Answer: Ryan approved (a), 2026-12-02, with the condition recorded in REQ-013.

Four shapes cross a boundary. Only **R2** crosses between separately released software (the npm devkit and the installed AutoByteus); R1, R3 and R4 stay inside one devkit version.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| R1 Engine location | In memory, devkit command → runner launcher | `executable` | Program that runs the engine: an installation's app executable (run in Node mode), or the developer's Node for a repository checkout | Devkit engine locator | Runner launcher (spawns it) |
| | | `serverRoot` | Folder containing the engine's `dist/index.js` (`<resources>/server`, or `<repo>/autobyteus-server-ts`) | Engine locator | Runner (imports it) |
| | | `source` | `option`, `environment`, `repository` or `installed`: how it was found | Engine locator | Devkit (the "using AutoByteus …" line) |
| R2 Engine entry (**cross-version**) | Installed AutoByteus ↔ devkit runner, in the engine's process | `<serverRoot>/dist/index.js` export `validateStandaloneApplicationPackage(input)` | Run the engine's standalone package check; resolves when valid, rejects with an `Error` whose `message` is the diagnostic | AutoByteus server | Runner |
| | | input `packageRoot`, `localApplicationId` | The importable package root and the application's local id | Runner | Engine |
| | | export `startStandaloneApplicationHost(input)` → `{ url, close() }` | Start the standalone host; `url` is where it serves; `close()` stops it | AutoByteus server | Runner |
| | | input `packageRoot`, `localApplicationId`, `appDataDir`, `host?`, `port?`, `publicBaseUrl?` | As today's in-process call (`standalone-development-session.ts` l.55-62) | Runner | Engine |
| | | `<resources>/app.asar/package.json` `version` (installations), found via `process.resourcesPath` in Node mode | The installation's AutoByteus version | Desktop build | Runner |
| | | `ELECTRON_RUN_AS_NODE=1` | Runs the installation's executable as Node (how the desktop starts its own server) | Runner launcher | Installation executable |
| R3 Runner request | Devkit process → runner process (spawn argument) | `operation` | `validate` or `host` | Devkit command | Runner |
| | | `engineKind` | `installation` (read the AutoByteus version from the asar) or `serverFolder` (no version) | Engine locator | Runner |
| | | `serverRoot`, `packageRoot`, `localApplicationId`, `appDataDir` (host), `host`, `port`, `publicBaseUrl` (host) | Passed through to R2 | Devkit command | Runner |
| R4 Runner events | Runner → devkit over the Node IPC channel of the spawned process (`stdio: ['ignore','inherit','inherit','ipc']`), separate from the engine's own stdout/stderr logs, which pass through to the terminal as today | `engine {autobyteusVersion}` | Which AutoByteus runs the work | Runner | Devkit (prints it; compares with the devkit's minimum, REQ-007) |
| | | `valid` | The engine check passed | Runner | `validate` |
| | | `ready {url}` | The host serves at `url` | Runner | `dev` (prints, opens browser), `start` |
| | | `failed {message}` | The engine refused or failed; `message` is the engine's text | Runner | Devkit (prints; exit 1) |
| R3b Proceed | Devkit → runner (IPC) | `{"command":"proceed"}` | The devkit accepted the installation (minimum check passed); the runner may import the engine entry | Engine process | Runner |
| | | stop: the devkit sends SIGTERM (or the runner's parent goes away); the runner calls `close()` and exits | Clean host stop, no orphan | Devkit / OS | Runner |

- Identities and relationships: one runner process per operation; one host per runner; the host's identity is the package root + local application id, as today.
- Invariants and lifecycle: `validate`: spawn → `engine` → `valid` | `failed` → exit. `host`: spawn → `engine` → `ready` → (SIGTERM) → close → exit; `dev` repeats the cycle after each rebuild. A runner never outlives its devkit command.
- Examples:
  - R3 `validate`: `{"operation":"validate","serverRoot":"/Applications/AutoByteus.app/Contents/Resources/server","packageRoot":"/work/lead-radar/dist/importable-package","localApplicationId":"lead-radar"}`
  - R3 `host`: `{"operation":"host","serverRoot":"…/resources/server","packageRoot":"/work/lead-radar/.autobyteus/dev/package","localApplicationId":"lead-radar","appDataDir":"/work/lead-radar/.autobyteus/dev/data","host":"127.0.0.1","port":5174,"publicBaseUrl":null}`
  - R4: `{"event":"engine","autobyteusVersion":"1.5.14"}` · `{"event":"ready","url":"http://127.0.0.1:5174"}` · `{"event":"failed","message":"Standalone application 'lead-radar' is invalid: Application manifest contains unsupported key 'configurationFields'."}`

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-003 / SCN-003 | validate a valid package on a released install | R1, R3, R2 validate | R4 `engine`, `valid` | Yes (probe: `VALID`) |
| UC-003 / SCN-003 | older engine, package uses a newer field | R2 validate | R4 `failed` with the engine's message; devkit adds the version line | Yes (probe: `unsupported key 'configurationFields'`) |
| UC-004 / SCN-004 | host start, page served, stop | R2 start/close | R4 `ready` | Yes (probe: `READY`, `GET 200`, `CLOSED`) |
| UC-004 / SCN-004 | which AutoByteus runs it | `process.resourcesPath` → asar version | R4 `engine` | Yes (probe: `1.5.14`) |
| UC-003/UC-004 | no installation found | R1 locator fails before any spawn | message, exit 1 | Yes (no R2 needed) |
| UC-006 / SCN-006 | in-repo app | R1 `serverFolder` from `--autobyteus ../../autobyteus-server-ts` (developer's Node) | as above, `autobyteusVersion: null` | Yes by construction (same exports, same Node the in-process call used); run in implementation |
| UC-004 / QR-003 | devkit killed outright | IPC disconnect | runner closes the host and exits | Yes (probe: parent `kill -9` → child printed "parent gone", exited) |
| UC-003/UC-004 | installation older than the devkit's minimum | R4 `engine` version vs minimum | refusal before R2 is called | Yes (version read probe; refusal is devkit logic) |

- Checks run against real dependencies: the four probes above, on the released v1.5.14 Linux arm64 desktop (read-only copies of built sample packages; scratch under `/tmp/abx-probe/`).
- Contract changes the validation caused: added the version read (R2 asar `version`); events moved off stdout onto the IPC channel (the engine writes its own logs to stdout; IPC measured working in Node mode, including disconnect on parent death); `engineKind` added to R3 (a server folder has no asar).

## Legacy Removal Policy (Mandatory)

- Obsolete paths in this scope: every in-process import of `autobyteus-server-ts` in the devkit; the server dependency in the devkit's `package.json`; the engine check inside `pack`.
- Compatibility wrappers, dual paths or fallbacks kept: `None`. No in-process mode remains; the repository case uses the same process path with a server folder.

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. The standalone data dirs (`.autobyteus/dev/data`, `.autobyteus/standalone-data`) keep their location and are written by the same server code (now in the installation's engine). No stored shape changes.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-004, BEH-011 | `autobyteus-app validate` | exit code + diagnostics | `commands/validate.ts` | Engine check from outside the repository |
| DS-002 | Primary End-to-End | BEH-005, BEH-011 | `autobyteus-app dev` | app served, rebuilt, stopped | `standalone-development-session.ts` | Main developer loop |
| DS-003 | Primary End-to-End | BEH-007 | `autobyteus-app start` | app served until stop | `commands/start.ts` | Run a build |
| DS-004 | Primary End-to-End | BEH-003 | `autobyteus-app pack` | `dist/importable-package` | `package-assembler.ts` | Engine-free build |
| DS-005 | Primary End-to-End | BEH-001, BEH-009 | release owner tags `application-sdk-vX.Y.Z` | packages on npm | `release-application-sdk.yml` | Publishing |
| DS-006 | Bounded Local | BEH-004, BEH-005, BEH-007 | runner start | runner exit | runner | Engine-side lifecycle |
| DS-007 | Return-Event | BEH-004, BEH-005, BEH-011 | runner event | devkit reaction | `autobyteus-engine-process.ts` | `engine`/`valid`/`ready`/`failed` |

## Primary Execution Spine(s)

- DS-001: `validate command → devkit package validator → engine locator → engine process (spawn, minimum check) → runner → engine entry validateStandaloneApplicationPackage → event valid/failed → exit code`
- DS-002: `dev command → standalone development session → atomic pack → engine process startHost → runner → engine entry startStandaloneApplicationHost → event ready → browser session`; on change: `watcher → session → atomic pack → host.stop → engine process startHost → … → browser reload`; on Ctrl-C: `process lifetime → session close → host.stop → runner close → exit`
- DS-003: `start command → devkit package validator → engine locator → engine process startHost → … → ready → process lifetime waits → host.stop`
- DS-004: `pack command → package assembler → frontend/backend builders + resource copier → devkit package validator → atomic publication`
- DS-005: `application-sdk:version script (versions + minimum) → commit → tag → workflow verify job (install → build → tests → application-sdk:verify → pack → leak check → empty-folder install smoke) → publish job (environment npm-publish) → npm publish ×4 with provenance → registry`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The command runs the devkit's own checks; when the engine check applies it finds the installation, starts a runner in it, and turns its event into the result | package, installation, runner | validate command | location rules, minimum check |
| DS-002 | The session packs, asks the engine process for a host, prints the URL and opens the browser; each change repacks and replaces the host; stop closes it | package, host | development session | watch, browser, process lifetime |
| DS-003 | Like DS-002 without watching | host | start command | process lifetime |
| DS-004 | Pack builds and checks with the devkit only | package | assembler | — |
| DS-005 | A tag publishes the exact tarballs the verify job built and checked | SDK version, tarballs | workflow | version/minimum check, leak check, smoke |
| DS-006 | The runner reads the request, reports the version, imports the entry, calls it, reports, and on SIGTERM or lost IPC closes the host and exits | request, entry, host | runner | — |

## Spine Actors / Main-Line Nodes

Commands (`validate`, `start`, `dev`→session, `pack`), engine locator, engine process, runner, engine entry (R2, in AutoByteus), release workflow.

## Ownership Map

- **Commands / session:** user-facing sequencing, flags, messages, exit codes (as today).
- **Engine locator** (`autobyteus-installation.ts`): the location rules (REQ-003) and their refusal messages; returns R1.
- **Engine process** (`autobyteus-engine-process.ts`): the runner child's lifecycle (spawn in Node mode with IPC, events, stop with timeout and kill, stderr/stdout pass-through), the minimum check (REQ-007), and turning `failed` into an error. Public API: `validateWithEngine(location, input)`, `startEngineHost(location, input) → EngineHost { url, autobyteusVersion, stop() }`.
- **Runner** (`autobyteus-engine-runner.ts`): R3 → R2 → R4 inside the engine; owns closing the host on SIGTERM/disconnect. Imports only Node built-ins and the engine entry.
- **Minimum version** (`minimum-autobyteus-version.ts`): the constant written by the release script; the comparison lives in the engine process.
- **Release script** (`scripts/application-sdk/application-sdk-release.mjs`): sets the shared version, template ranges and the minimum; verifies them for a tag.
- **Packed-package check** (`scripts/application-sdk/verify-packed-packages.mjs`): packs the four, rejects `workspace:` or `autobyteus-server-ts` in packed manifests, installs them in an empty temp folder, creates a starter, runs `pack` and `validate --target package`.
- **Workflow** (`release-application-sdk.yml`): orders verify and publish; the publish job is the only place the credential exists.

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `cli.ts` | commands | CLI dispatch (as today) | engine logic |

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `import … from 'autobyteus-server-ts'` in `validate.ts` l.7, `start.ts` l.2, `package-assembler.ts` l.12, `standalone-development-session.ts` l.2-5 | Engine runs in another process | `autobyteus-engine-process.ts` | — |
| Standalone check in `package-assembler.ts` l.98-103 | REQ-004 | `validate` (DS-001) | — |
| `"autobyteus-server-ts": "workspace:*"` in devkit `package.json` | No import left | — | lockfile updated |
| Docs sentence "Publishing/release automation for those packages may still be handled separately" | Process exists | RELEASE.md section | — |

## Return Or Event Spine(s)

DS-007: `runner → IPC message (R4) → engine process → (engine: print + minimum check; valid/ready: resolve; failed: reject with the engine's message) → command`.

## Bounded Local / Internal Spines

- Parent owner: runner. `parse R3 → (installation: read asar version) → send engine → (refused? the devkit kills it) → import <serverRoot>/dist/index.js → call validate | start → send valid | ready | failed → (host) wait for SIGTERM or IPC disconnect → close() within timeout → exit`.
- Why: it is the only code running in the engine; its lifecycle guarantees QR-003.
- Ordering note: the devkit performs the minimum check on the `engine` event and kills the runner before the runner imports the entry when the installation is too old; the runner waits for a `proceed` message before importing. (R3/R4 addition: devkit → runner `{"command":"proceed"}`.) This keeps the refusal ahead of any engine work.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Location rules | DS-001..DS-003 | commands | R1 | REQ-003 | Copies per command |
| Minimum check | DS-001..DS-003 | engine process | REQ-007 | refuse old installations | Each command decides differently |
| Process lifetime (existing) | DS-002, DS-003 | session/start | signals, timeouts | QR-003 | — |

## Ownership Boundaries

The engine process is the only devkit owner that spawns or talks to the runner; commands never spawn it. The runner is the only devkit code that imports the engine entry. The engine entry is AutoByteus's; the devkit never imports any other server path.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| Engine process (`validateWithEngine`, `startEngineHost`) | spawn, IPC, minimum check, stop/kill | validate, start, dev session (and later autobyteus-39 `config`) | a command spawning the runner or reading R4 itself | add an operation to the engine process |
| Engine entry (R2) | all server internals | runner only | importing any other server module path | an optional field on R2 (DESIGN.md rule 9) |

## Dependency Rules

- Devkit → Node built-ins, its npm dependencies, `@autobyteus/application-sdk-contracts`. Forbidden: any import of `autobyteus-server-ts` or any path inside an installation except, at run time in the runner, `<serverRoot>/dist/index.js`.
- Commands → engine locator, engine process. Engine process → runner (by path, `dist/engine/autobyteus-engine-runner.js`).
- Collaborators are passed as arguments (location and inputs); no process-wide bindings added.
- Release scripts and workflow depend on the four packages' files and git tags only.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `resolveAutoByteusInstallation({ explicitPath, environment, platform, homeDirectory })` → R1 | installation | REQ-003 | a path or none | throws `AutoByteusInstallationNotFoundError` with fix text |
| `validateWithEngine(location, { packageRoot, localApplicationId })` | engine check | DS-001 | package root + local id | resolves or throws with the engine's message |
| `startEngineHost(location, { packageRoot, localApplicationId, appDataDir, host, port, publicBaseUrl })` → `EngineHost` | host | DS-002/003 | as R2 | `stop()` idempotent |
| CLI `--autobyteus <path>` on `validate`, `dev`, `start`; env `AUTOBYTEUS_INSTALLATION` | installation | REQ-003 | path | `dev --host studio` ignores it |

Each addition owns a real boundary (filesystem rules, a child process); no forwarding-only layer.

## Interface Boundary Check

| Interface | Singular | Explicit Identity | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| location resolver | Yes | Yes | Low (kinds decided by rules table) | — |
| validateWithEngine / startEngineHost | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| installation | `AutoByteusInstallation` (R1 type) | Yes | Yes (GLOSSARY addition) | "Managed Linux desktop installation" is one kind of it | GLOSSARY entry says so |
| engine | `engine` in file and function names | Yes | Yes (GLOSSARY addition) | "workflow engine" in GLOSSARY l.284 is unrelated prose | Entry scoped to Applications |
| runner | `autobyteus-engine-runner` | Yes | Yes | — | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Capability | Decision | Why |
| --- | --- | --- | --- |
| Signals, shutdown timeout | `development-process-lifetime.ts` | Reuse | Same lifetime rules |
| Pack, watch, browser | `atomic-application-pack.ts`, `application-project-watch.ts`, `development-browser-session.ts` | Reuse unchanged | — |
| Finding an installed app | `isolated-app` launcher (repository script, AGPL, not published) | Create new (same rules) | The devkit is Apache and published; it cannot import repository scripts |
| Semver comparison | `semver` npm package | Reuse (new dependency) | Beta versions need prerelease ordering |
| Release workflows | `release-*.yml` patterns (`pnpm/action-setup@v4`, `setup-node@v4` Node 22) | Reuse patterns, new file | Different trigger and credential |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| devkit `src/engine/` | locator, engine process, runner, minimum constant | DS-001..DS-003, DS-006, DS-007 | Create New |
| devkit commands/development/package | sequencing (modified) | DS-001..DS-004 | Extend |
| `scripts/application-sdk/` | version, verify, packed-package check | DS-005 | Create New |
| `.github/workflows/` | publishing | DS-005 | Extend |

## Final File Responsibility Mapping

| File | Kind | Concern |
| --- | --- | --- |
| `autobyteus-application-devkit/src/engine/autobyteus-installation.ts` (new) | Add | R1 type and location rules: option → env → standard locations (`/Applications/AutoByteus.app`, `~/Applications/AutoByteus.app`, `%LOCALAPPDATA%\Programs\AutoByteus\AutoByteus.exe` per electron-builder's per-user NSIS default; `productName: 'AutoByteus'`, `perMachine: false` in `autobyteus-web/build/scripts/build.ts` l.224, 273); path kinds (`.app` → `Contents/MacOS/AutoByteus` + `Contents/Resources/server`; folder with `AutoByteus.exe` or `autobyteus` + `resources/server`; an executable path; a folder whose `package.json` name is `autobyteus-server-ts` with `dist/index.js` → server folder run by `process.execPath`; a `*.AppImage` file → refusal "extract it first: <file> --appimage-extract, then pass squashfs-root"; server folder without `dist` → "build the server first") |
| `…/src/engine/autobyteus-engine-process.ts` (new) | Add | spawn (installation: `ELECTRON_RUN_AS_NODE=1`, executable; server folder: `process.execPath`), IPC events, `proceed` after the minimum check, prints `Using AutoByteus <version> at <path>` (or `Using the AutoByteus server at <path>`), `validateWithEngine`, `startEngineHost`, stop (SIGTERM → `closeWithinTimeout` → SIGKILL) |
| `…/src/engine/autobyteus-engine-runner.ts` (new) | Add | runner (DS-006); Node built-ins only |
| `…/src/engine/minimum-autobyteus-version.ts` (new) | Add | `MINIMUM_AUTOBYTEUS_VERSION` (written by the release script) |
| `…/src/commands/validate.ts` | Modify | engine via engine process; `--target package` engine-free; `--autobyteus` |
| `…/src/commands/start.ts` | Modify | `startEngineHost`; `--autobyteus` |
| `…/src/commands/dev.ts` | Modify | pass `--autobyteus` to the standalone session |
| `…/src/development/standalone-development-session.ts` | Modify | `startEngineHost` / `stop` instead of the in-process handle |
| `…/src/package/package-assembler.ts` | Modify | remove the standalone check |
| `…/src/cli.ts` | Modify | help text: `--autobyteus <path>` on validate/dev/start; `AUTOBYTEUS_INSTALLATION` |
| `…/package.json` | Modify | drop server dep; add `semver`, `@types/semver`; `repository` (with `directory`), `homepage`, `publishConfig.access: public`, `engines.node: >=22` |
| `…/tests/` | Add/Modify | location rules per kind/OS (temp folders, injected platform/home), runner protocol against a fake server folder (`dist/index.js` exporting stub functions: a real process boundary), minimum refusal, stop/no-orphan, `--target package` without installation |
| `…/README.md`, `…/templates/basic/README.md` | Modify | outside-project path (REQ-010) |
| `autobyteus-application-{sdk-contracts,frontend-sdk,backend-sdk}/package.json` | Modify | `repository` (with `directory`), `homepage`, `publishConfig.access: public`, `engines.node` (provenance needs `repository.url` to match the GitHub repository) |
| `applications/brief-studio/package.json`, `applications/socratic-math-teacher/package.json` | Modify | `--autobyteus ../../autobyteus-server-ts` on `validate`, `dev`, `start` |
| `scripts/application-sdk/application-sdk-release.mjs` (new) | Add | `version <X.Y.Z>`: four versions, template ranges (`^X.Y.Z`), minimum = earliest `v*` tag (ancestor of HEAD) from which `autobyteus-application-{sdk-contracts,frontend-sdk,backend-sdk}/src` are unchanged; `verify [--tag application-sdk-vX.Y.Z]`: the same values hold (minimum recomputed and equal; tag version equal) |
| `scripts/application-sdk/verify-packed-packages.mjs` (new) | Add | packed-package check (Ownership Map) |
| root `package.json` | Modify | scripts `application-sdk:version`, `application-sdk:verify`, `application-sdk:verify-packed` |
| `.github/workflows/release-application-sdk.yml` (new) | Add | DS-005 (below) |
| `docs/custom-application-development.md` | Modify | REQ-010 sections: install and versions with the compatibility table, prerequisites, create, pack, validate, dev (standalone, Studio), start, choosing the AutoByteus installation, CI recipe (Linux x64: download the release AppImage, `--appimage-extract`, `validate --autobyteus squashfs-root`), import |
| `RELEASE.md` | Modify | new section "Application SDK packages (npm)" (below) |
| `DESIGN.md` | Modify (done by the Solution Designer) | rule 9 third exception |
| `GLOSSARY.md` | Modify | Applications: "AutoByteus installation", "Engine (devkit)" |
| `TESTING.md` | Modify (API/E2E owns the rules) | the devkit no longer needs the server built first; the packed-package check command |
| `pnpm-lock.yaml` | Modify | dependency changes |

### Publishing workflow (`release-application-sdk.yml`)

- Triggers: push tag `application-sdk-v*`; `workflow_dispatch` with `dry_run` (boolean, default `true`). Never `v*`. Own concurrency group.
- Job `verify` (ubuntu-latest, `contents: read`): checkout with tags (`fetch-depth: 0`); pnpm 10 + Node 22; `pnpm install --frozen-lockfile`; build the four in order (contracts → frontend, backend → devkit) with their own build scripts; run their tests; `pnpm application-sdk:verify` (with `--tag` on a tag push); `pnpm application-sdk:verify-packed` (keeps the four tarballs); `npm publish --dry-run` on each tarball; upload the tarballs as the run's artifact. Starts from `pnpm install` alone (DESIGN.md rule 12).
- Job `publish` (needs `verify`; only on a tag push): `environment: npm-publish`; `permissions: { contents: read, id-token: write }`; Node 22 with `registry-url: https://registry.npmjs.org`; npm ≥ 11.5.1; download the verified tarballs; for each in dependency order: skip when `npm view <name>@<version>` exists (rerun-safe), else `npm publish <tarball> --access public --provenance` with `NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}`. No step prints the token; no other job sees it.

### RELEASE.md section (content)

- Versioning: one shared semver version for the four; a contract version change, or a break of the engine entry, is a breaking change (a new major, or minor while `0.x`); the compatibility table (SDK version → manifest, frontend SDK, backend definition, backend bundle versions → minimum AutoByteus) lives in `docs/custom-application-development.md`.
- When: the release owner decides; independent of `v*` releases. The minimum AutoByteus version must be an existing `v*` release, so SDK changes ship after an AutoByteus release that carries them.
- Steps: on a finalize branch from `origin/personal`, `pnpm application-sdk:version X.Y.Z`, add the table row, commit, merge as RELEASE.md's Finalization Target says, then tag `application-sdk-vX.Y.Z` on that commit and push it; watch the run.
- Dry run: `gh workflow run release-application-sdk.yml --ref <branch> -f dry_run=true`, required before merging a change to the workflow, the release scripts or the four packages' `package.json`.
- Credential: an npm granular access token with publish rights to `@autobyteus/*` only, stored by the owner as the secret `NPM_TOKEN` of the GitHub environment `npm-publish` (deployment tags `application-sdk-v*` only). Never printed, committed or sent to anyone. After the first publish the owner may switch to npm trusted publishing for the four packages and delete the token (the workflow already has `id-token: write`).
- Owner setup (once): create the npm organization `autobyteus`; create the environment and the secret.
- Recovery: a failed publish job is rerun (it skips published versions); a bad version is deprecated (`npm deprecate`) and fixed by a new version; never unpublish.
- Secret Gate and licensing checks apply as for any change.

## Applied Patterns

None beyond a child-process boundary.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping; the new devkit folder is `src/engine/` (one capability: running the AutoByteus engine), beside `src/development/`, `src/package/`, `src/validation/`.

## Folder Boundary Check

| Path | Depth | Clear | Risk | Justification |
| --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/src/engine/` | Off-Spine Concern (process boundary) | Yes | Low | Matches the devkit's per-capability folders |
| `scripts/application-sdk/` | Release tooling | Yes | Low | Matches `scripts/server-package/`, `scripts/desktop-package/` |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Engine use | `const host = await startEngineHost(installation, input); … await host.stop();` | `import { startStandaloneApplicationHost } from 'autobyteus-server-ts'` | The import makes the devkit unpublishable |
| Missing installation | `No AutoByteus installation found. Install AutoByteus (https://…/releases) or pass --autobyteus <path> (Linux: extract the AppImage with --appimage-extract and pass squashfs-root).` exit 1 | skip the engine check and print "valid" | Behavior by absence |
| Too old | `This devkit needs AutoByteus 1.5.15-beta.8 or later; /Applications/AutoByteus.app is 1.5.14. Update AutoByteus.` exit 1 | let the engine fail with "unsupported key" | REQ-007 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep an in-process path when the server package is resolvable (repository) | Familiar for in-repo apps | Rejected | in-repo apps use the same process path with `--autobyteus ../../autobyteus-server-ts` |
| Repository auto-detection in the published devkit | Zero-config for in-repo apps | Rejected | explicit script flag; the published tool stays free of one repository's layout |
| Version negotiation with older engines | Wider support | Rejected | DEC-008 minimum refusal; R2 stable by DESIGN.md rule 9 exception |

## Change / Refactor Sequence

1. Devkit `src/engine/` (locator, runner, engine process, minimum constant set to the value the version script computes) with tests against a fake server folder.
2. Switch `validate`, `start`, the standalone session to the engine process; remove the standalone check from `pack`; remove the server dependency; update `cli.ts` help; in-repo samples' scripts.
3. Package metadata for the four; release scripts; root scripts; workflow.
4. Docs, READMEs, RELEASE.md, GLOSSARY.md.
5. Validation: in-repo apps (AC-008); empty-folder starter from locally packed tarballs against the released Linux AppImage extracted (AC-001..AC-005, AC-007); Studio mode (AC-006); dry run on the ticket branch (AC-009).
6. After merge: an AutoByteus release that carries the merged contracts (Ryan's release decision; the next beta suffices), then `pnpm application-sdk:version 0.1.0` and the tag, once Ryan has done the owner actions; then AC-011 against the registry.

## Key Tradeoffs

- Developers need AutoByteus installed for validate/dev/start (accepted: they build for it; `pack` and `validate --target package` stay engine-free for CI).
- A minimum version refuses some older installations that might work for a simple app (accepted for clarity; AutoByteus updates itself).
- The first publish waits for an AutoByteus release that carries the current contracts.

## Risks

- RSK-002: autobyteus-39 Round B's `config` command imports the server in-process; when both land, it must become an engine-process operation (a third runner operation and an optional R2 export `openStandaloneApplicationConfiguration`, which then falls under the rule 9 exception).
- DEC-006: macOS/Windows default discovery unverified here; explicit path always works.
- Windows per-user NSIS path assumed `%LOCALAPPDATA%\Programs\AutoByteus`; unit-tested only.
- npm stage-publish rules may change; the token path works regardless.

## Guidance For Implementation

- Reproduction to start from: `/tmp/abx-probe/scripts/host-runner.mjs`, `ipc-parent.mjs`/`ipc-child.mjs`, `appver.mjs` (investigation notes); the released AppImage: `gh release download v1.5.14 --repo AutoByteus/autobyteus-workspace --pattern 'AutoByteus_personal_linux-arm64-1.5.14.AppImage'` then `--appimage-extract`. Scratch files may be gone; the notes contain their content.
- The runner file must stay runnable by Node 22 and Electron's Node 24 (plain ESM, Node built-ins only).
- Do not change the server. If R2 seems to need a change, stop and return a Design Impact.
- For AC-005/AC-007 the extracted v1.5.14 is useful as an "older" installation; a "current" installation for AC-003/AC-005 is the extracted latest beta, or a server folder built from the ticket branch, with the minimum constant set accordingly in the test build.
