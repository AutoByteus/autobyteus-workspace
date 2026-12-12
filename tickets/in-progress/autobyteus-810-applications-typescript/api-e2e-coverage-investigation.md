# API/E2E Coverage Investigation — autobyteus-810 Applications in TypeScript

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results are in
[api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md).

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (SR-006: UC-001..UC-011, REQ-001..REQ-014, AC-001..AC-012)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md) (SR-007; its SR-007 entry is still uncommitted in the worktree, the Solution Designer's)
- Design Spec: [design-spec.md](design-spec.md) (SR-007)
- Supplemental Task Artifacts: [typescript-for-applications-report.md](typescript-for-applications-report.md); [follow-ups.md](follow-ups.md)
- Design Review Report: [design-review-report.md](design-review-report.md) (ARCH-REV-003 Pass)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md) (IR-002)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md)
- Code Review Report: [code-review-report.md](code-review-report.md) (CRR-002 Pass)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Delivery Revision Record: N/A (first API/E2E round)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Current API/E2E Revision ID: `API-REV-004`
- Current Investigation Round: 4
- Trigger: round 4, CRR-007 Pass of IR-004 (CR-003 fix `df3d9a19ff`, option (b)): rerun API-10 fresh, reuse IMP-19/IMP-20 (API-R09); round 3, delivery DR-001: the pre-tag licensing check fails on the branch tip `0f47bbb266`; round 2, code review CRR-004 Pass of IR-003 (SR-008: REQ-015 / AC-013, D-10, test-only `e0dd1a4823`); round 1, CRR-002 Pass
- Prior Investigation Reviewed: round 1 (this file, API-REV-001)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A developer's starter becomes a TypeScript project with `typecheck`, `build` (type-checks), `test`, `dev` (type-check
watch beside the reload) and `release` (C-2 package file, sha256, listing entry). Handlers declare inputs, the page calls
the backend through `ApplicationClient<typeof backend>`, tool inputs and settings are typed from `application.json`
(every non-secret settings value `| null`, SR-007), `createTestHandlerContext` builds a partial context, the config may be
`autobyteus-app.config.ts`. The host's worker enables source maps and writes a request error's stack to stderr through
the redactor; the standalone host (`dev`, `start`) echoes the worker's stderr to its terminal, Studio keeps it in the
worker log (DEC-008). The three examples are TypeScript end to end. The release (UC-011, AC-012) is delivery's step 9.

Code under test: `7042a9ea91..df06fa4152` plus `1fe7795f0f`; HEAD `b3dd5ccecd` adds only ticket documents. Base
`a8d348cd22`. autobyteus-789 is still not merged into `origin/personal` (fetched 2026-12-12 16:16): the step-0 rebase
has not happened.

## Round 3 Delta (Delivery DR-001)

- Release failure handed back by delivery: `python3 scripts/check_licensing.py` exits 1 on the tip. Plan: reproduce it on
  a fresh clone of the tip and of the base (API-10), find why no earlier stage ran it, and put the check there.
- Why it was missed: the release workflows run the licensing and hygiene checks in a job before the build job
  (`release-desktop.yml` `Resolve Release Metadata`); round 1's fresh-start proof (API-02) followed TESTING.md, whose
  "How" named only the build job. Nothing before delivery runs either script.
- Durable local check: a TESTING.md rule (cheap gates; fresh-start: read the whole workflow). No test file: a test would
  re-run the same script.

## Round 2 Delta (SR-008)

- Change: `e0dd1a4823` touches only `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (the PTY
  driver writes a step's bytes only when it has `hex` or a non-empty `send`). No product file; every round-1 result other
  than API-03 stands.
- AC-013: macOS arm64 by the implementation's IMP-16/17/18 on `e0dd1a4823` (reused as API-R08); Linux "where available":
  Docker Desktop (linux/arm64) is available, so API-03L runs the gate and the case alone 3x in a throwaway
  `node:22-bookworm` container from a depth-1 fetch of the commit.
- Durable coverage: the changed test file is the implementation's and passed CRR-004; API/E2E adds none.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-010 and UC-007 (passing through). UC-011 is delivery's release (AC-012).
- Real-use scenarios added from the implemented behavior:
  - UC-004 on the desktop app's engine: `dev --autobyteus <AutoByteus.app>` runs the engine and the worker under
    Electron's Node mode (`ELECTRON_RUN_AS_NODE`), not plain Node (R-007).
  - UC-004 in Studio (DEC-008): a package installed in a running AutoByteus whose handler throws writes the stack to
    that application's `worker.stderr.log`, and the page gets the message only.
  - UC-010 with UC-005: the file `release` writes is installed through the desktop's own "install from a file" action
    (the Applications settings UI, `POST /rest/application-package-files`), then entered and used.
  - UC-005: each of the three converted examples, imported from its packed folder into a running AutoByteus, renders
    and answers its own backend calls (the TypeScript frontends are bundled into `ui/app.js`).
  - UC-001/UC-009 with Node 22's npm 10: a starter installed with npm (verify-packed's npm run).
- Scenarios that fit no listed use case: None.
- Rejected scenarios (not tested): the host running TypeScript directly; runtime validation of declared inputs.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 typecheck / build | New | design D-1; IMP-01, IMP-02, IMP-14 | Reuse devkit tests; re-prove the packed starter on the final tree (verify-packed, npm and pnpm 10/11/12) |
| UC-002 typed input and calls | New | D-2; frontend SDK type test (IMP-01) | Re-run the package tests from a fresh clone (they include the type programs) |
| UC-003 dev type-check watch | Changed | D-1; IMP-14 (extended AC-003 test) | Reuse; plus a real `dev` session against a built AutoByteus |
| UC-004 handler stacks | Changed | D-5; IMP-07, IMP-12 (plain Node) | Real `dev` session on a built AutoByteus (Electron Node mode, R-007); Studio worker log; server application E2E |
| UC-005 examples | Changed | D-4, D-9; IMP-01 | Apps' `typecheck`/`test` reused; render and use each in a running AutoByteus |
| UC-006 `.ts` config | New | D-6; IMP-14 test 36; `test:engine-config` (IMP-08 blocked) | Run `test:engine-config` (covers `config` on a `.ts`-config project) |
| UC-008 declared types | New | D-3; IMP-04, IMP-06, IMP-13, IMP-15 | Reuse |
| UC-009 test | New | D-7; backend SDK vitest; verify-packed `test` | Re-run verify-packed; a broken assertion must fail `test` (AC-010) |
| UC-010 release | New | D-8; IMP-14 tests 39-43; verify-packed `release` | Install the produced file through a running AutoByteus (AC-011) |
| UC-011 release of the work | New | step 9 | Delivery's (AC-012); not this round |
| UC-007 0.2.0 projects | Passing through | IMP-14 test 38, test 46 | Reuse |
| Server worker / supervisor / wiring | Changed | 7 server `src` files | Server application E2E files (stderr log reads, standalone hosts); typecheck reused |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | worker request-error path; supervisor echo | stack-report integration test (IMP-07, IMP-12) | Electron Node mode; real devkit session | CLI journey on a built AutoByteus |
| API / transport / contract | Yes | public SDK types; C-2 package file between devkit and host | type programs, devkit release tests | the host's own package-file checks on a `release` file | Desktop file install |
| Frontend component / state | No (web unchanged) | — | web typecheck | — | — |
| Browser integration / user journey | Yes | the examples' bundled TypeScript pages in the app iframe | apps' frontend unit tests | bundle runs in the real page with the real SDK | Isolated desktop instance |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes (indirect) | the Applications page hosting the installed apps | — | — | Isolated desktop instance |
| Desktop shell / Electron-specific integration | Yes | worker run by the desktop's Electron binary in Node mode | none | `process.setSourceMapsEnabled` under Electron | `dev --autobyteus <built .app>` |
| Process / lifecycle | Yes | `tsc -b --watch` beside `dev`; engine restarts | devkit AC-003 test with a fake engine | real engine | CLI journey |
| Persisted-data transition | No (`Not Affected`) | — | — | — | — |
| Worker / queue / distributed coordination | Yes | worker stderr → log and host stderr | integration tests | E2E files reading `worker.stderr.log` | Server E2E application files |
| External integration | Yes | npm / pnpm 10, 11, 12 installs of the packed packages | verify-packed (IMP-02, on df06fa4152) | not rerun after `1fe7795f0f` | verify-packed in the fresh clone |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript` (branch `codex/autobyteus-810-applications-typescript`).
  All runs use a fresh clone of `b3dd5ccecd` at `/private/tmp/ab810-api/clone` (one committed tree for the round;
  other roles' uncommitted documents in the worktree are left alone).
- Project type: pnpm monorepo, Node 22 (`/Users/normy/.local/bin/node` v22.21.1 on this machine), TypeScript; Electron desktop; macOS arm64.
- Testing guideline: `TESTING.md` (root). Applied: Test layers rows "Application SDK and devkit" and "In-repository
  applications"; Choosing the path; Rerun by impact; Cheap gates and whole suites; Fresh-start build; Rule 13; Machine load.
- Conflicting or stale instructions: `TESTING.md:52` and `:254` say verify-packed runs pnpm 11 and latest "through corepack";
  `:767` (Rule 13) tells a registry proof to give corepack an empty `COREPACK_HOME`; verify-packed now installs them with
  npm (IMP-10). `:53` lists only `build`/`validate` for the examples and only two of the three apps. Updated by this round
  (the documents' owner for TESTING.md).
- Changed build-input paths: `pnpm-lock.yaml`, `*/package.json` (three apps, three SDK packages, the template),
  `autobyteus-server-ts/typecheck-baseline.json` (shrinks), `scripts/application-sdk/verify-packed-packages.mjs`,
  `autobyteus-application-*/**` and the starter template. So: the fresh-start proof, which here is two release jobs: the
  SDK workflow's `verify` steps (API-01) and the desktop build (API-02; the server `src` and package manifests the desktop
  build reads changed).
- Required secrets: none. No provider key is needed (no model runs); the engine-config gate needs a signed-in
  Antigravity runtime, given by the repository's scripted CLI (below), never the founder's.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | testing guideline | layers, rerun-by-impact, fresh-start, machine load, `env -i` for servers |
| `.github/workflows/release-application-sdk.yml` `verify` | SDK release job | frozen install; build the four; test the four + `application-sdk-release.test.mjs`; `application-sdk:verify`; `verify-packed --keep`; `npm publish --dry-run` per tarball |
| `.github/workflows/release-desktop.yml` | desktop release job | `build:electron:mac -- --arm64` with the TESTING.md variables; verify Prisma and terminal runtime |
| `autobyteus-application-devkit/package.json` | gate `test:engine-config` | prepare builds the server and the devkit; tests spawn the host with `PATH`, a temp `HOME`, `TMPDIR` only |
| `docs/isolated-app-instances.md` | isolated desktop instance | `pnpm isolated-app start --app <.app>`; data root in a private temp dir; CDP on loopback |
| `autobyteus-server-ts/docs/modules/application_listing.md` | file install | `POST /rest/application-package-files?fileName=…` (C-2 checks) |
| `docs/custom-application-development.md` | the guide | starter commands, TypeScript section, handler errors |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Fresh clone | `/private/tmp/ab810-api/clone` | `git clone --no-local`; `pnpm install --frozen-lockfile` | ~117k files | install exit 0 | removed at the end of the round |
| Built AutoByteus | clone `autobyteus-web/electron-dist/mac-arm64/AutoByteus.app` | API-02 | version 1.5.16-beta.5 ≥ devkit minimum 1.5.16-beta.4 | verify steps | removed with the clone |
| Starter (packed packages) | `/private/tmp/ab810-api/starter` | npm install of API-01's kept tarballs (verify-packed's own `file:` specs and contracts override) | npm 10 | `typecheck` passes | removed at the end |
| `dev` session | starter | `npx autobyteus-app dev --autobyteus <.app> --no-open` under `env -i` | own data under `.autobyteus/dev` | "serving" line | Ctrl-C (SIGINT), then process check |
| Isolated instance | — | `node autobyteus-web/scripts/isolated-app/cli.mjs start --app <.app> --data-root /private/tmp/ab810-api/instance` (the `pnpm isolated-app` wrapper under a fresh `HOME` makes corepack fetch pnpm 12, which corepack cannot start) | own ports and data root | JSON `ok:true` | `isolated-app stop`; data root removed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A starter with a throwing handler in a non-entry `.ts` file and a secret | the starter from `create`, plus a `src/backend/pricing.ts` and a declared `secret` field set with `config set-secret --dev` | made-up value `synthetic-810-…`; never a real key | scratch folder removed |
| Signed-in Antigravity for `test:engine-config` | `autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs` as `agy` on `PATH` through a wrapper that sets `FAKE_RUNTIME_STATE_DIR` (`agy-account=signedIn`) | the tests pass only `PATH`, `HOME`, `TMPDIR` to the host; nothing of the founder's `~/.gemini`/`agy` login is read | wrapper folder removed |
| The three examples' packages | each app's `pnpm -C applications/<app> build` in the clone (`dist/importable-package`) | built in the clone | removed with the clone |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (design § Persisted Data). Nothing stored changes; nothing to prove beyond that the
  file install and imports behave as before.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| devkit `tests/*.test.mjs` (9 files, 116 tests) | starter, typecheck, release, dev watch, `.ts` config, 0.2.0 starter | AC-001, 003, 007, 008, 009, 011 | Still Valid | IMP-14 on `1fe7795f0f` | Reuse; re-run in API-01 as the workflow step |
| devkit `test:engine-config` (4 files) | `config` against the real engine; command test line 128 uses a `.ts` config | UC-006 with `config` | Still Valid (environment-gated) | IMP-08 blocked by the runtime sign-in of an empty `HOME` | Run with a scripted `agy` (API-03); harness gap → follow-up (FU-007) |
| backend SDK type programs + vitest; frontend SDK type test; contracts tests | AC-002, AC-009, AC-010 types | AC-002, AC-009 | Still Valid | IMP-13, IMP-01 | Re-run in API-01 |
| `scripts/application-sdk/verify-packed-packages.mjs` | packed starter with npm, pnpm 10/11/12: typecheck, test, type-error build, pack, validate, release | AC-001, AC-010, AC-011 | Still Valid | IMP-02 on `df06fa4152` | Re-run on the final tree (API-01) |
| server `tests/integration/application-backend/application-worker-stack-report.integration.test.ts` | stack with `pricing.ts` line in log and echo; no echo when `null` | AC-004 | Still Valid | IMP-07, IMP-12 | Reuse |
| server `tests/e2e/applications/*.e2e.test.ts`, `tests/e2e/runtime/application-*.e2e.test.ts`, `tests/e2e/shutdown/*`, `tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` | application engine journeys on built servers; `application-configuration.e2e.test.ts:483-486` scans `worker.stderr.log` for a secret | QR-002, worker change | Still Valid (to confirm by running) | not run by implementation | Run (API-04) |
| apps' `typecheck` and `test` | examples type-checked and their moved frontend tests | AC-005 | Still Valid | IMP-01 (df06fa4152), IMP-13 typecheck (1fe7795f0f); `git diff df06fa4152 1fe7795f0f -- applications` is empty | Reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R01 | AC-009 (CR-001), UC-008 | contracts, backend SDK, apps, server type gate | Reused | IMP-13 | ran on `1fe7795f0f`, the code under test |
| API-R02 | AC-003, AC-007, AC-008, AC-011 refusals, AC-001 page/backend/shared/`document` | devkit | Reused | IMP-14 | `1fe7795f0f`; also re-run by API-01's workflow step |
| API-R03 | CR-001, CR-002 guards | contracts, dev sessions | Reused | IMP-15 | `1fe7795f0f` |
| API-R04 | AC-004 (plain Node), QR-002 | server worker | Reused | IMP-07, IMP-12 | `git diff --name-only df06fa4152 1fe7795f0f` touches no server file and no SDK runtime the worker loads |
| API-R05 | AC-009 guard, undeclared tool | backend SDK, Brief Studio | Reused | IMP-04, IMP-06 | the files they exercise changed in `1fe7795f0f` only by the `\| null` value types, which IMP-13/IMP-15 re-ran |
| API-R06 | REQ-014 prerequisites | release workflow test, versions | Reused | IMP-03 | workflow and version files untouched since |
| API-R07 | AC-005 | apps' `typecheck`/`test` | Reused | IMP-01 (test), IMP-13 (typecheck) | no app file changed after `df06fa4152` |
| API-01 | AC-001, AC-002, AC-009, AC-010, AC-011 (file written), REQ-014 readiness | SDK release job from a fresh clone | Existing Test | fresh clone of `b3dd5ccecd`; frozen install; the `verify` job's steps in order (build four; test four + `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `pnpm application-sdk:verify`; `pnpm application-sdk:verify-packed --keep <dir>`; `npm publish <tgz> --access public --dry-run` each) | fresh-start proof; verify-packed was not re-run after `1fe7795f0f` changed a packed `.d.ts` |
| API-02 | build inputs; R-007 prerequisite | desktop release job | Existing Test | in the clone: `build:electron:mac -- --arm64` with TESTING.md's variables (runs guards, web `typecheck`, `prepare-server`); then the job's Prisma and terminal-runtime verify steps | fresh-start proof; its app is the AutoByteus for API-06, API-08, API-09 |
| API-03 | UC-006 with `config`, the `.ts`-config change | devkit `config` against the real engine | Existing Test | `pnpm -C autobyteus-application-devkit test:engine-config` in the clone, `PATH` led by a scripted `agy` | IMP-08 blocked only by the runtime sign-in |
| API-04 | QR-002, AC-004 host side, worker change | server application E2E on built servers | Existing Test | `test:integration:prepare`, then `vitest run` on the application-reaching E2E files (list in the report) under `env -i` with a fresh `HOME` (the server's vitest config already runs files one at a time) | TESTING.md asks the whole E2E suite for a server change; the change is confined to the application worker path, so the files that start an application worker or a standalone host are the ones it can reach (founder's 790 rule; decision in the report) |
| API-04b | UC-004 host side, QR-002 | gated server E2E on the built standalone host | Existing Test | added during execution: API-04's 6 skipped files are opt-in gates; the 3 that start a standalone host and its worker (`native-standalone-host-shutdown`, `busy-run-stop-now`, `native-application-tool-search`; scripted inference, no credentials) run with their `RUN_*_E2E=1` | the supervisor's stderr echo runs in that host |
| API-05 | AC-010 (broken assertion fails), AC-001 (backend `document`, shared file) on the packed starter | starter with npm 10 | Temporary Probe | starter from API-01's tarballs (npm); break the example test's `expect` → `npm test` exit ≠ 0; restore; type errors in backend/shared and `document` in backend → `npm run typecheck` names each file:line | the devkit tests cover these on a repository-linked starter; this is the packed-package view; vitest's exit code is vitest's behavior, so no durable test |
| API-06 | AC-004, AC-003, R-007, DEC-003 | real `dev` session on API-02's AutoByteus.app (Electron Node mode) | Journey | starter + `src/backend/pricing.ts` throwing with a configured secret in its message; `dev --autobyteus <.app> --no-open`; call the command from the page (CDP/fetch on the dev page) → terminal and `worker.stderr.log` show `pricing.ts:<line>`, the secret redacted, the page gets the message only; save a type error → `[typecheck]` line and reload; fix → cleared; `build` output has no `.map`; `pack --source-maps` has them | the only proof of source maps under Electron (R-007); a durable test would need a built desktop app |
| API-07 | AC-011, DEC-008 | file install in a running AutoByteus (API-02's app, isolated instance) | Journey | `release` in the starter → install the file through Settings → Applications "install from file" (file chooser), compare the printed sha256 with `shasum -a 256`; enter the app, call its typed command; call the throwing command → the application's `worker.stderr.log` holds the stack, the page the message only | the host's own C-2 checks on a devkit-written file; desktop UI path |
| API-08 | AC-005 | the three examples in a running AutoByteus | Journey | pack each example in the clone; import each folder (Settings → Applications, install from a folder); open each, wait for its first backend answer; screenshot; no browser errors | the TS conversion's bundles in the real host page |
| API-R08 | REQ-015, AC-013 (macOS arm64) | devkit engine-config PTY driver | Reused | IMP-16, IMP-17, IMP-18 | ran on `e0dd1a4823`, the code under test (round 2) |
| API-03L | REQ-015, AC-013 (Linux) | devkit `config` against the built engine, on Linux | Existing Test | `docker run --rm node:22-bookworm` (linux/arm64): depth-1 fetch, frozen install, `test:engine-config` with the scripted `agy`, the "before Enter" case alone 3x | AC-013 asks for Linux where available (round 2) |
| API-10 | REQ-014 readiness | the release workflows' pre-build checks | Existing Test | fresh depth-1 clones of the tip and the base; `check_repository_artifact_hygiene.py`, `check_licensing.py` | delivery DR-001 (round 3) |
| API-09 | Step 0 rerun plan | after the autobyteus-789 rebase | Existing Test | the handoff's Step 0 list | Not runnable: 789 is not merged; waits for the merge |

- Test progress log needed: `Yes` ([api-e2e-test-progress.md](api-e2e-test-progress.md)).

## Durable Coverage To Add

None. Reasons: AC-011's two sides are each tested against the frozen C-2 contract (devkit release tests; the server's
file-install E2E `API-46-08/09`); a durable cross-package test would need a full starter toolchain inside the server E2E.
API-06's Electron proof needs a packaged desktop build. The journeys' scripts are kept in the evidence folder.

## Durable Coverage To Update

None planned. (If API-04 shows a test that the stderr stack made stale, it is this ticket's to rewrite.)

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron (packaged `AutoByteus.app` from the fresh clone).
- Guideline: TESTING.md "Isolated desktop instance", `docs/isolated-app-instances.md`, Rule 13 (engine commands against a built AutoByteus).
- Web-equivalent behavior: the Applications page and app iframes (API-07, API-08).
- Shell-specific behavior: the engine and workers spawned by the Electron binary in Node mode (API-06: `dev --autobyteus <.app>`; API-07/08: the desktop's embedded server).
- Avoiding the user's app: own data roots under `/private/tmp/ab810-api`, own ports, `env -i`; never `/Applications/AutoByteus.app` or `~/.autobyteus`.

## Live Environment And Fixture Plan

- Order: API-01 and API-02 (clone) → API-03 → API-04 → API-05/06 (starter, `dev`) → API-07/08 (isolated instance). One heavy run at a time.
- Readiness: devkit's "serving" line; `isolated-app start` JSON `ok`; app page's first backend answer.
- Evidence: terminal transcripts, `worker.stderr.log` copies, sha256 lines, screenshots, DOM text from the app frames.
- Cleanup: dev session (Ctrl-C), isolated instance (`isolated-app stop`), scratch folders and the clone (exact paths).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Step 0 reruns after the 789 rebase (API-09) | 789 not merged into `personal` | overlap in `application-client.ts`, contracts `index.ts` | No | the stage that merges the base runs the handoff's Step 0 plan |
| AC-012 (release, npm publication, AC-004 on the released build) | delivery's step 9 | — | No | delivery |
| Windows/Linux desktop engines | another OS | source maps under Electron on Windows/Linux | No | none (same Electron/Node feature) |

## Ambiguities Or Reroute Triggers

None at planning time. Found during execution, not a reroute: `tsc -b` prints a backend or shared type error twice,
once per program (the frontend program also reaches backend files; design P1). Reported as a Low observation in the
execution report (API-05).

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No` (TESTING.md text is updated; no test file)
- Reroute Required Before Validation Execution: `No`
