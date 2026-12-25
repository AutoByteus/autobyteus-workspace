# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-005`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 5, `/code_reviewer` source review CRR-009 Pass of IR-005 (Desktop Control is contract version 7
  after autobyteus-945 released 6). The release waits for this round, which covers the delta only (DEC-013)
- Prior round reviewed: round 4, `API-REV-004` (`Pass`, 95%)
- Base merged since the prior round: `Yes`, core `118d3ddc72` (`origin/personal` `19397e0ec8`); extensions `426a2e4`
  (`origin/main` `3dc7559`)
- Deviations from the investigation's plan, and why: none. API-V15's `Started` row was not written before the run.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not needed for this round`: API/E2E changed no durable test. The test lines
  the merge changed are implementation's, inside source review CRR-009.

## Tested Builds And Environments

Product code is core `118d3ddc72` (the server rebuilt at HEAD `fbea09a997`, which adds ticket documents only), extensions
`426a2e4`, agents `f0de009`. Nothing ran on the user's desktop, against his running application, or against his Docker
nodes, and no app file was written into his applications folder.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-9 | core `118d3ddc72`, extensions `426a2e4` | GNOME on Wayland test desktop in a Docker container, one screen 1280x800, real desktop portal | The merged built server on Node 22.23.2; web client in headless Chrome; Computer Use Operator in a team on the AutoByteus runtime with a scripted stand-in model | Signed throwaway catalog (today's published entries plus Desktop Control at 7, packed from a fresh clone); `/.dockerenv` removed |
| ENV-10 | released `v1.5.21-beta.7` | The same container desktop | The **published** x64 AppImage (sha256 `83da6698…`, equals its release record), unpacked and run with `--no-sandbox`, its own server and home | The same catalog |
| ENV-7, ENV-8, ENV-3, ENV-5, ENV-6 | rounds 3 and 4 | Virtual machine, headless GNOME in Docker, Ubuntu 24.04 | As recorded in those rounds | For the reused rows |

## Cases

Round 5's cases come first. The rows after them stand on their recorded results: the session program, the extension's
page, the live suite and the desktop app's own code are unchanged, and the released apps of round 4 do not change.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R08 | all | Implementation's merge rerun plan, on the commit under test | IMP-27 gates; IMP-28 unit and architecture 109, API-D01 6, signed catalog 7, `CEL-01`; IMP-29 extensions 242 and packs; IMP-30 parsers; IMP-31, IMP-32 Remove while Off; IMP-33 card | — | Pass | `IMP-27-*` to `IMP-33-*` | `production errors: 0`; `Tests  109 passed`; `# fail 0`; `page errors: 0` | Reused: each log names `118d3ddc72` / `426a2e4`. `CEL-01` passed twice after one failed server start, cause unknown |
| API-V14 | UC-001; AC-011 (older node), DEC-012 | The released beta.7 app | Run the published AppImage; open Settings → Extensions on a catalog that offers version 7; ask its server to install | ENV-10 | Pass | `API-V14-beta7-refuses-version7.log`, `API-V14-beta7-card.png` | `Needs a newer AutoByteus`, no button, `EXTENSION_NOT_AVAILABLE`; six other cards keep Install; nothing written | Most users will be on beta.7 when the entry goes out |
| API-V15 | UC-002, 003, 006; AC-001, 002; AC-005 passing through | Merged server, real package, real portal, real agent run | Install; Allow in GNOME's window; the Operator looks, clicks, types; node restart; again; Off and restart; On; Off, restart, Remove before anything listed the extension | ENV-9 | Pass | `API-V15-merged-node-journey.log`, `API-V15-*.png` | After the restart `start: starting / allowed / started`, no permission window, `AFTER-RESTART` typed; Off: no start, agent told it is not on; after Remove app file absent, grants `[]`, folder gone | Stand-in model: the model choosing what to do is not under test |
| API-R06 | all | Recorded results on `6efea588d4` / `72e6baf` | Implementation's merge rerun plan: IMP-19 gates, IMP-20 server, web, e2e (with D01, D02, R02, R03), IMP-23 extensions, IMP-21, IMP-25, IMP-26 | — | Pass | `IMP-19-merge-gates.log`, `IMP-20-rerun-after-merge.log`, `IMP-23-extensions-merge-tests-pack.log`, `IMP-21-*.log`, `IMP-25-*.log`, `IMP-26-*` | 211 of 211; D01 6 of 6; every step of IMP-20 passed | Round 4, on `6efea588d4`. For what the merge touched, R08 replaces it |
| API-R07 | REQ-001 | The other incoming tests on changed code | The six base test files that build an Extension Manager or mock the composition | ENV-8 | Pass | `API-R07-incoming-tests-round4.log` | `Tests  45 passed (45)` | |
| API-V08 | UC-001; AC-011 (older node), DEC-012 | The released beta.5 app | Install the published AppImage; open Settings → Extensions on a catalog that offers version 6 | ENV-7 | Pass | `API-V08-beta5-older-node-round4.log`, `API-V08-beta5-desktop-control-card-round4.png`, `API-V08-beta5-version-round4.png` | `Needs a newer AutoByteus`, no Install; the other five installable; no extension folder | Round 4. A released app does not change |
| API-V09 | UC-006 (Shared File System, passing through) | Merged installed app, the real mount helper | On beta.5: install, share a folder with the page's own `sudo` command. Merged build: Turn off, quit, start, Remove | ENV-7 | Pass | `API-V09-sfs-remove-off-round4.log`, `API-V09-*.png` | `unlink photos` at 23:26:33 during Remove; `extensions/: state.json`; `keep.txt` unchanged | Round 4. Remove of an Off Shared File System over the merged code: IMP-32 |
| API-V10 | UC-001 to 003, UC-006; AC-001, 002, 003, 008 | Merged installed app, the whole journey | Install from the card; Allow in GNOME's window; the Operator presses and types; quit and start; it presses again; Off; Remove | ENV-7 | Pass | `API-V10-merged-journey-round4.log`, `API-V10-*.png` | Permission window in 0 of 1049 and 0 of 838 screen samples; after Remove no grant, record, app file or folder | Round 4. The start pass changed since: V15 reruns restart and Remove; the desktop app is unchanged |
| API-V11 | UC-006 (other extensions, passing through) | Merged installed app, the published packages | Voice Input, Computer Engine (real download and VM), Tailscale, Your VPN: install, Off, restart, Remove | ENV-7 | Pass | `API-V11-published-extensions-remove-round4.log`, `API-V11-*.png` | `state.json {}`, no extension folder, 0 qemu processes | Round 4. The merge changed starts, not what Remove does to these packages |
| API-V12 | UC-006; REQ-008 | Quit while a session is held | The Operator acts; Ctrl+Q 19 s later | ENV-7 | Pass | `API-V12-quit-while-held-round4.log`, `API-V12-*.png` | 1 s after quit: app 0, session programs 0, sharing sign gone | Round 4. Desktop app unchanged |
| API-V13 | UC-001, 002; AC-001, 003; extensions `72e6baf` | The card's status line in Chinese | Language set to Simplified Chinese; install, Allow, one look by the Operator, Stop, Off, Remove | ENV-7 | Pass | `API-V13-card-in-chinese-round4.log`, `API-V13-zh-*.png` | Six states read in Chinese; no line while Off | Round 4. The base changed the card component; IMP-33 rendered this card again in both languages |
| API-R01 | all | Recorded results | IMP-14 to IMP-18 | — | Pass | `IMP-16-live-suite.log`, `IMP-18-*.log`, `IMP-14-app-id-live-before.log` | 22 of 22 live cases | Round 3; the live suite is unchanged. IMP-18 is replaced by IMP-23 |
| API-R02 | REQ-001, 005 | Server integration | Round 1 run | — | Pass | `API-R02-integration.log` | `22 passed` | Rerun after the merge in IMP-20 |
| API-R03 | REQ-001 | Server e2e | Round 1 run | — | Pass | `API-R03-*.log` | `exit=0` | Rerun after the merge in IMP-20 |
| API-R04 | release build | Extensions fresh start | IMP-18 | — | Pass | `IMP-23-extensions-merge-tests-pack.log` | clean clone | Replaced by IMP-23 and this round's fresh clone |
| API-R05 | static gates | Repository | IMP-13 | — | Pass | `IMP-19-merge-gates.log` | `production errors: 0` | Replaced by IMP-19 |
| API-D01 | UC-003; REQ-005; AC-005 | Built node, native and MCP routes | Durable test | — | Pass | `IMP-20-rerun-after-merge.log` | `Tests  6 passed (6)` | Durable |
| API-D02 | REQ-005; AC-005 | Studio composition | Durable test | — | Pass | `IMP-20-rerun-after-merge.log` | step `server-selected`: `Tests  118 passed (118)` | Durable |
| API-P01 | UC-004; REQ-008, 003 | Screen change during a held session | Round 2 run | — | Pass | `API-P01-round2.log` | `so nothing was sent` | Reused |
| API-P02 | UC-003; REQ-003 | Shared screen pulled out | Round 2 run | — | Pass | `API-P02-round2.log` | nothing on the other screen | Reused |
| API-P03 | UC-003; AC-003 | X11 application on XWayland | Round 2 run | — | Pass | `API-P03-P04-round2.log` | `exact: true` | Reused |
| API-P04 | UC-003 | Real terminal | Round 2 run | — | Pass | `API-P03-P04-round2.log` | two typed lines | Reused |
| API-P05 | UC-005; AC-007 | Stand-in lock screen | — | — | Not Tested | — | — | Superseded by API-V04, a real lock |
| API-P06 | UC-003; REQ-003 | Screens rearranged | Round 2 run | — | Pass | `API-P06.log` | `so nothing was sent` | Reused |
| API-P07 | UC-003; REQ-003, AC-003 | Screen check on a still screen | Round 2 run | — | Pass | `API-P07-still-screen.log` | nothing refused | Reused |
| API-P08 | UC-001; AC-001, DEC-011 | A portal that cannot name a program | Round 3, Ubuntu 24.04 | ENV-6 | Pass | `API-P08-*` | `"state":"notSupported"` | Reused |
| API-P09 | UC-003; REQ-003 (FU-011) | Screen capture on the virtual machine | Round 3 | ENV-5 | Pass | `API-P09-captures-round3.log` | `calls 1000, without success 0` | Reused. A count, not a proof |
| API-P10 | — (attribution) | The conversation view after a restart | Round 3 | ENV-5 | Pass | `API-P10-history-after-restart.log` | plain chat opens empty too | FU-009 |
| API-E01 | UC-001; AC-001 | Card on a container node | Round 1 | ENV-3 | Pass | `API-E01-container-card.log` | `This node runs in Docker` | Reused |
| API-E02 | UC-001, 002; AC-001, 002; REQ-012 | Card, real prompt, node restart | Round 3 | ENV-3 | Pass | `API-E02-round3.log` | no window after restart | Reused |
| API-E03 | UC-003; AC-003, 005; REQ-007 | Native team member, the whole chain | Round 3 | ENV-3 | Pass | `API-E03-E04-round3.log` | exact text, two presses | Reused |
| API-E04 | UC-004; AC-002, 006 | Top-bar stop, restart, Resume | Round 3 | ENV-3 | Pass | `API-E03-E04-round3.log` | `stopped` after restart | Reused |
| API-E05 | UC-006; AC-008, 009; REQ-010, 011 | Forget, Off, Remove, logs | Round 3 | ENV-3 | Pass | `API-E07-E05-round3.log`, `API-E05c-clean-round3.log` | no text, token or picture in logs | Reused |
| API-E06 | UC-007; AC-010 | Real Codex run in the test desktop | — | — | Not Tested | — | — | Superseded by API-V03 |
| API-E07 | UC-004; AC-006; REQ-008 | Stop on the card while a session is held | Round 3 | ENV-3 | Pass | `API-E07-E05-round3.log` | `sessions 0` | Reused |
| API-E08 | UC-002; AC-004 | Cancel or incomplete in GNOME's window | Round 1 | ENV-3 | Pass | `API-E08-cancel-and-incomplete.log` | `You did not allow it` | Reused |
| API-E09 | UC-001; AC-001 | A missing system package | Round 1 | ENV-3 | Pass | `API-E09-missing-package.log` | `sudo apt install gstreamer1.0-pipewire` | Reused |
| API-V01 | UC-001; AC-001 | Installed app on a real desktop | Round 3 | ENV-5 | Pass | `API-V01-*round3.png` | `On / Allowed` | Rerun on the merged build as V10 |
| API-V02 | UC-002; AC-002 | The app's identity across starts, a reboot | Round 3 | ENV-5 | Pass | `API-V02-starts-round3.log` | one stored app id | Reused: desktop app and session program unchanged. Failed in round 2 |
| API-V03 | UC-007; AC-010 | The Computer Use Operator | Round 3 | ENV-5 | Pass | `API-V03-operator-task-round3.log` | German line exact | Rerun on the merged build as V10 |
| API-V04 | UC-004, 005; AC-006, 007 | Real lock screen and top-bar stop | Round 3 | ENV-5 | Pass | `API-V04-real-lock-and-stop-round3.log` | `session: locked` | Reused. FU-012 |
| API-V05 | UC-002; AC-002, DEC-008 | A real update of the managed install | Round 3 | ENV-5 | Pass | `API-V05-real-update-round3.log` | grant kept | Reused: the base changed nothing under `autobyteus-web/electron` |
| API-V06 | UC-003; REQ-003 | Resolution changed while a session is held | Round 2 | ENV-5 | Pass | `API-V06-resolution-change.log` | `so nothing was sent` | Reused |
| API-V07 | UC-006; AC-008; REQ-010 | Remove on a real desktop | Round 3 | ENV-5 | Pass | `API-V07-remove-on-the-desktop-round3.log` | all gone | Rerun on the merged build as V10 |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | V15, V10, V13, V01, E01, E09, P08 | Proven | |
| AC-002 | Yes | V15 (on the merged start pass), V02, V05, V10, E02, IMP-16 | Proven, but for its last part | **Only the user:** once on his desktop, after the release (DEC-013). Every other part passed on a test desktop or a real login session in a virtual machine |
| AC-003 | Yes | V15, E03, V03, V10, P03, P04, IMP-16 | Proven | |
| AC-004 | Yes | E08, IMP-16 | Proven | |
| AC-005 | Yes | D01 (rerun in IMP-28), D02, R02, V15 (Off) | Proven | |
| AC-006 | Yes | V04, E04, E07, IMP-16 | Proven | |
| AC-007 | Yes | (V04) | Only The User Can Check | A real lock with a password on a virtual desktop passed, held and mid-turn. His check comes after the release (DEC-013) |
| AC-008 | Yes | V15 (Remove while never loaded), E05, V07, V10, IMP-16 | Proven | |
| AC-009 | Yes | E05, V01, D01, IMP-16 | Proven | |
| AC-010 | Yes | (V03, V10) | Only The User Can Check | The Operator completed click-and-type tasks in the installed app on a virtual desktop. His check comes after the release (DEC-013) |
| AC-011 | Yes | V14, V08 (its older-node sentence) | Not Proven | **Delivery-owned** (REQ-013): after the releases, on isolated nodes. V14 and V08 show "a node on an older version shows Needs a newer AutoByteus" on the released beta.7 and beta.5 with a test catalog. Not part of this score |

## Validation Confidence Scorecard (Mandatory)

Post-repository means after the reused results (R08), before this round's two journeys.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | AC-002's restart shown again over the new start code; the older-node sentence on beta.7 | AC-002's last part, AC-007 and AC-010 are the user's; AC-011 is delivery's | The user's check |
| Changed-boundary execution directness | 75% | 95% | Real package on the merged server with a real portal; the running beta.7 | The server was started directly, not by the packaged app | The published beta (delivery) |
| Cross-boundary integration realism and mock gap | 80% | 95% | Agent run → tool → node → part → session program → portal | The model is scripted; real models ran in rounds 3 and 4 on the same tool path | — |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | Published AppImage, real GNOME portal, today's published catalog entries | Test catalog and key; container desktop (a virtual machine in round 4, the desktop app unchanged since) | The published beta (delivery) |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | Restart, Off across a restart, On again, Remove of a part never loaded, older-app refusal | FU-011; FU-012; one unexplained `CEL-01` server start | — |
| User-surface, browser, and desktop-shell confidence | 85% | 95% | The card at version 7, on beta.7, and GNOME's window | Physical screens | His computer |
| Durable regression coverage quality and relevance | 95% | 95% | The version boundary, Remove of an Off part and the start pass have durable tests | No durable test joins a real restart with this part (manual, `TESTING.md`) | — |

- Overall post-repository confidence: 84%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (AC-011 is delivery's)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the user's own computer (physical screens and GPU); FU-011; the packaged build of
  the merged code is first produced by the release

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Project Desktop Validation` + `Lifecycle`, on a test desktop in a container
- Confidence gap or residual risk it addresses, and the expected gain: the rewritten start pass with the real part
  across a restart (no test on this commit joins them), and a running beta.7 refusing the package
- Browser validation needed, and why or why not: only as the node's web client inside the journey
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: as planned; the desktop app's code is unchanged,
  so the merged build was not packaged again
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: V14 (released app);
  V15 (server, portal and lifecycle)
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: physical hardware; the published release of this change

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: the permission and app file written before the node restart
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: V15 (the restarted node reads them)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none for this change

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`
- Added or updated paths attached for proportional test-code review: `N/A`
- Diff or repository evidence supplied for removed paths: none removed

The ticket's durable coverage (`autobyteus-server-ts/tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts`,
`autobyteus-server-ts/tests/integration/desktop-control/desktop-control-composition.integration.test.ts`, the
`desktop-control` group of `TEST-CATALOG.md`) passed test review in round 3.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The user's desktop | A GNOME test desktop in a container | Only he may be asked or operated on | Physical GPU and screens, his settings |
| Extension catalog | Served in the container, signed with a throwaway key, through the release's own developer override | Version 7 is not published | None for this behavior |
| The model | A scripted LM Studio stand-in | No login or key needed for this delta | The model's own choices are not tested |
| A computer, for the node | The container's `/.dockerenv` removed | The extension is rightly not offered in Docker | None |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Container `ab60-journey`, image `ab60-e2e:run`, web client on 3650 | Yes | Removed, removed, stopped | Only the user's two containers run; ports free |
| Downloaded beta.7 AppImage, fresh extensions clone, published catalog copy | Yes | Removed | Gone |
| Round 5 scripts | Yes | Kept in `evidence/API-V-round5-scripts/` | — |
| Virtual machine of rounds 2 to 4 (`/var/tmp/ab60-vm-round2`, 11 GB, powered off, owner-only) | Yes | Not used in this round; kept in case a fix is needed after the user's check | **To delete when the ticket closes** |

## Preliminary Classification (On `Fail`)

Not applicable.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: not proven: AC-011
  (delivery-owned). User only, after the release (DEC-013): the last part of AC-002, AC-007, AC-010
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: no rule fits a Large/High Pass without a test change; the result goes back
  to the caller, `/code_reviewer`
- Notes:
  - For delivery: released betas up to beta.7 refuse version 7 (seen on beta.7 and beta.5), so the catalog entry goes
    out only after the beta that has it. AC-011 and REQ-013 are delivery's.
  - For delivery: CR-005 (two document lines still say 6) is delivery's to correct; check the number 7 is still free
    right before the merge.
  - For delivery: the virtual machine folder above can be deleted when the ticket closes.
  - FU-009, FU-011, FU-012 unchanged; no look failed in this round.
