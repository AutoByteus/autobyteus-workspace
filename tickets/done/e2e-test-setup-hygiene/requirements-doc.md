# E2E tests stay on this computer and describe an ordinary one

## Document Status

- Status: **Approved** (SR-001, 2026-12-22) by the Solution Designer, within the direction of Task autobyteus-151. The user was told the plan in plain words and approved it (investigation-notes.md, "Clarifications"). The Project Task Manager added the two failing suites (REQ-006, REQ-007).
- Task **autobyteus-151** of umbrella Task autobyteus-98. Base origin/personal `85b4d80282`.
- Evidence: investigation-notes.md E1–E18. SR-003 (ARCH-REV-001) adds detail to AC-003 and AC-005; no requirement changes.

## Problem And Desired Outcome

- **The problem:** the e2e suites' stand-ins for the internet pass every request they do not answer to the real internet. Nobody sees it. A suite can be slow, fail or pass because of a real website, and on an AutoByteus image host the tests also downloaded real agent runtimes. The setup that would prevent this, and the setup that opens a node's own vault, is repeated per suite. Two suites fail on `personal` because their setup is out of date.
- **Desired:** an ordinary e2e run reaches no host outside this computer. A request that tries fails, names the host and fails the test file. Every test process describes an ordinary user's computer, whatever computer runs it. The vault setup is stated once. The two suites pass.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test run · Changed | A person or agent runs e2e suites without a live gate | Unanswered requests reach real hosts silently (E1, E3) | The request fails and names the host; the file fails too, even when product code caught the error | Task A |
| UC-002 | Test run · Changed | The same on an AutoByteus image host | In-process servers act as image nodes: they read npm and install runtimes; two in-process suites and one built-server suite fail (E3, E4) | The suites pass and nothing goes outside | Task A; "touched suites green on this image host" |
| UC-003 | Test run · Preserved | A live suite with its gate | Reaches its provider | Unchanged | Task: no test weakened |
| UC-004 | Test upkeep · Changed | Someone writes a suite that needs the node's own vault | Copies five lines and a teardown (E8) | One call opens it, one closes it | Task C |
| UC-005 | Test run · Changed | `standalone-error-termination-lifecycle`, `model-metadata-provenance-graphql` | Fail on `personal` on every host (E10, E11) | Pass with the same assertions | Project Task Manager, 2026-12-22 |

## Scope Guardrail (Mandatory)

### In Scope

- The server package's shared test setup (`vitest.config.ts`, `tests/setup/`), one helper in `tests/helpers/`, `tests/e2e/helpers/test-keyrings.ts`, the credential attachment's loopback check in `test-support/`.
- The suites that repeat what the shared setup now does, the one suite that needs the preload, the two suites that must state an outside host, the two failing suites.

### Out Of Scope

- Production code. Assertions, cases, time limits.
- Requests made by programs a test starts (built servers, runtime CLIs), and requests that do not use `fetch`. FU-003 covers built servers on an image host.
- Unit and integration tests' requests: the Task is about e2e.
- Rule files. A proposed TESTING.md text goes to the Project Task Manager.
- The three AGY suites with outdated Team and Org expectations (already recorded, E9).

### Preserved Behavior Boundary

- Live suites, and what every assertion checks.

### Review Authority

- Standing user rule: architecture review, then code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | In an e2e test process without a live gate, a `fetch` to a host that is not this computer fails before anything is sent. Its error names the host, without the query. This holds for the "real fetch" a suite's stand-in keeps, with no code in the suite. | Task A |
| REQ-002 | UC-001 | Each refused request also fails the test file at its end, with the list of requests. | Task A ("silently") |
| REQ-003 | UC-003 | A run with a live gate is not guarded. Gates of suites whose provider is scripted on this computer stay guarded. | Task: nothing weakened |
| REQ-004 | UC-002 | Every server test process sees a computer without the AutoByteus image marker, through one shared setup. The suites' own pins and their helper go. A suite can give the same to a server process it starts. | Task A, B |
| REQ-005 | UC-004 | One e2e helper opens the node's own vault as server startup does and returns its close. The seven suites that repeat it use it, before their server starts. | Task C |
| REQ-006 | UC-005 | `standalone-error-termination-lifecycle` passes with unchanged assertions. | Project Task Manager |
| REQ-007 | UC-005 | `model-metadata-provenance-graphql` passes with unchanged assertions. | Project Task Manager |
| REQ-008 | all | No production file changes; no assertion, case or time limit changes. | Task |

## Acceptance Criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | `tests/unit/setup/outside-request-guard.test.ts` passes. With the Grok answer removed from `installVendorSourceStub` (not committed), `agent-runtimes-graphql` fails and its file error names `https://x.ai/cli/unified/latest`. |
| AC-002 | REQ-001–004 | All e2e files, without gates, on this image host: no file reports a refused request, and no file fails that passes on base. |
| AC-003 | REQ-003 | `isLiveRun` cases in the unit test. Every `RUN_*` gate under `tests/e2e` is classified, and every scripted one is listed (evidence/SD-04). `claude-keyed-session-restore` passes with `RUN_CLAUDE_RESTORE_LOOPBACK=1`; the scripted AGY suites give the base result with `RUN_AGY_FAILURE_E2E=1` (only the three recorded suites fail, E9). |
| AC-004 | REQ-004 | On this image host `agent-runtimes-graphql` 15/15, `agent-runtimes-running-agents` 4/4, `runtime-account-switch-restart-built-server` 1/1. `git grep user-install-node-facts` finds nothing outside `tickets/`. |
| AC-005 | REQ-005 | `git grep -l "SecretVaultRuntime().initialize" -- autobyteus-server-ts/tests/e2e` lists the helper once and none of the seven suites; `openFixtureKeyrings` opens the vault through `openOwnVault`; each suite passes (the gated ones with their scripted gate). |
| AC-006 | REQ-006, REQ-007 | Both suites pass: 2/2 and 3/3. |
| AC-007 | REQ-008 | `git diff` shows no `src/` file and no changed `expect`. `pnpm typecheck` passes at the baseline. `pnpm test:unit` fails only what base fails here (E13). |
