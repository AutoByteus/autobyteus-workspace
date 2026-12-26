# API/E2E Execution Coverage Report: autobyteus-965 Team tools

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review passed (CRR-001)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: listed in the investigation, "Plan Changes During The Round"
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `556c2ff1e1` (code `fe7d8846ac`) | macOS 26 (Darwin 25.6.0) arm64 | Fresh clone, frozen install, Node 22.23.1, pnpm 10.28.2 | `env -i` with temp HOME and temp data dirs |
| ENV-2 | same | same | Built server; scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`); stdio MCP fixture | Local packages and a stubbed GitHub package |
| ENV-3 | same | same | Real `claude` 2.1.358, `codex` 0.180.0, `grok` 2.0.25, `dsh` 0.3.0-rc.5, `agy` 1.6.4; native runtime; real Studio server | Every model request goes to a scripted model on loopback; disposable homes; `agy` under a `sandbox-exec` loopback-only profile; no provider key, no paid inference |
| ENV-4 | same | same | Isolated instance of the fresh-start desktop build (BLD-01) | Own data root and ports; English, then Chinese |

## Cases

Evidence paths are inside the evidence folder.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BLD-01 | build input | Release build | Fresh clone, `pnpm install --frozen-lockfile`, hygiene, licensing, desktop macOS ARM64 build, verify Prisma and terminal runtime | ENV-1 | `Pass` | `API-BLD-01-fresh-build.log` | `## DONE 2026-12-26T14:41:52Z`, `exit 0`; nothing tracked changed | Other operating systems, signing and notarization need the release runner |
| REPO-01 | AC-002, 004, 005, 007, 009 | Server unit | `vitest run` on 642 files of the picked groups | ENV-1 | `Pass` | `API-REPO-unit-integration.log` | `Test Files  707 passed \| 17 skipped (724)`, `Tests  6372 passed \| 60 skipped (6432)`, `exit 0` (with REPO-02) | One run for REPO-01 and REPO-02 |
| REPO-02 | same | Server integration | `vitest run` on 82 files of the picked groups, after `test:integration:prepare` | ENV-1 | `Pass` | same | same | |
| REPO-03 | AC-002 to 009 | Server E2E | `vitest run` on the 179 E2E files of the picked groups with the free scripted gates; then the six files that did not pass, one at a time | ENV-1 | `Pass` | `API-REPO-e2e.log` | run 1: `Test Files  6 failed \| 110 passed \| 63 skipped (179)`, `Tests  1 failed \| 552 passed \| 406 skipped`; run 2: six `Test Files  1 passed (1)` | The 63 skipped files are behind gates I did not set: real providers or accounts, Docker, a download, an older released build, or a timing measurement. The one failed test expected a Team file without `toolNames` (updated). Five files stopped in setup with `SECRET_VAULT_LOCKED` when run with the others and pass alone (FU-006) |
| GATE-01 | all | Repository gates | server typecheck; `check:test-catalog`; hygiene; licensing; `check:module-cycles --ticket`; secret check | ENV-1 | `Pass` | `API-GATE-01-repository-gates.log` | `test-file errors: 760 in 261 files (baseline 760 in 261 files)`; `exit 0` for each gate | The typecheck first found 8 errors in my two new files; fixed, and RT-01 to 06 were rerun on the fixed code. Secret check: run after the evidence commit, result in the handoff |
| REUSE-01 | AC-001, AC-005 (form), AC-009 | Web forms in a browser | Reused `IMP-02`, `IMP-03` | - | `Pass` | - | - | Web source is unchanged since `fe7d8846ac`; J-01 repeats the journey in the app |
| REUSE-02 | AC-001, AC-009 | Web typecheck, unit, demo coverage | Reused `IMP-05`, `IMP-08`, `IMP-09` | - | `Pass` | - | - | Same commit for web source |
| TT-01 | UC-001, UC-009; AC-009 | Built server, file without `toolNames` | `team-tools-in-runs.e2e.test.ts` | ENV-2 | `Pass` | `API-TT-final-runs.log`, `API-TT-team-runs-receipt.json` (`tt01`) | `✓ TT-01`; `fileBefore` has no `toolNames`, `fileAfterSave` has `"toolNames": []` | |
| TT-02 | UC-001, UC-002; AC-001 (server), AC-002 | same | same file | ENV-2 | `Pass` | same (`tt02`) | every member lists `create_task`, `cmr_echo`; `CALLED:{...echo from /lead}` and `/worker` | |
| TT-03 | UC-003; AC-003 | same | same file | ENV-2 | `Pass` | same (`tt03`) | `Now available: cmr_echo, create_task` per member, no restart | |
| TT-04 | UC-004; AC-004 | same | same file | ENV-2 | `Pass` | same (`tt04`) | `worker` keeps `list_projects`, `lead` loses it | |
| TT-05 | UC-002; AC-002 (missing tool) | same | same file | ENV-2 | `Pass` | same (`tt05`) | definition keeps `cmr_echo`; members start without it | |
| TT-06 | UC-007; AC-007 | same | same file | ENV-2 | `Pass` | same (`tt06`) | alone, delegated alone, other Team: no `create_task`/`cmr_echo` | |
| TT-07 | UC-006; AC-006 | same | same file (two tests) | ENV-2 | `Pass` | same (`tt07copy`, `tt07org`) | delegated copy and mounted/owned Team members have the tools; `/direct` and the delegator have not | |
| TT-08 | UC-008; AC-008 | same, real server restart | same file | ENV-2 | `Pass` | same (`tt08`) | after the restart the Team's tools are changed, then the stopped run is opened: members list `update_task`, not `create_task` | |
| TT-09 | UC-005; AC-005 (running members) | same, local package | same file | ENV-2 | `Pass` | same (`tt09`) | `Now available: update_task.` then `No longer available: update_task.` on Reset | |
| PK-01 | UC-005; AC-005 | Server, stubbed GitHub package | `package-personal-settings.e2e.test.ts`, API-09 | ENV-2 | `Pass` | `API-TT-final-runs.log` (run 1), `API-PK-package-settings-receipt.json` (`api09`) | `(8 tests)` passed; `api09.saved`, `.updated`, `.reset`, `.backup` | Hand-written Team tools are carried over at the update |
| PK-02 | UC-005; AC-005 | same | same test, first step | ENV-2 | `Pass` | `API-TT-final-runs.log` (run 1) | `(8 tests)` passed; the step asserts that a save of the runtime/model with the tools sent unchanged marks `DEFAULT_LAUNCH_CONFIG` alone | |
| APP-01 | UC-006; REQ-006 | Application platform | `application-team-tools.e2e.test.ts` | ENV-2 | `Pass` | `API-TT-final-runs.log` (run 8), `API-APP-application-receipt.json` (`app01`) | `tools` holds `cmr_echo`, `list_projects`; `CALLED:...from the application run` | |
| APP-02 | UC-006; REQ-006 | Ordinary application import | same file | ENV-2 | `Pass` | same (`app02`) | `is part of the app's implementation`; member's list unchanged | Older rule: such a Team cannot be edited in the app |
| APP-03 | UC-006, UC-003; REQ-006, REQ-003 | Folder imported as application and agent package | same file | ENV-2 | `Pass` | same (`app03`) | `Now available: create_task. No longer available: cmr_echo.`; `nextApplicationRun` has `create_task` | A run the application itself starts does not follow a change; see Findings 1 |
| APP-04 | UC-006; REQ-006 | Application platform | same file | ENV-2 | `Pass` | same (`app04`) | `ensureReady` and `launch` 503, `tool 'not_on_this_node' is not registered` | |
| PRB-01 | UC-006, UC-009; REQ-003 | Application platform, probe | temporary test in the clone: save an application agent's own tools while the application's run is live | ENV-2 | `Pass` (observation) | `API-PRB-01-application-run-tool-changes.log` | `"liveRunListsHaveNewTool":[false,false,false],"liveRunNotices":0,"nextApplicationRunHasNewTool":true` | Shows Findings 1 is true for an agent's own tools too |
| PRB-02 | UC-009, UC-004; REQ-003, AC-004 | Real Claude Code, probe | temporary test in the clone: remove an agent's own tool, then a Team tool; call the removed tool | ENV-3 | `Pass` (observation) | `API-PRB-02-claude-removed-tool.log` | `"ownRemoval":{...,"stillOffered":1`, `"teamRemoval":{...,"stillOffered":1}`, `No such tool available` | Findings 3 |
| RT-01 | UC-002 to 004; AC-002 to 004 | Claude Agent SDK, real CLI | `team-tools-real-runtimes.e2e.test.ts` (`claude` RTT-01..03) | ENV-3 | `Pass` | `API-RTT-real-runtimes.log`, `API-RTT-real-runtimes-receipt.json` (`claude:*`) | `claude:start` request lists `mcp__autobyteus_agent_tools__cmr_echo`, `__create_task`; `claude:changed` notice; removed tool's call refused | On Claude the removal is shown by the notice and the refusal (Findings 3) |
| RT-02 | same | Codex app-server, real CLI | same file (`codex`) | ENV-3 | `Pass` | same (`codex:*`) | `echo-codex-4`; `codex:removed` has `list_projects`, `create_task` only | |
| RT-03 | same | Grok Build (ACP), real CLI | same file (`grok`) | ENV-3 | `Pass` | same (`grok:*`) | `echo-grok-6`; `grok:removed` has neither `cmr_echo` nor `update_task` | |
| RT-04 | same | DeepSeek harness (ACP), real CLI | same file (`deepseek`) | ENV-3 | `Pass` | same (`deepseek:*`) | request lists the MCP-server tools; same changes | |
| RT-05 | same | Native AutoByteus | same file (`native`) | ENV-3 | `Pass` | same (`native:*`) | `echo-native-10`; `native:removed` has `list_projects`, `create_task` only | |
| RT-06 | same | Antigravity, real `agy` 1.6.4 | same file (`antigravity`) | ENV-3 | `Pass` | same (`antigravity:*`) | `echo-antigravity-12`; `antigravity:removed` without `cmr_echo`, `update_task` | |
| J-01 | UC-001, UC-005, UC-009; AC-001, AC-005 (form), AC-009 | Isolated desktop instance of the fresh-start build | New Team with a local and an MCP server's tools; save; page; reopen; remove; a Team without the field; package Team save, mark, Reset; agent page; Chinese | ENV-4 | `Pass` | `J-01-desktop-journey.log`, `J-01-1-create-picked.png` to `J-01-8-zh-none.png` | 24 `ok` lines, no `FAIL`; `browser errors []`; `J-01-2` lists `create_task` and five `cmr_*` tools; `J-01-4` shows `None configured.`; `J-01-5` shows `Personal` and `Reset to the package's setting` | All 8 screenshots opened |

## Findings That Do Not Fail A Criterion

1. A run that an application starts does not follow a change of tools, the agent's own or its Team's; only the next
   run has them. The application execution profile composes no tool list updates and this ticket did not change it
   (PRB-01, APP-03). The design's DS-003 line "Running members have the new list and the notice" holds for runs
   started from Studio; `tool_list_updates.md` does not name the exception. REQ-003 asks for the behavior of an
   agent's own change, which is the same here. FU-004.
2. The Team of an ordinarily imported application cannot be saved from the app (older rule), so the change signal
   this ticket added for application-owned Teams is reached only when the application's folder is also imported as an
   agent package (APP-02, APP-03).
3. Claude Code 2.1.358 keeps a removed MCP tool's definition in its model requests while the session's process runs,
   for an agent's own tool as for a Team tool; the server's list is correct, the member is told, and a call is refused
   (PRB-02, RT-01). FU-005.

For delivery's docs sync, from code review (CR-001, Low): three sentences still say only an agent's own definition
gives it a tool: `autobyteus-server-ts/docs/modules/agent_tools.md:260` and `:324`,
`docs/custom-application-development.md:418`.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | J-01, TT-02, REUSE-01 | `Proven` | |
| AC-002 | Yes | TT-02, TT-05, RT-01 to RT-06, APP-01 | `Proven` | |
| AC-003 | Yes | TT-03, RT-01 to RT-06 | `Proven` | |
| AC-004 | Yes | TT-04, RT-01 to RT-06 | `Proven` | |
| AC-005 | Yes | PK-01, PK-02, TT-09, J-01, REUSE-01 | `Proven` | |
| AC-006 | Yes | TT-07 | `Proven` | |
| AC-007 | Yes | TT-06, TT-07 | `Proven` | |
| AC-008 | Yes | TT-08 | `Proven` | |
| AC-009 | Yes | TT-01, J-01, REUSE-01, REUSE-02 | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

Post-repository: REPO, TT, PK, APP and the gates. Final: after the real programs (RT), the build (BLD-01) and the
desktop journey (J-01).

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | TT-01 to TT-09, PK, APP, RT, J-01 | None material; a real package update was proven through a stubbed GitHub | - |
| Changed-boundary execution directness | 90% | 98% | Built server; six real programs; the packaged app | The models are scripted | - |
| Cross-boundary integration realism and mock gap | 80% | 95% | RT-01 to RT-06 | No real provider model chose a tool; no signed-in account | A paid run per runtime, which no criterion asks for |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | Fresh build, temp data, local packages, a real stdio MCP server | macOS only; `agy` sign-in answered by a stand-in | Other operating systems on the release runner |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | TT-01, TT-05, TT-08, APP-02, APP-04, PK-01, PK-02, RT removal | A delegated Team on another node uses that node's own definition (DEC-004); not run | A two-node run |
| User-surface, browser, and desktop-shell confidence | 90% | 95% | J-01, REUSE-01 | Driven by script, not by a person's eye on every state | - |
| Durable regression coverage quality and relevance | 95% | 95% | five test files added or extended, one updated | The real-program suite is gated; the desktop journey is not durable | - |

- Overall post-repository confidence: 90%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: scripted models; macOS only.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (run)
- Execution mode: `CLI` (real runtime programs), `Project Desktop Validation`, and the fresh-start build.
- Confidence gap or residual risk it addresses, and the expected gain: a scripted CLI does not show what each real
  program offers its model (RT); AC-001 asks for the real app (J-01); `RELEASE.md` asks for a fresh-start build (BLD-01).
- Browser validation needed, and why or why not: covered by the packaged app; the implementer's browser checks are reused.

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: isolated instance of the fresh build, driven
  through its control port. No deviation.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: J-01 (forms and page);
  BLD-01 (the build). No shell behavior changed.
- Effect on any already-running desktop application: `None` (own ports and data folders; instances
  `iso-60223-406e` and `iso-60373-db89`, both mine, stopped and their data removed).
- Behavior not directly proven and its confidence consequence: none material.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Directly Usable — No Migration`.
- Representative existing data used: a `team-config.json` without `toolNames` (TT-01, J-01) and saved Team runs (TT-08).
- Approved transition followed without an unnecessary migration: `Yes`.
- Cases proving the direct-use, discard/rebuild, or migration outcome: TT-01, TT-08, J-01.
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`.
- Residual untested persisted-data risk: none found.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: not applicable
- Upstream recipient notified: not applicable

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

Paths under `autobyteus-server-ts/`.

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `tests/e2e/agent-team-definitions/team-tools-in-runs.e2e.test.ts` | `Added` (gate `RUN_AGY_FAILURE_E2E=1`) | TT-01 to TT-09 | - |
| `tests/e2e/agent-team-definitions/application-team-tools.e2e.test.ts` | `Added` (same gate) | APP-01 to APP-04 | - |
| `tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts` | `Added` (gate `RUN_TEAM_TOOLS_REAL_RUNTIMES_E2E=1`) | RT-01 to RT-06 | - |
| `tests/e2e/helpers/scripted-team-model.ts` | `Added` | RT-01 to RT-06 | - |
| `tests/e2e/personal-settings/package-personal-settings.e2e.test.ts` | `Updated` (API-09) | PK-01, PK-02 | - |
| `tests/e2e/agent-definitions/agent-definitions/json-file-persistence-contract.e2e.test.ts` | `Updated` (`toolNames: []` in the expected Team file) | REPO-03 | - |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers | Scripted model on loopback (Anthropic, Responses, chat completions, Gemini forms) | The changed boundary is the tool list each program is given, not what a model decides | A real model's choice of tool is not shown; none of the criteria asks for it |
| Antigravity account | For `models`, `login --status` and usage a stand-in answers; turns run on the real `agy` against the scripted model | No test account | Sign-in is not exercised; unchanged by this ticket |
| GitHub | Stubbed `fetch` in the personal-settings suite | No network in tests | None for this change |
| AGY in TT, PK, APP | Scripted AGY CLI | Free, deterministic; RT-06 covers the real `agy` | None |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test clone and build under `/private/tmp/api965/fresh`, journey folder | `Yes` | removed | done |
| Run logs and scripts under `/private/tmp/api965/` (19 MB) | `Yes` | kept; the evidence files quote them | - |
| Temporary probes PRB-01, PRB-02 and temporary log lines in the clone's `src`/`dist` | `Yes` | removed and restored before the later runs; the clone is gone | done |
| Desktop instances `iso-60223-406e`, `iso-60373-db89` | `Yes` | `isolated-app stop`, data folders removed | `isolated-app list` empty |
| Background runs and watches | `Yes` | finished or stopped | no process left |

In the first two attempts at RT-01 the server read the `agy` command before the test set it and called the installed
`agy` once per start to list models, outside the sandbox, with a disposable home. It answered that it was not signed
in; no turn ran and no credential was read. The test now sets the command before anything is imported.

## Preliminary Classification (On `Fail`)

None.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): not applicable
- Next recipient from `get_handoff_rules`: the code reviewer, for a proportional test-code review
- Notes: not released and nothing pushed; the user's rule for this Task is no release without the user's word.
  `origin/personal` has moved since the review (it now holds autobyteus-959); `git merge-tree` shows no conflict, and
  the merge and its reruns are delivery's.
