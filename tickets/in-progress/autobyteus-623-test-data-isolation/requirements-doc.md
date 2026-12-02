# Requirements — autobyteus-623: no test, probe or isolated launch reaches the founder's live data

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-004
- Package identifier: `autobyteus-623-test-data-isolation`
- Request / ticket: Task autobyteus-623 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), description and 4 comments read 2026-12-02
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), dispatched on the founder's word
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: SR-001/SR-002 by the Solution Designer within the direction (user informed, 2026-12-02). **SR-003 by the user (founder), 2026-12-02, in this conversation:** "This one to compute the database URL … Let's do it completely in this ticket … The server computes the data folder and sets the database URL … We don't do it in follow-ups. We will just do it in this ticket directly."
- Exact approved requirements baseline / solution revision: SR-004 (SR-003, the user's scope change: the data folder is the single source of a server's state locations, replacing DEC-001's guard; SR-004 completes it for every launcher after ARCH-REV-003, within the user's decision) (SR-001 plus the ARCH-REV-001 AR-001 refinement: same intent, a precise kept-knob rule and audit; within the direction, user informed)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: tests, probes and isolated desktop launches started from an agent shell of the founder's live app inherit that shell's variables. They have read his agents repositories (INC-1), reached his live node database with a migration (INC-2), and touched his macOS keychain item (INC-3). Evidence: investigation-notes.md.
- Affected actors or systems: the teams' implementation, API/E2E and delivery engineers (who run tests and launches), and the founder's live data (database, data and memory roots, agents repositories, keychain).
- Desired outcome: a server's data folder alone decides where its database, memory and logs live, so no inherited or stray setting can move a server onto someone else's data. Whatever a test, probe or isolated launch inherits, it cannot reach the founder's live data or keychain item. Server test files and isolated apps also cannot see his agents repositories, settings or node addresses through an inherited variable. A server started by hand from an agent shell can still read inherited package roots (agents repositories); FU-623-01 (open with the founder) and TESTING.md (autobyteus-691) cover that.
- Observable definition of success: each rule has a test that fails on the old code and passes on the new, using synthesized paths only; a built server given misleading location settings stays inside its data folder.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | SCN-001 | Server vitest files under `tests/e2e` keep every inherited variable except credentials and the vault selector. | They also lose every inherited variable that reaches the user's data, nodes or settings; test-owned knobs stay. | Unit, integration and migration folders keep their allowlist; the test vault stays the only key source. | F-03, F-04, F-11 |
| BEH-002 | System | SCN-002 | A server started with `--data-dir X` opens an inherited `DATABASE_URL` (or memory/log folder) that points elsewhere, including the live database; launchers write the locations again (env and `.env`). | **(SR-003/004)** A server's database, memory and log locations come only from its data folder: database `<data folder>/db/<name>.db` (named by `APP_ENV`: `development.db`, `test.db`, otherwise `production.db`), memory `<data folder>/memory`, logs `<data folder>/logs`. `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR` and `AUTOBYTEUS_LOG_DIR` are no longer inputs. The server hands Prisma the location itself. | The desktop app's, Docker nodes' and `pnpm dev`'s data stay where they are (the derived locations are the ones they use now). | F-01, F-02, INC-2, SR-003, SR-004 |
| BEH-003 | Operational | SCN-003 | `startBuiltTestServer` keeps its database under `<server>/db/` and does not check its runtime root. | The database is inside the runtime root; the helper refuses before spawning when its runtime root or a temp-workspace override is inside the account's AutoByteus data folder. | Its allowlisted child environment and test-vault opt-in are unchanged. | F-05, SR-003 |
| BEH-004 | Operational | SCN-004 | The isolated desktop launch gives the Electron main the caller's whole environment, and the app may use the OS secret store under the installed app's item name. | The Electron main receives only system essentials, the launch-profile values, the test-vault selector and explicit extras; an isolated app never uses the OS secret store. | Production launches are unchanged. | F-06, F-08, INC-3 |
| BEH-005 | Operational | SCN-004 | The isolated server baseline passes `CODEX_HOME` but not `CLAUDE_CONFIG_DIR`. | `CLAUDE_CONFIG_DIR` passes too, so a launcher can point it at a scratch folder. | Other baseline names unchanged. | F-06 |
| BEH-006 | Operational | SCN-004 | The e2e profile's protected production paths come from `HOME`; a scratch HOME leaves the real data unprotected. | Protected paths include those of the account's real home as well. | A data root under the scratch HOME's own `.autobyteus` stays refused too. | F-07 |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | An engineer runs server vitest suites (any folder, incl. `tests/e2e`) from an agent shell of the live app | SCN-001 |
| UC-002 | A built or in-process server is started (by a test helper, a test file, a probe or by hand) with an environment that names the live data | SCN-002 |
| UC-003 | A test starts a built server through `startBuiltTestServer` | SCN-003 |
| UC-004 | An engineer starts an isolated copy of the desktop app (isolated-app tool, Electron e2e launch) | SCN-004 |

### Out Of Scope

- TESTING.md wording (autobyteus-691 decides it with the founder).
- FAM-1: what the live server passes to its own agent runtimes and tool shells (a product change in 8+ spawn owners; follow-up FU-623-01).
- The founder's own keychain dialog after the beta.6 restart (autobyteus-445).
- Web probes that already build an explicit server environment (F-04: 75 spawns); they are covered by REQ-002 without edits.

### Non-Goals

- Making live tests work without the founder's real CLI logins; live opt-ins stay as they are.
- Detecting data reached through a path the test sets on purpose to somewhere other than the live data folder.

### Preserved Behavior Boundary

- BEH-001…006 preserved columns. Invariant: the founder's app, Docker nodes and every existing test and probe whose roots are consistent start and pass as before.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a REQ, AC or BEH ID here. New policy is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Before any server test file imports code, in every test folder outside the allowlisted ones (`tests/e2e`, `tests/real-release`, `tests/release`, `tests/architecture`, `tests/agent-work-journal` and any other), the run removes inherited `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, every `ENABLE_*`, and every `AUTOBYTEUS_*` except the test knobs a person passes in on purpose: the classes `AUTOBYTEUS_TEST_*`, `AUTOBYTEUS_E2E_*`, `AUTOBYTEUS_LIVE_E2E_*` and the named knobs `AUTOBYTEUS_LIVE_STRICT`, `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`, `AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY`, `AUTOBYTEUS_DOWNLOAD_TEST_URL`, `AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL`, plus any others the implementation audit finds (DEC-002). Credentials as today. A gated test whose gate is kept still runs; none is silently skipped by the strip. | BEH-001 | Must | INC-1; ARCH-REV-001 AR-001 | Audit (SR-002) | Task scope 1; DEC-002 |
| REQ-002 | **(SR-003, replaces the SR-001 guard)** A server derives its database, memory and log locations only from its data folder (`--data-dir`, or the app root when none is given; the database file named by `APP_ENV`: `development.db`, `test.db`, otherwise `production.db`) and never reads `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR` or `AUTOBYTEUS_LOG_DIR` as inputs, from the environment or the data folder's `.env`. It passes the database location to Prisma and the Prisma CLI itself, and publishes the memory location to the agent library it hosts (an output it sets, never one it inherits). Existing `DATABASE_URL`, `DB_TYPE` and `AUTOBYTEUS_LOG_DIR` lines in a data folder's `.env` are removed at startup (retired settings); every other byte stays. | BEH-002 | Must | INC-2; the founder's decision | N/A | User, SR-003; DEC-008, 009 |
| REQ-003 | `startBuiltTestServer` refuses before spawning when its runtime root, or an `AUTOBYTEUS_TEMP_WORKSPACE_DIR` it passes, is inside the account's AutoByteus data folder. | BEH-003 | Must | Early, clear failure in the shared helper | N/A | Task scope 2 |
| REQ-004 | The isolated desktop launch passes the Electron main only system essentials, the launch-profile values, the test-vault selector and the caller's explicit extras. | BEH-004 | Must | INC-3 (FU-661-10) | N/A | Task scope 3 |
| REQ-005 | An isolated (e2e-profile) desktop app never reads, creates or prompts for an OS secret-store item: macOS uses a mock keychain, Linux a basic password store; Windows needs no switch (DPAPI per user and data folder). | BEH-004 | Must | INC-3 (FU-661-12) | 661 round 2: `--use-mock-keychain` gave no keychain call (F-08) | Task scope 3; DEC-003 |
| REQ-006 | The isolated server baseline passes `CLAUDE_CONFIG_DIR`. | BEH-005 | Must | FU-661-12 | N/A | Task scope 3 |
| REQ-007 | The e2e profile's protected production paths include those under the account's real home as well as under `HOME`. | BEH-006 | Must | F-07, same family | N/A | Task scope 4 |
| REQ-008 | (Since SR-003 it serves REQ-003 and REQ-007.) "The account's AutoByteus data folder" and "the account's real home" come from the operating system's account record, not from `HOME`, so a scratch HOME cannot hide the live data; when the OS has no record for the user, `HOME` is used (DEC-006). "Inside" is decided by whole path segments (`~/.autobyteus-test` is not inside `~/.autobyteus`). | BEH-002, 003, 006 | Must | R-3 | N/A | DEC-004 |
| REQ-009 | Every guard is proved by a test that fails on the old code, uses synthesized paths and an injected account home, and never reads `~/.autobyteus`, a keychain or a `.env` of the user. | all | Must | Task constraint | N/A | Task |
| REQ-010 | **(SR-003)** The desktop app starts its server with `--data-dir` only: no `DATABASE_URL`, `DB_TYPE` or `AUTOBYTEUS_DATA_DIR` in the server's environment, and none of `DATABASE_URL`, `DB_TYPE` written into a new data folder's `.env`. | BEH-002 | Must | One source of truth; also stops the live app handing its database location to every agent shell | N/A | User, SR-003 |
| REQ-011 | **(SR-003)** Test infrastructure follows the same rule: a built test server's database is inside its runtime root (no database override); in-process test code that opens the database through the server configuration finds a migrated database inside its data folder. No production option, setting or branch exists only for tests (DESIGN.md rule 11). | BEH-002, BEH-003 | Must | Keeps the suites honest under REQ-002 | N/A | User, SR-003 |
| REQ-012 | **(SR-004)** Every launcher of a server passes only `--data-dir` and real settings: the dev launcher (`pnpm dev`), the release gate that starts the packaged server, the Docker entrypoint, compose file and examples, the public Docker launcher (bash and PowerShell), the Android script, the Docker starter's self-check, the standalone application host and the server's `.env` templates write none of `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_DATA_DIR`. `pnpm dev` keeps using its `development.db`. | BEH-002 | Must | One source; ARCH-REV-003 AR-002 | N/A | User, SR-003/004 |
| REQ-013 | **(SR-005, after INC-4)** Every test or check that runs the public Docker launcher (bash or PowerShell) runs it against a fake docker that cannot reach the real Docker daemon: the shared fake-docker helpers put the fake first on `PATH`, set `DOCKER_HOST` to an unreachable socket inside the test's temp folder, unset `DOCKER_CONTEXT` and set `DOCKER_CONFIG` to a temp folder, so that any real `docker` that runs anyway fails instead of reaching the daemon. TESTING.md carries the founder-requested rule for launcher and Docker checks. | — | Must | INC-4 (623's own API/E2E recreated the founder's live Docker nodes) | N/A | PM (required), founder's TESTING.md request; SR-005 |
| REQ-014 | **(SR-005, DEC-011; revised SR-006)** The public Docker launcher (bash and PowerShell) manages only its own state folder's containers. A container is its own when its node files name it, or its state label names its state folder, or, for the default state folder only, it is a launcher container without a state label (all existing default nodes). The default state folder is the one under the account home from the OS account record, so a launcher run with a scratch HOME is not the default. Every container it creates or recreates carries its state folder's identity. Nodes created after the change under a non-default folder carry that identity in their container and volume names. Existing nodes keep their container names and volumes on every recreate. The launcher never removes, recreates or reuses a container or volume it does not own. Users of the default state folder notice no change; users of an overridden state folder keep their nodes and data. | — | Must | INC-4; ARCH-REV-006 AR-004, AR-005 | N/A | User (delegated, 2026-12-02); SR-005/006 |

## Acceptance Criteria

| AC ID | REQ | Scenario | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | SCN-001 | A test file in `tests/e2e` and one in `tests/real-release` run with synthesized `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_AGENT_PACKAGE_ROOTS`, `ENABLE_X`, `AUTOBYTEUS_SERVER_HOST`, `AUTOBYTEUS_E2E_MODEL`, `AUTOBYTEUS_LIVE_STRICT`, `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` and `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` set by its parent | Inside each file the first five are absent; the kept knobs are present | — | Test of the setup with a child vitest run or the setup's own function, fails on old code |
| AC-002 | REQ-002 | SCN-002 | A built server started under `env -i` with `--data-dir <tmp>/x` and synthesized `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` pointing at `<tmp>/elsewhere` | It opens and migrates `<tmp>/x/db/production.db` and writes memory and logs under `<tmp>/x`; nothing appears under `<tmp>/elsewhere` | — | Built-server e2e, synthesized paths only; red on old code (the old server opens `<tmp>/elsewhere`) |
| AC-003 | REQ-002, REQ-010 | SCN-002 | A data folder whose `.env` holds `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR` and other settings; a desktop server launch | The three lines are gone after startup, every other line unchanged; the database is `<data folder>/db/production.db`; the desktop's server environment holds no `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`; a new data folder's `.env` has neither line | — | Unit tests of AppConfig, `buildServerProcessEnv`, `AppDataService`; the built-server e2e with such a `.env` |
| AC-004 | REQ-003 | SCN-003 | `startBuiltTestServer` with `runtimeRoot` or `environment.AUTOBYTEUS_TEMP_WORKSPACE_DIR` under the synthesized account folder | Refused before any spawn, with a stable error code | — | Unit test of the helper |
| AC-005 | REQ-004 | SCN-004 | Isolated launch with a caller environment holding `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `ENABLE_X`, `OPENAI_API_KEY`, `PATH`, `HOME`, `AUTOBYTEUS_TEST_VAULT` | The Electron main's environment has `PATH`, `HOME`, the vault selector and the launch values only | — | Unit test of the launch environment builder |
| AC-006 | REQ-005 | SCN-004 | An e2e-profile app starts (macOS, Linux) | The keychain-isolation switch is applied before the app is ready; production gets none | — | Unit test of the profile; an isolated launch on this Mac shows no keychain call in the unified log (manual evidence) |
| AC-007 | REQ-006 | SCN-004 | Isolated server env built with `CLAUDE_CONFIG_DIR=/tmp/c` in the caller | The server env has it | — | Unit test |
| AC-008 | REQ-007, 008 | SCN-004 | e2e data root under the synthesized account home's `.autobyteus` while `HOME` is a scratch folder | Refused | Under a fresh temp folder: accepted | Unit tests of the main-process and the launch-preparation paths |
| AC-009 | REQ-009 | — | The new tests | Each fails on `origin/personal` `fb5ee68322` and passes on the change; none reads the user's real data | — | Code review and API/E2E check the red-on-old evidence |
| AC-010 | REQ-011, 012 | — | The server suites (unit, integration, migrations, e2e), the built-server helper, `pnpm dev`'s tests and the release gate's check after the change | They pass; no test or launcher passes a database location to a server; no production code exists only for tests; **no test run creates or opens `<server>/db/*.db`** (the folder is absent or unchanged after the suites) | — | API/E2E runs the suites and the check; code review checks rule 11 |
| AC-011 | REQ-013 | — | The launcher tests (Python and the Windows smoke) and a test of the helper itself | Inside the helper, a real `docker` binary (when one is installed) cannot connect: `docker version` against the helper's environment fails to reach a daemon; every launcher test passes with the fake | — | Unit test of the helper; the Windows run (DEC-010) |
| AC-012 | REQ-014 | — | Fake docker with three existing launcher containers without a state label (as today's nodes) | (a) From a temporary state folder: `upgrade --all`, `destroy --all`, `stop --all`, `reset`, `new-container` and `--name autobyteus-server-0` never touch the three; `new-container` there creates a container and volumes whose names carry its identity. (b) The same with a scratch HOME and no override: none touched. (c) From the default folder (in tests, through a fake `id` with no account record, so the scratch HOME's root is the default; never the real one): the three are upgraded as today, keep their volumes and gain the default label. (d) A non-default folder whose node file names an existing unlabelled node: `upgrade` keeps its container name and volumes and gains that folder's label; `destroy` works; afterwards the default folder no longer claims it. | — | Launcher tests on the fake docker (Python) and the Windows smoke (DEC-010) |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Start | Steps | Outcome | Alternate | Validity | Evidence | REQ/AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | Operational | Engineer agent | Run server tests | `pnpm test` / vitest from an agent shell | Shell carries the live app's variables | vitest loads the setup, then the file | The file sees no live-data variable | — | Supported Normal Scenario | INC-1 | REQ-001; AC-001 |
| SCN-002 | Operational / System | Any launcher (desktop, Docker, `pnpm dev`, release gate, test helper, test file, probe, hand run) | Start a server on a data folder | `node dist/app.js --data-dir <folder>` or an in-process server | The environment or the data folder's `.env` may carry `DATABASE_URL` and other location settings (inherited, or written by an old launcher) | The server derives its database, memory and log locations from the folder and ignores those settings; retired `.env` lines are removed at startup | The server opens `<folder>/db/<name>.db` and writes memory and logs under `<folder>`; nothing named by the ignored settings is touched | — (no refusal: an ignored setting is not an error) | Supported Normal Scenario | INC-2, DEC-008 | REQ-002, 010, 012; AC-002, 003 |
| SCN-003 | Operational | Test file | Start a built test server | `startBuiltTestServer` | Options may name roots | Helper checks, then spawns | Refused early | — | Supported Normal Scenario | F-05 | REQ-003; AC-004 |
| SCN-004 | Operational | Engineer agent | Run an isolated desktop app | isolated-app tool / Electron e2e launch | Shell carries live variables; maybe a scratch HOME | Launcher builds env and args; app applies the e2e profile | Clean main env; no OS secret store; real data protected | — | Supported Normal Scenario | INC-3 | REQ-004…008; AC-005…008 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for Product design fields.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Requirement | Scope | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Security | The helper's refusal names the setting and the path but never prints a secret value | The built-server helper | Review of the messages in tests |
| QR-002 | REQ-001…008 | Reliability | Existing suites and probes that pass today still pass | Repository | API/E2E runs the affected suites |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract / Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Chromium switches `--use-mock-keychain` (macOS), `--password-store=basic` (Linux) | Must be applied before the app is ready | F-08 | Low |
| `os.userInfo().homedir` (Node) | Reads the account record, ignores `HOME` | Node docs | Low |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | No supported launcher needs a server's database, memory or logs outside its data folder | Otherwise REQ-002 would move a real setup's data | Desktop, Docker and `pnpm dev` derive to the files they use today (design-spec Data Contract Validation) | Checked (SR-004) |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | **(Superseded by DEC-008, SR-003)** Where does the "refuse the live data" guard live? | INC-2 was a hand run that no helper sees | (a) only in helpers; (b) in the server's own configuration, plus the shared helper | (b): one place covers helpers, 94 spawning test files and probes, in-process servers and hand runs; the rule only refuses a mismatch (data directory outside, a root inside the live folder), which no supported launcher produces (ASM-001). The helper keeps an early check for a clear error. | Solution Designer | Decided |
| DEC-002 | Allowlist or class removal outside the allowlisted folders? | E2E, real-release and release files read more knobs than unit ones | (a) the unit allowlist; (b) remove the classes that reach data or settings, keep the knobs a person passes in on purpose | (b), revised in SR-002 after ARCH-REV-001 AR-001: every `AUTOBYTEUS_*` is removed except named test knobs, found by auditing every covered folder and test-support, including knobs read through a constant (`LIVE_STRICT_GATE`). A denylist would miss future data settings; the unit allowlist would break live and gated runs. New caller knobs use the kept prefixes or join the list, as the unit allowlist already asks. | Solution Designer | Decided |
| DEC-006 | The OS has no account record for the user (a container user without a passwd entry: `os.userInfo()` throws) | Governs only the built-server helper's refusal (REQ-003) and the e2e profile's protected paths (REQ-007/008); since SR-003 the server itself has no account-home check | Refuse; skip the check; use `HOME` | Use `HOME`'s folder as the account home in that case: an explicit rule with its own result, still protecting the only home that exists; the helper and the e2e profile never fail on a missing record. | Solution Designer | Decided |
| DEC-007 | Evidence for AC-006 (Linux half: `basic_text` backend) and CR-001 (`XAUTHORITY` lets the isolated window open on X11) | Unit tests and the macOS live run prove the mechanism, not Linux | (a) ryan-ai-linux through the operator; (b) a local Linux container with Xvfb (`xvfb-run`), dbus and gnome-keyring; (c) accept unverified | (b), with the lightest run that executes this branch's Electron main (an unpackaged Electron with the e2e profile; no packaging). Not (a): a failure would put the item in the founder's real session keyring, and it needs his screen. If (b) is infeasible, back to the Solution Designer before (c). Evidence: backend `gnome_libsecret` without the switch, `basic_text` with it; window opened; no keyring item. | Solution Designer | Decided (sent to API/E2E 2026-12-02) |
| DEC-008 | How should a server decide where its data lives? | The root of INC-2: two sources for one fact, the inherited one winning silently | (a) SR-001's guard (refuse a mismatch into `~/.autobyteus`); (b) the data folder as the single source; `DATABASE_URL` only an output for Prisma | (b), the founder's decision: it removes the cause for every path, not only `~/.autobyteus`. Cost: test infrastructure that put databases outside data folders moves them in. A data folder whose `.env` named a database elsewhere is not a supported setup (the desktop always wrote the derived path; Docker never sets it); such a server now opens its data folder's own database. | User (founder) | Decided |
| DEC-009 | `DB_TYPE` and `AUTOBYTEUS_LOG_DIR` | Touched by REQ-002 | `DB_TYPE` has one accepted value (`sqlite`; others are refused today); `AUTOBYTEUS_LOG_DIR` is written by `pnpm dev` (to `<data folder>/logs`, the derived path) and unit tests only (corrected in SR-004 after ARCH-REV-003) | Remove both as settings (Principle 7: an option with one value in use; the dev launcher's value equals the derived one) and retire their `.env` lines. | Solution Designer | Decided |
| DEC-010 | Evidence for the PowerShell launcher change (REQ-012: `'-e', 'DB_TYPE=sqlite'` removed from `ContainerConfig.ps1`); TESTING.md rule 11 requires a passing run of the Windows workflow | The workflow triggers on pushes to `personal`, `codex/autobyteus-661-**` and on pull requests touching the launcher; the 623 branch is local and `pwsh` is not installed | (a) push now for CI; (b) delivery runs it before the merge; (c) accept unverified | (b), with one condition: the run happens on the ticket branch **before** the merge into `personal`, because the public launcher is served from `personal` at merge. Delivery pushes the ticket branch and opens a pull request to `personal` (its `pull_request` trigger runs the workflow), names the passing run in its report, and does not merge if it fails. Not (c): rule 11 exists because text checks missed launcher breaks before. Not (a) now: delivery pushes the branch anyway at finalization. | Solution Designer | Decided |
| DEC-011 | Launcher ownership fix (REQ-014) in 623? | The launcher's union of state files and every labelled container let a test reach the founder's nodes (INC-4) | Fix in 623; leave it, relying on test rules | Fix in 623: the same root cause as DEC-008 (two sources of truth); test rules alone leave any second launcher state able to hit his nodes. Existing nodes keep working through the default-folder rule. | User (delegated to the Solution Designer, 2026-12-02) | Decided |
| DEC-012 | May 623's checks use Docker again after INC-4? | DEC-007's Linux container, removing 623's leftover test image and cache, and an image start check need Docker | No Docker; Docker with rules | Docker with rules, for these three only: never the launcher against the real daemon; `docker ps -a` and `docker volume ls` before and after, recorded; every container, volume and image named `api623-*` and removed afterwards; a plain `docker run` on a throwaway volume for the image check; scripts stop at the first failure (`set -euo pipefail`). | User (delegated, 2026-12-02) | Decided |
| DEC-013 | Agent shells inheriting the live server's settings (FU-623-01): in 623 or its own Task? | Root cause of INC-1; also a product bug for any user | Widen 623; own Task right away | Own Task, sent as urgent now: it changes every place the server starts an agent program (8+ owners in two packages), a different owner set from 623's; 623 already stops the live app passing `DATABASE_URL` and data folders (REQ-010) and keeps tests from inheriting the rest. | User (delegated, 2026-12-02) | Decided |
| DEC-003 | Windows secret store | Completeness of REQ-005 | DPAPI is bound to the user and the data folder | No switch on Windows; recorded in REQ-005. | Solution Designer | Decided |
| DEC-004 | Which home is "the account's" | A scratch HOME is now the teams' isolation practice | `HOME` vs the account record | The account record (REQ-008); `HOME` paths stay protected as well. | Solution Designer | Decided |
| DEC-005 | FAM-1 (agent shells inherit the live server's variables) | Root of INC-1/2 and a user-facing bug | Fix here or follow-up | Follow-up FU-623-01: 8+ spawn owners and a product behavior change; REQ-001/002 already stop the incidents. | Solution Designer | Decided |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, 009 | SCN-001 |
| REQ-002 | UC-002 | BEH-002 | AC-002, 003, 009 | SCN-002 |
| REQ-003 | UC-003 | BEH-003 | AC-004, 009 | SCN-003 |
| REQ-004 | UC-004 | BEH-004 | AC-005, 009 | SCN-004 |
| REQ-005 | UC-004 | BEH-004 | AC-006, 009 | SCN-004 |
| REQ-006 | UC-004 | BEH-005 | AC-007, 009 | SCN-004 |
| REQ-007 | UC-004 | BEH-006 | AC-008, 009 | SCN-004 |
| REQ-008 | UC-002…004 | BEH-002, 003, 006 | AC-002, 008 | SCN-002…004 |
| REQ-009 | all | all | AC-009 | — |
| REQ-010 | UC-002 | BEH-002 | AC-003 | SCN-002 |
| REQ-011 | UC-001, UC-003 | BEH-002, 003 | AC-010 | SCN-001, 003 |
| REQ-012 | UC-002 | BEH-002 | AC-003, AC-010 | SCN-002 |

## Architecture Phase Input

- Owners to decide: the single definition of "live-data variable classes" shared by the vitest setup, test-support and the isolated launcher; the server-side root check owner (AppConfig initialization); where the keychain switch is applied (the app's e2e profile vs the launcher's arguments).
- Constraints: production startup unchanged for consistent roots; no TESTING.md edit; tests with synthesized paths only.
- Facts to verify: every root AppConfig writes (database, memory, logs, downloads, temp workspace, …); that the in-process e2e suites set their roots before AppConfig initializes.

## Readiness Check

- Content ready for approval: `Yes`. Approved within the direction (SR-001), user informed.
- Approved basis ready for design: `Yes`.
