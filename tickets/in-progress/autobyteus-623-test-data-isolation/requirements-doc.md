# Requirements — autobyteus-623: no test, probe or isolated launch reaches the founder's live data

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-002
- Package identifier: `autobyteus-623-test-data-isolation`
- Request / ticket: Task autobyteus-623 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), description and 4 comments read 2026-12-02
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), dispatched on the founder's word
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: Solution Designer within the direction (user informed in the conversation, 2026-12-02). No `Needs user` decision.
- Exact approved requirements baseline / solution revision: SR-002 (SR-001 plus the ARCH-REV-001 AR-001 refinement: same intent, a precise kept-knob rule and audit; within the direction, user informed)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: tests, probes and isolated desktop launches started from an agent shell of the founder's live app inherit that shell's variables. They have read his agents repositories (INC-1), reached his live node database with a migration (INC-2), and touched his macOS keychain item (INC-3). Evidence: investigation-notes.md.
- Affected actors or systems: the teams' implementation, API/E2E and delivery engineers (who run tests and launches), and the founder's live data (database, data and memory roots, agents repositories, keychain).
- Desired outcome: whatever a test, probe or isolated launch inherits, it cannot reach the founder's live database, data, memory, log or temp-workspace roots (anything in the app's own data folder) or his keychain item; server test files and isolated apps also cannot see his agents repositories, settings or node addresses through an inherited variable; when a path would lead into the app's data folder, the server refuses with a clear message. A server started by hand from an agent shell can still read inherited package roots (agents repositories): that root cause is FU-623-01, and the hand-run rule is TESTING.md's (autobyteus-691).
- Observable definition of success: each guard has a test that fails on the old code and passes on the new, using synthesized paths only.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | SCN-001 | Server vitest files under `tests/e2e` keep every inherited variable except credentials and the vault selector. | They also lose every inherited variable that reaches the user's data, nodes or settings; test-owned knobs stay. | Unit, integration and migration folders keep their allowlist; the test vault stays the only key source. | F-03, F-04, F-11 |
| BEH-002 | System | SCN-002 | A server started with `--data-dir X` opens an inherited `DATABASE_URL` that points elsewhere, including the live database. | A server refuses to start when its database or another data root it writes is inside the account's AutoByteus data folder while its own data directory is outside it. | The desktop app (data inside that folder), Docker nodes and every server whose roots are consistent start as today. | F-01, F-02, INC-2 |
| BEH-003 | Operational | SCN-003 | `startBuiltTestServer` checks the database location but not its runtime root or environment overrides. | It refuses before spawning when any of them is inside the account's AutoByteus data folder. | Its allowlisted child environment and test-vault opt-in are unchanged. | F-05 |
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
| REQ-002 | A server refuses to start, with an error naming the setting and the path and saying how to start clean, when its database, memory root or another data root it writes resolves inside the account's AutoByteus data folder (`<account home>/.autobyteus`) while its own data directory is outside that folder. Applies to built and in-process servers. | BEH-002 | Must | INC-2; covers helpers, probes and hand runs in one place | N/A | Task scope 2; DEC-001 |
| REQ-003 | `startBuiltTestServer` refuses before spawning when its runtime root, its database or a path in its environment overrides is inside the account's AutoByteus data folder. | BEH-003 | Must | Early, clear failure in the shared helper | N/A | Task scope 2 |
| REQ-004 | The isolated desktop launch passes the Electron main only system essentials, the launch-profile values, the test-vault selector and the caller's explicit extras. | BEH-004 | Must | INC-3 (FU-661-10) | N/A | Task scope 3 |
| REQ-005 | An isolated (e2e-profile) desktop app never reads, creates or prompts for an OS secret-store item: macOS uses a mock keychain, Linux a basic password store; Windows needs no switch (DPAPI per user and data folder). | BEH-004 | Must | INC-3 (FU-661-12) | 661 round 2: `--use-mock-keychain` gave no keychain call (F-08) | Task scope 3; DEC-003 |
| REQ-006 | The isolated server baseline passes `CLAUDE_CONFIG_DIR`. | BEH-005 | Must | FU-661-12 | N/A | Task scope 3 |
| REQ-007 | The e2e profile's protected production paths include those under the account's real home as well as under `HOME`. | BEH-006 | Must | F-07, same family | N/A | Task scope 4 |
| REQ-008 | "The account's AutoByteus data folder" and "the account's real home" come from the operating system's account record, not from `HOME`, so a scratch HOME cannot hide the live data; when the OS has no record for the user, `HOME` is used (DEC-006). "Inside" is decided by whole path segments (`~/.autobyteus-test` is not inside `~/.autobyteus`). | BEH-002, 003, 006 | Must | R-3 | N/A | DEC-004 |
| REQ-009 | Every guard is proved by a test that fails on the old code, uses synthesized paths and an injected account home, and never reads `~/.autobyteus`, a keychain or a `.env` of the user. | all | Must | Task constraint | N/A | Task |

## Acceptance Criteria

| AC ID | REQ | Scenario | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | SCN-001 | A test file in `tests/e2e` and one in `tests/real-release` run with synthesized `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_AGENT_PACKAGE_ROOTS`, `ENABLE_X`, `AUTOBYTEUS_SERVER_HOST`, `AUTOBYTEUS_E2E_MODEL`, `AUTOBYTEUS_LIVE_STRICT`, `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` and `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` set by its parent | Inside each file the first five are absent; the kept knobs are present | — | Test of the setup with a child vitest run or the setup's own function, fails on old code |
| AC-002 | REQ-002, 008 | SCN-002 | Server config with data directory `/tmp/x` and `DATABASE_URL` (or memory root) inside a synthesized account home's `.autobyteus` | Startup fails with the named error; nothing is opened | Data directory inside that folder: starts | Unit test of the guard with an injected account home, and an `AppConfig.initialize()` test with the OS account record stubbed (a built server runs the same code; a separate process cannot get a fake account home without a test-only override, DESIGN.md rule 11) |
| AC-003 | REQ-002 | SCN-002 | Desktop-like config: data directory and database both inside the account folder; Docker-like: neither | Both start | — | Same unit test |
| AC-004 | REQ-003 | SCN-003 | `startBuiltTestServer` with `runtimeRoot` or `environment.AUTOBYTEUS_MEMORY_DIR` under the synthesized account folder | Refused before any spawn, with a stable error code | — | Unit test of the helper |
| AC-005 | REQ-004 | SCN-004 | Isolated launch with a caller environment holding `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `ENABLE_X`, `OPENAI_API_KEY`, `PATH`, `HOME`, `AUTOBYTEUS_TEST_VAULT` | The Electron main's environment has `PATH`, `HOME`, the vault selector and the launch values only | — | Unit test of the launch environment builder |
| AC-006 | REQ-005 | SCN-004 | An e2e-profile app starts (macOS, Linux) | The keychain-isolation switch is applied before the app is ready; production gets none | — | Unit test of the profile; an isolated launch on this Mac shows no keychain call in the unified log (manual evidence) |
| AC-007 | REQ-006 | SCN-004 | Isolated server env built with `CLAUDE_CONFIG_DIR=/tmp/c` in the caller | The server env has it | — | Unit test |
| AC-008 | REQ-007, 008 | SCN-004 | e2e data root under the synthesized account home's `.autobyteus` while `HOME` is a scratch folder | Refused | Under a fresh temp folder: accepted | Unit tests of the main-process and the launch-preparation paths |
| AC-009 | REQ-009 | — | The new tests | Each fails on `origin/personal` `fb5ee68322` and passes on the change; none reads the user's real data | — | Code review and API/E2E check the red-on-old evidence |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Start | Steps | Outcome | Alternate | Validity | Evidence | REQ/AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | Operational | Engineer agent | Run server tests | `pnpm test` / vitest from an agent shell | Shell carries the live app's variables | vitest loads the setup, then the file | The file sees no live-data variable | — | Supported Normal Scenario | INC-1 | REQ-001; AC-001 |
| SCN-002 | Operational | Engineer agent, test file, probe | Start a server on test data | `node dist/app.js --data-dir <test>`, a helper, an in-process server | Inherited `DATABASE_URL` etc. | Config resolves roots | Refused when a root is in the live folder | Consistent roots start | Supported Normal Scenario | INC-2 | REQ-002, 008; AC-002, 003 |
| SCN-003 | Operational | Test file | Start a built test server | `startBuiltTestServer` | Options may name roots | Helper checks, then spawns | Refused early | — | Supported Normal Scenario | F-05 | REQ-003; AC-004 |
| SCN-004 | Operational | Engineer agent | Run an isolated desktop app | isolated-app tool / Electron e2e launch | Shell carries live variables; maybe a scratch HOME | Launcher builds env and args; app applies the e2e profile | Clean main env; no OS secret store; real data protected | — | Supported Normal Scenario | INC-3 | REQ-004…008; AC-005…008 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for Product design fields.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Requirement | Scope | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Security | The refusal message names the setting and the path but never prints a secret value | All guards | Review of the messages in tests |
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
| ASM-001 | No supported launcher runs a server with its data directory outside `<account home>/.autobyteus` and its database inside it | Otherwise REQ-002 would refuse a real setup | F-02 (desktop), Docker docs, F-04/F-05 (tests) | Checked |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where does the "refuse the live data" guard live? | INC-2 was a hand run that no helper sees | (a) only in helpers; (b) in the server's own configuration, plus the shared helper | (b): one place covers helpers, 94 spawning test files and probes, in-process servers and hand runs; the rule only refuses a mismatch (data directory outside, a root inside the live folder), which no supported launcher produces (ASM-001). The helper keeps an early check for a clear error. | Solution Designer | Decided |
| DEC-002 | Allowlist or class removal outside the allowlisted folders? | E2E, real-release and release files read more knobs than unit ones | (a) the unit allowlist; (b) remove the classes that reach data or settings, keep the knobs a person passes in on purpose | (b), revised in SR-002 after ARCH-REV-001 AR-001: every `AUTOBYTEUS_*` is removed except named test knobs, found by auditing every covered folder and test-support, including knobs read through a constant (`LIVE_STRICT_GATE`). A denylist would miss future data settings; the unit allowlist would break live and gated runs. New caller knobs use the kept prefixes or join the list, as the unit allowlist already asks. | Solution Designer | Decided |
| DEC-006 | The OS has no account record for the user (a container user without a passwd entry: `os.userInfo()` throws) | The server must still start in such containers | Refuse to start; skip the check; use `HOME` | Use `HOME`'s folder as the account home in that case: an explicit rule with its own result, still protecting the only home that exists; never a crash on startup. | Solution Designer | Decided |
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

## Architecture Phase Input

- Owners to decide: the single definition of "live-data variable classes" shared by the vitest setup, test-support and the isolated launcher; the server-side root check owner (AppConfig initialization); where the keychain switch is applied (the app's e2e profile vs the launcher's arguments).
- Constraints: production startup unchanged for consistent roots; no TESTING.md edit; tests with synthesized paths only.
- Facts to verify: every root AppConfig writes (database, memory, logs, downloads, temp workspace, …); that the in-process e2e suites set their roots before AppConfig initializes.

## Readiness Check

- Content ready for approval: `Yes`. Approved within the direction (SR-001), user informed.
- Approved basis ready for design: `Yes`.
