# API/E2E Execution Coverage Report · autobyteus-152 `dead-exports-sweep-4`

## Round

- Coverage investigation (the plan; it lists the upstream documents): [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: round 1; code review CRR-001 Pass
- Prior round reviewed: none
- Base merged since the prior round: `No` (first round). `origin/personal` is 2 commits past the merged base (`4e280e8809`, SDK release and one document, no file of this change); not merged here.
- Deviations from the investigation's plan, and why: API-03 also reads Org-owned definitions, package pictures and package removal, and API-05 also sends a padded `ref` and a padded launch setting. The first probe runs showed these changed files were not exercised.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4/tickets/in-progress/dead-exports-sweep-4/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Reviewed` (the review was required by the user's standing rule)
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `c40c68caa1` | Linux aarch64 (6.12.54-linuxkit) | Node v22.23.5, Vitest 4.1.12 | `env -i`, scratch HOME and TMPDIR, the worktree's test database |
| ENV-2 | `c40c68caa1` | same | same | uid 65534 (`unshare -U`), no capabilities; scripted AGY CLI |
| ENV-3 | `c40c68caa1` | same | built server from this head; its JavaScript equals a fresh compile of HEAD (2274 of 2274 files) | own data folder, free loopback port, a registered local package made by the probe |
| ENV-4 | `7c1708ef9f` | same | the same build with the 20 changed files compiled from the base, bind-mounted over `dist/` in a private mount namespace | as ENV-3; the run prints that the removed export is present |

## Cases

`git diff --name-only d90c7f040b..c40c68caa1 -- . ':!tickets'` is empty, so every reused run ran on the code validated here.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-IMP-01/05 | UC-001; AC-001 | source | Reused: IMP-01 (greps, unused-name scans), IMP-05 (`--noUnusedLocals`) | | `Pass` | | | code unchanged |
| REU-IMP-02 | UC-002 to UC-004; AC-002 | emitted JavaScript | Reused: IMP-02 | | `Pass` | | | code unchanged |
| REU-IMP-03/04/06/11/15 | AC-003 | cycles, typechecks, build, gates | Reused: IMP-03, 04, 06, 11, 15 | | `Pass` | | | code unchanged; API-06 reruns cycles and gates on the final commit |
| REU-IMP-07/08 | UC-002 to UC-004; AC-003 | 44 suites and the picked groups | Reused: IMP-07, IMP-08 | | `Pass` | | | code unchanged; its 4 root-skipped cases are API-01 |
| REU-IMP-09/10/12/13/14 | UC-002 | `others` | Reused: IMP-09, 10, 12, 13, 14 | | `Pass` | | | code unchanged |
| API-07 | UC-002; AC-003 | server composition and start | `vitest run tests/unit/compositions tests/unit/server-lifecycle tests/unit/startup/server-lifecycle tests/e2e/startup` | ENV-1 | `Pass` | `API-07-composition-and-startup.log` | `Test Files  22 passed (22)`, `Tests  76 passed (76)` | |
| API-01 | UC-002 to UC-004; AC-003 | the cases root skips | their 4 files as an ordinary user | ENV-2 | `Pass` | `API-01-root-skipped-cases-as-nobody.log` | `uid=65534(nobody)`; `Tests  53 passed (53)`, none skipped | |
| API-02 | UC-002, UC-003; AC-004 | do the head's tests still catch faults | `API-02-faults.py`: one fault at a time in the watcher or reloader, the head's test file, restore | ENV-1 | `Pass` | `API-02-deliberate-faults.log`, `API-02-faults.py` | M1 `1 failed`, M2 `7 failed`, M3 `1 failed` (the names SD-05 lists); M4 `14 passed \| 1 skipped`; R1 to R5 `1 failed` each; R6b `11 failed`; every block `source restored: True` | the skip is the root-only case (API-01). R6 written as a flipped `if` in the caller fails 10; written as the inverted folder check (R6b) it fails 11, as SD-05 records |
| API-03 | UC-002, UC-003; AC-002 | built server: definitions on disk, read over GraphQL, announced on `/ws/agent-package-definitions` | import a local package; edit, add, remove agents, Org-owned agent and team member, pictures, `org.md`; move the package folder away and back; edit again; manual reload; remove the package; edit once more | ENV-3, ENV-4 | `Pass` | `API-03-summary.txt`, `API-03-disk-changes.jsonl`, `API-03-probe.mjs`, `API-03-run-probe.sh` | head and base identical from line 2; `S2b` reads `Insider NEW.`; `S6` problems `SOURCE_UNAVAILABLE` with last good values kept; `S12` `lists=-`; `server log warnings []` | |
| API-04 | UC-004; AC-002 | built server: broken `org.md` and `org-config.json` listed with the reason | three `org.md` faults, an unknown config key, a padded member name, a config that is not JSON; fix; restart with a broken Org | ENV-3, ENV-4 | `Pass` | `API-04-05-summary.txt` (B1 to B7, R1), `API-04-05-broken-orgs-and-saves.jsonl` | `DEFINITION_CONTRACT_INVALID` with `org.md must start with '---'`, `missing its closing frontmatter delimiter`, `requires name`; head and base identical from line 2 | |
| API-05 | UC-004; AC-002 | built server: AgentOrg create, save, delete through GraphQL | valid create and save; refused creates and saves; saves of an Org whose files are broken; delete | ENV-3, ENV-4 | `Pass` | same files (U1, U2, C1 to C8) | C2 and C4 refused `DEFINITION_CONTRACT_INVALID` `org.md frontmatter requires name.` with `orgFilesUnchanged: True`; C3c (in the `.jsonl`) refused `DEFINITION_CONTRACT_INVALID` `defaultLaunchConfig.llmModelIdentifier must be a non-empty trimmed string.`; head and base identical | What gets which code, on both sides: content that fails the file check, `DEFINITION_CONTRACT_INVALID`; a save of an Org whose files are already broken, `DEFINITION_REVISION_CONFLICT` (U1, U2, C7; FU-005); a padded member name in a request is refused earlier by the service (C3, C5) |
| API-06 | all; AC-003 | cycle check and repository gates on the evidence commit | `pnpm check:module-cycles --ticket`; secrets, artifact hygiene, licensing, test catalog | ENV-1 | `Pass` | `API-06-cycles-and-gates.log` | `total pairs: depth 1 75; depth 2 217; depth 3 248`, `review: no finding`, `secret gate: PASS`, `3779 test files in 80 groups` | run on `4c51ad52e1` |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | `Yes` | REU-IMP-01/05 | `Proven` | |
| AC-002 | `Yes` | REU-IMP-02, API-03, API-04, API-05 | `Proven` | |
| AC-003 | `Yes` | REU-IMP-03/04/06/11/15, REU-IMP-07/08, API-01, API-07, API-06 | `Proven` | |
| AC-004 | `Yes` | API-02 | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 97% | REU rows, API-01 to 07 | AC-001 rests on the implementation's scans | nothing material |
| Changed-boundary execution directness | 90% | 97% | API-03 to 05 run the built code against the base | type-only removals have no runtime to run | nothing |
| Cross-boundary integration realism and mock gap | 90% | 96% | real files, OS events, GraphQL and the change feed | no web client attached | a web session, little gain: payloads equal the base's |
| Environment, configuration, identity, and fixture fidelity | 93% | 95% | ordinary-user run, built server, registered package | file events on Linux only | a macOS run |
| Failure, edge-case, lifecycle, and recovery evidence | 93% | 96% | broken files, missing folder and return, restart, removal, refused saves, faults | none material | |
| User-surface, browser, and desktop-shell confidence | `N/A` | `N/A` | no web or desktop code and no wire shape changes | | |
| Durable regression coverage quality and relevance | 94% | 94% | API-02: the changed tests catch the faults | no test asserts the client's code for a refused Org save (also true on the base) | a GraphQL case; goes well with FU-003 or FU-005 |

- Overall post-repository confidence: 92%
- Overall final confidence: 96%
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none material

## Broader Validation Decision (Mandatory)

- Decision: `Required`, executed
- Execution mode: `Live API` (built server, head against base)
- Confidence gap it addresses: the suites run the source or the head only; none compares what a client sees with the base, and none asserts the code of a refused Org save through GraphQL.
- Browser validation needed: no. No web code or wire shape changes, and the GraphQL answers and change announcements equal the base's.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`
- Added or updated paths attached for proportional test-code review: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| AGY CLI | the suites' scripted CLI (API-01) | no provider needed for this change | none for this change |
| OS watcher | the fake in the watcher unit test (API-02, M1 to M3) | existing test design | real events are covered by M4 and API-03 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| source faults (API-02) | `Yes` | restored after each | `git status` of the server package clean |
| base build and probe data under `autobyteus-server-ts/tests/.tmp/api152-*` | `Yes` | removed | only `server-data` (the suites') remains |
| built servers started by the probe | `Yes` | stopped by the probe | no process left |
| scratch `/var/tmp/api152` | `Yes` | scripts copied to `evidence/` | left in place |
| `autobyteus-server-ts/dist` | rebuilt from this head | kept (ignored build output) | |

The user's node and `/home/autobyteus/data` were not touched.

Not tested: the live GitHub import suite (needs GitHub; the change does not edit it); web and desktop.

## Preliminary Classification (On `Fail`)

None.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: follow-ups for the Solution Designer: FU-005 (new, not urgent) and a note widening FU-003 (a refused save leaves a staging folder too, and the web form is not how one gets there). Neither comes from this change.
