# API/E2E Execution Coverage Report: autobyteus-961

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; Code Reviewer's Pass (CRR-001), then the Solution Designer's merge instruction, DEC-009, and DEC-010, which replaces it
- Prior round reviewed: none
- Base merged since the prior round: N/A
- Deviations from the investigation's plan, and why: (1) `ENG-03` not run: `UPG-03`/`UPG-04` ran the same update with the merged package on the released app's own data; (2) `APP-03` added during the run, and written into the plan after its first screenshot had been taken; (3) `REU-09` added at the end of the round, for the Shared folders route on engine 1.0.0; (4) `LNX-01` not run (DEC-010)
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
| ENV-1 | E `1d26e8f76f` (fresh clone) | macOS 26.7.5 arm64 (M1 Max) | Node 22.24.0 from nodejs.org, checksum checked | `env -i`, scratch HOME |
| ENV-2 | server `3b1ad430c5` (APFS clone at a short path, built), E `1d26e8f76f` | Same | Node 22.23.1; a real engine virtual machine | `env -i`, scratch HOME, checksum-verified pinned downloads |
| ENV-3 | released AutoByteus `v1.5.20` (official macOS arm64 zip, notarized), engine 1.0.0 from the public catalog | Same | Isolated instance on its own data folder | Scratch HOME; model key saved into this node from the test vault |
| ENV-4 | this ticket's desktop build `1.5.21-beta.14` (server `3b1ad430c5`, web the same), on ENV-3's data folder; engine 1.0.0, then 2.0.0 packed from E `1d26e8f76f` | Same | Locally packaged, not signed for release | Own test catalog with its own signing key (`AUTOBYTEUS_EXTENSIONS_CATALOG_URL`/`_PUBLIC_KEY`), local test login page; model `gpt-5.5`, native runtime |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-001; AC-002 | Editor's tool list | IMP-07, IMP-03 | - | Pass | handoff rows | - | Server source unchanged since they ran (`a59c485884` differs from `d3ad6cc557` by one type-only edit; `3b1ad430c5` is documents only) |
| REU-02 | UC-002; AC-004 | Gateway and Agent Tools MCP | IMP-06, IMP-03 | - | Pass | handoff rows | - | Same |
| REU-03 | UC-004; AC-006 | Application runs | IMP-05, IMP-04, IMP-03 | - | Pass | handoff rows | - | Same |
| REU-04 | UC-002; AC-003, SR-007 | Kit on native and MCP, test extension | IMP-04, IMP-28, IMP-03 | - | Pass | handoff rows | - | Same |
| REU-05 | Union groups | Typecheck, catalog, unit, integration, E2E groups, module cycles | IMP-01, 02, 03, 11, 14, 24, 25, 27 | - | Pass | handoff rows | - | Same. The 8 `test:conversation-order` failures (IMP-26) fail the same on the base and are filed (autobyteus-953 FU-004) |
| REU-06 | UC-009; AC-011 | Web card, journal | IMP-12, IMP-03 | - | Pass | handoff rows | - | Same |
| REU-07 | UC-002, UC-003; AC-003, AC-005 | Computers on a running engine, computers with AutoByteus | IMP-19, 21, 22, 23 | - | Pass (`CMP-05` see Notes) | handoff rows | - | Ran on `fa44233`. Their own steps start, stop and update no engine, and the merged change runs only when an engine command is cancelled or timed out. `CMP-05` failed with the OpenAI model on one text: the relay refused with 403 and nothing reached a provider, but the OpenAI SDK keeps only `error.message`, so the code name is missing. This ticket changes neither the relay nor the model clients |
| REU-08 | UC-001; REQ-006 | Skill commands in a real computer | IMP-16 | - | Pass | handoff rows | - | Skill file unchanged |
| REU-09 | UC-005; AC-008 | Engine 1.0.0 on the new node: the routes behind Settings and the Computers tab | IMP-20 (`UPD-01`) | - | Pass | handoff rows | - | Since it ran, server source changed by one type-only edit; engine 1.0.0 is the released tag |
| EXT-01 | REQ-002; release proof | E package and tests | Fresh clone; `npm test`; `node scripts/pack.mjs computer-engine --expect-version 2.0.0` | ENV-1 | Pass | `EXT-01-extensions-fresh-start.txt` | `# pass 265`, `# fail 0`; `computer-engine-2.0.0.tar.gz: OK` | The one skip is a Desktop Control case that needs `/usr/bin/python3` |
| DC-01 | SR-007 | Real Desktop Control server part to the native model's reading | Probe: each tool's answer with a scripted session program, then through `withExtensionAgentTools` and the provider formatter | ENV-2 | Pass | `DC-01-desktop-control-native-answers.txt`, `DC-01-probe.test.ts.txt` | `click click_on_desktop 88 -> 13: {"done":true}`; `Tests  7 passed (7)` | No desktop and no model: the answers are the real handlers' |
| ENG-01 | UC-007, UC-008 | Real engine, merged package | `computer-engine-live` | ENV-2 | Pass | `ENG-01-computer-engine-live.txt`, `ENG-01-CEL-10.json`, `ENG-01-CEL-11.json`, `ENG-01-CEL-13.json` | `Tests  14 passed (14)` | Includes the cases the merged command-runner change reaches |
| ENG-02 | UC-007, UC-008; REQ-005 | Real engine, merged package | `computer-engine-shared-kept-live -t MKC` | ENV-2 | Pass | `ENG-02-kept-computers-live.txt`, `ENG-02-MKC-04.json` | `Tests  6 passed \| 13 skipped (19)` | `SKL-01..12` not run: this ticket does not change sharing |
| UPG-01 | UC-002, UC-005, UC-007, UC-010; AC-007, AC-012 (stable) | Released app, released engine | Install engine 1.0.0; an agent makes `Research` with a shared folder, writes a file, uses all five tools and three refusals; the user signs in on its screen; load Agent Package Creator and use its tools | ENV-3 | Pass | `UPG-01-released-app-answers.txt`, `UPG-01-records-before-update.json`, `UPG-01-released-app-engine-100-on.png`, `UPG-01-released-app-signed-in-on-Research.png` | `kept-961`, `shared-961`; `== Agent Package Creator` create, run, destroy | This is the "before" state for UPG-02..05 |
| UPG-02 | UC-006; AC-009 | Released app, catalog with 2.0.0 | Restart on the same data; use `Research`; start a second, fresh data folder | ENV-3 | Pass | `UPG-02-released-app-new-catalog-installed.png`, `UPG-02-released-app-login-after-restart.png`, `UPG-02-released-app-fresh-node-needs-newer.png` | `2.0.0 needs a newer AutoByteus` on the installed 1.0.0, which still runs; fresh folder: `Needs a newer AutoByteus`, no Install button | - |
| UPG-03 | UC-005, UC-008, UC-010; AC-008 | New app, engine 1.0.0 | Start the new build on the released app's data; Settings card, Computers tab, Start, screen control, both agents, Computer Desk page and its agent | ENV-4 | Pass | `UPG-03-new-app-engine-100.txt`, `...-offers-update.png`, `...-old-agent-and-computers-tab.png`, `...-screen-login.png`, `...-computer-desk-page.png` | `Update to 2.0.0`; `No searchable tool matches "computer"`; `No longer available: create_computer, ...` | Agent Package Creator (which ticks the engine) starts too; its unresolved skill name is only logged |
| UPG-04 | UC-007; AC-007 (Mac) | Update of the app, then of the engine | `Update to 2.0.0` in Settings with `Research` running; start it from the Computers tab; read its file through a ticked agent | ENV-4 | Pass | `UPG-04-after-update.txt`, `UPG-04-update-confirm.png`, `UPG-04-engine-200-on.png`, `UPG-04-after-both-updates-login.png` | Record fields `same`; `kept-961\nshared-961`; `Signed in as tester-961` | - |
| UPG-05 | UC-009; AC-011 | Conversation from the released app, and new ones | `Open computer` on the old and a new card; watch the Computers tab while an agent creates and destroys; compare journal lines | ENV-4 | Pass | `UPG-05-old-conversation-open-computer.png`, `UPG-05-new-conversation-open-computer-and-tab.png`, `UPG-05-new-conversation-temporary-computer-live-in-tab.png` | The Computers tab opens with `Research` in View only; a temporary tile appears and goes | Journal lines `Create computer "…" → ok`, `Run in computer …`, `Stop computer …`, `Destroy computer …` have the same shape on both versions |
| APP-01 | UC-001; AC-001, AC-002 | Agent editor and runs in the new app | Tick in the editor; pickers; untick; new run; engine Off and On; re-tick | ENV-4 | Pass | `APP-01-editor-kit-5-tools-1-skill.png`, `APP-01-editor-tool-and-skill-pickers-without-computers.png`, `APP-01-agent-page-ticked.png`, `APP-01-engine-off-editor-row.png`, `APP-01-notices.txt` | `5 tools, 1 skill`; `No matching items`; `Turned off. Turn it on in Settings → Extensions.` with the tick kept | In a running conversation the tools change with the next message and the skill's notice comes with the message after (one notice per message, autobyteus-460) |
| APP-02 | UC-010; AC-012 (new) | Agent Package Creator's published definition on the new app | A new run after the update: run a command in `Research`, list its skills and computer tools | ENV-4 | Pass | `UPG-04-after-update.txt`, `APP-02-agent-package-creator-log.txt` | All five tools (two are not in its `toolNames`) and `autobyteus-computers` from `extensions/computer-engine/package/skills/` | The log still records its kept names as missing (observation O-1) |
| LIVE-01 | UC-001, UC-002; AC-010, AC-003 | Native runtime, real model, only the tick | A plain task with a computer to keep; then a one-off task, typed in the app | ENV-4 | Pass | `LIVE-01-native-transcript.txt`, `LIVE-01-native-agent-screenshot.png`, `UPG-05-new-conversation-open-computer-and-tab.png` | `create_computer {"name": "Portal"}` then `stop_computer`; `create_computer {}` then `destroy_computer` | It read the skill and drove the computer's visible Chromium as the skill teaches |
| LIVE-02 | UC-001, UC-002; AC-010, AC-003 | Codex runtime, real model, only the tick | The same two tasks as `LIVE-01` | ENV-4 | Pass | `LIVE-02-codex-transcript.txt`, `LIVE-02-codex-agent-screenshot.png` | `create_computer {"name": "Gallery"}` then `stop_computer`; `create_computer {}` then `destroy_computer` | Codex `gpt-6.1-terra` through a throwaway `CODEX_HOME` linked to the host login |
| LIVE-03 | UC-002; AC-003, AC-004 | Every tool and refusal, native and Codex | Create (temporary, named, shared folder), run, list, stop, destroy; each refusal; compare with `UPG-01`'s answers and declarations | ENV-4 | Pass | `LIVE-03-native-answers.txt`, `LIVE-03-codex-answers.txt`, `LIVE-03-tool-declarations.txt` | `same fields in every answer; same codes`; `create_computer: 1 difference(s)` (`Studio's Computers tab` to `the Computers tab`); 0 for the others | Codex sent `argv` as JSON text and it was accepted. Computers with AutoByteus are not repeated here: `REU-07` (IMP-22) covers them |
| DESK-01 | UC-003; AC-005 | Computer Desk, live | Import the sample, choose the model on its setup page; ask for a temporary computer, then a named one and one of the user's; Remove on the page | ENV-4 | Pass | `DESK-01-computer-desk.txt`, `DESK-01-page-temporary-computer-screen.png`, `DESK-01-page-removed-event.png` | `create_computer {}`; `"code":"COMPUTER_NOT_YOURS"` twice; `removed (removed_by_application)` | - |
| APP-03 | UC-008 | Settings computer list, new app, engine 2.0.0 | Show settings on the Computer Engine card; Delete `Atelier` from its menu and confirm | ENV-4 | Pass | `APP-03-settings-computer-list.png`, `APP-03-delete-confirm.png`, `APP-03-settings-after-delete.png` | Five computers before, `Atelier` gone after; `Its workspace folder stays on this computer.` | The list holds the computers agents made |
| ENG-03 | UC-007; AC-007 | Engine update on a test node | - | - | Not Tested | - | - | Superseded, not run: see Deviations |
| LNX-01 | UC-007, UC-002; AC-007 on Linux | Linux x86_64 with KVM | - | - | Not Tested | - | - | DEC-010 (the user): the Linux side checks the released beta (`linux-check-request.md`). Nothing ran on Linux |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | APP-01, LIVE-01 | Proven. After an untick the tools are gone on the next turn and a new conversation has neither tools nor skill; a running conversation gets the skill's removal notice one message later (O-2) | - |
| AC-002 | Yes | APP-01, REU-01 | Proven | - |
| AC-003 | Yes | LIVE-03, REU-04, REU-07 (with AutoByteus: IMP-22) | Proven | - |
| AC-004 | No | REU-02, LIVE-03 (Codex) | Proven | - |
| AC-005 | Yes | DESK-01 | Proven | - |
| AC-006 | Yes | REU-03 | Proven | - |
| AC-007 | Yes | Mac: UPG-01, UPG-03, UPG-04. Linux: none | Proven on Mac. Linux part: Accepted Unverified Risk (DEC-010) | Untested on Linux x86_64: the engine update with a kept computer, and an agent's five tools. No such machine here, the Windows test PC was off the network, and DEC-009's node ran nothing before the user chose to check after the release |
| AC-008 | Yes | UPG-03, REU-09 | Proven. The card, Computers tab, screen and login were used on engine 1.0.0. The list behind the card's `Show settings` was not opened on 1.0.0: its routes answered there (REU-09), and APP-03 used that screen on 2.0.0 | - |
| AC-009 | Yes | UPG-02, REU-05 | Proven | - |
| AC-010 | No | LIVE-01, LIVE-02 | Proven | - |
| AC-011 | No | UPG-05, REU-06 | Proven | - |
| AC-012 | Yes | UPG-01 (stable), APP-02 (new) | Proven | - |
| AC-013 | No | - | Not Proven | Delivery writes the release notes |

## Validation Confidence Scorecard (Mandatory)

Post-repository: the `REU` rows and `EXT-01`. Final: with `DC-01`, the engine suites, the released-to-new app
journey, the live model runs and Computer Desk.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | UPG, APP, LIVE, DESK | Computers with AutoByteus rest on the implementation's recorded live run (REU-07); the two notes on AC-001 and AC-008 | - |
| Changed-boundary execution directness | 90% | 98% | UPG-03..05, APP-01, LIVE-01..03, ENG-01..02 | Real package, real engine, real app, real models on a Mac | - |
| Cross-boundary integration realism and mock gap | 75% | 95% | Same, DESK-01, DC-01 | Desktop Control's desktop is scripted in DC-01 (it installs on Linux only); no live Claude turn | A Linux desktop |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | UPG-01..04 (released app and engine, real old data) | Build packaged locally; test catalog | The released beta |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | ENG-01, ENG-02, APP-01, LIVE-03, DESK-01 | Negligible on a Mac | - |
| User-surface, browser, and desktop-shell confidence | 50% | 98% | UPG, APP, DESK | A Codex card shows a refusal's message only, as before | - |
| Durable regression coverage quality and relevance | 95% | 95% | EXT-01, REU-01..09 | The released-to-new update is not a suite: it needs released binaries | - |

- Overall post-repository confidence: 79%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories, without the part DEC-010 accepted as unverified
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none above negligible on a Mac; Linux x86_64 is untested (DEC-010)

## Broader Validation Decision (Mandatory)

- Decision: `Required` (run on a Mac)
- Execution mode: `Project Desktop Validation`, `Live API`, `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: repository runs never went from the released app
  and engine to this build and package, and never showed the tick, the cards or an application's page to a real model
- Browser validation needed, and why or why not: the desktop renderer was driven in the isolated app; no separate browser run
- If `Not Required`: N/A
- If `Blocked`: N/A. Linux x86_64 was not run: DEC-010 moves that check to after the release

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: as planned. The released `v1.5.20` app, then this
  build, each started by `isolated-app` on folders of this run, driven through the app's own renderer
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: UPG-01..05, APP-01..03,
  DESK-01 (renderer); UPG-02, UPG-04 (restart and update). The ticket changes no shell behavior
- Effect on any already-running desktop application: `None`; the installed app and `~/.autobyteus` were not opened
- Behavior not directly proven and its confidence consequence: the desktop app, engine update and tools on Linux
  (DEC-010, accepted)

## Persisted-Data Transition Checks

- Approved persisted-data decision: Directly Usable — No Migration
- Representative existing data used: a kept computer with a file, a browser login and a shared folder, made by the
  released app with the released engine 1.0.0
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: UPG-01, UPG-03, UPG-04
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: a kept computer through the update on Linux (DEC-010, accepted)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (Agent Package Creator's definition
  names both the old names and the tick, as AC-012 asks; this is package data, not a runtime branch)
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
| Extension catalog | Own signed catalog on `127.0.0.1` serving 1.0.0 and 2.0.0 | 2.0.0 is not released | The published catalog's own signing is Delivery's |
| Website login | Local page with a persistent cookie, made-up user | No real account | None material |
| Desktop Control's desktop (DC-01) | Scripted session program behind the real server part | The extension installs on `linux-x64` only | Answer form only, which is what the case proves |

## Observations (No Failure)

- O-1: For Agent Package Creator the new version logs, at `ERROR` level, `Tool '…' … not found in registry. Skipping.`
  and `Skill 'autobyteus-computers' … could not be resolved`, then supplies all five tools and the skill from the tick
  (`APP-02-agent-package-creator-log.txt`). No user-visible effect.
- O-2: After an untick, a running conversation's tools change with the next message and the skill notice comes with the
  one after (one notice per message); the conversation's system prompt keeps listing the skill. Existing behavior.
- O-3: A Codex run card shows a refusal's message without its code. The released tools returned the same
  `{"error":{"code","message"}}` form and the converter is unchanged. Codex is handed both.
- O-4: `REU-07` `CMP-05`: the OpenAI SDK drops the code name from the relay's refusal. Not this ticket's code.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated apps (released and new) and their engines | Yes | `isolated-app stop`; data folders deleted | No app or engine process of this run left |
| Test catalog and login server | Yes | Stopped | Done |
| Test vault sharing node (PID 32475) | Yes | Killed by PID after checking nothing was connected | Done |
| Built server clone, released app copy, engine downloads, Node 22.24.0, scratch homes, throwaway `CODEX_HOME`, DC-01 probe | Yes | Deleted by exact name under `/private/tmp/aq961`; the host's Codex login file is untouched | Done |
| Logs, case outputs and journey scripts in `/private/tmp/aq961` | Yes | Deleted at the end of the round; the proof is in `evidence/` | Done |
| Merge of `origin/main` into the extensions branch (`1d26e8f76f`, local) | Yes | Kept: the tree under validation | Kept |

## Latest Authoritative Result

- Result: `Pass` on server `3b1ad430c5` (source `a59c485884`), extensions `1d26e8f76f`, agents `650d4a4`. No defect of
  this ticket found
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-007's Linux part, Accepted
  Unverified Risk (DEC-010); AC-013, Not Proven here because Delivery writes the release notes
- Evidence decisions requested: AC-007 on Linux, 2026-12-26: DEC-009 (arranged node), replaced by DEC-010 (check after
  the release)
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules`: in the handoff message
- Notes for the later stages: these results hold for the trees above. `personal` has moved (`release-request.md`), and
  autobyteus-extensions `main` has Desktop Control 2.0.1, which DC-01 did not run. Where the merge meets the extension
  description, manager, composition or server part host, the cases that exercise them are EXT-01, DC-01, ENG-01,
  REU-04, REU-05, APP-01 and UPG-02/03
