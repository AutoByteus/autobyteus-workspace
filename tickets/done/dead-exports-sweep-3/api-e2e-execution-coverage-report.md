# API/E2E Execution Coverage Report · autobyteus-150 (Task 98 Round 34) `dead-exports-sweep-3`

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1; code review CRR-002 Pass
- Prior round reviewed: N/A
- Base merged since the prior round: N/A (first round). `origin/personal` `9e5503e2d7` differs from the merged base only under `tickets/`; not merged (API-05)
- Deviations from the investigation's plan: (1) API-01 ran before the planned-case table was written and before the progress log existed; its two log rows carry the run times. The group pick was written before any execution. (2) API-06 (repository gates on the evidence commit) added. (3) The scripted-AGY e2e and unit cases ran after API-01, so the post-repository scores below are what the repository cases alone support.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3/tickets/in-progress/dead-exports-sweep-3/evidence/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Reviewed` (architecture review and code review, by the user's standing rule)
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route` (API/E2E changed no durable test)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime / Build | Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `c7bf5cc295` (source and tests as `c43540ed21`) | Linux aarch64 | Node 22.23.5; built server `dist/app.js`, byte-identical to a fresh compile of HEAD | `unshare -Urn` (loopback only), `env -i`, scratch HOME/TMPDIR, uid 0; synthetic definitions; no vault, no provider |
| ENV-2 | base control: `dist` with the 25 changed files compiled from `08e2a74b86` | as ENV-1 | bind-mounted over `dist` inside a private mount namespace | same data paths as ENV-1 |
| ENV-3 | control mutant: candidate `dist` without the `team.md` guard read | as ENV-2 | as ENV-2 | same |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-IMP-20 | UC-001; AC-001 | greps, scans, flag tool | IMP-20 | | `Pass` | | | Reused: source unchanged since `c43540ed21` (`git diff --name-only c43540ed21 HEAD -- . ':!tickets'` is empty, API-05); log shows `round-2 grep problems: 0` |
| REU-IMP-21 | UC-002; AC-002, REQ-002 | emitted JavaScript | IMP-21 | | `Pass` | | | Reused: same source. My own compile agrees on the count (6 of 25 identical) |
| REU-IMP-22 | UC-001; AC-001, REQ-003 | module cycles | IMP-22 | | `Pass` | | | Reused: same source; run again in API-06 |
| REU-IMP-23 | UC-002; AC-003 | server typecheck | IMP-23 | | `Pass` | | | Reused: same source and tests |
| REU-IMP-24 | AC-003, REQ-003 | unused names | IMP-24 | | `Pass` | | | Reused: same source |
| REU-IMP-25 | AC-003 | server build and smoke | IMP-25 | | `Pass` | | | Reused: same source; `dist` checked (API-01 build check) |
| REU-IMP-26 | UC-002, UC-003; AC-003, AC-004 | 87 suites | IMP-26 | | `Pass` within AC-003 | | | Reused: same source and tests. `79 passed`, `7 skipped`, 1 file failed: E-002/E-004 only, the root-only failure AC-003 names |
| REU-IMP-27 | UC-002 | 8 more suites through helpers | IMP-27 | | `Pass` | | | Reused: same; `Tests 63 passed (63)` |
| REU-IMP-29 | UC-002 | conversation order | IMP-29 | | `Pass` | | | Reused: same; `Tests 85 passed (85)` |
| REU-IMP-30 | AC-003 | web typecheck | IMP-30 | | `Pass` | | | Reused: same |
| REU-IMP-28, 31, 33 | every ticket | `others` specs, guards | IMP-28, IMP-31, IMP-33 | | `Pass` apart from NAS-86 (also on the base, IMP-28 control) | | | Reused: same commit |
| REU-IMP-10, 13, 14 | every ticket | native-input harness, scripts, core | IMP-10, IMP-13, IMP-14 | | IMP-10 fails to load (predates, FU-912-06); 13, 14 `Pass` | | | Reused: the change and the merged base touch none of `test-support/`, `scripts/`, `autobyteus-ts` |
| REU-IMP-32 | UC-003; AC-004 | the new case fails without the read | IMP-32 | | `Pass` | | | Reused: same commit |
| API-01 | UC-002, UC-003; AC-002, AC-004; REQ-002, REQ-004 | built server, GraphQL, before and after | `API-01-run.sh candidate`, `base`, `mutant`: application package import; list and read shared, team-local, application-owned and Org-owned definitions and their endpoint catalogs; save an agent inside a team with `team.md` readable, malformed, a folder, absent, restored; other saves and deletes; Reload; GitHub skill source add, update, conflicts, local source add | ENV-1, 2, 3 | `Pass` | `API-01-results.log`, `API-01-out-candidate.json`, `API-01-out-base.json`, `API-01-probe.mjs`, `API-01-github-preload.mjs`, `API-01-run.sh` | `candidate vs base: differing result fields = 0`; `candidate  malformed    saved ... 2`; `candidate  unreadable ... EISDIR ... False`; mutant: `1` warning and `agent.md-changed True` | The mutant shows the journey detects the loss of the kept read |
| API-02 | UC-002; AC-003 | unit: member resolution, launch scope, Org definitions | `vitest run tests/unit/agent-memory/memory-group-members.test.ts tests/unit/application-platform/application-launch-team-scope-projection.test.ts tests/unit/agent-org-definition` | ENV-1 | `Pass` | `API-02-extra-unit.log` | `Test Files  3 passed (3)`, `Tests  12 passed (12)` | Not in the implementer's lists |
| API-03 | UC-002 | built server, scripted AGY: a running Org follows definition edits | `RUN_AGY_FAILURE_E2E=1 … vitest run tests/e2e/agent-org-runs/org-follows-definition.e2e.test.ts` | ENV-1 | `Pass` | `API-03-org-follows-definition.log` | `Tests  6 passed (6)` | Not run by the implementer |
| API-04 | UC-002 | server boundary, scripted AGY, controlled GitHub: source import and update reach running agents | `RUN_AGY_FAILURE_E2E=1 … vitest run tests/e2e/runtime/antigravity-runtime/agy-skill-update-notice-roots.e2e.test.ts` | ENV-1 | `Pass` | `API-04-skill-update-notice-roots.log`, `API-04-receipt.json` | `SUN-E2E-003`; `Tests  3 passed (3)` | Not run by the implementer |
| API-05 | UC-001 | incoming base | fetch; diff and `git grep` of the removed names | worktree | `Pass` | `API-05-removed-names.log` | `outside tickets/: 0`; HEAD: 0 hits for the removed names (`normalizedLocalAgentId` 2, the local constant AC-001 expects) | |
| API-06 | AC-001, REQ-003; every ticket | gates on the evidence commit `4d0913215e` | `check:module-cycles --ticket`, `check:test-catalog`, licensing, hygiene, secrets | ENV-1 | `Pass` | `API-06-gates.log` | pairs `76`/`220`/`254`, `review: no finding`, `secret gate: PASS` | The first secret-gate attempt stopped because gitleaks was not on my PATH; rerun in the same log |
| API-07 | UC-002; AC-002, REQ-002 | built server: broken `agent.md` and `team.md` files as the product reports them (the parse errors lost a field) | `API-07-probe-broken.mjs` on the candidate and base builds: a broken shared agent, a broken team-local agent, a broken Team | ENV-1, 2 | `Pass` | `API-07-broken-definitions.log`, `API-07-probe-broken.mjs` | `candidate == base ...: True`; each reason and `definitionPath` names the file | Found while reviewing API-01's coverage: it had no broken `agent.md` |

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result | User-Only Or Accepted Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-IMP-20, REU-IMP-22, API-05, API-06 | `Proven` | |
| AC-002 | Yes | REU-IMP-21 (count confirmed by my compile, API-01 build check); API-01 and API-07 show the same results from both builds | `Proven` | |
| AC-003 | Yes | REU-IMP-23, 24, 25, 26, 27, 30; API-02 | `Proven` | |
| AC-004 | Yes | REU-IMP-26 (new case), REU-IMP-32, API-01 (readable, malformed and unreadable, before and after, on the built server) | `Proven` | |

## Validation Confidence Scorecard

| Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | REU-IMP-20 to 32, API-01, API-05, API-07 | the live-gated changed test file was not executed | a live run with repository access |
| Changed-boundary execution directness | 92% | 97% | API-01 and API-07 drive the changed runtime paths through the built server | type-only changes have nothing to execute | nothing material |
| Cross-boundary integration realism and mock gap | 92% | 96% | API-01, API-03, API-04 | GitHub and the AGY CLI are emulated; this change alters neither request nor input | real GitHub |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | ENV-1 to 3; build identity checked | Linux only; uid 0 | none needed: no platform code |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 96% | four broken or restored `team.md` states, conflicts at add and update, invalid repository, refusals, failed update keeps the old generation | no restart case: no startup or storage change | none needed |
| User-surface, browser, and desktop-shell | N/A | N/A | no web or desktop source changes (IMP-30, IMP-31) | | |
| Durable regression coverage quality and relevance | 95% | 95% | the REQ-004 case, sensitive to the lost read (IMP-32); changed tests check what production reads | the two-warning count of a malformed `team.md` has no durable case (unchanged behaviour) | none needed |

- Overall post-repository confidence: 93%
- Overall final confidence: **96%**
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below 90%: `No`
- Default 95% target met: `Yes`
- Confidence-limiting residual risks: none material

## Broader Validation Decision

- Decision: `Required`, executed (API-01)
- Execution mode: `Live API` on the built server
- Gap addressed: AC-004's readable and malformed states "before and after" rested on a probe that was not kept, and the suites run the GraphQL schema in process, not the built server
- Browser validation: not needed; no web, desktop or contract change

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility: `No`
- Compatibility-only or legacy behaviour observed: `No`
- Durable coverage added or kept only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Added, updated or removed by API/E2E this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| GitHub HTTP (REST metadata, head read, archive) | `fetch` preload (API-01); the tests' own stubs (API-04) | deterministic, no network | real GitHub not exercised; unchanged by this ticket |
| AGY CLI | `tests/fixtures/agy-failure-cli.mjs` (API-03, API-04) | no model calls | provider behaviour not exercised; unchanged |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup | Result |
| --- | --- | --- | --- |
| API-01 and API-07 probes, preload, runner | Yes | copies kept in `evidence/`; scratch `/tmp/api150` deleted | done |
| Base and mutant builds, `autobyteus-server-ts/tests/.tmp/api150-build` | Yes | deleted | done; `dist` and tracked sources unchanged |
| Test server runtime `tests/.tmp/api150-run`, mount and network namespaces | Yes | removed by the probe; namespaces ended with their processes | no process or mount left |
| The running application server (port 8000) and `tests/.tmp/server-data` | No | not touched | |

## Latest Authoritative Result

- Result: **`Pass`**
- Criteria not proven, user-only parts, or accepted unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient: `/delivery_engineer`
- Notes: no new follow-up. FU-001 to FU-006 stand (`follow-ups.md`; FU-006 is a question for the user). If `origin/personal` moves before the merge, search the incoming commits for the removed names and compare the typecheck baseline of that day. The untracked `dist/` folders are not to be committed. No release, version or tag.
