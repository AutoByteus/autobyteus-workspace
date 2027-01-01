# Testing AutoByteus

This is the global testing strategy for the AutoByteus workspace. Every task follows it
when it plans and runs validation: which test layers exist, which one proves what, how
environments, credentials and data are handled, and the rules every run obeys.

## When this file may be updated

Keep this file short and global. Change it only when the change applies to **every
future task's testing**, for example:

- a test layer, tool or harness is added, removed or renamed, or its command changes;
- a rule about environments, credentials, isolation, data safety or cleanup changes;
- a recurring failure teaches a general rule that every task must follow.

Do **not** add:

- descriptions of one suite or probe, its cases, fixtures, timings or costs. Put them
  in that test file's header (purpose, prerequisites, gate variable, command, cases).
  A new probe is found through its `package.json` script and its file;
- validation results, evidence, coverage lists or "what this run proves". Those belong
  in the ticket's validation report;
- anything only one ticket needs.

When you change this file, remove what has become obsolete, and commit it on its own as
`docs(testing): <reason>`.

## Test layers

Run commands from the repository root. `pnpm -C <dir>` runs a package's script.

| Layer | What it proves | Command |
| --- | --- | --- |
| Web unit and component tests | Nuxt components, stores, composables, utilities (colocated `__tests__`) | `pnpm -C autobyteus-web test:nuxt` |
| Electron main-process tests | Electron main, preload, launch profile, server manager, updater | `pnpm -C autobyteus-web test:electron` |
| Web guards | Web boundary and localization rules | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` |
| Web icons | Adding, renaming or removing an Iconify icon | Run `pnpm -C autobyteus-web icons:check`. If the local bundle is stale, regenerate it with `pnpm -C autobyteus-web icons:build`, rerun the check and commit the updated bundle. |
| Web typecheck | Nuxt app, Electron main, build scripts and the tests that import server code under their own configs; those tests compile the server's `src` and the server test fixtures they import, so a server change can fail this typecheck; production files must have no errors, test files may not exceed `typecheck-baseline.json`. A lower count also fails until `pnpm -C autobyteus-web typecheck:update-baseline` shrinks the baseline; the update refuses growth. It builds the shared types it reads (`@autobyteus/application-sdk-contracts`) first, so it runs right after `pnpm install`. The desktop build runs it | `pnpm -C autobyteus-web typecheck` |
| Workspace native-to-web integration | Native producer/FIFO and web hydration at a workspace-owned boundary (`test-support/`) | `pnpm test:native-input-history` |
| Conversation order invariant | One synthetic run history played through every way a conversation is opened (live, stopped, opened mid-turn, Team and Org member, earlier pages) shows the same rows in the same order; real node recorder, stored window, stream sequence and adapters, real web handlers and feed builder (`test-support/conversation-order/`). Run it under `env -i` (it imports server code). Known defects are `it.fails` cases named with their finding | `pnpm test:conversation-order` |
| Server unit / integration | Backend logic and in-process integration | `pnpm -C autobyteus-server-ts test:unit`; `test:integration:prepare` once, then `test:integration`; one file: `pnpm -C autobyteus-server-ts exec vitest run <path> --no-watch` |
| Server typecheck | `src` and the test files (`tests/`, `../test-support/`) under the build type policy, so a test that calls a removed or renamed API fails it. The tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build. Production files must have no errors; test files may not exceed `typecheck-baseline.json`. A lower count also fails until `pnpm -C autobyteus-server-ts typecheck:update-baseline` shrinks the baseline; the update refuses growth. It builds the shared packages first | `pnpm -C autobyteus-server-ts typecheck` |
| Docker starter | The starter in the server image (`autobyteus-server-ts/docker/starter/`): package selection, supervision, its socket and command, with fake server packages | `pnpm -C autobyteus-server-ts test:starter` |
| Docker launcher (offline) | `scripts/public/docker/` bash launcher commands against a fake Docker, with a real `node` client against a real Unix socket where a case needs it; no daemon. The helper (`fake_docker_environment`) puts the fake first on `PATH`, sets `DOCKER_HOST` to a socket that does not exist in the test folder, unsets `DOCKER_CONTEXT` and sets `DOCKER_CONFIG` to the test folder, so a real `docker` that runs anyway finds no daemon. Its default state is the scratch home's, through a fake `id` that names an account without an OS record; no launcher test reads or writes the real `~/.autobyteus/docker-server`. The PowerShell launcher is only parsed (when `pwsh` is installed) and text-checked here | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` |
| Docker launcher on Windows | The PowerShell launcher executed on a Windows runner against a PowerShell fake Docker (`scripts/tests/windows/`): parse, `new-container` with no, one and two existing nodes, `access-code`, the real `Get-NetIPConfiguration`, and state ownership from a temporary state directory; no daemon (`DOCKER_HOST` an unused pipe, no `DOCKER_CONTEXT`, `DOCKER_CONFIG` in the work folder). Everything but the `Get-NetIPConfiguration` step also runs in `pwsh` on macOS or Linux | Workflow `.github/workflows/docker-launcher-windows.yml` (pushes to `personal` touching the launcher, pull requests, or by hand for any branch: `gh workflow run docker-launcher-windows.yml --ref <branch>`); locally `pwsh -File scripts/tests/windows/launcher-access-code-smoke.ps1` |
| Server Docker Release workflow steps | The workflow's job graph and the `run:` blocks of its steps (publish metadata, disk guard, multi-arch index check, package extraction by digest, wait, upload, `Move beta tag`), run with bash against a fake `docker`, `gh` and `df`; no daemon, network or registry. Timing, native arm64 and the registry are proven only by the build-only run (RELEASE.md) | `python3 -m unittest scripts/tests/test_server_package_release.py scripts/tests/test_release_channel_workflow_steps.py scripts/tests/test_server_docker_cli_latest_defaults.py scripts/tests/test_docker_build_context_sources.py` |
| Server E2E | Real HTTP/GraphQL/WebSocket boundaries on a test-owned server and database (`tests/e2e/`). A suite that needs a prepared build output names it when it is missing | `pnpm test:e2e` (a repository-root script: `pnpm --filter autobyteus-server-ts test --run tests/e2e`; inside `autobyteus-server-ts` it answers "Command test:e2e not found"), or one file with `vitest run` as above; either one under `env -i` (see "Clean environment elsewhere": from the interactive shell, the whole suite failed 3 tests of `agent-runtime-update-notifications.e2e.test.ts` that pass under `env -i`) |
| Gated runtime suites | Real or scripted runtimes and providers (gates, usually `RUN_*`, in `autobyteus-server-ts/tests/e2e/`) | The gate and command are in the test file |
| Release smoke | New runs with configured skills start on every runtime, in the user's skill setup | `python3 scripts/release_smoke.py`; see [RELEASE.md](RELEASE.md#release-smoke-check) |
| Core library tests | `autobyteus-ts` runtime, tools, LLM layer (credential-free; live provider tests stay skipped without their gate) | `pnpm -C autobyteus-ts test`; one folder: `pnpm -C autobyteus-ts exec vitest run tests/unit` |
| Core library MCP integration | The MCP client against the repository's tiny real MCP servers (Python via `uv`, else Node), stdio and HTTP; an opt-in check against a real `uv` server folder | `env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" pnpm -C autobyteus-ts exec vitest run tests/integration/tools/mcp`; the opt-in gate is in the file header |
| Other packages | SDKs, contracts, message gateway | `pnpm -C <package> test` |
| Application SDK and devkit | The four `@autobyteus/application-*` packages and `@autobyteus/create-app`: their tests, the release checks, and the packed packages installed into empty folders with npm and with pnpm 10 (the repository's), 11 and the latest (the last two installed with npm into the script's scratch folder, not through corepack, which cannot start pnpm 12 and later; `--installed-pnpm-only` skips them when the network is missing) (each template created, its `.gitignore` and `pnpm-workspace.yaml` checked, then its `typecheck`, `test`, a type error that `build` must refuse, `build`, `validate --target package` and `release`). The devkit's `test` gate needs no built server; its pseudo-terminal tests need POSIX with `python3` and `bash`. `config` against the real engine (the server's `configureStandaloneApplication`, a real data dir, a running host, the hidden prompt at a pseudo-terminal, a held SQLite lock) has its own gate, `test:engine-config`, whose prepare step builds the server with `pnpm -C autobyteus-server-ts build`. Engine commands (`validate`, `dev`, `start`) are proven against an extracted released AutoByteus ([Rule 13](#rules)). The release workflow's `publish` step is run verbatim with the real `npm` against a stand-in registry on 127.0.0.1 and the five packages' real manifests (needs `npm`, `node` and `python3`; the SDK `verify` job runs it twice, with the runner's npm and with the `npm@^11.5.1` the `publish` job installs, [Rule 14](#rules)) | `pnpm -C autobyteus-application-devkit test` (builds first; create-app: `pnpm -C autobyteus-create-app build` then the packed check; the other three: `pnpm -C <package> test`), `pnpm -C autobyteus-application-devkit test:engine-config`, `pnpm application-sdk:verify`, `pnpm application-sdk:verify-packed`, `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py` |
| In-repository applications | `applications/brief-studio`, `applications/socratic-math-teacher` and `applications/computer-desk` type-check, test, pack and validate with the devkit. They name the repository's server in their scripts (`--autobyteus ../../autobyteus-server-ts`), so `validate`, `dev` and `start` need the server built; the `autobyteus-app` bin links only after the devkit is built and `pnpm install --frozen-lockfile --offline` ran again. Their `typecheck` and `test` do not build the packages they import: build the devkit with its workspace dependencies first, and never use the `<app>...` selector, which runs the app's own `build` | `pnpm -C autobyteus-server-ts build`, `pnpm --filter "@autobyteus/application-devkit..." run build`, `pnpm install --frozen-lockfile --offline`, then `pnpm -C applications/<app> typecheck`, `test`, `build` and `validate` |
| Browser probes | Renderer journeys in headless Chrome, against fixture pages or a probe-owned real stack | `pnpm -C autobyteus-web test:e2e:<name>` (sources in `autobyteus-web/tests/e2e/`) |
| Packaged Electron harness | Packaged launch, isolation and cleanup | `pnpm -C autobyteus-web test:e2e:electron`, `test:e2e:electron:isolation`, `test:e2e:isolated-app` |
| Isolated desktop instance | The real desktop app of a worktree build, driven like a user | `pnpm --silent isolated-app start --build`; see [Isolated AutoByteus Instances](docs/isolated-app-instances.md) |
| iOS wrapper (macOS + Xcode) | Release contract, core unit tests, simulator smoke | See [autobyteus-ios/README.md](autobyteus-ios/README.md) |

**Layer keys.** `pnpm test-catalog:files` prints each test file with the key of its layer; run it
with that layer's command. A key's command runs every file listed under it. The keys, in the order
`layerOf` in `scripts/test-catalog/catalog.mjs` decides them:

| Key | Command |
| --- | --- |
| `node-test` | Any `*.node-test.mjs`: `node --test <file>` |
| `server-real-release` | Gated: `pnpm -C autobyteus-server-ts test:voice-input-real-release` |
| `server-release-record` | Release only: `pnpm -C autobyteus-server-ts migrations:record-released` writes the released migration order ([RELEASE.md](RELEASE.md)); a ticket does not run it |
| `server-starter` | `pnpm -C autobyteus-server-ts test:starter` |
| `server-e2e` | `pnpm test:e2e`, or one file with `vitest run`; under `env -i` |
| `server-integration` | `pnpm -C autobyteus-server-ts test:integration` (after `test:integration:prepare`) |
| `server-unit` | `pnpm -C autobyteus-server-ts test:unit`, or one file with `vitest run` |
| `web-electron` | `pnpm -C autobyteus-web test:electron` |
| `web-phone-case` | A case module the phone probe imports: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=<ids> --output-dir=<fresh>` |
| `web-probe-case:<probe> <arguments>` | A case module another probe imports: `node <probe> <arguments>` from the repository root, exactly; the arguments are the ones the module declares in its one `// test-catalog-run: <arguments>` line (`(none)`: no arguments), because a probe may run a module only behind a flag. Its author keeps the line true; `check:test-catalog` refuses a module without exactly one |
| `web-probe` | `node <file>` |
| `web-linux-install` | `go test ./...` in `autobyteus-web/linux-install`, on Linux (some packages build only there) |
| `web-nuxt` | `pnpm -C autobyteus-web test:nuxt <file> --run --maxWorkers=2` |
| `harness:<name>` | `pnpm test:<name>` |
| `scripts-python` | `python3 -m unittest <file>` |
| `scripts-node` | `node --test <file>` |
| `android-unit` | In `autobyteus-android`, with `ANDROID_HOME` set: `./gradlew :app:testDebugUnitTest --tests <class>` |
| `android-device` | In `autobyteus-android`, on a running emulator or a connected device: `./gradlew :app:connectedDebugAndroidTest` |
| `ios` | macOS + Xcode, after the build steps in [autobyteus-ios/README.md](autobyteus-ios/README.md): `xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme AutoByteusMobile -destination '<simulator>' -only-testing:<target> test`, where `<target>` is the file's first folder under `autobyteus-ios/` |
| `devkit-template` | `pnpm application-sdk:verify-packed --installed-pnpm-only`: it creates a project from each packed template and runs its `test` (the template has no install of its own) |
| `package:<dir>` | `pnpm -C <dir> test`, which also compiles the package's `*.type-test.ts` files |
| `package-script:<dir>#<script>` | A file that a package script other than `test` names, and `test` does not: `pnpm -C <dir> <script>` |

Web specs that exercise HTML sanitisation (DOMPurify) declare `// @vitest-environment jsdom`: the
default happy-dom lets DOMPurify skip nodes, so injected markup survives there although a real DOM
removes it.

A web spec of code that runs after a component's setup (an event handler, code after an `await` or a
lazy `import()`) mounts the component with a real router and Pinia and does not double a composable
that calls `inject` (`useRoute`, `useRouter`, `useMobileNavigation`, `useWorkspaceToolReveal`):
`inject` works only during setup, and a double hides a call made too late. The production bundle
drops Vue's `inject()` warning, so such a call fails there without a hint.

Renderer behavior that the phone (`/mobile`) also offers is proven on the phone bundle too: a case in
`pnpm -C autobyteus-web test:e2e:mobile-shell` that performs the user's action there. A desktop probe
or a dev server does not run the phone's routing or its production build.
A new case there takes the ID `MSP-<ticket>-<n>` (for example `MSP-546-1`): the ticket number keeps the
IDs of parallel tickets apart when their branches merge. Existing `MSP-<n>` IDs stay. The probe
still refuses a duplicate ID before it starts (`tests/e2e/helpers/mobile-shell-case-ids.mjs`, checked by its
spec).

When testing a packaged desktop installer refusal, launch it graphically in a disposable guest.
Verify that the dialog tells the user a safe next step, and check separately that the installed
files and user data were preserved or rolled back as intended. A helper stderr message or a
nonzero exit is not proof of what a desktop user saw.

## Choosing the path

**Investigate the full impact. Run the tests that prove it.** This applies from the
first round, not just to reruns. A package name or a count of changed files is not a
test plan.

1. Compare the ticket with its base. Include added, modified, renamed and deleted
   files, configuration, schemas, fixtures and build inputs. Identify the behavior
   that changed, what disappeared and what must still work.
2. Trace each affected path from its entry point through shared code to callers,
   consumers and stored or displayed results. Check other packages, run kinds and
   clients where they use the same path. Search tests across layers, including gated
   tests, for the old and new behavior, not just filenames or imports. Inspect what
   each candidate drives and asserts. A changed-file filter is a starting point only.
3. Record the decisions in the ticket's coverage investigation before running tests.
   For each affected behavior and acceptance criterion, name the test file or case,
   the boundary it proves and the reason to **keep**, **update**, **add**, **replace**
   or **remove** coverage. Remove a test only when its guarantee is obsolete or
   covered elsewhere. For a bug fix, show the test catches the original failure
   where feasible. Where no test exists, add a regression test or explain how
   the gap will be checked. Group unaffected areas by why they are out of scope.
4. Check the map for gaps: include relevant refusals, recovery, persisted state and
   unchanged callers. Run the smallest set that directly proves those guarantees.
   Add a higher layer where the lower layer stops short of the real boundary.
   Record the selected commands, results, reused evidence and remaining gaps. A test
   not run is not a pass. Revisit the map if a failure reveals a dependency you missed.

For example, a changed request field calls for checking its producers, validation,
consumers and affected clients, including a caller that omits an optional field.
It does not by itself require every unrelated server or browser journey.

**Runtime offers and agent launches.** Before merging a change to the versions or channels
AutoByteus offers, or to how it runs agents on them, start an AutoByteus agent with each
affected real CLI. Include every supported line. Verify the instructions reach the model,
an AutoByteus tool runs and a reply arrives. An installer check, a version query, a scripted
CLI or a replay alone cannot prove this. Use disposable homes and a local model endpoint
where supported. Record the exact versions. A missing download or a skipped line is not a pass.
Find the executable checks in the runtime's [catalog group](TEST-CATALOG.md).

### Using the test catalog

Every test belongs to one group of the [test catalog](TEST-CATALOG.md). A group is one product
feature; its folders hold only its tests. `others` holds the checks that read the whole code base;
it runs on every ticket. The catalog is the map for steps 2 and 3 above:

- **Step 2, find the tests.** Read the ticket's requirements and design, then the catalog. Pick
  every group whose feature the change touches, and every group that the catalog's "Changes that
  reach other features" names for this kind of change. Then search all tests, gated files
  included, for every name the change removes or renames (a setting key, GraphQL field, route,
  error code, status, test ID, exported function or class, constructor option) and every changed
  owner (a service added to or removed from a shared services object, a required input).
  Every test the search finds is a candidate, whatever its group.
- **Step 3, record the decisions.** The groups not picked are the unaffected areas, each with its
  one-line reason. For the picked groups' tests and the search's hits, decide keep, update, add,
  replace or remove as step 3 says; a new test goes into its group's folder.
  `pnpm test-catalog:files <group>…` prints the picked groups' exact files with the layer key of
  each (see [Test layers](#test-layers)); run the selected ones with that layer's command.
- **Where the record goes.** The implementation engineer writes it in the implementation handoff's
  "Test Impact Plan" before changing code. The API/E2E engineer picks the groups again on its own
  and records them in its coverage investigation's "Independent Group Pick" before it reads the
  handoff's plan, then works from the union. When the ticket has a code review, the code reviewer
  compares the picked groups with the diff: a test the ticket changed outside them, other than one
  that a Group Evaluation records as moved or put in a new group, means the plan or the catalog was
  wrong; fix the plan, and correct the catalog in the same ticket.

**What this can miss.** The catalog and the search find the tests a change reaches through a
feature or a name. They do not find a failure caused by the environment, a failure already on the
base, or a link no name or feature shows (shared data, timing, configuration): step 4's gap check
and "Expand only for a stated reason" stay for those. In a blind replay of 41 past tickets, two
independent picks found about 94% of the tests those tickets had to change, and the search most of
the rest (autobyteus-823).

### Keeping the catalog true

The implementation engineer and the API/E2E engineer are the librarians of every test they add,
change or move; the code reviewer checks their work when the ticket has a code review.

- A new test goes into its group's folder, with a name that says what it proves. A test that
  proves another group's feature moves to that group's folder.
- A new feature gets a new group in the same ticket: a folder and a catalog entry (title, what it
  proves, when it is needed, where its code lives, its folders).
- A folder line covers a folder whose tests are all one group; lines never nest. A test file in a
  folder no line covers is refused, so a librarian adds the test to a group's folder or adds a line.
- A description says what the group holds. When it is wrong, first ask whether the group is wrong.

**Evaluate the group every time.** Treat the test groups like code, or like the folders on your
computer: they are reorganized all the time, so that each one holds exactly what its name says. For
every group where your ticket adds, changes or moves tests:

1. **Existing or new group?** Put the test in an existing group only when it proves that group's
   feature. Otherwise make a new group.
2. **Look at the whole group,** not only at your test: `pnpm test-catalog:files <group>`. Is it still
   one feature?
3. **If not, reorganize it in the same ticket.** Split it, merge it with another group, rename it,
   move files to the group they belong to, or make or rename folders. Change `TEST-CATALOG.md` with
   the files.

Signs that a group needs work:

- Its description needs an "and" to name a second feature.
- A change to one part of it would not need the tests of the other part.
- It has a cluster of files about something its name does not say.
- It grew a lot, or a ticket that picks it can run only a small part of it. Size is a reason to look,
  not a reason to split: a large group of one feature is right.
- Two groups are always needed together because they are one feature.

Never stretch a description to fit a second feature. A test that fits two groups equally well stays
where it is, so that tickets don't move it back and forth. Move tests without changing what they
assert, and run the moved ones once; the API/E2E engineer runs moved API and E2E tests. Stay with
the groups your ticket touches and the groups that receive their files; another group that needs
work is a follow-up. `others` is no feature: its rule is that its tests read the whole code base.

Write one answer per group: "still one feature", or what you changed, with the reason. The
implementation engineer writes it in the Test Impact Plan. The API/E2E engineer judges the same groups
on its own, after using them, and corrects what was missed or wrong. When the ticket has a code
review, the code reviewer checks the answers against the groups' files; without one, the API/E2E
engineer's answer is the last check.

### Which layer proves the change

| The change affects… | Prove it with… |
| --- | --- |
| Backend logic, APIs, persistence, runtimes | Server tests (+ server E2E for API journeys) |
| Core agent runtime or tools | `autobyteus-ts` tests (+ server tests for integration) |
| Renderer UI, stores, client–server behavior that also runs in a browser | Web unit tests + a browser probe |
| Desktop-shell behavior: Electron main, preload/IPC, updater, windows, lifecycle, embedded server startup, packaging | Electron main-process tests + an isolated desktop instance |
| A full real-product journey a user would perform | An isolated desktop instance of a worktree build |
| Behavior against real model or search providers | A gated live suite, or an isolated instance, with the [test vault](#test-vault) |
| GraphQL operations (`autobyteus-web/graphql/**`, or an operation defined elsewhere in the web source) or the iOS app's demo node (`autobyteus-web/demo/**`) | The demo's operation coverage on the source, in seconds and without a build: `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts` (it names every operation the demo neither answers nor lists, and every stale list entry); then the demo build, whose own check is the authority: `autobyteus-ios/scripts/prepare-demo-web.sh --build` (it builds the workspace packages the web imports, then `build:mobile-web --demo`). Any change to an operation or a fragment (a field moved between fragments counts) also changes the committed generated types: compare them with the server schema with `pnpm -C autobyteus-web codegen:check`, whose routine runner is `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch` (the schema is built from source, so a stale build cannot pass it); on a failure run `pnpm -C autobyteus-web codegen:local` and commit `autobyteus-web/generated/graphql.ts`. Neither the web typecheck nor the web suite runs this comparison. Where `pnpm` is not on `PATH` (a container with only `corepack`), the test fails to start it: put a shim that runs `corepack pnpm "$@"` first on `PATH`. |
| The product logo (`autobyteus-web/public/autobyteus-icon.svg`), the iOS app icon set (`autobyteus-ios/AutoByteusMobile/Assets.xcassets/AppIcon.appiconset/`) or the iOS app's `Info.plist` | `pnpm --dir autobyteus-web ios-icon:check` (every slot at its size, RGB without alpha, matching the logo's render; after a logo change run `ios-icon:build` and commit the regenerated PNGs) and `autobyteus-ios/scripts/ios-release-contract-check.py` (the icon set's structure without node, `ITSAppUsesNonExemptEncryption = false`, the workflow's icon step, the four private ranges in ATS `NSExceptionDomains` and nothing else, and the wiring of the hosted ATS-decision test, which only `release-ios.yml` runs: `autobyteus-ios/README.md`, Private HTTP and ATS) |
| Launch profile, isolation or packaged-launch mechanics | Packaged Electron harness |
| The node's request gate, node credentials, the MCP gateway token, or the shared server test harness (`autobyteus-server-ts/tests/setup/`, `tests/e2e/helpers/`, `test-support/`) | Trace the affected entry paths and harness users. Exercise each distinct way they reach the node, including refusals. Run the full server E2E suite if the change affects all clients or you cannot bound the callers |
| The tools a run gets: the shared exposure rule (`autobyteus-server-ts/src/agent-execution/shared/runtime-agent-tool-exposure.ts`), the native default tools, the automatic collaboration tools, or the tool units a host registers at start | Search unit, integration and E2E tests, including gated files, for exact tool lists (`toolInstances`, `enabledTools`, `tools/list`, `requestedToolNames`): run the affected cases in each layer, including the host registrations and runtime variants that consume the changed list. On the native runtime the tools a run *has* and the tools a provider request *carries* differ (tool search, GLOSSARY "Listed tool"): a request holds the base tools plus `search_tools` and `call_tool`, so a test that asserts a native request's `tools` asserts that set, and a test that needs another tool reaches it through search and `call_tool`. A test that asserts a run's exact tool list and is not about the platform-given tools spreads `PLATFORM_GIVEN_TOOL_NAMES` instead of naming them, and registers the tool units a server start registers |
| A required input of a server owner that tests construct directly: a manager, supervisor, root run, host or delivery class that now refuses or dereferences a missing collaborator or option | Search unit, integration and E2E files and shared helpers for the owner's constructions (`new <Owner>(`, its factory, its `require…Input`) and give each test the no-op collaborator the source provides (for example `NO_PEER_CHANNEL`). The server typecheck does not catch these: test-file errors up to `typecheck-baseline.json` pass, so a stale construction type-checks and fails only when it runs (often as `TypeError: Cannot read properties of undefined`). Run the cases that exercise those constructions, including callers outside the changed module |
| A behavior removed or replaced: a limit, a refusal, a status or error code, a default, a route, the shape of a field a test pins | Find every test that asserts the old behavior in every layer (unit, `tests/integration`, `tests/e2e`, gated files included) by what it asserts, not only by the name, route or setting that was removed: a refusal listed among other invalid cases, a status code, a message, a fixture sized to the old limit. Rewrite each to the new behavior, or delete it (DESIGN.md rule 11). Run the updated cases and their affected callers in each layer: `test:unit` does not include `tests/integration` or `tests/e2e` |
| Where data is stored, or which run or owner it belongs to (data moved into another run's log or folder, a view composed from several stores) | Every read path of that data, each through its real route and for every owner kind and form (standalone, Team, Org, a delegated agent, a delegated team): lists, attachments and reference files, counts, links, live updates. Assert the property over everything a view lists (every listed item opens), not one example. A case where the old location still holds a copy does not count, and "expected to work" in a coverage plan is a gap to close in the same ticket. Example: `autobyteus-server-ts/tests/e2e/projects/collaboration/message-references-every-view.e2e.test.ts` |
| A runtime's system prompt: the composer or a section in `autobyteus-server-ts/src/agent-execution/prompt/` | The prompt unit tests (`tests/unit/agent-execution/prompt`, the backends' bootstrapper and factory tests), plus every test in any layer, gated suites included, that reads a run's composed prompt (search `promptOf`, `processedSystemPrompt`, `carpenterSystemPrompt`, `systemPrompt`, `baseInstructions`, `_meta.rules`, `match(/^## `, prompt snapshots). Run each file found, not only those that list headings: a test that checks how a prompt ends, or cuts the prompt at a heading, goes stale too, and reading it does not show that |

**Both typechecks, whatever the change touches.** A change to TypeScript in any workspace package runs `pnpm -C autobyteus-web typecheck` and `pnpm -C autobyteus-server-ts typecheck`, not only the typecheck of the package it changed. Each reads beyond its own package: the web typecheck, which the desktop build runs, compiles the server's source and server test fixtures through its cross-package tests, and the server typecheck builds and reads `autobyteus-ts` and the shared packages. A server-only change that a web test calls passes the server typecheck and still stops every desktop build.

These are separate evidence layers; none substitutes for another. A browser probe proves
web-equivalent behavior, not the Electron shell. A scripted runtime proves the transport,
not paid inference. Agent-run testing is not the user's verification.

**Rerun by impact.** A run that passed stays valid for the code it ran on. Every stage
records each case with the commit it last passed on (implementation's Checks Run, the
validation report's cases, the delivery report), and plans each later round from those
records before running anything. Run only the cases marked Rerun or new, and record their
new commit.

- **After changes to the ticket's own code** (review fixes, a Local Fix): list
  `git diff --name-only <validated> HEAD` and mark each recorded case **Still valid**
  (nothing it exercises changed) or **Rerun** (its own files or the code it exercises
  changed), with the reason. Add cases for new behavior. Find what a test exercises by
  reading what it drives. For server E2E, `vitest --changed` does not narrow anything,
  because every test starts the whole server. Tests under
  `autobyteus-server-ts/tests/architecture/` read source text by path, so moving, renaming
  or splitting a source file marks them **Rerun**, even when no behavior changed. When the
  ticket changes how a layer runs (step 5 below), reassess which results still hold
  under the new setup.
- **After a base refresh** (a merge or rebase of `origin/personal`, by any stage): the
  base's commits already passed their own tickets' checks, and the ticket's change passed
  its own, so plan from where the two changes meet, not from the whole diff. After a
  refresh, `vitest --changed` selects nearly every web and server test, because the GraphQL
  schema, the generated types and the stores reach everything. List the sets:
  - own: `git diff --name-only <merge-base> <ticket head before the merge>`;
  - incoming: `git diff --name-only <ticket head before the merge> <merge commit>`;
  - both: the files in both lists, and every file whose conflict was resolved.

  Then:
  1. Run the cheap gates ([below](#cheap-gates-and-whole-suites)).
  2. For *both*, rerun cases that exercise a changed path or conflict resolution, including shared probe setup.
  3. Rerun the ticket's own tests that exercise an incoming file (read what the incoming
     change touched and what each test drives).
  4. Rerun the incoming tests that exercise one of the ticket's files.
  5. Rerun tests whose execution environment changed. Check for changes to
     `pnpm-lock.yaml` or a dependency version; the layer's setup or a shared
     helper its tests import (`autobyteus-server-ts/tests/setup/`, `tests/e2e/helpers/`,
     `autobyteus-web/tests/e2e/fixtures/`); its `tsconfig`, `vitest` or Nuxt
     configuration; the Prisma schema or a migration (then also the migration tests and
     the startup E2E files). Not such changes: a `package.json` script line, a new folder
     of another suite under `test-support/`, a `typecheck-baseline.json` that only shrinks,
     contract `dist/` that `pnpm check:contract-dist` accepts, documents, tickets.
  6. Rerun the checks of lists both sides add to: phone probe case IDs
     (`autobyteus-web/tests/e2e/helpers/mobile-shell-case-ids.mjs` refuses duplicates when the probe
     starts with any one case; its spec checks the same),
     `autobyteus-server-ts/src/app-data-migrations/released-migration-order.json` with the
     migration registry order tests, and tests that assert a list the base extends.

  Everything else stands with the commit it passed on, whole-suite results included; a
  large merge is not a reason to rerun it. Rebuild only the built outputs (`dist/`,
  `electron-dist/`, the phone bundle) the planned cases use: a build made before the merge
  is stale for them.

The stage that merges records the plan with its results: the merge commit, the commit
validated before it, the three sets, what each step reran with its result, what stands,
and the product behavior a conflict resolution decided. Later stages read that plan and
rerun only their own cases it reaches; a list of checks another stage asks for is input to
the plan, not the plan.

**One run per case per round.** When a case fails, find its cause (Rule 9) and rerun that
test, not its whole suite. A second full run of a suite proves nothing the first did not.

## Cheap gates and whole suites

**Cheap gates** (after every change and every merge): `pnpm -C autobyteus-web typecheck` and
`pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web codegen:check` when
GraphQL operations or `autobyteus-web/generated/` changed on either side;
`pnpm check:contract-dist` when a contract package changed on either side;
`python3 scripts/check_licensing.py` and `python3 scripts/check_repository_artifact_hygiene.py`
(seconds each); `pnpm check:test-catalog` (seconds), which fails when a test file is in no
group's folder, or a catalog line is wrong (unknown group, a file instead of a folder, a missing
or empty folder, a repeat, a line inside another line's folder). No release workflow runs the catalog
check. The desktop, server Docker, Android and iOS release workflows run the licensing check before any
build, and the desktop one the hygiene check too; nothing else runs either before a tag: a tracked
`package.json` without its `license` field, or a path too long or a name Windows cannot check out,
otherwise surfaces only at the release.

On clean commits run `pnpm check:module-cycles --ticket` during implementation,
review and API/E2E before integration (unique merge base with `origin/personal`;
ticket evidence only). After each base refresh and at delivery require
`pnpm check:module-cycles` against the current fetched `origin/personal` on the
integrated commit. Record mode, target, base, HEAD and warning dispositions.
A nonzero exit blocks acceptance; `--base` is diagnostic only. Review tool changes
independently.

**Project gates and behavioral coverage are separate.** Keep the web boundary and
localization guards once per ticket (see [Test layers](#test-layers)), the checks above,
and applicable [fresh-start build](#fresh-start-build) and release checks. Passing
these gates does not replace testing the affected behavior.

Use file paths, test names or probe case IDs to select the affected tests:
- Server: after any required preparation, use `pnpm -C autobyteus-server-ts exec vitest run <path> --no-watch`.
  Run E2E under the [clean environment](#environments-credentials-and-data).
- Web: `pnpm -C autobyteus-web test:nuxt <path> --run --maxWorkers=2`; for the phone,
  rebuild the production bundle and use `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=<ids> --output-dir=<fresh>`.
  Include the conversation-order check for ordering, streaming or hydration changes.
- For changes to `autobyteus-ts` or server runtime modules imported by
  `test-support/conversation-order/` (including transitive imports), rebuild with
  `pnpm -C autobyteus-server-ts build`, then run `pnpm test:conversation-order`
  under `env -i` as described below. Node tests and typechecks alone do not
  exercise Vite’s transformation of those imports.
- Shared code: cover affected importers as well as the owner. For example, trace
  contract changes through presentation → collaboration-stream → team-stream to the
  clients that send or read the changed message.

**Expand only for a stated reason.** Run a whole suite when the impact spans that
suite, when investigation cannot reliably bound it (for example a shared test
bootstrap), or when a required gate explicitly calls for it. Record why a narrower
selection is insufficient and which layer needs the wider run. A change to one
layer does not automatically require every suite in another. Follow the machine
load, isolation and live-provider rules below. Diagnose failures under Rule 9.

## Fresh-start build

A release runner clones the commit, runs `pnpm install --frozen-lockfile` and then its build job
(`.github/workflows/release-desktop.yml`, `release-server-docker.yml`); the Android job
(`release-android.yml`) runs Gradle alone. A worktree build can pass only because an earlier setup
step built a package's `dist/`, the Prisma client or generated types that the runner does not have,
or because Gradle's cache already holds a dependency the runner must download.

- **When.** Any path of `git diff --name-only <base>...HEAD` matches a build input:
  - `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.npmrc`, `.gitmodules`, `package.json`, `*/package.json`;
  - `**/tsconfig*.json`, `**/typecheck-baseline.json`, `scripts/**`, `*/scripts/**`;
  - `autobyteus-web/nuxt.config.ts`, `autobyteus-web/build/**`, `autobyteus-web/electron/tsconfig*.json`,
    `autobyteus-web/generated/**`, `autobyteus-server-ts/prisma/**`, `autobyteus-server-ts/docker/**`;
  - the contract packages `autobyteus-*-contracts/**` (their tracked `src/` and `dist/`, which other
    packages' builds and type checks import);
  - the application SDK packages `autobyteus-application-*/**` and `autobyteus-create-app/**` and every template in the devkit (the SDK workflow's `verify` job builds, packs and installs them);
  - `.github/workflows/**`;
  - the Android build: `autobyteus-android/**/*.gradle.kts`, `autobyteus-android/gradle/**`,
    `autobyteus-android/gradle.properties`, `autobyteus-android/gradlew`;
  - and, whatever the path, a new import of another workspace package in any file the build
    type-checks (the web build's `pnpm typecheck` reads the app, Electron main, build scripts and
    the test files, so a test file can break the release build).

  Not a build input on its own: a `package.json` change limited to `test:*` script
  lines (no release job runs them; the typechecks still run). A `typecheck-baseline.json`
  that only shrinks needs only the typecheck gate on the fresh clone
  (`pnpm install --frozen-lockfile`, then both typechecks), not the packaging.
- **Before desktop CI, on any host.** If the change touches `.github/workflows/release-desktop.yml`,
  `scripts/desktop-package/` or `scripts/validate_linux_updater_metadata.py`, run
  `node --test scripts/desktop-package/desktop-signing-witness.test.mjs` from the clean clone's
  root before dispatch. The workflow itself is pinned, even when only a non-Linux job changes.
  On drift, stop for the signing-code review in [RELEASE.md](RELEASE.md); do not refresh pins
  automatically or skip the Linux job.
- **How.** A fresh clone of the commit under test (`git clone --no-local <worktree> <new dir>`,
  checkout the commit), `pnpm install --frozen-lockfile` alone, then the job's build command in
  the job's order. Read the whole workflow, not only its build job: the checks a workflow runs in
  an earlier job (the desktop's `Resolve Release Metadata` runs
  `python3 scripts/check_repository_artifact_hygiene.py` and `python3 scripts/check_licensing.py`)
  fail the release too, so run them from the clone's root first. For desktop on macOS ARM64: `cd autobyteus-web` and
  `NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64`
  (it runs the guards, `typecheck`, `prepare-server`, `generate:electron` and packaging; the runner
  sets `GITHUB_REPOSITORY`, which the updater configuration reads, and a local clone's origin is a
  path). Then the job's "Verify bundled Prisma" and "Verify packaged terminal runtime" steps, from
  the clone's root. Signing, notarization and the other operating systems need the runner: record
  them as not tested. For desktop on Linux (the job `Build Linux ARM64` / `Build Linux x64`, on
  the same CPU architecture as the machine), the job's steps after the frozen install are:
  `node scripts/desktop-package/prepare-build-trust.mjs build-only <dir>`,
  `node --test scripts/desktop-package/*.test.mjs` and `go test ./...` in `autobyteus-web/linux-install`,
  `AUTOBYTEUS_BUILD_FLAVOR=personal pnpm build:electron:linux:arm64` (or `:x64`), then the build-only
  `sign-release.mjs` and `verify-release.mjs`, `verify-layout.mjs`, `file`, `validate_linux_updater_metadata.py`,
  the Prisma engine files and `autobyteus-web/scripts/verify-packaged-server-startup.mjs`. What the runner
  provides and a local clone must set, or the build stops early for a reason that is not the code:
  `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace` (as above); `AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE` and
  `AUTOBYTEUS_DESKTOP_TEST_KEY_FILE`, which the trust step writes to `$GITHUB_ENV` (point them at the
  `desktop-public.pem` and `desktop-test-private.pem` in the trust directory); the pinned Go 1.27.4 first on
  `PATH` with `GOTOOLCHAIN=local` (the runner's `setup-go`; `go test` downloads that toolchain into the module
  cache of `HOME`); and a non-root user for the desktop-package node units (the provisioning guard refuses uid 0:
  27 of 84 fail as root and pass as an unprivileged user). The clean-image step needs Docker: record it as not
  tested without it. Ticket autobyteus-83 (API-42) ran this on aarch64 and keeps the two scripts in its evidence folder. For Android: in the clone, `cd autobyteus-android` and
  `GRADLE_USER_HOME=<new empty folder> ./gradlew --no-daemon clean :app:assembleDebug` (the job's
  unsigned command; the empty Gradle home makes Gradle download what the runner downloads). The
  signed `:app:assembleRelease` needs the runner's keystore secrets: record it as not tested.
- **Windows Linux archive** (Desktop Release). For a change to the WSL layer,
  its archive builder or desktop launch inputs, check the exported, rejoined
  archive before merge. From a fresh clone on a disposable Linux x64 host with
  Node 22 and its own Docker engine, run
  `GITHUB_OUTPUT="$(mktemp)" bash scripts/release/build-wsl-archive.sh`.
  The build creates local image tags; discard the test host and output afterwards.
  Without that environment, use the ticket branch's Desktop build-only job
  `Build and verify Windows Linux archive`. Require the actual sandboxed browser
  to open the test page and the listener check to pass. A substitute browser or a
  successful Windows installer build alone does not prove the archive. Use only
  the Windows and WSL artifacts from the same passing job set for a PC test.
- **The application SDK workflow** (`.github/workflows/release-application-sdk.yml`) runs a `verify` job on a branch push
  that touches the packages (the dry run) and again before `publish`: the same fresh clone and
  `pnpm install --frozen-lockfile`, then the job's steps in its order (build the five packages, their tests,
  `pnpm application-sdk:verify`, `pnpm application-sdk:verify-packed --keep` (which also runs every template with pnpm 11 and the
  latest pnpm, installed with npm into its scratch folder, so the job needs the network for them), `npm publish --dry-run` per tarball).
  Run them from the clone, then read the branch's own `verify` run on GitHub. The `publish` job
  needs the npm credential and a tag: its step is run from the clone with the real npm as
  [Rule 14](#rules) says, and what only the first real publish shows is recorded as not tested.
- **A change to a build step or gate that a release path runs** also needs the build-only
  release run on the ticket branch before the merge, as [DESIGN.md](DESIGN.md) rule 12 and
  RELEASE.md say; a gate no release path runs is proved by the fresh start alone. The desktop
  build's run is `pnpm release:test`; a change to `.github/workflows/release-server-docker.yml` or
  `autobyteus-server-ts/docker/**` needs the Server Docker Release's own build-only run
  ([RELEASE.md](RELEASE.md#build-only-release-run)).

## Environments, credentials and data

- **Install and build first.** `pnpm install`, then `pnpm -C autobyteus-server-ts prebuild`
  (Prisma client) and `pnpm -C autobyteus-web exec nuxt prepare`. Suites and probes that run
  `autobyteus-server-ts/dist/app.js` need a current build of this worktree:
  `pnpm -C autobyteus-server-ts build`. Never use an installed app or an older build as
  proof of current source.
- **Node version.** Run server and web suites on Node 22, the version the release workflows and
  the server image use. A newer default Node (26) fails `tests/unit/memory-search` for a reason that
  is not in the code (`node:sqlite` `RangeError: Value is too large to be represented as a
  JavaScript number`) and gives other memory figures. The desktop app runs its server on
  Electron's own Node (`ELECTRON_RUN_AS_NODE=1 <Electron binary> -p process.versions.node`; 24 for
  Electron 42), so a memory, GC or timing measurement also runs on that version. Name the Node
  version in the evidence.
- **A local run does not prove a release build.** The packages are already built in your
  worktree; a release runner starts from `pnpm install` alone. When a change touches a
  build input, prove it as [Fresh-start build](#fresh-start-build) says.
- **Serialize builds and dev servers within one worktree.** Parallel builds or Nuxt dev
  servers in the same package overwrite each other's outputs.
- **Machine load.** Several agents test on this machine, which is also the user's (a load
  of about 320 on 10 cores once stalled the keychain during an app update). Keep the load
  bounded by how runs start, not by waiting for it to fall:
  - one heavy run of yours at a time (server `test:unit`, an E2E folder, a build, a probe),
    in any worktree; check `uptime` and the heavy runs already going before you start one;
  - cap workers: web suites with `--maxWorkers=2` (vitest's default is one worker per core
    minus one); the server suites already run one file at a time; one browser probe at a
    time;
  - when the 1-minute load is above twice the core count (20 here) or two heavy runs are
    going, start a narrower check now, or continue with other work and start the heavy run
    when you come back to it. Never write a loop that waits for the load to fall or for
    another agent's run to end;
  - never generate load to provoke a failure. A timing failure under load is the test's to
    fix (Rule 12).
- **File watching on a busy Mac.** Folder-watcher tests, and any test of a server that starts or
  closes folder watchers, depend on macOS FSEvents. When `fseventsd` is busy (high CPU in `ps`),
  watch events arrive seconds late or never, and closing a recursive `fs.watch` blocks Node's main
  thread for seconds, so those tests time out for a reason outside the code. Before diagnosing such
  a timeout, check `fseventsd` and measure: the time from writing a file in a watched temp folder to
  its event, and how long `close()` of that watcher blocks. A built server's process shutdown no
  longer pays that close: it ends the package and skill folder watchers and lets the exit release
  their OS watches, so a slow built-server stop is not explained by this rule. An in-process server
  that a test closes still closes them. The hook timeout of a file that starts the in-process
  server through `startStudioE2eRuntimeServer` belongs to that helper: importing it gives the
  file the longer hook limit (and only that file), so a file does not set its own. A test that
  waits for such an event, or starts or closes such a server, takes its wait limit and its other
  vitest timeouts from
  `autobyteus-server-ts/tests/helpers/os-latency-under-load.ts` (`OS_FILE_EVENT_WAIT_MS`,
  `FILE_EVENT_TEST_TIMEOUT_MS`, and `SERVER_UNDER_FSEVENTS_LOAD_TEST_TIMEOUT_MS` for a test that
  only waits for a watcher-running server's answers; a wait ends as soon as its
  condition holds, so a long limit does not slow a passing run) and never compares an event's
  elapsed time with a fixed bound; a test that proves an event does *not* happen keeps its own
  short quiet window, or writes a sentinel change after the ignored one and checks that nothing
  ignored arrived before the sentinel's event (the file-system watcher test, autobyteus-500). When
  that test's limit runs out, it labels the failure `ENVIRONMENT` (a raw `fs.watch` got no event
  either) or `INCONCLUSIVE` (a fresh stream got one): neither is a product verdict. Its proof is a
  run where the OS delivers events, such as Linux in a container from the worktree.
  The label comes from `autobyteus-server-ts/tests/helpers/os-file-event-probe.ts`
  (`labelFileEventTimeout`, `osDeliversFileEvents`); a test does not write its own.
- **Derived episodic catalog.** `memory/episodic/` is derived data: the server rebuilds it at
  start and drops a pending refresh at stop (autobyteus-546 DEC-002), so a file there can change
  between a stop and the next start without any run changing. A suite that fingerprints
  `memory/` to prove that nothing changed leaves `memory/episodic/` out (OT-2 in
  `open-task-tree-upgrade-startup.e2e.test.ts`, `standalone-unreadable-tree-containment.e2e.test.ts`).
- **Green server suites.** Server `test:unit`, `test:integration` and `typecheck` are kept
  passing. Every failure there is a real failure: find its cause and fix or report it
  (Rule 9). Run `test:integration:prepare` once per worktree and after changing server or
  SDK source; `test:integration` names any missing build output and exits.
- **Tracked imports.** Tracked code must import only tracked files: an ignore rule can keep a
  source file out of git while it stays on your disk, so the build passes for you and fails in a
  clean checkout. `tests/architecture/others/tracked-imports.test.ts` runs
  `python3 scripts/check_repository_artifact_hygiene.py --only tracked-imports` in every server
  test run, and the pre-tag hygiene check runs it too.
- **Server test isolation.** For `tests/unit/`, `tests/integration/` and the per-migration test
  folders in `tests/app-data-migrations/`,
  `tests/setup/test-environment-isolation.ts` removes every inherited variable except system
  essentials and test-owned knobs (`RUN_*`, `TEST_*`, `FAKE_*`, `AGY_*`,
  `ANTIGRAVITY_CLI_COMMAND`), so results never depend on the shell or `~/.autobyteus`. A new
  opt-in gate variable for those folders goes into `TEST_ENVIRONMENT_ALLOWLIST`.
- **Clean environment elsewhere.** E2E folders, `autobyteus-ts` integration tests and live
  suites inherit the shell, which carries the live app's variables (their setups delete
  inherited `*_API_KEY` variables, see [Test vault](#test-vault)). Run every E2E, live
  suite or probe that starts a server under `env -i` with an explicit allowlist:
  `env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" …` plus the test's own gate
  variables. For live keys, prepare that HOME first ([Test vault](#test-vault)).
  Never unset single variables instead: a partial unset leaves `DATABASE_URL`,
  `ENABLE_*` and `*_API_KEY` from the live app's shell, and a server started with the live
  `DATABASE_URL` runs its migrations against the user's database. Give the temp `HOME`
  its resolved path (`HOME="$(cd "$(mktemp -d)" && pwd -P)"`): on macOS `/var` is a symlink to
  `/private/var`, and the terminal e2e compares the shell's `$PWD` with `HOME`. A live suite that
  uses a signed-in CLI (`claude`, `codex`) also needs the real `HOME` and, on macOS,
  `USER` and `LOGNAME`; without them the CLI reports "Not logged in" and the run hangs
  until its step timeout.
- **No outside requests from E2E test code.** In an E2E test process without a live gate, the
  global `fetch` reaches only this computer: `tests/setup/outside-requests.ts` refuses a
  request to any other host, names it, and fails the test file. It does not cover other ways
  out (`undici`'s own `fetch`, `node:http`, `axios`) or the programs a test starts. Answer the
  request in the suite's stub, offline answers included. A host a suite reaches on purpose is
  named with `outsideRequests.allow`. A live gate is named `RUN_<name>`; a gate whose suites
  are all scripted here is added to `SCRIPTED_GATES` in
  `tests/helpers/outside-request-guard.ts`, so the guard stays on. Every server test process
  also sees an ordinary computer, not an AutoByteus image
  (`tests/setup/user-install-node.mjs`); a server process a suite starts gets the same with
  `--import`.
- **Node credentials.** Every request to a node needs a credential (node access model,
  `autobyteus-server-ts/docs/design/node_access_model.md`). A test starts its node as the
  desktop app does: with a launch owner credential (`AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL`) it
  attaches to its own requests. Server test processes get one from
  `tests/setup/test-launch-credential.ts`, which also installs the attachment
  (`test-support/node-access/owner-credential-attachment.mjs`, test code only) before any test
  code, so a `fetch` a test keeps is already the attached one. Each way of reaching a node has
  its path (helpers in `autobyteus-server-ts/tests/e2e/helpers/` unless named):
  - an in-process node: `startStudioE2eRuntimeServer`; a built one: `startBuiltTestServer`
    (`test-support/live-e2e/`); both attach the credential. A suite that spawns `dist/app.js` or a fixture node itself adds
    `builtServerLaunchEnvironment()` to the child's environment. A fixture child that also sends requests to its node
    attaches the credential in its own process (`attachOwnerCredentialToLoopback`), reading it before it imports the
    server composition, which consumes it;
  - `fastify.inject` passes no attachment: give it `authorization: Bearer <ownerCredential>`
    (the start helper returns it);
  - the MCP gateway needs its own token, not the owner credential: `connectMcpGatewayClient`.

  `tests/architecture/others/e2e-node-credential-paths.test.ts` fails a node composed with
  `buildStudioServer` or a gateway client opened outside these helpers. Nodes are paired
  with a grant, as the app pairs your own nodes (`tests/e2e/helpers/pair-nodes.ts`). Never print
  or store a credential, gateway token, setup code, pairing grant or node key in evidence.
- **A node that reads a signed list** (the application listing, the extension catalog).
  `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts`: `Publisher` is a loopback HTTPS
  server (throwaway certificate, handed to the node as `NODE_EXTRA_CA_CERTS`) that serves a list signed with a
  test key and the package files it names; `Studio.start` runs a built node on its own runtime root that reads
  it through the developer overrides (`AUTOBYTEUS_APPLICATIONS_LISTING_URL` / `_PUBLIC_KEY`; the extension
  catalog's `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY` go in `extraEnvironment`), with `restart()`, a
  paired phone's credential and install-by-path calls
  (`saveFile`, `installPath`, `installFile`). `application-listing*.e2e.test.ts` and
  `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` use it. Such a node sees no
  user's desktop, so it refuses an extension that declares one unless `extraEnvironment` also gives
  `XDG_CURRENT_DESKTOP` and `XDG_SESSION_TYPE`; a lowest GNOME version needs `gnome-shell` on the machine too.
  Build first, run each file in a clean
  environment and one at a time (each starts several nodes). To see a desktop window bound to such a node, run the
  node with `startBuiltTestServer` as the user that owns the worktree's test roots, then, from the isolated
  instance's window, add it with `electronAPI.upsertNodeRegistry({ type: 'add', node })`, connect it with a setup
  code from `POST /rest/node-access/setup-codes` (`connectNode`) and open it with `openNodeWindow`; the window
  attaches the credential it was issued for that node's origin. Hand an unprivileged probe the node's address and
  owner credential in a mode-600 file that is deleted when the node stops.
- **Gates.** Live and costly tests stay skipped unless their gate is set. A skip is not a
  pass. Real-provider runs spend the user's credits: run them only when the change needs
  real-provider proof. A skipped file never fails, so when a change alters what test clients
  rely on (a message, its order or its timing), find every client by searching the test
  folders, gated files included, and update them; a rule that can be read from the source
  belongs in a unit check (for example `tests/unit/e2e-helpers/`).
- **Real-provider credentials** come from the test vault: set `AUTOBYTEUS_TEST_VAULT` (see
  [Test vault](#test-vault)).
- **Local model servers share limited compute.** LM Studio and Ollama run on this machine. Run at
  most one agent run or suite that uses a local model at a time, never in parallel, and prefer a
  small, fast model. Unload any model your run loaded just-in-time when you finish.
- **Live Codex model.** Live Codex tests use `gpt-6.1-terra`, with reasoning effort `medium`
  unless the test needs more (the cheapest current model; override a test's model variable only
  when the test needs another).
- **Runtimes without a model.** `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`
  (`ANTIGRAVITY_CLI_COMMAND=<absolute path>`, `RUN_AGY_FAILURE_E2E=1`) is a scripted AGY CLI:
  a message containing `CALL_TOOL:{…}` makes that agent call the real tool, and one containing
  `REPLY_FILE:<absolute path>` makes it answer with that file's text as it is (for example raw
  Markdown for a rendering case). Use it to drive real delegation, Tasks and streams without
  provider calls.
- **Test-only runtime CLI settings.** Never edit the user's CLI config (`~/.codex`,
  `~/.claude`, `~/.grok`). Give the test its own config instead:
  - **A throwaway home.** For example `CODEX_HOME=<temp>` containing a `config.toml` with
    only the settings the test needs, plus a symlink to the user's `auth.json` for the login.
    Every CLI started under it uses that config, and its sessions are written there; an
    exported home applies to every CLI started from that shell.
  - **A per-run override.** Where the test launches the CLI itself, pass the setting on the
    command line, e.g. `codex app-server -c <key>=<value>`.
  - **Antigravity CLI (`agy`) sign-in state.** `agy` keeps its sign-in and state under
    `$HOME/.gemini/antigravity-cli/` and has no home variable of its own, so isolate it with a
    throwaway `HOME`, which also hides the other CLIs' logins from that process. An empty
    `HOME` gives a signed-out `agy`. For a signed-in one, copy only
    `antigravity-oauth-token` into the throwaway home; never symlink it or point at the
    user's real folder, because `agy` writes into that folder. Never print or commit it.
    When the installed `agy` keeps no `antigravity-oauth-token` file, a throwaway `HOME` gives a
    signed-out `agy`; live AGY suites then run on the host login with the real `HOME`, and each
    run adds its own conversations to the user's `agy` history. Say so in your report.
  - **Claude Code (`claude`).** It keeps its login, settings and saved sessions under
    `CLAUDE_CONFIG_DIR` (default `$HOME/.claude`). For a test-owned Claude, give the server a
    throwaway `HOME` and `CLAUDE_CONFIG_DIR`. Use the [test vault](#test-vault)
    through `test-support/test-vault/live-claude-provider.mjs`: call
    `startLiveClaudeProvider({ home, configDir, getKey })` in the test process,
    pass its `env` to the built server and `await provider.stop()` at teardown.
    `getKey` returns the vault's `provider.anthropic.api-key` as a `SecretValue`
    (for example via `readLiveTestSecret` in a gated test). Claude uses its own
    sign-in route with a loopback `ANTHROPIC_BASE_URL` and a throwaway pass
    (`ANTHROPIC_AUTH_TOKEN`), never the provider key or the user's `~/.claude`.
    In-process clients use `startLiveClaudeHome` in
    `autobyteus-server-ts/tests/helpers/live-claude-home.ts` with the same helper.
  - **A recorder in front of a CLI** (`CLAUDE_CODE_EXECUTABLE_PATH`, `CODEX_APP_SERVER_COMMAND`,
    `GROK_BUILD_COMMAND`) runs the real CLI unchanged and keeps what the server sends it. Inside an
    ES-module package (such as `autobyteus-server-ts/tests/.tmp/`) name a CommonJS recorder `.cjs`,
    or Node loads it as a module and it fails. The server uses `CLAUDE_CODE_EXECUTABLE_PATH` only
    when it answers `--version` with exit 0 within 3 s, and otherwise silently runs the real
    `claude`; check that before the server starts.
  - **Isolated desktop instances.** The embedded server receives only a system-baseline
    environment. Of the CLI homes, only `CODEX_HOME` passes through, so start (and
    `restart`) the instance with it set. Other runtime variables reach only in-process
    server suites.
- **Forcing compaction early.** Each runtime decides when to compact; lower its own
  threshold instead of filling a real context window:
  - Codex: `model_auto_compact_token_limit` in a temporary `CODEX_HOME`.
  - Native AutoByteus: the server settings `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE` and
    `AUTOBYTEUS_COMPACTION_TRIGGER_RATIO`.
  - Claude: `CLAUDE_CODE_AUTO_COMPACT_WINDOW` (in-process suites only), or a manual
    `/compact`.

  Prove compaction with the deterministic layers: the core library and server unit tests
  (including the shared live-compaction boundary tests, which make no provider calls) and
  scripted runtimes with a lowered threshold. A live compaction run against a real model is not
  required proof for a ticket and not a gate: it needs a real provider key or signed-in CLI and
  enough input to reach the compaction threshold, and its outcome depends on the model, so a live
  failure alone is not a defect. Run one only when the user asks for it. This applies to
  compaction only: other real-provider runs with a small input keep the rule under Gates (run
  them when the change needs real-provider proof).
- **Docker server nodes.** Never test against the user's node containers or their volumes
  (`/root` holds each node's CLI sign-ins). Start a test-owned container from the same image,
  bound to `127.0.0.1` on a free port and with fresh test-owned volumes, never the user's, so
  its runtime CLIs start signed out. When no Docker daemon is running, do not start the user's
  Docker Desktop to get one: that also starts the containers set to restart, the user's nodes
  included. Use a daemon of your own in its own VM,
  `autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs --remove` (usage in its
  header). The image runs its server from its built-in server package
  at `/opt/autobyteus/server-package`, which its starter runs while the node's
  `<node>-server-packages` volume holds no newer package (fresh volumes never do). To run this
  worktree's server in it, build this worktree's server package for the image's platform
  (`docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --output type=local,dest=<new folder> .`)
  and mount that folder read-only over `/opt/autobyteus/server-package`. A change only in
  `dist` may instead mount `autobyteus-server-ts/dist` read-only over
  `/opt/autobyteus/server-package/dist`, after checking that the image's `dist` differs only in
  the files you changed.
  **Older base for a package test only:** when the worktree package requires a higher system
  level than the base provides, the starter will refuse it. Only if the test is independent of
  the changed system part, use `autobyteus-server-ts/tests/support/docker-node-system-level.ts`:
  pass `...level.mount()` from `const level = dockerNodeSystemLevel()` to docker run before the
  image and call `level.dispose()` after removing the container. This mounts the worktree's level
  read-only over `/opt/autobyteus/system-level`. Never override it for image, system, or upgrade
  validation. Build the actual image instead. If a signed-in CLI is needed,
  stream only its credential file from a node container into the test container without
  writing it to the host, e.g. `docker exec <node> tar -C <dir> -cf - <file> | docker exec -i
  <test> tar -C <dir> -xf -`. Remove the container with `docker rm -f -v` afterwards.
- **The public Docker launcher can reach the user's nodes.** Launchers before autobyteus-623
  find the nodes they manage through Docker, by the container label
  `com.autobyteus.launcher=server-docker`, not through their state folder:
  `AUTOBYTEUS_DOCKER_STATE_DIR`, a scratch `HOME` or a test image do not narrow them, and an
  installed `autobyteus-docker` may be one of them. From autobyteus-623 on, a state folder
  manages only its own nodes (its node files, its `com.autobyteus.launcher.state` label), but
  the default state folder, under the account's home from the OS account record, still owns
  every node without that label: run as the user, without an override, it is the user's
  launcher. So never run the launcher (`scripts/public/docker/autobyteus-docker.sh`,
  `.ps1`, or the installed `autobyteus-docker`) against the real Docker daemon, with any
  command (REQ-013 of autobyteus-623): a command that acts on several nodes (`upgrade --all`,
  `update --all`, `stop --all`, `destroy --all`, workspace apply to all) recreates, retargets
  or stops the user's own nodes and removes their image. In autobyteus-623's API/E2E (2026-12-02) one `upgrade --all --image <test
  image>` with its own state folder recreated the user's three nodes on the test image, moved
  their workspaces to the test folder, changed two ports and deleted their `:beta` image.
  - Test launcher commands only against the fake Docker (the Docker launcher rows above):
    through `fake_docker_environment` in `scripts/tests` (an unreachable `DOCKER_HOST`, no
    `DOCKER_CONTEXT`, a temporary `DOCKER_CONFIG`) and on the Windows runner. A launcher change
    is never tried on the real daemon.
  - To try an image on the real daemon, start it with plain `docker run` on test-owned volumes
    and a free port bound to `127.0.0.1`, as under Docker server nodes. Give every container,
    volume and image the run creates a name of its own, and remove each by that name when the
    run ends; record `docker ps -a` and `docker volume ls` before and after. No `--all`, label
    filters or prune commands.
  - A test script with several steps stops at the first step that fails (`set -e`, or check
    each exit). A failed setup step must never let a later step run on whatever the machine
    already holds.
  - If a run touched a user's node anyway, stop at once, tell the user, and restore it only
    with their OK, with their own launcher and saved state (`autobyteus-docker upgrade --all`
    in their own shell recreates each node from its saved image, port and workspace).
- **Computers.** A test that creates computers (`create_computer`) does it from a test-owned host node, never the
  user's AutoByteus, one computer at a time where it can, each named and removed by its exact container name
  (`autobyteus-<computerId>`). A computer with AutoByteus needs `AUTOBYTEUS_COMPUTER_NODE_IMAGE` set to an image that
  runs this worktree's server package (the published image of the base release with the worktree's server package
  copied over `/opt/autobyteus/server-package`, as above). For that package-only fixture on an
  older base, write the matching level in the test build directory from the repository root:
  `node --experimental-strip-types --input-type=module -e 'import {writeNodeSystemLevel} from "./autobyteus-server-ts/tests/support/docker-node-system-level.ts"; writeNodeSystemLevel(process.argv[1])' <dir>/system-level`.
  Include `COPY system-level /opt/autobyteus/system-level` beside the package copy in the test Dockerfile.
  For tests of the changed system part, use the unmodified newly built image instead. Replace neither
  the level nor the package on a live node; a host without a release version and without that setting
  refuses. Its relayed calls spend the host's test-vault keys. A plain computer starts from the base image pinned in
  `autobyteus-server-ts/docker/system-level.json`; to check a base image change before it is published, the test
  builds the manager in-process with the locally built image instead of a host node. Afterwards
  `docker ps -a --filter label=autobyteus.computer` shows none of the test's containers.
- **Data.** Every run uses its own data root, database, ports and processes. Create data
  through public APIs or the UI, never by editing another run's files.
- **Migrations and upgrades are tested on small synthesized data.** The source is a few
  test-made records with the released structure, covering each shape that exists, older
  ones included; the target is what the new build makes of it. Learn the structure by
  reading real user data (read-only) or what a released build wrote, and check that the
  synthesized records have the same keys and shapes. When the conversion carries a value the
  released build combined from several fields (a saved edit of runtime, model and settings),
  one record changes every one of those fields from the value it started with, so a field the
  conversion drops shows as a difference; the runtime is read back where the user sees it (for
  example the server's row data). Never copy real data into a test, and
  never run a migration, startup or conversion on real user data or a copy of it; use a
  test-owned data root, and never wake a converted run against real runtime sessions.
  Prove the conversion, that nothing is lost, and that a second start changes nothing.
  A startup test that places data a released build wrote models an install upgraded from that
  release, so its migration ledger must hold what that release ran: make it with
  `autobyteus-server-ts/tests/e2e/app-data-migrations/helpers/faithful-upgrade-ledger.ts` (a first
  start records every migration, then the rows of those the release never ran are removed and
  rows are added for the ones it ran that this build no longer has).
  An empty ledger reruns every earlier migration on data already past it, which no install does,
  and can fail, or pass, for that reason alone.
- **Build outputs** such as the application SDK `dist/` folders and
  `autobyteus-web/electron-dist/` are untracked. Stage paths explicitly; never `git add -A`.
  Exception: the three contract packages (`autobyteus-agent-presentation-contracts`,
  `autobyteus-team-stream-contracts`, `autobyteus-collaboration-stream-contracts`) track
  their `dist/`, which their consumers import. After changing any contract package's source,
  run that package's own suite (`pnpm -C <package> test`), the suites of the contract packages
  that depend on it (collaboration-stream imports presentation; team-stream imports both: their
  tests parse fixtures against the changed schemas), and `pnpm check:contract-dist`: it builds all three in dependency order and fails, naming
  the files, when a tracked `dist/` differs from the build. Commit the `dist/` changes of
  every package it names (a dependent package's declarations can change too), then run it
  again until it passes.

## Test vault

A live test uses a **sharing node**, not a folder. The owner chooses the test keys
in Settings → Key Vault and grants access under Sharing. Use only a designated test
node and a test grant. Its HTTPS address is the value of `AUTOBYTEUS_TEST_VAULT`
(for example `https://127.0.0.1:29780` on the same host). Use the address reachable
from the actual test process. The setting is not an access key.

- **Access file.** The owner saves the complete grant in
  `~/.autobyteus-test/vault-access-key` in the test caller's home. Use a private
  directory (0700), regular file (0600, current owner, no symlink, at most 256
  bytes), or owner-only ACL on Windows. Do not print the file, put its contents
  in an argument or environment variable, or copy it to artifacts. Never source
  provider keys from an environment variable or an environment file.
- **Read-only.** Only the sharing node's owner can change keys. A selected test
  instance cannot edit them or switch the source. Invalid addresses and access
  files are refused (`TEST_VAULT_ADDRESS_INVALID`, `TEST_VAULT_ACCESS_KEY_INVALID`);
  check that Sharing is on, the address answers and the grant has not been
  revoked. There is no fallback to another key source. The real application
  data directory ignores the selector; never use it for tests.
- **Opt in per process.** Server Vitest captures the selector and removes it
  from the environment. Gated suites use `initializeLiveServerVault()` or pass
  `capturedTestVaultSetting()` unchanged to a built server. Never resolve the
  address as a path. Core scripts using autobyteus-ts need the selector and
  access file; core live tests also need `RUN_LIVE_PROVIDER_TESTS=1`. Server
  tests use the gate in their header. Deterministic runs keep their own data.
  Don't export the selector in a profile.
- **Missing capabilities.** Check the suite's required secret IDs and live
  gate. A missing capability or a classified provider refusal is a skip with a
  reason, never a pass. `AUTOBYTEUS_LIVE_STRICT=1` makes such skips failures
  in suites using the live capability checks. A successful preflight alone
  does not prove a provider call.

**Private HOME (macOS/Linux).** For a clean-shell live command that uses
`ISO_HOME`, run its header command inside the subshell below, in place of
the example preflight. Use an already provisioned, owner-validated test grant.
Do not start a sign-in test this way if it explicitly needs another identity.

```bash
(
  set -eu
  AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780  # use your test node
  TMPDIR="${TMPDIR:-/tmp}"
  ISO_HOME="$(cd "$(mktemp -d)" && pwd -P)"
  trap 'rm -rf -- "$ISO_HOME"' EXIT
  # Use the same validated installer as the suites (requires a current autobyteus-ts build).
  (
    cd "$(git rev-parse --show-toplevel)"
    env -i PATH="$PATH" HOME="$HOME" node --input-type=module -e '
      import { installTestVaultAccess } from "./test-support/test-vault/install-test-vault-access.mjs";
      installTestVaultAccess(process.argv[1], process.argv[2]);
    ' "$ISO_HOME" "$AUTOBYTEUS_TEST_VAULT"
  )
  env -i PATH="$PATH" HOME="$ISO_HOME" TMPDIR="$TMPDIR" \
    AUTOBYTEUS_TEST_VAULT="$AUTOBYTEUS_TEST_VAULT" pnpm test:e2e:real:preflight
)
```

A suite creating another private HOME must install the access file there
**before** changing HOME or starting the reader. Server tests can call
`prepareLiveHome(home)` (capture the caller's home before any early switch);
Node browser probes use `installTestVaultAccess` for their opted-in nodes only.
Remove the copy on teardown even if keeping diagnostic artifacts. No provider
key, CLI login, or other caller files belong in this copy.

## Environment-specific setup: headless Linux and containers

The virtual-display and root-container recipes below apply **only when those
environment conditions exist**, such as a headless Linux testing container.
They are not the setup procedure for every developer's host desktop. On a normal
host desktop, use its existing graphical session and normal non-root account;
do not install Xvfb or switch numeric UID/GID just because you are running tests.
Use the supported platform's isolated-instance instructions. The global
test-layer, evidence, isolation and safety rules above still apply.

- A full product journey still needs the **actual isolated Electron worktree build**.
  A browser/component fixture is not a substitute for this layer.
- The validation agent owns ordinary setup: dependencies, a private HOME/temp root,
  an unprivileged runtime identity, and a real or owned virtual display. Do not
  hand routine test setup to the user when it can safely be prepared locally.
- Electron must not run as root. In a root-only container, build as the worktree
  owner, then launch the current unpacked build as an unprivileged user with
  isolated-app start --from-worktree. Preserve Chromium's sandbox; do not add
  --no-sandbox or change host security settings to force a pass.
- When Xvfb is needed, keep it alive for **start → automation → stop**. Wrap the
  complete owning probe/session in xvfb-run, not just the short-lived start command.
- Without Xvfb, an X server such as `Xvnc` (TigerVNC) is an equivalent owned
  display: start your own as the test identity on an unused display number,
  keep it alive for the whole session, and never use the display another user
  or agent already owns. Its command is in the Linux recipes linked below.
- Drive the packaged Electron window with Chromium remote debugging
  (`playwright-core` `chromium.connectOverCDP` to the instance's `controlEndpoint`).
  Attach before the page under test creates its frames: a sandboxed iframe that
  exists before the attach is not listed in `page.frames()`. The desktop's
  credential is readable from the window's own requests
  (`request.allHeaders()`); use it for direct node calls and never write it down.
- Verify the reported instance/ports, packaged identity, renderer assertions and
  cleanup. A launch, skipped case, or screenshot alone is not a journey pass.
  If safe setup cannot work, report the precise missing dependency and attempted
  diagnostics—never a desktop pass based only on browser evidence.

The runnable preflight, root-container and virtual-display recipes are in
[Isolated instances on Linux](docs/isolated-app-instances.md#linux). Keep
shared setup guidance separate from ticket-specific journeys. Temporary
ticket-owned automation does not require a new global package command.

## Linux desktop session behaviour

GNOME remembers what a user allowed per app id, and takes the app id from the systemd scope the asking process runs in,
so it can differ between a start from the app grid and a restart by the app itself. A lock screen, login and reboot
exist only on a real session. A container or headless test desktop shows none of this. A change that relies on any of
it is checked with the installed app on a virtual Ubuntu desktop with a login screen (QEMU/KVM, not headless): after a
restart from the app grid, a restart by the app itself, log out and in, and a reboot. Never on the user's desktop without
him present and told.

A real update of a managed install needs no release. Build the commit twice with two version numbers, in a throwaway copy
with three build-only changes: the `desktop_test` build tag's `testOrigin` for the installer and writer, a `generic`
update feed on that loopback origin, and a disposable signing key. Serve both releases inside the machine, install the
older one through the app's own first start, then update from Settings → Updates ("Receive beta updates" on for a beta).

Remove is checked on the same machine by what it leaves behind, best while an agent is using the screen: the portal's
permission store (`org.freedesktop.impl.portal.PermissionStore`, table `remote-desktop`: `List`, then `Lookup` each id)
holds no grant for the extension's app id, its app file in `~/.local/share/applications/` and its folder under the
node's `extensions/` are gone, and its session program is not running.

## Android emulators

The Android commands are in [autobyteus-android/README.md](autobyteus-android/README.md#build); the device checklist
is in [docs/android_mobile_access.md](docs/android_mobile_access.md).

- **Your own emulator.** Several agents run emulators on this machine. Create your own AVD from an installed image
  (`avdmanager create avd`), give it its own `-port`, address only that serial (`adb -s emulator-<port>`,
  `ANDROID_SERIAL` for Gradle's connected tests) and delete it when you are done. Never stop, wipe or reconfigure an
  emulator you did not start.
- **Headless.** Start it with `-no-window`. A windowed emulator in the background can be throttled by macOS until it
  stops answering `adb shell`.
- **No `uiautomator dump` in landscape.** A UiAutomation session freezes the current rotation: one dump while the
  phone is in landscape sets the system's `user_rotation` to landscape, and the phone then stays there after the app
  releases it. While the app is in landscape, read the window with `dumpsys` and the page through WebView DevTools.
- **Leaving the app cuts its connections.** A few seconds after the app is left, Android closes its connections, and on
  return the WebView can send an unanswered request a second time.

## Browser probes

- A probe owns its stack: free ports, a Nuxt dev server, fresh headless Chrome, and either
  fixture routes or a probe-owned backend and data root. It removes them on success or
  failure; check its cleanup receipt.
- A probe-owned backend must be told the exact origin of the frontend the probe serves
  (`AUTOBYTEUS_ALLOWED_ORIGINS=http://127.0.0.1:<frontend-port>`): a node refuses a page from
  any other localhost port with `REMOTE_ACCESS_ORIGIN_REFUSED`. Choose the frontend port before
  starting the node, and list every frontend on every node a multi-node probe starts. See
  [Allowed Origins](autobyteus-server-ts/docs/features/remote_access.md#allowed-origins).
- A probe-owned backend also needs a launch owner credential, and the page must send it: serve
  the frontend through the Nuxt dev proxy with `AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL` (the
  proxy adds it to every request it forwards) and `AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL`, as
  `pnpm dev` does, or attach it in the probe's browser. The probe's own calls carry it too,
  including the "other window" sockets a case opens from the probe process:
  `autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs` gives the node environment
  (`probeNodeEnvironment`), `ownerHeaders` for HTTP, `ownerSocketUrl` for WebSockets, and
  `attachToBrowserContext` for a desktop window's context (never a phone's). A probe that attaches
  it needs Google Chrome: `chrome-headless-shell` does not send the added header on WebSockets.
- Probes fail on browser errors. A probe whose fixture page renders product components must
  supply every boundary those components reach (GraphQL operations, WebSockets). Shared
  fixture helpers live in `autobyteus-web/tests/e2e/fixtures/`: for a probe that stands in for
  the node with routes, `app-shell-stub.mjs` answers what the app shell asks on every page and
  names each request nobody answered; `full-screen.mjs` gives a probe full screen where headless
  Google Chrome refuses it.
- Pass a fresh `--output-dir`; existing evidence is never overwritten. `--ledger-file`
  (where supported) records each case as it finishes.
- A cold Nuxt dev server re-optimizes dependencies and reloads pages. Warm it up before
  asserting; this is a harness effect, not product behavior.
- Assert DOM, state and API results. Screenshots support the evidence; they are not proof.

## Rules

1. **Test unreleased changes on a worktree build.** Use
   `pnpm --silent isolated-app start --build` (or `--from-worktree`). Builds without
   isolated-launch support are refused with `APP_ISOLATION_UNSUPPORTED`.
2. **Never test against the user's running AutoByteus** or its data (`~/.autobyteus`, the OS
   application-data folders). Only isolated instances, test-owned databases and the
   development stack are test targets.
3. **Use the ports `start` reports** and keep the `instanceId` and `controlPort` for
   browser automation (`CHROME_REMOTE_DEBUGGING_PORT=<controlPort>`,
   `BROWSER_AUTOMATION_ATTACH_ONLY=1`), `restart` and `stop`.
4. **Real provider keys come from the test vault.** Set `AUTOBYTEUS_TEST_VAULT` with the
   test's live gate ([Test vault](#test-vault)). Never read keys from `.env` files or
   environment variables, and never import them into test databases or instances.
5. **Stop what you started**: `pnpm --silent isolated-app stop <instanceId>`, `Ctrl+C` for
   `pnpm dev`. Leave other processes and data alone. `pnpm --silent isolated-app list` should
   show no instance of yours afterwards.
6. **Assertions first.** Prove behavior with assertions, API results and DOM/state checks.
7. **Page dialogs are answered by the agent.** Pass the decision with the action
   (`run-script … --dialog accept|dismiss`, `--prompt-text` for prompts). OS dialogs are
   answered on screen. While one is open, browser commands fail with `PAGE_BLOCKED`.
8. **Linux:** use `--from-worktree`/`--build` or an extracted AppImage, a real or virtual
   display, and `ffmpeg` for recordings; see
   [Isolated instances on Linux](docs/isolated-app-instances.md#linux).
9. **Fix every failure you hit; find its cause first.** Diagnose it on your own worktree:
   read the failing assertion, reproduce it, and find why it fails. The cause shows whether
   your change produced it, so no base-branch run is needed to decide. Run the base only when
   you cannot find the cause, for example to bisect a regression.
   - Caused by your change: it is a defect in the change; route it as a failure.
   - A cause in the test, or a small local fix: fix it in the same branch as its own commit,
     labelled as a baseline fix, and name the test and cause in your report.
   - A product defect not caused by your change and too large for the current work: report
     it to the accountable owner as its own item, with the cause you found. A failure of a
     whole suite or the whole phone probe that no ticket of yours caused is reported the same
     day as an urgent item (its own Task, or confirmed as no regression), and every later
     report that runs it names it with that item, so a new failure is not hidden behind it.

   Never close a failure as "pre-existing" or "flaky" without its cause. A pass when
   rerun alone, under less load or on the base narrows the search; it is not the cause.

10. **Test a runtime switch there and back.** A switch case goes A → B → A (and on to a fourth
    hop where the design allows it), not one hop. What an era leaves behind (a project
    folder, a session binding, a file the next start creates exclusively) shows only when a run
    returns to a runtime it already used. Cover each member kind that has its own start path
    (standalone run, Team member, Org member, delegated copy) with at least one return, and a
    restart between the save and the message of the return.
11. **Prove a PowerShell launcher change on the Windows runner.** A change to
    `scripts/public/docker/autobyteus-docker.ps1` or its modules is run by the Windows
    workflow (Docker launcher on Windows), and the report names the passing run. Parsing and
    text checks are not enough: a PowerShell function that returns a collection arrives
    unrolled (`$null`, a bare value or an array, by its size), and only a run shows it.

12. **Assert what the product defines, and wait for what the assertion reads.** A case that
    checks an order asserts the order the product defines (for a message list, newest
    `createdAt` first, then message ID), computed from the node's own record of each message,
    and never the order the test sent them in: messages of one turn can share a millisecond.
    A check that a receiver saw a message reads that receiver's own conversation (the run the
    message targeted), not a search over every run: the same text sent twice would pass the
    second check on the first message.
    A case that reads something the product writes when a turn or step ends (a raw trace, a
    metadata file) waits for it with `until` and a bounded, labelled limit, and does not read
    it the moment the message that causes it arrives: the write comes after. A `beforeAll`
    that loads something heavy (a Monaco import) gets its own hook timeout, not the default
    10 s. A case that edits a watched file waits until the watcher is up: a line a command
    prints before that ("ready", a crash report) is not that proof, and a watcher never
    reports what was written before it started. Where only the speed of a start decides a
    case, make that start late on purpose in the test, so the mistake fails every time: the
    application devkit's `dev` cases run with `tests/helpers/slow-watcher.mjs`, which starts
    the watcher late and prints a line when it is up: each case asserts the first line and
    waits for the second before its first edit. Load changes when things happen,
    not what happens: a failure that only a slow machine causes is the test's to fix (Rule 9:
    find the cause first), not one to rerun until it passes.

13. **Prove an outside-the-repository path from an empty folder with the tools users have.** The
    application SDK's templates and its packed packages are installed with npm and with the current major
    of pnpm as well as the repository's: pnpm 11 and later fail an install that has ignored build
    scripts (`ERR_PNPM_IGNORED_BUILDS`) where pnpm 10 only warns. `verify-packed-packages.mjs` is that
    check: it runs every template with pnpm 10, 11 and the latest, so a new pnpm default that breaks the
    template fails the SDK `verify` job before a release. It installs pnpm 11 and the latest with npm
    into its scratch folder, so a run always gets the newest pnpm; corepack cannot start pnpm 12 and later.
    By default, `dev` opens the project in Chrome or Edge. For headless tests, use `--no-open`. Set
    `AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE` for a browser at a non-standard path.
    The devkit's engine commands run
    against an extracted released AutoByteus (on Linux an extracted AppImage's `squashfs-root`, given
    with `--autobyteus`) started by the test, with its own data folders and port, never the AutoByteus
    that is running on the machine. A new project created through a local registry is the check
    before the first publish; the release run is the check after it.

14. **Run a release step with the tool it calls, never against a fake that records the argument.**
    A fake `npm` proves the step passes what the test expects, not what npm makes of it. The first
    publish of the application SDK (tag `application-sdk-v0.1.0`) failed because
    `npm publish tarballs/x.tgz` reads a path with a slash and no leading `./` as a GitHub
    `user/repo` and clones it over ssh; the workflow test asserted that very call against a fake, and
    the `verify` job's dry run passed an absolute path. The `publish` step is therefore run verbatim
    (its `run:` block extracted from the workflow) with the real `npm` on `PATH`, the four real
    manifests packed as tarballs in the folder the `download-artifact` step names, a stand-in
    registry on 127.0.0.1 that answers 401 without the token, an `.npmrc` like `setup-node`'s, and
    `NPM_CONFIG_DRY_RUN=true` (npm then does everything but the final `PUT`). `git` and `ssh` are
    failing stubs that record their calls, so a tarball read as a repository fails the case at once,
    offline. The check runs in CI with the tool the step calls: the `verify` job runs it with the
    runner's npm and again with the npm the `publish` job installs (the same `npm@^11.5.1` spec,
    installed under `${RUNNER_TEMP}`; a structure assertion keeps the two specs equal, because a
    floating spec lets a new minor read the step differently first in a tag run), and the check's own
    file is in the workflow's `push.paths`, so a branch that changes only the check still runs it.
    A new release step that hands a path, a name or a flag to a package manager gets the
    same kind of case before it is tagged. A real attempt from a fresh start (the ticket's API-38)
    shows what a local run does not reach: outside GitHub `--provenance` stops at `Automatic
    provenance generation not supported for provider: null`; with `GITHUB_ACTIONS` and no ID-token
    variables at `requires "write" access to the "id-token" permission`; with the variables npm asks
    the endpoint for a token (audience `sigstore`) and then needs Sigstore. So GitHub issuing the ID
    token, Sigstore signing the statement, and npmjs.org accepting the token (valid and not expired,
    the organization's two-factor policy, write permission to create packages in the scope) and
    the provenance (a public repository, the package's `repository.url` naming it) are shown only
    by the first real publish of a new package. The check covers the last of these statically
    (each package's `repository.url`); the rest is the release's own risk: record it as not tested.

15. **A test never depends on a value a release rewrites.** It passes in the change that writes it
    and fails in a later release's dry run. Run the suite with that value already moved, so it fails
    at once: the application devkit's `test` runs with the recorded minimum AutoByteus version
    raised above every real release (`tests/helpers/raised-minimum.mjs` says how a test builds an
    installation).

16. **Prove a fit of pixels at a real scale, not an emulated one.** A check that turns on how the
    layout rounds (a stray scrollbar, a box as high as its text, a 1 px gap or wrap) passes under
    Playwright's `deviceScaleFactor`, which does not round as a screen's scaling or a zoom does. Start
    the browser at the scale (Chrome: `--force-device-scale-factor=<n>` with `viewport: null`, an
    `iframe` giving the exact page size), or use the desktop app's own zoom. Keep scrollbars drawn
    (Chrome: `ignoreDefaultArgs: ['--hide-scrollbars']`) and assert their width, not only
    `scrollHeight <= clientHeight`: both are whole numbers and can be equal while a fraction of a
    pixel is missing.

## Evidence and cleanup

- Keep test artifacts (screenshots, recordings, logs) in the ticket or a test output folder,
  not in the repository root.
- Record in the validation report which layers ran, the exact commands, and anything not
  covered and why.
- Committed evidence is public once pushed. A probe or fixture that records traffic writes no
  query string, header or body that can carry a credential: a phone's access token travels in
  the `?access_token=` of its WebSocket addresses. A throwaway node's token counts too.
- After committing evidence and before handing it on, run `scripts/check_secrets.sh`
  ([RELEASE.md, Secret Gate](RELEASE.md#secret-gate)). On a finding, fix what recorded the
  value and take it out of the unpushed commits; a commit on top leaves it in history.

## Related documentation

- [README: Packaged Electron API/E2E testing](README.md#packaged-electron-apie2e-testing)
- [README: Local full-stack development](README.md#local-full-stack-development)
- [Frontend testing](autobyteus-web/README.md#testing)
- [Server tests](autobyteus-server-ts/README.md#tests)
- [Isolated AutoByteus Instances](docs/isolated-app-instances.md)
- [Secret Management](autobyteus-server-ts/docs/modules/secret_management.md)
