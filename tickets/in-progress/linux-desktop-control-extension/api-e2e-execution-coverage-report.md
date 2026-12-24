# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 3, `/code_reviewer` source review CRR-005 Pass of IR-003 (the answer to API-V02, design SR-005)
- Prior round reviewed: round 2, `API-REV-002` (`Fail`, 78%)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-P10 was added during the run: a conversation opened empty after a restart, so its cause had to be placed.
  - API-V02's "restart as the app restarts itself" was emulated in round 2; this round it is the real restart of the
    update in API-V05.
  - API-V04: one try was discarded (my message went into the test window, not the app); the send script now checks that
    the node received it. A conversation that had been told "do not try again" would not call the tool while stopped, so
    that call was made from a new conversation.
  - API-V05 needed "Receive beta updates" turned on, as for any beta user who wants the next beta.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Requested` (round 1's durable tests, not yet reviewed, and this round's fix to one)

## Tested Builds And Environments

Product code is core `62359603f4`, extensions `1b917e5`, agents `f0de009`. Later core commits hold ticket documents,
`TESTING.md` and the one test fix (`480003c013`) only. Nothing ran on the user's desktop, against his running application, or against his Docker nodes, and no
app file was written into his applications folder (checked before and after).

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-3 | all three | Docker: headless GNOME Shell 50 on Wayland with its portals, the node inside | Built server of `62359603f4`, web client in headless Chrome, extension packed from a fresh clone (sha256 `761bf1c7…`) | Scripted model; no host socket or display; no login or lock screen |
| ENV-5 | all three | QEMU/KVM virtual machine: Ubuntu 26.04.1, GDM, GNOME Shell 50.1 on Wayland, xdg-desktop-portal 1.21.1, one virtual screen 1280x800, 6 processors | AppImage `1.5.21-beta.2`, then `1.5.21-beta.98`, both built from the core commit by the release job's steps with a loopback test origin and a disposable signing key (`API-V05-test-origin-build-only.diff`) | Installed by the app's own installer at first start; extension installed from a catalog signed with a throwaway key; Computer Use Operator on Codex App Server, `gpt-6.1-terra` |
| ENV-6 | extensions `1b917e5` | Docker: headless GNOME of Ubuntu 24.04.5 (shell 46, xdg-desktop-portal 1.18.4) | The real server part and session program | For API-P08 only |

## Cases

`Reused` rows name the round that ran them; the code they exercise is unchanged.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all | Recorded results | IMP-14 to IMP-18 | — | Pass | `IMP-16-live-suite.log`, `IMP-18-extensions-tests-pack-gitleaks.log`, `IMP-14-app-id-live-before.log` | 22 of 22 live cases, 188 of 188 tests; the scope case fails on the old code | Reused |
| API-R02 | REQ-001, 005 | Server integration | Round 1 run | — | Pass | `API-R02-integration.log` | `Tests  22 passed (22)` | Reused: core code unchanged |
| API-R03 | REQ-001 | Server e2e | Round 1 run | — | Pass | `API-R03-server-e2e*.log`, `API-R03-computer-CEL-01.log` | `exit=0` | Reused |
| API-R04 | release build | Extensions fresh start | IMP-18; the package installed here was packed again from a fresh clone of `1b917e5` | — | Pass | `IMP-18-extensions-tests-pack-gitleaks.log` | `# pass 188` | Reused |
| API-R05 | static gates | Repository | IMP-13 | — | Pass | — | — | Reused: no core code changed |
| API-D01 | UC-003; REQ-005; AC-005 | Built node, native and MCP routes | The file header's command, under `env -i` with a temporary HOME; then the same with the build hidden | — | Pass | `API-D01-round3-later-runner.log`, `API-D01-round2.log` | `Tests  6 passed (6)`; without a build one error, `TEST_SERVER_BUILD_REQUIRED` | Durable; rerun after this round's test fix (`480003c013`), no process or folder left behind |
| API-D02 | REQ-005; AC-005 | Studio composition | Round 2 run | — | Pass | `API-D02-round2.log` | `Tests  2 passed (2)` | Durable; reused |
| API-P01 | UC-004; REQ-008, REQ-003 | Screen change during a held session | Round 2 run | — | Pass | `API-P01-round2.log` | `so nothing was sent` | Reused: action path unchanged; IMP-16 reran the screen cases |
| API-P02 | UC-003; REQ-003 | Shared screen pulled out | Round 2 run | — | Pass | `API-P02-round2.log` | nothing on the other screen | Reused |
| API-P03 | UC-003; AC-003 | X11 application on XWayland | Round 2 run | — | Pass | `API-P03-P04-round2.log` | `exact: true` | Reused |
| API-P04 | UC-003 | Real terminal | Round 2 run | — | Pass | `API-P03-P04-round2.log` | two typed lines | Reused |
| API-P05 | UC-005; AC-007 | Stand-in lock screen | — | — | Not Tested | — | — | Superseded by API-V04, a real lock |
| API-P06 | UC-003; REQ-003 | Screens rearranged | Round 2 run | — | Pass | `API-P06.log` | `so nothing was sent` | Reused |
| API-P07 | UC-003; REQ-003, AC-003 | Screen check on a still screen | Round 2 run | — | Pass | `API-P07-still-screen.log` | nothing refused | Reused; API-P09 counts again on the virtual machine |
| API-P08 | UC-001; AC-001, DEC-011 | A portal that cannot name a program | `check`, Allow and a look in a headless GNOME of Ubuntu 24.04 | ENV-6 | Pass | `API-P08-ubuntu-2404-portal.log`, `API-P08-portal-probe.mjs`, `API-P08-ubuntu-2404.Dockerfile` | `Registry interfaces on the portal: 0`; `"state":"notSupported"`; no session, no app file | 26.04 reads `notAllowed` with the same probe |
| API-P09 | UC-003; REQ-003 (FU-011) | Screen capture on the virtual machine | `p09.py 5 100` in the guest: the installed session program, looks mixed with a Shift press, 5 sessions idle and 5 with the processors busy | ENV-5 | Pass | `API-P09-captures-round3.log` | `SUMMARY calls 1000, without success 0, median 0.34 s, slower than 1 s 0` | Loaded half at load up to 12 on 6 processors. A count, not a proof FU-011 cannot happen |
| API-P10 | — (attribution) | The conversation view after a restart | Quit, start, open a conversation; compare with the node's records | ENV-5 | Pass | `API-P10-history-after-restart.log`, `FU-009-round3-*.png` | A plain chat with no desktop tool opens empty too | Not Desktop Control: FU-009 |
| API-E01 | UC-001; AC-001 | Card on a container node | Round 1 journey | ENV-3 | Pass | `API-E01-container-card.log`, `.png` | `This node runs in Docker` | Reused |
| API-E02 | UC-001, 002; AC-001, 002; REQ-012 | Card, real prompt, node restart | Install, Allow, restart the node | ENV-3 | Pass | `API-E02-round3.log`, `API-E02-allowed-round3.png` | No app file after install; after Allow 644 with the fixed content; grant under `com.autobyteus.DesktopControl`; no window after restart | |
| API-E03 | UC-003; AC-003, 005; REQ-007 | Native team member, the whole chain | Team run with the Operator: look, open picture, click, type, press | ENV-3 | Pass | `API-E03-E04-round3.log`, `API-E03-card-in-use-round3.png` | `Grüße: äöü ß € 你好` exact; two presses; the card names the agent | |
| API-E04 | UC-004; AC-002, 006 | Top-bar stop, restart, Resume | Stop sign, call, restart the node, call, Resume, call | ENV-3 | Pass | `API-E03-E04-round3.log`, `API-E04-card-stopped-after-restart-round3.png` | `stopped` also after the restart; acts with no window after Resume | |
| API-E05 | UC-006; AC-008, 009; REQ-010, 011 | Forget, Off, Remove, logs | Card actions while idle and while held; old token put back; logs searched | ENV-3 | Pass | `API-E07-E05-round3.log`, `API-E05c-clean-round3.log`, `API-E05-card-*.png` | No typed text, token or picture in logs; idle end at 120 s; old token not honoured; Off keeps permission and app file, Remove deletes both | The first E05c in the first log ran after E05b had ended the permission (my script's order) and does not count; the clean rerun is the second log |
| API-E06 | UC-007; AC-010 | Real Codex run in the test desktop | — | — | Not Tested | — | — | Superseded by API-V03 |
| API-E07 | UC-004; AC-006; REQ-008 | Stop on the card while a session is held | Press Stop, call, Resume, call | ENV-3 | Pass | `API-E07-E05-round3.log` | `after Stop on the card: sessions 0` | |
| API-E08 | UC-002; AC-004 | Cancel or incomplete in GNOME's window | Round 1 journey | ENV-3 | Pass | `API-E08-cancel-and-incomplete.log` | `You did not allow it` | Reused |
| API-E09 | UC-001; AC-001 | A missing system package | Round 1 journey | ENV-3 | Pass | `API-E09-missing-package.log` | `sudo apt install gstreamer1.0-pipewire` | Reused |
| API-V01 | UC-001; AC-001 | Installed app on a real desktop | Open the AppImage from Files; the app's window, Ubuntu password; Settings → Extensions → Install; Allow | ENV-5 | Pass | `API-V01-consent-round3.png`, `API-V01-card-allowed-round3.png` | Card `On / Allowed`; app file written before GNOME's window | The app's own installer this time |
| **API-V02** | UC-002; **AC-002** | The app's identity across starts | Allow once, then six starts: by the installer, app grid twice, a terminal, after log out and in, after reboot; each time the Operator types and presses | ENV-5 | **Pass** | `API-V02-starts-round3.log`, `API-V02-app-grid-one-entry-round3.png`, `API-V02-terminal-start-round3.png`, `API-V02-acted-after-reboot-round3.png` | Three kinds of node scope, one stored app id; permission window in 0 pictures; one AutoByteus in the app grid | **Failed in round 2** |
| API-V03 | UC-007; AC-010 | The Computer Use Operator in the installed app | One message: a German line into a test window, press its button | ENV-5 | Pass | `API-V03-operator-task-round3.log`, `API-V03-typed-round3.png` | `Grüße vom Operator, 42 €` exact, one press | |
| API-V04 | UC-004, UC-005; AC-006, AC-007 | A real lock screen; the real top-bar stop sign | Super+L with a session held and in the middle of a turn; unlock; act. Stop sign; act; restart the app; act; Resume; act | ENV-5 | Pass | `API-V04-real-lock-and-stop-round3.log`, `API-V04-locked-mid-turn-round3.png`, `API-V04-card-stopped-after-restart-round3.png` | `session: locked` at once, one press only mid-turn; `session: stopped`, refused also after the restart, card `Stopped by you` | The call cut off by the lock was answered `locked` although its click had landed (FU-012) |
| API-V05 | UC-002; AC-002, DEC-008 | A real update of the managed install | Settings → Updates: check, download, Install & Restart; then a task | ENV-5 | Pass | `API-V05-real-update-round3.log`, `API-V05-update-ready-round3.png`, `API-V05-version-after-update-round3.png`, `API-V05-acted-after-update-round3.png` | Installed file equals the beta.98 build; grant kept; permission window in 0 of 1068 pictures | The update kept the node's scope |
| API-V06 | UC-003; REQ-003 | Resolution changed while a session is held | Round 2 run | ENV-5 | Pass | `API-V06-resolution-change.log` | `so nothing was sent` | Reused |
| API-V07 | UC-006; AC-008; REQ-010 | Remove on a real desktop | Remove while the card says an agent is using the screen; Install; Allow; a task | ENV-5 | Pass | `API-V07-remove-on-the-desktop-round3.log`, `API-V07-card-*.png`, `API-V07-asked-again-after-reinstall-round3.png` | Grant, record, app file, folder and program all gone; GNOME asks again | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | V01, E01, E09, P08 | Proven | |
| AC-002 | Yes | V02, V05, E02, IMP-16 | Proven, but for its last part | **Only the user:** "once on the user's desktop". Tried: every other part on a real login session in a virtual machine |
| AC-003 | Yes | E03, V03, P03, P04, IMP-16 | Proven | |
| AC-004 | Yes | E08, IMP-16 | Proven | |
| AC-005 | Yes | D01, D02, R02 | Proven | |
| AC-006 | Yes | V04, E04, E07, IMP-16 | Proven | |
| AC-007 | Yes | (V04) | Only The User Can Check | A real lock with a password on a virtual desktop passed, with the session held and mid-turn. The approved verification names his desktop, with him |
| AC-008 | Yes | E05, V07, IMP-16 | Proven | |
| AC-009 | Yes | E05, V01, D01, IMP-16 | Proven | |
| AC-010 | Yes | (V03) | Only The User Can Check | The Operator completed the task in the installed app on a virtual desktop. The approved verification names his desktop, with him |
| AC-011 | Yes | — | Not Proven | **Delivery-owned** (REQ-013): delivery checks the beta, the public package and the catalog entry after the releases. Not part of this score |

## Validation Confidence Scorecard (Mandatory)

Post-repository means after the reused repository results (R01 to R05, D01, D02 and the reused probes).

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | Every criterion that can be proven here is | AC-002's last part, AC-007 and AC-010 are the user's; AC-011 is delivery's (not scored) | The user's check |
| Changed-boundary execution directness | 75% | 95% | Installed app, real portal, real GNOME 50, real installer and updater | Virtual hardware | His computer |
| Cross-boundary integration realism and mock gap | 75% | 95% | The whole chain in the installed app with a real model; native route with a scripted one | Claude, Grok and AGY models did not open a picture | A test vault |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | Real login, lock, reboot, app grid, terminal, systemd scopes, update | Loopback release origin, throwaway keys, virtual screen | The published beta (delivery) |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | Lock, stop, restarts, update, Remove, Forget, Off, old portal, screen changes | FU-011 (an intermittent missing picture, cause unknown); FU-012 (wording) | — |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | Card states, GNOME's window, agent runs, Updates page in the installed app | Physical screens | His computer |
| Durable regression coverage quality and relevance | 95% | 95% | Every defect found in this ticket has a case that fails on the old code (screen change, shared screen pulled out, app id); D01, D02 | Restarts, reboot and a real update are manual (`TESTING.md`) | — |

- Overall post-repository confidence: 74%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (AC-011 is delivery's)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the user's own computer (physical screens and GPU); FU-011

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Project Desktop Validation` + `Lifecycle`, on a virtual desktop; card and tool journeys on a built node
- Confidence gap or residual risk it addresses, and the expected gain: what a container desktop cannot show: the installed
  app, login, a real lock screen, restarts and reboot, a real update, the app's identity at the portal
- Browser validation needed, and why or why not: only as the client of the container journeys; the card page is unchanged
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: two builds of the same commit; the first installed
  by the app's own installer on a virtual Ubuntu desktop, updated to the second by its own updater; driven through the
  machine's screen, keyboard and mouse
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: E01 to E09 (web client);
  V01 to V07 (desktop shell and lifecycle)
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: physical hardware; the published release (delivery)

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: —
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: — (new data only)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none. Nothing is released, so a grant under round 2's app id exists only on test
  machines; this machine's was wiped before the first install, so "allow once more" was not watched

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`, one fix (`480003c013`): the
  built-server test checked for the build before anything had started, so without a build its teardown waited on a
  publisher that never started and added a 120 s hook timeout to the real error
- Added in round 1, still awaiting review (commits `d9785fa217`, `bc42063a00`):

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | Added in round 1; updated this round (`480003c013`) | API-D01 | |
| `autobyteus-server-ts/tests/integration/desktop-control/desktop-control-composition.integration.test.ts` | Added | API-D02 | |
| `TEST-CATALOG.md` (group `desktop-control`) | Updated | — | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

`TESTING.md`, section "Linux desktop session behaviour", gained the way to test a real update and Remove (its own
`docs(testing)` commit).

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The user's desktop | QEMU/KVM virtual desktop (ENV-5); headless GNOME in Docker (ENV-3, ENV-6) | Only he may be asked or operated on | Physical GPU and screens, his settings |
| The release service | A loopback origin in the guest with a disposable signing key; build-only change of the origin and update feed | Nothing is released; no release secrets | The published download itself (delivery) |
| Extension catalog | Served in the guest, signed with a throwaway key | Not published yet | None for this behavior |
| Model (E03 to E07, D01) | Scripted model | Exact steps | V02 to V07 use a real model |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Virtual machine (`/var/tmp/ab60-vm-round2`, 8.2 GB) | Yes | Powered off; the disk is kept for a further round, to delete when the ticket is done | No QEMU process. The guest's disk held only a symlink to the login share, no copy of the login |
| Codex login link in the machine's read-only share | Yes | Link removed | The user's `auth.json` has one link again |
| Build folder with the disposable signing keys | Yes | Removed | Gone |
| Images `ab60-e2e:run`, `ab60-portal-2404:run`, `ab60-r3-builder:run`; containers | Yes | Removed | Gone; only the user's two containers run, untouched |
| Probes and machine scripts | Yes | Kept in `evidence/` (`API-V-vm-scripts/`, `API-E-journey-scripts/`) | — |

## Preliminary Classification (On `Fail`)

Not applicable. API-V02's resolution is in the revision record.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: not proven: AC-011
  (delivery-owned). User only: the last part of AC-002, AC-007, AC-010
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes:
  - For delivery: AC-011 and REQ-013 are delivery-owned; the user-only parts above go to the user.
  - FU-011: no look or action failed for a missing picture, and none was refused as "changed or is gone" on an unchanged
    screen, in any use this round; API-P09 adds 1,000 calls without one, half of them with the processors saturated. It stays
    open: the cause is unknown.
  - FU-012 (new): a call cut off by a lock is answered as refused although its input may have landed.
  - FU-009 (extended): a conversation can open empty or short after a restart; not Desktop Control.
  - FU-006, FU-008 are unchanged.
