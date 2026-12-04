# API/E2E Coverage Investigation — application-configuration-follow-ups (autobyteus-39)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`. This file holds the Round B rerun 2 (the current round), the Round B rerun, Round B and Round A (delivered, API-REV-001), newest first.

# Round B rerun 4 (API-REV-006) — the plan: the merged base and `config` through the engine boundary

Trigger: code review CRR-012 Pass for IR-007 (and FU-014), after delivery DR-002 blocked the base merge as a Design Impact and the Solution Designer answered with SR-007 and SR-008 (ARCH-REV-006 Pass). Commit under test: `6a7f979178` (merge `f3dc779d18` of `origin/personal` @ `76049d5fe1`; code `f9d039de28`; FU-014 `822638dd26`; later commits add ticket documents only). Validated before the merge: `4e01528789` / API-REV-005 (product code `421cc837a6`). **Base merged since the prior round: `Yes`**, so the merge plan of `reusing-test-results.md` applies and is recorded here once.

**What is new.** `autobyteus-app config` no longer imports the server: it resolves the installation (`--autobyteus <path>`, `AUTOBYTEUS_INSTALLATION`, the desktop install), starts the devkit's engine runner (`--operation configure --server-root`), reads `canConfigure` before any prompt, and sends the secret only in the IPC `run` message to the server's new frozen export `configureStandaloneApplication` (SR-008's dedicated shapes, open words, a reader rule, an unknown change action refused before any write). The engine's output and the "Using AutoByteus …" line go to stderr. The host and `config` share a data dir's database and vault only under the same `APP_ENV` (autobyteus-623). AC-010 gained the base's `update` kind. FU-014: the web declares `@autobyteus/application-frontend-sdk`.

**The merge plan (four groups).**

| Group | What it holds | Plan |
| --- | --- | --- |
| 1. Whole-tree checks | install, typechecks, codegen, declared imports, duplicate IDs | reused from `IMP-29` and `IMP-33` (the commit after them changes only the web `package.json`, the lockfile and ticket documents; no source file); I rerun the devkit build and the declared-imports check (cheap) and the two typechecks only if a later step suggests a type problem |
| 2. Tests of each file resolved by hand | devkit `cli.ts`, `start.ts`, `standalone-development-session.ts`, `package.json`, README; server `application-catalog-transition-service.ts`, `start-standalone-application-host.ts`, `application-configuration.e2e.test.ts`; web `ApplicationShell.vue` and its spec; `docs/design-cases.md` | rerun: the devkit plain gate (`pnpm test`: the base's engine tests over the resolved files and the config tests with fake engines), `test:engine-config` (my terminal and lock-wait files over the real export), the E2E subset of `API-B05` on a built Studio (the E2E file resolved by hand: `API-29`, `API-31`, plus a new case for the `update` kind), the header probe and the web specs of `components/applications` (the shell was resolved by hand) |
| 3. This ticket's tests whose code or data the base changed | host lifecycle (688), the transition service (46's `update` kind), the database location (623), `ApplicationShell.spec.ts`, Round A's `application-page-isolation.e2e.test.ts` and `application-page-isolation-probe.mjs` (the base changed their database setup) | rerun the server E2E subset (it contains the page-isolation E2E), the web page-isolation probe, and the load probe of `API-B11` (adapted to the engine: `--autobyteus`, the same `APP_ENV`); Round A's Electron cases stand: the base's Electron changes are the node registry's credential revocation (`electronApplication.ts`, `nodeConnectService.ts`), not the frame's request path |
| 4. Incoming tests that exercise code this ticket changed | autobyteus-46's packages and listing tests, the base's devkit engine tests | the devkit engine tests run inside the plain gate; delivery's `DR-002` probe results stand for the other server and web suites (the ticket's delta since reaches only the devkit and the server's standalone configuration module and exports) |

**Added (the delta has claims no earlier case covers).**

- `API-B20`: `config` through a built server folder, in my own scenario script: list, set typed by every field kind, set-secret by stdin and by a pseudo-terminal, clear; with the host stopped and running on the same `APP_ENV`; stdout carries only the command's lines; the secret is in no output, log, `argv` or environment of the devkit or the runner (scanned while the run waits behind a held lock, when both processes hold the secret); the different-`APP_ENV` behavior the docs state.
- `API-B21`: an engine that cannot configure: an AutoByteus built from the merged base alone (`76049d5fe1`: it has autobyteus-45's engine entry and no `configureStandaloneApplication`): the refusal line before any prompt (a pseudo-terminal), `validate` unchanged on it.
- `API-B22`: a packaged AutoByteus installation (the Linux desktop build, extracted): `config` on its own runtime (`ELECTRON_RUN_AS_NODE`), the capability and the success path; the busy wait on that runtime.
- `API-B23`: the `update` kind (AC-010): an update that drops an application removes its secrets. **Changed during the run:** it cannot be reached on a built Studio (the file and listing installers require exactly one application folder and a matching application id, so no product surface drops an application through an `update`); proven by the implementer's integration case on the real vault with a negative control (the removal after the commit commented out: the reload, update and remove cases fail), and `API-46-11` proves the converse
- `API-B24`: the reader rule at the real CLI with a fake newer engine (an unknown kind, state and source word are printed as given); an unknown change action is refused before anything is written. **Changed during the run:** folded into the plain gate (case 8 runs `config list` against a fake newer engine at the real CLI; cases 11–14 the formatter) and `API-B20` S3 (the real export refuses an unknown action before any write); no separate case.

**Reused (the delta does not reach them).** `HiddenLineEditor` and its cases (the terminal file runs again under `test:engine-config`), the gone rule, the bounded wait (rerun inside `test:engine-config` and the load probe), DEC-009 (the header probe reruns because the shell file was resolved by hand), Round A's Electron cases `API-20…API-26`.

# Round B rerun 3 (API-REV-005) — the plan

Trigger: the proportional test-code review `api-e2e-test-review-report.md` (CRR-010, `Fail`): TR-001 (the four cases "… does not put control characters into the secret" in `application-config-terminal.test.mjs` accept a refusal the decided behavior excludes and duplicate the exact-value cases) and TR-002 (lock-wait case 2 proves the 5 s wait as the difference of two separate runs whose idle spread exceeds the margin). Product code `421cc837a6` is unchanged.

**Decisions.** Fix TR-001 by removing the four cases (their keys are in the exact-value table). Fix TR-002 by measuring inside the locked run, from the command's `Secret vault:` line to its exit (at least the bound minus 500 ms), keeping an unlocked run only to put a known value in place. Rerun the two changed files only (`API-B10` terminal, `API-B10-wait` lock-wait), prove the changed timing assertion again with a negative control (the wait removed from the built server), and reuse everything else (no product code or other test file changed). The `API-31` comment line is corrected without a rerun (a comment).

# Round B rerun 2 (API-REV-004) — the plan

Trigger: code review CRR-009 Pass (a Targeted Delta Review of IR-006) after my API-REV-003 `Fail` (F-3, a bare Escape key at the hidden prompt → CR-007). Commit under test: `012edc4ef5` (product code `421cc837a6`, on `5186cf903c`; later commits add ticket documents only). Base merged since the prior round: `No`.

**The delta** (`git diff --name-only 4d90554c67 012edc4ef5 -- . ':!tickets'`: 2 files): `autobyteus-application-devkit/src/commands/hidden-line-editor.ts` (`feed` drops a pending bare ESC at the end of each write; CSI and SS3 sequences still carry across writes; ESC plus one character in the same write is still one key) and `tests/hidden-line-editor.test.mjs`. It can make untrue only the hidden prompt's behavior at a terminal (`API-B10`) and the devkit's tests.

**Decisions.**

- **Rerun:** `API-B10`, all 28 cases of `application-config-terminal.test.mjs` in the real pseudo-terminal (the five bare-Escape cases red in API-REV-003 must pass, the 23 others stay green, case 21 (a split sequence) and case 13 (Alt-b) in particular); the whole devkit script once (`API-B02`: build, five files).
- **Added** (evidence only, no durable file): a throwaway exploration of the keys API-REV-003 named as not tried: ESC ESC, Alt-Enter, a long paste, split paste markers, Esc followed by Backspace, Ctrl-U, an arrow and Ctrl-C, an ESC split from `[`.
- **Reused** (the delta does not reach them): everything else of API-REV-003: typechecks (server, web), server units and architecture, web specs and guards, the whole `test:integration`, the E2E subset, the lock-wait file (it ran again inside the devkit script), the load and holds probes, the header probe, the docs read; `API-B12`, `B16`.
- **Test-code review:** the carried classification is Medium / High and the route is Code Review: the three durable files of Round B go to `/code_reviewer` after a pass.

# Round B rerun (API-REV-003) — the plan

Trigger: code review CRR-007 Pass for IR-005, after my API-REV-002 `Fail` (F-1 → CR-005, F-2 → CR-006 / SR-006). Commit under test: `ef69ad8737` (product code `171048d178`; later commits add ticket documents only). Base merged since the prior round: `No` (no merge commit between `231faa4c7b` and `ef69ad8737`), so the reuse rule's merge plan does not apply; the plan follows the delta.

**The delta** (`git diff --name-only 231faa4c7b 171048d178 -- . ':!tickets'`: 25 files):

| Area | Files | What it can make untrue |
| --- | --- | --- |
| Devkit | `config.ts` (the hidden prompt now uses `HiddenLineEditor` and a `StringDecoder`), new `hidden-line-editor.ts`, README, `package.json`, `application-config-command.test.mjs`, new `hidden-line-editor.test.mjs` | `API-B10` (the pseudo-terminal cases), the devkit tests, the busy-lock case after the wait |
| Server | new `application-storage/utils/open-application-database.ts` (5 s busy timeout) and its 7 consumers (`application-engine-storage-health`, `application-execution-event-journal-store`, `application-run-binding-store`, `application-migration-service`, `application-storage-lifecycle-service`, `application-global-platform-state-store`, `application-platform-state-store`), a guard test, a unit test, `applications.md` | every application store of the host and of the command: the units of those folders, the whole `test:integration`, every E2E that imports, reloads or starts an application, `API-B11` (the load measurement, the SR-006 escalation trigger), the gated real-host shutdown E2E |
| Web | `applicationSetupHeader.ts` (`kind`, gate texts), `ApplicationLaunchSetupPanel.vue`, `ApplicationShell.vue`, both catalogs, specs | web specs and guards, typecheck, `API-B13` (the header probe, now with the card pill, entry gate and starting canvas: DEC-009) |
| Not touched | the transition plan and service, the configuration service, the REST routes, the page routes and gate, Electron | `AC-010…AC-012` logic, Round A's isolation proof (`API-REV-001`, Electron `API-20…24`), `AC-014` |

**Decisions.**

- **Rerun** (the change reaches them): typechecks (`API-B01`); the devkit tests including the busy-lock case after the 5 s wait and the terminal file (`API-B02`, `API-B10`); the server units of `tests/architecture`, `application-storage`, `application-orchestration`, `application-engine`, `application-platform`, `application-backend` and `standalone-application-host` (`API-B02`); web specs and guards (`API-B03`); the **whole** `test:integration` (`API-B04`): the open sites are a foundation every application store sits on, which is where `TESTING.md` places a whole-suite run; the E2E files that reach application storage (`API-B05`, which holds `API-29`/`API-31` and Round A's `API-10`); the header probe (`API-B13`); the load probe (`API-B11`).
- **Added** (the delta has a new claim no case covers): `API-B10` gains exact-value cases for the new editor's rules (arrow, Delete, Home/End, F1, Alt-key, Tab, Ctrl-W, Ctrl-D, Ctrl-U, bracketed-paste markers, Backspace over a multi-byte character, Latin-1 text), a split escape sequence and a split multi-byte character, and Ctrl-D on an empty line; `API-B11` gains a host-side `holds` mode (an exclusive lock on every application storage database while the host's agents work: the host's own writes must wait the lock out, which the config-command measurement alone cannot show) and a negative control on the pre-fix build; `API-B13` gains the card pill, the entry gate title and description and the starting canvas in both locales.
- **Reused** (the delta does not reach them): `API-B12`'s logic, `API-B14` docs (reread: the README and `applications.md` changed), `API-B16` (AC-014), Round A's Electron cases (`API-20…API-26`; the page routes, gate and shell are untouched).
- **A failure that is not this change's** is run on the base commit (`9cd1281f13`, before Round B); when it fails there too it is a follow-up, as the team's reuse rule says.

**Plan updates during execution (rerun).**

| Change | Evidence | Effect on the plan |
| --- | --- | --- |
| Ran the new exact-value terminal cases (15) | first devkit run 54 of 56: two of my own new cases were wrong (a one-character secret left by the Ctrl-U case made the worker redact inside `resolved`, then a CJK secret an HTTP header cannot carry) | fixed in the test file (the Ctrl-U case types `abc\u0015defg`; the split-character case reads only the length and restores a plain secret); the file is 23 of 23 (`B-rerun-10-terminal-tests.log`) |
| Added a lock-wait test file (`application-config-lock-wait.test.mjs`) and a negative control on the built server | the busy-lock case after the 5 s wait needs a lock released soon and one held throughout | 2 of 2 pass; with the wait removed from `dist` both fail (`B-rerun-10-lock-wait-negative-control.log`) |
| Ran the failing suites on the base `9cd1281f13` | E-002/E-004 of `remove-built-in-project-task-manager-startup`, the two Socratic jsdom files, the gated shutdown E2E | all fail there too: urgent follow-ups FU-010, FU-011 and FU-009 (`B-rerun-05-failures-on-base.log`) |
| Added a bare Escape key to the terminal cases (finding F-3) | the exploration (`B-rerun-10-lone-escape-exploration.log`): after a lone Escape the editor drops the next character and swallows the first Enter. First filed as FU-012; the Solution Designer ruled it this ticket's (new code, the same consequence as F-1) | five cases in `application-config-terminal.test.mjs`, red on the code under test (`B-rerun-10-terminal-tests-bare-escape.log`): `API-REV-003` is `Fail` |

# Round B — standalone configuration command, secrets of gone applications, setup header

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004; REQ-008…REQ-010, AC-009…AC-013; REQ-011/AC-014 closed by decision)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-004, SR-005)
- Design Spec (required on every route): `design-spec.md`, part "Design Spec — Round B" (SR-005)
- Supplemental Task Artifacts: `follow-ups.md` (FU-006, FU-007); `docs/design-cases.md` case 37
- Design Review Report: `design-review-report.md` (ARCH-REV-003 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-004)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-005 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A for Round B (Round A's `delivery-revision-record.md` exists)
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2 (Round B)
- Trigger: code review CRR-005 Pass (`/code_reviewer`), Medium / High, route Code Review → API/E2E
- Prior Investigation Reviewed: Round A (API-REV-001, Pass); its cases `API-01…API-26` are not repeated except where Round B changed the code they exercise
- Latest Authoritative Investigation: this file
- Commit under test: `1bb7f5ec3b` (product code `c68b3b2a75`; later commits add ticket documents only). Round B base `9cd1281f13`.

## Current Requirement And Design Basis

- **Item 2 (REQ-008, AC-009):** `autobyteus-app config list | set <key> <value> | set-secret <key> | clear <key>` for one standalone app's data dir: the `start` data dir (`--package-root`, `--data-dir`, `--project-root` as `start` takes them) or the dev session's (`--dev`). Values are typed by the field's kind and validated by the server's shared rules; a secret comes from a hidden prompt on a terminal or from piped stdin, never from argv, and is never printed; stdout carries only the command's own lines; a refusal is one `<key>: <message>` line per issue on stderr, exit 1, nothing changed; a busy database is one fixed line. It opens the data dir with the host's own steps (`openStandaloneApplicationConfiguration`), works with the host stopped or running, and a running host sees the change on its next read.
- **Item 3 (REQ-009, AC-010…AC-012):** after every committed catalog transition (package import, reload, removal, single-application reload) the secrets of applications that are really gone are removed. Gone = in the old catalog (valid or invalid) and neither a valid application nor an invalid-manifest diagnostic in the candidate. Invalid apps keep their secrets; a removal includes invalid apps; a failed transition removes nothing; non-secret rows stay.
- **Item 4 (REQ-010, AC-013):** the setup header (pill, heading, description) follows what the app declares (DEC-006 texts, en and zh-CN) on the setup page and in the in-app Configure panel; while loading only the pill "App setup" shows.
- **The design's escalation triggers (API/E2E's to confirm):** (1) a second process cannot safely write the data dir of a running host: SQLite busy failures in normal use, or a vault bootstrap that is not idempotent for an existing vault; (2) "invalid" and "gone" cannot be told apart for a supported package source. Either is a `Design Impact`.
- The implementation's own checks (IMP-15…IMP-22) did not exercise: the hidden prompt at a real terminal (raw mode), the command against a host under write load, and the rendered header.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-006 (an operator configures a standalone app), SCN-007 (an app disappears from a package), SCN-008 (the setup page header). SCN-001…SCN-005 are Round A.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A person types a secret at a terminal with edits (Backspace past the start, Enter on nothing, Ctrl-C) — the real trigger is a pseudo-terminal the command runs under.
  - An operator runs `config` while the host's agents are working (a host under write load): the command is a separate process from `autobyteus-app config`, one per command, with a person's pauses, then back to back, then four at once.
  - A whole application folder deleted from a local package and the package reloaded (the user's "delete an app" in a local package), a single-application reload of a deleted app, and a package folder that is gone.
  - The header on a settings-only, a slots-only and a both app in English and Chinese, on the setup page and in the Configure panel, including the loading moment (the node's answer held back for the browser).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): drops while the server is stopped (FU-007, out of scope); an unmounted drive (MP-B01).

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-005 `autobyteus-app config` | Added | IMP-18 (28 devkit tests: stopped, running host, `--dev`, read-only test vault, busy lock), design DS-B1 | add the terminal path (new durable devkit test) and the host-under-load check (ticket probe) |
| BEH-006 clean-up of gone applications' secrets | Changed (clean-up after every committed transition, invalid apps kept) | IMP-16 (plan and service units), IMP-17 (real vault, both rollback shapes), IMP-20 (built Studio, API-29) | rerun at HEAD; add the deleted-folder and single-application-reload cases (API-31) |
| BEH-007 setup header | Changed | IMP-19 (specs with exact texts) | the rendered check (new durable probe) |
| Standalone host's startup order | Preserved (data-dir steps extracted) | IMP-16 §5 (order asserted by a unit test) | the standalone-host E2Es and the whole integration suite |
| `start` and `dev` target paths | Preserved (one resolver) | IMP-18, IMP-22 | `dev --host standalone` is not run (its path is unit-tested; start and `--dev` data dirs are run by `config`) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | transition plan (`goneApplicationIds`), clean-up positions, configuration service rename | unit, integration with a real vault, built-Studio E2E | single-application reload of a deleted app; deleted package root | extend built-server E2E (API-31) |
| API / transport / contract | No | no wire change | — | — | — |
| Frontend component / state | Yes | `ApplicationLaunchSetupPanel.vue` header, `applicationSetupHeader.ts` | specs (jsdom) with exact texts in both locales | real rendering, the loading moment, both entry points | durable browser probe |
| Browser integration / user journey | Yes | the setup page and the Configure panel | none | as above | durable browser probe (headless Chromium + Nuxt dev + built node) |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes (web-equivalent only) | the same Vue components in Electron | specs | The component is the same in the desktop; the shell is not involved (no IPC, preload, window or credential change) | not run in Electron: stated in the report |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | a second process opens and writes a running host's data dir; the secret is read before the data dir opens; the terminal's raw mode | devkit tests pipe stdin, hold an exclusive lock for busy | the TTY path; busy in normal use | pseudo-terminal test; load probe |
| Persisted-data transition | Yes (deletion by rule) | secrets of gone apps deleted | integration with a real vault | restart behaviors (FU-007 out of scope) | built-server E2E |
| Worker / queue / distributed coordination | Yes (small) | running host's agent runs write the same data dir the command writes | none | the collision | load probe |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups` (branch `codex/application-configuration-follow-ups`)
- Project type and runtime stack: as Round A (pnpm monorepo; Fastify server; Nuxt 3 web; the devkit CLI in TypeScript, tested with `node --test`)
- Project testing guideline path(s): `TESTING.md` (root; read again: test layers, browser probes, clean environment for E2E, server test isolation). No closer `TESTING*.md`.
- Conflicting, missing, or unclear project instructions: none. The devkit's `test` script lists its test files, so a new file is added to the script.
- Changed build-input paths (guideline list vs `git diff --name-only 9cd1281f13...HEAD`): the diff changes `autobyteus-application-devkit/package.json` (the `test` script) only among build-input files (no lockfile, no dependency, no workflow, no compiler config) and the devkit's `src/cli.ts`; the Fresh-Start build proof is therefore not planned. The release job's build commands were run on the Round A commit (`API-20`); Round B changes no build input.
- Required environment variables or secrets available: `Yes` (no key is needed: the vault is the standalone data dir's own database vault; the read-only test-vault case uses a throwaway vault the devkit test makes from a synthetic key)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | test layers, probes, clean environment | server E2E under `env -i … HOME=<temp>`; probes own their node and Nuxt dev server; server `test:integration` needs `test:integration:prepare` |
| `autobyteus-application-devkit/package.json` `test` script | the devkit's test files | `pnpm build && node --test <files>`; I add the terminal test file to it |
| `autobyteus-application-devkit/tests/application-config-command.test.mjs` | the implementation's CLI tests | the pattern for a project (`materializeApplicationTemplate`), a package (`buildConfigurationProbePackage`), a running host (`autobyteus-app start`) |
| `autobyteus-web/tests/e2e/*-probe.mjs`, `fixtures/probe-node-access.mjs` | browser probe pattern | owned node, Nuxt dev with `BACKEND_NODE_BASE_URL`, credential on the browser context |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server and devkit builds | worktree | `pnpm -C autobyteus-server-ts test:integration:prepare`; `pnpm -C autobyteus-application-devkit build` | serial; done at the start of the round | `dist/app.js`, `dist/cli.js` | none |
| Standalone host (`autobyteus-app start`, or `startStandaloneApplicationHost` in a child process for the load probe) | test temp folder | by each test | own data dir; fake LM Studio model for the runs | `Standalone application ready: <url>` | SIGTERM, or the host's `close` |
| Pseudo-terminal | test | `python3 -I -c <driver>` with `pty.fork()` | the container has python 3.13 | the prompt text | the driver ends with the child |
| Browser probe (node + Nuxt dev + headless Chromium) | `autobyteus-web` | the probe | own ports and data root | probe waits | the probe's `finally` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Configuration fixture package (text, number, boolean, choice, multiChoice, secret) | `buildConfigurationProbePackage` | synthetic values only | temp folders removed |
| Devkit project | `materializeApplicationTemplate` | test temp folder | removed |
| Fake model that streams many chunks | the probe's own LM Studio-shaped server | inference only | closed |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: no schema change; item 3 deletes data by an approved rule (DEC-005), which is behavior, not a migration.
- Representative existing data and required behavior: secrets and rows saved through Studio and through the command, then removed by the rules (API-29, API-31, IMP-17).
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-command.test.mjs` (4 tests) | the CLI against real data dirs, host stopped and running, `--dev`, read-only vault, busy lock; no secret in argv/output | AC-009, QR-003 | Still Valid | IMP-18, IMP-22 | rerun (`API-B02`) |
| `autobyteus-server-ts/tests/unit/application-orchestration/application-catalog-transition-plan.test.ts`, `application-catalog-transition-service.test.ts` | gone-versus-invalid rule; clean-up positions | AC-010…AC-012 | Still Valid | IMP-16 | rerun (`API-B02`) |
| `…/tests/integration/application-configuration/application-catalog-transition-secrets.integration.test.ts` | real vault, both rollback shapes | AC-010…AC-012, N-B1 | Still Valid | IMP-17 | rerun (`API-B04`, whole integration) |
| `…/tests/e2e/applications/application-configuration.e2e.test.ts` API-29 | built Studio: invalid keeps, gone loses, removal takes both | AC-010…AC-012 | Still Valid | IMP-20 | rerun (`API-B05`) |
| `…/tests/unit/standalone-application-host/standalone-application-host-lifecycle.test.ts` | the host's startup order | design case 37 | Still Valid | IMP-16 §5 | rerun (`API-B02`) |
| `autobyteus-web/utils/application/__tests__/applicationSetupHeader.spec.ts`, `ApplicationLaunchSetupPanel.configuration.spec.ts` | header variants and exact catalog texts | AC-013 | Still Valid | IMP-19 | rerun (`API-B03`) |
| No test: `set-secret` at a real terminal | gap | AC-009 | — | — | **Add** `API-B10` (devkit, pseudo-terminal) |
| No test: `config` against a host under write load | gap (the design's escalation trigger) | AC-009 | — | — | **Temporary probe** `API-B11` (a timing-dependent measurement, kept in the ticket, not a durable test) |
| No test: a deleted application folder; single-application reload of a deleted app; a deleted package root | gap | AC-010, MP-B01, MP-B02 | — | — | **Add** `API-31` to the built-Studio E2E (`API-B12`) |
| No test: the header rendered | gap | AC-013 | — | — | **Add** `API-B13` (durable browser probe) |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-B01 | REQ-008…REQ-010 | typecheck (server, web), devkit build | Existing Test | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | the new test files must not add errors |
| API-B02 | AC-009…AC-012 | devkit tests, server unit and architecture | Existing Test | `pnpm -C autobyteus-application-devkit test`; `vitest run tests/architecture tests/unit/standalone-application-host tests/unit/application-orchestration tests/unit/application-platform tests/unit/application-storage` | rerun at HEAD |
| API-B03 | AC-013 | web specs and guards | Existing Test | `NUXT_TEST=true vitest run components/applications utils/application localization stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts`; the three guards | rerun at HEAD |
| API-B04 | all (regression: the transition service now deletes vault entries after every committed transition) | whole `test:integration` | Existing Test | `pnpm -C autobyteus-server-ts test:integration` | named by the implementation handoff |
| API-B05 | AC-010…AC-012; standalone host startup | built-server E2E: every suite that imports, reloads or removes a package or starts the standalone host | Existing Test | `env -i … vitest run tests/e2e/applications tests/e2e/runtime/application-* tests/e2e/shutdown …` | the host file and the transition service changed for every caller |
| API-B10 | AC-009 | **new durable** devkit test, real pseudo-terminal, built host running | Durable | `node --test tests/application-config-terminal.test.mjs` | the TTY path is untested |
| API-B11 | AC-009 and the design's escalation trigger | the command against a host under write load | Temporary Probe | `node probes/API-B-config-load-probe.mjs` | measures busy failures; not durable because it measures timing |
| API-B12 | AC-010…AC-012 | **durable** built-Studio E2E `API-31` + rerun of `API-29` | Durable | `vitest run tests/e2e/applications/application-configuration.e2e.test.ts` | folder deletion, single-application reload, deleted package root |
| API-B13 | AC-013 | **new durable** browser probe | Durable | `pnpm -C autobyteus-web test:e2e:application-setup-header -- --output-dir=<new folder>` | rendered check, both locales, both entry points, loading |
| API-B14 | AC-009 (documented) | docs | Journey | read the devkit README, `docs/custom-application-development.md`, server `applications.md`, `GLOSSARY.md` against the observed behavior | REQ-008 "Documented" |
| API-B15 | AC-009 from a packaged devkit outside the repository | `npm pack` of the devkit | Optional | run only if the pack can install offline | the handoff lists it as optional |

- Test progress log needed (more than one case, or a case that runs long): `Yes` (`api-e2e-test-progress.md`, Round B rows added)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-B10 | `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (and its name in the devkit's `test` script) | the hidden prompt uses raw mode; only a real terminal exercises it; typed characters, Backspace, Enter and Ctrl-C must keep working |
| API-B12 | `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (`API-31`) | deleting a whole application folder, reloading one application, and a package root that is gone are the user's real ways to drop an app |
| API-B13 | `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` (+ script `test:e2e:application-setup-header`) | the header is user-visible copy in two locales on two surfaces |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (autobyteus-web). Round B changes no shell behavior (no IPC, preload, window, credential or desktop-log change). The header is a Vue component rendered the same way in the desktop renderer and in a browser; the command is a separate Node process.
- Chosen validation approach and why it fits the project: the headless-Chromium probe (the repository's browser-probe layer) for the header; no Electron build for Round B. `TESTING.md` asks for the packaged Electron only for "a full product journey" and for shell-specific behavior.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: builds → repository checks (serial) → the new tests and probes (serial; each owns its processes).
- Environment choices that materially affect the run: root user, container; the E2E under `env -i`; the terminal test needs python3 with `pty`.
- Evidence to capture: logs per case with headers, the load probe's result JSON, screenshots of the header (both locales, both surfaces, the loading moment).
- Owned processes and temporary state to clean up: hosts, fake models, Nuxt dev servers, nodes, temp folders (all removed by their owners' `finally`).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Header rendered in the real Electron window | the component and its localization are the web ones; no shell behavior changed | the same text renders in Chromium 148 (headless) and Electron 42 (Chrome 148) | No | none |
| Drops while the server is stopped | FU-007 (the design leaves it out) | stays until FU-007 | No | FU-007 |
| An unmounted drive | MP-B01 (the design leaves it out) | a package whose drive is unmounted at reload loses its secrets | No | MP-B01 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None at planning time | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added: `API-B10`, `API-31`, `API-B13`)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: `TESTING.md` changes only if a general rule emerges.

## Plan Updates During Execution (Round B)

| Change | Evidence | Effect on the plan |
| --- | --- | --- |
| Added control-key cases to the terminal test (`API-B10` tests 5-8) | exploring the prompt with an arrow key, Delete, Ctrl-D, Ctrl-U: the saved secret held the escape bytes (`useWithFakeService` could not send it) | the durable test now fails until the prompt ignores or refuses control characters (finding F-1) |
| Ran the load probe three times (3 runs, 1 run, 1 run with a vault orphan check) | busy lines appeared while agents worked (8 of 146 commands under load; 0 of 17 idle) | finding F-2 for the Solution Designer (the design's escalation trigger) |
| Added the gated real-host shutdown E2E to `API-B05` | Round B changed how the host opens and closes its data dir | it fails in this container because a stopped command stays a zombie of PID 1 and the fixture counts zombies as alive (FU-009); not a Round B regression |
| Removed the Round A desktop build output under `autobyteus-web/resources` and `electron-dist` | the demo-coverage web spec read it (FU-005) | web specs pass |
| Added `API-31` (deleted application folder, single-application reload, deleted package folder) | the user's real ways to drop an app | passes: the secrets are removed as the design says |
| `API-B15` (packaged devkit outside the repository) stays `Not Tested` | the packed devkit needs the server package | optional in the handoff |

---

# Round A (API-REV-001) — the plan, unchanged (delivered)


The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

### Investigation Meta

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

### Current Requirement And Design Basis

Round A isolates an application page from the node. The page runs in an opaque origin (iframe `sandbox="allow-scripts allow-forms allow-modals"`, `allow="clipboard-write"`, plus the same sandbox in a `Content-Security-Policy` header on page assets, icons and `routes/*` responses). Its only node endpoints live under `/application-pages/<applicationId>/<pageToken>` (REST `assets`, `backend/{queries,commands,graphql,routes/*}`; WebSocket `backend/notifications`, `backend/routes/*`, `agent-communication/*`). The node admits `Origin: null` only on those route patterns (or `OPTIONS` by the page path), one decision for the origin hook and the CORS grant; the token hook runs after the access gate and answers 404 `APPLICATION_PAGE_NOT_FOUND` for a wrong token. Studio gets `{ pagePath, entryAssetPath }` from `GET /rest/applications/:id/page`, and the handshake accepts the page by window and origin `"null"`. Old routes and `entryHtmlAssetPath` are removed. Page tokens are redacted in server logs and in the desktop log (CR-001).

What must be proven (QR-001, QR-002):

- In the real desktop (Electron) and in a real Chromium host, a script in the page cannot reach `/graphql`, Studio REST, an owner action, a Studio WebSocket or another app's page, **and the node itself refuses** the same requests sent with `Origin: null` plus the owner credential (AC-001, AC-003).
- The maintained apps as built from the base branch (Brief Studio, Socratic Math Teacher) and the configuration fixture still start, call their backends, receive notifications, use backend WebSockets and talk to their agents (AC-002; QR-002).
- Previewed HTML files and extension pages gain nothing (AC-004). The entry URL opened top-level still runs with origin `null` (AC-005). Devkit `dev --host studio` works (AC-006). Reload, re-entry, removal, node restart (AC-007). Docs state the contract (AC-008).
- The design's two escalation triggers: Electron's Chromium sends `Origin: null` from the sandboxed frame; the desktop attaches the owner credential to that frame's requests. If either fails, it is a `Design Impact`.
- No page token in the desktop log or the server log, including Brief Studio's persisted `[BriefStudio]` lines (CR-001, NA-8).

### Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (use an app), SCN-002 (page code calls node APIs), SCN-003 (handshake), SCN-004 (other `null`-origin content), SCN-005 (devkit). SCN-006…SCN-008 are Rounds B and C.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A node restart while an app is open (design "residual risk"): the real trigger is a restart of the isolated instance (`isolated-app restart`), then the app's calls and the re-entry.
  - The app removed while open: package removal through the real import/removal API of the node, then Studio's reload.
  - A previewed HTML file opened through the real Studio file viewer (`HtmlPreviewer.vue`, `/rest/workspaces/<id>/static/…`), not a hand-built frame.
  - A page script's own WebSocket calls to its notifications and backend routes (the SDK's real transport) alongside the refused ones.
  - The page token is never typed by anyone: it reaches the page only through the descriptor and the bootstrap, so a token guessed by other content is the only attack shape (no test where a page "learns" another app's token, which real use does not produce).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded for Round A.

### Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 opaque page, admission only on page paths, token | Changed | design DS-001…DS-003, IMP-05, IMP-11, CRR-002 | Desktop proof (Electron), real Chromium probe, built-server E2E with crafted `Origin: null` requests |
| BEH-002 handshake by window and `"null"` origin; transport under the page path; built bundles unchanged | Changed | IMP-03, IMP-11 | Maintained apps as built from base in the real desktop |
| BEH-003 other `Origin: null` content refused | Preserved | NAS-49/NAS-50 (unit), IMP-08 | Real previewed HTML file in Electron; extension-page-shaped crafted request at the node |
| BEH-004 devkit/owner programmatic access | Preserved | IMP-08 `application-reload-repair` | `autobyteus-app dev --host studio` run against a real node |
| Old routes and `entryHtmlAssetPath` | Removed | Removal plan | Search for callers (done in code review); built-server E2E asserts the old paths answer 404 |
| Desktop log redaction (CR-001) | Added | IMP-14 | Real desktop log search after the maintained apps ran |

### Changed Surface And Boundary Classification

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

### Project Execution Discovery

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

### Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design spec "Persisted Data / State Transition Decision"; implementation handoff "Persisted Data Transition Check").
- Evidence planned: none needed beyond AC-007's restart (tokens are per process; losing them on restart is acceptable if re-entry works).
- Upstream ambiguity or reroute required: none.

### Existing Durable Coverage Inventory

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

### Planned Cases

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

### Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10 | `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts` | The node-side refusal (QR-001) is proven only through Fastify inject and `Origin: null` shapes in unit tests. A regression that breaks CORS or WebSocket admission on a real listener, or that restores an old route, needs a built-server test with real sockets and a real worker |
| API-11 | `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` (+ `autobyteus-web/package.json` script `test:e2e:application-page-isolation`) | The implementation's IMP-11 is a ticket-only probe; the browser-level proof (opaque origin, handshake, refusals, top-level, reload) belongs in the repository beside `application-configuration-probe.mjs` |

### Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| None | — | — | The five changed E2E suites and the moved integration tests already follow the page paths |

### Durable Coverage To Remove

None. The implementation already removed assertions on the old routes and `entryHtmlAssetPath` (IMP-03, IMP-07, IMP-08); no stale test found by searching the tests for `entryHtmlAssetPath`, `expectedIframeOrigin` and `/rest/applications/<id>/backend/(queries|commands|graphql|routes)`.

### Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (autobyteus-web), packaged worktree build, Linux aarch64.
- Testing guideline, README, or development instructions used: `TESTING.md` "Environment-specific setup: headless Linux and containers"; `docs/isolated-app-instances.md#linux`.
- Web-equivalent behavior: Studio renderer (Applications → setup → Enter), the app iframe, the handshake and every page call. Proven in Electron, not only in the browser probe, because the credential attacher and `Origin: null` handling are Electron-specific (triggers 1 and 2).
- Shell-specific or lifecycle behavior: the sandboxed frame's `Origin`, the session `webRequest` credential attacher, the desktop log redaction (`console-message` and `did-fail-load`), node restart through the isolated launcher.
- Chosen validation approach and why it fits the project: a ticket-owned Node automation (probe) run for the whole session inside its own Xvnc display as an unprivileged UID; it starts the isolated instance with the canonical launcher, drives the renderer through Chromium remote debugging (`playwright-core` `connectOverCDP`, as the browser-automation tool does), and stops the instance canonically. Temporary ticket-owned automation needs no global package command (`TESTING.md`).
- Server/frontend setup when browser validation is used: the Electron instance embeds its own node and renderer. The durable web probe (`API-11`) owns its node and Nuxt dev server.
- How the run avoids disturbing an already-running desktop application: own control/server ports, own data root (`--data-root`, test-owned), own HOME/TMPDIR/runtime, own display; no `pkill`; the existing Xvnc `:99` and other agents' processes are untouched.

### Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: (1) `test:integration:prepare`; (2) Electron build (serial); (3) own Xvnc; (4) as the test UID: `isolated-app start --from-worktree` then the probe; (5) canonical stop.
- Environment choices that materially affect the run: unprivileged UID, Chromium sandbox on (no `--no-sandbox`), `AUTOBYTEUS_TEST_VAULT` forwarded to the instance, English locale.
- Health / readiness checks: launcher JSON; `GET /rest/health` from the renderer; Studio rows visible.
- Seed data / fixtures: above.
- Test identities, authentication, permissions, or session state: the instance's own owner credential (held by the desktop; captured from its request headers for direct node checks).
- Requirement-linked journeys or scenarios: `API-20`…`API-25`.
- DOM, screenshot, log, API, process, or other evidence to capture: result JSON with the page's own observations, screenshots of the setup page and the entered apps, the node's refusal lines (token redacted), desktop log excerpts, launcher JSON and `list`/ports after stop.
- Owned processes and temporary state to clean up: the instance (canonical stop), Xvnc, test data root, base-app build folders.

### Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real **extension page** frame in the Electron window | An extension installs only from a signed catalog fetched from the project's catalog URL; a test-owned instance cannot install one without the signing key. The extension frame's request shape (sandboxed iframe, `Origin: null`, the owner credential attached by URL) is the same as a previewed HTML file, which is run for real (`API-23`). It additionally has CSP `connect-src 'none'` in the browser | The node sees the same request either way; the node-level refusal is proven with extension-shaped crafted requests (NAS-50, `API-10`) | No | Recorded in the report; the Solution Designer decides whether the equivalence is enough |
| Phone (`/mobile`) rendering of apps | Out of scope (F-10) | none | No | none |
| Other desktop platforms (macOS, Windows) | not available here | the sandbox/CSP behavior is Chromium's; Electron on Linux covers the same Chromium family | No | none |

### Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None at planning time | — | — | — |

### Plan Updates During Execution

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

### Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added: `API-10`, `API-11`)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: `TESTING.md` exists. It changes only if a general rule emerges (the Linux/Xvnc root-container recipe is already described; if running Electron with `Xvnc` instead of `Xvfb` works it is worth one line).
