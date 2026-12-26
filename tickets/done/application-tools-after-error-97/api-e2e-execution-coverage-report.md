# API/E2E Execution Coverage Report — autobyteus-97

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, completed after the Code Reviewer's failure-origin review (`code-review-report.md`, CRR-003) of its first result (`Fail`, API-REV-001). Trigger of the round: implementation review passed (CRR-002). No case was rerun: the product code is the same
- Prior round reviewed: API-REV-001 (same round)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-24, API-25 and API-26 were added during the round. The API-24 and API-25 probes were first run before their Planned Cases rows were written; the rows and reality checks were added right after.
  - API-20 and API-26 use the web app's production (static) build, not `nuxt dev`: other sessions on this host held all but 1 of the file-watch instances that `nuxt dev` needs.
  - API-11: the single agent's error on base is a refused turn, not a lost connection, because a lost connection does not fail a single agent on base (first run, `API-11-upgrade-first-run.log`).
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-97-application-tools-after-error/tickets/in-progress/application-tools-after-error-97/evidence/api-e2e`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | product code `5ba1d1b9ba` (later commits add documents and test files only) | Linux 7.0.0, Node v22.23.2 | Repository suites on the worktree build | `env -i`, own `HOME`, `TMPDIR` on tmpfs |
| ENV-2 | same | same | Built Studio node; real Codex CLI 0.180.0 | Model provider is a local stand-in; own `CODEX_HOME`; no account or key |
| ENV-3 | same | same | Built Studio node; real Claude Code 2.1.358 | Stand-in Messages provider; own `CLAUDE_CONFIG_DIR`; placeholder token |
| ENV-4 | same | same | Built Studio node; scripted Antigravity CLI from the repository's fixtures | — |
| ENV-5 | same | same | Built Studio node; production static build of `autobyteus-web`; Google Chrome 151.0.7922.173 headless; scripted LM Studio model | 1440×1000, `en-US`, UTC |

Base builds (API-08, 11, 22, 24, 25, 26): `probes/base-dist.mjs` writes the base `a7fef927d4` versions of the 6 changed runtime files into `dist` and restores them by checksum; `verify` shows that transpiling the HEAD sources the same way gives the built files (checked again after the last run). The other 3 changed source files need no swap: 2 are new and the base code does not import them, 1 differs in comments only.

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | All | Build | `pnpm test:integration:prepare` | ENV-1 | Pass | — (every later node case starts this build) | — | — |
| API-02 | All / AC-001 to AC-011 | Server unit, integration, architecture | IMP-12 | — | Reused | implementation handoff | — | Ran on `5ba1d1b9ba`; no product code changed since |
| API-03 | UC-010 / AC-011 | `autobyteus-ts` | IMP-11, IMP-09 | — | Reused | implementation handoff | — | Same |
| API-04 | All | Typechecks, gates | IMP-13, IMP-02, IMP-16 | — | Reused | implementation handoff | — | Same |
| API-05 | UC-001 to UC-006 / AC-001 to AC-006 | Real node, existing files | IMP-15, IMP-17 | — | Reused | implementation handoff | — | Same |
| API-07 | UC-009 / AC-010 and Codex event forms | Server unit | `pnpm exec vitest run tests/unit/agent-execution/compaction tests/unit/agent-execution/backends/codex --no-watch` | ENV-1 | Pass | `API-07-compaction-codex-units.log` | `Tests  418 passed (418)` | — |
| API-08 | Conversation-order invariant | Web, server, `autobyteus-ts` together | `pnpm test:conversation-order`; then the two failing files at HEAD and base | ENV-1 | Pass | `API-08-conversation-order.log`, `API-08-head-against-base.log` | `[head writers]       Tests  8 failed \| 3 passed (11)`, the same for `[base writers]`; card files `12 passed` | No failure comes from this change. The 8 writer-gate failures are identical on base (FU-004, urgent, already sent). The first run's 11 card failures were `TMPDIR` on the hard drive; 24/24 on tmpfs at HEAD and base |
| API-09 | — | Web guards | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `API-09-web-guards.log` | `[guard:web-boundary] Passed.`, `exit 0` | — |
| API-10 | UC-001, UC-002 / AC-001, AC-002; REQ-002 | Real Codex on a real node | Stand-in drops the answer stream mid-turn; Codex reconnects; the application tool is called. Single and team | ENV-2 | Pass | `API-10-codex-journey.log` | `reported it as an error it retries (willRetry) :: [[true,"Reconnecting... 1/5"]]`, `binding ATTACHED, no last error` | — |
| API-11 | UC-008, UC-001 / AC-008; REQ-006 | Base build, then this build, on the same data | `node probes/upgrade.mjs <backup folder>`: fault on base, `FAILED` stored; stop; this build; next message calls the tool | ENV-2 | Pass | `API-11-upgrade.log`, `API-11-upgrade-first-run.log` | `two bindings read from the stored table, both FAILED`; `updated, single: the first tool call works`; `the stored table definitions are unchanged :: {"tables":14}`; `RESULT PASS` | At server start both bindings already read `ATTACHED`, as the design says |
| API-12 | UC-003, UC-004, UC-006 / AC-003, AC-004, AC-006 | Real Codex, failed turns | Turn refused (HTTP 400) twice, then a usage limit; the next message calls the tool each time | ENV-2 | Pass | `API-10-codex-journey.log`, `API-12-codex-status-before-error.log` | `RESULT FAIL (3)` lists only the single agent's missing failure text; every status, `RUN_FAILED`, conversation, tool and re-attach line is `PASS` | The missing text is pre-existing (API-24, FU-005) |
| API-13 | UC-004 side path / AC-004 | Real Codex process ends at rest | After a failed turn, the run's Codex app-server is killed; send again | ENV-2 | Fail | `API-10-codex-journey.log` | `FAIL API-13 single: the next message is accepted :: {"error":"AgentRun is not accepting input.","code":null}` | **Out of scope: a defect from before this ticket, follow-up FU-006 (CRR-003).** First run accepted the message, restarted the program, ran the tool and attached the run again (the ticket's own part); a rerun on a fresh node refused; investigated as API-25. Also seen: when the program ends at rest the team is told one `RUN_FAILED` ("Codex app server process closed unexpectedly (1).") and the single agent is told nothing. The design tells a team every error that names no turn; the single agent had not worked since its last failure, so it is the same failure: no finding, the binding reads `FAILED` in both (CRR-003) |
| API-14 | UC-001 to UC-004 / AC-001 to AC-004 | Real Claude Code on a real node | Baseline; overloaded once (529, mended); refused turns (400); CLI process killed. Single and team | ENV-3 | Pass | `API-14-claude-journey.log` | `RESULT PASS` for baseline, mended and gone; in `## failed` only the single agent's text lines fail | Single agent's failure text is empty every time, also at base (FU-005) |
| API-15 | UC-009 / AC-010 (CR-001) | Scripted Antigravity program killed mid-turn | Kill the member's CLI while its turn is held; send again | ENV-4 | Pass | `API-15-16-agy-team-member.log` | `"lastErrorMessage":"Antigravity runtime stopped unexpectedly."`, then `binding ATTACHED, last error cleared` | — |
| API-16 | UC-009 / AC-010 | Scripted Antigravity, message not sent | Stop a member's turn; sign-in expires; send; sign in; send | ENV-4 | Pass | `API-15-16-agy-team-member.log` | `a Stop is no failure`, `one RUN_STARTED, 2 RUN_FAILED in all` | — |
| API-17 | UC-010 / AC-011 | Native runtime, real node | TAE-6 (team member), TAE-7 (single) in `application-tools-after-error.e2e.test.ts` | ENV-1 | Pass | `API-17-19-tae-head.log` | `Tests  8 passed (8)`; the TAE-6 and TAE-7 lines | Skipped for root (folder permissions do not apply) |
| API-18 | UC-010 / AC-011 | Native runtime, real node | A message sent while the failing turn is held is answered (inside TAE-6) | ENV-1 | Pass | `API-17-19-tae-head.log` | TAE-6 line | — |
| API-19 | UC-009 / AC-010 | Native runtime, real node | TAE-8: compaction pauses; retry pauses again; retry succeeds | ENV-1 | Pass | `API-17-19-tae-head.log` | TAE-8 line | — |
| API-20 | UC-010 / AC-011; DEC-006 | Studio web in Chrome | `node probes/web-native-failure.mjs <evidence> API-20-studio-web <web build> <node port>`: a turn cannot save its memory; then write again | ENV-5 | Pass | `API-20-studio-web.log`, `API-20-studio-web-2-failed.png`, `API-20-studio-web-3-after.png` | Card "An Error Occurred … EACCES: permission denied", status `Error`; then `done after`, status `Idle`; `RESULT PASS` | A first run failed one check that read the wrong elements of the card; its screenshot showed the reason on the card |
| API-21 | UC-006, UC-007 / AC-006, AC-007 | Real node | The application stops a failed single agent and a failed-then-recovered team | ENV-2 | Pass | `API-10-codex-journey.log` | `stays TERMINATED`, `RUN_TERMINATED is the last thing journalled` | — |
| API-22 | AC-010, AC-011 | Control of the new durable cases | The whole test file against base; then TAE-8 alone | ENV-1 | Pass | `API-22-tae-base-control.log` | `Tests  7 failed \| 1 passed (8)`; TAE-8 alone: `Received … "Memory compaction failed [generation_failure]: 400 The scripted compaction model is down."` | `Pass` = the tests can fail. TAE-1 passes at base (a mended error did not fail a single agent there). TAE-8 alone fails on the pause's text (design: the retry hint replaces the runtime's error) |
| API-23 | — | Gates | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket`, server `typecheck` | ENV-1 | Pass | `API-23-gates.log` | five `exit 0`; `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` | Module cycles: one finding, the one code review accepted on `5ba1d1b9ba`. Secret gate run again after the last commit |
| API-24 | AC-006 / REQ-004 | Real Codex and Claude Code; base control | The text of a single agent's failed turn on fresh runs, HEAD against base; both event orders replayed into the reporters | ENV-2, ENV-3 | Pass | `API-24-single-agent-failure-text.log`, `API-12-codex-status-before-error.log` | `bare status first (as logged)` gives `[null]` at base and HEAD | `Pass` = the loss is not caused by this change. It is a real defect (FU-005) |
| API-25 | AC-004 (alternate: the run's program is gone) | Real Codex; base control | On fresh nodes: a turn, kill the app-server at rest, send again | ENV-2 | Fail | `API-25-codex-dead-app-server.log` | HEAD: `"AgentRun is not accepting input."` on 4 of 6 nodes; base: 2 of 6 | **Out of scope: a defect from before this ticket, follow-up FU-006 (CRR-003).** See Out-Of-Scope Failure |
| API-26 | UC-010 / AC-011 | Studio web; base server build | API-20 unchanged | ENV-5 | Pass | `API-26-studio-web-base.log`, `API-26-studio-web-base-3-after.png` | status `Running`, `cards":[]`, the next message `Queued` | `Pass` = the control shows the fault the change removes; the probe's own `RESULT FAIL (7)` is that control |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-10, API-14, API-17 (TAE-3), API-05 | Proven | — |
| AC-002 | Yes | API-10, API-14, API-17 (TAE-1), API-05 | Proven | — |
| AC-003 | Yes | API-12, API-14, API-17 (TAE-4), API-05 | Proven | — |
| AC-004 | Yes | API-12, API-14, API-17 (TAE-2); alternate: API-13 (first run), API-14, API-15 | Proven | Proven for what the ticket changes: when the program starts again, the message is answered, the tool works and the run is attached (real Codex, Claude Code; Antigravity with a team member). The restart itself is promised "as today" (UC-004); under one condition Codex runs refuse instead, as on base: out of scope, FU-006 (CRR-003) |
| AC-005 | Yes | API-17 (TAE-5), API-05 | Proven | — |
| AC-006 | Yes | API-12, API-14, API-21, API-24, API-05 | Proven | Exception: a single agent's failure has no text when the runtime reports the status before the error (Claude Code every time, Codex sometimes), as on base. The design keeps this "as today"; recorded as FU-005. The Code Reviewer did not overrule it (CRR-003) |
| AC-007 | Yes | API-02, API-21 | Proven | — |
| AC-008 | Yes | API-11, API-02 | Proven | — |
| AC-009 | — | — | Not Proven | Delivery's criterion, not part of this validation |
| AC-010 | Yes | API-19, API-15, API-16, API-07, API-02 | Proven | — |
| AC-011 | Yes | API-17, API-18, API-20, API-26, API-03 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 95% | All cases | A single agent's failure text, as on base and as the design keeps it (FU-005) | The Solution Designer's wording for AC-006 |
| Changed-boundary execution directness | 88% | 97% | API-10 to API-21 | A member that cannot start was not run again on a real node | — |
| Cross-boundary integration realism and mock gap | 75% | 93% | Real Codex and Claude Code; native runtime; browser | Providers are stand-ins; Antigravity is scripted | Live provider accounts |
| Environment, configuration, identity, and fixture fidelity | 88% | 92% | Test-owned nodes, fixture application, upgrade on one data root | Linux only; fixture application, not an installed product | macOS, Windows |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 93% | Upgrade, Stop, program death, refused turns, usage limit, unwritable memory, compaction pause | Errors are made by stand-ins; the older Codex cleanup defect stays until FU-006 | Live provider faults cannot be made on request |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | API-20, API-26 | Production web build, not the packaged desktop (no shell or web change) | — |
| Durable regression coverage quality and relevance | 93% | 93% | TAE-6 to TAE-8, API-22 | TAE-6 and TAE-7 are skipped for root; the test-code review is still to come; no durable case for FU-006 (not this change's code) | — |

- Overall post-repository confidence: 77%
- Overall final confidence: 94% (89% before API-25 was ruled out of scope)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes` (in scope)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`, by one point. The gap is that providers and Antigravity are stand-ins, one operating system was used, and the application is a fixture. No check available on this host closes it: a live provider cannot be made to fail on request, and the change is server code with no operating-system branch
- Confidence-limiting residual risks: FU-006 and FU-005 (both older than this ticket); no live provider; packaged desktop, macOS and Windows not run

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API` (real Codex and Claude Code on real nodes), `Lifecycle` (upgrade, program death, Stop), `Browser`
- Confidence gap or residual risk it addresses, and the expected gain: the repository cases use the native runtime and hand-built events; the reported fault is in what the real runtimes report
- Browser validation needed: yes, for UC-010: what the person sees changes although the web code does not

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: directly usable, no migration (REQ-006)
- Representative existing data used: two bindings stored `FAILED` by the base build (a single agent and a team), with their runs and journal
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: API-11
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none found; the 14 platform table definitions are unchanged

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts` (TAE-6, TAE-7, TAE-8; the scripted model also answers compaction summaries) | Updated | API-17, API-18, API-19, API-22 | N/A |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers (OpenAI for Codex, Anthropic for Claude Code, LM Studio) | Local stand-ins that script answers, refusals, usage limits and dropped connections | A real provider cannot be made to fail on request; no account was used | Error notices and their order come from the real CLIs; the provider's error bodies are invented |
| Antigravity CLI | The repository's scripted CLI (`tests/fixtures/agy-failure-cli.mjs`) | No account | Real process start, exit and kill; the event forms are the fixture's |
| An installed application | A fixture application: one declared tool, a single agent, a team of two | The public repository holds no private application | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test nodes, Codex, Claude Code and scripted CLI processes, stand-in providers, browser | Yes | Stopped by their scripts | No process of this run is left |
| Base swaps and temporary console lines in `dist` | Yes | Restored by checksum | `verify`: all 6 files equal the HEAD sources |
| Web production build | Yes | Built with `.nuxt` and `dist` moved aside, then put back; build output was in scratch | Removed |
| `/tmp/ab97-api-e2e-scratch`, symlink `tests/.tmp/ab97-tmpfs` | Yes | Removed | Gone |
| `scratch-97-api-e2e/{web-build,dbg,tmp,home,probes}` | Yes | Removed | `bin` and `logs` kept for the next round |
| Untracked `dist` folders (two application SDKs from before the round; `brief-studio`, devkit and frontend SDK, rebuilt by `test:integration:prepare`) | Build output | Left in place, not committed | As the implementation handoff describes |

One note on the network: at start-up the real Codex CLI fetches its public plugin list with `git` (seen in the process list of API-25). No credential is involved.

## Out-Of-Scope Failure (API-13 rerun and API-25; CRR-003)

Recorded as the failure-origin review ruled: a defect of the Codex runtime from before this ticket, follow-up FU-006, not urgent. No product change.

- What the test held, delayed or scripted: the model provider is scripted; the Codex app-server is killed with `SIGKILL` while the run is at rest. Nothing is held or delayed. The message is sent 4 times, 5 seconds apart.
- Observed: `AgentRun is not accepting input.` on every retry; node log `CODEX_THREAD_RELEASE_FAILED`, `Codex app server client is not started.` HEAD 4 of 6 nodes, base 2 of 6 (too few to show a difference).
- Cause: `codex-thread-manager.ts` `releasePreparation` sends `thread/unsubscribe` while the ended app-server's process group is not yet empty; the release fails and the thread stays registered with input closed.
- Condition, with the reviewer's correction to what I first reported: another process of the group must be alive at that moment (here Codex's plugin download in the first seconds), **and the app-server must serve a second run**, that is one in the same folder (`lease.isShared()`). The probe's node had one (`ab97-solo`); my two-run variant did not reproduce it because no other process was alive.
- Stop: it clears the state (the reviewer's probe with a scripted app-server, `evidence/code-review/CRR-003-codex-dead-app-server-probe.out.txt`; not run by me with real Codex).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None` in this validation's scope. AC-009 is delivery's.
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review of TAE-6 to TAE-8, commit `b98661f5b2`)
- Notes: API-13 (rerun) and API-25 failed and are out of scope (FU-006, CRR-003). Also for the reader: FU-004 (conversation-order writer gate fails on base too; urgent, already sent to the Solution Designer) and FU-005 (a single agent's failure text).
