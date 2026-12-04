# Framework Evaluation — Lead Radar (Task autobyteus-36, REQ-010, AC-011)

Written by the implementation engineer at the end of the build (IR-002, design SR-006; touched up in IR-006 for SR-008: the tool count only, the findings stand), from this build's evidence. Platform code was not changed. Where I did not run something live, the row says so.

## What was built on

- Application framework: manifest v5, frontend SDK v6, backend definition v7, from the published `@autobyteus/application-*` 0.1.1 packages and the devkit `autobyteus-app` (`create`, `pack`, `validate`, `start`), in the app's own repository `AutoByteus/autobyteus-lead-radar` (branch `codex/lead-radar-application`).
- Platform features adopted: AGENT execution-resource slot, `configurationFields[]` with the platform vault (`autobyteus-37`), the backend run-event and stream APIs, the app-tool MCP route, the Applications list and "from a file" install (`autobyteus-46`), published packages and devkit (`autobyteus-45`).
- Evidence directories: `evidence/step1-framework-probe/` (five behaviors on a real Codex run), `evidence/implementation/` (clean-clone run of the new repository, rendered screenshots), `evidence/wip-implementation/`.

## Findings

Result column: **Worked** / **Awkward** / **Missing** / **Resolved** (by a delivered Task). "Task?" says whether I propose a framework Task (see below).

| ID | Result | Evidence from this build | Recommendation | Task? |
| --- | --- | --- | --- | --- |
| FW-001 settings and secrets | Resolved by `autobyteus-37`, adopted | Five `configurationFields` (text, choice, multiChoice, number, secret) declared in `application.json`; `devkit validate` accepts them; the isolated server's `GET /rest/applications/<id>/configuration` returns all five with `source`/`state` (default values for unset fields, no key value); the page shows the settings in the Configure panel; the backend reads them through `context.configuration.read()` and the key only through `resolveSecret` (unit tests with a synthetic key; the key appears in no output). **Not run live:** `resolveSecret` inside a real tool handler on a running agent (no model quota during the build); API/E2E should run it | Keep. Add to the docs a worked example of an app-owned tool that uses a secret (Lead Radar's `search_tavily` is one) | Docs (D) |
| FW-002 packages not on npm | Resolved by `autobyteus-45` | `npm ci --include=dev` in a clean clone of the new repository installs the 0.1.1 packages; typecheck, 121 tests, build, validate and release packaging pass (`evidence/implementation/clean-clone-run.txt`) | None | No |
| FW-003 sharing by link | Resolved for sharing by `autobyteus-46` | The release file `lead-radar-1.0.0.tar.gz` (applications folder plus a plain `README.md`, with SHA-256) was extracted and imported into an isolated server by local path; the app and its five fields appeared | None | No |
| FW-004 no AGENT-slot sample | Worked once tried; **Awkward** to find | Step-1 probe: all five behaviors pass on a real Codex run. The only guide is the manifest contract and the two team-based samples | Add an AGENT-slot sample or a section in `custom-application-development.md`: slot declaration, `startAgent`, `caller.bindingId`, termination | Docs (D) |
| FW-005 only text stream events | **Missing** (accepted) | The monitor sees `TURN_STARTED`/`TURN_COMPLETED` and text only. The stage the page shows comes from submitted data, plus elapsed time. The backend cannot see the runtime's own `web_search` calls either, so `queriesRun` is the agent's own report | Tool-activity events (name, start, end, no arguments) in the app event stream would give a true progress display and a check that a search happened | Framework (F2), later |
| FW-006 SQLite helper repeated | **Awkward** | `app-database.ts` repeats Brief Studio's helper; the new repository cannot share code with it | A small storage helper in the backend SDK (open, migrate, transaction) | Framework (F3), later |
| FW-007 run-to-record correlation not taught | **Worked** when known | `launchRequestId` as the search ID needed no binding table, no pending-launch table: `caller.bindingId` → `agentExecution.get(...).launchRequestId` (step-1 probe) | Say so in the docs | Docs (D) |
| FW-008 at-least-once events, no dedupe guidance | **Awkward** | Handlers are written to be idempotent by the conditional `UPDATE … WHERE status='running'` rule; a unit test replays each terminal path | Document the delivery guarantee and the conditional-update pattern | Docs (D) |
| FW-009 no signal after a restart | **Missing** (accepted) | After a restart the run is restored idle with its binding ATTACHED; the app cannot tell idle from working. Lead Radar fails the search as `interrupted`, terminates the run on start (DS-006), and the README says so. Unit-tested against a fake framework; **not run live** (restart check left to API/E2E) | An "agent run restored/idle" signal, or a way to ask whether a run is working | Framework (F2), later |
| FW-010 launch-failure handling not taught | **Worked** | A failing launch is one `findByLaunchRequestId` lookup and a conditional update; unit-tested. In the standalone host a real launch hit the runtime's usage limit: the run failed after 4 s and the page showed the fixed message with the runtime's own detail (`evidence/implementation/screenshots/shot-after-start.png`) | Document | Docs (D) |
| FW-011 startup screen replaces `#app-root` | **Awkward** | The page builds all its DOM in `onBootstrapped` and works in the standalone host and the isolated server | Document in the frontend SDK section | Docs (D) |
| FW-012 fresh worktree build order | **Awkward**, now only for platform work | The app no longer needs it: the new repository installs from npm. Building the AutoByteus branch for the fresh-clone check still needs the build order, then a second `pnpm install` | None for apps | No |
| FW-013 `multiChoice` accepts `[]` even when `required` | **Awkward** | The `platforms` field is required with at least one site, and the platform accepts `[]`; `SearchSettingsService` refuses at the search ("Choose at least one site to search in Lead Radar's settings."), with a unit test | Validate `required` multiChoice as non-empty in the platform | Framework (F1), small |
| FW-014 apps in their own repository could not be installed by link | Resolved by `autobyteus-46` (list and file install) | See FW-003 | None | No |
| FW-015 page not told when settings are saved | **Awkward** | The page re-reads settings on load, on focus, on `visibilitychange` and before each start. A change made in the Configure panel shows when the user returns to the page. **Not measured:** the delay in a real Studio window | A "configuration changed" event for the frontend | Framework (F1), small |
| FW-016 tool schemas cannot state lengths or sizes | **Awkward** | The real parser refuses `minLength`, `maxLength`, `maxItems`; every limit (query 400 characters, 5 drafts, 5 companies, the settings' lead limit) is enforced by the handler with a refusal the model can read, and the tool description states the limit. Unit tests cover each refusal | Accept `minLength`, `maxLength`, `maxItems` in the declaration (JSON Schema has them; I did not check each runtime's tool-schema support) | Framework (F1), small |

New in this build:

| ID | Result | Evidence | Recommendation | Task? |
| --- | --- | --- | --- | --- |
| FW-017 `NODE_ENV=production` skips the devkit | **Awkward** | `npm ci` in this container installed no dev dependencies, so `autobyteus-app` was missing; `npm ci --include=dev` fixed it. The devkit is a dev dependency by design | State `--include=dev` in the docs' build section (the app's README says it) | Docs (D) |
| FW-018 test runner and npm | Environment note | `vitest` ^4 crashed npm 10.9.9 during install (arborist); the app pins `vitest` ^3.2.4. Not a platform finding | The docs' test section could name a tested runner and version | Docs (D) |
| FW-019 backend routes need the page token | **Awkward** | Calling an app's backend query from outside the page worked only through `/rest/application-pages/<app>/<token>/backend/queries/<name>`; I found the path by reading the server. This matters for API/E2E | Document the route and how a test obtains a token | Docs (D) |
| FW-020 devkit `start --autobyteus` accepts a built server folder | **Worked** | The standalone host ran Lead Radar against `autobyteus-server-ts` built from the branch, with seeded data, for the rendered checks | Document as the way to run an app against a source build | Docs (D) |
| FW-021 pack and validate | **Worked** | `autobyteus-app pack` then `validate --target package` pass in the clean clone; the engine target also passed against the server folder; the release script packs only `applications/lead-radar/` and plain root files (README) | None | No |
| FW-022 app tool declarations in `application.json` | **Worked** | Seven tools declared after SR-008 (`prototype/sr008/agent-tools.json`; six before, `prototype/sr005/`), each handler receives the caller binding, and the declarations pass the real parser | None | No |
| FW-023 reserved platform tool names are checked only when the node starts | **Awkward** | Lead Radar's tool `read_page` collided with the platform's own browser tool `read_page`. `autobyteus-app pack`, `validate --target package` and every unit test passed; the node refused the application only at start: "Application setup is required: lead-radar: application tool 'read_page' collides with a platform/static Agent Tools MCP adapter" (`application-definition-runtime-readiness.ts`; `evidence/implementation/node-start-read-page-collision-ir006.txt`). Fixed by renaming the tool to `read_web_page` (design SR-009); a unit test now lists the reserved names. (The Solution Designer asked for this as "FW-017"; that ID is already used above, so it is FW-023.) | Publish the reserved names, or let the devkit's `validate` check them (the devkit has no copy of the platform's list) | Docs (D) or devkit, small |

## What worked, in short

The AGENT slot, the app-tool route with the caller binding, `launchRequestId` as the record key, the per-app SQLite with migrations, `configurationFields` with the vault, the devkit's create/pack/validate/start, and installing from a release file. None blocked the build. No platform code was changed.

## What was awkward or missing, in short

Three small contract gaps (FW-013, FW-015, FW-016), two behavioral gaps the app works around (FW-005 no tool activity, FW-009 no restart signal), one code-sharing gap (FW-006), and a set of documentation gaps (FW-004, 007, 008, 010, 011, 017–020).

## Proposed framework Tasks (none blocks Lead Radar)

Order: none is a prerequisite of this ticket. Proposed in this order of value to application builders.

- **D. Documentation Task.** Update `docs/custom-application-development.md` and the samples with: an AGENT-slot walk-through and `launchRequestId` as the record key (FW-004, 007, 010); idempotent run-event handlers with the conditional-update pattern (FW-008); building the page's DOM in `onBootstrapped` (FW-011); `npm ci --include=dev` and a tested test-runner version (FW-017, 018); the page-token backend route and running against a source build with `--autobyteus <server folder>` (FW-019, 020); a worked secret-using app tool (FW-001); the list of tool names an application may not use, or a devkit check for it (FW-023).
- **F1. Three small contract changes.** Accept `minLength`, `maxLength`, `maxItems` in app tool schemas (FW-016); reject `[]` for a required `multiChoice` (FW-013); emit a "configuration changed" event to the application page (FW-015). Each is small and independent.
- **F2. Run observation for applications.** Tool-activity events in the app event stream (FW-005) and a restored-run signal (FW-009). Needs its own requirements and design.
- **F3. Storage helper in the backend SDK** (FW-006). Needs its own design.

The Solution Designer sends these through the Project Task Manager (`follow-ups.md` rows FU-001..FU-004 carry the text).
