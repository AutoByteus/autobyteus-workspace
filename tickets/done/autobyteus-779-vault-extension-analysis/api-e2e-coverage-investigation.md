# API/E2E Coverage Investigation — autobyteus-779

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results,
confidence scores and the broader-validation decision are in
[api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md).

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-008)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md) (SR-009)
- Design Spec: [design-spec.md](design-spec.md) (SR-009, Ready)
- Supplemental Task Artifacts: [analysis-report.md](analysis-report.md), [prototype/](prototype/) (P-1)
- Design Review Report: [design-review-report.md](design-review-report.md) (ARCH-REV-003 Pass)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md) (IR-002)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md)
- Code Review Report: [code-review-report.md](code-review-report.md) (CRR-001 Pass, 9.95/10, CR-001 Low docs)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Delivery Revision Record: N/A (first API/E2E round)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review pass CRR-001 (Medium / High), from `/code_reviewer`
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file
- Commit under validation: `306b6dd4ca` (code = `985c2c1340`; `9b0e37e1bd` and `306b6dd4ca` change only `tickets/`)
- My checkout: `git clone --no-local` of the ticket worktree at `/private/tmp/a779/repo`, branch `api-e2e-779` at
  `306b6dd4ca` (own-worktree rule: nothing runs in the ticket worktree)

## Current Requirement And Design Basis

- REQ-003 / AC-003: an isolated instance started for testing with `--edit-test-vault` saves provider keys from
  Settings → API keys into the selected test vault; every automated test server and live suite stays read-only
  (`SECRET_VAULT_READ_ONLY`). Journey on a throwaway vault with fake keys, never `~/.autobyteus-test/vault`.
- REQ-004 / AC-004: a live test refused for credentials or credits names the test-vault secret ID and the replace
  step, value-free.
- REQ-005 / AC-005: product vault behavior unchanged (existing suites).
- Design SR-009: the edit setting `AUTOBYTEUS_EDIT_TEST_VAULT` is honored only from the server process's launch
  environment, captured and deleted by `test-vault-edit-intake.ts` before `AppConfig` loads the data folder's `.env`
  (DI-001). Check order in `selectSecretVaultSource`: blank → application; real app data → ignored; non-`true` →
  `TEST_VAULT_EDIT_SETTING_INVALID`; `true` without selector → `TEST_VAULT_EDIT_WITHOUT_SELECTOR`; else
  `test` + `access`. Editable store writes only `isKnownSecretId` IDs; MCP / app-config / integration secrets and
  batch stay refused; remove allowed (custom-provider delete). Launcher: `--edit-test-vault` start-only, needs the
  selector (`USAGE_ERROR`) and app contract ≥ 2 (`APP_TEST_VAULT_EDIT_UNSUPPORTED`); record `editTestVault` replayed
  by `restart`. Persisted data: `Directly Usable — No Migration`.
- Invariant (Preserved Behavior Boundary): no secret value is printed, logged, stored in a test artifact or given to
  an agent.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-005 (Changed), UC-001/UC-002 (Changed, through UC-005), UC-003 (Passing through),
  UC-004 (Changed), UC-006/UC-007 (Passing through).
- Real-use scenarios added from the implemented behavior:
  - UC-005: replacing a key that the file import set earlier (the founder's actual "key out of credits" case,
    UC-001) — not only a first save.
  - UC-005: a web-search provider key saved in an editable instance (`search-provisioning-service.ts` L88; the code
    reviewer's suggestion) — a Settings secret the founder can also change.
  - UC-003: an automated test server started on the same vault *while* the editable instance runs (the founder
    changes a key while other worktrees test) sees the new key and still refuses a save.
  - UC-003 / DI-001: a selector-only instance whose generic Server Settings got `AUTOBYTEUS_EDIT_TEST_VAULT=true`
    (by hand in Settings) and was restarted stays read-only; a node without a selector with that `.env` line still
    starts on its own vault.
  - UC-005: the edit setting does not reach programs the editable instance starts (terminal shell = the same
    autobyteus-ts session factory agent shells use).
- Scenarios that fit no listed use case: None.
- Rejected / contrived (not tested): the vault as an extension, a vault service, Docker test node reading during
  a write (R-1, accepted unverified by design), exporting `AUTOBYTEUS_EDIT_TEST_VAULT` on the real desktop data
  folder (a test must never run on `~/.autobyteus`, Rule 2; unit-proven ordering only).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-005 editable instance save | Changed | design DS-001/DS-002; handoff trace | Prove end to end in the real desktop app (Electron launcher → main → embedded server → vault) and on a built server |
| UC-005 restart | Changed | instanceLifecycle restart replay | Prove `restart` keeps editing on in the real app |
| UC-005 refused writes | Changed (kept refused) | `EditableTestVaultStore` guard | Prove an MCP secret save is refused through the real API; integration/app-config by unit (same guard, see Not Tested) |
| UC-005 remove | Changed | custom-provider delete | Prove create → entry present → delete → entry gone in the shared vault |
| UC-001/UC-002 | Changed | through UC-005 | Prove a key the file import set can be replaced from Settings |
| UC-003 read-only test servers | Passing through | harness stripping, intake | Prove built test server stays read-only (even with the setting exported in the harness process) and sees edits; DI-001 end to end |
| UC-004 refusal message | Changed | `liveUnavailableReason` | Unit (reused) + one real provider 401 through a live test file on a throwaway vault |
| UC-006/UC-007 | Passing through | application source unchanged | Whole server E2E suite; refusal ordering on a no-selector node |
| Launcher refusals | Changed | cli/instanceLifecycle/appExecutable | Real CLI: `USAGE_ERROR` (start and restart option), `APP_TEST_VAULT_EDIT_UNSUPPORTED` against the installed contract-1 app (refused before any launch) |
| Server launch refusals | Changed | `selectSecretVaultSource` + in-place try | Built server: `yes` → `TEST_VAULT_EDIT_SETTING_INVALID`; `true` w/o selector → `TEST_VAULT_EDIT_WITHOUT_SELECTOR`; both `SECRET_VAULT_INITIALIZATION_FAILED`, never listening |
| Build marker contract 2 | Changed | `isolatedLaunchMarker.ts`, `isolated-launch.json` | Fresh-start build; the packaged app carries contract 2 and launches with `--edit-test-vault` |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | source decision, editable store | IMP-01, IMP-06, IMP-13 (unit, synthetic vault) | none material for logic | built server E2E |
| API / transport / contract | Yes | GraphQL saves reach the editable store | none (unit only) | real GraphQL save → vault row; refusal surfaces | built server E2E (new durable file) |
| Frontend component / state | No (reused Settings page) | — | — | the Settings page shows success/refusal correctly | isolated instance |
| Browser integration / user journey | Yes | Settings → API keys save in the editable instance | none | the founder's real journey | isolated desktop instance |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No change | — | — | — | covered by journey |
| Desktop shell / Electron-specific integration | Yes | launcher env, Electron main `pickBaselineEnv`, marker contract | IMP-02, IMP-03 (fakes) | real Electron forwarding to the embedded server | isolated desktop instance from a fresh-start build |
| Process / lifecycle | Yes | intake before AppConfig; restart replay; child env | IMP-01 regression, IMP-03 | real process launch order, restart, child processes | built server + isolated instance |
| Persisted-data transition | Yes (no migration) | instance record field; vault rows | IMP-03 (older record) | — | vault rows read by a separate read-only reader |
| Worker / queue / distributed coordination | Yes (shared file) | writer while readers hold the vault | P-1 prototype | real servers concurrently | read-only built server while editable runs |
| External integration | Yes (UC-004) | provider 401 → message | IMP-01 (scripted errors) | a real provider's refusal shape | live test file with a fake key on a throwaway vault |

## Project Execution Discovery

- Assigned task worktree: ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis` (docs only); my runs in `/private/tmp/a779/repo`.
- Project type: pnpm monorepo; server (Node 22, Fastify/GraphQL, Prisma/SQLite), autobyteus-ts, Electron + Nuxt desktop.
- Testing guideline: root `TESTING.md` (this ticket's version, with the new editable-instance bullet). No closer `TESTING*.md` under the changed folders.
- Conflicts: none. The design's dependency rule "any test-support / harness never sets `AUTOBYTEUS_EDIT_TEST_VAULT`" is kept: the new durable E2E file passes it explicitly, as a feature test of a server started by hand (TESTING.md's "a server you start yourself"), on a synthetic vault; no shared helper sets it.
- Changed build-input paths: `autobyteus-web/build/**` (`isolated-launch.json`, `isolatedLaunchMarker.ts`) and `*/scripts/**` (`autobyteus-web/scripts/electron-launch/*`, `scripts/isolated-app/*`). → Fresh-start build case API-02. Build-only release run (`pnpm release:test`): not required — DESIGN.md rule 12 asks for it on a change to a build step or gate; here the build step and its gates are unchanged, only the resource value it copies (1 → 2) and a doc comment. Recorded for delivery.
- Required secrets: none. Every vault is a throwaway one with synthetic values (`synthetic-779-…`); the real `~/.autobyteus-test/vault` is never opened, and `AUTOBYTEUS_TEST_VAULT` is set only on each command.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` §Test layers, Choosing the path, Cheap gates, Fresh-start build, Environments, Test vault, Rules | test strategy | `env -i` for every server; whole server E2E once per ticket (API/E2E); fresh-start for build inputs; machine load; isolated instance is the real-product journey; never the user's AutoByteus or data |
| `docs/isolated-app-instances.md` | isolated launcher | `start --from-worktree --edit-test-vault`, `--data-root`, `restart`, `stop`, exit codes 2/3 |
| `.github/workflows/release-desktop.yml` (macOS ARM64 job) | fresh-start commands | `pnpm install --frozen-lockfile`; `pnpm build:electron:mac -- --arm64` with the job's env; "Verify bundled Prisma", "Verify packaged terminal runtime" |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | built server harness | `startBuiltTestServer({ runtimeRoot, testVaultSetting, environment })`, sanitized env, launch credential attached |
| `autobyteus-server-ts/tests/e2e/secret-management/test-vault-selection.e2e.test.ts` | existing E2E | vault created with the real `test-vault-cli.js setup` from a synthetic source |
| `AGENTS.md` | test vault | real keys only via the vault; never `.env` — not needed here (synthetic only) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Fresh clone + packaged app | `/private/tmp/a779/repo` | `CI=true pnpm install --frozen-lockfile`; release build command | one heavy run; load checked | build exits 0; verify steps pass | `rm -rf /private/tmp/a779` at the end |
| Built server (E2E) | `…/repo/autobyteus-server-ts` | `startBuiltTestServer` / `dist/app.js` | runtime roots under `tests/.tmp` | `Server listening on` | `stop()`, `removeOwnedTestRuntime` |
| Isolated desktop instance | `…/repo` | `env -i PATH HOME=<own> TMPDIR AUTOBYTEUS_TEST_VAULT=<throwaway> pnpm --silent isolated-app start --from-worktree [--edit-test-vault] --data-root /private/tmp/a779/iso-…` | fresh HOME (no keychain use: no node-credential flows) | start JSON `ok: true` | `isolated-app stop <id>`; `list` shows none of mine |
| Fake OpenAI-compatible endpoint | probe script | node `http` on 127.0.0.1 | answers `/v1/models` | listening | closed by the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Throwaway test vault | real `test-vault-cli.js setup --source <synthetic file>` into `/private/tmp/a779/vault-*` | synthetic values only; source file mode 600 | removed with `/private/tmp/a779` |
| Instance data roots | `--data-root /private/tmp/a779/iso-*` | short path (control socket); never under `~/.autobyteus` | removed at cleanup |
| Owner credential | built-server harness | never printed | in memory only |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`.
- References: design §Persisted Data / State Transition Decision; handoff §Persisted Data Transition Check.
- Required behavior: rows written by the editable store are read by the normal read-only reader of another server
  (CONFIGURED and decrypting to the saved value); an instance record without `editTestVault` restarts read-only
  (IMP-03, reused); a data-folder `.env` holding the name is ignored (DI-001 cases).
- Evidence planned: TVE-01 (separate read-only reader decrypts the row), API-05 journey (a built test server reads
  the UI-saved key), TVE-06 / J-DI001.
- Upstream ambiguity: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/secret-management/test-vault-selection.e2e.test.ts` | built test server reads read-only; missing vault stops; no-opt-in keeps own vault; in-process source `access: 'read-only'` (L192, changed) | UC-003, AC-003 second half | Still Valid | read; L192 matches SR-009 `access` field | Run (API-03) |
| `tests/unit/secret-management/editable-test-vault.test.ts`, `test-vault-edit-intake.test.ts`, `test-vault-read-path.test.ts`, `test-vault-policy.test.ts`, `test-vault-module-graph.test.ts`, both `test-environment-isolation` tests | unit and regression | UC-005, UC-003, UC-004, DI-001 | Still Valid | IMP-01 | Reuse |
| `tests/architecture/application-database-opens.test.ts` | bare SQLite opens listed | — | Still Valid | IMP-08b | Reuse |
| web `serverRuntimeEnv.spec.ts`, `isolated-launch-marker.integration.test.ts`, node tests (cli, lifecycle, launch env, appExecutable) | launcher and forwarding with fakes | UC-005 | Still Valid | IMP-02, IMP-03 | Reuse |
| `tests/e2e/secret-management/provider-secret-lifecycle-graphql.e2e.test.ts`, `server-restart-secret-lifecycle.e2e.test.ts` | application vault save/restart | UC-007, AC-005 | Still Valid | in whole E2E | Run within API-07 |
| No test exercises a built/real server in editable mode | — | UC-005, DS-001/DS-002 | gap | — | Add (API-04) |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-003/4/5/6/7, AC-004, AC-005 | unit, integration, Electron, Nuxt, autobyteus-ts suites, typechecks, guards, negative controls | Reused | IMP-01…IMP-13 (IMP-08 fixed by IMP-08b; IMP-10 two reds explained in IMP-10b, FU-001) | They ran on `2f9cafffb8`/`985c2c1340`/the IR-002 tree; `git diff --name-only 985c2c1340 306b6dd4ca` lists only `tickets/`; each log has a header and the line to look for |
| API-02 | build marker contract 2 | fresh-start build | Existing check (release job) | fresh clone of `306b6dd4ca`; `CI=true pnpm install --frozen-lockfile`; `cd autobyteus-web && NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=… CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64`; the job's two Verify steps; print the packaged marker | build inputs changed |
| API-03 | UC-003, AC-003 (read-only half) | built server, real CLI | Existing Test | `env -i … ./node_modules/.bin/vitest run tests/e2e/secret-management/test-vault-selection.e2e.test.ts` | L192 changed; named in the handoff |
| API-04 | UC-005, UC-003, UC-001, AC-003, DI-001 | built server (`dist/app.js`) GraphQL → vault file; launch env intake; real CLI | Durable (new) | `tests/e2e/secret-management/test-vault-editing.e2e.test.ts` cases TVE-01…TVE-06 under `env -i` | server-level boundary has no repository proof; durable so the next change to the intake/store fails before merge |
| API-05 | UC-005, UC-003, UC-001, UC-002, AC-003, DI-001 | real desktop app: launcher → Electron main → embedded server → Settings UI → vault | Journey | isolated instance from API-02's build on a throwaway vault; steps J1–J12 below | founder's real journey; desktop-shell forwarding only provable here |
| API-06 | UC-004, AC-004 | live test file → real provider 401 → skip/failure reason | Temporary Probe (existing live test run) | `env -i … AUTOBYTEUS_TEST_VAULT=<throwaway with fake DeepSeek key> RUN_LIVE_PROVIDER_TESTS=1 AUTOBYTEUS_LIVE_STRICT=1 vitest run tests/integration/llm/api/deepseek-llm.test.ts` in autobyteus-ts | one real provider refusal shape; the unit test already pins the text; costs nothing (401) |
| API-07 | AC-005, UC-006/UC-007 + all E2E | whole server E2E | Existing suite | `env -i PATH HOME=<fresh> TMPDIR pnpm test:e2e` (includes API-04's file) | TESTING.md: server source changed → whole server E2E once per ticket (API/E2E) |
| API-08 | — | server typecheck over my new test file | Cheap gate | `pnpm -C autobyteus-server-ts typecheck` in the clone | a test file was added |

API-05 journey steps (one instance at a time, fresh HOME, `--data-root` under `/private/tmp/a779`):

- J1 `start --from-worktree --edit-test-vault` → `ok`, `editTestVault: true`; server log `Secret vault: test vault <dir> (editable: provider keys)`; `ps -wwE` of the embedded server shows the launch value delivered.
- J2 Settings → API keys: save a fake key for a provider the vault lacks → UI shows configured; `test-vault-cli status` CONFIGURED.
- J3 Replace a key the file import set → a separate read-only reader decrypts the new value (booleans only).
- J4 Web search provider key save → CONFIGURED.
- J5 Custom provider create (fake endpoint) → its `provider.openai-compatible.<slot>.api-key` row appears; delete → gone.
- J6 MCP server with a secret → save refused, no new row.
- J7 Terminal in the editable instance: `env` has no `AUTOBYTEUS_EDIT_TEST_VAULT`.
- J8 AC-003 second half: while the instance runs, a built test server on the same vault (live opt-in) reads the UI-saved key CONFIGURED and refuses a save with `SECRET_VAULT_READ_ONLY`.
- J9 `restart` → still `(editable: provider keys)`; a save works.
- J10 Stop; start without the option (selector only) → `(read-only)`; Settings save shows the refusal.
- J11 DI-001: in that instance Server settings → add custom `AUTOBYTEUS_EDIT_TEST_VAULT=true`, `restart` → `.env` has the line, still `(read-only)`, save refused.
- J12 CLI refusals: `start --edit-test-vault` without the selector → `USAGE_ERROR` (exit 2); `restart <id> --edit-test-vault` → `USAGE_ERROR`; `start --edit-test-vault --app /Applications/AutoByteus.app` (installed marker contract 1, read-only check) → `APP_TEST_VAULT_EDIT_UNSUPPORTED` (exit 3), nothing launched.
- After all: scan instance logs, data roots, CLI outputs and evidence for every synthetic value → no match; `isolated-app list` shows none of mine.

- Test progress log needed: `Yes` ([api-e2e-test-progress.md](api-e2e-test-progress.md)).

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-04 | `autobyteus-server-ts/tests/e2e/secret-management/test-vault-editing.e2e.test.ts` | The only repository proof of the editable path today is unit-level with a synthetic store; nothing runs the bundled `dist/app.js` with the launch value, its import order against a real data-folder `.env`, real GraphQL saves into the vault file, the refusal exits, or a concurrent read-only test server. A regression in the intake order, the runtime branch or the store guard would pass every current suite |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron (main + preload) with the Nuxt renderer and an embedded server.
- Guidelines: TESTING.md "Choosing the path" (desktop shell → isolated instance), Rules 1–7; `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the Settings page (unchanged).
- Shell-specific behavior: launcher → Electron main `pickBaselineEnv` forwarding of `AUTOBYTEUS_EDIT_TEST_VAULT`, the marker contract, restart replay, the embedded server's process env.
- Approach: packaged worktree build from the fresh-start clone, `isolated-app start --from-worktree`, driven over the control port with Playwright `connectOverCDP` (assertions on DOM and server logs; screenshots as support).
- Avoiding the user's app: isolated instances only (own ports, own data roots, fresh HOME, no keychain-storing flows); the installed app is only read for its marker by the launcher's refusal path and never launched.

## Live Environment And Fixture Plan

- Startup order: fresh build (API-02) → throwaway vault → durable E2E file (API-04) → API-03 → journey (API-05) → API-06 → whole E2E (API-07) → typecheck (API-08). One heavy run at a time; `uptime` before each.
- Environment: `env -i PATH="$PATH:/usr/sbin:/sbin" HOME=<fresh resolved temp> TMPDIR="$TMPDIR" USER LOGNAME` plus `AUTOBYTEUS_TEST_VAULT=<throwaway>` on the command that needs it.
- Readiness: `Server listening on …`; isolated `start` JSON `ok: true`.
- Seed: the throwaway vault from a synthetic source file (`OPENAI_API_KEY`, `LMSTUDIO_API_KEY` set; others missing).
- Evidence: server/instance logs (value-free), CLI `status` outputs, DOM state JSON, screenshots, `ps -E` excerpt (only the setting names), scans.
- Cleanup: stop every instance and server I start; remove `/private/tmp/a779` after copying evidence.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| GitHub integration token save refused in an editable instance (end to end) | `connectGitHub` checks the token with `https://api.github.com` before the vault (no origin override); a fake token is refused by GitHub first, and a real token must not be used | Low: the refusal is the same `isKnownSecretId` guard the MCP case proves end to end; unit IMP-01/IMP-06 pin `integration.github.token` | No | None |
| Application configuration secret refused end to end | needs an installed application with a secret slot; same guard | Low | No | None |
| Real desktop data folder ignores the edit setting | Rule 2 forbids testing on `~/.autobyteus`; unit-proven order (IMP-01, IMP-06) | Low | No | None |
| R-1 Docker test node read during a write | accepted by design; no Docker runs (standing order) | Accepted | No | None |
| Signing, notarization, other OS builds | need the release runner | release's own | No | None |

## Ambiguities Or Reroute Triggers

None at planning time.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added: `Yes` (API-04)
- Reroute Required Before Validation Execution: `No`
- Notes: test-code review of the new E2E file is requested with the result (reviewed route, Medium / High).
