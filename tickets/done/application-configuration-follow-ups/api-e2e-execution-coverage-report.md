# API/E2E Execution Coverage Report — application-configuration-follow-ups (autobyteus-39)

The run record and the result: what ran, what it proves, how confident I am, and the outcome. This file holds the Round B rerun 4 (the current round, `API-REV-006`, `Pass`: the merged base and `config` through the engine boundary) first, then the Round B rerun 3 (`API-REV-005`, `Pass`: the test-code corrections of CRR-010), then the Round B rerun 2 (`API-REV-004`, `Pass`), then the Round B rerun (`API-REV-003`, `Fail`: F-3 only), then Round B's first run (`API-REV-002`, `Fail`, superseded by the rerun for every case the rerun repeats), and Round A (delivered, `API-REV-001`) below them. The coverage investigation (`api-e2e-coverage-investigation.md`) is the plan; `api-e2e-revision-record.md` is the history across rounds.

# Round B rerun 4 (API-REV-006) — the merged base and `config` through the engine boundary (SR-007, SR-008, IR-007)

## Round

- Coverage investigation: `tickets/in-progress/application-configuration-follow-ups/api-e2e-coverage-investigation.md` (Round B rerun 4 part, at the top)
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-follow-ups/api-e2e-revision-record.md` / `API-REV-006`
- Test progress log: `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-progress.md` (the rows of rerun 4)
- Round and trigger: Round B rerun 4, triggered by code review CRR-012 Pass (IR-007, with FU-014): Delivery's `DR-002` had blocked the base merge as a Design Impact; SR-007 and SR-008 (ARCH-REV-006 Pass) answered it. `autobyteus-app config` now runs through the devkit's engine boundary (autobyteus-45): `openConfigureEngine`, `canConfigure` before any prompt, the secret only in the engine runner's IPC `run` message, the server's new frozen export `configureStandaloneApplication`, the reader rule for open words, a value-free refusal of an unknown change action
- Prior round reviewed: API-REV-005 (`Pass`, 93%), validated at `4e01528789`
- Base merged since the prior round: `Yes` (merge `f3dc779d18` of `origin/personal` @ `76049d5fe1`: autobyteus-45 (the devkit runs the installed AutoByteus as an engine), autobyteus-46 (the `update` kind), autobyteus-623 (the data dir's database named after `APP_ENV`), autobyteus-688 (host lifecycle, root views))
- Commit under test: `6a7f979178` (merge `f3dc779d18`; IR-007 code `f9d039de28`; FU-014 `822638dd26`; later commits add ticket documents only)
- **The merge plan (`reusing-test-results.md`, four groups), as run:**

| Group | Held | Result |
| --- | --- | --- |
| 1. Whole-tree checks | install, typechecks, codegen, declared imports | reused from `IMP-29`/`IMP-33` (typecheck baselines 925/291 server and 85/35 web unchanged, codegen current, declared imports pass). `git diff --name-only f9d039de28 HEAD -- . ':!tickets'` lists only `autobyteus-web/package.json` and `pnpm-lock.yaml` (FU-014's declared dependency, which `IMP-33` checks) |
| 2. Tests of files resolved by hand | devkit `cli.ts`, `start.ts`, `standalone-development-session.ts`, `package.json`, README; server transition service, `start-standalone-application-host.ts`, `application-configuration.e2e.test.ts`; web `ApplicationShell.vue`; `docs/design-cases.md` | rerun and passed: the devkit plain gate 99/99 (`B-rerun4-02`), the engine-config gate 32/32 (`B-rerun4-10`), the server E2E subset (`B-rerun4-06`: `application-configuration` 14/14, `standalone-application-configuration` 1/1, `application-listing-lifecycle` 10/10), the header probe (`B-rerun4-13`), web specs and guards (`B-rerun4-03`) |
| 3. This ticket's tests whose code or data the base changed | host lifecycle (688), the transition service (46's `update` kind), the database location (623), `ApplicationShell.spec.ts`, Round A's page-isolation E2E and probe | rerun and passed: server unit and architecture (`B-rerun4-04`: 434 pass, 1 base failure), whole integration (`B-rerun4-05`: 96 files, 548 tests), the E2E subset including `application-page-isolation` 8/8, the page-isolation probe (`B-rerun4-14`), the update case with a negative control (`B-rerun4-23`) |
| 4. Incoming tests that exercise code this ticket changed | autobyteus-46's listing and packages tests, the base's devkit engine tests | run inside the groups above (the plain gate holds the base's engine tests; the E2E subset holds the listing lifecycle); Delivery's `DR-002` results stand for the server and web suites outside the subset (the ticket's delta since reaches only the devkit, the server's standalone configuration module and its exports) |

- **Failures of the run and where they were run on the base** (`reusing-test-results.md`: a failure is run on the base): two cases fail on this commit, both also on `origin/personal` @ `76049d5fe1` in a detached worktree with no ticket code (`B-rerun4-30-failures-on-base.log`): the architecture guard "guards the exact SR-011 host definition and public/general run authority" (`FU-013`, found by Delivery) and `remove-built-in-project-task-manager-startup` E-002 and E-004 (`FU-010`: they block the removal with `chmod 0o555`, which root ignores). Both rows exist and were sent; no new urgent row
- **What stands from API-REV-002…005** (the code this round did not touch): the gone rule and its E2E (`API-31`, `API-46-11`), `HiddenLineEditor` and F-1/F-2/F-3 (the terminal file reran: 24/24), the bounded wait (the lock-wait file reran: 2/2, the load probe reran), DEC-009 (the header probe reran), Round A's Electron cases `API-20…API-26` (the base's Electron changes do not reach the frame, token or credential path; the page-isolation E2E and probe reran)
- Deviations from the investigation's plan, and why: (1) `API-B24` (the reader rule at the real CLI with a fake newer engine) is proven by the plain gate's case 8 (`config list` from a fake newer engine at the real CLI: unknown words shown as given, extra properties ignored, exit 0) and cases 11–14 (rerun in `B-rerun4-02`) and by `API-B20` S3 (the real export refuses an unknown action) rather than a new case; (2) the packaged installation is the Linux AppImage extracted with `--appimage-extract` as `TESTING.md` Rule 13 says (`B-rerun4-22`), on aarch64 Linux only; (3) AC-010's `update` kind cannot be reached through a product surface (the file and listing installers need exactly one application folder and a matching application id), so it is proven by the implementer's integration case with my negative control, and `API-46-11` proves the converse (an update keeps the secret, a remove clears it)
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/evidence` (files `B-rerun4-*`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium` (carried)
- Architectural risk (`Low`/`High`): `High` (carried)
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required` (High risk). No repository test file was added or changed by me this round; the durable files of Round B (`application-config-terminal.test.mjs`, `application-config-lock-wait.test.mjs`, the extended header probe, `API-31`'s comment) were already reviewed (CRR-010, CRR-011) and are unchanged since. The cumulative package for the review is the implementer's new engine-boundary tests (`application-config-engine`, `-export`, `-format`, `-command`, `fake-autobyteus.mjs`, `pty-terminal.py`) and the ticket-owned scripts `probes/API-B20-config-engine-scenarios.mjs` and `probes/API-B21-engine-installations.mjs`, with one non-blocking test note below

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `6a7f979178` | Linux aarch64 Docker container (`/.dockerenv`), root; load average 3 to 5 (shared with other agents) | Node v22.23.5; the built devkit (`pnpm build`) and the built server (`pnpm -C autobyteus-server-ts build`); `env -i` with a temp HOME | the engine is the built server folder (`--autobyteus <worktree>/autobyteus-server-ts`); `APP_ENV=test` |
| ENV-2 | `76049d5fe1` (detached worktree, no ticket code) | same container | the server of `origin/personal`, built (`pnpm install --frozen-lockfile --offline`, `test:integration:prepare`): it has `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost`, no `configureStandaloneApplication` (`grep -c` = 0) | the older engine of `API-B21`; the base side of the two failures |
| ENV-3 | `6a7f979178` | same container | the Linux desktop built from this commit by the release build command (`pnpm build:electron:linux`, build-only trust), `AutoByteus_personal_linux-arm64-1.5.15-beta.8.AppImage` extracted with `--appimage-extract` into `squashfs-root` (given with `--autobyteus`); its runner is its own `autobyteus` executable with `ELECTRON_RUN_AS_NODE=1` (Electron's Node) | the installation of `API-B22`; removed afterwards |
| ENV-4 | `6a7f979178` | same container | headless Chromium `/usr/bin/chromium`, probe-owned built node and Nuxt dev server; python 3.13 `pty.fork()` for the terminal | the browser and terminal surfaces |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-B02-devkit | AC-009; group 2 | devkit plain gate (the base's engine tests and the implementer's fake-engine tests) | `pnpm -C autobyteus-application-devkit test` | ENV-1 | Pass | `B-rerun4-02-devkit-plain-gate.log` | `# tests 99`, `# pass 99`, `# fail 0` | includes the reader rule (case 8 at the real CLI, cases 11–14 on the formatter), the capability refusal before any prompt, the secret only in the IPC message |
| API-B10 / B10-wait | AC-009; REQ-008; CR-005, CR-006, CR-007, SR-007 | `test:engine-config`: the real export, the built CLI against a running host and a stopped one, `--dev`, a read-only test vault, the 24 pseudo-terminal cases, the lock-wait file | `pnpm -C autobyteus-application-devkit test:engine-config` | ENV-1 | Pass | `B-rerun4-10-engine-config-gate.log` | `# tests 32`, `# pass 32`, `# fail 0`; `the command refused 5107 ms after its data dir was open (the bound is 5000 ms)` | the terminal and lock-wait files are mine (API-REV-004, -005), unchanged; they now run against the engine |
| API-B20 | AC-009; SR-007, SR-008 | my scenario script: the built CLI through the built server folder | `node probes/API-B20-config-engine-scenarios.mjs --output-dir=<dir>` | ENV-1 | Pass (18/18) | `B-rerun4-20-engine-config-scenarios.log` | S1 stdout only the command's lines, the announcement and the vault lines on stderr, refusal exit 1 with stdout empty; S2 the secret in no argv or environ of the devkit and the runner (both scanned while the run waited behind a held lock), no output, no plaintext file; S3 an unknown action `ROTATE` refused with the fixed line and nothing written, the result holds only the frozen members; S4 `set` on a secret field refused value-free; S5 a command with another `APP_ENV` sees `Not set` and the data dir holds one database per `APP_ENV` (the documented limit); S6 a bad `--autobyteus` path exits 1 with an empty stdout | two faults of my own script fixed on the way (an announcement regex; `data/applications` does not exist before a first save) |
| API-B11 | AC-009 "busy"; SR-006; the escalation trigger | `config` against a host under write load, through the engine | `node probes/API-B-config-load-probe.mjs --idle=20 --load=40 --burst=20 --runs=3`, three separate runs | ENV-1 | Pass (3 of 3) | `B-rerun4-11-config-load-probe.log` | per run: idle 20/20 ok, load with a person's gaps 40/40, no gap 20/20, four in parallel 4/4: 252 commands, 0 busy, 0 other; host logs: 0 busy or locked lines; the secret in no output; the host healthy (200) after about 717 inputs and about 710 turns answered per run | the wait is working through the engine (each command takes about 3.9 s: the engine starts per command) |
| API-B21 | AC-009 "refusal"; SR-007 | an older AutoByteus engine (`76049d5fe1`: no configure export) | `node probes/API-B21-engine-installations.mjs --older=<server folder>` | ENV-2 | Pass (6/6) | `B-rerun4-21-older-engine.log` | piped secret: exit 1, stdout empty, `This AutoByteus cannot configure standalone applications. Update AutoByteus.`; on a pseudo-terminal the prompt `Secret for` is never shown and nothing hangs; `list`, `set`, `clear` are refused alike; nothing is stored (the data dir is never created); `validate --target standalone` still passes on that engine | the refusal comes before any secret is asked for |
| API-B22 | AC-009; Rule 13; SR-007 | a packaged AutoByteus installation on its own Node | `node probes/API-B21-engine-installations.mjs --installation=<squashfs-root>` | ENV-3 | Pass (15/15) | `B-rerun4-22-installation-config.log` | `Using AutoByteus 1.5.15-beta.8 at …` on stderr; list; set text, number, multiChoice, boolean; a refused value exit 1 with its field line; the hidden prompt on a pty (shown, never echoed, `Set`); the piped secret behind a lock released after 1.5 s (waited, saved) with both processes scanned: no argv or environ holds it; `clear`; a lock held past the bound: the fixed busy line after 5153 ms from the data dir opening (Electron's Node honours the 5 s timeout); no plaintext file | one fault of my own script fixed on the way (a column-width regex); the synthetic secrets of `API-B20`/`B21` were renamed to plain words after the repository's secret gate flagged the key-shaped ones, so the build, the extraction and the three scripts were run again on the committed scripts (the logs are those runs) |
| API-B23 | AC-010 (the `update` kind) | real vault and `platform.sqlite`, the transition service | the implementer's integration case; negative control: the removal after the commit commented out in `application-catalog-transition-service.ts` | ENV-1 | Pass (with a negative control) | `B-rerun4-23-update-kind-ac010.log` | as committed 8/8; with the removal off the reload, update and remove cases fail (3 failed, 5 passed); the file restored (`git diff --quiet`) | no E2E case can drop an application through an `update`; `API-46-11` proves the converse |
| API-B02 | group 3 | server unit and architecture | `vitest run tests/architecture tests/unit/application-storage … tests/unit/standalone-application-host --testTimeout=60000` | ENV-1 | Pass (1 base failure) | `B-rerun4-04-server-unit-architecture.log`, `B-rerun4-30-failures-on-base.log` | 77 files and 434 tests pass; the one failure is FU-013 and fails on the base alone | |
| API-B04 | group 3 | whole server integration | `pnpm -C autobyteus-server-ts test:integration` | ENV-1 | Pass | `B-rerun4-05-server-integration-suite.log` | 96 files / 548 tests pass, 21 files skipped; the previous run had 97 / 556: the base (`809acffadb`, autobyteus-688) deleted `chat-socket-content-cadence.integration.test.ts` and changed others | |
| API-B05 / API-29 / API-31 / API-46-11 | AC-010…AC-012; group 2, 3 | built-server E2E subset (`env -i`) | `vitest run tests/e2e/applications tests/e2e/runtime/application-import-codex-launch… application-reload-repair… agent-runtimes-running-agents… tests/e2e/projects/projects-startup-migration… tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup…` | ENV-1 | Pass (2 base failures) | `B-rerun4-06-server-e2e-subset.log`, `B-rerun4-06-api31-receipt.json`, `B-rerun4-30-failures-on-base.log` | 9 files pass, 62 tests; the two failures are E-002 and E-004 of the removal suite (FU-010, root), the same two fail on the base | |
| API-B03 | group 2 | web specs and guards | `vitest run components/applications utils/application localization stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts`, then the three guards | ENV-1 | Pass | `B-rerun4-03-web-specs-and-guards.log` | 44 files / 215 tests (previously 45 / 215: the base deleted the three `services/eventMonitor` specs, one of which the `pages` glob matched; `settings.spec.ts` +2 and `applicationStore.spec.ts` +1 come from the base); the localization audit has zero unresolved findings | |
| API-B13 | AC-013, DEC-006, DEC-009; group 2 (`ApplicationShell.vue` resolved by hand) | header probe in headless Chromium against a built node | `pnpm -C autobyteus-web test:e2e:application-setup-header -- --output-dir=<dir> --browser-executable=/usr/bin/chromium` | ENV-4 | Pass | `B-rerun4-13-header-probe-result.log` and three screenshots | `result: Pass`: three apps in English and Chinese, setup page and Configure panel, the loading moment | |
| API-B14 | Round A AC-001…AC-005; FU-014; group 3 | Round A's page-isolation probe in headless Chromium | `pnpm -C autobyteus-web test:e2e:application-page-isolation -- --output-dir=<dir> --browser-executable=/usr/bin/chromium` | ENV-4 | Pass | `B-rerun4-14-page-isolation-probe-result.log` and a screenshot | `result: Pass` with cases `a` to `f` and the descriptor; the browser errors are the expected blocks of the sandboxed frame (origin `null`: CORS, no `localStorage`, ws 403); no token in the console or the backend log | the probe now resolves the frontend SDK through the web package's declared dependency (FU-014) |
| Everything else | all | — | — | — | Reused (API-REV-002…005) | — | no code or test changed since in the paths they reach (see "What stands" above) | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-009 (the standalone configuration command, hidden prompt, stdin, bounded wait, refusals, secret hygiene) | Yes | API-B02-devkit, API-B10/B10-wait, API-B20, API-B11, API-B21, API-B22 (the engine boundary on three real engines: the built server folder, an older engine, a packaged installation), API-REV-002…005 for the editor | Proven | the terminals are Linux pseudo-terminals driven from python; no macOS or Windows terminal and no macOS or Windows packaged installation could be run here |
| AC-010 (a gone application's secrets are removed, including the base's `update` kind) | Yes | API-B23, API-B04, API-B05 (`API-31`, `API-46-11`) | Proven | an `update` cannot drop an application through a product surface; the case runs only in the integration test (with a negative control) |
| AC-011, AC-012 | Yes | API-B04, API-B05 | Proven (rerun) | |
| AC-013 (setup header, DEC-006/DEC-009) | Yes | API-B13 | Proven (rerun) | |
| AC-014 and Round A AC-001…AC-007 | as before | API-B14, API-B05 (`application-page-isolation`); Round A's Electron cases stand | Proven (reused and rerun) | the Electron window was not rerun: no code or build input of its frame, token or credential path changed |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | API-B10, B20, B21, B22, B23 on top of API-REV-002…005 | none material | — |
| Changed-boundary execution directness | 95% | 95% | the real devkit CLI through a real engine runner into a real server export and a real vault, on three engines | none material | — |
| Cross-boundary integration realism and mock gap | 92% | 94% | the packaged installation on its own Node (API-B22) and the older engine (API-B21) replaced the fake engines of the repository tests; the load probe through the engine | the fake LM Studio model of the load probe; one platform | a real model; a macOS or Windows installation |
| Environment, configuration, identity, and fixture fidelity | 90% | 91% | API-B22 (Rule 13), API-B20 S5 | a Linux aarch64 container only; no macOS or Windows installation; hand-written key bytes; no terminal emulator installed | macOS and Windows runs of `API-B22` and `API-B10` |
| Failure, edge-case, lifecycle, and recovery evidence | 93% | 94% | the capability refusal before any prompt (API-B21), the unknown action (S3), the lock wait on three runtimes (API-B10-wait, API-B11, API-B22), the bad `--autobyteus` path (S6), the `update` negative control | keys not tried cannot be excluded | — |
| User-surface, browser, and desktop-shell confidence | 92% | 92% | API-B13, API-B14, the installation as a user would hand it to `config` | the Electron window not rerun this round | an Electron window run of the merged build |
| Durable regression coverage quality and relevance | 94% | 94% | `test:engine-config` 32/32, the plain gate 99/99, the update case with its negative control | the load and holds measurements and the scenario scripts stay ticket-owned (timing-dependent, heavy); one non-blocking test note on `application-config-engine.test.mjs` (leaves `abx-config-engine-*` temp folders) | the implementer's cleanup of those folders |

- Overall post-repository confidence: 93% (simple average of 95, 95, 92, 90, 93, 92, 94 = 93.0)
- Overall final confidence: 94% (simple average of 95, 95, 94, 91, 94, 92, 94 = 93.6)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`. The gap: the proof of the packaged `config` stops at Linux (aarch64): a macOS app and a Windows install, the other two layouts the installation resolver reads, were not run, and the terminal is a pseudo-terminal driven from python (no terminal emulator). I closed the part I could: a real packaged AutoByteus installation on its own Node (Rule 13) and a real older engine, both through the real CLI
- Confidence-limiting residual risks: the macOS and Windows installation layouts and terminals; the Electron window of the merged build; a real model under `config`

## Broader Validation Decision (Mandatory)

- Decision: `Done`
- Rationale: the delta is the merge of a large base and a change of the command's boundary, so the whole server unit and architecture suite, the whole integration suite, the E2E subset around applications, the web specs and guards, both browser probes and the devkit gates were run, and the new boundary was run on three real engines. Two failures remain and both fail on the base alone (`FU-010`, `FU-013`)

## Desktop Application Validation (When Applicable)

The merged Linux desktop was built and its extracted installation was driven by `config` as an engine (`API-B22`). The Electron window itself was not launched this round (no change reaches the application frame, token or credential path; `git diff` of the desktop sources against `4e01528789` is the base's own changes); Round A's window results (`API-20…API-26`, API-REV-001) stand. The build outputs (`electron-dist`, `resources/server`) and the extracted folder were removed.

## Persisted-Data Transition Checks (When Applicable)

Applicable and covered: the base's `update` kind removes the secrets of a dropped application (`API-B23`); a data dir shared by a host and `config` holds one database per `APP_ENV` (`API-B20` S5: `test.db`, `development.db`, `production.db`), so a command and a host started with different values of `APP_ENV` do not see each other's values or vault (documented, not detected: autobyteus-623).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `Yes` (SR-007/SR-008: an older AutoByteus is refused with an update line; an unknown word of a newer engine is shown as given)
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the refusal and the reader rule are the approved behavior, not a legacy path)
- Durable coverage added or retained only for compatibility-only behavior: `No` (`API-B21` and the reader-rule cases prove the approved forward and backward behavior at its boundary)

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No` by me (the implementer's IR-007 added the engine-boundary tests; I ran them). Ticket-owned automation added (not repository coverage): `probes/API-B20-config-engine-scenarios.mjs`, `probes/API-B21-engine-installations.mjs`; changed: `probes/API-B-config-load-probe.mjs` (the commands go through `--autobyteus <server folder>` with `APP_ENV=test`)
- Added or updated paths attached for proportional test-code review: `Yes`, the implementer's new tests and the two ticket-owned scripts (see Routing Classification)
- **Non-blocking test note for the reviewer (this ticket's own file):** `autobyteus-application-devkit/tests/application-config-engine.test.mjs` creates a folder in the OS temp (`abx-config-engine-*`, `tempDirectory`) for each case and never removes it (18 left on this machine). It does not change a result; `autobyteus-cli-engine.test.mjs` shows the clean pattern (`fs.rm(tempRoot)` in `after`). The same flaw in the base's two engine test files is `FU-015`

## Dependencies Mocked Or Emulated

The typist is a pseudo-terminal; the other writer's lock is a second `DatabaseSync` connection; the model of the load probe is a fake LM Studio server; the implementer's repository tests use fake engines (the real engines run in `API-B20`, `API-B21`, `API-B22`). The installation is the real built desktop, unsigned, built with a build-only trust.

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| The negative control's one-line change in `application-catalog-transition-service.ts` | Yes | restored from a backup; `git diff --quiet` | clean |
| `autobyteus-web/electron-dist`, `autobyteus-web/resources/server`, the extracted `squashfs-root` | Yes | removed | removed |
| The detached worktree `/root/.autobyteus-e2e/a39/r4/older-engine` | Yes | `git worktree remove --force`, `git worktree prune` | removed (`git worktree list` has no entry) |
| `/tmp/a39-*` probe roots; each probe's own data dirs, hosts and locks | Yes | each script removes its root; the host is closed by the probe | no leftover process of mine |
| `/tmp/abx-*` folders (about 870) | No | left (made by the devkit's engine tests of other runs and agents; none from my runs, which used their own TMPDIR) | `FU-015` |

## Preliminary Classification (On `Fail`)

Not applicable: the result is `Pass`.

## Latest Authoritative Result

- Result: `Pass` (API-REV-006)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): none open; the platform limits of AC-009 are named in the scorecard
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (proportional test-code review of the cumulative package, High risk)
- Notes:
  - `config` works through the engine boundary on a built server folder, an older engine (refused before any prompt) and a packaged installation; the secret never leaves the IPC message and the vault; stdout carries only the command's lines; the wait works under load (252 commands, 0 busy).
  - Two failures on the commit fail on the base alone (`FU-010`, `FU-013`; both already sent). `FU-015` (a test-hygiene row for the base's engine tests) is new and not urgent.
  - One non-blocking test note for the reviewer: `application-config-engine.test.mjs` leaves its temp folders.

---

# Round B rerun 3 (API-REV-005) — the test-code corrections of CRR-010 (TR-001, TR-002)

## Round

- Coverage investigation: `tickets/in-progress/application-configuration-follow-ups/api-e2e-coverage-investigation.md` (Round B rerun 3 part, at the top)
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-follow-ups/api-e2e-revision-record.md` / `API-REV-005`
- Test progress log: `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-progress.md` (the rows of rerun 3)
- Round and trigger: Round B rerun 3, triggered by the proportional test-code review `api-e2e-test-review-report.md` (CRR-010, `Fail`): two `Local Fix` findings owned by API/E2E, in test code only. Product code `421cc837a6` is unaffected (CRR-009 Pass)
- Prior round reviewed: API-REV-004 (`Pass`, 93%); its product results stand (`git diff --name-only 012edc4ef5 HEAD -- . ':!tickets'` before my edits is empty)
- Base merged since the prior round: `No`
- Findings fixed:
  - **TR-001** (stale and duplicate cases): the four cases "the left arrow / the Delete key / Ctrl-D / Ctrl-U at the hidden prompt does not put control characters into the secret" accepted a refusal the approved behavior (CR-005 / SR-006) excludes, and duplicated the exact-value cases. Removed from `application-config-terminal.test.mjs` (28 → 24 cases). Their four keys were already in the exact-value table (left arrow `abc`, Delete `abcd`, Ctrl-D in the middle of a line `abc`, Ctrl-U `xyz`), so nothing moved
  - **TR-002** (a non-deterministic timing assertion): case 2 of `application-config-lock-wait.test.mjs` proved the 5 s wait as (the locked run) − (a separate unlocked run) with a 1.5 s margin; identical idle runs of the command spread 11.2–16.3 s on this host. It now measures inside the locked run, from the moment the command's `Secret vault:` line (data dir open) reaches the test to the command's exit, and asserts at least `5000 − 500` ms; the unlocked run is kept only to put a known value in place for the "nothing changes" check. `startCli` records `openedAt()` for this; case 1 uses it too
  - Non-blocking note: the comment in `API-31` (`application-configuration.e2e.test.ts` l.827) said "B's and E's secrets stay" where the code checks D and E; corrected (a comment only: `git diff` shows one changed line)
- Deviations from the investigation's plan, and why: none
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/evidence` (files `B-rerun3-*`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium` (carried)
- Architectural risk (`Low`/`High`): `High` (carried)
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required` (a second pass of the review: the two changed files go back to `/code_reviewer`)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `3f75f25ca9` (product code `421cc837a6`; later commits add ticket documents only) + my two test files and the one comment in the working tree | Linux aarch64 Docker container (`/.dockerenv`), root; load average 3 to 4 | Node v22.23.5; the built devkit and server of API-REV-004 (untouched) | `node --test`; python 3.13 for the pseudo-terminal |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-B10 | AC-009; REQ-008 "hidden prompt"; CR-005, CR-007; TR-001 | **durable** `config set-secret` at a real pseudo-terminal | `cd autobyteus-application-devkit && node --test tests/application-config-terminal.test.mjs` | ENV-1 | Pass | `B-rerun3-10-terminal-tests.log` | `# tests 24`, `# pass 24`, `# fail 0`: the 24 remaining cases (the same cases as API-REV-004's 28 less the four loose ones), among them the exact-value cases of the four keys that were duplicated and the five bare-Escape cases | the four removed cases asserted less than the exact-value cases do for the same keys |
| API-B10-wait | AC-009 "busy"; SR-006 / CR-006; TR-002 | **durable** the built CLI against a real data dir whose `platform.sqlite` another connection holds with `BEGIN EXCLUSIVE` | `cd autobyteus-application-devkit && node --test tests/application-config-lock-wait.test.mjs` | ENV-1 | Pass | `B-rerun3-10-lock-wait-tests.log`, `B-rerun3-10-lock-wait-negative-control.log` | `# pass 2`, `# fail 0`; the diagnostic line `the command refused 5209 ms after its data dir was open (the bound is 5000 ms)`. **Negative control** (the wait removed from the built server: `timeout: 0`): `# pass 0`, `# fail 2`; case 2 reports `the command refused 30 ms after its data dir was open: it did not wait the 5000 ms bound out`; `dist` restored and `diff`ed identical | the measured wait cannot depend on another run: it starts at the command's own "data dir open" line and ends at its exit, and the command's wait is never shorter than the bound (5209 ms here; 30 ms without the wait) |
| API-31 | AC-010…AC-012 | built Studio E2E | — | — | Not rerun (a comment changed) | `git diff` | one comment line; no behavior; the case ran in API-REV-003 (`B-rerun-05-server-e2e-subset.log`) | the reviewer asked to rerun only the two changed files |
| Everything else | all | — | — | — | Reused (API-REV-004 and API-REV-003) | — | no product code, no other test file changed | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-009 | Yes | API-B10 (24 cases), API-B10-wait (2 cases, with the negative control), API-REV-004's B10-explore and B02, API-REV-003's B11 | Proven | the same proof as API-REV-004 with two sharper durable files |
| AC-010 … AC-014 | as before | as in API-REV-004 | Proven (reused) | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | as API-REV-004 | none material | — |
| Changed-boundary execution directness | 95% | 95% | as API-REV-004 | none material | — |
| Cross-boundary integration realism and mock gap | 93% | 93% | as API-REV-004 | the fake model of the load probe | a real model run under `config` |
| Environment, configuration, identity, and fixture fidelity | 90% | 90% | as API-REV-004 | a Linux container only; hand-written key bytes; no terminal emulator installed | a macOS terminal run of `API-B10` |
| Failure, edge-case, lifecycle, and recovery evidence | 93% | 93% | as API-REV-004 | keys not tried cannot be excluded | — |
| User-surface, browser, and desktop-shell confidence | 93% | 93% | as API-REV-004 | the Electron window not run | — |
| Durable regression coverage quality and relevance | 94% | 95% | API-B10 (24 cases, none stale or duplicated), API-B10-wait (the wait proven inside one run, with a negative control), API-B13 | the load and holds measurements stay ticket-owned (timing-dependent) | — |

- Overall post-repository confidence: 93% (simple average of 95, 95, 93, 90, 93, 93, 94 = 93.3)
- Overall final confidence: 93% (simple average of 95, 95, 93, 90, 93, 93, 95 = 93.4)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (the gap is the terminal platform, as in API-REV-004: a Linux container only, no terminal emulator installed)
- Confidence-limiting residual risks: as API-REV-004

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` for this rerun
- Rationale: the change is to two test files and one comment. Both changed files were run in the environment that matters (a real pseudo-terminal and the built CLI against a real locked database), and the changed assertion has its negative control; no product code, browser or desktop path is reached

## Desktop Application Validation (When Applicable)

Not applicable (test code only).

## Persisted-Data Transition Checks (When Applicable)

Not applicable.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No` (TR-001 removed stale cases that tolerated a refusal the decided behavior excludes)

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` | Updated (four cases removed: 28 → 24) | API-B10 | Obsolete assertion: "the saved secret holds no control character, or the command refused and changed nothing". Upstream evidence: CR-005 / SR-006 decided that these keys are ignored (exit 0, the typed text saved), which `…the saved secret is exactly "abc"` (left arrow), `"abcd"` (Delete), `"abc"` (Ctrl-D mid-line) and `"xyz"` (Ctrl-U) assert. Replacement: those four cases (already present) |
| `autobyteus-application-devkit/tests/application-config-lock-wait.test.mjs` | Updated (case 2 measures the wait inside the locked run; `startCli` records `openedAt()`) | API-B10-wait | — |
| `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` | Updated (one comment) | API-31 | — |

- Added or updated paths attached for proportional test-code review: `Yes` (the two changed files; the comment line is named)

## Dependencies Mocked Or Emulated

As API-REV-004 (the typist is a pseudo-terminal; the other writer's lock is a second `DatabaseSync` connection).

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| The negative control's mutated built file (`autobyteus-server-ts/dist/application-storage/utils/open-application-database.js`, `timeout: 0`) | Yes | restored from the backup and `diff`ed identical; the backup removed | restored |
| `autobyteus-application-devkit/.tmp-tests/` and test-owned hosts and data dirs | Yes | each test's own `after`; the folder removed | no leftover process of mine |

## Preliminary Classification (On `Fail`)

Not applicable: the result is `Pass`.

## Latest Authoritative Result

- Result: `Pass` (API-REV-005)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): none
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (the second pass of the test-code review: `application-config-terminal.test.mjs`, `application-config-lock-wait.test.mjs`)
- Notes:
  - TR-001 and TR-002 are fixed and rerun. The product results of API-REV-004 and API-REV-003 stand.
  - The implementation's busy-lock case in `application-config-command.test.mjs` overlaps lock-wait case 2 (the reviewer's non-blocking note): I left both; whether to keep both is a later choice.

---

# Round B rerun 2 (API-REV-004) — the fix of F-3 (a bare Escape key at the hidden prompt)

*Test-code corrections after rerun 2: see rerun 3 above (the terminal file is now 24 cases; lock-wait case 2 measures inside its run). The product results of this rerun stand.*

## Round

- Coverage investigation: `tickets/in-progress/application-configuration-follow-ups/api-e2e-coverage-investigation.md` (Round B rerun 2 part, at the top)
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-follow-ups/api-e2e-revision-record.md` / `API-REV-004`
- Test progress log: `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-progress.md` (the rows of rerun 2)
- Round and trigger: Round B rerun 2, triggered by code review CRR-009 Pass (a Targeted Delta Review of IR-006): the fix of F-3 (CR-007) in `autobyteus-application-devkit/src/commands/hidden-line-editor.ts`
- Prior round reviewed: API-REV-003 (`Fail`, 91%: F-3 only; F-1, F-2, DEC-009/AC-013 and the repository checks verified there)
- Base merged since the prior round: `No` (no merge commit between `4d90554c67` and `012edc4ef5`)
- The delta under test (`git diff --name-only 4d90554c67 012edc4ef5 -- . ':!tickets'`): `autobyteus-application-devkit/src/commands/hidden-line-editor.ts` (`feed` drops a pending bare ESC at the end of each write; CSI and SS3 sequences still carry across writes; ESC plus one character in the same write is still one key) and its unit test `tests/hidden-line-editor.test.mjs`. Nothing else
- Deviations from the investigation's plan, and why: none. One addition: a throwaway pseudo-terminal exploration of eleven more reflex keys around a bare Escape (the keys API-REV-003 named as not tried: ESC ESC, Alt-Enter, a long paste), deleted after the run
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/evidence` (files `B-rerun2-*`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium` (carried; confirmed by CRR-009)
- Architectural risk (`Low`/`High`): `High` (carried; confirmed by CRR-009)
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required` (High risk; the durable test files of Round B are sent to `/code_reviewer`: `application-config-terminal.test.mjs`, `application-config-lock-wait.test.mjs` with its name in the devkit `package.json` test script, and the extended `application-setup-header-probe.mjs`)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `012edc4ef5` (product code `421cc837a6`, on `5186cf903c`; later commits add ticket documents only) | Linux aarch64 Docker container (`/.dockerenv`), root; load average 4 to 6 | Node v22.23.5; devkit rebuilt from this commit with `pnpm build` (`dist/commands/hidden-line-editor.js` sha1 `51cf242d17`, the same as the implementation's build); the built server of API-REV-003 (untouched by the delta) | `node --test`; python 3.13 for the pseudo-terminal |
| ENV-2 | same | same | the built devkit CLI and the built standalone host (`autobyteus-app start`) on a test-owned data dir; a real pseudo-terminal (`pty.fork()`) | own data dir and vault; synthetic secrets |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-B10 | AC-009; REQ-008 "hidden prompt"; CR-005, CR-007 | **durable** `config set-secret` at a real pseudo-terminal, the built host running on the same data dir | `cd autobyteus-application-devkit && node --test tests/application-config-terminal.test.mjs` | ENV-2 | **Pass** | `B-rerun2-10-terminal-tests.log` | `# tests 28`, `# pass 28`, `# fail 0`: the 23 cases that passed in API-REV-003 still pass, **and the five bare-Escape cases (22-26) that were red now pass**: Esc before the first character saves `abc`; `abc`, Esc, `de` saves `abcde`; `ab`, Esc, `Ocd` saves `abOcd`; `ab`, Esc, `[x` saves `ab[x`; `abc`, Esc, Enter ends the line and saves `abc`. Case 21 (a sequence split across two writes is dropped whole) and case 13 (Alt-b, ESC and a letter in one write) stay green | the same test file, unchanged since API-REV-003 (red then, green now: the before/after pair is `B-rerun-10-terminal-tests-bare-escape.log` and this log) |
| API-B10-explore | AC-009 | the same pseudo-terminal harness, a throwaway test (deleted after the run) | eleven runs: two bare Escapes a second apart; Esc then Backspace; Esc then Ctrl-U; Esc then a left arrow; ESC ESC in one write; Alt-Enter in one write; a 2000-character paste in one write; bracketed-paste markers split across three writes; ESC split from `[` across two writes; Esc at the end then Enter; Esc then Ctrl-C | ENV-2 | Pass (all as intended) | `B-rerun2-10-reflex-key-exploration.log` | `abcd`, `ac`, `xy`, `abc`, `abcd`, `ab`, the 2000 characters exactly, `pasted`, `ab[Dc`, `abc`; Esc then Ctrl-C prints `Cancelled; nothing changed.`, exit 1, the saved secret unchanged | Observations that are the documented rules, not defects: Alt-Enter (ESC and CR in one write) is one key, so its Enter does not end the line and a second Enter does (nothing wrong is saved); an ESC separated from its `[` by a pause reads as a bare Escape followed by text (`ab[Dc`), the limit the implementation recorded and the reviewer accepted: a terminal sends a key's sequence in one write |
| API-B02 | AC-009 (devkit) | the whole devkit test script on this commit | `pnpm -C autobyteus-application-devkit test` | ENV-1/2 | Pass | `B-rerun2-02-devkit-tests.log` | `# tests 68`, `# pass 68`, `# fail 0`, `# skipped 0` (the five files: devkit, config-command, terminal, lock-wait, hidden-line-editor; the editor's unit tests included) | the first full devkit run of API-REV-003 was 54 of 56 because of two faults of my own new cases, fixed there; this is the clean receipt |
| API-B01, B03, B04, B05, B10-wait, B11, B13, B14 | all | — | — | — | Reused (API-REV-003) | `B-rerun-01…B-rerun-13` | the delta (`hidden-line-editor.ts` and its unit test) is reached by no server, web, host, load, lock or header path: the server and web typechecks, the server units and the whole integration suite, the E2E subset, the lock-wait file, the load and holds probes, the header probe and the docs read stand as API-REV-003 recorded them (`reusing-test-results.md`: reuse when the delta does not reach the code). The lock-wait file ran again inside the 68 | the devkit build (`tsc`) ran in `pnpm build` and passes |
| API-B12, B16 | AC-010…AC-012, AC-014 | — | — | — | Reused (API-REV-002, API-REV-003) | — | not reached | |
| API-B15 | AC-009 packaged | `npm pack` | — | — | Not Tested | — | — | optional; the packed devkit needs the server package, which cannot be installed offline here |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-009 | Yes | API-B10 (28 cases), API-B10-explore, API-B02 (68 of 68), API-B10-wait and API-B11 (API-REV-003), API-B14 | Proven | the hidden prompt keeps exactly what a person types for 12 editing keys and a bare Escape key, ignores sequences whole, ends at Enter, cancels at Ctrl-C and at Ctrl-D on an empty line; the busy trigger is settled (0 busy answers with the wait in place; the fixed line after the 5 s wait when a lock outlasts it) |
| AC-010 | Yes | API-B05, API-B04 (API-REV-003) | Proven (reused) | |
| AC-011 | Yes | API-B05, API-B04 (API-REV-003) | Proven (reused) | |
| AC-012 | Yes | API-B05, API-B04 (API-REV-003) | Proven (reused) | |
| AC-013 | No | API-B13, API-B03 (API-REV-003) | Proven (reused) | |
| AC-014 | No | API-B16 | Proven (reused) | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 95% | API-B10 (28 of 28), API-B10-explore, API-B02, and API-REV-003's B10-wait, B11, B13 | none material | — |
| Changed-boundary execution directness | 93% | 95% | the real built CLI, host, vault and a real pseudo-terminal at the changed editor | none material | — |
| Cross-boundary integration realism and mock gap | 90% | 93% | the pseudo-terminal and the running host (this delta); API-REV-003's load and holds probes (not reached by this delta) | the agent runs' model of the load probe is a fake streaming server (inference only) | a real model run under `config` |
| Environment, configuration, identity, and fixture fidelity | 88% | 90% | ENV-1/2; the Node of the desktop shell checked in API-REV-003 (24.19.0) | a Linux container only: no macOS or Windows terminal; no terminal emulator (tmux, screen) installed to produce real key encodings, so the keys are the byte strings xterm sends, written by hand; a person's key timing is emulated by pauses | a macOS terminal run of `API-B10` |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 93% | API-B10 (the five F-3 cases red before and green now), API-B10-explore (eleven more reflex keys), API-REV-003's negative controls | keys not tried cannot be excluded; the ESC-split-from-`[` limit is accepted | — |
| User-surface, browser, and desktop-shell confidence | 90% | 93% | API-B10 (a real terminal), API-REV-003's `API-B13` (rendered, two locales, five surfaces) | the Electron window not run | — |
| Durable regression coverage quality and relevance | 90% | 94% | API-B10 (28 cases, all green), API-B10-wait with its negative control, API-B13, API-B02 (68 of 68) | the load and holds measurements stay ticket-owned (timing-dependent) | — |

- Overall post-repository confidence: 90% (simple average of 92, 93, 90, 88, 90, 90, 90 = 90.4)
- Overall final confidence: 93% (simple average of 95, 95, 93, 90, 93, 93, 94 = 93.3)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No` (the lowest is environment fidelity at 90%)
- Default final confidence target of `95%` met: `No`
- Confidence gap and the surface chosen to close it (90-94% band): the gap is the platform of the terminal (Linux container only) and the hand-written key encodings. The surface that would close it, a macOS or Windows terminal run of `API-B10` (or a terminal emulator that produces real key encodings), is not available in this environment; I searched for one (`tmux`, `screen`, `expect`, `pyte`: none installed). The delta is a pure function over strings (`HiddenLineEditor.feed`), which the 28 pseudo-terminal cases, the editor's unit tests and the eleven extra probes all exercise; the residual risk is the terminal's own behavior, not the editor's logic
- Confidence-limiting residual risks: the terminal platform (Linux container only); the gated host-shutdown E2E cannot pass in this container (FU-009, fails on the base too); the synchronous busy wait can stall the host's event loop for up to the hold (the design's accepted residual risk)

## Broader Validation Decision (Mandatory)

- Decision: `Required` — executed
- Execution mode: `CLI` (a real pseudo-terminal against the built CLI and host)
- Confidence gap or residual risk it addresses, and the expected gain: the fix changes what a person's key presses do at a hidden prompt; only a terminal run shows that. The five red cases of API-REV-003 are green and eleven further reflex keys behave as intended
- Browser validation needed, and why or why not: no; the delta touches no browser, web or shell code

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: not applicable to this delta (a devkit CLI editor); API-REV-003 checked the shell's Node for the busy wait
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: none for this delta

## Persisted-Data Transition Checks (When Applicable)

- Not applicable: the delta changes what text the prompt keeps, not any stored data or schema; the data dir, vault and secrets were test-owned
- Approved persisted-data decision / transition followed: N/A

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No` (no file of mine changed in this rerun; the five F-3 cases were added in API-REV-003 and are now green)

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (28 cases) | Retained (updated in API-REV-003) | API-B10 | — |
| `autobyteus-application-devkit/tests/application-config-lock-wait.test.mjs` and its name in `autobyteus-application-devkit/package.json` | Retained (added in API-REV-003) | API-B10-wait, API-B02 | — |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` | Retained (updated in API-REV-003) | API-B13 | — |

- Added or updated paths attached for proportional test-code review: `Yes` (the three files above, with the `package.json` test script, in the handoff to `/code_reviewer`)
- Diff or repository evidence supplied for removed paths: not applicable
- Ticket-owned automation (not repository coverage): `probes/API-B-config-load-probe.mjs` (unchanged in this rerun)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The typist | a pseudo-terminal driven by `python3 pty` | a real keyboard is not available; the terminal driver, raw mode and line discipline are the real ones | a person's key timing is emulated by pauses (0.15 s default, 1 s for the Escape cases); the key byte strings are the ones xterm sends, written by hand |
| Packages | the configuration fixture package | it declares every field kind | none |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| The throwaway exploration test `tests/zz-explore-escape.test.mjs` | Yes | deleted after the run | removed (checked with `ls tests`) |
| Test-owned hosts, data dirs and `autobyteus-application-devkit/.tmp-tests/` | Yes | each test's own `after`; the folder removed | no leftover process of mine; folder removed |
| `autobyteus-application-devkit/dist` rebuilt with `pnpm build` | Yes | untracked build output, never staged (the build is byte-identical to the implementation's) | left untracked |

## Preliminary Classification (On `Fail`)

Not applicable: the result is `Pass`.

## Latest Authoritative Result

- Result: `Pass` (API-REV-004)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): none. AC-009…AC-014 are proven
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (proportional test-code review: the carried classification is High risk and the route is `Code Review`)
- Notes:
  - F-3 is fixed and verified: the five red cases are green, the 23 others stay green, eleven more reflex keys behave as intended, and the whole devkit script passes 68 of 68 with none skipped.
  - F-1, F-2, DEC-009/AC-013 and the repository checks stand as API-REV-003 verified them (the delta does not reach them).
  - Follow-ups: FU-012 (the bare Escape) is resolved by IR-006; FU-010 and FU-011 (urgent: fail on the base too) were sent by the Solution Designer; FU-009 (the gated shutdown E2E) stands. None blocks this result.
  - API-REV-003's record follows unchanged, then API-REV-002's and Round A's.

---

# Round B rerun (API-REV-003) — after the fixes of F-1 (CR-005) and F-2 (CR-006 / SR-006)

*Superseded for `API-B10` by rerun 2 above (F-3 fixed); every other case of this rerun stands.*

## Round

- Coverage investigation: `tickets/in-progress/application-configuration-follow-ups/api-e2e-coverage-investigation.md` (Round B rerun part, at the top)
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-follow-ups/api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-progress.md` (the rows of the rerun)
- Round and trigger: Round 3 of the ticket's API/E2E (the rerun of Round B), triggered by code review CRR-007 Pass for IR-005 (`/code_reviewer`): the fixes of F-1 (CR-005: `HiddenLineEditor`) and F-2 (CR-006 / SR-006 / ARCH-REV-004: a 5 s wait on a locked application database, `openApplicationDatabase`), and DEC-009 (the card pill and the entry gate, my FU-008)
- Prior round reviewed: Round B first run (API-REV-002, `Fail`, 89%: F-1, F-2); Round A (API-REV-001, `Pass`, 95%)
- Base merged since the prior round: `No` (no merge commit between `231faa4c7b` and `ef69ad8737`), so the reuse rule's merge plan does not apply; the plan followed the delta (`git diff --name-only 231faa4c7b 171048d178 -- . ':!tickets'`: 25 files)
- Deviations from the investigation's plan, and why:
  - A failing case was added during the run: a **bare Escape key** at the hidden prompt (finding F-3, below). I first filed it as a follow-up (FU-012); the Solution Designer ruled it this ticket's (new code of the change, the same consequence as F-1), so it is a failing case of this rerun and FU-012 stays as the record, "taken into this ticket".
  - `API-B15` (a packaged devkit outside the repository) stays `Not Tested` (as in API-REV-002).
  - Round A's Electron cases and `API-B12`, `API-B14`'s logic, `API-B16` were not repeated: the delta does not reach them (`reusing-test-results.md`). The docs of the delta (README, `applications.md`) were reread against the behavior.
  - Failing tests outside the change were each run on the base `9cd1281f13` (a detached worktree, `pnpm install --frozen-lockfile --offline`, `test:integration:prepare`); all of them fail there with the same error: FU-009, FU-010, FU-011 (the last two urgent, sent by the Solution Designer).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/evidence` (files `B-rerun-*`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium` (carried; confirmed by CRR-007)
- Architectural risk (`Low`/`High`): `High` (carried; confirmed by CRR-007)
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required` (not reached: the result is `Fail`; failure-origin review comes first)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `ef69ad8737` (product code `171048d178`, on `342ab60d39`; later commits add ticket documents only) + my test changes in the working tree | Linux aarch64 Docker container (`/.dockerenv`), root; load average 3 to 76 (other agents share the machine) | Node v22.23.5; server and devkit built from this commit (`test:integration:prepare`, devkit `build`); Vitest 4; `node --test` | E2E under `env -i` with a resolved temp HOME; `NUXT_TEST=true` for web specs; python 3.13 for the pseudo-terminal |
| ENV-2 | same | same | the built devkit CLI (`autobyteus-application-devkit/dist/cli.js`) and the built standalone host (`startStandaloneApplicationHost` in a child process) on test-owned data dirs; a real pseudo-terminal (`pty.fork()`) | own data dir and vault; synthetic secrets; a fake LM Studio server for the load probe's agent runs (inference only); a lock sidecar (`BEGIN EXCLUSIVE`) for the host-side measure |
| ENV-3 | same | same | headless Chromium `/usr/bin/chromium` (`--no-sandbox`, as the repository probes launch it); probe-owned built node and Nuxt dev server; owner credential on the browser context | viewport 1280×1000; English and Chinese |
| ENV-4 (base) | `9cd1281f13` (before Round B), detached worktree `/root/.autobyteus-e2e/a39/base-b` | same | built the same way | only to decide whether a failure is this ticket's |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-B01 | REQ-008…REQ-010 | typecheck (server, web) | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `B-rerun-01-server-typecheck.log`, `B-rerun-01-web-typecheck.log` | server `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`; web `85 in 35 files (baseline 85 in 35 files)` | no type error added by the delta or by my tests |
| API-B02 | AC-009 (devkit); the delta's server folders | devkit tests; server unit + architecture + storage + orchestration + engine + platform + backend + standalone host | `pnpm -C autobyteus-application-devkit test`; `cd autobyteus-server-ts && vitest run tests/architecture tests/unit/application-storage tests/unit/application-orchestration tests/unit/application-engine tests/unit/application-platform tests/unit/application-backend tests/unit/standalone-application-host --testTimeout=60000 --no-watch` | ENV-1/2 | Pass for the delta; 2 failures outside it (FU-011) | `B-rerun-02-devkit-tests-first-run.log`, `B-rerun-02-server-unit-and-architecture.log`, `B-rerun-05-failures-on-base.log` §1 | server: 419 tests pass; the 2 failing files are `socratic-live-tutor-renderer.test.ts` and `socratic-runtime-lifecycle.test.ts` (`No such built-in module: node:` at import), identical on the base. Devkit first run 54 of 56: both failures were faults of my own two new terminal cases (a one-character secret left by one case made the worker redact inside `resolved`; the next case ran with a CJK secret an HTTP header cannot carry); fixed, see `API-B10` | the architecture guard `application-database-opens` and the unit tests of `openApplicationDatabase` pass; the whole server `test:unit` is not rerun (the delta's server folders are all in this run, and the rest is untouched) |
| API-B03 | AC-013 | web specs and guards | `cd autobyteus-web && NUXT_TEST=true vitest run components/applications utils/application localization stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts`; the three guards | ENV-1 | Pass | `B-rerun-03a-web-specs.log`, `B-rerun-03b-web-guards.log` | `Test Files  45 passed (45)`, `Tests  215 passed (215)`; guards `Passed` | |
| API-B04 | all (the open sites are a foundation every application store sits on) | whole `test:integration` | `pnpm -C autobyteus-server-ts test:integration` | ENV-1 | Pass | `B-rerun-04-server-integration-suite.log` | `Test Files  97 passed \| 21 skipped (118)`, `Tests  556 passed \| 73 skipped (629)` | the skipped files are gated live suites |
| API-B05 | the standalone host's startup and close; AC-010…AC-012 | built-server E2E: every suite that imports, reloads or removes a package or starts the standalone host; the gated real-host shutdown E2E | `env -i … vitest run tests/e2e/applications tests/e2e/runtime/application-import-codex-launch… application-reload-repair… agent-runtimes-running-agents… tests/e2e/projects/projects-startup-migration… tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup… --no-watch` (the gated shutdown E2E: `RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1 vitest run tests/e2e/shutdown/native-standalone-host-shutdown.e2e.test.ts`) | ENV-1, ENV-4 | Pass for everything the change reaches; 3 failures outside it (explained) | `B-rerun-05-server-e2e-subset.log`, `B-rerun-05-failures-on-base.log` §2 and §3 | `Test Files  7 passed \| 1 failed`, 43 tests pass; the failing two are E-002 and E-004 of `remove-built-in-project-task-manager-startup` (root ignores the `chmod` that blocks the removal: FU-010), identical on the base. The gated shutdown E2E fails the same way on the base and on the commit under test (a stopped command stays a zombie of PID 1: FU-009) | `application-configuration` (14 cases incl. `API-29`, `API-31`), `application-import-codex-launch`, `application-reload-repair`, `agent-runtimes-running-agents` and the two standalone-host cases of `projects-startup-migration` pass |
| API-B10 | AC-009; REQ-008 "hidden prompt"; CR-005 | **durable** `config set-secret` at a real pseudo-terminal, the built host running on the same data dir | `cd autobyteus-application-devkit && node --test tests/application-config-terminal.test.mjs` | ENV-2 | **Fail** (23 of 28 pass; the 5 bare-Escape cases fail: F-3) | `B-rerun-10-terminal-tests.log` (before the Escape cases: 23 of 23), `B-rerun-10-terminal-tests-bare-escape.log` (28 cases), `B-rerun-10-lone-escape-exploration.log` | **F-1 is fixed**: the 8 cases of API-REV-002 all pass (the four that were red: left arrow, Delete, Ctrl-D, Ctrl-U); 15 new cases pass with the exact saved value: left arrow `abc`, Delete `abcd`, Home/End `abcd`, F1 `abc`, Alt-b `abc`, Tab `abc`, Ctrl-W `ab cde`, Ctrl-D mid-line `abc`, Ctrl-U `xyz`, bracketed paste `pasted`, Backspace over a multi-byte character `ab`, Latin-1 `café`; an escape sequence split across two writes is dropped whole; a multi-byte character split across two writes is kept (length 4); Ctrl-D on an empty line cancels. **F-3 (red):** after a bare Escape key (alone in its write, the next key a second later) `abc`, Esc, `de`, Enter saves `abce`; Esc at the start drops the first typed character; `ab`, Esc, `Ocd` saves `abd` and `ab`, Esc, `[x` saves `ab`; `abc`, Esc, Enter does not end the line (the first Enter is swallowed; the case sees no `Set` line within 10 s and the driver interrupts the command) | the command prints `Set` and the typist cannot see the loss: the same silent wrong secret as F-1, from the one key a person presses to try to cancel. `HiddenLineEditor` starts an escape sequence at every Escape, also when nothing follows it in the same write |
| API-B10-wait | AC-009 "busy" | **new durable** the built CLI against a real data dir whose `platform.sqlite` another connection holds with `BEGIN EXCLUSIVE` | `cd autobyteus-application-devkit && node --test tests/application-config-lock-wait.test.mjs` | ENV-2 | Pass | `B-rerun-10-lock-wait-tests.log`, `B-rerun-10-lock-wait-negative-control.log` | `# pass 2`, `# fail 0`: a lock released 2 s after the command printed `Secret vault:` is waited out (the command ends after the release, exit 0, prints the saved line); a lock held throughout gives exit 1, the fixed line `The standalone data dir is busy; run the command again.` on stderr, empty stdout, after at least the wait (`5000 − 1500` ms longer than the unlocked baseline), and the value is unchanged | **negative control:** with the wait removed from the built server (`timeout: 0` in `dist/.../open-application-database.js`) both cases fail (`the command refused after only 44 ms more than the unlocked command`; the first refuses at once); `dist` restored and `diff`ed identical |
| API-B11 | AC-009; the design's escalation trigger (SR-006 / ARCH-REV-004) | the built devkit CLI against a standalone host whose agents are working; the host's own calls under locks | `node probes/API-B-config-load-probe.mjs --output-dir=<dir> --idle --load --burst --runs=N` (the unchanged load probe, three samples); `--mode=holds --runs=3 --holds=12 --hold-ms=1500` (a sidecar takes an exclusive lock on every application database for 1.5 s, twelve times, while the host's agents work) on the fixed build and on the base build | ENV-2, ENV-4 | Pass | `B-rerun-11-config-under-write-load.log`, `B-rerun-11-host-holds-fixed.log`, `B-rerun-11-host-holds-base-negative-control.log`, `B-rerun-11-electron-node-sqlite-timeout.log` | **0 busy answers** in all three samples (A 61 commands, B 46, C 56: 163 commands, with a person's pauses, back to back and four at once; API-REV-002 had 8 of 146), 0 host busy lines, `healthStatus` 200, vault `orphanEntries` 0, no secret in any output. **Holds, fixed build:** feeder 274 calls, **0 failures**, longest wait 1,641 ms (a hold is 1.5 s), 12 calls over 500 ms (one per hold); health longest 1,491 ms; 0 busy lines; 0 dispatch errors. **Holds, base build (negative control):** feeder 411 calls, **117 failures** | the SR-006 residual risk is real and bounded: while a lock is held the host's event loop waits (health 1.5 s). The Node of the desktop shell (Electron 42.11.16 → Node 24.19.0) honours the wait: a second connection with `timeout: 1500` was blocked 1,540 ms, then `database is locked`. The README names Node ≥ 22.16 |
| API-B13 | AC-013; REQ-010; DEC-009 | **durable** real Chromium + Nuxt dev + built node, owner credential on every request | `pnpm -C autobyteus-web test:e2e:application-setup-header -- --output-dir=<new folder>` | ENV-3 | Pass | `B-rerun-13-header-probe-result.log`, `B-rerun-13-header-*.png` (13 screenshots) | `"result": "Pass"`, `pageErrors` `[]`; for each of settings-only, slots-only and both, in `en` and `zh-CN`: the setup page and the Configure panel carry the DEC-006 texts; **the application card's pill and the pre-entry gate beside Enter now follow the kind** (the gate title, description and pill per DEC-009; slots-only keeps the pre-Round-B texts); while the descriptor is held (2.5 s after Enter) the starting canvas says the same; while loading the pill reads "App setup" / "应用准备" and the gate title is neutral | the expected texts are written in the probe from the requirements, not read from the catalogs. This closes my observation FU-008 |
| API-B12 | AC-010…AC-012 | built Studio, real vault | — | — | Reused (`API-REV-002`: 14 of 14) | `B-12-*` | the delta does not reach the transition plan, the transition service, the configuration service or the routes (`git diff --name-only 231faa4c7b 171048d178` lists none); the E2E file ran again inside `API-B05` and the whole integration inside `API-B04` | |
| API-B14 | AC-009 "Documented" | docs | reread the README and `docs/modules/applications.md` changes of the delta against the behavior | — | Pass | the files themselves | the README states Node ≥ 22.16, the wait (up to 5 s) and that only a longer lock prints the fixed line; `applications.md` names `openApplicationDatabase`, `APPLICATION_DATABASE_BUSY_TIMEOUT_MS` and the source guard; each statement matches what `API-B10-wait`, `API-B11` and the Electron Node check showed | the README does not mention the keys the prompt ignores or that a bare Escape misbehaves (F-3) |
| API-B15 | AC-009 packaged | `npm pack` | — | — | Not Tested | — | — | optional; the packed devkit needs the server package, which cannot be installed offline here |
| API-B16 | AC-014; REQ-011 | docs review | — | — | Reused (`API-REV-002`) | `follow-ups.md` FU-006 | nothing of FU-006 is in the diff | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-009 | Yes | API-B02 (devkit tests), API-B10 (23 cases), API-B10-wait, API-B11, API-B14 | **Not Proven** for the hidden prompt: a bare Escape key (F-3) silently changes the secret. Proven: the F-1 keys (arrows, Delete, Home/End, F1, Alt-key, Tab, Ctrl-W, Ctrl-D, Ctrl-U, paste markers, multi-byte and Latin-1 text), a split sequence and a split character, Ctrl-C and Ctrl-D cancel; the busy trigger is settled (0 busy answers with the wait in place; 5 s refusal with the fixed line when a lock outlasts it) | one key a person presses by reflex still corrupts the secret the typist cannot see |
| AC-010 | Yes | API-B05 (`API-29`, `API-31`), API-B04, API-B02 | Proven (reused logic, rerun inside the E2E and the whole integration suite) | |
| AC-011 | Yes | API-B05, API-B04 | Proven | |
| AC-012 | Yes | API-B05, API-B04 | Proven | |
| AC-013 | No | API-B13, API-B03 | Proven | rendered in both locales on the setup page, the Configure panel, the card pill, the entry gate and the starting canvas, with the loading moment |
| AC-014 | No | API-B16 | Proven (reused) | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 82% | 88% | API-B10, B10-wait, B11, B13 | AC-009's hidden prompt: a bare Escape key (F-3) | the fix of F-3 and its 5 red cases turning green |
| Changed-boundary execution directness | 90% | 95% | the real built CLI, host, vault, pseudo-terminal, lock sidecar and browser | none material | — |
| Cross-boundary integration realism and mock gap | 88% | 93% | API-B10 (real pty + running host), API-B11 (a host with working agents and real locks), API-B13 | the agent runs' model is a fake streaming server (inference only) | a real model run under `config` |
| Environment, configuration, identity, and fixture fidelity | 85% | 90% | ENV-1…4; the Node of the desktop shell checked (24.19.0) | a Linux container (PID 1 reaps late: FU-009); no macOS/Windows terminal; Electron not run for the header or for the lock (the same Vue code; the shell's Node checked separately) | a macOS terminal run of `API-B10` |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 88% | API-B10 (28 key cases), API-B10-wait with its negative control, API-B11 holds with its negative control on the base | F-3 was found by trying one more key; keys I did not try cannot be excluded (Alt-Enter, ESC-ESC, a very long paste) | F-3 fixed; one more pass over reflex keys |
| User-surface, browser, and desktop-shell confidence | 85% | 93% | API-B13 (rendered, two locales, five surfaces, loading), API-B10 (a real terminal) | the Electron window not run | — |
| Durable regression coverage quality and relevance | 85% | 93% | API-B10 (28 cases; the 5 for F-3 are red), API-B10-wait (negative control proven), API-B13 (extended), API-B11's `--mode=holds` (ticket-owned: timing) | the load and holds measurements stay ticket-owned (timing-dependent) | the five F-3 cases green |

- Overall post-repository confidence: 85% (simple average of 82, 90, 88, 85, 80, 85, 85 = 85.0)
- Overall final confidence: 91% (simple average of 88, 95, 93, 90, 88, 93, 93 = 91.4)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-009: the bare Escape key)
- Any final applicable category below `90%`: `Yes` — requirement and acceptance-criteria proof (88%), failure and edge-case evidence (88%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-3; Linux container only for the terminal; the gated host-shutdown E2E cannot pass in this container (FU-009)

## Broader Validation Decision (Mandatory)

- Decision: `Required` — executed
- Execution mode: `CLI` (real terminal; the host under agent load and under held locks), `Browser` (rendered header), `Live API` (built Studio, whole integration suite)
- Confidence gap or residual risk it addresses, and the expected gain: the two fixes could only be judged in the real conditions they were made for: a person at a terminal pressing keys, and a host whose writes meet another process's lock. Both were run with negative controls (the wait removed from the build; the base build under the same holds). The terminal run found one more key (F-3)
- Browser validation needed, and why or why not: yes for AC-013's widened scope (DEC-009: the card pill and the entry gate); done in headless Chromium; the Electron window was not needed (no shell code changed)

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: not run as a window (no shell code changed); the desktop shell's Node was checked directly (`ELECTRON_RUN_AS_NODE=1`, Electron 42.11.16 = Node 24.19.0): it honours the busy wait
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the header in the real Electron window (the same Vue component and catalogs; low)

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: no schema change; secrets of gone applications are deleted by an approved rule (DEC-005); the delta changes how application databases are opened (a 5 s wait), not what they hold
- Representative existing data used: the data dirs and vaults of the load, holds and terminal runs
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: `API-B05`, `API-B04` (`API-29`, `API-31`, both rollback shapes), `API-B11` (`orphanEntries: 0` after the 163 commands and the holds)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No` (the README names the Node needed for the wait; no fallback code)
- Residual untested persisted-data risk: FU-007 (drops while the server is stopped; out of scope by design)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (8 → 28 cases: 15 exact-value and split-write cases for CR-005's editor, 5 bare-Escape cases that are red until F-3 is fixed; the driver now interrupts a command that did not reach the expected output) | Updated | API-B10 | — |
| `autobyteus-application-devkit/tests/application-config-lock-wait.test.mjs` and its name in the devkit's `test` script (`autobyteus-application-devkit/package.json`) | Added | API-B10-wait | — |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` (the card pill, the entry gate and the starting canvas, both locales, loading) | Updated | API-B13 | — |
| `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (`API-31`, from API-REV-002) | Retained | API-B05 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: not applicable
- Ticket-owned automation (not repository coverage): `probes/API-B-config-load-probe.mjs` (now with `--mode=holds`, the feeder statistics and the host-side read)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model inference of the host's agent runs (load and holds probes) | a fake LM Studio server streaming many chunks | the runs only need to write the data dir; a real model adds cost and nondeterminism | the write pattern of real streaming is similar in kind, not identical in rate |
| The typist | a pseudo-terminal driven by `python3 pty` | a real keyboard is not available; the terminal driver, raw mode and line discipline are the real ones | a person's key timing is emulated by pauses (0.15 s default, 1 s for the Escape cases) |
| The other writer's lock | a second `DatabaseSync` connection holding `BEGIN EXCLUSIVE` | it is exactly what a host's write transaction is to the command | none for the wait; the lock is held longer than a real write |
| Packages | the configuration fixture package (`buildConfigurationProbePackage`) | it declares every field kind | none |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Hosts, fake models, Nuxt dev servers, probe nodes, test data dirs, temp projects | Yes | each test's or probe's own `finally`; the Nuxt dev server and node of one crashed header-probe run (port 32811, 41179) killed by process group; temp folders removed | no leftover process of mine (checked with `ps`) |
| The base worktree `/root/.autobyteus-e2e/a39/base-b` (detached `9cd1281f13`, installed and built) | Yes | `git worktree remove --force`, `git worktree prune` | removed |
| The mutated `dist` of the negative control (`open-application-database.js`) | Yes | restored from the backup and `diff`ed identical | restored |
| Probe working dirs and temp files under `/root/.autobyteus-e2e/a39/` and `/tmp/a39-*` | Yes | deleted after the evidence was copied | removed |
| `*/dist` build outputs and `autobyteus-application-devkit/.tmp-tests/` | Yes | left untracked, never staged | `git status` shows them as untracked only |
| `autobyteus-web/docker-compose.yml` modified in `git status` | No | untouched | not staged |

## Preliminary Classification (On `Fail`)

- **F-3 — `Local Fix`** (owner: implementation engineer). `HiddenLineEditor` (`autobyteus-application-devkit/src/commands/hidden-line-editor.ts`) starts an escape sequence at every Escape key and drops the next character as part of it, also when nothing followed the Escape in the same write (`ESC x`, `ESC [ …`, `ESC O x` are dropped whole even when split across writes: the editor's documented rule). The bare Escape key therefore has no effect of its own but swallows the next typed character (or the first Enter), and the command prints `Set`. The Solution Designer's intended behavior: a bare Escape key has no effect on what is typed before or after it, and the line still ends at Enter; a sequence that arrives split across writes is still dropped whole. Evidence: `B-rerun-10-terminal-tests-bare-escape.log` (cases 22-26 red), `B-rerun-10-lone-escape-exploration.log` (the same inputs fed straight to the built editor). Possible fixes (the implementation engineer's choice): end a pending Escape when no further byte arrives within a short time (a timer, as terminals' escape-time does), or treat an Escape that ends a write as the key itself and keep dropping a sequence whose bytes arrive together; either must keep the split-sequence case (`ab`, `ESC [`, 0.4 s, `3~c` → `abc`) green. The five red cases are committed as the regression check.

This is the API/E2E engineer's evidence-based recommendation. The failure-origin review confirms the origin and final owner before rework begins.

## Latest Authoritative Result

- Result: `Fail` (API-REV-003)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): AC-009 (hidden prompt: F-3). AC-010…AC-014 are proven
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): F-3 `Local Fix` → implementation engineer
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (failure-origin review)
- Notes:
  - **F-1 and F-2 are fixed and verified.** F-1: 23 key cases pass with exact saved values (the four red ones of API-REV-002 included). F-2: the unchanged load probe gave 0 busy answers in 163 commands (API-REV-002: 8 of 146); the host's own calls under twelve 1.5 s exclusive locks gave 0 failures (the base build: 117); the lock-wait test file passes 2 of 2 and fails 2 of 2 when the wait is removed from the build. Any busy answer with the wait in place would have been a Design Impact; there was none.
  - DEC-009 is verified rendered (the card pill and the entry gate, settings-only, slots-only and both, `en` and `zh-CN`, with the loading moment).
  - The busy-lock CLI case gives the fixed line after the 5 s wait, empty stdout, value unchanged.
  - Outside this ticket (all fail on the base `9cd1281f13` with the same error): FU-009, FU-010 and FU-011 (the last two urgent, sent by the Solution Designer). FU-008 is resolved by DEC-009. FU-012 (the bare Escape) was taken into this ticket and is F-3.
  - The first run's report (API-REV-002) follows unchanged, then Round A's.

---

# Round B, first run (API-REV-002) — standalone configuration command, secrets of gone applications, setup header

*Superseded by the rerun above for the cases it repeats (`API-B01…B05`, `B10`, `B11`, `B13`); kept unchanged as the record of what the first run found (F-1, F-2).*

## Round

- Coverage investigation: `tickets/in-progress/application-configuration-follow-ups/api-e2e-coverage-investigation.md` (Round B part)
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-follow-ups/api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-progress.md` (Round B rows)
- Round and trigger: Round 2 (Round B), triggered by code review CRR-005 Pass (`/code_reviewer`): REQ-008…REQ-010, AC-009…AC-013 (AC-014 / REQ-011 closed by decision, nothing built)
- Prior round reviewed: Round A (API-REV-001, Pass, delivered); its cases are not repeated
- Deviations from the investigation's plan, and why:
  - `API-B15` (AC-009 from a packaged devkit outside the repository) is `Not Tested`: the devkit depends on the server package, which has no published build to install offline here. It was optional in the handoff.
  - The header (AC-013) was rendered in headless Chromium, not in an Electron window: no shell behavior changed in Round B (stated in the plan).
  - `API-B05` also ran the gated real-host shutdown E2E (`RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1`) because Round B changed how the host opens and closes its data dir; it fails here for a container reason (below, FU-009).
  - The first web-spec run failed once on the demo-coverage spec because of the stale desktop build output of my own Round A build under `autobyteus-web/resources/` (the known FU-005). I removed that ignored output (`resources/server`, `electron-dist`) and the spec passes.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/evidence` (files `B-*`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium` (carried; confirmed by CRR-005)
- Architectural risk (`Low`/`High`): `High` (carried; confirmed by CRR-005)
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required` (not reached: the result is `Fail`; failure-origin review comes first)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `1bb7f5ec3b` (product code `c68b3b2a75`; later commits add ticket documents only) + the new test files in the working tree | Linux aarch64 Docker container (`/.dockerenv`), root | Node v22.23.5; server and devkit built from this commit (`test:integration:prepare`, devkit `build`); Vitest 4; `node --test` | E2E under `env -i` with a resolved temp HOME; `NUXT_TEST=true` for web specs; python 3.13 for the pseudo-terminal |
| ENV-2 | same | same | the built devkit CLI (`autobyteus-application-devkit/dist/cli.js`) and the built standalone host (`autobyteus-app start`, or `startStandaloneApplicationHost` in a child process) on test-owned data dirs; a real pseudo-terminal (`pty.fork()`) | own data dir and vault (the data dir's database vault); synthetic secrets; a fake LM Studio server for the load probe's agent runs (inference only) |
| ENV-3 | same | same | headless Chromium `/usr/bin/chromium` (`--no-sandbox`, as the repository probes launch it); probe-owned built node and Nuxt dev server; owner credential on the browser context | viewport 1280×1000; English and Chinese |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-B01 | REQ-008…REQ-010 | typecheck (server, web) | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `B-01-server-typecheck.log`, `B-01-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`; web `85 in 35 files (baseline 85 in 35 files)` | the new E2E case adds no type error. The devkit build ran in the build step and in `pnpm test` |
| API-B02 | AC-009…AC-012 | devkit tests; server unit + architecture + standalone host + orchestration + platform + storage | `pnpm -C autobyteus-application-devkit test`; `cd autobyteus-server-ts && vitest run tests/architecture tests/unit/standalone-application-host tests/unit/application-orchestration tests/unit/application-platform tests/unit/application-storage --testTimeout=60000 --no-watch` | ENV-1/2 | Pass | `B-02-devkit-tests.log`, `B-02-server-unit-and-architecture.log` | `# pass 28`, `# fail 0`; `Test Files  51 passed (51)`, `Tests  305 passed (305)` | the whole server `test:unit` is Reused `IMP-16` (c675225437): `git diff c675225437 c68b3b2a75` touches only the devkit and the server's `src/index.ts` export list, both covered by the rerun above |
| API-B03 | AC-013 | web specs and guards | `cd autobyteus-web && NUXT_TEST=true vitest run components/applications utils/application localization stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts`; the three guards | ENV-1 | Pass (after the stale build output was removed) | `B-03a-web-specs-first-run.log`, `B-03b-web-specs-rerun.log`, `B-03c-web-guards.log` | rerun: `Test Files  45 passed (45)`, `Tests  201 passed (201)`; guards `Passed` | the first run's one failure is the demo-coverage spec reading my Round A desktop build under `autobyteus-web/resources/server` (FU-005 of this ticket) |
| API-B04 | all (the transition service now deletes vault entries after every committed transition) | whole `test:integration` | `pnpm -C autobyteus-server-ts test:integration` | ENV-1 | Pass | `B-04-server-integration-suite.log` | `Test Files  97 passed \| 21 skipped (118)`, `Tests  556 passed \| 73 skipped (629)` | the skipped files are gated live suites |
| API-B05 | AC-010…AC-012; the standalone host's startup and close | built-server E2E: every suite that imports, reloads or removes a package or starts the standalone host; the gated real-host shutdown E2E | `env -i … vitest run tests/e2e/applications tests/e2e/runtime/application-import-codex-launch… application-reload-repair… agent-runtimes-running-agents… tests/e2e/shutdown tests/e2e/remote-collaboration/list-running-agents-native-and-mcp… tests/e2e/projects/projects-startup-migration… tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup… --no-watch`; `RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1 vitest run tests/e2e/shutdown/native-standalone-host-shutdown.e2e.test.ts` | ENV-1 | Pass for everything Round B changes; 3 failures outside it (explained) | `B-05-server-e2e-subset.log`, `B-05-gated-shutdown-e2e.log` | `Test Files  2 failed \| 6 passed \| 3 skipped (11)`, `Tests  3 failed \| 42 passed \| 5 skipped (50)`; the 3: `remove-built-in-project-task-manager-startup` E-002 and E-004 (a blocked removal by file permissions; root ignores them; the same two lines fail in Round A's baseline, IMP-09), and `API-31` of my new case on its first run (a test over-count, fixed: `B-12`). The gated shutdown E2E fails in this container (FU-009): every command was stopped, one stays a zombie of PID 1 for a moment and the fixture counts it | `projects-startup-migration` (two standalone-host cases), `standalone-application-configuration`, `application-reload-repair`, `application-import-codex-launch`, `agent-runtimes-running-agents` pass |
| API-B10 | AC-009; REQ-008 "hidden prompt"; QR-003 | **new durable** `config set-secret` at a real pseudo-terminal, the built host running on the same data dir | `cd autobyteus-application-devkit && node --test tests/application-config-terminal.test.mjs` | ENV-2 | **Fail** (4 of 8 pass) | `B-10-terminal-test.log` | pass: typing with Backspace (more than there is) and Enter saves exactly what is left, nothing is echoed, `argv` holds no secret; Ctrl-C prints `Cancelled; nothing changed.` exit 1 and the saved secret is unchanged; Enter on nothing is refused (`a secret value is required; nothing changed.`); `list` at a terminal prints only its lines. **Fail:** tests 5-8 `the left arrow / the Delete key / Ctrl-D / Ctrl-U at the hidden prompt does not put control characters into the secret`: `the saved secret holds a control character (the backend could not use it: {"detail":"fetch failed"})` | The raw-mode prompt appends every character it does not know (an arrow key sends `ESC [ D`, Delete `ESC [ 3 ~`, Ctrl-D `0x04`, Ctrl-U `0x15`) to the secret. The operator sees nothing (the prompt is hidden), the command prints `Set`, and the backend then cannot use the secret (an HTTP header may not hold a control character). Finding F-1 |
| API-B11 | AC-009; the design's escalation trigger (second writer on a running host's data dir) | the built devkit CLI against a standalone host whose agents are working | `node probes/API-B-config-load-probe.mjs --output-dir=<dir> [--idle --load --burst --runs]`, three samples | ENV-2 | **Fail** (the trigger's measure: busy failures while the host works) | `B-11-config-under-write-load.log` | idle host: 0 of 17 commands busy; a host whose agent runs back to back (A: 3 runs, B and C: 1 run; 192 to 979 model turns, 23 to 117 thousand streamed chunks per sample): with a person's pauses **7 of 110** commands got `The standalone data dir is busy; run the command again.`, back to back 0 of 24, four at once 1 of 12, so 8 of 146 (5.5%) under load; no `other` failure; secret in output 0; the host's own logs: 0 busy lines, `healthStatus` 200, every turn answered; the last written value is what the host reads; `vault`: `"orphanEntries": 0` | Safe: no corruption, no orphan vault entry, the host unaffected, the fixed value-free line, nothing changed. Whether this is "busy failures in normal use" is the design's call: Finding F-2 |
| API-B12 | AC-010, AC-011, AC-012; MP-B01, MP-B02 | built Studio server, real vault and workers; `API-29` rerun + **new durable** `API-31` | `cd autobyteus-server-ts && env -i … vitest run tests/e2e/applications/application-configuration.e2e.test.ts --no-watch` | ENV-1 | Pass | `B-12-api29-api31-rerun.log`, `B-12-api31-receipt.log` | `Tests  14 passed (14)`; `API-29` (invalid keeps its secret, gone loses it, removal takes both); `API-31`: the whole folder of an app deleted then a package reload removes its vault entry and keeps its value row and the others' secrets; a single-application reload of a deleted app answers 200 and removes its entry; a reload after the package folder itself is deleted removes the rest (MP-B01) | the Studio Settings page can import and remove a package (`ApplicationPackagesManager.vue`: `importApplicationPackage`, `removeApplicationPackage`); package reload and the in-app reload are the devkit's and the availability route's calls: the test sends the same GraphQL and REST calls |
| API-B13 | AC-013; REQ-010 | **new durable** real Chromium + Nuxt dev + built node, owner credential on every request | `pnpm -C autobyteus-web test:e2e:application-setup-header -- --output-dir=<new folder>` | ENV-3 | Pass | `B-13-header-probe.log`, `B-13-header-probe-result.log`, `B-13-header-*.png` (8 screenshots) | `"result": "Pass"`; for each of settings-only, slots-only and both, in `en` and `zh-CN`, on the setup page and in the Configure panel: the exact DEC-006 texts (slots-only: the pre-Round-B texts); `both-while-loading`: `["App setup", null, null]` / `["应用准备", null, null]`; `pageErrors` `[]` | the expected texts are written in the probe from the requirements, not read from the catalogs. Observation FU-008: the application card's pill and the pre-entry gate beside Enter still say "launch setup" for a settings-only app |
| API-B14 | AC-009 "Documented"; REQ-008 | docs | read the devkit README (the `config` command), `docs/custom-application-development.md` ("Standalone configuration", the clean-up rule), the server `docs/modules/applications.md`, `GLOSSARY.md` against the observed behavior | — | Pass | the files themselves | the README and the custom-application guide document `list/set/set-secret/clear`, `--dev`, `--package-root`/`--data-dir`, the hidden prompt and piped stdin, the busy line and the vault note; the clean-up rule says folder deleted or manifest missing is gone and an invalid manifest keeps its secrets | the docs do not mention that a deleted package folder removes the package's secrets on reload (MP-B01, approved); the server module doc does |
| API-B15 | AC-009 from a packaged devkit outside the repository | `npm pack` of the devkit | — | — | Not Tested | — | — | optional in the handoff; the packed devkit needs the server package, which cannot be installed offline here |
| API-B16 | AC-014; REQ-011 | docs review | `follow-ups.md` FU-006 | — | Pass | `follow-ups.md` | FU-006 lists (a), (b), (c) with their sizes; nothing of them is in the diff (`git diff 9cd1281f13 HEAD --stat -- . ':!tickets'` has no hook, capability or OAuth file) | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-009 | Yes | API-B02 (devkit tests 1-4: stopped host, running host, `--dev`, read-only vault, busy lock, refusals, no secret in argv or output), API-B10, API-B11, API-B14 | **Not Proven** for the hidden prompt (F-1) and not settled for the busy trigger (F-2). Proven: list, typed set, set-secret from stdin, clear, refusals, `--dev`, the running host reading the new value and resolving the new secret, nothing in argv, output or logs | the typing path is proven (Backspace, Enter, Ctrl-C, no echo); the keys a person presses by habit (arrows, Delete, Ctrl-D, Ctrl-U) corrupt the secret; busy lines appear in a host whose agents work |
| AC-010 | Yes | API-B12 (`API-29`, `API-31`), API-B02 (plan and service units), API-B04 (real-vault integration) | Proven | a deleted application folder, a missing manifest and a deleted package folder all remove the secrets; non-secret rows and the other apps' secrets stay |
| AC-011 | Yes | API-B12 (`API-29`), API-B04 | Proven | invalid keeps the entry through a package reload and a single-application reload; after the fix the secret reads `Set` and resolves |
| AC-012 | Yes | API-B12 (`API-29`), API-B04 (both rollback shapes) | Proven | removal with an invalid app removes both apps' secrets; a failed transition removes nothing (integration) |
| AC-013 | No | API-B13, API-B03 | Proven | rendered in both locales, on both surfaces, with the loading moment |
| AC-014 | No | API-B16 | Proven | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 85% | API-B02, B10, B11, B12, B13 | AC-009's hidden prompt fails on common keys (F-1); the busy trigger is undecided (F-2) | the fix of F-1; the Solution Designer's decision on F-2 |
| Changed-boundary execution directness | 90% | 94% | real built CLI, real built host, real vault, real terminal, built Studio, real browser | none material | — |
| Cross-boundary integration realism and mock gap | 88% | 92% | API-B10 (real pty + running host), API-B11 (a host with working agents), API-B12 | the agent runs' model is a fake streaming server (inference only) | a real model run under `config` |
| Environment, configuration, identity, and fixture fidelity | 85% | 90% | ENV-1/2/3 | a Linux container (PID 1 reaps late: FU-009); no macOS/Windows terminal; Electron not run for the header (no shell change) | a macOS terminal run of `API-B10` |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 80% | API-B12 (rollbacks, invalid-vs-gone, deleted folders), API-B11 (busy handled safely) | two real findings on edge behavior | F-1 and F-2 resolved |
| User-surface, browser, and desktop-shell confidence | 85% | 90% | API-B13 (rendered, two locales, loading), API-B10 (a real terminal) | the Electron window not run; FU-008 (surrounding page text) | — |
| Durable regression coverage quality and relevance | 85% | 92% | API-B10 (4 durable terminal cases, 4 of them red until F-1 is fixed), API-B12 `API-31`, API-B13 | the load measurement stays ticket-owned (timing-dependent) | a bounded-wait test if F-2 leads to a change |

- Overall post-repository confidence: 85%
- Overall final confidence: 89% (simple average of 85, 94, 92, 90, 80, 90, 92 = 89.0)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-009: the hidden prompt)
- Any final applicable category below `90%`: `Yes` — requirement and acceptance-criteria proof (85%), failure and edge-case evidence (80%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-1, F-2; Linux container only for the terminal; the gated host-shutdown E2E cannot pass in this container (FU-009)

## Broader Validation Decision (Mandatory)

- Decision: `Required` — executed
- Execution mode: `CLI` (real terminal and host under load), `Browser` (rendered header), `Live API` (built Studio)
- Confidence gap or residual risk it addresses, and the expected gain: the implementation's checks piped stdin and held a lock; they could not show the raw-mode prompt, the collision rate against a host that is actually working, or the rendered header. All three were run, and two of them found something
- Browser validation needed, and why or why not: yes for AC-013 (rendered in two locales and two surfaces); done in headless Chromium. The Electron window was not needed: no shell code changed

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: not run in Electron (the plan says why); the header is rendered in headless Chromium by the repository's probe layer
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the header in the real Electron window (the same Vue component and catalogs; low)

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: no schema change; secrets of gone applications are deleted by an approved rule (DEC-005)
- Representative existing data used: secrets and value rows saved through Studio and through the command
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: `API-B12` (`API-29`, `API-31`), `API-B04` (both rollback shapes), `API-B11` (`orphanEntries: 0` after many busy and successful saves)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: FU-007 (drops while the server is stopped; out of scope by design); MP-B01 (a package whose folder is gone at reload loses its secrets: tested and as approved)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (8 cases; 4 fail until F-1 is fixed) and the name in the devkit's `test` script (`autobyteus-application-devkit/package.json`) | Added | API-B10 | — |
| `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (`API-31`) | Updated | API-B12 | — |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` and the script `test:e2e:application-setup-header` in `autobyteus-web/package.json` | Added | API-B13 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: not applicable
- Ticket-owned automation (not repository coverage): `probes/API-B-config-load-probe.mjs`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model inference of the host's agent runs (load probe) | a fake LM Studio server streaming many chunks | the runs only need to write the data dir; a real model adds cost and nondeterminism | the write pattern of real streaming is similar in kind, not identical in rate |
| The typist | a pseudo-terminal driven by `python3 pty` | a real keyboard is not available; the terminal driver, raw mode and line discipline are the real ones | none for the prompt logic |
| Packages | the configuration fixture package (`buildConfigurationProbePackage`) | it declares every field kind | none |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Hosts, fake models, Nuxt dev servers, probe nodes, test data dirs, temp projects | Yes | each test's or probe's own `finally`; temp folders removed | no leftover process of mine (checked with `ps`) |
| Mutated or debug copies (`tests/e2e/shutdown/zz-debug-fixture.mjs`, `/tmp/a39-fixture-debug.mjs`) | Yes | deleted | removed |
| `autobyteus-web/resources/server` and `electron-dist` (my Round A desktop build, git-ignored, 2 GB) | Yes | removed (the demo-coverage spec read it) | removed |
| `*/dist` build outputs and `autobyteus-application-devkit/.tmp-tests/` | Yes | left untracked, never staged | `git status` shows them as untracked only |
| `autobyteus-web/docker-compose.yml` modified in `git status` | No | untouched; a symlink-type change since the worktree was created | not staged |

## Preliminary Classification (On `Fail`)

- **F-1 — `Local Fix`** (owner: implementation engineer). The hidden prompt (`readHiddenLine` in `autobyteus-application-devkit/src/commands/config.ts`) handles Enter, Ctrl-C and Backspace, and appends every other character to the secret. Terminal escape sequences (an arrow key, Delete, Home/End), Ctrl-D, Ctrl-U and Ctrl-W therefore end up inside a secret the typist cannot see, and the command prints `Set`. Evidence: `B-10-terminal-test.log` tests 5-8 (red). Suggested fix: ignore escape sequences and other control characters (or refuse the secret with one fixed line and change nothing), keep the printable characters, and keep `B-10`'s four cases green. The four failing cases are committed as the regression check.
- **F-2 — `Design Impact` (the design's own escalation trigger, for the Solution Designer to judge).** A second writer on a running host's data dir is safe (no corruption, no orphan vault entry, the host unaffected, the fixed line, nothing changed), but with one or more agents working the host writes constantly and about 1 command in 18 (8 of 146; 7 of 110 with a person's pauses) answers `The standalone data dir is busy; run the command again.`; with the host idle: 0 of 17. The design accepted a rare collision with no retry and named "busy failures in normal use" as the trigger. API/E2E cannot decide what the product calls normal use; the measurement says a host whose agents are working is not rare for this line. Options for the Solution Designer: accept it as documented, or give the command's data-dir opener (and the host's stores that share the files) a bounded wait on a locked database.

This is the API/E2E engineer's evidence-based recommendation. The failure-origin review confirms the origin and final owner before rework begins.

## Latest Authoritative Result

- Result: `Fail` (API-REV-002)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): AC-009 (hidden prompt: F-1; busy trigger: F-2). AC-010…AC-014 are proven
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): F-1 `Local Fix` → implementation engineer; F-2 `Design Impact` → Solution Designer
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (failure-origin review)
- Notes:
  - Everything else the round was asked to run passed: the gone-versus-invalid rule on a real vault and a built Studio (a deleted folder, a missing manifest, a deleted package folder, a single-application reload, invalid keeps, both rollback shapes), the rendered header in both locales on both surfaces, the whole `test:integration` suite, the standalone host's startup and the devkit's 28 tests.
  - Follow-ups found (not this ticket, none urgent): FU-008 (the application card pill and the pre-entry gate still say "launch setup" for a settings-only app), FU-009 (the gated shutdown fixture counts a zombie as a survivor in a container).
  - Round A's record follows unchanged.

---

# Round A (API-REV-001) — the record, unchanged (delivered)


The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation (`api-e2e-coverage-investigation.md`) is the plan; `api-e2e-revision-record.md` is the history across rounds.

### Round

- Coverage investigation: `tickets/in-progress/application-configuration-follow-ups/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-follow-ups/api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-progress.md`
- Round and trigger: Round 1, triggered by code review CRR-002 Pass (`/code_reviewer`, run `code_reviewer_e480c0ba8e6c490d9a3acd03f5e17d31`), Round A (REQ-001…REQ-007, AC-001…AC-008)
- Prior round reviewed: None (first API/E2E round)
- Deviations from the investigation's plan, and why:
  - `API-22` imports Brief Studio and Socratic Math Teacher through the devkit's Studio mode (`autobyteus-app dev --host studio`, which is also `API-25`) from **test-owned copies of their projects** whose agent teams' default runtime is rewritten from Codex to a fake local model. Reason: this container has no Codex sign-in, and an app whose default runtime is unavailable is quarantined at import, with a setup page that cannot load (a pre-existing behavior, `follow-ups.md` FU-001). Their UI and backend sources are untouched: the bundles are byte-identical to the maintained build (bundler path comments aside; `evidence/API-20-24-desktop-result.log`, `devkit.<app>.uiIdenticalToTheMaintainedBuild` / `backendIdentical…` both `true`). I built the apps from the worktree, not from a separate base checkout: `git diff a337db18e7 HEAD` is empty for `applications/`, the frontend SDK, the backend SDK and the devkit, and `sdk-contracts` gains one type file, so a base build holds the same bytes (a base worktree could not build the devkit without building the whole server).
  - `API-21-top-level`: Electron does not support `Target.createTarget`, so the entry URL is opened as the **Studio window's own top-level document** (navigated over the debugging protocol, then back). The desktop attaches the owner credential to that navigation too, so it is a stronger case than an unauthenticated external browser; the headless-Chromium probe `API-11` covers the plain top-level open.
  - `API-23` previewed file: the frame is built with the attributes and URL shape Studio's `HtmlPreviewer.vue` uses (`sandbox="allow-scripts"`, the node's `/workspaces/<id>/static/…`), not opened by clicking through the file explorer. The extension page frame is run too (`API-23-extension`), from a test-owned extension planted in the instance's data folder (the plan listed it as Not Tested because an extension installs only from a signed catalog; the node reads an installed page from its data folder, so no catalog is needed).
  - `API-04` (whole `test:integration`) ran after `API-10`/`API-05`, never at the same time as an Electron run.
  - Added `API-10m` (negative controls), `API-23-extension` and `API-24-failload` (CR-001's second site, a failed frame load, in the real desktop).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/evidence`

### Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium` (carried; confirmed by CRR-002)
- Architectural risk (`Low`/`High`): `High` (carried; confirmed by CRR-002)
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review` (High → proportional test-code review of the durable test code I added)
- Proportional test-code review decision: `Required`

### Tested Builds And Environments

Each case names the environment it ran in.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `578523e59c` (product code `8bc8a19c1f`; HEAD adds ticket documents) + the new test/probe files in the working tree | Linux aarch64 Docker container (`/.dockerenv`), root for build and repository suites | Node v22.23.5, pnpm via corepack, Vitest 4.1.12; server built from this commit (`test:integration:prepare`) | clean environment (`env -i`, resolved temp HOME) for E2E; `NUXT_TEST=true` for web specs |
| ENV-2 | `578523e59c` | same container | Real Electron 42.11.16 (Chrome 148) `linux-arm64-unpacked` built from this commit by the release build command (`build:electron:linux`, build-only trust, Go 1.27.4); launched by `isolated-app start --from-worktree` as unprivileged **uid 20391** (Chromium sandbox on, no `--no-sandbox`), own Xvnc display `:187`, private HOME/TMPDIR/runtime, own data root, own control/server ports; driven through Chromium remote debugging (`playwright-core`) | embedded node with its own database vault; no provider key; model = a fake LM Studio server (only inference emulated); English locale; window about 1200×770 |
| ENV-3 | `578523e59c` + the new probe | same container, root | headless Chromium `/usr/bin/chromium` (`--no-sandbox`, as the repository probes launch it), probe-owned built node + Nuxt dev server + own data root, owner credential attached to the browser context as the desktop does | viewport 1280×900 |

### Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | REQ-001…REQ-007 | typecheck of server (re-run with the new test file); web and Electron main (reused); sdk-contracts tests (reused) | server: `pnpm -C autobyteus-server-ts typecheck`; web, Electron and sdk-contracts: Reused `IMP-13` | ENV-1 | Pass | `API-01-server-typecheck.log`; `IMP-13-typechecks-after-ir-002.log` | `[typecheck] production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`; IMP-13: web `85 in 35 files (baseline 85 in 35 files)` | The new E2E file adds no type error. IMP-13 ran at `8bc8a19c1f`; `git diff 8bc8a19c1f 578523e59c` is ticket documents only |
| API-02 | AC-001, AC-003, AC-004; NAS-18, NAS-47…NAS-50; NA-8 | server unit + architecture tests: token hook, origin rule, CORS, descriptor, redaction, `node-access-boundaries` | `cd autobyteus-server-ts && pnpm exec vitest run tests/unit/api/rest/application-pages.test.ts tests/unit/api/security tests/unit/remote-access/redact-sensitive-url.test.ts tests/unit/api/rest/application-backends-prefix.test.ts tests/architecture --testTimeout=60000 --no-watch` | ENV-1 | Pass | `API-02-server-unit-and-architecture.log` | `Test Files  18 passed (18)`, `Tests  92 passed (92)` | Re-run because IR-002 changed `application-pages.ts` after IMP-05. The whole server `test:unit` is Reused `IMP-06` + `IMP-10`: 6 failing files, all failing identically on base `a337db18e7`; none exercises this change |
| API-03 | BEH-002, CR-001, AC-002 (host side) | web specs, web guards, Electron main spec | `cd autobyteus-web && NUXT_TEST=true pnpm exec vitest run components/applications utils/application stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts`; `pnpm guard:web-boundary && pnpm guard:localization-boundary && pnpm audit:localization-literals`; `pnpm exec vitest run --config electron/vitest.config.ts electron/__tests__/rendererConsoleDiagnostics.spec.ts` | ENV-1 | Pass | `API-03a-web-specs.log`, `API-03b-web-guards.log`, `API-03c-electron-diagnostics-spec.log` | `Test Files  25 passed (25)`, `Tests  137 passed (137)`; `Passed with zero unresolved findings.`; `Tests  6 passed (6)` | Re-run: IR-002 changed `ApplicationSurface.vue` and the Electron diagnostics after IMP-03 |
| API-04 | all (regression of routes moved under the page path) | whole `test:integration` | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `pnpm -C autobyteus-server-ts test:integration` | ENV-1 | Pass | `API-04-server-integration-suite.log` | `Test Files  96 passed | 20 skipped (116)`, `Tests  549 passed | 72 skipped (621)` | the 20 skipped files are the gated live suites (no key, runtime or opt-in flag here); the routes Round A moved are exercised by `tests/integration/application-backend/*` and `application-configuration/*` through the page paths with a real worker (and by IMP-07) |
| API-05 | AC-004, AC-006, AC-007 | built-server E2E: the five suites Round A changed, the configuration suites, node-access | `cd autobyteus-server-ts && env -i PATH=… HOME=<temp> TMPDIR=… pnpm exec vitest run tests/e2e/runtime/application-reload-repair.e2e.test.ts tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts tests/e2e/applications/application-configuration.e2e.test.ts tests/e2e/applications/standalone-application-configuration.e2e.test.ts tests/e2e/runtime/agent-runtimes-running-agents.e2e.test.ts tests/e2e/runtime/application-import-codex-launch.e2e.test.ts tests/e2e/node-access/node-access-model.e2e.test.ts --no-watch` | ENV-1 | Pass for every suite this change touches; 2 container-limited failures outside it | `API-05-server-e2e-changed-suites.log` | `Test Files  1 failed \| 6 passed (7)`, `Tests  2 failed \| 57 passed (59)`; the two failures are `NAS-07` and `NAS-29` in `node-access-model.e2e.test.ts` | The same two fail on base (`IMP-09`): `network-admission.ts` `matches()` ends `return snapshot.runsInContainer;`, so in a container no network is refused. Neither touches `Origin: null` or the page routes. The whole server E2E suite is Reused `IMP-09` (128 files passed, 6 failed on container/root causes, none from this change) |
| API-06 | descriptor type, generated GraphQL | `pnpm -C autobyteus-web codegen:check` | as named | ENV-1 | Pass | `API-06-codegen-check.log` | `autobyteus-web/generated/graphql.ts is current.` | proves the hand edit of `generated/graphql.ts` equals the regenerated file |
| API-10 | AC-001, AC-003, AC-004, AC-007; QR-001; NAS-47…NAS-50 | **new durable** built Studio server (`dist/app.js` child process), real worker, real sockets | `cd autobyteus-server-ts && env -i PATH=… HOME=<temp> TMPDIR=… APP_PAGE_E2E_EVIDENCE_DIR=<dir> pnpm exec vitest run tests/e2e/applications/application-page-isolation.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-10-application-page-isolation-e2e.log`, `API-10-application-page-isolation-receipt.log` | `Tests  8 passed (8)`; receipt: `API-10c` 403 on `graphql`, `studio-rest-read/write`, `owner-action`, `old-backend-route`, sockets 403; `API-10d` 404 on crossed and guessed tokens; `API-10g` `staleStatus` 404, `newTokenDiffers` true | with `Origin: null` + the owner credential: the page's own routes admitted (preflight grants `null`, query 200, three WebSockets open); every other route refused 403 `REMOTE_ACCESS_ORIGIN_REFUSED`; another app's page, a guessed token, another app's token 404 `APPLICATION_PAGE_NOT_FOUND` with no handler; the gate answers 401/4401 before the token; old routes and `entryHtmlAssetPath` gone; no token in server output; restart rotates tokens; removal makes the descriptor 404 |
| API-10m | AC-001, AC-003 (negative control) | the same suite against a mutated `dist` | M1: `dist/api/security/application-page-origin.js` line 21 `return true;`; M2: `dist/api/rest/application-pages.js` line 20 accepts any token; dist restored verbatim (`diff -q`) | ENV-1 | Pass (the suite fails under both mutations, as it must) | `API-10m1-mutation.log`, `API-10m2-mutation.log` | M1: `Tests  2 failed \| 6 passed (8)` (`API-10a`, `API-10c` fail); M2: `Tests  2 failed \| 6 passed (8)` (`API-10d`, `API-10g` fail) | shows the new test would catch the two regressions that matter: Origin null admitted everywhere, and the token not checked |
| API-11 | AC-001, AC-003, AC-005, AC-007 | **new durable** real Chromium + Nuxt dev + built node, owner credential on every request | `pnpm -C autobyteus-web test:e2e:application-page-isolation -- --output-dir=<new folder>` | ENV-3 | Pass | `API-11-application-page-isolation-probe-result.log`, `API-11-application-page-isolation-entered.png` | `"result": "Pass"`; `a`: `"sandbox": "allow-scripts allow-forms allow-modals"`, `"origin": "null"`; `c.directToNode`: 403 ×4; `e`: `"origin": "null"`, `"storage": "SecurityError"`; `f.afterRemoval`: `"pageQueryOk": false`, `"descriptorStatus": 404`; `d`: `"consoleLinesWithToken": 0`, `"backendLogLinesWithToken": 0` | browser errors listed are the page's own refused calls |
| API-12 | autobyteus-37 AC-002…AC-004 (regression) | existing configuration probe, its backend calls now on the page path | `pnpm -C autobyteus-web test:e2e:application-configuration -- --output-dir=<new folder>` | ENV-3 | Pass | `API-12-application-configuration-probe-result.log` | `"result": "Pass"`, cases `API-30a`…`API-30f` | |
| API-20 | AC-001, AC-002; escalation triggers 1 and 2; REQ-001, REQ-005 | **real Electron** — the sandboxed frame, the desktop's credential attacher, the handshake | build: `/root/.autobyteus-e2e/a39/build-electron.sh`; run: `as-user.sh node probes/API-desktop-probe.mjs --output-dir=<owned> --data-root=<owned>` (one run holds `API-20`…`API-24`); the attack app's page (real SDK) enters from Studio's setup page | ENV-2 | Pass | `API-20-electron-build.log`, `API-20-24-desktop-result.log`, `API-20-applications-list.png`, `API-20-attack-app-entered.png`, `API-24-desktop-and-node-log-excerpts.log` | build: `BUILD_EXIT=0`; result: `"pageOrigin": "null"`; `requestsFromTheSandboxedFrame`: every frame request that carries an Origin has `"origin": "null"` and `"authorizationIsTheDesktopsOwnerCredential": true`; `iframe.sandbox` `allow-scripts allow-forms allow-modals`, `allow` `clipboard-write`; node log: `Node request refused REMOTE_ACCESS_ORIGIN_REFUSED /graphql from 127.0.0.1 origin null` | **Trigger 1 (Electron's Chromium sends `Origin: null` from the sandboxed frame): holds. Trigger 2 (the desktop attaches the owner credential to the frame's requests): holds.** The page queried its backend and opened its notifications WebSocket; `graphql`, `studioRest`, `studioRestWrite`, `ownerAction`, `oldBackendRoute` failed in the page, `studioSocket` was refused, `localStorage`, `cookie`, parent DOM and `window.electronAPI` were unavailable; the page's write attempt changed no configuration |
| API-21 | AC-001 (second clause), AC-003, AC-004 | real Electron + direct calls to the embedded node | same run: the same requests sent straight from the probe to the node with `Origin: null` + the owner credential; app A's page calling app B's page path and a guessed token | ENV-2 | Pass | `API-20-24-desktop-result.log` | `directToTheNode`: `graphql`, `studioRestRead`, `studioRestWrite`, `ownerAction`, `descriptor`, `oldBackendRoute` all `403 REMOTE_ACCESS_ORIGIN_REFUSED`; `studioSockets` 403 ×2; `directWithoutOrigin` 200 ×2; `fromThePage.appAtoB` `{"ok": true, "value": 404}`, `guessedToken` 404; `directOwnPageWithOwnToken` `{"status": 200, "acao": "null"}` | the owner credential alone (no Origin) still works on the same routes (programmatic owners unchanged, REQ-006) |
| API-21-top-level | AC-005, REQ-001 | real Electron: the entry URL as a top-level document | same run: the Studio window navigated to `…/rest/application-pages/<id>/<token>/assets/ui/index.html`, checked, navigated back | ENV-2 | Pass | `API-20-24-desktop-result.log` | `topLevel`: `"origin": "null"`, `"storage": "SecurityError"`, `graphql` and `studioRest` `"blocked: Failed to fetch"` | the window keeps the desktop bridge (`electronAPI: object`): the window was navigated over the debugging protocol, which the shell blocks for users; the bridge is a property of the window, not of the page (observation only) |
| API-22 | AC-002; REQ-005; QR-002 | real Electron, maintained apps as built | same run: Brief Studio: create a brief, Generate draft; Socratic Math Teacher: Start lesson (live tutor); the fixture's backend route WebSocket | ENV-2 | Pass | `API-20-24-desktop-result.log`, `API-22-brief-studio-entered.png`, `API-22-brief-studio-run.png`, `API-22-socratic-entered.png`, `API-22-socratic-tutor-reply.png`, `API-24-desktop-and-node-log-excerpts.log` | Brief Studio: `"notification": "[BriefStudio] notification received topic=brief.created"`, `"modelCalls": 1`; Socratic: `"liveTutor": "Tutor response complete …"`, `"modelCalls"` ≥ 1; fixture: `backendRouteSocket.result` `message` with `autobyteus.application-backend.websocket.v1`; desktop log: `received ready event … origin=null` | both apps start (ready → bootstrap with origin `null`), call their GraphQL backends through the page path, receive notifications, and the Socratic tutor answers over the agent-communication WebSocket (a run launched from the app reached the model). The Brief Studio draft run reached the model; the run row did not appear in the brief detail because a plain-text fake model never publishes the artifact the app waits for (`runShownInBrief` false: observation, not asserted) |
| API-23 | AC-004; REQ-004 | real Electron, a previewed HTML file | same run: a workspace file `preview-probe.html` served by the node's workspace static route and loaded in a `sandbox="allow-scripts"` frame (HtmlPreviewer's shape); its script calls `/graphql`, Studio REST, an owner action, an app route without the right token, and two WebSockets | ENV-2 | Pass | `API-20-24-desktop-result.log` | `previewedFile.origin` `null`; `graphql`, `studioRest`, `ownerAction` `"Failed to fetch"`; `appRouteWithoutToken` `{"ok": true, "value": 404}`; `appSocketWithoutToken` and `studioSocket` `refused` | the extension-page frame is not run (see Not Tested); its request shape (sandboxed, `Origin: null`, credential attached by URL) is the one this case sends, and the node-side refusal is `API-10c`/`API-10d` |
| API-23-extension | AC-004; REQ-004 | real Electron, an extension page frame | same run: a test-owned extension `api-probe` is planted in the instance's data folder (`extensions/api-probe/package/{extension.json, ui/index.html}`), served by the node's own `/rest/extensions/api-probe/ui/` route and loaded in a frame with `ExtensionPageFrame.vue`'s attributes (`sandbox="allow-scripts"`, `allow="clipboard-write"`, `referrerpolicy="no-referrer"`); its script calls `/graphql`, an app page route, and two WebSockets | ENV-2 | Pass | `API-20-24-desktop-result.log` | `extensionPage`: `"origin": "null"`, `graphql` and `appRoute` `"Failed to fetch"`, `studioSocket` and `appSocket` `"refused"`, `"cspViolations": 4`; `servedPageSecurityPolicy`: `sandbox allow-scripts; default-src 'none'; … connect-src 'none'; form-action 'none'`; `noRequestReachedTheNode`: `true` | the extension page is refused by its own CSP in the browser before any request leaves, as today (REQ-004 "gains no access it does not have today"); the node-side refusal of the same shape is `API-23` (a previewed file has no connect limit) and `API-10c`/`API-10d` |
| API-24 | AC-007; REQ-002; NA-8 | real Electron lifecycle and logs | same run: Studio reload + Enter; the in-app **Reload application** action; package removal while the app is open; re-import + Enter; `window.electronAPI.restartServer()` with the app open; re-entry; the desktop log, the node log and every data-root file searched for every page token | ENV-2 | Pass | `API-20-24-desktop-result.log`, `API-24-after-removal.png`, `API-24-after-restart-reentry.png`, `API-24-after-in-app-reload.png`, `API-24-desktop-and-node-log-excerpts.log` | `afterReload` and `afterInAppReload`: `"origin": "null"`, `"query": true`, `"notifications": "opened"`; `afterRemoval`: `"pageQueryOk": false`, `"descriptorStatus": 404`; `afterReimport`: `"query": true`; `oldPagePathAfterRestart`: `{"status": 404, "code": "APPLICATION_PAGE_NOT_FOUND"}`; `tokenRotated`: `true`; `afterRestartReentry`: `"query": true`; `logSearch`: `"tokensSearched": 5`, `"filesSearched": 116`, `"filesHoldingAToken": []`, `"tokenShapedPageSegmentsOutsideRedaction": 0`, `"persistedBriefStudioLinesWithSource": 14`, `"ofWhichRedacted": 14`; excerpts file section 1: `source=http://127.0.0.1:<port>/rest/application-pages/<app>/[REDACTED]/assets/ui/app.js` | The desktop's own restart action reloads the Studio window, so the open frame is gone (`openFrameAfterRestart.stillThere` `false`); the proof that calls fail is the old page path answering 404 `APPLICATION_PAGE_NOT_FOUND` on the node and the token changing, then re-entry working. The log search covers the desktop log, the embedded node's log (stderr lines inside it), every file of the data root and the launcher log, for every page token the run saw (including the maintained apps' own): Brief Studio's `[BriefStudio]` lines are persisted by the desktop with `source=` and all 14 name the page path with the token redacted (the check that CR-001 fixed) |
| API-24-failload | CR-001 (second site), NA-8 | real Electron: desktop log of a failed frame load | same run: a frame on `…/application-pages/some-app/<made-up token>/…` pointed at a closed port | ENV-2 | Pass | `API-20-24-desktop-result.log`, `API-24-desktop-and-node-log-excerpts.log` | desktop log: `validatedURL: 'http://127.0.0.1:<port>/rest/application-pages/some-app/[REDACTED]/assets/ui/index.html'`; `filesHoldingAToken` `[]` | Electron's own stderr line `(node:…) electron: Failed to load URL: …` names the full URL; the app does not write it to any file it keeps (only the launcher's capture of the process output holds it): recorded as a residual risk below |
| API-25 | AC-006; REQ-006 | the devkit's Studio mode against the real embedded node | same run: `autobyteus-app dev --host studio --studio-url <node> --project-root <test copy>` for Brief Studio and Socratic, once without and once with the owner credential attached below the devkit (`probes/devkit-owner-credential-preload.mjs`) | ENV-2 | Pass for REQ-006 (unchanged owner access); the shipped devkit cannot authenticate: `follow-ups.md` FU-002 | `API-20-24-desktop-result.log` | `devkit.withoutCredential`: `"exitCode": 1`, `"Studio GraphQL request failed with HTTP 401."`; `devkit.<app>.output`: `Studio package ready: application-local:…`; both apps then ran in Studio (`API-22`) | the devkit's import, `/graphql` and `/backend/reload` calls (no `Origin`, owner credential) work with this change; unmodified, the devkit has no credential option and any node refuses it (pre-existing, outside this ticket) |
| API-26 | AC-008; REQ-007 | docs | read `autobyteus-web/docs/application-bundle-iframe-contract.md`, `docs/custom-application-development.md`, `autobyteus-server-ts/docs/design/node_access_model.md`, `GLOSSARY.md` against the observed behavior | — | Pass | the files themselves | both app-author docs hold "Isolation of the application page" / "Application page isolation": opaque origin and sandbox flags, no browser storage or cookies, no node API access (token in the page path), traffic only through the SDK transport, page path changes on node restart; `node_access_model.md` holds NAS-18, NAS-47…NAS-50 | the observed behavior (no storage, no cookies, page path changes on restart) matches the text |

### Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-20, API-21, API-10, API-11, API-02 | Proven | The page's calls are refused in the real desktop and the node itself refuses the same requests with `Origin: null` and the owner credential (`directToTheNode`, node log lines `… origin null`) |
| AC-002 | Yes | API-22, API-20, API-03, API-10 | Proven | Brief Studio and Socratic Math Teacher (bundles identical to the maintained build) start, call their backends, receive notifications and the tutor answers over agent communication, in the real desktop |
| AC-003 | Yes | API-21, API-10, API-11, API-02 | Proven | app A's page to app B's page path: 404; a guessed token: 404 |
| AC-004 | Yes | API-23, API-23-extension, API-10, API-02 | Proven | a previewed HTML file and an extension page, in the real desktop: neither reaches node APIs or an app's endpoints (the previewed file's calls are refused by the node, the extension page's by its CSP); the node refuses the same shape (`Origin: null` + owner credential) with 403/404 and runs no handler |
| AC-005 | Yes | API-21-top-level, API-11 | Proven | origin `null`, no storage, node APIs unreadable, in the real desktop and in headless Chromium |
| AC-006 | No | API-25 | Proven for what the ticket changed (REQ-006); see the finding | with the owner credential attached below the devkit, import, reload and the app in Studio work; the devkit as shipped is refused 401 by every node (pre-existing, FU-002) |
| AC-007 | Yes | API-24, API-10, API-11 | Proven | reload, in-app reload, re-entry, removal, node restart |
| AC-008 | No | API-26 | Proven | |

### Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 96% | API-20…API-26, API-10, API-11 | AC-006's literal text cannot be met by the devkit as shipped (FU-002, pre-existing); proven for REQ-006 | the devkit taking a credential |
| Changed-boundary execution directness | 92% | 97% | API-10 (built server, real sockets, real worker), API-20/21 (real Electron, real embedded node), API-10m (mutation-proven) | none material | — |
| Cross-boundary integration realism and mock gap | 88% | 94% | API-20…API-24 (real Electron + real node + real app workers), API-22 (real run launched by the app; model emulated), API-23-extension | inference emulated; devkit credential attached by preload; extension planted rather than installed | a real provider run in the desktop; a signed extension install |
| Environment, configuration, identity, and fixture fidelity | 85% | 93% | ENV-2: unprivileged uid with the Chromium sandbox on, release build command, own data root; apps' bundles byte-identical to the maintained build | a Linux arm64 container (no macOS/Windows Electron), Xvnc instead of Xvfb, team defaults of the two apps rewritten (no Codex sign-in), the container admits every network (NAS-07/29, outside this change) | the same run on macOS and Windows; an app run with its shipped runtime |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 96% | API-24 (Studio reload, in-app reload, removal, re-import, node restart, token rotation, failed frame load), API-10d (wrong/guessed/crossed tokens, credential first), API-10g/h | none material | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-20/21/22/23/24 (real Electron 42, screenshots of the apps entered), API-11 (headless Chromium) | one OS/architecture; Electron's own stderr names a failed frame's URL (FU-003) | other platforms |
| Durable regression coverage quality and relevance | 90% | 96% | API-10 (8 cases, two negative controls), API-11, API-02, API-03, API-05 | the real-Electron proof stays ticket-owned automation (as `TESTING.md` allows), so a regression in the desktop's attacher or Chromium's sandbox handling is caught by `API-11`'s browser equivalent, not by a repository Electron test | a repository Electron probe for the isolation contract |

- Overall post-repository confidence: 87% (simple average of 90, 92, 88, 85, 90, 75, 90)
- Overall final confidence: 95% (simple average of 96, 97, 94, 93, 96, 95, 96 = 95.3)
- Calculation method: simple average of the seven category scores; no category hides a missing critical proof
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (AC-001, AC-002, AC-003, AC-004, AC-005, AC-007)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: only Linux arm64 Electron was run; two container-limited node-access cases (`NAS-07`, `NAS-29`) cannot pass here and are unrelated to this change; the model is emulated; Electron's own stderr line (FU-003); the devkit's missing credential option (FU-002); an unavailable default runtime quarantines an app with an unreachable setup page (FU-001)

### Broader Validation Decision (Mandatory)

- Decision: `Required` — executed and passed
- Execution mode: `Project Desktop Validation` (real Electron) + `Browser` (headless Chromium probe) + `Live API` (built-server E2E)
- Confidence gap or residual risk it addresses, and the expected gain: the two escalation triggers (Electron's Chromium sends `Origin: null`; the desktop attaches the owner credential) and the maintained apps could only be proven in the real desktop; the repository evidence before this round was Fastify-inject unit tests and a headless-Chromium self-check
- Browser validation needed, and why or why not: yes, and done in two forms (headless Chromium `API-11`, real Electron `API-20…24`)
- If `Not Required`: n/a

### Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: as planned (ticket-owned automation in an owned display as an unprivileged UID); deviations listed under Round
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent `API-22`, `API-23`, `API-21`; shell-specific `API-20` (origin and credential attacher), `API-24` (node restart through the desktop's own restart action, desktop log redaction), `API-24-failload`
- Effect on any already-running desktop application: `None` (own data root, ports, HOME, display; the existing Xvnc `:99` and other processes untouched; stop through the canonical launcher, list and ports checked)
- Behavior not directly proven and its confidence consequence: other desktop platforms (macOS, Windows: only Linux arm64 Electron was run, same Chromium family), and Electron's own stderr line for a failed frame load (a residual risk below); each lowers the relevant score by a few points only

### Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected` (design spec; implementation handoff)
- Representative existing data used: none needed
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: `API-10g`, `API-24` (a restart makes new tokens; nothing is stored)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No` (the old routes answer 404 / are refused; the old GraphQL field is gone: `API-10e`)
- Residual untested persisted-data risk: none

### Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

### Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts` | Added | API-10 | — |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` | Added | API-11 | — |
| `autobyteus-web/package.json` (script `test:e2e:application-page-isolation`) | Updated | API-11 | — |
| `TESTING.md` (two general rules in "Environment-specific setup: headless Linux and containers": an owned `Xvnc` display when Xvfb is absent; attach CDP before the page creates its frames, and read the desktop's credential from the window's own requests) | Updated (project document) | API-20 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: not applicable (nothing removed)
- Ticket-owned automation, not repository coverage (kept in the ticket folder): `probes/API-desktop-probe.mjs`, `probes/API-desktop-lib.mjs`, `probes/devkit-owner-credential-preload.mjs`

### Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model inference (Brief Studio's team run, the Socratic tutor) | a fake LM Studio server answering every chat with a fixed text, reached through the node's real LM Studio provider path (`LMSTUDIO_HOSTS`, model `fixture-tutor:lmstudio@127.0.0.1:<port>`, runtime `autobyteus`) | no Codex sign-in in the container; a real model adds cost and nondeterminism and is outside page isolation | The runs and the tutor's live stream are real; the model's answers are not. The transcript the Socratic app saves needs the tutor's published turn, which a plain-text model does not produce (the live "Tutor response complete" state is what is asserted) |
| The apps' default team runtime | the test copy of each project rewrites the teams' `defaultLaunchConfig` to the fake model (UI and backend bytes unchanged and compared) | an unavailable default runtime quarantines the app (FU-001) | none for page isolation |
| Owner credential for the devkit | a preload that attaches the desktop's owner credential to the devkit process's loopback requests | the devkit has no credential option (FU-002) | the credential path of the devkit is not the shipped one |
| Extension page | a test-owned extension planted in the instance's data folder instead of a signed-catalog install | an extension installs from the project's signed catalog only | The page, its route and its CSP are the node's own; the install path is not exercised |

### Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Electron instances (exploration instance `iso-36311-…`, run instances) | Yes | canonical `isolated-app stop <instanceId>`; every run's probe checks `list` and the ports | each stop reported `"forced": false`, both ports released; `afterStop.listedHere` `false` |
| Own Xvnc display `:187` (uid 20391) | Yes | killed at the end of the round (holder process) | stopped (`pkill -u 20391` after all instances had been stopped through the launcher); `/tmp/.X11-unix` holds only the pre-existing `X99`, and nothing listens on port 5987 |
| Fake model servers, devkit sessions, probe-owned Nuxt dev servers and nodes | Yes | closed by the probes' own `finally` | no leftover process (checked with `ps -u 20391` and `ps` for the ports) |
| `/tmp/a39-own` (HOME, data roots, test copies of the projects, workspaces) | Yes | removed after the evidence was copied | removed (`/tmp/a39-own`, the build, suite and probe working files under `/root/.autobyteus-e2e/a39/logs` and `…/trust`); only the build and run scripts stay under `/root/.autobyteus-e2e/a39/` |
| Build outputs `autobyteus-web/electron-dist`, `resources/server`, `*/dist` | Yes (untracked build products) | left in place, never staged | `git status` shows them as untracked, not staged |
| Mutated `dist` files of the negative controls | Yes | restored verbatim | `diff -q` against the backups: identical |
| The test vault | not used | — | no key was read or copied |
| `autobyteus-web/docker-compose.yml` shows as modified in `git status` | No | untouched; it is a symlink-type change present since the worktree was created at 16:41 | not staged |

### Preliminary Classification (On `Fail`)

Not applicable: the result is `Pass`.

### Latest Authoritative Result

- Result: `Pass` (API-REV-001)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (the carried classification is architectural risk High, so the new durable test code needs proportional test-code review)
- Notes:
  - Both escalation triggers hold in the real desktop: Electron's Chromium sends `Origin: null` from the sandboxed frame, and the desktop attaches the owner credential to that frame's requests. The node refuses the page's calls itself (its own log lines carry `origin null`), and refuses the same requests sent straight to it with `Origin: null` and the owner credential.
  - Three pre-existing findings, none caused by this ticket, are in `follow-ups.md`: FU-001 (an app whose default runtime is unavailable is quarantined and its setup page cannot load), FU-002 (the devkit's Studio mode has no credential option, so every node refuses it with 401), FU-003 (Electron's own stderr line names a failed frame's URL, token included). FU-002 means AC-006 as literally worded (`autobyteus-app dev --host studio` against a node) fails on the base commit as well (identical devkit and gate code; not run on a base build); REQ-006, which AC-006 verifies, is proven with the credential attached below the devkit.
  - `NAS-07` and `NAS-29` of `node-access-model.e2e.test.ts` fail in this container and on base for the same reason (the container admits every network).
  - The whole `test:integration` suite passed (96 files, 549 tests, 20 gated files skipped).
