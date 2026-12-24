# Implementation Handoff

## Upstream Artifact Package

All in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/`.

- Upstream review applicability and handoff-rule result: architecture review selected, Pass (ARCH-REV-003 on SR-005). Large and High → source review by `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` ("The app id", the file mapping and the Guidance section for this round)
- Supplemental task artifacts: `card/desktop-control-card.html` and `.png`; `evidence/gnome-lab/`; `evidence/results/prototype-contract.md`; `evidence/app-id/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md`, failure origin CRR-004, after `api-e2e-execution-coverage-report.md`, API-REV-002 `Fail`; answered upstream by SR-005

## Current Implementation Summary

The `desktop-control` extension fills a new node role of the same name (contract version 5). Core gives the agents that list them six tools: `view_desktop`, `click_on_desktop`, `drag_on_desktop`, `scroll_on_desktop`, `type_on_desktop`, `press_keys_on_desktop`. The user allows it once in GNOME's own window. The session program speaks only the desktop's portals. The Computer Use Operator gets the tools and a Wayland section in its skill.

**IR-002 (Local Fix).** Before an action sends anything, the session program reads the shared screen once; if it has gone or changed, nothing is sent (CR-003; also CR-001, CR-002).

**IR-003 (SR-005, extension only).** The permission no longer depends on what started the node (CR-004, API-V02):

- The session job carries `appId: com.autobyteus.DesktopControl`, and the program calls `Register` on the session's own connection before any other portal call.
- A new section "App identity" in `index.mjs` writes `${XDG_DATA_HOME, else ~/.local/share}/applications/com.autobyteus.DesktopControl.desktop` before every session when it is missing or different (written whole, renamed into place), and deletes it on Remove.
- If the file cannot be written or `Register` fails, there is no session: "the desktop did not accept the name of this program". The permission stays, and nothing runs under another id.
- `check` answers "not supported" without `org.freedesktop.host.portal.Registry` (portal older than 1.19.4, Ubuntu 24.04 among them).
- AR-011: the agent's "not supported" text now says the desktop is not GNOME on Wayland or is too old. README names 1.19.4.

| Repository | Worktree (all under `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/`) | Branch | Commit | Base |
| --- | --- | --- | --- | --- |
| autobyteus-workspace (core) | `autobyteus-60-linux-computer-use` | `codex/autobyteus-60-linux-computer-use` | code `833b79e6de` and `62359603f4` (no code change in IR-003), then the ticket documents | `3060fe3960` |
| autobyteus-extensions | `autobyteus-60-extensions` (a clone of its own, `origin` on GitHub) | same name | `1b917e5` (`a4fd5bb`, `b1a03e4`, `5d7fb8b`, `1b917e5`) | `16d283b` |
| autobyteus-agents | `autobyteus-60-agents` (worktree of the shared checkout) | same name | `f0de009` | `3342df0` |

Nothing is pushed, released or deployed. The operator commit merges only after the AutoByteus release that has the tools.

- Implementation cycle: `Rework` (`Design Impact`, answered by SR-005)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review / API/E2E / delivery revision IDs: `CRR-003`, `CRR-004` / `API-REV-002` / `N/A`
- Triggering finding IDs: CR-004 (High; API-V02), AR-011 (Low).

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: three repositories, a new extension with its own session program, a new trust boundary and a frozen contract that grew; IR-003 changes how the desktop identifies the program and adds a file outside the extension's folder.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`.

## Reviewed Behavior Implementation Trace

Paths: `S/` = `autobyteus-server-ts/`, `X/` = the extension's `desktop-control/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install; a missing part is named with its command; elsewhere not available, with the reason | `S/src/extensions/domain/extension-description.ts`, `extension-availability.ts` (container); `X/server/index.mjs` readiness; `desktop_bus.check` (now also `Registry`); `X/ui/index.html` | IMP-04 (hidden GStreamer plugins named), IMP-07 (built node). Old portal: IMP-18, with a stand-in for PyGObject |
| UC-002 | One grant in GNOME's window, which holds however the node is started; anything left off is said | Card → `allow` → `#startSession` → app file → `desktop_session.py` `run_session`: `Bus.register` → session → `permission.json` (0600) | IMP-16: allowed in one scope, used in another and in none; IMP-14: the same case fails on `5d7fb8b` |
| UC-003 | Look, click, drag, scroll, type, keys; refusals that say what to do | Tool → `S/src/desktop-control/desktop-control.ts` → `callAction` → `Control` → `#open` → `#startSession` → `desktop_session.py`: `act` → `require_same_screen` → the input | IMP-16, IMP-09 (screen gone or changed), IMP-06. One missing frame seen once (FU-011) |
| UC-004 | Top-bar stop or card Stop; stays stopped until Resume, also after a restart | `Control.#sessionEnded`, `stopControl`, `resume`; `stopped` stored before the agent is told | IMP-16: both stops, restart, stop during warm-up |
| UC-005 | A lock ends control; the permission stays | `desktop_session.py` `on_closed` + `screen_locked` | IMP-16 with a stand-in lock. **A real lock is not tested (AC-007, with the user)** |
| UC-006 | Forget and Remove revoke the permission; Remove leaves no file behind | `Control.#discard` → `forget` job; `stop(ctx, { removing })` → `deleteAppFile`; `server-part-host.ts`, `extension-manager.ts` (also for an Off extension) | IMP-16: store entry and app file gone on Remove; Off and Forget keep the file (IMP-18) |
| UC-007 | The Operator uses the tools on Wayland, its scripts elsewhere | `autobyteus-agents` `agent-config.json`, `computer-use-operation/SKILL.md` | Text only; **no agent run of mine exercised it** (API-E06 did) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Core, new: `src/desktop-control/`, `src/compositions/desktop-control-composition.ts`, `src/agent-tools/desktop-control/`, the MCP adapter provider, the work-journal converters, `docs/modules/desktop-control.md`.
- Core, changed: extension description, availability, server-part host, Extension Manager; studio server composition; tool loader; web role type; `TEST-CATALOG.md` (group `desktop-control`); `GLOSSARY.md`; `docs/modules/extensions.md`.
- Extension: `server/index.mjs` (owners as sections), `server/desktop_session.py`, `desktop_bus.py`, `desktop_clipboard.py`, `ui/index.html`; packer; `tests/desktop-control.test.mjs`; `tests/desktop-control-live/`; `DESIGN.md`, `README.md`, `TESTING.md`. `catalog.json` is untouched (release only).
- **IR-003 delta** (`git diff 5d7fb8b..1b917e5`): `index.mjs` (section "App identity", `#startSession`, `stop`, `TEXT.notSupported`), `desktop_bus.py` (`Bus.register`, `check`), `desktop_session.py` (register first, its message, header), both test files and the live harness, the three documents.

## Important Assumptions

- The app's node has `XDG_SESSION_TYPE` and `XDG_CURRENT_DESKTOP` in a normal launch.
- The node's `XDG_DATA_HOME` (or `HOME`) is the desktop session's: the portal looks for the app file in the session's folder, not the node's.
- GNOME 50's portal behaves as in the test desktop: the first input event of a session is lost (warm-up); on Cancel it answers and then closes the session; a newly written app file is accepted at once.

## Known Risks

- **A node whose environment names another `XDG_DATA_HOME` than the desktop session's** (for example a terminal that sets its own) writes the file where the portal does not look: every Allow and call fails with "the desktop did not accept the name of this program". It fails safely and keeps the permission; the live case "a name the desktop does not accept" produces exactly this. The design names `XDG_DATA_HOME, else ~/.local/share`, and I kept to it.
- A permission given by the earlier code (`5d7fb8b`) is under the old app id, so it asks for Allow once more. Nothing was released, so only test machines can have one.
- **One look got no picture** ("no picture of the screen arrived", no stream error) in the first of four whole live runs, in capture code IR-003 does not touch. Not reproduced in 658 looks on each server folder, also with the test desktop at half a processor. Cause unknown (FU-011, IMP-17).
- A screen that changes between the check and the last input of the same action (about half a second; longer while typing) is not caught.
- A position from a picture taken before the session was opened anew is mapped with the screen as it is then. The refusal says to look again.
- The first **look** after a screen change still fails with the program's own words; the next one works.
- With two screens, keys and typed text go to the window with the keyboard focus, also on the screen that was not shared (FU-007).
- The isolated E2E launch drops both `XDG_SESSION_TYPE` and `XDG_CURRENT_DESKTOP`, so there the card says "Not available on this desktop". Read in the file, not run.
- Typing pastes: the clipboard holds the agent's text for about a second (design trade-off).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature
- Reviewed root-cause classification: Missing Invariant (Remove invisible to the extension); otherwise no design issue
- Reviewed refactor decision: `Refactor Needed Now`, only `stop(ctx, { removing })`
- Implementation matched the reviewed assessment: `Yes`
- IR-003: the app identity had no owner and was taken from whatever started the node. It now has one (index.mjs "App identity" decides it; the session program only registers what its job says), as SR-005 sets out.
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no fallback to the old id)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (nothing made dead in IR-003)
- Dead code found elsewhere: `None`
- Shared structures remain tight: `Yes`
- Canonical design guidance reapplied: `Yes`
- Deviations from a design principle or the design's file mapping:
  1. The session program is three files, not the mapped one: one file was 539 non-empty lines.
  2. `server/index.mjs` stays one module. The contract and the extensions `DESIGN.md` require it: an Update reloads only `index.mjs`.
- Size guardrails: **`No`, one file is now over, to judge**: `server/index.mjs` went from 494 to **533** lines without comment-only lines (556 to 602 with them). All of it is the app identity (section, `#startSession`, Remove), which the design places in this file, and point 2 above rules out a second module. `desktop_session.py` stays under 500.
- Follow-ups: FU-005 (urgent, sent), FU-007, FU-011 added in IR-003 (not urgent).

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Persisted Data / State Transition Decision")
- Implementation follows it: `Yes`. `permission.json` is unchanged. The app file is new, holds no data of the user's, is rewritten when different and deleted on Remove.

## Environment Or Dependency Notes

- The system packages are Ubuntu's own; nothing is downloaded and no dependency was added. Now needs `xdg-desktop-portal` 1.19.4 or newer.
- The extension tests need a short `TMPDIR` (computer-engine tests' socket paths). One new unit case runs `/usr/bin/python3` and is skipped off Linux.
- The live tests now need a Docker that knows `--security-opt writable-cgroups=true` (tried with 29.8.1). They take about 5 minutes. No container of mine is left; the image `desktop-control-live` is.
- This host has no `make`/`g++`, so four sign-in terminal tests of core fail on branch and base.
- The two untracked `dist/` folders in the core worktree are build output, not part of the change.
- Every test part gets `XDG_DATA_HOME` in its own temporary folder; your real applications folder held no `com.autobyteus.DesktopControl.desktop` after the runs.

## Test Impact Plan

**IR-003**, written before the code change. The extensions repository has `N/A — no test catalog`; its `TESTING.md` names both suites. Search: the agent text is asserted by reference; the session job's shape is asserted in two unit cases; nothing is removed or renamed.

| Test Path Or Case | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- |
| `tests/desktop-control.test.mjs`, environment of every part | Needs Update | — | Must never write into the real applications folder |
| same, two `session` job assertions | Needs Update | AC-002 | The job carries `appId` |
| same, Forget, turned off, removed | Needs Update | REQ-007, 010 | Off and Forget keep the app file, Remove deletes it |
| same, four new cases | Add | AC-001, 002 | App file written when missing or different; `~/.local/share` without `XDG_DATA_HOME`; unwritable → failed, permission kept; `Registry` absent → not supported (the real `check` with a stand-in PyGObject) |
| `tests/desktop-control-live/test-desktop.mjs` | Needs Update | — | Own data folder shared with the test desktop; scopes; writable cgroups |
| `tests/desktop-control-live/live.test.mjs`, new block "the app id" | Add | AC-002, REQ-010 | Allowed in one scope, used in another and in none; file deleted, also while a session is held; `Register` refused; Off keeps, Remove deletes |
| the 18 earlier live cases | Still Valid | AC-002 to AC-009 | Run: the session's start changed |
| core tests | Still Valid | — | No core code changed |

**Core, from IR-001** (`TEST-CATALOG.md` at base `3060fe3960`): groups `extensions`, `agent-tools`, `mcp-and-tool-lists`, `work-journal`, `computers`, `desktop-control` (new), `server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime`, `others`. The per-test decisions are in this file at commit `1036d81047`.

## Checks Run

Environment unless said otherwise: Ubuntu 26.04 x64, Node 22.23.2, `env -i` with a scratch `HOME` and `TMPDIR`. Evidence in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-14 | the new live cases on the old server code (reproduction) | extensions `5d7fb8b` server, new tests | test desktop | real part and program | AC-002; CR-004 | `Fail` as expected | `IMP-14-app-id-live-before.log` | `+ 'not_allowed'` |
| IMP-15 | the new unit cases on the old server code | same | — | server part | — | `Fail` as expected, 9 of 47 | `IMP-15-unit-new-cases-before.log` | `# fail 9` |
| IMP-16 | the whole live suite, clean checkout | extensions `1b917e5` | test desktop, also two screens and scopes | real server part and session program | AC-002, 003, 004, 006, 008, 009; REQ-003, 004, 007, 009, 010; CR-001, 003, 004 | `Pass`, 22 of 22; an earlier run had 21 (FU-011) | `IMP-16-live-suite.log` | `# pass 22`, `# fail 0` |
| IMP-17 | looks counted: 200, 330 after actions, 64 at reduced processor share | server of `5d7fb8b` and `1b917e5` | test desktop | screen capture | REQ-003 | No missing frame | `IMP-17-missing-frame.log`, `IMP-17-frames-probe.mjs` | `"failed":0` in every line |
| IMP-18 | `npm test`; `pack.mjs desktop-control`; `gitleaks` over the unpushed commits | extensions `1b917e5`, clean checkout | `TMPDIR=/tmp/ab60t` | server part, the program's `check`, packer, other extensions; the commits to be pushed | AC-001, 002, 004, 006, 009 | `Pass` | `IMP-18-extensions-tests-pack-gitleaks.log` | `# pass 188`, `# fail 0`; `4 commits scanned`, `no leaks found` |
| IMP-01 | server unit suite | core `833b79e6de`, reused: core code unchanged but a description string | — | server unit, migration, journal, architecture tests | REQ-005, 006, 011; AC-005 | `Fail` on 22 tests, none from this change (FU-005) | `IMP-01-server-unit-suite.log` | `Tests  22 failed \| 11633 passed` |
| IMP-02 | typechecks, licensing, hygiene, test catalog, module cycles, web extension specs | core `833b79e6de`, reused | — | all core changes | — | `Pass` | `IMP-02-core-static-checks.log` | `production errors: 0` |
| IMP-13 | desktop tool tests, typechecks, static gates | core `62359603f4`, reused | — | description and doc | CR-002 | `Pass` | `IMP-13-core-checks.log` | `production errors: 0` (twice) |
| IMP-05 | every card state rendered and driven | extensions `a4fd5bb`, reused: `ui/` unchanged | headless Chrome | `ui/index.html` | REQ-012, AC-004 | `Pass` | `IMP-05-card-behaviour.log`, `IMP-05-card-states-*.png` | 14 `ok` lines |
| IMP-06 | six tool manifests → `DesktopControl` → real part → program | core `833b79e6de`, extensions `a4fd5bb`, reused: core to part unchanged, part to program is IMP-16 | test desktop | seam between the repositories | REQ-003, 005, 006 | `Pass` | `IMP-06-core-tools-to-real-part.log` | `SEAM` lines |
| IMP-07 | real package on a built node; signed catalog e2e | core `833b79e6de`, extensions `a4fd5bb`, reused: install and load unchanged | no Wayland session | install, load, off, remove | AC-001, REQ-001 | `Pass` | `IMP-07-built-node-real-package.log` | `"Not available on this desktop."` |
| IMP-09 | screen-change probes | extensions `5d7fb8b`, reused: that code unchanged, its cases rerun in IMP-16 | test desktop | the screen check | CR-003 | `Pass` | `IMP-09-screen-change-probes.log` | `so nothing was sent` |
| IMP-11 | 20 clicks timed, without and with the screen check | `b1a03e4`, `5d7fb8b` | test desktop | screen check | — | about 60 to 85 ms per click | `IMP-11-screen-check-cost.log` | medians |

IMP-03, 04, 08, 10 and 12 are replaced by the rows above.

- Base merged this round: `No`
- Not run, and why:
  - real systemd scopes, log out, reboot and a real app update with the fixed id: API-V02 and API-V05 on the virtual machine, before any release. The live tests only start the program in cgroups named as systemd names them;
  - a real desktop with a portal older than 1.19.4 (Ubuntu 24.04): the rule is proven with a stand-in only;
  - anything on the user's desktop (AC-007, AC-010): only with him present;
  - an agent run with the tools on any runtime (API-E06 did one in round 1).

## Frontend Rendered-Result Check

`Not Applicable` for IR-003: no rendered surface changes (`ui/` is untouched; the changed text goes to agents). The card was checked in IR-001 (IMP-05).

## Downstream Coverage Hints / Suggested Scenarios

- On the virtual machine (API-V02, API-V05): allow once, then restart the app, log out, reboot and update it, and act each time without a prompt; the permission store then lists `com.autobyteus.DesktopControl`, the app file is in `~/.local/share/applications`, and Remove deletes both.
- A permission left on the test machine from `5d7fb8b` asks once more; start from Forget or a fresh snapshot.
- Count missing frames on the virtual machine (FU-011): many looks in one session and across sessions.
- With the user present: Allow on the real card, then the Operator completes a click-and-type task in a test window (AC-010); lock and unlock (AC-007).
- One real agent run per runtime in use: the picture `view_desktop` returns must open in that runtime's image reader.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it: coverage investigation and independent validation belong to API/E2E, after source review. The live suite in the extensions repository is the surface for anything that must not touch a real desktop.
