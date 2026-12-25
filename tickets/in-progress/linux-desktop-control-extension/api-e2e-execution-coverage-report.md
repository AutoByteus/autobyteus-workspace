# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-004`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 4, `/code_reviewer` source review CRR-007 Pass of IR-004 (Desktop Control is contract version
  6, design SR-006; delivery had blocked on DR-001 because autobyteus-834 released version 5)
- Prior round reviewed: round 3, `API-REV-003` (`Pass`, 95%)
- Base merged since the prior round: `Yes`, core `6efea588d4` (`origin/personal` `674938a23c`); extensions `72e6baf`
  (`origin/main` `b3ec7c6`, then the card's status line in Chinese)
- Deviations from the investigation's plan, and why:
  - API-V08 planned "try to install": the card of an unsupported version has no Install button, which is the only way a
    user installs, so there is nothing to try.
  - API-V13 (the card in Chinese) was added during the run, with its reality check: that line is the one extension
    behavior that changed since round 3.
  - API-V09: the merged build was put in place of the installed beta.5 AppImage by hand. The released app's updater
    takes only release-signed builds, and this build is not released. Round 3's API-V05 ran the updater itself.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not needed for this round`: API/E2E changed no durable test. Since the test
  review of round 3 (`b01742bebb`) one line of API-D01 changed (contract version 5 to 6), implementation's, inside source
  review CRR-007.

## Tested Builds And Environments

Product code is core `6efea588d4` (built at `02394a435c`; only ticket documents differ), extensions `72e6baf`, agents
`f0de009`. Later core commits hold ticket documents and evidence only. Nothing ran on the user's desktop, against his
running application, or against his Docker nodes, and no app file was written into his applications folder.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-7 | all three (round 4) | QEMU/KVM virtual machine: Ubuntu 26.04.1, GDM, GNOME Shell 50.1 on Wayland, xdg-desktop-portal-gnome 50.0, one virtual screen 1280x800 | The **published** `1.5.21-beta.5` AppImage, installed by its own installer (sha256 `89db8beb…`, equals its release record); then the merged build as `1.5.21-beta.99` (sha256 `88126511…`) in its place, over the same data | Catalog signed with a throwaway key: four published packages byte for byte, Shared File System 1.0.0 (`22ccff7a…`) and Desktop Control 1.0.0 (`3e6a5b3f…`) packed from a fresh clone of `72e6baf`; Computer Use Operator on Codex App Server, GPT-6.1 Terra |
| ENV-8 | core `02394a435c` | This computer, `env -i`, temporary `HOME` | Vitest | For API-R07 only |
| ENV-3, ENV-5, ENV-6 | round 3 (`62359603f4`, `1b917e5`) | Headless GNOME in Docker; the virtual machine; Ubuntu 24.04 | As recorded in round 3 | For the reused rows |

## Cases

Round 4's cases come first. The rows after them ran in earlier rounds and stand on their recorded results: the session
program, the extension's page, the live suite and the desktop app's code are unchanged, and the ticket's core change is
the same outside the version number and the places both sides changed.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R06 | all | Recorded results on `6efea588d4` / `72e6baf` | Implementation's merge rerun plan: IMP-19 gates, IMP-20 server, web, e2e (with D01, D02, R02, R03), IMP-23 extensions, IMP-21, IMP-25, IMP-26 | — | Pass | `IMP-19-merge-gates.log`, `IMP-20-rerun-after-merge.log`, `IMP-23-extensions-merge-tests-pack.log`, `IMP-21-*.log`, `IMP-25-*.log`, `IMP-26-*` | 211 of 211; D01 6 of 6; every step of IMP-20 passed | Reused: no file outside the ticket folder changed since. Setup failures on first tries are listed in IMP-20 |
| API-R07 | REQ-001 | The other incoming tests on changed code | The six base test files that build an Extension Manager or mock the composition | ENV-8 | Pass | `API-R07-incoming-tests-round4.log` | `Tests  45 passed (45)` | |
| API-V08 | UC-001; AC-011 (older node), DEC-012 | The released beta.5 app | Install the published AppImage; open Settings → Extensions on a catalog that offers version 6 | ENV-7 | Pass | `API-V08-beta5-older-node-round4.log`, `API-V08-beta5-desktop-control-card-round4.png`, `API-V08-beta5-version-round4.png` | `Needs a newer AutoByteus`, no Install; the other five installable; no extension folder | Closes "a running beta was not tried" |
| API-V09 | UC-006 (Shared File System, passing through) | Merged installed app, the real mount helper | On beta.5: install, share a folder with the page's own `sudo` command. Merged build: Turn off, quit, start, Remove | ENV-7 | Pass | `API-V09-sfs-remove-off-round4.log`, `API-V09-*.png` | `unlink photos` at 23:26:33 during Remove; `extensions/: state.json`; `keep.txt` unchanged | File server stood in for (0.3.0 is unreleased). The one-time setup stays, as the dialog says |
| API-V10 | UC-001 to 003, UC-006; AC-001, 002, 003, 008 | Merged installed app, the whole journey | Install from the card; Allow in GNOME's window; the Operator presses and types; quit and start; it presses again; Off; Remove | ENV-7 | Pass | `API-V10-merged-journey-round4.log`, `API-V10-*.png` | Permission window in 0 of 1049 and 0 of 838 screen samples; after Remove no grant, record, app file or folder | Reruns V01, V03 and V07 on the merged build |
| API-V11 | UC-006 (other extensions, passing through) | Merged installed app, the published packages | Voice Input, Computer Engine (real download and VM), Tailscale, Your VPN: install, Off, restart, Remove | ENV-7 | Pass | `API-V11-published-extensions-remove-round4.log`, `API-V11-*.png` | `state.json {}`, no extension folder, 0 qemu processes | Not signed in, no VPN, no voice model, no computer started |
| API-V12 | UC-006; REQ-008 | Quit while a session is held | The Operator acts; Ctrl+Q 19 s later | ENV-7 | Pass | `API-V12-quit-while-held-round4.log`, `API-V12-*.png` | 1 s after quit: app 0, session programs 0, sharing sign gone | |
| API-V13 | UC-001, 002; AC-001, 003; extensions `72e6baf` | The card's status line in Chinese | Language set to Simplified Chinese; install, Allow, one look by the Operator, Stop, Off, Remove | ENV-7 | Pass | `API-V13-card-in-chinese-round4.log`, `API-V13-zh-*.png` | Six states read in Chinese; no line while Off | The two "unavailable" lines cannot be produced on this desktop (IMP-25 read one) |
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
| AC-001 | Yes | V10, V13, V01, E01, E09, P08 | Proven | |
| AC-002 | Yes | V02, V05, V10, E02, IMP-16 | Proven, but for its last part | **Only the user:** "once on the user's desktop". Tried: every other part on a real login session in a virtual machine |
| AC-003 | Yes | E03, V03, V10, P03, P04, IMP-16 | Proven | |
| AC-004 | Yes | E08, IMP-16 | Proven | |
| AC-005 | Yes | D01, D02, R02 (rerun in IMP-20) | Proven | |
| AC-006 | Yes | V04, E04, E07, IMP-16 | Proven | |
| AC-007 | Yes | (V04) | Only The User Can Check | A real lock with a password on a virtual desktop passed, held and mid-turn. The approved verification names his desktop, with him |
| AC-008 | Yes | E05, V07, V10, IMP-16 | Proven | |
| AC-009 | Yes | E05, V01, D01, IMP-16 | Proven | |
| AC-010 | Yes | (V03, V10) | Only The User Can Check | The Operator completed click-and-type tasks in the installed app on a virtual desktop. The approved verification names his desktop, with him |
| AC-011 | Yes | V08 (its older-node sentence) | Not Proven | **Delivery-owned** (REQ-013): after the releases, on isolated nodes. V08 shows the sentence "a node on an older version shows Needs a newer AutoByteus" on the released beta.5 with a test catalog. Not part of this score |

## Validation Confidence Scorecard (Mandatory)

Post-repository means after the reused results (R06) and R07, before the installed-app cases of this round.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 95% | Every criterion that can be proven here is, the older-node refusal included | AC-002's last part, AC-007 and AC-010 are the user's; AC-011 is delivery's | The user's check |
| Changed-boundary execution directness | 75% | 95% | Released beta.5 and the merged build as installed apps, real portal, real mount helper | Virtual hardware | His computer |
| Cross-boundary integration realism and mock gap | 75% | 95% | The whole chain with a real model on the merged build; five published or new packages through the real node | Claude, Grok and AGY models did not open a picture (round 3) | A test vault |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | Published app, real installer, login, app grid, restarts | Test catalog and key; the merged build put in place by hand; a stand-in file server | The published beta (delivery) |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | Refusal by an older node, quit while held, Off, Remove of Off parts, restarts; lock, stop, update and screen changes from round 3 | FU-011; FU-012 | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | Cards, dialogs and GNOME's window in the installed app, in English and Chinese | Physical screens | His computer |
| Durable regression coverage quality and relevance | 95% | 95% | The merge's behavior is in the existing tests (version 6, Remove of an Off part); D01, D02 | Restarts, reboot, a real update and the installed-app journeys are manual (`TESTING.md`) | — |

- Overall post-repository confidence: 81%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (AC-011 is delivery's)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the user's own computer (physical screens and GPU); FU-011; the base has moved again
  and is not merged here (Notes)

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Project Desktop Validation` + `Lifecycle`, on a virtual desktop
- Confidence gap or residual risk it addresses, and the expected gain: what the reused repository results cannot show: a
  running older app refusing version 6, the merged installed app, Remove with the mount helper installed, other
  published extensions on the merged node
- Browser validation needed, and why or why not: no; the web card was checked in Chrome by IMP-26 and here in the app
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: the published beta.5 installed by its own
  installer on the virtual desktop, then the merged build in its place; driven through the machine's screen, keyboard
  and mouse
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: V08, V11, V13 (pages);
  V09, V10, V12 (node, helper, portal and lifecycle)
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: physical hardware; the published release of this change

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: beta.5's data folder with Shared File System installed and sharing
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: V09 (the merged build reads it and serves the
  share again with no step)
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
| The user's desktop | QEMU/KVM virtual desktop | Only he may be asked or operated on | Physical GPU and screens, his settings |
| Extension catalog | Served in the machine, signed with a throwaway key, through the release's own developer override | Version 6 is not published | None for this behavior |
| The release of this change | Merged build with build-only trust, put in place of the installed AppImage | Not released; the released updater takes only release-signed builds | The real beta-to-beta update of this build (delivery) |
| The file server 0.3.0 | A stand-in program named by `AUTOBYTEUS_FILE_SERVER_PROGRAM_URL` | autobyteus-834's program is not released; a real install downloads nothing | Serving files is not exercised; the helper, sudo rule and part are real |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Virtual machine (`/var/tmp/ab60-vm-round2`, 11 GB) | Yes | Powered off; its sudo file restored; the pre-round disk snapshot deleted; folder `0700`, image `0600`; kept for a further round, to delete when the ticket is done | No QEMU process |
| Codex's log database inside the machine | Yes | Shredded. It held 31 token-like (JWT) strings from the agent runs there, in an image other accounts on this computer could read. **This corrects round 3's note** that the machine held no copy of the login: it held no `auth.json`, but did hold these | No token-like string left in the guest's files; freed blocks may remain in the now owner-only image until it is deleted |
| Codex login link in the machine's read-only share | Yes | Link removed | The user's `auth.json` has one link |
| Build folder with disposable keys (16 GB), image `ab60-r4-builder:run`, temporary folders in scratch and `/tmp` | Yes | Removed | Gone; only the user's two containers run, untouched. `ab60-gnome-lab` predates my work and was left |
| Machine scripts | Yes | Kept in `evidence/API-V-vm-scripts/`, the build script in `evidence/API-V-round4-build.sh.txt` | — |

## Preliminary Classification (On `Fail`)

Not applicable.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: not proven: AC-011
  (delivery-owned). User only: the last part of AC-002, AC-007, AC-010
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes:
  - For delivery: `origin/personal` was at `427c1c59b9` on 2026-12-25 and is not merged here. It merges without a
    conflict and supports contract versions 1 to 5, so 6 is free on it. Both sides changed only `GLOSSARY.md` and
    `autobyteus-server-ts/docs/modules/README.md`; it changes nothing under the server's `src/extensions`. The unmerged
    autobyteus-945 also uses 6: check the number again before the merge.
  - For delivery: released betas refuse version 6 (seen on beta.5), so the catalog entry goes out only after the beta
    that has it. AC-011 and REQ-013 are delivery's; the user-only parts above go to the user.
  - Shared File System's Remove (the review's second item): listing the Extensions page loads every installed part, Off
    ones too, on the base code as well. So in the app, Remove already stopped that part before this ticket; its
    load-before-stop matters only when nothing has listed the extensions since the node started. The helper's `unlink`
    of a missing link succeeds.
  - Not run: Remove of an Off Shared File System that is connected to another computer's folder. Read in the code: a part
    that never started holds no live connection, so nothing is unmounted.
  - FU-009 (extended): seen again on the merged base. FU-011 and FU-012 are unchanged; no look failed this round.
