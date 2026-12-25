# API/E2E Execution Coverage Report: extension-tools-and-skills

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md` (lists the upstream documents)
- Revision record and current revision: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; source review PASS (CRR-002)
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` is ahead of the base `5e77d09f71` and is not merged.
- Deviations from the plan:
  - `UPG-03` and `DESK-01` went through the rendered pages (update, tick, save, reset, stop, off/on, forget), not only GraphQL.
  - `DESK-02` ran in a fresh container, because a running one takes no new mounts. It therefore also covers a first install.
  - `FRESH-01` ran in an `ubuntu:22.04` container. Earlier runs stopped on setup, not on the change: no `make` on the host; then, in the
    container, no passwd entry, the repository variable a runner sets, and Go.
  - `UPG-04` and `SUITE-01` were added to the plan during the round.
  - `LIVE-04`/`LIVE-05` were rerun after a teardown fix in the live test.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/extension-tools-and-skills/tickets/in-progress/extension-tools-and-skills/evidence` (rerun scripts in `journey-scripts/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

Product source is `4027fd4a92` everywhere (code last changed in `09f35c8ddf`; nothing outside tests and ticket files
changed since). Extensions `899aae1`. Agents `da1411d`; `d9fab51` was read, not run.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | core `4027fd4a92` + test commits | Linux x64 host | built server, Node 22.23.2 | `env -i`, temporary `HOME`, scripted LM Studio model, test-signed catalog and test extension |
| ENV-2 | same | same | real Claude (`claude` 2.1.355, signed in, haiku) | real `HOME` |
| ENV-3 | same | same | real Codex (`codex-cli` 0.180.0, ChatGPT sign-in, `gpt-6.1-terra` medium) | throwaway `CODEX_HOME` |
| ENV-4 | published beta.10 server package, then this build's server package | Docker test desktop: headless GNOME, Wayland, 1280x800 | web client of this branch (`nuxt dev`) in headless Chrome 1440x1000, `en` and `zh-CN` | public catalog, then a test-signed catalog with the packed 2.0.0; `window.electronAPI` stand-in |
| ENV-5 | this build, agents `da1411d` | fresh ENV-4 container | real Codex 0.180.0 | login mounted read-only |
| ENV-6 | clean clone of `4027fd4a92` | `ubuntu:22.04` container | Node 22, pnpm 10.28.2, Go 1.27.4 | the release job's commands |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-009 | source tree | search server `src`, core and web for the six names, the role and the classes | ENV-1 | Pass | `API-01-search.log` | `exit=0  lines=1` | the one line is the contract-version-7 history comment |
| API-02 | AC-005 to AC-008, AC-010, AC-011, AC-013 | unit, integration, web, rendered, extension live suite | Reused: `IMP-03`, `IMP-06`, `IMP-08`, `IMP-11`, `IMP-14`, `IMP-18` to `IMP-21` | — | Pass | — | — | Since the older of these runs, product code changed only in three web files (CR-001), which `IMP-18` and `IMP-20` reran. `IMP-14` ran at `899aae1`, still the extensions commit |
| API-03 | AC-001 to AC-006, AC-013; UC-002 to UC-005 | built server, native and MCP | `vitest run` on the extension e2e files | ENV-1 | Pass | `API-03-08-journey.log`, `API-03-signed-catalog.log`, `GATE-01-final-extension-tests.log`, `API-03-08-told.json`, `API-03-08-mcp-calls.jsonl` | `Tests  20 passed \| 5 skipped (25)` (final) | In the first combined run the signed-catalog file's server start timed out (240 s, loaded machine); alone 7/7; in the final combined run it passed. Cause not determined |
| API-04 | AC-004; UC-004 | restart with the extension on | EAK-07 | ENV-1 | Pass | `API-03-08-journey.log` | `EAK-07: a restart while the extension is on keeps tool and skill, and no run is told anything` | native and MCP |
| API-05 | AC-004; UC-005 | restart mid-turn | EAK-08 | ENV-1 | Pass | same | `EAK-08: a restart while a run is mid-turn: it keeps the tool and is told nothing false` | |
| API-06 | AC-003 | busy run | EAK-09 | ENV-1 | Pass | same | `EAK-09: tick, untick, off, update and remove reach a busy run within its turn` | notices arrive mid-turn |
| API-07 | UC-005 | Off while a call runs | EAK-10 | ENV-1 | Pass | same | `EAK-10: off while a call is running ends the turn, and the next call is refused` | the held call completes with its result |
| API-08 | AC-001; UC-002, UC-003 | team members | EAK-11 | ENV-1 | Pass | same | `EAK-11: in a team only the ticked member has the tool, and members hear of changes` | |
| LIVE-01 | AC-002, AC-004 | real Claude, ticked, then restart | `RUN_CLAUDE` live test, case A | ENV-2 | Pass | `LIVE-01-02-claude.log`, `LIVE-01-02-claude-turns.json` | `KIT-LIVE-claude-A` passed; `Tests  2 passed \| 3 skipped (5)` | Runs 1 and 2 failed on my assertions (`LIVE-01-claude-first-run-turns.json`, `LIVE-01-claude-second-run.log`): an unasked sign-off word, and a skill link that the base keeps until the run ends |
| LIVE-02 | AC-003 | real Claude, tick then untick mid-conversation | case B | ENV-2 | Pass | same | `KIT-LIVE-claude-B` passed | |
| LIVE-03 | AC-003 | real Claude, tick while `sleep 30` runs | temporary probe (source kept) | ENV-2 | Pass | `LIVE-03-claude-busy.json`, `LIVE-03-probe-case.ts.txt` | `"ms": 77` (notice after the tick), `"sameTurnCalls": 1` | the new tool was called in the same turn |
| LIVE-04 | AC-002, AC-004 | real Codex | case A | ENV-3 | Pass | `LIVE-04-05-codex.log`, `LIVE-04-05-codex-turns.json`, `LIVE-04-05-codex-rerun.log` | `KIT-LIVE-codex-A` passed | rerun after the teardown fix: passed, no folder left in `/tmp` |
| LIVE-05 | AC-003 | real Codex | case B | ENV-3 | Pass | same | `KIT-LIVE-codex-B` passed | |
| UPG-01 | DEC-006, AC-004 | released data on this build | beta.10 + Desktop Control 1.0.0, allow, one look; stop; start this build's server on the same data | ENV-4 | Pass | `UPG-01-upgrade.log`, `UPG-01-prompt-old.png` | `look on the new node: Error: Tool 'view_desktop' not found or configured` and `No longer available: click_on_desktop, …` | 1.0.0 stays installed, ready, "Allowed."; no errors |
| UPG-02 | UC-001, DEC-006 | card and operator pages in that state | render, `en` and `zh-CN` | ENV-4 | Pass | `UPG-02-rendered.json`, `UPG-02-card-en.png`, `UPG-02-card-zh-CN.png`, `UPG-02-card-page-en.png`, `UPG-02-operator-*.png` | `Desktop Control 1.0.0 On 2.0.0 available`; no "Gives agents" line | Judge the editor by the `:edit` texts (no Extensions section); the `editExtensionChecks` key used a wrong selector |
| UPG-03 | AC-006, AC-011, DEC-006 | update, tick, then the new operator package | Update on the card; tick and Save in the editor; reload; swap the package over a restart; untick, save, reload, "Reset to the package's setting" | ENV-4 | Pass | `UPG-03-update-tick.json`, `UPG-03-package-reset.json`, `UPG-03-card-updated.png`, `UPG-03-editor-ticked.png`, `UPG-03-editor-after-reset.png`, `UPG-03-agent-list.png`, `UPG-03-desktop-in-use.png` | `"promptUp": false`; `"afterSwap"` has `"desktopTools": []` and one tick; `"listsDesktopControl": false` | the permission survived the update; the running agent was told at each change |
| UPG-04 | REQ-009, AC-012 (second half) | published beta.10 once 2.0.0 and the new operator are out | test catalog lists 2.0.0; then the new package | ENV-4 | Pass | `UPG-04-older-node.json` | `"notAvailableReason": "newerAutoByteus"`, `"update": "needsNewerAutoByteus"` | found the gap decided as DEC-009: the new operator has no desktop tools on an older AutoByteus |
| DESK-01 | AC-010; UC-007 | node → gateway → 2.0.0 → desktop | scripted model: look, click, type, keys, drag, scroll; second run; stop sign, Resume, Off, On; idle release, Forget, Allow | ENV-4 | Pass | `DESK-01a.json`, `DESK-01b-console.log`, `DESK-01c.json`, `DESK-01d.json`, `DESK-01-extension-log.txt`, `DESK-01-*.png` | `"finalText": "typed by 2.0.0 — 中文 ✓"`; `is using the desktop now`; `The user stopped Desktop Control`; `"idleReleaseAfterSeconds": 69`; `has not allowed Desktop Control` | `01b` is console output: its script stopped at the last step (Forget is hidden while the desktop is held) |
| DESK-02 | AC-002; UC-007 | real Codex as operator | install from the card, allow, one task | ENV-5 | Pass | `DESK-02-codex.json`, `DESK-02-prompt.png`, `DESK-02-after.png` | `"finalText": "codex was here"`, `"otherPresses": 0` | read both skills, looked, two clicks, typed, looked |
| FRESH-01 | build inputs; AC-009 | clean clone | the Linux x64 release job's install, checks, build and verifications; the server release job's `server-package` target | ENV-6 | Pass | `FRESH-01-release-build.log`, `FRESH-02-server-package.log` | `=== FRESH-01 DONE`; `Packaged server startup validation passed`; `files naming view_desktop or the old adapter in dist: 0` | the progress log calls the server-package part `FRESH-02`. Not run: artifact upload and production signing |
| SUITE-01 | restart-resume group | built server | `vitest run tests/e2e/restart-resume` with its two gates | ENV-1 | Pass | `SUITE-01-restart-resume.log` | `12 passed`, `20 skipped` | skipped: live provider, Docker node and external CLI gates |
| GATE-01 | my test changes | repository | test catalog, module cycles, contract dist, licensing, hygiene, server typecheck, tests that import the changed fixture | ENV-1 | Pass | `GATE-01-gates.log`, `GATE-01-fixture-users.log` | `production errors: 0`; `Tests  199 passed (199)` | the one module-cycle review line is the finding the implementer recorded and code review accepted (C-E) |

## Acceptance-Criteria Proof

| AC | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-03, API-08 | Proven | |
| AC-002 | Yes | LIVE-01, LIVE-04, DESK-02 | Proven | |
| AC-003 | Yes | API-03 (EAK-01, 03 to 06), API-06, LIVE-02, LIVE-03, LIVE-05, UPG-03, DESK-01 | Proven | |
| AC-004 | Yes | API-03 (EAK-05), API-04, API-05, LIVE-01, LIVE-04, UPG-01, UPG-03 | Proven | |
| AC-005 | Yes | API-02, UPG-03 | Proven | |
| AC-006 | Yes | API-02, UPG-03 | Proven | |
| AC-007 | No | API-02, GATE-01 (fixture users include the extension unit tests) | Proven | |
| AC-008 | Yes | API-02, GATE-01 (composition test, `GATE-01-final-extension-tests.log`) | Proven | |
| AC-009 | Yes | API-01, FRESH-01 | Proven | |
| AC-010 | Yes | DESK-01, DESK-02, API-02 (`IMP-14`) | Proven | |
| AC-011 | Yes | API-02, UPG-02, UPG-03 | Proven | The ticked row shows the extension's description where the picture has a Desktop-Control-specific sentence; the platform holds no such text |
| AC-012 | Yes | UPG-04 (second half, ahead of release) | Not Proven | The requirements assign it to Delivery after the release: the published beta installing 2.0.0 from the public catalog |
| AC-013 | Yes | API-02, UPG-03 | Proven | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 88% | 98% | all cases; AC table | AC-012 is Delivery's and is left out of the score | Delivery's check |
| Changed-boundary execution directness | 90% | 97% | API-03 to 08, DESK-01, DESK-02, UPG-03 | — | — |
| Cross-boundary integration realism and mock gap | 88% | 95% | LIVE-01 to 05, DESK-02, UPG-01 | most journeys use a scripted model; the catalog is test-signed | the public catalog (after release) |
| Environment, configuration, identity, and fixture fidelity | 82% | 92% | ENV-4 with the published beta.10 package and released operator; ENV-6 | headless GNOME in a container, not a physical desktop; macOS and Windows not run; the packaged app not opened | a real desktop; those platforms |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 96% | API-04 to 07, SUITE-01, UPG-01, DESK-01 | — | — |
| User-surface, browser, and desktop-shell confidence | 80% | 94% | UPG-02, UPG-03, DESK-01, `IMP-11`, `IMP-20` | rendered by the web client, not inside the desktop app; no narrow window or screen reader | open the packaged app |
| Durable regression coverage quality and relevance | 95% | 95% | EAK-07 to 11, the live test | live cases are gated and cost quota; the upgrade and desktop journeys are not durable | — |

- Overall post-repository confidence: 88%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from AC-012 (Delivery's by the requirements): `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: macOS, Windows and the packaged app not tried; no physical desktop.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Project Desktop Validation`, `Browser`, `Live API` (real Claude and Codex), `Lifecycle`
- Gap it addresses: the real runtimes' own tool and skill handling, the upgrade from the published beta, the real desktop path, the rendered pages on the current source and the release build.
- Browser validation: needed; the card, editor, detail and list pages changed and their states drive the upgrade.

## Desktop Application Validation

- Web-equivalent behavior: UPG-02, UPG-03, DESK-01 (card and page controls) in headless Chrome.
- Shell-specific or lifecycle behavior: none of the Electron shell changed; restart is covered on the built server; FRESH-01 builds and checks the AppImage without opening it.
- Effect on any already-running desktop application: `None`. No program touched the user's desktop.
- Not directly proven: the pages inside the packaged app.

## Persisted-Data Transition Checks

- Approved decision: `Directly Usable — No Migration`
- Representative existing data: a node data folder written by the published beta.10 with Desktop Control 1.0.0, its permission, the released operator, a run and its running-run record
- Followed without an unnecessary migration: `Yes`
- Cases: UPG-01, UPG-03
- Version-specific runtime branch, dual read/write or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none found

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `Yes`

| Path | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/extensions/extension-agent-kit-built-server.e2e.test.ts` | Updated | API-04 to API-08 | — |
| `autobyteus-server-ts/tests/fixtures/extension-packages.ts` | Updated (`hold:` keeps a call open) | API-07 | — |
| `autobyteus-server-ts/tests/e2e/extensions/extension-agent-kit-live.e2e.test.ts` | Added | LIVE-01, 02, 04, 05 | — |

Commits: `52658def19`, `a8fb9ee5c9`, `3a36d6a81f`.

- Added or updated paths attached for proportional test-code review: `Yes`
- The teardown fix (`3a36d6a81f`) was rerun with Codex only; its lines do not depend on the runtime.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model | scripted LM Studio-compatible server | exact, repeatable calls | covered by LIVE-01 to 05 and DESK-02 |
| Desktop | headless GNOME in Docker | the user's desktop must not be driven | no lock screen or app scopes; Desktop Control's desktop behaviour was tried in a VM under autobyteus-60 |
| Extension catalog | test-signed local catalog | 2.0.0 is not published | Delivery checks the public one (AC-012) |
| Agent package update | the package folder replaced over a restart | the new commit is not pushed | the update button's download is not exercised |
| Electron shell | `window.electronAPI` stand-in | browser surface | the app itself not opened |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Containers `ets-journey`, `ets-fresh` | Yes | `docker rm -f -v` / `--rm` | none left |
| Images `ets-api-e2e:run`, `:build` | Yes | `docker rmi` | removed (public `ubuntu` images kept) |
| Web dev server on 127.0.0.1:3650 | Yes | process group stopped | port free |
| Scratch folder (17 GB: owner credential of the test node, Go download, released package, clones) | Yes | removed by exact path | removed; scripts kept in `evidence/journey-scripts/` |
| LIVE-03 temporary test file | Yes | removed from the tree | copy in evidence |
| Test temporary folders in `/tmp` | Yes | the live test's fix; three leftover folders removed by name check | none left |
| Claude session folders of the test workspaces | Yes | removed by the test | none left; `~/.claude.json` may keep entries for them (not edited) |
| Host `~/.codex/auth.json` | No | linked or mounted read-only | unchanged (same modification time) |

## Observations (not failures)

- The released Desktop Control 1.0.0's own settings text still says the Computer Use Operator has the desktop tools until the person updates the extension.
- Off releases the desktop at once; after an untick the run's session stays until the two-minute idle release.
- A native run cut by a restart is told `Reason: user_interrupt`; that note is in `autobyteus-ts`, which this ticket does not change.
- `d9fab51` (one skill sentence, DEC-009) was read, not run. A current AutoByteus lists a ticked extension in every state the node knows (`AgentExtensionsField.vue`), so the sentence's "no Extensions section" means an older one.

## Preliminary Classification

`None` (no failing case).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: AC-012 (Delivery's, after the release)
- Evidence decisions requested: `None`. One requirement gap was sent to the Solution Designer and decided (DEC-009).
- Next recipient: `/code_reviewer` (proportional test-code review)
- Notes for delivery (from the Solution Designer):
  1. Publish the operator from `autobyteus-agents` `d9fab51`, not `da1411d`, and last, in the order of REQ-010.
  2. The release notes say: update AutoByteus before updating the agent package, otherwise the Computer Use Operator has no desktop tools until AutoByteus is updated.
