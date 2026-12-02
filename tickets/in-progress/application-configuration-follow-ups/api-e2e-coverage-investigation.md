# API/E2E Coverage Investigation — application-configuration-follow-ups (autobyteus-39), Round A

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002; REQ-001…REQ-007 / AC-001…AC-008 approved for Round A)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec (required on every route): `design-spec.md` (SR-002, Round A)
- Supplemental Task Artifacts: `probes/sandbox-origin-probe.mjs`, `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `probes/IMP-11-isolated-page-probe.mjs`, `evidence/SD-01…`, `evidence/SD-02…`
- Design Review Report: `design-review-report.md` (ARCH-REV-001 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review CRR-002 Pass (`/code_reviewer`, run `code_reviewer_e480c0ba8e6c490d9a3acd03f5e17d31`), Medium / High, route Code Review → API/E2E
- Prior Investigation Reviewed: None (first round)
- Latest Authoritative Investigation: this file
- Commit under test: `578523e59c` (product code `8bc8a19c1f`; later commits add ticket documents only). Base `origin/personal` @ `a337db18e7`.

## Current Requirement And Design Basis

Round A isolates an application page from the node. The page runs in an opaque origin (iframe `sandbox="allow-scripts allow-forms allow-modals"`, `allow="clipboard-write"`, plus the same sandbox in a `Content-Security-Policy` header on page assets, icons and `routes/*` responses). Its only node endpoints live under `/application-pages/<applicationId>/<pageToken>` (REST `assets`, `backend/{queries,commands,graphql,routes/*}`; WebSocket `backend/notifications`, `backend/routes/*`, `agent-communication/*`). The node admits `Origin: null` only on those route patterns (or `OPTIONS` by the page path), one decision for the origin hook and the CORS grant; the token hook runs after the access gate and answers 404 `APPLICATION_PAGE_NOT_FOUND` for a wrong token. Studio gets `{ pagePath, entryAssetPath }` from `GET /rest/applications/:id/page`, and the handshake accepts the page by window and origin `"null"`. Old routes and `entryHtmlAssetPath` are removed. Page tokens are redacted in server logs and in the desktop log (CR-001).

What must be proven (QR-001, QR-002):

- In the real desktop (Electron) and in a real Chromium host, a script in the page cannot reach `/graphql`, Studio REST, an owner action, a Studio WebSocket or another app's page, **and the node itself refuses** the same requests sent with `Origin: null` plus the owner credential (AC-001, AC-003).
- The maintained apps as built from the base branch (Brief Studio, Socratic Math Teacher) and the configuration fixture still start, call their backends, receive notifications, use backend WebSockets and talk to their agents (AC-002; QR-002).
- Previewed HTML files and extension pages gain nothing (AC-004). The entry URL opened top-level still runs with origin `null` (AC-005). Devkit `dev --host studio` works (AC-006). Reload, re-entry, removal, node restart (AC-007). Docs state the contract (AC-008).
- The design's two escalation triggers: Electron's Chromium sends `Origin: null` from the sandboxed frame; the desktop attaches the owner credential to that frame's requests. If either fails, it is a `Design Impact`.
- No page token in the desktop log or the server log, including Brief Studio's persisted `[BriefStudio]` lines (CR-001, NA-8).

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (use an app), SCN-002 (page code calls node APIs), SCN-003 (handshake), SCN-004 (other `null`-origin content), SCN-005 (devkit). SCN-006…SCN-008 are Rounds B and C.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A node restart while an app is open (design "residual risk"): the real trigger is a restart of the isolated instance (`isolated-app restart`), then the app's calls and the re-entry.
  - The app removed while open: package removal through the real import/removal API of the node, then Studio's reload.
  - A previewed HTML file opened through the real Studio file viewer (`HtmlPreviewer.vue`, `/rest/workspaces/<id>/static/…`), not a hand-built frame.
  - A page script's own WebSocket calls to its notifications and backend routes (the SDK's real transport) alongside the refused ones.
  - The page token is never typed by anyone: it reaches the page only through the descriptor and the bootstrap, so a token guessed by other content is the only attack shape (no test where a page "learns" another app's token, which real use does not produce).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded for Round A.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 opaque page, admission only on page paths, token | Changed | design DS-001…DS-003, IMP-05, IMP-11, CRR-002 | Desktop proof (Electron), real Chromium probe, built-server E2E with crafted `Origin: null` requests |
| BEH-002 handshake by window and `"null"` origin; transport under the page path; built bundles unchanged | Changed | IMP-03, IMP-11 | Maintained apps as built from base in the real desktop |
| BEH-003 other `Origin: null` content refused | Preserved | NAS-49/NAS-50 (unit), IMP-08 | Real previewed HTML file in Electron; extension-page-shaped crafted request at the node |
| BEH-004 devkit/owner programmatic access | Preserved | IMP-08 `application-reload-repair` | `autobyteus-app dev --host studio` run against a real node |
| Old routes and `entryHtmlAssetPath` | Removed | Removal plan | Search for callers (done in code review); built-server E2E asserts the old paths answer 404 |
| Desktop log redaction (CR-001) | Added | IMP-14 | Real desktop log search after the maintained apps ran |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes (small) | `ApplicationPageTokens` | unit | none | — |
| API / transport / contract | Yes | page REST/WS routes, descriptor route, CORS, origin rule, CSP, removal of old routes | unit (Fastify inject), integration (real worker through page routes), 5 changed E2E | real sockets and a real browser at the origin/CORS/CSP boundary; restart rotation; old-route removal on a built server | built-server E2E (new durable), real Chromium probe |
| Frontend component / state | Yes | `ApplicationSurface.vue`, `ApplicationIframeHost.vue`, launch descriptor, transport | web specs (jsdom) | the real iframe, real handshake, real SDK bundles | Chromium probe, Electron |
| Browser integration / user journey | Yes | sandboxed iframe, opaque origin, module-script CORS fetch, WebSockets | IMP-11 (headless Chromium, 1 fixture app) | maintained apps; top-level open; reload/re-entry/removal | durable web probe (promoted IMP-11 + AC-005/AC-007) |
| Authentication / session / permissions | Yes | owner credential vs. page token; gate-before-token | unit | Electron credential attacher on the sandboxed frame (trigger 2) | Electron |
| Desktop renderer / web-equivalent UI | Yes | Studio setup page → Enter → app | web specs | real Studio build | Electron |
| Desktop shell / Electron-specific integration | Yes | Electron's Chromium sends `Origin: null` (trigger 1); `NodeCredentialAttacher` on frame requests (trigger 2); desktop console/load log redaction (CR-001) | `rendererConsoleDiagnostics.spec.ts` (IMP-14) | everything real | **Electron run (required)** |
| Process / lifecycle | Yes | token rotation on restart; removal while open | none | restart behavior | Electron `isolated-app restart`, built-server E2E restart |
| Persisted-data transition | No | nothing stored | — | — | — |
| Worker / queue / distributed coordination | No | the gateway and worker are unchanged | integration | — | — |
| External integration | Yes (small) | agent runs through the apps with a real model (test vault) | none | the model-facing path is unchanged by this change; used only to make the apps talk to their agents | Electron with the test vault (read-only) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups` (branch `codex/application-configuration-follow-ups`)
- Project type and runtime stack: pnpm monorepo, TypeScript; Fastify server (`autobyteus-server-ts`), Nuxt 3 + Electron renderer (`autobyteus-web`), application SDK packages; vitest, node `--test`, Playwright-core probes.
- Project testing guideline path(s): `TESTING.md` (root; read: test layers, "Environment-specific setup: headless Linux and containers", "Browser probes", "Test vault", server test isolation, "Clean environment elsewhere"). No closer `TESTING*.md` found for the changed packages.
- Conflicting, missing, or unclear project instructions: none. Environment: this shell is root in a Linux aarch64 container (`/.dockerenv`); `TESTING.md` and `docs/isolated-app-instances.md#linux` say Electron must not run as root, with Chromium's sandbox preserved: build as root (the owner), launch as an unprivileged numeric UID under an owned virtual display. `Xvfb`/`xvfb-run` are not installed; the container already has `/usr/bin/Xvnc` (TigerVNC), which is an X server: the run starts **its own** Xvnc display on a free display number and port, and never touches the existing `:99` (owned by `vncuser`).
- Changed build-input paths (the guideline's list compared with `git diff --name-only <base>...HEAD`): `None` in build inputs: the diff touches no `package.json`, lockfile, compiler/bundler configuration or workflow file. It adds a `src` file to `@autobyteus/application-sdk-contracts` (a type) and a `package.json` script is **not** changed by the code under test. The durable probe this round adds (`autobyteus-web/package.json` script) will be a build-input change by this validation itself and is checked by the web guards. The fresh-start build case (`API-40`) is therefore planned only if a later round changes dependencies; the Electron build below (`API-20`) is the release-job build command on this commit and is a stronger check than the web typecheck.
- Required environment variables or secrets available: `Yes`: `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` is `READY` with `provider.anthropic.api-key` configured (value never read or recorded).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md`, `DESIGN.md`, `RELEASE.md` | repository rules | read `TESTING.md` before planning; real provider keys only through the test vault |
| `docs/isolated-app-instances.md` (Linux, root-only containers) | how to launch the real Electron build | `pnpm isolated-app start --from-worktree` after `pnpm -C autobyteus-web build:electron:linux`; non-root numeric UID, private HOME/TMPDIR/runtime, owned display, canonical stop |
| `autobyteus-web/scripts/isolated-app/cli.mjs` | launcher (`node` directly, since the unprivileged user cannot use root's pnpm shim) | JSON on stdout; `controlPort` is Chromium remote debugging on `127.0.0.1` |
| `.github/workflows/release-desktop.yml` (`build-linux-arm64`) | the build command and its environment | `prepare-build-trust.mjs build-only`, `GITHUB_REPOSITORY`, pinned Go 1.27.4 (`GOTOOLCHAIN=local` with the cached toolchain first on `PATH`) |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs`, `autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs` | existing browser probe pattern (owned backend, Nuxt dev, `AUTOBYTEUS_ALLOWED_ORIGINS`, owner credential) | reused for the durable web probe |
| `tickets/…/probes/IMP-11-isolated-page-probe.mjs` | implementation's probe | reused as the base of the durable web probe |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | importable package of the configuration fixture app | reused for the server E2E and both probes |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | worktree | `pnpm -C autobyteus-server-ts test:integration:prepare` (and the Electron build's own `prepare-server`) | serial with every other build in the worktree | `dist/app.js` present | none |
| Electron Linux build | `autobyteus-web` | `/root/.autobyteus-e2e/a39/build-electron.sh` (job steps: build-only trust, Go 1.27.4 on `PATH`, `pnpm build:electron:linux`) | 10–20 min; untracked output (`electron-dist/`, `resources/server`) | `electron-dist/linux-arm64-unpacked/autobyteus` | the outputs are untracked build products; left in place |
| Owned virtual display | n/a | `Xvnc :<free> -SecurityTypes None -localhost yes -rfbport -1 …` run as the test UID for the whole session | not the existing `:99` | `xdpyinfo`-free check: the display socket exists | killed with the session |
| Isolated Electron instance | worktree | `node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree` as the test UID, private HOME/TMPDIR/XDG_RUNTIME_DIR, `AUTOBYTEUS_TEST_VAULT` forwarded | own control and server ports, own data root | JSON `ok:true`, `GET /rest/health` | canonical `stop <instanceId>`; check `list`, closed ports, removed data root |
| Probe-owned node + Nuxt dev + headless Chromium | worktree | the durable web probe | free ports; own data root | probe's own waits | the probe's `finally` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Brief Studio, Socratic Math Teacher packages built from the base branch | `autobyteus-app pack` of the unchanged `applications/*` sources (diff against base is empty for `applications/`, the frontend SDK, backend SDK and devkit; `sdk-contracts` gains one type file) | built into a test-owned folder; imported by GraphQL `importApplicationPackage` (LOCAL_PATH) from the Studio renderer | removed with the instance |
| Configuration fixture app + an "attack page" bundle (real frontend SDK, bundled by esbuild as the devkit does) | `buildConfigurationProbePackage` + the IMP-11 page source | test fixture only | removed with the instance |
| Owner credential for direct-to-node checks | captured from the desktop's own requests to the node (`requestWillBeSentExtraInfo`, the header the attacher adds); held in probe memory, redacted from every evidence file | the instance is test-owned | never written |
| Model access for the apps' agent runs | test vault, read-only, `claude-haiku-5-5` through the AutoByteus runtime | one short run per app; no key value read | none |
| HTML file for the preview | a file in a test-owned workspace folder opened through Studio's file viewer | test-owned folder | removed |
| Page token | derived by the node per process | evidence files redact it (path segment replaced) | — |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design spec "Persisted Data / State Transition Decision"; implementation handoff "Persisted Data Transition Check").
- Evidence planned: none needed beyond AC-007's restart (tokens are per process; losing them on restart is acceptable if re-entry works).
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/api/rest/application-pages.test.ts` (NAS-18, NAS-47…NAS-50, token, NA-1 + log) | admission table, token hook, descriptor, CORS, WS upgrades with Fastify inject | AC-001, AC-003, AC-004 | Still Valid | IMP-05; names checked against `design-spec.md` | Rerun at HEAD (`API-02`) |
| `…/tests/unit/api/security/application-page-origin.test.ts`, `…/remote-access/redact-sensitive-url.test.ts` | rule by route pattern / `OPTIONS` path; token redaction | REQ-002, NA-8 | Still Valid | IMP-05 | Rerun (`API-02`) |
| `…/tests/architecture/node-access-boundaries.test.ts` | every NAS ID is named by a test; gated WebSocket registrations | design Change Scope | Still Valid | code review ran it | Rerun (`API-02`) |
| `…/tests/integration/application-backend/*`, `…/application-configuration/*` (moved to page paths) | real worker through the page routes, Brief Studio built package | AC-002 (server side) | Still Valid | IMP-07 | Whole `test:integration` (`API-04`) |
| `…/tests/e2e/runtime/application-reload-repair.e2e.test.ts`, `…/request-origin-and-phone-routes.e2e.test.ts`, `…/applications/application-configuration.e2e.test.ts`, `…/runtime/agent-runtimes-running-agents.e2e.test.ts`, `…/runtime/application-import-codex-launch.e2e.test.ts` | built Studio through the page routes; null-origin refusal on every WebSocket family | AC-004, AC-006, AC-007 | Still Valid | IMP-08 | Rerun (`API-05`) |
| `autobyteus-web/components/applications/__tests__/ApplicationIframeHost.spec.ts`, `ApplicationSurface.spec.ts`, `utils/application/__tests__/*`, `stores/__tests__/applicationStore.spec.ts`, `electron/__tests__/rendererConsoleDiagnostics.spec.ts` | handshake by window, descriptor fetch, transport under the page path, desktop log redaction | BEH-002, CR-001 | Still Valid | IMP-03, IMP-14 | Rerun at HEAD (`API-03`) |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` (moved to the page paths) | configuration journey in real Chromium | autobyteus-37 AC-002…AC-004 | Still Valid | IMP-08 style update | Rerun once (`API-12`); it exercises the page's own backend path |
| `tests/e2e/…/deepseek-harness-live.e2e.test.ts` (gated live) | descriptor route edit | none | Out Of Scope (gated live; needs a DeepSeek key the test vault lacks) | — | none |
| No test: a built Studio with real sockets, crafted `Origin: null` requests (REST, preflight, WebSocket upgrade) against the live gateway and a real worker; removal; restart rotation | gap | AC-001, AC-003, AC-004, AC-007, QR-001 | — | — | **Add** `API-10` |
| No test: real-Chromium host proof as a repository probe (it exists only as the ticket's temporary IMP-11) | gap | AC-001, AC-003, AC-005, AC-007 | — | — | **Add** `API-11` (promote IMP-11, extend) |

## Planned Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | REQ-001…REQ-007 | typecheck of server, web, Electron; sdk-contracts tests | Reused | IMP-13 (`8bc8a19c1f`: both typechecks at baseline, sdk-contracts tests) | the diff `8bc8a19c1f..578523e59c` is ticket documents only |
| API-02 | AC-001, AC-003, AC-004; NAS-18, NAS-47…NAS-50 | server unit + architecture | Existing Test | `vitest run tests/unit/api/rest/application-pages.test.ts tests/unit/api/security tests/unit/remote-access/redact-sensitive-url.test.ts tests/unit/api/rest/application-backends-prefix.test.ts tests/architecture --testTimeout=60000` | IMP-05 ran before IR-002 touched `application-pages.ts` |
| API-03 | BEH-002, CR-001 | web specs, web guards, Electron main specs | Existing Test | `NUXT_TEST=true pnpm exec vitest run components/applications utils/application stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts`, guards, `electron/__tests__/rendererConsoleDiagnostics.spec.ts` | IR-002 changed `ApplicationSurface.vue` after IMP-03 |
| API-04 | all (regression) | whole `test:integration` | Existing Test | `pnpm -C autobyteus-server-ts test:integration:prepare` then `test:integration` | the handoff and `TESTING.md` require it; Round A moved routes under suites outside the folders IMP-07 ran |
| API-05 | AC-004, AC-006, AC-007 | built-server E2E: five changed suites + node-access | Existing Test | `vitest run` the five suites + `tests/e2e/node-access` under `env -i` | confirm after IR-002; IMP-09's whole-suite failures are the container's (reused as the baseline) |
| API-06 | descriptor type, generated GraphQL | `pnpm -C autobyteus-web codegen:check` | Existing Test | codegen:check | implementation did not run it (hand edit of `generated/graphql.ts`) |
| API-10 | AC-001, AC-003, AC-004, AC-007; QR-001 | built Studio server child process, real worker, real sockets | Durable | new `tests/e2e/applications/application-page-isolation.e2e.test.ts`: with the owner credential and `Origin: null`: own page reachable (assets with CSP, query, command, GraphQL, `routes/*`, three WebSockets, preflight grants `null`); `/graphql`, Studio REST, owner action, Studio WebSocket refused 403; another app's page 404; guessed token 404; no credential 401; no Origin and no token 404; old routes 404; package removal → descriptor 404; restart → old token 404 and the new descriptor works | the node-side proof of QR-001 over real sockets |
| API-11 | AC-001, AC-003, AC-005, AC-007 | real Chromium + Nuxt + built node | Durable | promote IMP-11 to `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` (`test:e2e:application-page-isolation`) and add: entry URL opened top-level (origin null, no node access); reload and re-entry keep working; removal makes the page's calls refuse | repository-resident browser proof independent of Electron |
| API-12 | autobyteus-37 AC-002…AC-004 (regression) | configuration probe | Existing Test | `pnpm -C autobyteus-web test:e2e:application-configuration` | the probe's backend calls moved to the page path |
| API-20 | trigger 1, trigger 2; AC-001 | Electron build and launch; Electron's Chromium; credential attacher | Journey | `build-electron.sh`; `isolated-app start --from-worktree` as an unprivileged UID in an owned Xvnc display; from a page script in the sandboxed frame, read the node's view of the request: `Origin: null` (node-side log/echo) and the `Authorization` the attacher adds (captured through `requestWillBeSentExtraInfo`) | the escalation triggers the design set for API/E2E |
| API-21 | AC-001, AC-003, AC-005, AC-007 | Electron, an "attack page" app | Journey | import the attack app (real SDK page that attempts `/graphql`, Studio REST, owner action, Studio WebSocket, another page, `localStorage`, parent DOM) and a second app; enter, read results from the frame; same calls straight to the node with `Origin: null` and the captured credential; app A→B page path; entry URL opened top-level; reload, re-entry, package removal, `isolated-app restart` | AC-001/003/005/007 in the real desktop |
| API-22 | AC-002; REQ-005; QR-002 | Electron, maintained apps built from base | Journey | build Brief Studio and Socratic Math Teacher; import; set the execution-resource slot (`claude-haiku-5-5` through the test vault); Enter; Brief Studio: create a brief, launch a drafting run, see notifications; Socratic: start a lesson, live tutor over agent communication; configuration fixture app: backend query and its WebSocket route | the already-built apps work unchanged |
| API-23 | AC-004; REQ-004 | Electron, previewed HTML file | Journey | a test-owned workspace with an HTML file whose script calls the app page path (with a real token), `/graphql`, Studio REST, a Studio WebSocket; open it in the Studio file viewer; results read from the preview frame | previewed user content in the real desktop |
| API-24 | NA-8, CR-001 | desktop log and server log | Journey | after API-21/22/23 stop the instance and search the isolated instance's log files, the desktop log and the server logs for every page token seen; Brief Studio's `[BriefStudio]` persisted lines checked for `source=` | the token must not be persisted |
| API-25 | AC-006; REQ-006 | devkit against a real node | Journey | `autobyteus-app dev --host studio` for a fixture project against the isolated node (import, reload, app opens in Studio) | programmatic owner access preserved |
| API-26 | AC-008; REQ-007 | docs | Journey | read `application-bundle-iframe-contract.md`, `docs/custom-application-development.md`, `node_access_model.md`, `GLOSSARY.md` for the isolation contract, token and NAS scenarios | docs review |

- Test progress log needed (more than one case, or a case that runs long): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10 | `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts` | The node-side refusal (QR-001) is proven only through Fastify inject and `Origin: null` shapes in unit tests. A regression that breaks CORS or WebSocket admission on a real listener, or that restores an old route, needs a built-server test with real sockets and a real worker |
| API-11 | `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` (+ `autobyteus-web/package.json` script `test:e2e:application-page-isolation`) | The implementation's IMP-11 is a ticket-only probe; the browser-level proof (opaque origin, handshake, refusals, top-level, reload) belongs in the repository beside `application-configuration-probe.mjs` |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| None | — | — | The five changed E2E suites and the moved integration tests already follow the page paths |

## Durable Coverage To Remove

None. The implementation already removed assertions on the old routes and `entryHtmlAssetPath` (IMP-03, IMP-07, IMP-08); no stale test found by searching the tests for `entryHtmlAssetPath`, `expectedIframeOrigin` and `/rest/applications/<id>/backend/(queries|commands|graphql|routes)`.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (autobyteus-web), packaged worktree build, Linux aarch64.
- Testing guideline, README, or development instructions used: `TESTING.md` "Environment-specific setup: headless Linux and containers"; `docs/isolated-app-instances.md#linux`.
- Web-equivalent behavior: Studio renderer (Applications → setup → Enter), the app iframe, the handshake and every page call. Proven in Electron, not only in the browser probe, because the credential attacher and `Origin: null` handling are Electron-specific (triggers 1 and 2).
- Shell-specific or lifecycle behavior: the sandboxed frame's `Origin`, the session `webRequest` credential attacher, the desktop log redaction (`console-message` and `did-fail-load`), node restart through the isolated launcher.
- Chosen validation approach and why it fits the project: a ticket-owned Node automation (probe) run for the whole session inside its own Xvnc display as an unprivileged UID; it starts the isolated instance with the canonical launcher, drives the renderer through Chromium remote debugging (`playwright-core` `connectOverCDP`, as the browser-automation tool does), and stops the instance canonically. Temporary ticket-owned automation needs no global package command (`TESTING.md`).
- Server/frontend setup when browser validation is used: the Electron instance embeds its own node and renderer. The durable web probe (`API-11`) owns its node and Nuxt dev server.
- How the run avoids disturbing an already-running desktop application: own control/server ports, own data root (`--data-root`, test-owned), own HOME/TMPDIR/runtime, own display; no `pkill`; the existing Xvnc `:99` and other agents' processes are untouched.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: (1) `test:integration:prepare`; (2) Electron build (serial); (3) own Xvnc; (4) as the test UID: `isolated-app start --from-worktree` then the probe; (5) canonical stop.
- Environment choices that materially affect the run: unprivileged UID, Chromium sandbox on (no `--no-sandbox`), `AUTOBYTEUS_TEST_VAULT` forwarded to the instance, English locale.
- Health / readiness checks: launcher JSON; `GET /rest/health` from the renderer; Studio rows visible.
- Seed data / fixtures: above.
- Test identities, authentication, permissions, or session state: the instance's own owner credential (held by the desktop; captured from its request headers for direct node checks).
- Requirement-linked journeys or scenarios: `API-20`…`API-25`.
- DOM, screenshot, log, API, process, or other evidence to capture: result JSON with the page's own observations, screenshots of the setup page and the entered apps, the node's refusal lines (token redacted), desktop log excerpts, launcher JSON and `list`/ports after stop.
- Owned processes and temporary state to clean up: the instance (canonical stop), Xvnc, test data root, base-app build folders.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real **extension page** frame in the Electron window | An extension installs only from a signed catalog fetched from the project's catalog URL; a test-owned instance cannot install one without the signing key. The extension frame's request shape (sandboxed iframe, `Origin: null`, the owner credential attached by URL) is the same as a previewed HTML file, which is run for real (`API-23`). It additionally has CSP `connect-src 'none'` in the browser | The node sees the same request either way; the node-level refusal is proven with extension-shaped crafted requests (NAS-50, `API-10`) | No | Recorded in the report; the Solution Designer decides whether the equivalence is enough |
| Phone (`/mobile`) rendering of apps | Out of scope (F-10) | none | No | none |
| Other desktop platforms (macOS, Windows) | not available here | the sandbox/CSP behavior is Chromium's; Electron on Linux covers the same Chromium family | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None at planning time | — | — | — |

## Plan Updates During Execution

Evidence found while running changed the plan in these ways (the report's Round section has the same list with the reasons):

| Change | Evidence | Effect on the plan |
| --- | --- | --- |
| `API-22` imports Brief Studio and Socratic Math Teacher through `autobyteus-app dev --host studio` (`API-25`) from test-owned copies of their projects with the agent teams' default runtime rewritten to a fake local model | Without a Codex sign-in an app whose default runtime is `codex_app_server` is quarantined at import and its setup page cannot load (503): `follow-ups.md` FU-001. Imported first, then configured, the first app lost the race and the second won it: not repeatable | The maintained apps still run as built: their UI and backend bundles are compared byte for byte with the maintained build (identical, bundler path comments aside). `API-25` and `API-22` become one flow |
| The devkit gets the owner credential through a preload (`probes/devkit-owner-credential-preload.mjs`); the unmodified devkit is also run once | The devkit's Studio client sends no credential and every node requires one: HTTP 401 (FU-002) | `API-25` proves REQ-006 (owner access unchanged) and records the pre-existing limitation |
| Added `API-21-top-level` as its own case; the entry URL is opened as the Studio window's top-level document | Electron answers `Target.createTarget` "Not supported" | AC-005 in the real desktop, plus the headless-Chromium probe `API-11` |
| Added `API-24-failload` | CR-001 has two sites; the second (`did-fail-load`) had only a unit spec | real-desktop check with a frame whose load is made to fail |
| Added `API-10m` negative controls | A new durable test must be shown to fail when the rule or the token check is removed | mutate the built `dist`, run `API-10`, restore |
| `API-24` also presses the in-app **Reload application** action | the control panel's reload is the user's reload (`startFreshHostLaunch`) | AC-007 "reloaded" covers both a Studio reload and this action |
| The real extension page frame stays `Not Tested` | An extension installs only from a signed catalog; its frame has `connect-src 'none'`, and its request shape is the previewed file's | covered by `API-23` (same shape) and `API-10c`/`API-10d` (node side) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added: `API-10`, `API-11`)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: `TESTING.md` exists. It changes only if a general rule emerges (the Linux/Xvnc root-container recipe is already described; if running Electron with `Xvnc` instead of `Xvfb` works it is worth one line).
