# API/E2E Execution Coverage Report — windows-launcher-ports-680

## Round

- Coverage investigation: `tickets/in-progress/windows-launcher-ports-680/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/windows-launcher-ports-680/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: not needed (one short round)
- Round and trigger: round 1; implementation handoff IR-001 (direct route, Small/Low)
- Prior round reviewed: None
- Deviations from the investigation's plan: None.
- Evidence folder: `tickets/in-progress/windows-launcher-ports-680/evidence/` (`API-01-independent-checks.log`; IMP-* from implementation)

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route; no durable test code changed`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-W | proof heads `192989154f` (base + proof files) and `b94f6a8fa1` (the same + the fix; DockerRuntime.ps1 blob `96a2839981` = this branch's) | GitHub `windows-latest` | Windows PowerShell 5.1 (`powershell`) and pwsh 7 (`pwsh`) jobs | fake `docker.ps1` first on PATH; state with 0, 1, 2 nodes |
| ENV-L | `6c1ca63ebd` | macOS, git + `gh` | — | read-only checks |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01a | REQ-001 | git | `git show <c> \| git patch-id --stable` for `8db27ed23a`, `17cb3dc5b8`; `git diff --stat a6fbab07eb HEAD` (outside `tickets/`) | ENV-L | Pass | `API-01-independent-checks.log` §1 | both `db3528775b210b8e395593c411f0a7eaacdca598`; only `DockerRuntime.ps1`, `3 insertions(+), 1 deletion(-)` | — |
| API-01b | REQ-002 | Windows launcher, both shells | `gh run view 46386969822 / 46387422751 --json … / --log` | ENV-W | Pass | §2 | without fix: `conclusion failure`, both jobs failure, 24 `null-valued expression` lines; with fix: `conclusion success`, both jobs success, `PASS lines: 28  FAIL lines: 0`, unique ports (`63191; others: 63189, 63190`), `every docker call went to the fake (3 runs)` | reran nothing on Windows; read GitHub's own record |
| API-01c | REQ-002 (isolation) | proof commits | `gh api …/contents/…DockerRuntime.ps1?ref=` and `…/compare/a6fbab07eb...<head>` | ENV-W/L | Pass | §3 | without-fix head blob = base `d8fdc5b1ba`; with-fix head blob = HEAD's `96a2839981`; the two compares differ only by `modified …DockerRuntime.ps1` | the pair isolates the fix |
| API-01d | REQ-003 | launcher `.ps1` | grep of method calls on variables and of pipeline-returned collections' call sites; read receivers | ENV-L | Pass | §4 | every `.Add/.Contains` receiver is a local `List`/`HashSet` except `Pick-Port`'s `$UsedPorts` (the fixed bug); every other returned collection is taken with `@(…)` | matches the handoff's table |
| API-01e | REQ-005 | git history | `git show 517a0bce53`; `git tag --contains`; `v1.3.2` tree | ENV-L | Pass | §5 | bare `+  $ports` with `$UsedPorts.Contains/.Add` in `517a0bce53` (2026-05-12); first tag `v1.3.3`; `v1.3.2` launcher `.ps1` files: 0 | not 402 |
| API-02 | REQ-004 | remote | `git fetch`; 661 head; `git tag --contains 8db27ed23a` | ENV-L | Pass | §6 | 661 head `17cb3dc5b8` (committed before this ticket's fix); 0 tags | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| REQ-001 | Yes | API-01a, API-01b | Proven | — |
| REQ-002 | Yes | API-01b, API-01c | Proven | — |
| REQ-003 | Yes | API-01d | Proven | — |
| REQ-004 | Yes | API-02 | Proven | — |
| REQ-005 | No | API-01e | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 97% | every REQ proven from GitHub's record and git | — | — |
| Changed-boundary execution directness | 95% | 96% | the changed line ran on real Windows in both shells, failing without and passing with it | read, not rerun | — |
| Cross-boundary integration realism and mock gap | 90% | 92% | real PowerShell, real launcher scripts | fake Docker (the Task excludes real Docker) | a real Docker Desktop run by the founder |
| Environment, configuration, identity, and fixture fidelity | 94% | 95% | 0/1/2-node states; both shells | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 96% | the empty and single-item cases (where unrolling bites) both covered | — | — |
| User-surface, browser, and desktop-shell confidence | 93% | 93% | the command's own output (setup code printed) | no UI here | — |
| Durable regression coverage quality and relevance | 90% | 90% | proof sources kept in evidence | no Windows check on `personal` until 661 merges | FU-001 |

- Overall post-repository confidence: 93.1%
- Overall final confidence: 94.1%
- Calculation method: simple average of the seven final scores.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.1%). It is limited by the fake Docker that the Task requires and by the durable check that FU-001 owns. Neither is a gap this ticket can close.
- Confidence-limiting residual risks: real Docker not exercised (by the Task's constraint); no permanent Windows check on `personal` yet.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`
- Execution mode: `None` beyond the verified Windows runs
- Rationale: there is one line in a served script. Its only effect, the pipeline returning a set, ran on Windows in both shells with the empty, one-item and many-item states. Nothing else changed.

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or tolerated: `No`; compatibility-only coverage: `No`. State files unchanged.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round (by API/E2E): `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Docker CLI | fake `docker.ps1` (661's fake, `exec` reduced to personal's `setup-code` client) | the Task forbids real Docker | port picking does not involve Docker beyond `inspect`/`ps`, which the fake answers |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| remote branch `codex/autobyteus-680-windows-proof` | No (implementation) | delivery may delete it after finalization; its sources are kept in `evidence/proof-sources/` | left for delivery |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: None
- Evidence decisions requested: None
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: do not change the 661 branch and do not touch real Docker. FU-001 is for the 661 team. Release only on the founder's word.
