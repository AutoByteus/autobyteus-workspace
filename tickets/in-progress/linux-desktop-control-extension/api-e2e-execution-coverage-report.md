# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1, `/code_reviewer` source review CRR-001 Pass
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-P05: a headless GNOME does not end sessions on lock (investigation note E-07), so the probe gives gnome-shell a
    stand-in display manager and makes `is_headless()` answer false, so that it takes the physical-desktop path. The first
    run without this is kept, labelled not representative.
  - API-E07, API-E08, API-E09 added during the run (Planned Cases; each `UC-*, as written`).
  - API-E06 ran in a second container, so that the Codex login file was mounted only for that case.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` (this round fails; failure-origin review comes first)

## Tested Builds And Environments

Product code is core `833b79e6de`, extensions `b1a03e4`, agents `f0de009`. Later core commits hold tests and ticket
documents only. Nothing ran on the user's desktop, against his running application, or against his Docker nodes.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | core `833b79e6de` (tests `bc42063a00`), server `dist` built 2026-12-24 12:17 | This computer, Ubuntu 26.04 | Node 22.23.2, Vitest | `env -i`, temporary `HOME`, no provider keys |
| ENV-2 | extensions `b1a03e4` | Docker: headless GNOME Shell 50 on Wayland with its portals (`desktop-control-live`, plus XWayland, Ptyxis for P03 to P05) | The real server part and session program | No host socket or display mounted |
| ENV-3 | all three | ENV-2 with the built node inside it, catalog signed with a throwaway key, unmodified package packed from a fresh clone (sha256 `d3379f8a…c5684cf`) | Web client (`nuxt dev`) and headless Google Chrome on the host, loopback, stand-in for the desktop shell | Node env as the desktop app gives it (`XDG_SESSION_TYPE=wayland`, `XDG_CURRENT_DESKTOP=ubuntu:GNOME`, session bus, `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1`); `/.dockerenv` removed except for E01 |
| ENV-4 | all three | As ENV-3, fresh container | codex-cli 0.180.0, `gpt-6.1-terra`, effort medium, sandbox `danger-full-access`, approval `never` (server defaults) | Throwaway `CODEX_HOME` linking the login file, mounted read-only |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all | Recorded results | IMP-01 to IMP-08 | — | Pass | — | — | Reused: core code unchanged since `833b79e6de`, extensions since `a4fd5bb`/`b1a03e4`. IMP-01's 22 unit failures are traced by the implementer to the base commit or this machine (FU-005) |
| API-R02 | REQ-001, 005 | Server integration | `vitest run` on the three `tests/integration/agent-tools/mcp/` files and `studio-server-http-contract` | ENV-1 | Pass | `API-R02-integration.log` | `Tests  22 passed (22)` | |
| API-R03 | REQ-001 | Server e2e | One `vitest run <file>` per file: startup, two shutdown, migrations, two scripted-CLI files, application conversation; computers `CEL-01` in a container | ENV-1 | Pass | `API-R03-server-e2e.log`, `API-R03-server-e2e-agy.log`, `API-R03-computer-CEL-01.log` | `exit=0` after each file; CEL-01 `1 passed \| 13 skipped` | CEL-01 needs a data root of at most 69 bytes, which this worktree path does not give, so it ran in a container |
| API-R04 | release build | Extensions fresh start | Fresh clone; `npm test`; `node scripts/pack.mjs desktop-control --expect-version 1.0.0` | ENV-1 | Pass | `API-R04-extensions-fresh-start.log` | `# pass 184`, `pack exit=0` | |
| API-R05 | static gates | Repository | `typecheck`; licensing; hygiene; `check:module-cycles --ticket`; `check:test-catalog`; web guards | ENV-1 | Pass | `API-R05-repository-gates.log`, `API-R05-server-typecheck.log` | `[typecheck] PASS`, `no new reciprocal folder pair` | The first typecheck found one type error in my new test; fixed in `bc42063a00` |
| API-D01 | UC-003; REQ-005; AC-005 | Built node, native and MCP routes, stand-in provider extension | `vitest run tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | ENV-1 | Pass | `API-D01-*` | `Tests  6 passed (6)` | Durable |
| API-D02 | REQ-005; AC-005 | Studio composition with the real application run lookup store | `vitest run tests/integration/desktop-control/desktop-control-composition.integration.test.ts` | ENV-1 | Pass | `API-D02-composition-integration.log` | `Tests  2 passed (2)`; with an empty binding the refusal case fails | Durable |
| **API-P01** | UC-003, UC-004; **REQ-003** | Real portal, part and session program | `node API-P01-display-change-probe.mjs <extensions> scale rotate`; then `monitor-plugged monitor-unplugged` | ENV-2 | **Fail** | `API-P01-display-change.log`, `API-P01-scale-change-repeat.log`, `API-P01-rerun.log`, `API-P01-monitor-change.log`, probe `.mjs`/`.py` | Before: `"x":1280,"y":768`. After scale 1→2, first call a click: `{"outcome":"done"}` and `"x":1279,"y":767` plus `vscroll` (the same picture point now belongs at about 640,368, where the call after the next look lands). First call a view: `no picture of the screen arrived: stream error: target not found` | Scale reproduced three times; rotate the same way. Plugging or unplugging a second screen that is not shared does no harm. The session stays held and `record.stopped` stays false |
| **API-P02** | UC-003; **REQ-003** (one screen) | Same, two screens, the second one shared | `node API-P02-two-screens-probe.mjs <extensions> click held watch`; also `view held`, `click held`, `view idle` | ENV-2 | **Fail** | `API-P02-unshared-screen-click.log`, `API-P02-rerun.log`, `API-P02-two-screens.log`, `API-P02-prompt-two-screens.png`, probe `.mjs` | `events on it so far: []`, shared screen removed, `1st call without the shared screen (click): {"outcome":"done"}`, then `"event":"press"` on the screen never shared, at the pointer's place | The next look fails once; the one after says `screenGone` and asks to Allow again, which is right. With no session held, `screenGone` comes at once, which is right |
| API-P03 | UC-003; AC-003 | X11 application on XWayland | `node API-P03-P04-probe.mjs <extensions> <scratch>` | ENV-2 | Pass | `API-P03-P04-apps.log`, probe `.mjs` | `exact: true` | Also 10,890 characters exact |
| API-P04 | UC-003 | Real terminal (Ptyxis) | Same run | ENV-2 | Pass | `API-P03-P04-apps.log` | `exactly the two typed lines, nothing from the refused paste: true` | `terminal: false` is refused `not_pasted` with the hint |
| API-P05 | UC-005; AC-007 (stand-in) | GNOME's own lock screen | `node API-P05-lock-probe.mjs <extensions> <scratch>` | ENV-2 | Pass | `API-P05-lock-animated.log`, `API-P05-lock.log`, `API-P05-headless-lock-not-representative.log`, probes | 23 locks, each `session: locked`; during a drag `"reason":"locked"` | GNOME reports "locked" about 0.87 s (up to 1.01 s on 1 CPU) after it closes the session; the program waits about 1 s before it would read the close as the user's stop. Small margin |
| API-E01 | UC-001; AC-001 | Card on a container node | Open Settings → Extensions; `installExtension` over GraphQL | ENV-3 | Pass | `API-E01-container-card.log`, `.png` | `This node runs in Docker`, `install buttons: 0`, `EXTENSION_NOT_AVAILABLE` | |
| API-E02 | UC-001, 002; AC-001, 002; REQ-012 | Card, real prompt, unmodified package | Install, Allow control, answer GNOME's window; restart the node | ENV-3 | Pass | `API-E02-install-allow-restart.log`, `API-E02-*.png` | One window; `600` on `permission.json`; after restart `Allowed`, no portal window | |
| API-E03 | UC-003; AC-003, 005; REQ-007 | Native team member (the real Operator definition), whole chain | Scripted model: look, read the picture, click field, type, click button, look | ENV-3 | Pass | `API-E03-team-member-chain.log`, `API-E03-*.png` | One press each; `"value": "Grüße: äöü ß € 你好"`; `Computer Use Operator is using the screen` | |
| API-E04 | UC-004; AC-002, 006 | GNOME's top-bar stop sign | Stop during use; act; restart the node; act; Resume; act | ENV-3 | Pass | `API-E04-stop-restart-resume.log`, `API-E04-*.png` | `sessions 0`, `record stopped: True` also after the restart, `"reason":"stopped"`, no portal window after Resume | |
| API-E05 | UC-006; AC-008, 009; REQ-007, 010, 011 | Card, Extensions page, node files and logs | Type a marker over a set clipboard; wait the idle time; Forget; put the old token back; Off; On; Remove | ENV-3 | Pass | `API-E05-forget-off-remove-logs.log`, `API-E05-*.png` | `clipboard after: clipboard-text-the-user-had`; `Type on desktop: 21 characters`; `120 s`; `permissionGone`; `pictures 0`; `store (@as [],)` | Typed text is only in the run's own history, as REQ-011 allows |
| API-E06 | UC-007; AC-010 (stand-in); AC-009 | Real Codex run of the Computer Use Operator with its definition and new skill text | One message asking to type a German line in the test window and press its button | ENV-4 | Pass | `API-E06-codex-operator-run.log`, `API-E06-*.png` | `echo $XDG_SESSION_TYPE` → `wayland`, three `view_image` answered with an image, one press each, `"Grüße vom Operator, 42 €"`; after a node restart `0` pictures | 41 s. Its one failed command: the skill's X11 capture script, `python: not found` in the container |
| API-E07 | UC-004; AC-006 | Stop on the card while a session is held | Stop; act; Resume; act | ENV-3 | Pass | `API-E07-stop-on-card.log`, `API-E07-card-stopped.png` | `sessions 0`, `"reason":"stopped"`, one press after Resume | |
| API-E08 | UC-002; AC-004 | Card and GNOME's window | Allow → Cancel; Allow → Share with interaction off; Allow → accept | ENV-3 | Pass | `API-E08-cancel-and-incomplete.log`, `API-E08-*.png` | `You did not allow it`, `Not everything was turned on`, then `Allowed` | |
| API-E09 | UC-001; AC-001 | A really missing system package | `dpkg --remove gstreamer1.0-pipewire`, restart node, read card (en, zh-CN), install again, Check again | ENV-3 | Pass | `API-E09-missing-package.log`, `API-E09-*.png` | `sudo apt install gstreamer1.0-pipewire`, then `Allowed` | The card's status line stays English in zh-CN (FU-006) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | E01, E02, E09, IMP-04, IMP-07 | Proven | |
| AC-002 (test desktop) | Yes | E02, E04 | Proven | |
| AC-002 (once on the user's desktop) | Yes | — | Only The User Can Check | Proven on a GNOME 50 test desktop with the same package; read-only, the running app's server process carries the three variables the readiness rule needs. The app's identity at the portal and his real desktop need him, and only he answers the prompt |
| AC-003 | Yes | E03, E06, P03, IMP-04 | Proven | |
| AC-004 | Yes | E08, IMP-04 | Proven | |
| AC-005 | Yes | R02, D01, D02 | Proven | |
| AC-006 | Yes | E04, E07, IMP-04 | Proven | |
| AC-007 | Yes | (P05, IMP-04 with stand-ins) | Only The User Can Check | GNOME's own lock screen on the test desktop, forced onto the physical-desktop path, 23 locks with animations, during a drag and on 2 and 1 CPUs. A headless test desktop is not a real lock; the timing margin above is worth his check |
| AC-008 | Yes | E05, IMP-04 | Proven | |
| AC-009 | Yes | E05, E06, D01, IMP-04 | Proven | |
| AC-010 | Yes | (E06) | Only The User Can Check | A real Codex Operator did a click-and-type task on the test desktop. His desktop needs him present |
| REQ-003 (no criterion names a screen change during use) | Yes | P01, P02 | **Not Proven (fails)** | |

Also only checkable later by the user: DEC-008 (the permission after a real app update; no second release exists).

Correction after the round (2026-12-24): a full virtual machine was **not tried**. This computer has KVM and QEMU, so a
virtual Ubuntu desktop (not headless, with a real login and lock screen, running the built app) may prove AC-007, the last
part of AC-002, AC-010 and possibly DEC-008. The user asked to be involved only if needed. The next round tries the virtual
machine first; until then these rows mean "not yet proven", and none of them should go to the user on this report alone.

## Validation Confidence Scorecard (Mandatory)

Post-repository means after R01 to R05, D01, D02 and the probes P01 to P05.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | All criteria a test desktop can prove are proven | REQ-003 fails after a screen change | The fix, then P01 and P02 again |
| Changed-boundary execution directness | 90% | 95% | Real portal and program (P01 to P05), built node with the unmodified package (E02 to E09) | Test desktop, not physical hardware | The user-only checks |
| Cross-boundary integration realism and mock gap | 75% | 95% | E03 whole chain, E06 real Codex | Claude, Grok and AGY real models did not open a picture | A test vault |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | The node's own production path inside GNOME | No Electron shell around the node; `/.dockerenv` removed; virtual screens | His desktop |
| Failure, edge-case, lifecycle, and recovery evidence | 50% | 50% | Stop, restart, lock, Forget, Off, Remove, missing package | A screen change while a session is held fails | The fix |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | Every card state reached in the real web client (E01, E02, E04, E05, E08, E09) | Not inside Electron; no Electron code changed | — |
| Durable regression coverage quality and relevance | 90% | 90% | D01, D02 for core; IMP extension suites | No durable test for a screen change yet; it belongs with the fix in the extensions live suite | Add it with the fix |

- Overall post-repository confidence: 69%
- Overall final confidence: 81%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` for the AC list; `No` for REQ-003
- Any final applicable category below `90%`: `Yes` — requirement proof, failure and lifecycle evidence
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: P01, P02

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Browser` + `Live API` + `Lifecycle`, inside a contained GNOME desktop
- Confidence gap or residual risk it addresses, and the expected gain: the card in the app, the package on a built node
  inside a desktop, a real agent reading the pictures, restart and removal
- Browser validation needed, and why or why not: yes; the card and its page bridge are user surface that no repository test runs
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: as planned: the built node inside the test desktop,
  the web client in a browser. No isolated desktop instance (it drops the `XDG_*` variables and would use the host bus).
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: E01 to E09; no Electron code changed
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the node started by the real app on the user's desktop
  (AC-002 last part, AC-010)

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: —
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: — (new data only; a missing record means "not allowed", E05)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes` (core, commits `d9785fa217`, `bc42063a00`)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | Added | API-D01 | — |
| `autobyteus-server-ts/tests/integration/desktop-control/desktop-control-composition.integration.test.ts` | Added | API-D02 | — |
| `TEST-CATALOG.md`, group `desktop-control` | Updated | D01, D02 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (after a Pass)
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The user's desktop and screens | Headless GNOME 50 in Docker, virtual monitors, stand-in logind | Only he may be asked or operated on | Real hardware, real lock, the app's portal identity |
| Display manager (P05) | Stand-in `org.gnome.DisplayManager`, `/run/systemd/seats`, `is_headless()` false | A headless GNOME does not end sessions on lock | Lock timing on real hardware |
| User systemd (P04) | `systemd-run` pass-through in my test image | None in the container | None for typing |
| Desktop shell (Electron) | `window.electronAPI` stand-in in Chrome, as the extensions probe does | Not changed by this ticket | The two update-error toasts in screenshots come from it |
| Computer node | `/.dockerenv` removed (kept for E01) | The test desktop is a container | None seen |
| Model (D01, E03 to E05, E07) | Scripted LM Studio-compatible model, scripted AGY CLI | No credits, exact steps | E06 covers one real model |
| Provider extension (D01) | Stand-in server part | Core is what D01 tests | The real part is in E02 to E09 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Containers `ab60-journey` and the probes' own | Yes | Removed by name | Only the user's two containers remain |
| Image `ab60-e2e:run` | Yes | `docker rmi` | Removed |
| Web dev server (port 3650) | Yes | Stopped | Ports free |
| Scratch `scratch-60-api-e2e/` | Yes | Data, the test credential and journey output deleted; scripts kept for the rerun | Done |
| Probe scripts | Yes | Kept in `evidence/` | — |

## Preliminary Classification (On `Fail`)

- What each failing case's test really held, delayed or scripted: P01: nothing held; the scale or orientation was changed
  with `gdctl`; the part's actions were called by the probe, the first call after the change chosen as a look or a click,
  about 6 s after the change. P02: the second screen is a virtual monitor the probe removes; same calls. Reality Checks
  rows API-P01 and API-P02 say this; each needs one coincidence (the change falls while an agent is at work) and stays
  `Passed`. The harmful click path needs the change between a look and the next action.
- **`Local Fix`, `implementation_engineer`** (recommended). `desktop_session.py` takes the stream node and sizes once, in
  `open()`; `move()` then sends positions to that node, and only `frame()` notices that the stream is gone. An action
  `frame()` is not on the click path, the move to a vanished stream has no effect and the button event is not tied to a screen, so the press goes where the pointer is, on a screen the user never shared. An action
  should not be answered `done` once the shared screen has changed or gone: end the session and say so (look again, or
  `screenGone`). The design's table of session ends names no "shared screen changed while held"; if the fix needs a new
  end or refusal reason, this is `Design Impact`.
- Not in scope of this finding: CR-001, CR-002 (open Low findings of the source review; no case expects them to work).

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: not proven: REQ-003 (API-P01,
  API-P02). User only: AC-002 (last part), AC-007, AC-010, DEC-008
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Local Fix`, `implementation_engineer`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: every other case passes, including the whole journey with a real Codex Operator. Follow-up FU-006 added (not urgent).
