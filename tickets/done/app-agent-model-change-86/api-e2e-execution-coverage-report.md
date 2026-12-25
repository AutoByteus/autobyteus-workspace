# API/E2E Execution Coverage Report

autobyteus-86. **Result: Pass.** Final validation confidence 96%.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; implementation handoff IR-001, direct route
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`. `origin/personal` is at `1dd12584ed`, past the base `8fe116875f`; delivery integrates.
- Deviations from the investigation's plan: `None` in the cases. Three faults in my own new test code were found and fixed while running (see Cases, API-09 to API-11).
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-86-app-agent-model-change/tickets/in-progress/app-agent-model-change-86/evidence`. Full logs and probe output, outside the repository: `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-86-api-e2e`.

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | product source `f92a00678c`; test files as committed in `8882f18e94` | Linux 7.0.0-48 | Production phone bundle served by a test node; Chrome headless, 390×844 and 360 px; Node 22.23.2 | Scripted Antigravity CLI; en-US and zh-CN; paired test phone |
| ENV-2 | `278c267daa` (product source `f92a00678c`) | Linux 7.0.0-48 | Built test node, Nuxt dev web app, Chrome headless 1440×900 | Two runtimes: scripted Antigravity CLI, and AutoByteus over a stand-in OpenAI-compatible endpoint; en-US |
| ENV-3 | `278c267daa` | Linux 7.0.0-48 | Built test node only | The same two runtimes |

All runs: `env -i`, scratch `HOME`, invented data, no account or key.

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to 003; AC-001 to 006 | Web components, catalogs | IMP-03 | | Pass | | | Reused: no file outside `tickets/` changed since `f92a00678c` |
| API-02 | typechecks | Repository | IMP-08 | | Pass | | | Reused: same |
| API-03 | guards, licensing, hygiene | Repository | IMP-09 | | Pass | | | Reused: same |
| API-04 | `others` group | Repository | IMP-10 | | Pass | | | Reused: same |
| API-05 | UC-001; AC-001 | Page of an application that cannot run | IMP-05 | | Pass | | | Reused: same |
| API-06 | UC-001, 004 to 006; AC-001, 002, 005, 007 | Page, panel, chat | IMP-04 | | Pass | | | Reused: same; committed probe |
| API-07 | UC-002, 003; AC-004, AC-005 | Phone bundle | `MSP-86-1` in `test:e2e:mobile-shell` | ENV-1 | Pass | `API-07-phone-case.log`, `API-07-phone-setting-changed.png`, `API-07-phone-cannot-run.png`, `API-07-phone-chinese.png` | `"count": 1` in every state; `newWorkNotes` non-empty only in `settingChanged` | New durable case |
| API-08 | UC-002; AC-004 | Phone bundle from the base source | `MSP-86-1` with the base's two components and catalogs, then restored | ENV-1 | Pass (the case fails, as expected) | `API-08-base-control.log` | `MSP-86-1 Fail`; `"count": 0`; the old note under `agentChanged` | A first attempt did not start (the host's file-watch slots were used up); no case ran in it |
| API-09 | UC-002, 003; preserved phone behavior | Phone application stack | `test:e2e:mobile-shell` with the 12 apps781 cases | ENV-1 | Pass | `API-09-phone-stack.log` | 12 `Pass`, `mobile-shell probe: Pass` | Earlier runs failed only in `MSP-86-1`: it looked for the list before the phone had left the previous one. Fixed by waiting for that |
| API-10 | UC-001, 004, 005, 006; AC-002, AC-007 | Node, web app, chat; two runtimes; restart | `probes/api-e2e-runtime-folder-restart.mjs` | ENV-2 | Pass | `API-10-runtime-folder-restart.log`, `API-10-configure-before-save.png`, `API-10-chat-after-switch.png` | `checks: 6 passed, 0 failed`; `R4` launch with the old model and folder; `R6` run record `autobyteus` in the old folder | First run: `R4` counted launches after the reopened chat had already restored the run. Corrected and rerun |
| API-11 | UC-004, 006; AC-007 | Team conversation | `probes/api-e2e-team-conversation.mjs` | ENV-3 | Pass | `API-11-team-conversation.log` | `checks: 5 passed, 0 failed`; both members in `T3`, `T4` on `antigravity_cli`, in `T5` on `autobyteus` | First run read no members from the stored tree (wrong field names), so it proved nothing. Reader fixed and rerun |
| API-12 | my files and commits | Repository | case-ID spec, `check:test-catalog`, licensing, hygiene, `check:module-cycles --ticket` | ENV-1 | Pass | `API-12-repository-gates.log` | `Tests  5 passed (5)`; `3771 test files in 67 groups`; `new reciprocal folder pairs: 0` | The secret gate runs after the evidence commit; its result is in the handoff |

### What AC-007 now rests on

The sentence's claims, each tried for real:

| Claim | One agent (API-10) | Team (API-11) |
| --- | --- | --- |
| New conversations start with the model set here (also another runtime) | Yes | Yes, both members |
| New conversations start with the folder set here | Yes | Yes, both members |
| Conversations you already have keep theirs: model and runtime | Yes, also after a restart | Yes, also a member starting later, after a restart |
| Conversations you already have keep theirs: folder | Yes, also after a restart and after a switch in the chat | Yes |
| A chat that shows its model can be switched there | Yes, to the other runtime; Configure unchanged | Not driven here (autobyteus-844's behavior, unchanged) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-05, API-06 | Proven | |
| AC-002 | Yes | API-01, API-06, API-10 | Proven | |
| AC-003 | Yes | API-01 | Proven | |
| AC-004 | Yes | API-01, API-07, API-08 | Proven | |
| AC-005 | Yes | API-01, API-06, API-07 | Proven | |
| AC-006 | No | API-01 | Proven | |
| AC-007 | Yes | API-06, API-10, API-11 | Proven | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | All cases | A switch in a team member's chat was not driven | A team chat page |
| Changed-boundary execution directness | 95% | 100% | API-06, 07, 10: the built web app and the production phone bundle | None | |
| Cross-boundary integration realism and mock gap | 90% | 95% | API-10, 11: real node, application backend and chat | Replies are scripted; no real provider | A real provider, which decides nothing about this claim |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | Fixture application; the three in-repository applications pass Configure's values on | An application that builds its own launch settings would not follow Configure | Out of this ticket's reach |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | API-07 (cannot run), API-10 (restart), API-11 (later member), API-01 (refused and held Save) | None material | |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | Screens checked on desktop web and phone, both languages | No physical phone or Safari; plain wrapping text | A real phone |
| Durable regression coverage quality and relevance | 95% | 95% | Component specs with the real catalog; MSP-86-1 with a base control | The behavior the sentence describes has its durable tests with autobyteus-844, not with this text | |

- Overall post-repository confidence: 91%
- Overall final confidence: 96%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none material. One known limit, already recorded as FU-002 and not reproduced here: an application that starts its conversation when the chat opens fixes the model then, so a change made before the first message does not reach that empty chat.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Browser` and `Live API`
- Gap it addressed: the sentence names the folder, sits above teams and speaks of conversations one already has; only a change of model within one runtime, for one agent, without a restart, had been tried. The user's own case was a change of runtime.
- Browser validation: needed for the chat and Configure (API-10); the team case needs none (API-11).

## Desktop Application Validation

- Approach executed: browser and phone bundle, as planned; no desktop instance
- Cases proving web-equivalent behavior: API-06, API-10
- Effect on any already-running desktop application: `None`
- Behavior not directly proven: none that this change touches (renderer text only)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: none
- Upstream recipient notified: none

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes` (commit `8882f18e94`)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-applications-789-cases.mjs` (`MSP-86-1`) | Added | API-07 | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-781-cases.mjs` | Updated (passes the output folder to the module) | API-07 | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | Updated (header lists the case) | API-07 | |

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity | The repository's scripted CLI | No account or cost; the claim is about what AutoByteus launches | None for this claim |
| A second model provider | Stand-in OpenAI-compatible endpoint for the AutoByteus runtime | Same | None for this claim |
| Desktop (Configure's Save in the team case) | The same `PUT` Configure sends | No browser needed for stored values | The team editor's own clicks are not exercised |
| The coordinator's hand-off (team case) | The application sends the second member its message | A scripted model does not hand off | The member's start path differs only in who sends |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test nodes, web servers, browsers, stand-in endpoint, temp roots | Yes | Stopped and removed by each probe | No process of this run is left |
| `/tmp/ab86e`, scratch `HOME` and `TMPDIR` | Yes | Removed | Done |
| `autobyteus-application-frontend-sdk/dist` (built for the phone applications) | Yes | Removed | The two other untracked `*/dist/` folders were there before; not committed |
| Phone bundle (`autobyteus-web/dist`, `dist-mobile`, ignored by git) | No, existed before | Rebuilt from the branch's source after the base control | Holds the branch's build |
| Base source checked out for API-08 | Yes | `git checkout HEAD` of the four files | `git status` clean for them |
| `probes/api-e2e-*.mjs` | Yes | Kept in the ticket folder | |
| Temporary diagnostic in the phone case | Yes | Removed before the commit | |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: delivery (direct low-risk route)
- Notes: the two harness suites the implementation reported red before this ticket (`test:conversation-order`, `test:native-input-history`; already filed) were not rerun: the branch changes nothing they read.
