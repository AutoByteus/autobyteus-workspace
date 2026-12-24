# Implementation Handoff

## Upstream Artifact Package

All in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/`.

- Upstream review applicability and handoff-rule result: architecture review selected, Pass (ARCH-REV-002 on SR-003). Large and High → source review by `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (approved; DEC-009, the public release decision, added by `4aa5a54910` while I worked; behaviour unchanged)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `card/desktop-control-card.html` and `.png`; `evidence/gnome-lab/`; `evidence/results/prototype-contract.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md`, round 2 (failure origin, CRR-002), after `api-e2e-execution-coverage-report.md`, round 1 (API-REV-001 `Fail`)

## Current Implementation Summary

The `desktop-control` extension fills a new node role of the same name (contract version 5). Core gives the agents that list them six tools: `view_desktop`, `click_on_desktop`, `drag_on_desktop`, `scroll_on_desktop`, `type_on_desktop`, `press_keys_on_desktop`. The user allows it once in GNOME's own window. The session program speaks only the desktop's portals. The Computer Use Operator gets the tools and a Wayland section in its skill.

**IR-002 (Local Fix).** Before an action sends anything, the session program now reads the shared screen once. If it has gone, or has another size, or its stream has ended (unplugged, rescaled, rotated), nothing is sent and the session ends as `failed`: "The shared screen changed or is gone, so nothing was sent. Look at the desktop again." (CR-003). The descriptor left open at each look is closed (CR-001), and both key texts say that a single character must be on the user's keyboard and that `type_on_desktop` types any text (CR-002).

| Repository | Worktree (all under `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/`) | Branch | Commit | Base |
| --- | --- | --- | --- | --- |
| autobyteus-workspace (core) | `autobyteus-60-linux-computer-use` | `codex/autobyteus-60-linux-computer-use` | code `833b79e6de` and `62359603f4`, then the ticket documents | `3060fe3960` |
| autobyteus-extensions | `autobyteus-60-extensions` (a clone of its own, `origin` on GitHub) | same name | `5d7fb8b` (`a4fd5bb`, `b1a03e4`, `5d7fb8b`) | `16d283b` |
| autobyteus-agents | `autobyteus-60-agents` (worktree of the shared checkout) | same name | `f0de009` | `3342df0` |

Nothing is pushed, released or deployed. The operator commit merges only after the AutoByteus release that has the tools.

- Implementation cycle: `Rework` (`Local Fix`)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API/E2E / delivery revision IDs: `CRR-001`, `CRR-002` / `API-REV-001` / `N/A`
- Triggering finding IDs: CR-003 (High; API-P01, API-P02), CR-001, CR-002 (Low). AR-009 and AR-010 were fixed in IR-001.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: three repositories, a new extension with its own session program, a new trust boundary and a frozen contract that grew.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. No route to the desktop but the portal, no prompt beyond DEC-008's, no picture or typed text stored anywhere else.

## Reviewed Behavior Implementation Trace

Paths: `S/` = `autobyteus-server-ts/`, `X/` = the extension's `desktop-control/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install; a missing part is named with its command; elsewhere not available, with the reason | `S/src/extensions/domain/extension-description.ts`, `extension-availability.ts` (container); `X/server/index.mjs` readiness; `desktop_bus.check`; `X/ui/index.html` | IMP-04 (hidden GStreamer plugins named), IMP-07 (built node). Container: core unit test only |
| UC-002 | One grant in GNOME's window; anything left off is said | Card → `allow` → session job → `permission.json` (0600) | IMP-04: Cancel, each switch off, no answer, Allow |
| UC-003 | Look, click, drag, scroll, type, keys; refusals that say what to do | Tool → `S/src/desktop-control/desktop-control.ts` → `callAction` → `Control` → `desktop_session.py`: `act` → `require_same_screen` → the input | IMP-10, IMP-09 (screen gone or changed), IMP-06 (every tool and refusal across core → part → program) |
| UC-004 | Top-bar stop or card Stop; stays stopped until Resume, also after a restart | `Control.#sessionEnded`, `stopControl`, `resume`; `stopped` stored before the agent is told | IMP-04: both stops, restart, stop during warm-up |
| UC-005 | A lock ends control; the permission stays | `desktop_session.py` `on_closed` + `screen_locked` | IMP-04 with a stand-in lock. **A real lock is not tested (AC-007, with the user)** |
| UC-006 | Forget and Remove revoke the permission | `Control.#discard` → `forget` job; `stop(ctx, { removing })` in `server-part-host.ts`, `extension-manager.ts` (also for an Off extension) | IMP-04: the store entry is gone and a copy of the token is of no use |
| UC-007 | The Operator uses the tools on Wayland, its scripts elsewhere | `autobyteus-agents` `agent-config.json`, `computer-use-operation/SKILL.md` | Text only; **no agent run exercised it** |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Core, new: `src/desktop-control/` (contract, service, process binding), `src/compositions/desktop-control-composition.ts`, `src/agent-tools/desktop-control/`, the MCP adapter provider, the work-journal converters, `docs/modules/desktop-control.md`.
- Core, changed: extension description, availability, server-part host, Extension Manager; studio server composition; tool loader; web role type; `TEST-CATALOG.md` (new group `desktop-control`); `GLOSSARY.md`; `docs/modules/extensions.md`.
- Extension: `server/index.mjs` (owners as sections), `server/desktop_session.py` (messages listed in its header), `desktop_bus.py`, `desktop_clipboard.py`, `ui/index.html`; packer (`server/` whole from version 5; the other four packages are byte for byte as before); `tests/desktop-control.test.mjs`; `tests/desktop-control-live/`; `DESIGN.md`, `README.md`, `TESTING.md`. `catalog.json` is untouched (release only).

## Important Assumptions

- The app's node has `XDG_SESSION_TYPE` and `XDG_CURRENT_DESKTOP` in a normal launch (seen in an agent shell under the user's running app).
- GNOME 50's portal behaves as in the test desktop. Two behaviours found there shape the code: the first input event of a session is lost (warm-up), and on Cancel the desktop answers the request and then closes the session.

## Known Risks

- **Found and fixed here:** Cancel was first reported as `stopped`, because the portal's `Session.Closed` came in the same loop turn as the answer. `Closed` is now handled once nothing else is waiting. The scripted tests cannot see this; the live Cancel case does.
- **Found by API/E2E, fixed in IR-002:** the program looked the shared screen up once per session, so input followed a screen that had gone or changed. I had not run an action after the screen changed during a session.
- A screen that changes between the check and the last input of the same action (about half a second; longer while typing) is not caught.
- A position from a picture taken before the session was opened anew (after the 2-minute idle end, or after this refusal) is mapped with the screen as it is then. The refusal says to look again.
- The first **look** after a change still fails with the program's own words (`no picture of the screen arrived: stream error: target not found`); the next one works. A look sends no input, so I left it as it was.
- With two screens, keys and typed text go to the window with the keyboard focus, also on the screen that was not shared (FU-007). Keys name no screen; the check cannot change that.
- DEC-008 (a window for at most 1 s once, after an app update) is exercised with an unusable permission, not with a real app update.
- Not tested: a real lock or logout; a really unplugged screen or a change of resolution (the test desktop's screens are virtual, with one mode each); whether the permission survives an app update.
- The isolated E2E launch drops both `XDG_*` variables (`autobyteus-web/electron/server/isolatedBaselineEnv.json`), so there the card says "Not available on this desktop". Read in the file, not run.
- Typing pastes: the clipboard holds the agent's text for about a second (design trade-off).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature
- Reviewed root-cause classification: Missing Invariant (Remove invisible to the extension); otherwise no design issue
- Reviewed refactor decision: `Refactor Needed Now`, only `stop(ctx, { removing })`
- Implementation matched the reviewed assessment: `Yes`
- IR-002: the defect was a missing invariant inside one owner (the session program); fixed there with one check before `act`, no new end, message or stored field, as CRR-002 said.
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (a redundant delete in `runUpdate`)
- Dead code found elsewhere: `None`
- Shared structures remain tight: `Yes`
- Canonical design guidance reapplied: `Yes`
- Deviations from a design principle or the design's file mapping:
  1. The session program is three files, not the mapped one (`desktop_session.py`, `desktop_bus.py`, `desktop_clipboard.py`): one file was 539 non-empty lines.
  2. `server/index.mjs` stays one module. The extensions `DESIGN.md` and the contract require it: an Update reloads only `index.mjs`, so a sibling module would stay as the old version had it.
- Size guardrails: `Yes`, **with one case to judge**: `server/index.mjs` is 494 lines without comment-only lines and 556 with them. Core: `extension-manager.ts` did not grow (499 non-empty, one line shorter in total); `build-studio-server.ts` 476. New files over 220 lines (`index.mjs`, `desktop_session.py` 356, the page 241) are whole new owners, split where the rules allow.
- Follow-ups: FU-005 added (urgent; told the Solution Designer); FU-007 added in IR-002 (not urgent).

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Persisted Data / State Transition Decision")
- Implementation follows it: `Yes`. New data only, in the extension's own folder; a missing or unreadable `permission.json` means "not allowed".

## Environment Or Dependency Notes

- The system packages are Ubuntu's own; nothing is downloaded and no dependency was added to core.
- The extension tests need a short `TMPDIR` (computer-engine tests' socket paths).
- This host has no `make`/`g++`, so `node-pty` is not compiled in a fresh install: four sign-in terminal tests fail here on branch and base.
- The live tests now also run a desktop with two screens and take about 4.5 minutes.
- The live tests need Docker. They left the image `desktop-control-live` (about 1.6 GB) on this machine; no container of mine is left.
- The two untracked `dist/` folders in the core worktree are build output, not part of the change.

## Test Impact Plan

Written before the first code change, from `TEST-CATALOG.md` at base `3060fe3960`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | New role, contract version 5, `stop(ctx, { removing })`, Remove of an Off extension, web role type | 3 (version 5 was unknown) |
| `agent-tools` | New server tool family | — |
| `mcp-and-tool-lists` | Six new MCP adapter tools | 2 |
| `work-journal` | Six new line converters | — |
| `computers` | Its live e2e pins contract 5 as "newer than this app" | 3 |
| `desktop-control` (new group) | New feature folder `src/desktop-control/` | — |
| `server-lifecycle` | Studio composition and tool loader | 9 |
| `migrations`, `projects`, `remote-collaboration`, `app-runtime` | Named by the catalog for a server composition change | 9 |
| `others` | Always | — |

Unaffected areas:

- The change adds no run lifecycle, stream, status or prompt behaviour: the runtime groups, `agent-runs`, `streaming`,
  `run-history`, `teams`, `orgs`, `collaboration`, `conversation-view`, `composer`, `run-settings`, `compaction`,
  `token-usage`, `background-tasks`, `memory`.
- The new tools are opt-in by agent definition, so the tools a run gets by default do not change: the same runtime groups.
- Every other group: no changed owner, name or screen of theirs.

Search: nothing is removed or renamed; the changed owners are below.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Contract versions, roles, availability | `grep -nE "contractVersion: *[0-9]\|SUPPORTED_CONTRACT_VERSIONS\|computer-engine\"\]"` over server and web tests | `extension-availability.test.ts`, `extension-manager.test.ts`, `computer-engine-live.e2e.test.ts` (pin 5 as newer); `extension-signed-catalog.e2e.test.ts` (max + 1) |
| Server part `stop`, Extension Manager | `grep -lE "\.stop\(ctx\|LoadedServerPart\|server-part-host\|extension-manager"` | `extension-parts.test.ts`, `extension-manager.test.ts`, `extension-stopping-listeners.test.ts` |
| Tool registration and adapter list | `grep -lE "registerComputerTools\|ComputerToolsMcpAdapterProvider\|loadAgentTools\|DefaultAgentToolMcpAdapterProviders\|platformToolConverters"` | `agent-tool-loader.test.ts` and `application-framework-boundaries.test.ts` (exact lists); `platform-completeness.test.ts`; MCP host, session and route tests (derive the list) |
| Studio composition | `grep -lE "build-studio-server\|buildStudioServer\|composeNodeExtensions\|composeComputers"` | `studio-*-order`/`exit` composition tests, `agent-provider-composition-boundaries.test.ts`, startup e2e |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/startup/server-lifecycle/agent-tool-loader.test.ts` | server-lifecycle | Needs Update | REQ-005 | Exact loader specs and order |
| `tests/architecture/others/application-framework-boundaries.test.ts` | others | Needs Update | REQ-005 | Exact server-owned tool spec list |
| `tests/unit/extensions/extension-manager.test.ts` | extensions | Needs Update, Add | REQ-010 | "Future" version 5 becomes 6; Remove passes `removing`, also when Off |
| `tests/unit/extensions/extension-availability.test.ts` | extensions | Needs Update, Add | AC-001 | 5 becomes 6; the role in a container |
| `tests/unit/extensions/extension-parts.test.ts` | extensions | Add | REQ-010 | `stop` receives `{ removing }` |
| `tests/unit/extensions/extension-stopping-listeners.test.ts` | extensions | Still Valid | — | Listener order unchanged |
| `tests/e2e/computers/computer-engine-live.e2e.test.ts` (newer-version case) | computers | Needs Update | — | 5 becomes 6 |
| `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | extensions | Still Valid | — | Uses the highest version + 1 |
| `tests/agent-work-journal/rendering/work-journal/platform-completeness.test.ts` | work-journal | Still Valid | — | Requires a converter for each new tool |
| `tests/agent-work-journal/rendering/work-journal/platform-tool-converters.test.ts` | work-journal | Add | REQ-011 | Typed text shows as a count only |
| `tests/unit/agent-tools/desktop-control/` | agent-tools | Add | REQ-003, 005 | Argument shapes, limits, error shape, MCP form |
| `tests/unit/desktop-control/` | desktop-control | Add | REQ-005, AC-005 | Application run refused, provider off, strict answers |
| Web extension specs (`ExtensionsManager.spec.ts`, `ExtensionCard.spec.ts`) | extensions | Still Valid | — | The web change is a type value |
| Extensions `tests/desktop-control-live/live.test.mjs` | (extensions repository, no catalog) | Add | REQ-003; CR-001, CR-003 | IR-002: the shared screen pulled out; scale and orientation changed; descriptors over eleven looks |
| Extensions `tests/desktop-control.test.mjs` | same | Still Valid | — | IR-002: a scripted session program; the check is inside the real program |
| `tests/unit/agent-tools/desktop-control/` | agent-tools | Still Valid | CR-002 | IR-002 changes a description no test reads |

| `tests/unit/extensions/*`, web extension specs | extensions | Run | — | IMP-01, IMP-02 |

- Selected to run: IMP-01 (the server unit suite holds every picked group's unit, journal and architecture tests), IMP-02 (web extension specs), IMP-07 (signed catalog e2e). The picked groups' other e2e and integration tests were not run.

## Checks Run

Environment unless said otherwise: Ubuntu 26.04 x64, Node 22.23.2, `env -i` with a scratch `HOME` and `TMPDIR`. Evidence in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts test:unit`, failures rerun alone and on the base | core `833b79e6de` — IR-002: reused; its core change is a description string and a doc | as above | server unit, migration, journal, architecture tests | REQ-005, 006, 011; AC-005 | `Fail` on 22 tests, none from this change | `IMP-01-server-unit-suite.log` | `Tests  22 failed \| 11633 passed`; alone 13 still fail; the base fails 12 in the same files, and the one file that differs passes 8 of 8 alone |
| IMP-02 | typechecks (server, web), licensing, hygiene, `check:test-catalog`, `check:module-cycles --ticket`, web extension specs | core `833b79e6de` — IR-002: both typechecks rerun (IMP-13); module cycles reused, no import changed | as above | all core changes | — | `Pass` | `IMP-02-core-static-checks.log` | `production errors: 0` (twice), `new reciprocal folder pairs: 0`, `Tests  112 passed` |
| IMP-03 | `npm test`; `pack.mjs desktop-control`; archive list | extensions `a4fd5bb` (still valid at `b1a03e4`) — replaced by IMP-12 | `TMPDIR=/tmp/ab60t` | server part with a scripted program, packer, other extensions | AC-001, 004, 006, 009 | `Pass` | `IMP-03-extensions-tests-and-pack.log` | `# pass 184`, `# fail 0` |
| IMP-04 | the live suite | extensions `b1a03e4` — replaced by IMP-10 | test desktop: GNOME Shell 50 headless in Docker, 1280x800 and 2560x1600 at scales 1, 1.25, 2 | real server part and session program | AC-002, 003, 004, 006, 008, 009; REQ-004, 007, 009 (stand-in) | `Pass` | `IMP-04-live-desktop-tests.log` | `ℹ pass 15`, `ℹ fail 0` |
| IMP-05 | render every card state and drive its buttons | extensions `a4fd5bb` (`ui/` unchanged since) — IR-002: reused, `ui/` unchanged | headless Chrome, scratch harness | `ui/index.html` | REQ-012, AC-004 | `Pass` | `IMP-05-card-behaviour.log`, three `IMP-05-card-states-*.png` | 14 `ok` lines |
| IMP-06 | temporary vitest: the six tool manifests → `DesktopControl` → real part → program | core `833b79e6de`, extensions `a4fd5bb` — IR-002: not rerun; core to part is unchanged, part to program is IMP-10 | test desktop | the seam between the repositories | REQ-003, 005, 006 | `Pass` | `IMP-06-core-tools-to-real-part.log` | `SEAM` lines: `done`, and six refusal reasons |
| IMP-07 | server build; signed catalog e2e; temporary case installing the real package | core `833b79e6de`, extensions `a4fd5bb` — IR-002: not rerun; the install and load path is unchanged | built node, no Wayland session | install, load, page, off, remove; `stop(removing)` path | AC-001, REQ-001 | `Pass` | `IMP-07-built-node-real-package.log` | `"message":"Not available on this desktop."`, 7 signed catalog tests |
| IMP-08 | `gitleaks git --log-opts="origin/main..HEAD"` | extensions `b1a03e4` — replaced by IMP-12 | as above | the commits to be pushed | — | `Pass` | `IMP-08-gitleaks.log` | `no leaks found` |
| IMP-09 | the three probes of API/E2E and CRR-002, before and after; after the fix also a screen that is not shared plugged in and pulled out | extensions `b1a03e4`, `5d7fb8b` | test desktop, Docker | the session program through the real server part | REQ-003; CR-003, API-P01, API-P02 | Before: `Fail`; after: `Pass` | `IMP-09-screen-change-probes.log` | after: `so nothing was sent`; `arrived on the never shared screen: []`; unshared screen plugged or pulled: `done` |
| IMP-10 | the live suite; the three new cases on the program of `b1a03e4` | extensions `5d7fb8b` | test desktop, also two screens | real server part and session program | AC-002, 003, 004, 006, 008, 009; REQ-003, 004, 007, 009 (stand-in); CR-001, CR-003 | `Pass`, 18 of 18; the new cases fail on the old program | `IMP-10-live-desktop-tests.log` | `ℹ pass 18`, `ℹ fail 0`; old program: `Missing expected rejection`, `18 descriptors after one look, 28 after eleven` |
| IMP-11 | 20 clicks timed, old and new program | extensions `b1a03e4`, `5d7fb8b` | test desktop | the added screen check | — | Measured: the check adds about 60 ms (1280x800) and 85 ms (2560x1600) to a click | `IMP-11-screen-check-cost.log` | median 464 ms before; 527 and 549 ms after |
| IMP-12 | `npm test`; `pack.mjs desktop-control`; `gitleaks` over the unpushed commits | extensions `5d7fb8b` | `TMPDIR=/tmp/ab60t` | server part with a scripted program, packer, other extensions; the commits to be pushed | AC-001, 004, 006, 009 | `Pass` | `IMP-12-extensions-tests-pack-gitleaks.log` | `# pass 184`, `# fail 0`; `3 commits scanned`, `no leaks found` |
| IMP-13 | desktop tool tests; server and web typecheck; licensing, hygiene, `check:test-catalog` | core `62359603f4` | as above | the changed description and doc | CR-002 | `Pass` | `IMP-13-core-checks.log` | `production errors: 0` (twice) |

- Base merged this round: `No`
- IR-002 reproduction first: the three probes failed at `b1a03e4` as reported (IMP-09, before).
- Not run, and why:
  - anything on the user's desktop (AC-007, AC-010, the real-desktop part of AC-002, DEC-008 after an update): only with him present; only he answers the prompt;
  - an agent run with the tools on any runtime, and the Operator's new skill text;
  - the tools and card inside the packaged or running app;
  - e2e and integration tests of the other picked groups (gated or needing a live system);
  - `IMP-06`'s and `IMP-07`'s added cases are temporary and not committed;
  - IR-002: API/E2E's own core tests (API-D01, D02) and built-node journeys, for its next round (the core change is one description string).
    Its round 1 already ran a real Codex agent with the tools (API-E06).

## Frontend Rendered-Result Check

- Affected surfaces: the extension's card page (the generic extension card around it is unchanged). IR-002 changes no rendered surface.
- References: the card supplement (17 states), shown to the user with the design.
- Existing patterns reviewed: the Your VPN page (bridge, resize, locale), the app's extension page frame.
- Surface used: the real `index.html` in sandboxed frames at the card's width, headless Chrome, a harness answering the bridge. The project's testing guideline names no preview for extension pages.
- Inspected: all 17 states in `en` and `zh-CN`; 300 px; Allow, Stop, Resume, Forget, Check again; a button's error over later polls; busy and double click; keyboard focus; hidden page; off and unreachable.
- Found and corrected while writing the page: a button's error was wiped by the next poll. The renders matched the supplement.
- Not verified: inside the running app. Where apt is not the package manager, the Chinese page shows the plain part names in English (the data contract sends names from the server part, which has no language).

## Downstream Coverage Hints / Suggested Scenarios

- IR-002: the three probes in `evidence/` (API-P01, API-P02, CRR-002); they are the quickest proof on the program.
- With the user present: Allow on the real card, then the Operator completes a click-and-type task in a test window (AC-010); restart the app and act without a prompt (AC-002); lock and unlock (AC-007). Reason: these are the ordinary first day of use, and the app's real identity is what the permission is tied to.
- One real agent run per runtime in use: the picture path `view_desktop` returns must open in that runtime's image reader, or the agent is blind. Reason: only the tool's MCP form is unit tested.
- A team member using the desktop: the card names it (AR-001). Reason: the Operator is a member of a team.
- A node in a container shows the reason on the card (AC-001). Reason: the user runs such nodes.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it: coverage investigation and independent validation belong to API/E2E, after source review. The live suite in the extensions repository is the surface for anything that must not touch a real desktop.
