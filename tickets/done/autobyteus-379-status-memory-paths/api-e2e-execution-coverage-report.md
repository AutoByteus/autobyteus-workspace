# API/E2E Execution Coverage Report — autobyteus-379

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, implementation engineer's handoff (SR-001, IR-001). SR-002 (one beta release) arrived during
  execution and changes nothing here.
- Prior round reviewed: `None`
- Base merged since the prior round: `No` (0 behind `origin/personal` at `ab1bd81e79`)
- Deviations from the investigation's plan, and why: `None`
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-379-status-memory-paths/tickets/in-progress/autobyteus-379-status-memory-paths/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | Built at `aedbd7df02`; HEAD later `f0cb191bd4` (documents only); plus the DSR-E2E-012 case | Darwin 25.6.0 arm64 | Node v22.23.1, pnpm 10.28.2; server `dist/app.js` built in this worktree | `env -i` with PATH, empty HOME, TMPDIR; own data root and database per run; scripted LM Studio, Codex app server and AGY CLI stand-ins; no credentials |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-003 to AC-007 | Server unit and architecture groups | IMP-05 | — | `Pass` | See IMP-05 | — | `Reused`: 195 files, 1576 tests at `8a1c74a92a`; since then only a test rename and documents |
| API-002 | AC-005, AC-007 passing through | Delegated-copy E2E | IMP-09 | — | `Pass` | See IMP-09 | — | `Reused`: 20/20 at `8a1c74a92a` |
| API-003 | — | Gates, typechecks, cycles, web and script tests | IMP-06, 07, 08, 10, 13 to 18 | — | `Pass` | See those IDs | — | `Reused`: each file has a header and a passing end line; the code they cover has not changed |
| API-004 | — | Server build | `pnpm -C autobyteus-server-ts build` | ENV-1 | `Pass` | `API-04-server-build.log` | `Sanitized built-module/bootstrap smoke passed`, `exit 0` | |
| API-005 | UC-001 passing through | Search-hit tests outside IMP-05 | vitest on four files | ENV-1 | `Pass` | `API-05-search-hit-tests.log` | `Tests  42 passed (42)` | They build the changed owner or render this tool |
| DSR-E2E-001..011 | AC-001, AC-002, AC-006, AC-007; UC-001 to UC-004 | Built server, native and MCP delegators | The whole suite file (command in the log header) | ENV-1 | `Pass` | `DSR-E2E-built-server-suite.log`, `DSR-E2E-status-answers.json` | `(12 tests) 153083ms`, `Tests  12 passed (12)`; in the JSON, the paths in each answer | 002: same answer stopped and after a restart, no trace written, nothing started. 009: the description over MCP |
| DSR-E2E-012 | AC-001, AC-002 (stopped); REQ-001, REQ-003; UC-002, UC-003 | Built server, imported package with team-local members | Same run; also alone, and against a deliberately broken build | ENV-1 | `Pass` | `DSR-E2E-built-server-suite.log`, `DSR-E2E-status-answers.json`, `DSR-E2E-012-broken-build.log` | `✓ DSR-E2E-012`; in the JSON `team-local-agent%3Adsr-local-crew-`; in the broken run the `-` lines for `episodic_catalog` and `semantic_memory_folder` | New. The expected paths come from the app's definition list and equal what each member's system instructions named; each journal is the member's own run and its catalog lists it |
| API-006 | — | After the test change | `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:test-catalog` | ENV-1 | `Pass` | `API-06-typecheck-catalog.log` | `production errors: 0; test-file errors: 711 in 242 files (baseline 711 in 242 files)`; `check:test-catalog: 3826 test files in 83 groups, 775 folder lines; OK` | `scripts/check_secrets.sh` runs after the commit; its result is in the handoff |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | `Yes` | API-001, DSR-E2E-001..011, DSR-E2E-012 | `Proven` | |
| AC-002 | `Yes` | DSR-E2E-002, 003, 010, 012 | `Proven` | |
| AC-003 | `Yes` | API-001 | `Proven` | Approved proof is unit |
| AC-004 | `Yes` | API-001 | `Proven` | Approved proof is unit. I found no ordinary way in the product to make a delegated run in an application's home (investigation, X-APPHOME) |
| AC-005 | `Yes` | API-001, API-002 | `Proven` | |
| AC-006 | `No` | API-001, DSR-E2E-001, 009 | `Proven` | |
| AC-007 | `Yes` | API-001, DSR-E2E-001..010 | `Proven` | `reason` on the built server; `waiting_for_user` beside the paths by unit |
| AC-008 | `No` | — | `Not Proven` | Delivery's criterion: one beta release after the merge. Nothing to test before it |

## Validation Confidence Scorecard (Mandatory)

Broader validation did not run, so the final scores repeat the scores after the repository cases.

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 98% | 98% | All cases | AC-003 and AC-004 are unit proof, as approved | — |
| Changed-boundary execution directness | 98% | 98% | DSR-E2E suite on the built server | — | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | DSR-E2E suite | Models and worker CLIs are scripted; where a run keeps memory does not depend on them | Real runtimes |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | DSR-E2E-012 (installed package, team-local IDs) | macOS only; memory as old installs left it is covered by unit (missing places) | Linux, Windows |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | DSR-E2E-002 to 011, API-001 | FU-001 (older problem): a failed turn on an external runtime writes no journal, so that path is left out | FU-001 |
| User-surface, browser, and desktop-shell confidence | `N/A` | `N/A` | No user interface changes; the surface is an agent tool, proven natively and over MCP | — | — |
| Durable regression coverage quality and relevance | 98% | 98% | DSR-E2E-012 fails on the silent defect it guards against; existing cases assert exact answers | — | — |

- Overall post-repository confidence: 96%
- Overall final confidence: 96%
- Calculation method: simple average of the six applicable categories (579 / 6)
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none material

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`
- Execution mode: `None`
- Confidence gap or residual risk it addresses: none material. The change is the server's answer to one agent tool; no
  criterion depends on how a real model uses the paths, and no user interface or stored data changes.
- Browser validation needed: no; no web code changed.
- The cases that already exercise the real changed boundary: DSR-E2E-001 to 012 (the built server, through the tool,
  natively and over MCP).

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: none
- Upstream recipient notified: none

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/delegated-agent-status-built-server.e2e.test.ts` | `Updated` (case added) | DSR-E2E-012 | — |

- Attached for proportional test-code review: `Not Applicable`
- Removed paths: none

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider of the native runtime | Test-owned LM Studio stand-in | Deterministic tool calls, no cost | Model behaviour not proven (not required) |
| Codex app server, AGY CLI | Repository fixtures | Same | Same |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| One built file changed on purpose for the broken-build run | `Yes` | Restored from a copy | `cmp` identical; the whole suite then passed on it |
| Suite data roots, server and worker processes, empty HOME folders | `Yes` | Removed by the suite and by me | No process or folder of my runs left |
| `dist/` of `autobyteus-application-sdk-contracts` and `autobyteus-application-backend-sdk` (made by my server build) | `Yes` | Removed | Gone |
| `autobyteus-server-ts/dist` (was there before my build, then rebuilt) | `No` | Left in place | Ignored build output |
| My logs and receipts in `/tmp` | `Yes` | Removed after the evidence was saved | Gone; the implementer's `/tmp` files are left |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: AC-008 (Delivery's, after the merge)
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: recorded in the handoff message
- Notes: **one beta release is required** (REQ-006, AC-008, DEC-006, SR-002). "No release" in the implementation
  handoff is out of date.
