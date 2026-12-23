# API/E2E Coverage Investigation · autobyteus-151 `e2e-test-setup-hygiene`

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001; SR-003 detail to AC-003 and AC-005)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts: [solution-handoff.md](solution-handoff.md), [follow-ups.md](follow-ups.md), `evidence/SD-*`, `evidence/AR-*`
- Design Review Report: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md); revision record [implementation-revision-record.md](implementation-revision-record.md)
- Code Review Report: [code-review-report.md](code-review-report.md) (CRR-001 Pass); [code-review-revision-record.md](code-review-revision-record.md)
- Delivery Revision Record / IDs: N/A
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md), current `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review CRR-001 Pass, 2026-12-23
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Test code only. An e2e run without a live gate refuses a `fetch` to any host but this computer and fails the file
(REQ-001, REQ-002); live runs are not guarded (REQ-003); every server test process sees an ordinary computer, not an
AutoByteus image (REQ-004); one helper opens the node's own vault (REQ-005); two red suites pass with the same
assertions (REQ-006, REQ-007); no production file and no assertion changes (REQ-008). Programs a test starts and
requests that do not use `fetch` are out of scope (requirements, "Out Of Scope"; FU-003).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-005.
- Real-use scenarios, each with its trigger: a developer or agent runs e2e suites with `env -i … vitest run` without a
  gate, on this AutoByteus image host (UC-001, UC-002); runs them with a live gate (UC-003); runs a suite that opens
  the node's own vault (UC-004); runs the two repaired suites (UC-005).
- Scenarios that fit no listed use case: `None`.
- Not tested: a request made by a hand-written socket client on purpose to evade the guard; no real suite does it.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 unanswered request in an ungated e2e run | Changed | E1, E3 | prove refusal, file failure, and that nothing leaves |
| UC-002 the same on an image host | Changed | E3, E4 | prove on this image host, every file |
| UC-003 live run | Preserved | Task | prove the guard is off with a gate (not a real provider call) |
| UC-004 vault setup | Changed | E8 | the suites that use it pass |
| UC-005 two red suites | Changed | E10, E11 | they pass |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic (product) | No | no `src/` file | | | None |
| Shared test bootstrap (all server test files) | Yes | `vitest.config.ts`, `tests/setup/*`, guard helper | SD-03 (unit, e2e), IMP-05 (integration), IMP-04 | whole e2e on the committed code, per file | run it (API-01) |
| Outbound network of a test run | Yes | `globalThis.fetch` in e2e workers | unit test of the helper, IMP-06, SD-02 recorder at `fetch` level | anything that does not pass that `fetch`: other clients, child processes, built servers | observer below the process level (API-01, API-02) |
| Frontend, browser, desktop shell, mobile | No | | | | None |
| Process / lifecycle, persisted data, auth, workers | No | | | | None |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/.codex/worktrees/e2e-test-setup-hygiene`, branch `codex/e2e-test-setup-hygiene`
- Testing guideline: `TESTING.md`, `TEST-CATALOG.md`; `autobyteus-server-ts/AGENTS.md`
- Conflicting, missing or unclear instructions: none
- Changed build-input paths (TESTING.md "Fresh-start build"): `vitest.config.ts` is not in the list (`**/tsconfig*.json`, `package.json`, `scripts/**` are); `test-support/**` is not: `None`
- Secrets: none needed (no live suite run)

| Instruction / Configuration Path | Authority | Learned |
| --- | --- | --- |
| `TESTING.md` | project | `env -i`, scratch HOME, one heavy run at a time, 2 workers, one run per case |
| design-spec "Guidance For Implementation" | design | the e2e command; scripted gates |

| Component | Working Directory | Start | Notes | Readiness | Stop |
| --- | --- | --- | --- | --- | --- |
| Vitest e2e run | `autobyteus-server-ts` | `/tmp/api151/watched.sh` | built server `dist/` is newer than every source file | observer `ready` row | ends with the run |
| Outbound observer | scratch | started by `watched.sh` inside the namespaces | dummy default route and DNS sink; records name lookups, TCP SYN and UDP with the sending process; checked against `fetch`, `http.get`, a socket to an IP literal and `lvh.me` before use | `observer-ready` | killed at the end |

| Data / Fixture Need | Mechanism | Safety | Cleanup |
| --- | --- | --- | --- |
| everything | the suites' own fixtures and temp roots | no real network exists in the namespace; the running node and its data are not used | scratch removed at the end |

## Existing Durable Coverage Inventory

| Path / Test | Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/setup/outside-request-guard.test.ts` (new) | guard rule, gate rule, no image marker | AC-001, AC-003 | Still Valid | IMP-04, SD-03 | reuse |
| the changed e2e suites (setup only) | unchanged assertions | AC-002, AC-004 to AC-006 | Still Valid | SD-03, SD-04 | run in API-01 |
| every other e2e file | unchanged | AC-002 | Still Valid | SD-03 | run in API-01 |
| integration files | unchanged | REQ-004 | Still Valid | IMP-05 (1 known red, FU-009) | reuse |
| `tests/helpers/user-install-node-facts.ts` (removed) | replaced by the shared setup | REQ-004 | Stale / Remove (done by implementation) | IMP-02 grep | none |

## Durable Coverage To Add / Update / Remove

None by API/E2E. The guard has its unit test; the file-failing behaviour in a real suite was proven by IMP-06. A
durable test of the guard's limits would assert what the design leaves open on purpose.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| live suites with a real provider (UC-003) | need the test vault, logins and real services; the change to them is only that the guard is not installed, which API-02 and the unit cases show | low | No | none |
| `github-credential-proxy-runtime-shells` | test vault and real GitHub; its vault lines are the ones two other suites run | low | No | none |
| `grok-build-real-versions` | downloads real CLIs; only a comment changed | none | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-resident durable coverage added, updated or removed: `No`
- Reroute required before execution: `No`

## Independent Group Pick

Written 2026-12-23T02:40Z from requirements-doc.md, design-spec.md, the diff `5167648835..3a4c4fe40c` and
TEST-CATALOG.md, **before** reading the implementation handoff's Test Impact Plan. S = `autobyteus-server-ts`.

| Reach | Why |
| --- | --- |
| **Every server test file** (all server folders of every group: unit 1183, e2e 381, integration 124, app-data-migrations 83, agent-work-journal 21, architecture 17) | `S/vitest.config.ts` gains two setup files. `user-install-node.mjs` patches `fs.existsSync` before every file; `outside-requests.ts` replaces `fetch` in e2e files |
| Vault suites: `node-access`/secrets, `llm-providers`, `agent-runs`, `antigravity-runtime`, `autobyteus-runtime`, `extensions` (GitHub integration), `mcp-and-tool-lists`, credential proxy | `test-keyrings.ts` now opens the vault for seven suites, some before the server start |
| `runtime-management`, `updates`, `settings` | their own node-fact pins are deleted and replaced by the shared setup |
| Consumers of `test-support/node-access/owner-credential-attachment.mjs` outside the server tests: `autobyteus-web/tests/e2e` probes (`probe-node-access.mjs`), `test-support/live-e2e` | its two loopback checks now call the exported `isLoopbackHost` |
| `others` | every ticket |

No product source changes, so no product behaviour, web source or contract is reached.

## Planned Cases

Written 2026-12-23T02:42Z, before any execution of mine. The union with the handoff's plan: every server test file, and
`others`. Results already recorded are reused where their evidence can be judged; I add what nobody has measured: a
whole e2e run on the committed code, and what actually leaves the computer during it.

| Case ID | Criteria | Boundary | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| REU-IMP-01, 02, 03, 04, 06 | AC-001, AC-004, AC-005, AC-007 | identity, gates, typecheck, `others`, planted failure | Reused | the implementation checks | ran on `3a4c4fe40c`; only ticket documents changed since |
| REU-IMP-05 | REQ-004 | every integration file | Reused | IMP-05 | same commit |
| REU-SD-03-unit | AC-007 | unit suite | Reused | SD-03 "Unit suite" | the unit files and shared setup are unchanged since that run (checked against SD-01 and SD-05) |
| REU-SD-04, AR-02 | AC-003, AC-005 | gate classification, scripted-gate suites, vault users | Reused | SD-04, AR-02 | the same setup and helper code |
| API-01 | AC-002, AC-004, AC-006; REQ-001, REQ-002 | every e2e file without gates, with every way out of the computer watched | Existing Test | `vitest run tests/e2e` in private namespaces, `observer.py` | SD-03's e2e result is totals from a trial before the commit, and was measured by the guard itself and a `fetch` recorder. Not proven: the committed code, file by file, and requests that do not pass `fetch` |
| API-02 | AC-001, AC-002, AC-003; REQ-001 to REQ-004 | the guard and the observer on each way out | Temporary Probe | a throw-away e2e file: global `fetch` (error caught), a stub's kept `fetch`, `undici` fetch, `http.get`, a child process; without and with a live gate | shows what the guard stops, what it does not, and that the observer sees it; not durable: it asserts the limits of the design |
| API-03 | AC-002 | any file that fails in API-01 | Existing Test | the same file with the base's setup and test files | "no file fails that passes on base" |
| API-04 | every ticket | repository gates on the evidence commit | Existing Test | hygiene, licensing, catalog, secrets | TESTING.md gates |
| API-05 (added after API-01) | AC-005 | the one vault suite nobody had run, `github-credential-proxy-runtime-shells` | Temporary Probe | its scripted gates and no test vault: setup and teardown run, cases skip at the token read | the design accepts typecheck plus two sibling suites; this adds direct proof of its changed lines |

- Test progress log needed: `Yes`
