# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 2, `/code_reviewer` source review CRR-003 Pass of IR-002 (the fix of API-P01 and API-P02)
- Prior round reviewed: round 1, `API-REV-001` (`Fail`, 81%)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-V01 to V04 and V06 ran on a real Ubuntu desktop in a virtual machine (the user asked to be involved only if
    needed). The managed install was laid out by script, because the app's own installer needs the official release
    service.
  - API-V02: the app's own restart, as after an update, is emulated (Reality Checks row; written after the run, which was
    first planned as part of "quit and reopen").
  - API-V05 and the journeys API-E02 to E05 and E07 are left for the next round: the fix of API-V02 changes what they
    exercise.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` (this round fails; failure-origin review comes first)

## Tested Builds And Environments

Product code is core `62359603f4`, extensions `5d7fb8b`, agents `f0de009`. Later core commits hold ticket documents and
tests only. Nothing ran on the user's desktop, against his running application, or against his Docker nodes.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | core `62359603f4`, server `dist` rebuilt from it | This computer, Ubuntu 26.04 | Node 22.23.2, Vitest | `env -i`, temporary `HOME`, no provider keys |
| ENV-2 | extensions `5d7fb8b` | Docker: headless GNOME Shell 50 on Wayland with its portals (`desktop-control-live`; `ab60-e2e:run` adds XWayland and Ptyxis) | The real server part and session program | No host socket or display mounted; no systemd scopes, login or lock screen |
| ENV-5 | all three | QEMU/KVM virtual machine: Ubuntu 26.04.1, `ubuntu-desktop-minimal`, GDM, GNOME Shell 50.1 on Wayland, xdg-desktop-portal 1.21.1, one virtual screen 1280x800 (1440x900 in V06) | AppImage `1.5.21-beta.2` built from the core commit by the release job's steps (build-only signing keys); extension packed from a fresh clone, installed from a catalog signed with a throwaway key | Managed install layout in `/opt` (as this computer's own install); started from the app grid; Computer Use Operator on Codex App Server, `gpt-6.1-terra`, medium; the test acts through the machine's screen, keyboard and mouse |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all | Recorded results | IMP-10 to IMP-13; IMP-01 to IMP-08 where their code is unchanged | — | Pass | — | — | Reused: IMP-10 (18 of 18 live cases) ran on `5d7fb8b` |
| API-R02 | REQ-001, 005 | Server integration | Round 1 run | ENV-1 | Pass | `API-R02-integration.log` | `Tests  22 passed (22)` | Reused: core changed only one tool description, which no assertion reads |
| API-R03 | REQ-001 | Server e2e | Round 1 run | ENV-1 | Pass | `API-R03-server-e2e.log`, `API-R03-server-e2e-agy.log`, `API-R03-computer-CEL-01.log` | `exit=0` | Reused, same reason |
| API-R04 | release build | Extensions fresh start | Fresh clone of `5d7fb8b`; `npm test`; `node scripts/pack.mjs desktop-control --expect-version 1.0.0` | ENV-1 | Pass | `API-R04-round2.log` | `# pass 184`, `pack exit=0` | |
| API-R05 | static gates | Repository | IMP-13 | — | Pass | — | — | Reused: run at `62359603f4`; no import or web file changed |
| API-D01 | UC-003; REQ-005; AC-005 | Built node, native and MCP routes | `vitest run tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | ENV-1 | Pass | `API-D01-round2.log` | `Tests  6 passed (6)` | Durable |
| API-D02 | REQ-005; AC-005 | Studio composition | `vitest run tests/integration/desktop-control/desktop-control-composition.integration.test.ts` | ENV-1 | Pass | `API-D02-round2.log` | `Tests  2 passed (2)` | Durable |
| API-P01 | UC-003, UC-004; REQ-003 | Real portal: a screen change during a held session | `node API-P01-display-change-probe.mjs <extensions> scale rotate monitor-plugged monitor-unplugged` | ENV-2 | Pass | `API-P01-round2.log` | A click that comes first answers `so nothing was sent` and reaches nothing | **Failed in round 1.** The first look after a change still fails once (accepted) |
| API-P02 | UC-003; REQ-003 | Two screens, the shared one unplugged | `node API-P02-two-screens-probe.mjs <extensions> <click\|view> <held\|idle> [watch]`, four variants | ENV-2 | Pass | `API-P02-round2.log` | Only the warm-up's Shift, sent before the unplugging, on the unshared screen | **Failed in round 1** |
| API-P03 | UC-003; AC-003 | X11 application on XWayland | `node API-P03-P04-probe.mjs <extensions> <scratch>` | ENV-2 | Pass | `API-P03-P04-round2.log` | `exact: true` | 10,890 characters exact |
| API-P04 | UC-003 | Real terminal (Ptyxis) | Same probe; then three unchanged reruns | ENV-2 | Pass | `API-P03-P04-round2.log`, `API-P04-repeat-round2.log` | `exactly the two typed lines, nothing from the refused paste: true` | **One observation:** in the first run one `ctrl+u` was refused `The shared screen changed or is gone` on an unchanged screen after about 6 s, while the host was building the app and installing the virtual machine. Not reproduced |
| API-P05 | UC-005; AC-007 | Stand-in lock screen | — | — | Not Tested | — | — | Superseded by API-V04, a real lock |
| API-P06 | UC-003; REQ-003 | Two screens rearranged while a session is held | `node API-P06-rearranged-screens-probe.mjs <extensions> <click\|view>` | ENV-2 | Pass | `API-P06.log`, `API-P06-rearranged-screens-probe.mjs` | `1st call after the rearrangement (click): {"threw":"The shared screen changed or is gone, so nothing was sent.`; later `pointer on the desktop: [2560,108]` | Looking first: the accepted one-time `stream error: target not found` |
| API-P07 | UC-003; REQ-003, AC-003 | The new screen check on a still screen | `node API-P07-still-screen-probe.mjs <extensions> <scratch> <rounds> <mode>`, over 1,100 actions | ENV-2 | Pass | `API-P07-still-screen.log`, `API-P07-still-screen-probe.mjs` | `SUMMARY` lines: nothing refused; `without a picture: 0` | Back-to-back keys, a refused-paste loop, 8 and 32 busy loops, beside an app build. Cause of the P04 refusal not established |
| API-E01 | UC-001; AC-001 | Card on a container node | Round 1 journey | ENV-3 | Pass | `API-E01-container-card.log`, `.png` | `This node runs in Docker` | Reused: core and card page unchanged |
| API-E02 | UC-001, 002; AC-001, 002 | Card, real prompt, restart | — | — | Next Round | — | — | Waits for the API-V02 fix. This commit: V01, V02, IMP-10 |
| API-E03 | UC-003; AC-003, 005 | Native team member, whole chain | — | — | Next Round | — | — | Waits for the fix. This commit: D01, V03 |
| API-E04 | UC-004; AC-002, 006 | Top-bar stop, restart, Resume | — | — | Next Round | — | — | Waits for the fix. This commit: V02, V04, IMP-10 |
| API-E05 | UC-006; AC-008, 009 | Forget, Off, Remove, logs | — | — | Next Round | — | — | Waits for the fix. This commit: IMP-10 only |
| API-E06 | UC-007; AC-010 (stand-in) | Real Codex run in the test desktop | — | — | Not Tested | — | — | Superseded by API-V03 |
| API-E07 | UC-004; AC-006 | Stop on the card while a session is held | — | — | Next Round | — | — | Waits for the fix. This commit: IMP-10 only |
| API-E08 | UC-002; AC-004 | Cancel or incomplete in GNOME's window | Round 1 journey | ENV-3 | Pass | `API-E08-cancel-and-incomplete.log`, `API-E08-*.png` | `You did not allow it` | Reused: the prompt's outcomes and the card are unchanged |
| API-E09 | UC-001; AC-001 | A really missing system package | Round 1 journey | ENV-3 | Pass | `API-E09-missing-package.log`, `API-E09-*.png` | `sudo apt install gstreamer1.0-pipewire` | Reused, same reason |
| API-V01 | UC-001; AC-001, 009 | Installed app on a real desktop | Start from the app grid; Settings → Extensions → Install | ENV-5 | Pass | `API-V01-install.log`, `API-V01-card-installed.png` | `lines with the token in extension.log: 0`; pictures `600` in a `700` folder; card `Not allowed yet` | Stock `ubuntu-desktop-minimal` misses no package the extension needs. The AppImage itself needs `libfuse2t64` there (FU-008) |
| **API-V02** | UC-002; **AC-002** | GNOME's window and the app's identity across restarts | Allow; quit (Ctrl+Q) and start from the app grid; the Operator acts. Allow again, then restart, log out and in, reboot; then restart as the app restarts itself | ENV-5 | **Fail** | `API-V02-after-restart-refused.log`, `.png`, `API-V02-app-id-and-restarts.log`, `API-V02-relaunch-refused.log`, `API-V02-first-allow-window.png`, `API-V02-card-after-restart.png`, `API-V02-card-allowed-again.png`, `API-V02-relaunch-agent-refused.png`, `API-V02-relaunch-card.png` | `session: noAnswer`; `The user has not allowed Desktop Control`; `grant for app id: {'': ['yes']}` against `{'autobyteus-managed': ['yes']}`; card `Your desktop no longer remembers your permission` | See the classification below. Restart, log out and reboot pass whenever the app id stays the same |
| API-V03 | UC-007; AC-010 | The Computer Use Operator in the installed app | One message: type a German line into a test window and press its button | ENV-5 | Pass | `API-V03-operator-task.log`, `API-V03-operator-answer.png` | `Type on desktop: 26 characters → ok`; `pressed **BUTTON** once` | One press. One `run_bash` failed (`python` not found) where the model tried the skill's X11 script |
| API-V04 | UC-004, UC-005; AC-006, AC-007 | A real lock screen with a password; the real top-bar stop sign | Super+L with a session held, and between two calls of one turn; unlock; act. Click the stop sign; act; Resume | ENV-5 | Pass | `API-V04-real-lock.log`, `API-V04-locked-mid-turn-reply.png`, `API-V04-card-stopped-by-top-bar.png` | `session: locked` (never `stopped`); `The screen is locked. Ask the user to unlock it`; no press while locked; `permission window seen in 0 of 1132` | The top-bar stop logs `session: stopped` and calls are refused until Resume |
| API-V05 | UC-002; AC-002, DEC-008 | The app replaced by a newer version | — | — | Next Round | — | — | Waits for the V02 fix, which changes how the app is identified |
| API-V06 | UC-003; REQ-003 | Resolution changed while a session is held | `gdctl set … 1440x900`, then a click from the old picture | ENV-5 | Pass | `API-V06-resolution-change.log`, `API-V06-held-session-new-resolution.png` | `The shared screen changed or is gone, so nothing was sent`; then `"width":1440,"height":900` and a press | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | V01, E01, E09, IMP-07, IMP-10 | Proven | |
| AC-002 | Yes | (V02 fails) | Not Proven | It holds only while the app keeps the same portal app id |
| AC-003 | Yes | V03, P03, P04, IMP-10 | Proven | |
| AC-004 | Yes | E08, IMP-10 | Proven | |
| AC-005 | Yes | D01, D02, R02 | Proven | |
| AC-006 | Yes | V04, IMP-10 | Proven | |
| AC-007 | Yes | (V04) | Only The User Can Check | A real lock with a password on a virtual desktop passed, with the session idle and mid-turn; 23 locks on the stand-in in round 1. The approved verification names his desktop, with him |
| AC-008 | Yes | IMP-10 | Proven | |
| AC-009 | Yes | V01, D01, IMP-03, IMP-10 | Proven | |
| AC-010 | Yes | (V03) | Only The User Can Check | The Operator completed the task in the installed app on a virtual desktop. The approved verification names his desktop, with him |
| AC-011 | Yes | — | Not Proven | **Delivery-owned** (REQ-013): delivery checks the beta, the public package and the catalog entry after the releases. Not part of this round's score |
| REQ-003 during a screen change (no criterion names it) | Yes | P01, P02, P06, V06 | Proven | Round 1's failure is fixed |

Delivery takes AC-007 and AC-010 to the user only after AC-002 passes. DEC-008 (an app update) is API-V05, next round.

## Validation Confidence Scorecard (Mandatory)

Post-repository means after R01 to R05, D01, D02 and the probes P01 to P07.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 50% | All but AC-002 proven or user-only | A critical criterion fails | The fix, then V02 |
| Changed-boundary execution directness | 90% | 95% | Real portal, program, built node, installed app | Virtual hardware | The user-only checks |
| Cross-boundary integration realism and mock gap | 75% | 95% | V02 to V04 and V06 run the whole chain in the installed app with a real model | Claude, Grok and AGY models did not open a picture | A test vault |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | Real login, lock screen, app grid, systemd scopes | Install layout scripted; the app's own restart and updater emulated | V05 after the fix |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 50% | Screen changes, lock, stop, restart, log out, reboot | The permission is lost when the app id changes | The fix |
| User-surface, browser, and desktop-shell confidence | 50% | 90% | Installed app: card states, agent runs, restarts | An app update not run; journeys next round | V05, E02 to E07 |
| Durable regression coverage quality and relevance | 90% | 75% | D01, D02; the live suite with three screen-change cases (IMP-10) | Nothing durable covers the app identity; a container desktop cannot | A check with the fix; the new `TESTING.md` rule |

- Overall post-repository confidence: 80%
- Overall final confidence: 78%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` — AC-002 (AC-011 is delivery's)
- Any final applicable category below `90%`: `Yes` — requirement proof, failure and lifecycle, durable coverage
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: V02; the one unexplained refusal in API-P04

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Project Desktop Validation` + `Lifecycle`, on a virtual desktop
- Confidence gap or residual risk it addresses, and the expected gain: what a container desktop cannot show: the installed
  app, login, a real lock screen, restarts, the app's identity at the portal
- Browser validation needed, and why or why not: no new one; the card page is unchanged and was proven in round 1
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: the built AppImage installed on a virtual Ubuntu
  desktop and driven through the machine's screen, keyboard and mouse
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: V01 to V04 and V06 (all
  in the desktop shell)
- Effect on any already-running desktop application: `None`. Read only: the systemd scope of this agent's own parent
  processes, to compare with the virtual machine (the user's node server is in
  `app-gnome-autobyteus\x2dmanaged-<pid>.scope`)
- Behavior not directly proven and its confidence consequence: a real in-app update (V05); physical hardware

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: —
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: — (new data only)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none. Nothing is released yet, so no stored grant exists outside test machines

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`. Round 1's tests
  (`d9785fa217`, `bc42063a00`) are unchanged and still await their test-code review.

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| None | | | |

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: none removed

`TESTING.md` gained a section, "Linux desktop session behaviour" (its own `docs(testing)` commit).

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The user's desktop | QEMU/KVM virtual desktop (ENV-5); headless GNOME in Docker (ENV-2) | Only he may be asked or operated on | Physical GPU and screens, his settings |
| The app's installer | The managed install layout written by script | The installer needs the official release service | The install itself is not tested here |
| The app's own restart after an update | `systemd-run` in a scope of the app's naming | No release can be served to the updater | The updater's code did not run; the scope a child inherits is what counts |
| Release signing and catalog | Build-only keys, throwaway catalog key | No release secrets | None for this behavior |
| Model (D01) | Scripted model | Exact steps | V02 to V04 and V06 use a real model |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Virtual machine | Yes | Powered off; no QEMU process left | **Kept** for the next round: `/var/tmp/ab60-vm-round2` (6.6 GB: disk, built AppImages, scripts, test-user password file, mode 0600). Remove with `rm -rf /var/tmp/ab60-vm-round2` |
| Codex login link in the machine's read-only share | Yes | Link removed | The user's own file is untouched (link count back to 1) |
| Build folders and build-only signing keys beside the machine | Yes | Removed | Done |
| Images `ab60-e2e:run`, `ab60-e2e-builder:run`; probe containers | Yes | Removed | Only the images that existed before remain |
| Scratch extension clones | Yes | Removed | Scripts kept |
| Probes and machine scripts | Yes | Kept in `evidence/` (`API-V-vm-scripts/`) | — |

## Preliminary Classification (On `Fail`)

**API-V02, AC-002: after AutoByteus restarts, the saved permission can stop working, and is then deleted.**

- What GNOME does: it stores the grant for an **app id**, which it takes from the systemd scope of the asking process. The
  session program inherits the scope of the node server, which depends on how and when the app was started:

  | Where the node server ran | How it got there | App id |
  | --- | --- | --- |
  | `app-gnome-autobyteus\x2dmanaged-<pid>.scope` | start from the app grid (10 of 11 starts) | `autobyteus-managed` |
  | `org.gnome.Shell@ubuntu.service` (seen on the session program) | the first start from the app grid (1 of 11) | `''` |
  | `app-autobyteus-managed-<pid>.scope` | restart by the app itself (emulated) | `''` |

- What the user sees when the id differs: the agent's call makes GNOME create its permission window, which the program
  closes after 1 s (the screen samples did not catch it); the call is refused as not allowed, the grant and
  `permission.json` are deleted, and the card asks him to allow again.
- Seen in both directions: `''` → `autobyteus-managed` (16:08), `autobyteus-managed` → `''` (16:52).
- What the test held, delayed or scripted: nothing held or delayed. Quit and start through the screen and keyboard; the
  self-restart started by `systemd-run`. Reality Checks: API-V02 follows UC-002; the restart-by-the-app row is `Passed`.
- Why round 1 and the source reviews did not see it: the container desktop has no systemd scopes, so the id is always `''`.
  `investigation-notes.md` lists it as unknown ("the app runs in its own systemd scope, so the grant may be bound to it"),
  and the design has no rule for it.
- Also affects DEC-008: it accepts one short window after an update, not a lost permission.
- **`Design Impact`, `solution_designer`** (recommended). The design needs one stable identity for every way the node is
  started (managed install, plain AppImage, the app's own restart, a node started without the app). One candidate, not
  tried: the portal on this Ubuntu offers `org.freedesktop.host.portal.Registry.Register(app_id)`, by which a host
  program declares its id before its first request. If that turns out to be a bounded change in `desktop_session.py`
  needing no new design rule, it is a `Local Fix`.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: not proven: **AC-002** (API-V02);
  AC-011 (delivery-owned). User only: AC-007, AC-010
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact`, `solution_designer`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: API-P01 and API-P02 are fixed. Lock, stop, screen changes and a real Operator task pass in the installed app.
  Outside this ticket: FU-008, FU-009. AC-011 and REQ-013 are for delivery.
