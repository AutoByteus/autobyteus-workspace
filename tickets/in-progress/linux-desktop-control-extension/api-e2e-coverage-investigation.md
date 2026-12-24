# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved, SR-003)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-003)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `card/desktop-control-card.html` and `.png`, `evidence/gnome-lab/`, `evidence/results/prototype-contract.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001, Pass)
- Delivery Revision Record: `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, source review CRR-001 Pass
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

A new extension (`desktop-control`) fills a new node role. Core offers six opt-in tools that reach it. The extension runs
a Python session program that speaks GNOME's portals. REQ-001 to REQ-012 and AC-001 to AC-010 apply. Code under test:

| Repository | Commit | Base |
| --- | --- | --- |
| autobyteus-workspace (core) | code `833b79e6de` (HEAD `1cf608e1f4` adds only ticket documents) | `3060fe3960` |
| autobyteus-extensions | `b1a03e4` | `16d283b` |
| autobyteus-agents | `f0de009` | `3342df0` |

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-007.
- Real-use scenarios added from the implemented behavior: a monitor or display-scale change while a session is held
  (API-P01); two screens with the second one shared, then unplugged (API-P02); typing into an X11 (XWayland) application
  (API-P03); typing into a real terminal (API-P04); GNOME's own lock screen instead of the stand-in (API-P05); a restart
  of AutoByteus while a session is held (API-E04).
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected as unsupported: none recorded. The reviewer rejected CG-3 to CG-6 (not tested).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 install, readiness, availability | New | REQ-001, AC-001 | Real node installs the real package; container node; card in the app |
| UC-002 Allow in GNOME's window | New | AC-002, AC-004 | Card in the app plus the real prompt; live suite reused for each refusal |
| UC-003 look and act | New | AC-003, AC-005 | Real agent runs through core, extension and GNOME, native and MCP routes |
| UC-004 stop and resume | New | AC-006 | Top-bar stop and card through the real app; monitor changes must not count as a stop |
| UC-005 lock | New | AC-007 | GNOME's own lock screen if the test desktop can provide it; the user's desktop only with him |
| UC-006 forget, remove | New | AC-008 | Through the card and Extension Manager |
| UC-007 the Operator | Changed | AC-010 | A real agent with the real definition and skill on the test desktop |
| `stop(ctx, { removing })`, Remove of an Off extension | Changed | REQ-010 | Unit (reused), built node |
| Contract version 5 | Changed | REQ-001 | Version-pin tests; computers CEL-01 |
| Studio server composition | Changed | design spec | Startup and shutdown e2e |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `DesktopControl`, extension `Control` | Unit suites (IMP-01, IMP-03) | Composition: run lookup, agent name | Built node |
| API / transport / contract | Yes | Six tools (native and MCP), role actions | Unit tests with fakes; IMP-06 (temporary) | No agent run has used a tool; no real runtime has opened the picture | Scripted and real agent runs on a built node |
| Frontend component / state | Yes | Extension page `ui/index.html` | IMP-05 (harness frame) | Never shown in the app's frame and bridge | Browser on the real web client |
| Browser integration / user journey | Yes | Settings → Extensions card | None | Same | Same |
| Authentication / session / permissions | Yes | GNOME portal permission, restore token | IMP-04 | Restore across a node restart through the whole app | Node inside the test desktop |
| Desktop renderer / web-equivalent UI | Yes | Card in the renderer | IMP-05 | Same as browser | Browser |
| Desktop shell / Electron | No | No Electron code changed. The server gets the caller's environment in a normal launch (`serverRuntimeEnv.ts`, unchanged) | Web/Electron unit tests | Whether the user's app passes the three desktop variables | Read them from the running app's server (names and values are not secret) |
| Process / lifecycle | Yes | Session program as a child of the node | IMP-04 | Node restart, extension Off | Built node |
| Persisted-data transition | No | New data only | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes | GNOME 50 portals, PipeWire, permission store | IMP-04 (one monitor, Wayland window, stand-in lock) | Monitor changes, second screen, X11 apps, real lock | Probes in the test desktop |

## Project Execution Discovery

- Assigned worktrees: `autobyteus-worktrees/autobyteus-60-{linux-computer-use,extensions,agents}`.
- Stack: Node 22 / TypeScript server and Nuxt web; extension in Node plus Ubuntu's Python; GNOME 50 on Wayland.
- Testing guidelines: core `TESTING.md` and `TEST-CATALOG.md`; extensions `TESTING.md`; agents repository has none (it
  holds definitions and skills, no tests; its `AGENTS.md` and `README.md` were listed, and this ticket changes two files).
- Conflicting or unclear instructions: none found.
- Changed build-input paths: core none. Extensions: package files, tests and `scripts/**` → fresh-start build (API-R04).
- Secrets: no test vault is configured on this computer (`AUTOBYTEUS_TEST_VAULT` unset, no access file). The Codex CLI
  is signed in. A real agent run uses it as TESTING.md describes (throwaway `CODEX_HOME`, `gpt-6.1-terra`, the login
  file itself only, never a copy).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| core `TESTING.md` | Layers, environments, safety | Server e2e under `env -i`; built node for e2e; `check:module-cycles --ticket`; web guards once per ticket; never the user's app, nodes or Docker nodes |
| core `TEST-CATALOG.md` | Group picks | See below |
| extensions `TESTING.md` | Extension suites | `npm test`; live tests only in Docker; never the session program on the host's desktop |
| extensions `.github/workflows/release-extension.yml` | Fresh-start build | `npm test`, then `node scripts/pack.mjs <id> --expect-version <v>` |
| `tests/desktop-control-live/test-desktop.mjs` | The test desktop | Headless GNOME in a container; reusable for probes |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test desktop container | scratch `scratch-60-api-e2e/` | `docker run` of an image derived from `desktop-control-live` | No host socket is mounted; bridge network; ports on 127.0.0.1 only | `/tmp/desktop-ready` | `docker rm -f` by name; remove the derived image |
| Built node inside it | core worktree, mounted read-only | `dist/app.js --data-dir … --host 127.0.0.1` | The node's own production path: `/usr/bin/python3` runs the session program | `/rest/health` | Ends with the container |
| Web client | `autobyteus-web` | `pnpm dev` with `BACKEND_NODE_BASE_URL` | Headless Chrome; stand-in for the desktop shell as the extensions probe does | HTTP 200 | Kill the process group |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Signed extension catalog | Developer override `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY`, key made per run | Loopback only | Scratch removed |
| Operator definition and skill | The agents worktree as an agent package, read-only | No user data | — |
| Scripted model, scripted CLI | LM Studio-compatible server (as in `read-file-large-built-server`), `agy-failure-cli.mjs` | No credits | — |
| Codex login | The user's `auth.json`, mounted read-only into a throwaway `CODEX_HOME` | Token was refreshed two days ago, so none is due | Container removed |

## Persisted Data Transition Coverage Basis

`Not Affected` (design spec; handoff agrees). New files only, in the extension's folder.

## Independent Group Pick

**Not independent:** I read the implementation handoff, its Test Impact Plan included, before I made this pick. The pick
below is derived from the diff and the catalog, but it cannot count as a blind second pick.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `extensions` | Role, version 5, availability, `stop` argument, Remove, web role type | 3 |
| `desktop-control` | New feature folder | — |
| `agent-tools` | New tool family | — |
| `mcp-and-tool-lists` | Six MCP adapter tools | 2 (a tool unit registered at start) |
| `work-journal` | Six converters | — |
| `computers` | Pins the newest contract version | 3 |
| `server-lifecycle` | Studio composition and tool loader | 9 |
| `migrations`, `projects`, `remote-collaboration`, `app-runtime` | Server composition | 9 |
| `others` | Always | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| All twelve groups above | `Both` | Reuses IMP-01 for unit and architecture tests; runs the integration and e2e files that reach the change (API-R02, API-R03) |

E2E files not selected, with the reason: live and gated suites of computers, runtimes and GitHub (real engines or
accounts; no changed path); `tool-management` and `mcp` e2e (the user's own MCP servers and the gateway, unchanged; the
agent-tools MCP route is covered by the integration files and API-D01); work-journal e2e (only new names were added to
the converter map; `platform-completeness` and the converter unit test cover it).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| core `tests/unit/desktop-control/desktop-control.test.ts` | Application run refused, provider off, strict answers | REQ-005 | Still Valid | IMP-01 | Keep |
| core `tests/unit/agent-tools/desktop-control/` | Argument shapes, errors, MCP form | REQ-003 | Still Valid | IMP-01 | Keep |
| core `tests/unit/extensions/*` | Version, role, container, `stop` options, Remove | REQ-010 | Still Valid | IMP-01 | Keep |
| core `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | Catalog install, update, remove | UC-001 | Still Valid | IMP-07 | Reuse |
| core `tests/e2e/computers/computer-engine-live.e2e.test.ts` (CEL-01) | Newer contract is refused | REQ-001 | Needs Update (done by implementation: version now computed) | diff | Run CEL-01 |
| core `tests/integration/agent-tools/mcp/*` | The Agent Tools MCP route and its tool lists | REQ-005 | Still Valid (to confirm) | — | Run |
| extensions `tests/desktop-control.test.mjs` | Server part against a scripted program | UC-002 to UC-006 | Still Valid | IMP-03 | Reuse |
| extensions `tests/desktop-control-live/live.test.mjs` | Real GNOME, one screen | AC-002 to AC-009 | Still Valid | IMP-04 | Reuse |

No durable test asserts that the built server's tools reach an installed provider, that an agent without the tools cannot
use them on a real run, or that the agent's name of a real run reaches the extension.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all | No user sequence | Recorded results | Reused | IMP-01 to IMP-08 | Core code is unchanged since `833b79e6de`; extensions at `b1a03e4` |
| API-R02 | REQ-001, 005 | No user sequence | Server integration | Existing Test | `vitest run` on `integration/agent-tools/mcp/`, `integration/api/server-lifecycle/studio-server-http-contract…` | |
| API-R03 | REQ-001 | No user sequence | Server e2e | Existing Test | startup, shutdown, CEL-01, one startup file each of migrations, projects, remote-collaboration, applications | |
| API-D01 | UC-003; REQ-005, AC-005 | UC-003, as written | Built node, native and MCP routes, scripted provider extension | Durable | new `tests/e2e/desktop-control/` | |
| API-D02 | REQ-005, AC-005 | UC-003, as written | Composition with the real run lookup store | Durable | new `tests/integration/desktop-control/` | |
| API-R04 | — | No user sequence | Extensions fresh-start build | Temporary Probe | fresh clone of `b1a03e4`: `npm test`, `pack.mjs desktop-control --expect-version 1.0.0` | Release check |
| API-R05 | — | No user sequence | Static gates | Existing Test | server typecheck, `check:test-catalog`, licensing, hygiene, `check:module-cycles --ticket`, web guards | |
| API-P01 | UC-004; REQ-008 | Passed | Real GNOME portal | Temporary Probe | hold a session, change the display scale or add a monitor, read the card state | Needs Docker and a two-repository harness; recorded as evidence |
| API-P02 | UC-003; REQ-003 | Passed | Real GNOME, two screens | Temporary Probe | share the second screen, click there, then disable it | Same |
| API-P03 | UC-003; AC-003 | Passed | X11 application on XWayland | Temporary Probe | paste umlauts and Chinese into an X11 window | Same |
| API-P04 | UC-003 | UC-003, as written | Real terminal | Temporary Probe | type with `terminal: true` into Ptyxis | Same |
| API-P05 | UC-005; AC-007 | UC-005, as written | GNOME's lock screen | Temporary Probe | lock the test desktop's own screen | Same |
| API-E01 | UC-001; AC-001 | UC-001, as written | Node in a container | Journey | node with `/.dockerenv`: card and list | |
| API-E02 | UC-001, 002; AC-001, 002; REQ-012 | UC-002, as written | Card in the app, real prompt, unmodified package | Journey | install, Allow on the card, answer GNOME's window | |
| API-E03 | UC-003; AC-003, 005; REQ-007 | UC-003, as written | Native agent as a team member, whole chain | Journey | scripted model: look, read the picture, click, type; card names the agent with Stop | |
| API-E04 | UC-004; AC-002, 006 | Passed | Top-bar stop, restart, Resume | Journey | stop during use; restart the node; Resume on the card | |
| API-E05 | UC-006; AC-008, 009; REQ-010, 011 | UC-006, as written | Forget, Off, Remove, logs | Journey | from the card and the Extensions page | |
| API-E06 | UC-007; AC-010 (stand-in) | UC-007, as written | Real Codex agent with the Operator's definition and skill | Journey | a click-and-type task in a form window on the test desktop | Real model: spends credits, one run |
| API-E07 | UC-004; AC-006; REQ-008 | UC-004, as written | Stop on the card while an agent holds the screen | Journey | press Stop on the card, then act, then Resume | added during execution |
| API-E08 | UC-002; AC-004 | UC-002, as written | Cancel, or Share with interaction off, in GNOME's window | Journey | from the card after Forget: the card says what happened and Allow works again | added during execution |
| API-E09 | UC-001; AC-001; REQ-012 | UC-001, as written | A needed system package is missing on this computer | Journey | remove the package in the test desktop, restart the node, read the card (also in Chinese), install it again, press Check again | added during execution |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-P01 | An agent has just used the desktop; within the 2 minutes a session is held, the user connects a second monitor or projector, or changes the display scale or orientation in Settings; the agent goes on (looks, or clicks a point from its last picture) | The user, to show something or to read more comfortably; a monitor that is switched off also disconnects on DisplayPort | One: the change falls while an agent is at work, which is when a session is held. The wrong click also needs the change between a look and the next action | Nothing held; the change is made with `gdctl`, which is what Settings does; the agent's calls are sent by the probe to the real server part, about 1 s apart, the first one a look or a click | Passed | |
| API-P02 | A laptop user with an external screen shares the external one, the agent works there; while it works he undocks; the agent goes on (looks, or clicks a point from its last picture) | Laptop users, daily | One: he undocks while the agent is at work. The press on the unshared screen needs the undock between a look and the next action | The second screen is a virtual monitor the probe removes; the agent's calls are sent by the probe to the real server part, about 6 s after the screen goes | Passed | |
| API-P03 | The agent types into an application that runs on XWayland | Many desktop applications still do; the user has had WeChat operated on this desktop | None | Nothing | Passed | |
| API-E04 | The user stops control from the top bar, quits and reopens AutoByteus, later presses Resume | The user, because he wants the desktop back | None | The node is restarted by the test | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-D01 | `autobyteus-server-ts/tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | Nothing else proves the tools, the exposure rule, the agent's name and the installed provider together on a running server |
| API-D02 | `autobyteus-server-ts/tests/integration/desktop-control/desktop-control-composition.integration.test.ts` | The application refusal is wired in the composition, which no test exercises |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-D01/D02 | `TEST-CATALOG.md`, group `desktop-control` | Two folder lines and the description | Librarian duty |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron. No Electron code changed.
- Web-equivalent behavior: the whole card and its page bridge (`ExtensionPageFrame.vue`), proven in a browser on the
  real web client against the real node.
- Shell-specific behavior: only the environment the desktop app gives its server, which decides readiness. Unchanged
  code; checked by reading the three variables from the user's running app's server process (read-only).
- Why no isolated desktop instance: an isolated launch drops `XDG_SESSION_TYPE` and `XDG_CURRENT_DESKTOP`, so it can
  only show "Not available on this desktop", and it would use the host's session bus if they were added. The node inside
  the test desktop is the production path (caller environment inherited, `/usr/bin/python3`, the package unmodified)
  without that risk.
- The user's running application is not touched.

## Live Environment And Fixture Plan

- Start the test desktop container; inside it start the catalog server and the built node; publish the node on
  127.0.0.1 through a small forwarder, so the node sees loopback requests as on a desktop.
- One emulation: `/.dockerenv` is removed for the journeys that need a node on a real computer (kept for API-E01).
- Web client on the host with `env -i`; headless Chrome. Nothing on the host opens a window or reaches the user's desktop.
- Evidence: screenshots of the card and of the test desktop, the test windows' event logs, model request receipts, node
  and extension logs.
- Cleanup: remove the container and the derived image by name; delete scratch data; keep scripts and evidence.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Anything on the user's own desktop (AC-010, the real-desktop part of AC-002, a lock on his computer for AC-007) | Needs him present; only he answers the prompt | The app's identity at the portal and real hardware | Yes | Delivery takes it to him |
| The permission after a real app update (DEC-008) | No second release of the app with this feature exists | One window for at most 1 s | Yes, later | Accepted in DEC-008 |
| Claude, Grok, AGY real models opening the picture | No test vault; the MCP route and Codex are exercised | A runtime's reader could refuse the file | No | Recorded as residual |

## Ambiguities Or Reroute Triggers

None at planning time.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: CR-001 and CR-002 are known Low findings; no test will expect an unmapped key to arrive.
