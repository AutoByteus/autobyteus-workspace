# API/E2E Execution Coverage Report · autobyteus-158 `refused-definition-saves`

## Round

- Coverage investigation (the plan; it lists the upstream documents): [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1; implementation handoff IR-001 (SR-001)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-05 is two cases (TDG-007, TDG-008) instead of one, so each criterion fails on the base for its own reason. API-01 gained two diagnostic parts (`feed`, `overlap`) to explain an observation; they are not cases and prove no criterion.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/refused-definition-saves/tickets/in-progress/refused-definition-saves/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

Linux aarch64 (kernel 6.12), Node v22.23.5, uid 0, `env -i` with a scratch `HOME` and `TMPDIR`. No provider or credential was used, and the user's node and data were never touched.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `ab10965e4e` (source last changed at `44b1a518ce`) | Linux aarch64 | built server (`dist`) on a loopback port with its own data folder and the real folder watcher | base control: the same `dist` with the three changed server files compiled from `1afe212b18`, bind-mounted in a private mount namespace |
| ENV-2 | `ab10965e4e` | Linux aarch64 | ENV-1 server + `nuxi dev` + headless Chromium 156 | owner credential attached as the desktop app does; 1440×900; English |
| ENV-3 | test `28436b3cc8`, source `ab10965e4e` | Linux aarch64 | vitest, in-process GraphQL schema over real definition files | no HTTP, no watcher: the case calls the full reload itself |
| ENV-4 | `dfa67d2668` | Linux aarch64 | repository gates and typechecks | — |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-001, 002, 004, 005, 006 | unit (writer, refusal, both services) | Reused: IMP-01, IMP-14, IMP-15 | — | Pass | — | — | Source and that test file are unchanged since the commits they ran on |
| REU-02 | UC-004 to UC-006 | server suites, harnesses, `others` | Reused: IMP-06 to IMP-11 | — | Pass | — | — | The code they exercise is unchanged since `38832d2c55` |
| API-01 | UC-001, UC-002 · AC-001 to AC-003 | built server: GraphQL, watcher, change feed | `run-probe.sh leftovers`: blank-name create and update, Org and Team, also a registered package's definition; 20 refused saves while a client re-reads; delete; `definitionProblems` and disk after each | ENV-1 | Pass | `API-01-leftovers-summary.log`, `API-01-leftovers-raw.log`, `API-01-change-feed.log`, `API-01-server-probe.mjs`, `API-01-run-probe.sh` | `== head: 30 checks held, 0 did not`; `== base: 8 checks held, 22 did not`, with `["agent-org.stage.PID.UUID"]` left on disk and listed | Meets the implementer's request for AC-003 |
| API-02 | UC-003, UC-004 · AC-004, AC-005 | built server: GraphQL | `run-probe.sh broken`: Org and Team × Markdown/config × broken/missing × saved at once/after the watcher reported; repair and save the same draft; repaired differently; package definitions | ENV-1 | Pass | `API-02-broken-summary.log`, `API-02-broken-raw.log` | `== head: 118 checks held, 0 did not`; `== base: 80 checks held, 38 did not` | Base answers `DEFINITION_REVISION_CONFLICT`, "does not exist" or raw `ENOENT`. Done for both kinds; one was asked for |
| API-03 | UC-004 to UC-006 · AC-005, AC-006 | built server: GraphQL, package files | `run-probe.sh passthrough`: create, valid update, stale and changed-on-disk conflicts, delete, package save, personal-only save while the file is broken | ENV-1 | Pass | `API-03-passthrough-summary.log`, `API-03-passthrough-raw.log` | `== head: 14 checks held, 0 did not` and `== base: 14 checks held, 0 did not`; outputs differ only in the `which code` line | Behaviour unchanged |
| API-04 | UC-003 | web Org and Team edit pages | `web-probe.mjs journey`: type in the form, break `org.md`/`team.md` (and, saving at once, the config), Save; read the message; wait for the list reload; repair; Save | ENV-2 | Pass | `API-04-web-journey.log`, `API-04-org-md-broken-refused.png`, `API-04-org-config-broken-refused.png`, `API-04-team-md-broken-refused.png`, `API-04-team-config-broken-refused.png`, `API-04-server-log-excerpt.log`, `API-04-web-probe.mjs` | 19 checks all `"ok":true`, e.g. `Org, file broken before Save: after the list reload the message and the draft are still there`; `toast closed after (ms)","value":3415` | Org: red banner above the form's buttons. Team: red toast that closes after 3 s (FU-003) |
| API-05 | AC-003, AC-004 | GraphQL contract (durable) | `vitest run tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts`; control `API-05-base-control.sh` | ENV-3 | Pass | `API-05-e2e-head.log`, `API-05-e2e-base-control.log`, `API-05-base-control.sh` | head `Tests  8 passed (8)`; base `Tests  2 failed \| 6 passed (8)`: two leftover stage folders (TDG-007), `expected 'DEFINITION_REVISION_CONFLICT' to be 'DEFINITION_CONTRACT_INVALID'` (TDG-008) | New cases TDG-007, TDG-008 |
| API-06 | all | gates on the committed head | both typechecks, `check:module-cycles --ticket`, `check:test-catalog`, `check_secrets.sh origin/personal..HEAD`, gitleaks on the ticket folder, artifact hygiene, licensing | ENV-4 | Pass | `API-06-gates.log`, `API-06-server-typecheck.log`, `API-06-web-typecheck.log` | `secret gate: PASS (no secrets found)`; `result: no new reciprocal folder pair (exit 0)`; `712 in 242 files (baseline 712 in 242 files)`; `84 in 34 files (baseline 84 in 34 files)` | The typechecks ran with the e2e file's content as committed. An application restart cut the first web typecheck; it was rerun in full |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-01, API-01, API-05 | Proven | — |
| AC-002 | Yes | REU-01, API-01, API-05 | Proven | — |
| AC-003 | Yes | API-01, API-05 | Proven | — |
| AC-004 | Yes | REU-01, API-02, API-04, API-05 | Proven | — |
| AC-005 | Yes | REU-01, API-02, API-03 | Proven | — |
| AC-006 | Yes | REU-01, REU-02, API-03 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

"Post-repository" counts REU-01, REU-02, API-05 and API-06 only.

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 100% | every criterion has direct proof; AC-003 on a running server (API-01) | none material | — |
| Changed-boundary execution directness | 90% | 95% | real server, watcher and filesystem (API-01, API-02) | one filesystem and OS | a run on macOS or Windows |
| Cross-boundary integration realism and mock gap | 75% | 95% | HTTP GraphQL, change feed and browser with no mocks (API-02, API-04) | desktop shell not run; it has no changed code | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | test-owned stack built from the worktree; read-only refusals with permissions enforced (IMP-15) | Linux only | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | broken and missing files, saved at once and later, repair and retry, repeated refusals | none within scope; a kill in the middle of a save is FU-001 | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | both edit pages in a real browser (API-04) | Team toast is brief for this long message (FU-003) | FU-003 |
| Durable regression coverage quality and relevance | 95% | 95% | 16 unit cases and TDG-007/008, both sets fail on the base | no durable browser case; no web file changed | — |

- Overall post-repository confidence: 86%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: macOS and Windows not run; watcher behaviour is not changed by this ticket.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API` and `Browser`
- Confidence gap or residual risk it addresses, and the expected gain: the repository tests have no folder watcher and no web page. AC-003 asks for a running server, and the refusal now re-reads the folder, so the web reloads its list while the message is on screen.
- Browser validation needed, and why or why not: yes. No web file changed, but what the user reads and whether the draft survives the reload were unproven.
- If `Not Required`: `N/A`
- If `Blocked`: `N/A`

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts` (TDG-007, TDG-008) | Updated (two cases added, commit `28436b3cc8`) | API-05 | — |

- Added, updated or moved paths attached for proportional test-code review: `Not Applicable` (direct route)
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Folder watcher, in TDG-007/008 only | the case calls the full definition reload | the in-process e2e composition starts no watcher | none for the ticket: API-01 and API-02 ran the real watcher |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe servers, `nuxi dev`, headless Chromium | Yes | closed by the probes | no process left |
| Base-control `dist` copy and probe data under `autobyteus-server-ts/tests/.tmp/api158-*` | Yes | removed | done |
| Stage folders the base-source e2e controls left in `tests/.tmp/server-data` | Yes | removed | done |
| Three source files swapped to the base for API-05's control | Yes | restored by the script's trap | `git status` clean |
| Scratch folder `/var/tmp/api158` | Yes | removed after the evidence was committed; scripts are kept as `API-*` evidence files | done |
| `autobyteus-server-ts/dist` | rebuilt at `ab10965e4e` | left (ignored build output) | — |
| Five untracked `dist/` folders that were there before | No | not touched, not committed | unchanged |

## Preliminary Classification (On `Fail`)

`N/A — Pass`

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes (observations, none blocks the ticket):
  - A Team or Org Markdown error that already names its file shows the path twice: `<path>/team.md: team.md frontmatter missing required 'name' field (<path>/team.md)`. It follows the design (`<path>: <reason>`, AC-004 met). It lengthens the text of the toast FU-003 is about.
  - While a client re-reads its list during a refused Team save, the change feed can send a message (8 in API-01's 20-save loop). Sequential refused saves send none, the folder ends clean and no leftover is ever listed. The design's Risks section expects the short-lived staging folder, as in a valid save; that it is the cause of these messages is inferred, not traced.
  - A blank-name refusal answers `AGENT_TEAM_DEFINITION_INVALID` for a Team and `DEFINITION_CONTRACT_INVALID` for an Org, on the base as on head. Unchanged by this ticket, and no criterion names that code.
