# API/E2E Execution Coverage Report: autobyteus-961

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; Code Reviewer's Pass on the merged state (CRR-003, `IR-002`). Closed after the upgrade journey on
  the Solution Designer's instruction of 2026-12-26: the beta is urgent, finish the upgrade case, then close with no
  further cases unless a result gives a reason, and reuse round 1 for what the merges did not touch
- Prior round reviewed: 1 (`API-REV-001`, `Pass`, 96%). It had no failure
- Base merged since the prior round: `Yes`. `personal` (autobyteus-965, 959, 935, 94, 97) in `474f4fbf20` and
  `bef6cb0365`; autobyteus-extensions `main` (Desktop Control 2.0.1) in `27a54b9`
- Deviations from the investigation's plan, and why: (1) `APP-01..03`, `LIVE-01`, `LIVE-02`, `TEAM-01` and `DESK-01`
  not run on the merged state (the instruction above); (2) in `UPG-04` the update was confirmed while `Research` was
  `Starting…`, not yet running; (3) in `UPG-01` the shared folder was added by the request the panel sends, because the
  operating system's folder picker cannot be driven; (4) in `UPG-03` the second agent got the tick in its definition, as a
  published package sets it, because with engine 1.0.0 the editor has nothing to tick
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-961-computer-engine-agent-kit/tickets/in-progress/autobyteus-961-computer-engine-agent-kit/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` (no durable test was added, changed or removed by API/E2E)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1..4 | Round 1: server `3b1ad430c5` (source `a59c485884`), E `1d26e8f76f`, agents `650d4a4` | macOS 26.7.5 arm64 (M1 Max) | Released app `v1.5.20`, then that tree's build | As `API-REV-001` records; rows below marked "round 1" ran there |
| ENV-5 | server `673be21656` (source `bef6cb0365`), clone at a short path, built by `build:electron:mac` (`1.5.21-beta.15`); E `27a54b9` | Same | Node 22.23.1; real engine virtual machine; `claude` 2.1.358 | `env -i`, scratch HOME, checksum-verified pinned downloads |
| ENV-6 | released AutoByteus `v1.5.20` (official macOS arm64 zip, notarized), engine 1.0.0 from the public catalog | Same | Isolated instance on a new data folder | Scratch HOME; model key from the test vault; `gpt-5.5`, native runtime |
| ENV-7 | the ENV-5 desktop build on ENV-6's data folder; engine 1.0.0, then 2.0.0 packed from E `27a54b9` | Same | Locally packaged, not signed for release | Own signed test catalog on `127.0.0.1`, local test login page |

Agents under validation in round 2: `211cbe3` (only Project Task Manager text since `650d4a4`). The 2.0.0 package packed
from `27a54b9` is byte-identical to round 1's (sha256 `6f8f874f89d96d9126ce3bb2c58513e6c25d79cabb609eb6d2e6dd3ad7865450`).

## Cases

Round 2 results first, then round 1 results that stand, then cases not run on the merged state.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-10 | UC-001 to UC-010 | Repository checks on the merged commit | Implementation's IMP-29 to IMP-37 on `bef6cb0365` | - | Pass (reused) | `IMP-29..37-*` | Unit 4858, integration 84, E2E 101, Team tools 14, real runtimes on a scripted model 15, live Codex kit 2 | Only ticket files changed since. The one red (IMP-37, case D-19) fails the same on `personal` and is filed (autobyteus-834 `FU-834-05`) |
| REU-11 | REQ-002; release proof | E package and tests on `27a54b9` | Delivery's `npm test` and pack (`DR-001`); my own pack | - | Pass (reused) | `release-deployment-report.md` | `267` pass; pack sha256 as above | - |
| ENG-01 | UC-007, UC-008 | Real engine on the merged server | `RUN_COMPUTER_ENGINE_LIVE_E2E=1 … vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts` | ENV-5 | Pass | `ENG-01-round2-computer-engine-live-merged.txt` | `Tests 14 passed (14)` | No VM left afterwards |
| CLA-01 | UC-001, UC-002; AC-001, AC-002, AC-006 (a user's run) | Real Claude program on the merged built server, test extension, only the model scripted | New probe: tick, restart, tick and untick on a running agent, a Team member | ENV-5 | Pass | `CLA-01-real-claude-merged.txt`, `CLA-01-requests.json`, `CLA-01-probe.ts.txt` | `3 passed`; tool offered once; same picture bytes; after untick the call is refused and never reaches the extension | Scratch probe, not a repository test |
| UPG-01 | UC-007; before-state of AC-007 | Released app, released engine | Install 1.0.0; add `team-docs`; an agent makes `Research`, writes a file, opens the login page; sign in on its screen | ENV-6 | Pass | `UPG-01-round2-released-app.txt`, `UPG-01-round2-released-app-signed-in.png` | `kept-961r2`, `team readme for 961`, `Signed in as tester-961` | - |
| UPG-03 | UC-005, UC-008, UC-010; AC-008, AC-002 | Merged build, engine 1.0.0 | Start the merged build on that data; Extensions card; Show settings; editor; ask both agents for computers | ENV-7 | Pass | `UPG-03-round2-merged-app-engine-100.txt`, `UPG-03-round2-merged-app-engine-100-settings.png` | `2.0.0 available`, `Update to 2.0.0`; list shows `team-docs` and `Research`; `NO-TOOL` from both | `Show settings` on engine 1.0.0 was not opened in round 1; it is now. The Computers tab's screen on 1.0.0 stands from round 1 |
| UPG-04 | UC-007; AC-007 (Mac), AC-001 (card), AC-010 (part) | Engine update in the merged build | Start `Research`, confirm `Update to 2.0.0`; a ticked agent lists, reads the file, reopens the login page; open the screen | ENV-7 | Pass | `UPG-04-round2-after-update.txt`, `UPG-04-round2-update-confirm.png`, `UPG-04-round2-engine-200-on.png`, `UPG-04-round2-after-update-signed-in.png` | Record fields `same`; `kept-961r2`; `Signed in as tester-961`; `Gives agents: 5 tools and 1 skill` | Pressed while `Research` was `Starting…`: the start stopped, the update completed, `Research` was `Stopped` and started at the next use |
| DC-01 | SR-007 | Desktop Control server part to the native model's reading | Round 1 probe | ENV-2 | Pass (round 1) | `DC-01-desktop-control-native-answers.txt` | `Tests 7 passed (7)` | Stands: 2.0.1 adds only `requires` to its manifest; server part, gateway and adapter unchanged |
| ENG-02 | UC-007, UC-008; REQ-005 | Kept computers, real engine | Round 1 | ENV-2 | Pass (round 1) | `ENG-02-kept-computers-live.txt` | `6 passed` | Stands: no computer source changed by the merges |
| UPG-02 | UC-006; AC-009 | Released app with a 2.0.0 catalog | Round 1 | ENV-3 | Pass (round 1) | `UPG-02-released-app-*.png` | `needs a newer AutoByteus` | Stands: released app and engine entry unchanged |
| UPG-05 | UC-009; AC-011 | Old and new conversations | Round 1 | ENV-4 | Pass (round 1) | `UPG-05-*.png` | Computers tab opens from an old card | Stands: computer card and journal lines unchanged |
| LIVE-03 | UC-002; AC-003, AC-004 | Every tool and refusal, native and Codex | Round 1 | ENV-4 | Pass (round 1) | `LIVE-03-*.txt` | Same fields and codes as the released app | Stands: gateway, declarations, refusal texts and computer code unchanged |
| REU-01..09 | AC-001 to AC-011 | Implementation checks on the first implementation | Round 1 reuse | - | Pass (round 1) | handoff rows | - | On the merged commit, `REU-10` |
| EXT-01 | REQ-002 | E package and tests on `1d26e8f76f` | Round 1 | ENV-1 | Pass (round 1) | `EXT-01-extensions-fresh-start.txt` | - | On `27a54b9`, `REU-11` |
| APP-01 | UC-001; AC-001, AC-002 | Editor tick, use, untick, engine off and on | - | - | Not Tested on the merged state (round 1: Pass) | `APP-01-*` | - | On the merged state: the editor's Extensions field is unchanged by the merge (its Tools field changed); tick and untick ran in `CLA-01` and the live Codex kit (IMP-36); engine off in `ENG-01` CEL-06. The click in the merged editor was not made |
| APP-02 | UC-010; AC-012 (new) | Agent Package Creator | - | - | Not Tested on the merged state (round 1: Pass) | `APP-02-*` | - | Its definition is unchanged; it gets the tools by the same tick as `UPG-04`'s agent |
| APP-03 | UC-008 | Settings list and delete | - | - | Not Tested on the merged state (round 1: Pass) | `APP-03-*` | - | The list was shown on the merged build in `UPG-03`/`04`; delete was not used there. The list's components are unchanged |
| LIVE-01 | UC-001, UC-002; AC-010 | Native, real model, whole task | - | - | Not Tested on the merged state (round 1: Pass) | `LIVE-01-*` | - | On the merged build `UPG-04`'s native agent read the skill, listed and ran; it did not create, stop or destroy. The skill is unchanged |
| LIVE-02 | Same | Codex, real model, whole task | - | - | Not Tested on the merged state (round 1: Pass) | `LIVE-02-*` | - | Real Codex took a test extension's tool and skill on the merged commit (IMP-36); not the engine's |
| TEAM-01 | UC-001, UC-002 | A Team with a Team tool, member ticks the engine, real model | - | - | Not Tested | - | - | Part covered by `CLA-01-T`: a Team member was offered the Team's tool and the extension's tool once each (scripted model, test extension) |
| DESK-01 | UC-003; AC-005 | Computer Desk live | - | - | Not Tested on the merged state (round 1: Pass) | `DESK-01-*` | - | The sample and computer code are unchanged by the merges; the application definition validator and tool exposure changed. Applications' agents got extension tools on the merged commit (IMP-33, `extension-agent-kit-application-runs`, 4 passed) |
| ENG-03 | UC-007; AC-007 | Engine update on a test node | - | - | Not Tested | - | - | Superseded by `UPG-03`/`04` |
| LNX-01 | UC-007, UC-002; AC-007 on Linux | Linux x86_64 with KVM | - | - | Not Tested | - | - | DEC-010 (the user): the Linux side checks the released beta (`linux-check-request.md`). Nothing ran on Linux |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | Merged: CLA-01, UPG-04, REU-10 (IMP-36). Round 1: APP-01, LIVE-01 | Proven. The whole journey in the app (click the tick, agent makes a computer, untick) ran in round 1; on the merged state its parts ran separately, and the click was not repeated. A running conversation gets the skill's removal notice one message after the tools' (O-2) | - |
| AC-002 | Yes | UPG-03, CLA-01 (B, unticked), REU-10 | Proven | - |
| AC-003 | Yes | REU-10, ENG-01; round 1 LIVE-03, REU-07 | Proven | - |
| AC-004 | No | REU-10; round 1 LIVE-03 | Proven | - |
| AC-005 | Yes | Round 1 DESK-01; merged: REU-10 (IMP-33, application runs) | Proven. Computer Desk live ran before the merge; on the merged commit applications' agents were proven at repository level with a test extension | - |
| AC-006 | Yes | REU-10 (IMP-31, IMP-33) | Proven | - |
| AC-007 | Yes | Mac: UPG-01, UPG-03, UPG-04 (merged). Linux: none | Proven on Mac. Linux part: Accepted Unverified Risk (DEC-010) | Untested on Linux x86_64: the engine update with a kept computer, and an agent's five tools |
| AC-008 | Yes | UPG-03 (merged): card, settings with the list, no tools. Computers tab and screen on 1.0.0: round 1 UPG-03 | Proven | - |
| AC-009 | Yes | Round 1 UPG-02; REU-10 | Proven | - |
| AC-010 | No | Round 1 LIVE-01, LIVE-02 | Proven (round 1) | - |
| AC-011 | No | Round 1 UPG-05; REU-10 | Proven | - |
| AC-012 | Yes | Round 1 UPG-01 (stable), APP-02 (new); merged: the same tick path in UPG-04 | Proven. Agent Package Creator itself was not run again after the merge; its definition is unchanged | - |
| AC-013 | No | - | Not Proven | Delivery writes the release notes |

## Validation Confidence Scorecard (Mandatory)

Post-repository: `REU-10`, `REU-11`. Final: with `ENG-01`, `CLA-01`, `UPG-01/03/04` and the round 1 results that stand.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 93% | Round 1 journeys, UPG, CLA-01 | AC-001, AC-005 and AC-012 journeys in the app were not repeated after the merge | APP-01, APP-02, DESK-01 |
| Changed-boundary execution directness | 75% | 96% | ENG-01, UPG, CLA-01 | Real engine, app and Claude program on the merged build | - |
| Cross-boundary integration realism and mock gap | 90% | 93% | UPG-04 (native), IMP-36 (Codex), CLA-01 | No real model made and destroyed a computer on the merged build; Claude's model scripted | LIVE-01, LIVE-02 |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | UPG (released app and engine, real old data) | Build packaged locally; test catalog | The released beta |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 96% | ENG-01, UPG-04 (update during a start), CLA-01 (restart, untick) | Negligible on a Mac | - |
| User-surface, browser, and desktop-shell confidence | 50% | 92% | UPG-03/04 screens | Not used on the merged build: the editor's tick, deleting a computer, Computer Desk's page | APP-01, APP-03, DESK-01 |
| Durable regression coverage quality and relevance | 95% | 95% | REU-10, REU-11 | The released-to-new update is not a suite: it needs released binaries | - |

- Overall post-repository confidence: 81%
- Overall final confidence: 94%
- Calculation method: simple average of the seven categories, without the part DEC-010 accepted as unverified
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`, AC-001, AC-005 and AC-012 partly by round 1 runs on the unmerged tree (see the proof table)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%)
- Confidence-limiting residual risks: the app journeys not repeated on the merged build. They were left out on the
  Solution Designer's instruction, to release the urgent beta; no result of this round pointed to a problem in them.
  Linux x86_64 is untested (DEC-010)

## Broader Validation Decision (Mandatory)

- Decision: `Required` (run on a Mac)
- Execution mode: `Project Desktop Validation`, `Live API`, `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: after the merge no run had used the merged server
  with a real engine, the merged app on released data, or the real Claude program
- Browser validation needed, and why or why not: the desktop renderer was driven in the isolated app; no separate browser run
- If `Not Required`: N/A
- If `Blocked`: N/A. Linux x86_64 was not run: DEC-010 moves that check to after the release

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: the released `v1.5.20` app, then the merged build,
  each started by `isolated-app` on folders of this run and driven through the app's own renderer. Deviations in Round
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: UPG-03, UPG-04
  (renderer); UPG-04 (restart and update). The ticket changes no shell behavior
- Effect on any already-running desktop application: `None`; the installed app and `~/.autobyteus` were not opened
- Behavior not directly proven and its confidence consequence: the cases listed as not tested on the merged state (scored
  above); everything on Linux (DEC-010, accepted)

## Persisted-Data Transition Checks

- Approved persisted-data decision: Directly Usable — No Migration
- Representative existing data used: a kept computer with a file, a browser login and a shared folder, made by the
  released app with the released engine 1.0.0, again in round 2
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: UPG-01, UPG-03, UPG-04
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: a kept computer through the update on Linux (DEC-010, accepted)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`
- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Extension catalog | Own signed catalog on `127.0.0.1` | 2.0.0 is not released | The published catalog's own signing is Delivery's |
| Website login | Local page with a persistent cookie, made-up user | No real account | None material |
| Claude's model (CLA-01) | Scripted local model behind the real program | The test vault's Anthropic key is used up | No real Claude reply; what the program offers and returns is real |
| An extension for CLA-01 | Test extension with one tool and one skill | The probe needed a known picture and words | Not the engine's tools |

## Observations (No Failure)

- O-1: For Agent Package Creator and any agent still naming the old tools, the new version logs
  `Tool '…' … not found in registry. Skipping.` at `ERROR` level. No user-visible effect.
- O-2: After an untick, a running conversation's tools change with the next message and the skill notice comes with the
  one after (one notice per message). Existing behavior.
- O-3: A Codex run card shows a refusal's message without its code, as before.
- O-4: `REU-07` `CMP-05` (round 1): the OpenAI SDK drops the code name from the relay's refusal. Not this ticket's code.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated apps (released and merged) and their engines | Yes | `isolated-app stop` | No app, engine or VM process of this run left |
| Test catalog and login server; test vault sharing node (PID 23013) | Yes | Stopped; the node after checking nothing was connected | Done |
| Build clone, released app copy, engine downloads, probe, scratch homes, throwaway `CODEX_HOME`, data folders | Yes | `/private/tmp/aq961` deleted | Done; the host's Codex login file is untouched |

## Latest Authoritative Result

- Result: `Pass` on server `673be21656` (source `bef6cb0365`), extensions `27a54b9`, agents `211cbe3`. No defect of this
  ticket found. Confidence 94%, under the 95% target for the reason given above
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-007's Linux part, Accepted
  Unverified Risk (DEC-010); AC-013, Not Proven here because Delivery writes the release notes
- Evidence decisions requested: none in round 2
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules`: in the handoff message
- Notes for the later stages: nothing was pushed. These results hold for the trees above; `personal` had moved by ticket
  files only when round 2 started. Commits of this round use the team identity, because the computer's default author
  holds a personal address
