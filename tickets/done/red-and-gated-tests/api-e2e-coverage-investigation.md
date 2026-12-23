# API/E2E Coverage Investigation · autobyteus-153 `red-and-gated-tests`

## Investigation Meta

- Upstream: [requirements-doc.md](requirements-doc.md) (Approved, SR-001), [design-spec.md](design-spec.md) (SR-003), [investigation-notes.md](investigation-notes.md), [solution-revision-record.md](solution-revision-record.md), [follow-ups.md](follow-ups.md), `evidence/SD-*`, `evidence/AR-*`
- Reviews: [design-review-report.md](design-review-report.md), [code-review-report.md](code-review-report.md) (CRR-002 Pass), [code-review-revision-record.md](code-review-revision-record.md)
- Implementation: [implementation-handoff.md](implementation-handoff.md), [implementation-revision-record.md](implementation-revision-record.md)
- API/E2E revision record: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Round 1; trigger: code review CRR-002 Pass, 2026-12-23
- Commit under test: head `e5f939be6b` (last code commit `0d37f9639f`; base `9705dc1c2d`)

## Current Basis

Test code and two module documents; no `src/` change. Tests that failed on `personal` are repaired at their own cause
(REQ-001 to REQ-004, REQ-009), a built server a suite starts is an ordinary computer's node and asks Prisma's version
service nothing (REQ-005, REQ-006), no assertion is weakened (REQ-008).

## Supported Scenarios And Real Usage

- Designer use cases: UC-001 to UC-007. Trigger of each: a person or agent runs tests, with or without a scripted gate,
  in this root container on an AutoByteus image host, using TESTING.md's commands (`TMPDIR` falls back to `/tmp`).
- Scenarios that fit no listed use case: none.

## Changed Surfaces

| Surface | Changed boundary | Repository evidence | Not exercised by it | Broader validation |
| --- | --- | --- | --- | --- |
| Product (`src/`) | none | | | none |
| Shared test infrastructure | two server starters, Antigravity fixture and harness, scripted `agy`, database reset | IMP-05 to IMP-14, SD-04 | the whole Antigravity-gated set on the final code; that set with `TMPDIR=/tmp` | run it (API-01) |
| Environment of started servers | `NODE_OPTIONS` preload, `CHECKPOINT_DISABLE` | SD-03, SD-04 runs 4, 8 | what a started server then is, seen directly | probe (API-03) |
| Web | one probe | SD-04 runs 9, 10 | | rerun (API-02) |

## Project Execution Discovery

- Worktree `/home/autobyteus/workspace/.codex/worktrees/red-and-gated-tests`, branch `codex/red-and-gated-tests`
- Guidelines: `TESTING.md`, `TEST-CATALOG.md`; `autobyteus-server-ts/AGENTS.md`; no conflict found
- Rules that shape the runs: `env -i` with a scratch HOME; one heavy run at a time; 2 workers
- Changed build-input paths (TESTING.md "Fresh-start build"): none
- Secrets: none needed; no live suite (no test vault is configured here)
- Built server: `dist/` is newer than every source file

| Component | Start | Readiness | Stop |
| --- | --- | --- | --- |
| Watched run | `/var/tmp/api153/watched.sh`: private user, network and mount namespaces, a private `/tmp`, a DNS sink and packet capture | `observer-ready`; checked with `fetch`, `http.get` and a socket to an IP literal | ends with the run |
| Ordinary user | `unshare -U --map-user=65534 --map-group=65534`: uid 65534 with no capability, so file permissions apply to it; no permission of the worktree is changed | `id -u` is 65534; writing into a mode-500 folder is refused | ends with the run |

## Existing Durable Coverage

| Path / Test | Validity | Action |
| --- | --- | --- |
| the 45 changed files | Still Valid (they are the change) | run through API-01, API-02 and the reused checks |
| every other suite behind the gates | Still Valid | run in API-01, API-02 |
| `node-access-boundaries` NAS-86, `test:native-input-history` | known red on base (autobyteus-910, autobyteus-827) | none |
| two E17 cases of `remove-built-in-project-task-manager-startup` | red as root, by DEC-004 | run as an ordinary user in API-05 |

## Durable Coverage To Add / Update / Remove

None: every changed behaviour already has a test that fails without the change.

## Not Tested

| Behaviour | Reason | Risk | Only The User Can Check? |
| --- | --- | --- | --- |
| live suites (UC-006) | need the test vault and real providers; out of scope | they now start ordinary nodes (design, Risks); runtime discovery checked in API-03R | No |
| a macOS developer computer | not available | host-dependent failures would show there first | No |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed: `Yes`. Durable coverage changed: `No`. Reroute before execution: `No`.

## Planned Cases

| Case ID | Criteria | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- |
| REU-IMP-02/09 | AC-007 | Reused | typechecks and gates | ran on the last code commit |
| REU-IMP-06 | AC-001 | Reused | `test:integration` | later commits touch only e2e files and the `computers` unit harness |
| REU-IMP-10, 14 | AC-004 | Reused | `computers`, `e2e-helpers`, architecture (server built) | ran on the final form of those files |
| REU-SD-04-6/8, IMP-05 | AC-005, AC-008 | Reused | built-server suites without a live gate; `busy-run-stop-now` 5 times | starters unchanged since; changed suites rerun in IMP-05 |
| API-05 | AC-004, REQ-004 | Existing Test | `computer-kept`, `computer-agent-kept`, `episodic-catalog`, `remove-built-in-project-task-manager-startup` and `registered-package-definition-edit` as a user that is not root | the design review ran them this way before three of the files and the `computers` harness changed; found while checking what I could reuse, 2026-12-23T13:59Z |
| API-01 | AC-002, AC-006 | Existing Test | every file behind `RUN_AGY_FAILURE_E2E`, plus the two timing gates, `TMPDIR=/tmp`, watched; two halves in turn | no recorded run of the set used `/tmp` or the final code |
| API-02 | AC-002, AC-003 | Existing Test | the other FU-008 suites with their gates; the token meter suite and the probe's default mode | AC-002's other gates on the final code |
| API-03 | AC-005, AC-006, REQ-005 | Temporary Probe | start a server through each starter on this image host, with the change and with base's starter | shows what the started server is and asks, not only that suites pass |
| API-03R | UC-006 | Temporary Probe | ask a started server, changed and base starter, which runtimes it finds | design Risks: live suites now take agent programs from `PATH`; added 2026-12-23 after API-03 |
| API-04 | all | Existing Test | repository gates on the evidence commit | TESTING.md gates |

- Test progress log: `Yes`

## Independent Group Pick

Written 2026-12-23T13:02Z from requirements-doc.md, design-spec.md, the diff `9705dc1c2d..e5f939be6b`, TEST-CATALOG.md and a search of
all tests for the changed names, **before** opening the implementation handoff. S = `autobyteus-server-ts`.

| Reach | Why |
| --- | --- |
| Every suite that starts a built server through `startBuiltTestServer` or `builtServerLaunchEnvironment` (132 files name a starter: migrations, app-pages, runtime-switch, node-access, tools, run-history, remote-collaboration, projects, llm-providers, restart-resume, orgs, run-events, memory-sync, credential proxy, computers, collaboration and more) | the started server now gets the ordinary-computer preload and `CHECKPOINT_DISABLE` |
| Every suite behind `RUN_AGY_FAILURE_E2E` | the scripted CLI, the AGY error fixture and the collaboration harness changed; AC-002 names them |
| The other scripted gates of FU-008 and the two timing gates | their suites changed (AC-002) |
| `computers` unit files | their shared harness changed |
| `build-release` (`server-package-contents`), `others` (`tests/architecture`, `tests/unit/e2e-helpers`, which read test sources) | changed file; edits under `tests/e2e` reach these readers |
| Server integration suite | AC-001 |
| `token-usage`: the transport suite and the web probe | changed (AC-003) |
| Every server test file | `prisma-global-setup.ts` sets one variable for the database reset |

Not reached: web source, product behaviour (no `src/` change). The web probes use neither starter.
