# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved, SR-006)
- Investigation Notes: `investigation-notes.md` (E-25 to E-28 the app id; E-29, E-30 the contract version)
- Solution Revision Record: `solution-revision-record.md` (SR-006)
- Design Spec: `design-spec.md` ("The contract version", "The app id")
- Supplemental Task Artifacts: `card/desktop-control-card.html` and `.png`, `evidence/gnome-lab/`, `evidence/results/prototype-contract.md`, `evidence/app-id/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-005)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-009, Pass)
- Delivery Revision Record: `delivery-revision-record.md`, `release-deployment-report.md`
- Relevant Delivery Revision IDs: `DR-001`, `DR-002`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-005` (round 5)
- Current Investigation Round: 5
- Trigger: `/code_reviewer`, source review CRR-009 Pass of IR-005: both bases merged, Desktop Control at contract version 7
- Prior Investigation Reviewed: rounds 1 to 4 of this document
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

A new extension (`desktop-control`) fills a new node role. Core offers six opt-in tools that reach it. The extension runs
a Python session program that speaks GNOME's portals. REQ-001 to REQ-013 and AC-001 to AC-011 apply. REQ-013 and AC-011
(the beta, the public package and its catalog entry) are **delivery-owned**: delivery checks them after the releases, and
no case here proves them. SR-005 widens REQ-002 and AC-002 (no prompt however AutoByteus was started, and after a real
update, on a real login session) and REQ-010 and AC-008 (Remove also deletes the file that names the extension).

| Repository | Commit, round 3 | Round 2 | Base |
| --- | --- | --- | --- |
| autobyteus-workspace (core) | code `62359603f4`, unchanged (HEAD adds ticket documents and `TESTING.md`) | same | `3060fe3960`, not merged again |
| autobyteus-extensions | `1b917e5` | `5d7fb8b` | `16d283b` |
| autobyteus-agents | `f0de009` | same | `3342df0` |

### Round 3 Delta

- Extension only. Every session registers the app id `com.autobyteus.DesktopControl` before any other portal call
  (`desktop_bus.register`), after writing its app file into the user's applications folder (`index.mjs`, "App
  identity"). Remove deletes the file. Without the portal's `Registry` (xdg-desktop-portal older than 1.19.4) the card
  says "Not available on this desktop". The agent's "not supported" text changed.
- The action path (`act`, the screen check, paste, pictures) is unchanged.
- Recheck first: API-V02 (failed in round 2).
- A permission left by the earlier code asks once more (expected; nothing is released, so it is not a product case).
- Watch: FU-011, a look or action with no picture or "changed or is gone" on a still screen; record time and load.

### Round 4 Delta

| Repository | Commit, round 4 | Round 3 | Base merged |
| --- | --- | --- | --- |
| autobyteus-workspace (core) | code `6efea588d4` (HEAD `02394a435c` adds ticket documents only) | `62359603f4` | `origin/personal` `674938a23c`: Shared File System (autobyteus-834), autobyteus-944, -59, betas 3 to 5 |
| autobyteus-extensions | `72e6baf` | `1b917e5` | `origin/main` `b3ec7c6`: the Shared File System extension |
| autobyteus-agents | `f0de009` | same | did not move |

- The extension is contract version 6; the card's status line also comes in Chinese. Session program, extension page,
  live suite and the desktop app's own code are unchanged.
- Recheck first: nothing failed in round 3.
- New from the merge: released beta.4 and beta.5 exist and support versions up to 5 (AC-011's older node); Remove now
  loads and stops an Off Shared File System, and with its mount helper installed that stop runs a root command.
- Reuse: implementation's merge rerun plan (IMP-19 to IMP-23, IMP-25, IMP-26) ran on the code under test.
- `origin/personal` has moved on to `a2354bba4f`; it is not part of this round, and delivery integrates it.

### Round 5 Delta

| Repository | Commit, round 5 | Round 4 | Base merged |
| --- | --- | --- | --- |
| autobyteus-workspace (core) | merge `118d3ddc72` (HEAD `fbea09a997` adds ticket documents only) | `6efea588d4` | `origin/personal` `19397e0ec8`: AutoByteus VPN (autobyteus-945, contract 6, beta.7), token usage (autobyteus-687), betas 6 and 7 |
| autobyteus-extensions | `426a2e4` | `72e6baf` | `origin/main` `3dc7559`: AutoByteus VPN 1.0.0 |
| autobyteus-agents | `f0de009` | same | did not move |

- Desktop Control is contract version 7; in the extension only the two version lines changed.
- The base moved the server parts' `start()` into `ExtensionStarts`. A call does not wait for `start()`, and Desktop
  Control refuses every `view` and `act` until its `start()` has run, so "after a restart an agent acts with no prompt"
  (AC-002) now rests on the new start pass. No server test restarts a node and then calls this part: API-D01's
  stand-in has an empty `start()`.
- Remove of an Off part (`unload(id, removing)`) now sits on the same new code.
- The desktop app's own code is unchanged (empty diff of `electron`, `linux-install` and `build` from `6efea588d4`).
- Recheck first: nothing failed in round 4.
- DEC-013: the release does not wait for the user's own desktop check.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-007.
- Real-use scenarios added from the implemented behavior: a monitor or display-scale change while a session is held
  (API-P01); two screens with the second one shared, then unplugged (API-P02); typing into an X11 (XWayland) application
  (API-P03); typing into a real terminal (API-P04); GNOME's own lock screen instead of the stand-in (API-P05); a restart
  of AutoByteus while a session is held (API-E04); AutoByteus restarting itself, as after an update (API-V02); in round 3,
  a real update of a managed install (API-V05), Remove on a real desktop (API-V07) and a node on Ubuntu 24.04 (API-P08).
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
| Desktop shell / Electron | Yes, without a code change | The session program inherits the server's environment and systemd scope from the app; GNOME takes the portal app id from that scope | Web/Electron unit tests | Whether a permission survives the app's own ways of starting | Installed app on a virtual desktop |
| Process / lifecycle | Yes | Session program as a child of the node | IMP-04 | Node restart, extension Off | Built node |
| Persisted-data transition | No | New data only | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| Desktop's app registry and applications folder | Yes (round 3) | The fixed app id and the app file in the user's applications folder | Live cases with made scopes (IMP-16) | Real systemd scopes, login, reboot, a real update, an older portal | Virtual machine; Ubuntu 24.04 portal |
| External integration | Yes | GNOME 50 portals, PipeWire, permission store | IMP-04 (one monitor, Wayland window, stand-in lock) | Monitor changes, second screen, X11 apps, real lock | Probes in the test desktop |

## Project Execution Discovery

- Assigned worktrees: `autobyteus-worktrees/autobyteus-60-{linux-computer-use,extensions,agents}`.
- Stack: Node 22 / TypeScript server and Nuxt web; extension in Node plus Ubuntu's Python; GNOME 50 on Wayland.
- Testing guidelines: core `TESTING.md` and `TEST-CATALOG.md`; extensions `TESTING.md`; agents repository has none (it
  holds definitions and skills, no tests; its `AGENTS.md` and `README.md` were listed, and this ticket changes two files).
- Conflicting or unclear instructions: none found.
- Changed build-input paths: core none. Extensions: package files, tests and `scripts/**` → fresh-start build (API-R04).
- Round 2, the desktop app: `.github/workflows/release-desktop.yml`, job `build-linux-x64` (Ubuntu 22.04, Node 22, pnpm
  10.28.2, Go 1.27.4, `libarchive-tools`, `pnpm build:electron:linux:x64`), reproduced in a container because this host
  has no `make` or `g++`. `TESTING.md` "Environment-specific setup" and `docs/isolated-app-instances.md`, Linux.
- Secrets: no test vault is configured on this computer (`AUTOBYTEUS_TEST_VAULT` unset, no access file). The Codex CLI
  is signed in. A real agent run uses it as TESTING.md describes (throwaway `CODEX_HOME`, `gpt-6.1-terra`, the login
  file itself only, never a copy). Round 2's virtual machine saw it through a hard link in a read-only share, removed
  afterwards.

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

### Round 4 pick (after the merge of the base and version 6)

Made before reading the implementation handoff's Test Impact Plan and rerun plan. Not fully blind: delivery's `DR-001`,
the trigger of the round, holds a four-group plan and I had read it. Scope is where the two sides meet
(`reusing-test-results.md`): the files both changed (extension description, availability, server-part host, Extension
Manager, studio composition, web role type), the base's tests that import them, and the desktop app's own code, which the
base did not change (empty diff of `autobyteus-web/electron` from `3060fe3960` to `674938a23c`).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `extensions` | Manager, part host, availability and versions changed on both sides; Remove now loads an Off part, also another extension's | 3 |
| `desktop-control` | Contract version 6 | 3 |
| `file-shares` | Its extension's Remove goes through the changed unload; its composition sits beside ours | 3 |
| `computers` | Release order in the composition; pins the newest contract version | 9 |
| `server-lifecycle`, `remote-collaboration`, `app-runtime`, `migrations`, `projects` | Studio composition changed on both sides | 9 |
| `others` | Always | — |

Not picked: `agent-tools`, `mcp-and-tool-lists`, `work-journal`, the runtime groups. The base changed no file of the tool
exposure, the MCP adapters, the tool loader or the converters, so the two sides do not meet there.

### Round 5 pick (after the merge of the base and version 7)

Made before reading implementation's Test Impact Plan and rerun plan. Scope is where the two sides meet.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `extensions` | The manager's starts rewritten under this ticket's Remove; versions, description and part host changed on both sides | 3 |
| `desktop-control` | Contract version 7; its part is now started by the new pass | 3 |
| `computers` | Pins the newest contract version | 9 |
| `remote-collaboration` | The base's network providers call the same manager | 3 |
| `server-lifecycle`, `file-shares` | Studio composition changed on both sides; the other role our Remove reaches | 9 |
| `others` | Always | — |

Against implementation's plan: it covers `extensions`, `desktop-control`, `computers` (`CEL-01`), the two private-network
files and the startup architecture test. It runs no `server-lifecycle` or `file-shares` file beyond that. Resolved: of the
20 test files the base changed, the 6 that import a source file this ticket changes are all in IMP-28; the server start
with the merged composition is exercised by API-D01, the signed-catalog e2e and API-V15; the other role's Remove by
IMP-32. No further file to run.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| core `tests/unit/desktop-control/desktop-control.test.ts` | Application run refused, provider off, strict answers | REQ-005 | Still Valid | IMP-01 | Keep |
| core `tests/unit/agent-tools/desktop-control/` | Argument shapes, errors, MCP form | REQ-003 | Still Valid | IMP-01 | Keep |
| core `tests/unit/extensions/*` | Version, role, container, `stop` options, Remove | REQ-010 | Still Valid | IMP-01 | Keep |
| core `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | Catalog install, update, remove | UC-001 | Still Valid | IMP-07 | Reuse |
| core `tests/e2e/computers/computer-engine-live.e2e.test.ts` (CEL-01) | Newer contract is refused | REQ-001 | Updated by implementation (round 1) | API-R03 | Reuse |
| core `tests/integration/agent-tools/mcp/*` | The Agent Tools MCP route and its tool lists | REQ-005 | Still Valid | API-R02 | Reuse |
| core `tests/e2e/desktop-control/` (mine) | Tools on a built node with a stand-in extension | REQ-005 | Still Valid: the extension it loads is a stand-in | API-D01 | Reuse |
| core `tests/integration/desktop-control/` (mine) | Composition refuses an application's run | REQ-005 | Still Valid | API-D02 | Reuse |
| extensions `tests/desktop-control.test.mjs` | Server part against a scripted program, app file cases added | UC-002 to UC-006 | Still Valid | IMP-18 (188/188) | Reuse |
| extensions `tests/desktop-control-live/live.test.mjs` | Real GNOME portals; block "the app id" added | AC-002 to AC-009 | Still Valid | IMP-16 (22/22) | Reuse |

No durable test asserts that the built server's tools reach an installed provider, that an agent without the tools cannot
use them on a real run, or that the agent's name of a real run reaches the extension.

## Planned Cases

`Round 3` says what each case does this round. Cases keep their IDs.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Round 3 |
| --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all | No user sequence | Recorded results | Reused | IMP-14 to IMP-18; IMP-01 to IMP-13 where their code is unchanged | Reuse |
| API-R02 | REQ-001, 005 | No user sequence | Server integration | Existing Test | four integration files | Reuse: core unchanged |
| API-R03 | REQ-001 | No user sequence | Server e2e | Existing Test | startup, shutdown, CEL-01, one file each of four groups | Reuse: core unchanged |
| API-R04 | release build | No user sequence | Extensions fresh-start build | Reused | IMP-18: `npm test` 188/188 and pack on a clean checkout of `1b917e5`; the package installed here is packed again from a fresh clone | Reuse |
| API-R05 | — | No user sequence | Static gates | Existing Test | typecheck, catalog check, licensing, hygiene, module cycles, web guards | Reuse: core unchanged |
| API-D01 | UC-003; REQ-005, AC-005 | UC-003, as written | Built node, native and MCP routes | Durable | `tests/e2e/desktop-control/` | Reuse round 2 (same core code) |
| API-D02 | REQ-005, AC-005 | UC-003, as written | Composition | Durable | `tests/integration/desktop-control/` | Reuse round 2 |
| API-P01 | UC-004; REQ-008, REQ-003 | Passed | Real GNOME portal | Temporary Probe | screen changes during a held session | Reuse round 2: action path unchanged; IMP-16 reran the screen cases |
| API-P02 | UC-003; REQ-003 | Passed | Real GNOME, two screens | Temporary Probe | shared screen pulled out | Reuse, same reason |
| API-P03 | UC-003; AC-003 | Passed | X11 application on XWayland | Temporary Probe | paste into an X11 window | Reuse: paste path unchanged |
| API-P04 | UC-003 | UC-003, as written | Real terminal | Temporary Probe | type with `terminal: true` | Reuse, same |
| API-P05 | UC-005; AC-007 | UC-005, as written | Stand-in lock screen | Temporary Probe | round-1 probe | Not run: API-V04 is a real lock |
| API-P06 | UC-003; REQ-003 | Passed | Real GNOME, two screens | Temporary Probe | screens rearranged | Reuse: action path unchanged |
| API-P07 | UC-003; REQ-003, AC-003 | UC-003, as written | Still screen | Temporary Probe | over 1,100 actions | Reuse: action path unchanged; API-P09 counts on the virtual desktop |
| API-P08 | UC-001; AC-001, DEC-011 | UC-001, as written | The portal of Ubuntu 24.04 | Temporary Probe | the session program's `check` in a headless GNOME of Ubuntu 24.04 | New |
| API-P09 | UC-003; REQ-003 (FU-011) | No user sequence | Screen capture on the virtual desktop | Temporary Probe | many looks over several sessions, counting missing pictures, with the host's load | New: measurement |
| API-P10 | — (attribution, not a criterion) | Passed | The app's conversation view after a restart | Temporary Probe | a chat with no desktop tool, then quit, start and open it: does the turn from before the restart show? | New: added during round 3, after API-V02's first restart showed an empty conversation |
| API-E01 | UC-001; AC-001 | UC-001, as written | Node in a container | Journey | card and list | Reuse: core and card page unchanged |
| API-E02 | UC-001, 002; AC-001, 002; REQ-012 | UC-002, as written | Card on a built node, real prompt | Journey | install, Allow, restart | Rerun (held in round 2) |
| API-E03 | UC-003; AC-003, 005; REQ-007 | UC-003, as written | Native team member, whole chain | Journey | scripted model | Rerun (held) |
| API-E04 | UC-004; AC-002, 006 | Passed | Top-bar stop, restart, Resume | Journey | | Rerun (held) |
| API-E05 | UC-006; AC-008, 009; REQ-010, 011 | UC-006, as written | Forget, Off, Remove, logs | Journey | | Rerun (held), with the app file checked at each step |
| API-E06 | UC-007; AC-010 (stand-in) | UC-007, as written | Real Codex agent in a container | Journey | | Not run: API-V03 |
| API-E07 | UC-004; AC-006; REQ-008 | UC-004, as written | Stop on the card while a session is held | Journey | | Rerun (held) |
| API-E08 | UC-002; AC-004 | UC-002, as written | Cancel or incomplete in GNOME's window | Journey | | Reuse: outcomes and card unchanged; IMP-16 |
| API-E09 | UC-001; AC-001; REQ-012 | UC-001, as written | A missing system package | Journey | | Reuse: the change to `check` is only in the branch where nothing is missing |
| API-V01 | UC-001; AC-001 | UC-001, as written | The built AppImage on a real Ubuntu 26.04 desktop | Journey | first start as a user: the app's own consent and installer; install Desktop Control from its card | Rerun: now the app's own installer, not a scripted layout |
| API-V02 | UC-002; **AC-002** | Passed | GNOME's window; the app's real identity | Journey | Allow once; then start from the app grid several times, start from a terminal, restart as the app restarts itself, log out and in, reboot; each time an agent acts with no prompt. The permission store names `com.autobyteus.DesktopControl`; the app grid shows no extra entry | **Recheck first** (failed) |
| API-V03 | UC-007; AC-010 | UC-007, as written | The Computer Use Operator in the built app | Journey | a click-and-type task in a test window, real Codex | Rerun as the first act after Allow |
| API-V04 | UC-004, UC-005; AC-006, AC-007 | UC-005, as written | A real lock screen; the top-bar stop sign | Journey | lock, unlock, act; stop sign, Resume | Rerun: the session's start changed |
| API-V05 | UC-002; AC-002, DEC-008 | Passed | A real update of the managed install | Journey | Settings → Updates: check, download, restart to install, from a signed release on a loopback origin; then an agent acts | New (held since round 1) |
| API-V06 | UC-003; REQ-003 | Passed | A resolution change | Temporary Probe | | Reuse: action path unchanged |
| API-V07 | UC-006; AC-008; REQ-010 | UC-006, as written | Remove on a real desktop | Journey | press Remove while the app is installed and allowed; the permission, the app file and the extension's folder are gone; install again asks for Allow | New |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-P01 | An agent has just used the desktop; within the 2 minutes a session is held, the user connects a second monitor or projector, or changes the display scale or orientation in Settings; the agent goes on (looks, or clicks a point from its last picture) | The user, to show something or to read more comfortably; a monitor that is switched off also disconnects on DisplayPort | One: the change falls while an agent is at work, which is when a session is held. The wrong click also needs the change between a look and the next action | Nothing held; the change is made with `gdctl`, which is what Settings does; the agent's calls are sent by the probe to the real server part, about 1 s apart, the first one a look or a click | Passed | |
| API-P02 | A laptop user with an external screen shares the external one, the agent works there; while it works he undocks; the agent goes on (looks, or clicks a point from its last picture) | Laptop users, daily | One: he undocks while the agent is at work. The press on the unshared screen needs the undock between a look and the next action | The second screen is a virtual monitor the probe removes; the agent's calls are sent by the probe to the real server part, about 6 s after the screen goes | Passed | |
| API-P03 | The agent types into an application that runs on XWayland | Many desktop applications still do; the user has had WeChat operated on this desktop | None | Nothing | Passed | |
| API-P06 | A user with two screens rearranges them in Settings → Displays (after moving the monitor, or right after plugging it in) while an agent works; the agent goes on | The user, to make the pointer cross where the screens now stand | One: he rearranges while the agent is at work | Nothing held; the change is made with `gdctl`; the agent's calls are sent by the probe | Passed | |
| API-V05 | AutoByteus updates itself; the user restarts it; an agent is asked to use the desktop | Every user with an update | None | The newer version is a build of the same code with a higher version number, put in place as the updater does | Passed | |
| API-V02 (restart by the app) | The user allowed control; AutoByteus restarts itself after an update (`quitAndInstall`) or after a failed one (`app.relaunch`); he asks an agent to use the desktop | Every user with an update | None | The restart is emulated: the installed AppImage is started with `systemd-run` in a scope of the app's own naming, where a child of the running app is. Row written after the run, which was first planned as part of "quit and reopen" | Passed | |
| API-V06 | The user changes the screen's resolution (a presentation, a game, reading comfort) while an agent works; the agent goes on | The user | One: the change falls while the agent is at work | Nothing held; the change is made with `gdctl`; the agent's calls are sent by the test | Passed | |
| API-E04 | The user stops control from the top bar, quits and reopens AutoByteus, later presses Resume | The user, because he wants the desktop back | None | The node is restarted by the test | Passed | |
| API-V05 (round 3) | A newer AutoByteus is published; the user, whose install is managed, checks for updates, installs, and the app restarts; he asks an agent to use the desktop | Every user with an update | None | The release is published by the test: a loopback origin, a disposable signing key, and two builds of the same commit that differ in version. The updater, the installer, the verification and the restart are the app's own | Passed | |
| API-V02 (start from a terminal) | The user starts AutoByteus from a terminal, later asks an agent to use the desktop | Users who start applications that way; AC-002 names "another way" | None | Nothing | Passed | |
| API-P10 | A user chats with an agent, quits AutoByteus, starts it again and opens the conversation | Every user who returns to a conversation | None | Nothing | Passed | |

### Round 4 Planned Cases

Every case above that is not named here stands on its recorded result: the session program, the extension page and the
desktop app's code did not change (API-V02, V04 to V06, P01 to P10, and the container journeys E01 to E05, E07 to E09).

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Round 4 |
| --- | --- | --- | --- | --- | --- | --- |
| API-R06 | all | No user sequence | Implementation's merge rerun plan | Reused | IMP-19 (gates), IMP-20 (server, web, e2e; D01, D02, R02, R03), IMP-23 (extensions 211), IMP-21, IMP-25, IMP-26 | Reuse |
| API-R07 | REQ-001 | No user sequence | The other incoming tests on changed code | Existing Test | the six base test files that build an Extension Manager or mock the composition | Run |
| API-V08 | UC-001; AC-011 (older node), DEC-012 | Passed | The released AutoByteus 1.5.21-beta.5 app | Journey | install the published AppImage on the virtual desktop; its Extensions page reads a test catalog with the version-6 package and the version-5 Shared File System; try to install | New |
| API-V09 | UC-006 (Shared File System's Remove, passing through) | Passed | The merged installed app, the real mount helper | Journey | set up and share a folder (the page's own administrator command); Turn off; restart the app; Remove | New |
| API-V10 | UC-001 to UC-003, UC-006; AC-001, 002, 003, 008 | UC-002, as written | The merged installed app on the virtual desktop | Journey | install Desktop Control from the card; Allow; the Operator types and presses; restart and act again; Off; Remove | Rerun of V01, V03 and V07 on the merged build |
| API-V11 | UC-006 (other extensions' Remove, passing through) | Passed | The merged installed app, the published packages | Journey | Voice Input, both private networks and the Computer Engine: install, Turn off, restart, Remove | New |
| API-V12 | UC-006; REQ-008 (the node stops) | Passed | The installed app's quit while a session is held | Temporary Probe | the Operator acts; quit AutoByteus within the two minutes; no session program and no screen-sharing sign remain | New |
| API-V13 | UC-001, UC-002; AC-001, AC-003 (the card), extensions 72e6baf | Passed | The card's status line on the merged installed app, language set to Chinese | Journey | set Settings → Language to Chinese; install Desktop Control; read the card before Allow, after Allow, while the Operator uses the screen, and Off | New (added during the run) |

Found during the run: listing the Extensions page loads every installed part to ask its status, Off ones too
(`extension-manager.ts`, unchanged from the base). So through the app, the Remove of V09 and V11 stops an already loaded
part, as the base code would; the ticket's load-before-stop only matters when nothing listed since the node started.

#### Round 4 Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-V08 | Delivery publishes the catalog entry; a user still on beta.5 opens Settings → Extensions | Everyone who has not updated yet | None | The catalog is a test one holding the built packages, read through the developer override the release itself has | Passed | |
| API-V09 | A user who shares a folder turns Shared File System off, later quits and reopens AutoByteus, and removes it | A user who no longer wants to share | None | Nothing; the folder is set up with the command the page shows | Passed | |
| API-V11 | A user turns an extension off, later removes it | Every user who tries an extension and drops it | None | The catalog is a test one holding the published packages byte for byte | Passed | |
| API-V12 | An agent has just used the desktop; the user quits AutoByteus | Every user at the end of a task | None | Nothing | Passed | |
| API-V13 | A user whose AutoByteus is set to Chinese installs Desktop Control, allows it, lets an agent use the screen, turns it off | Every user of the Chinese interface | None | Nothing | Passed | |

### Round 5 Planned Cases

Every case not named here stands on its recorded result: the session program, the extension page and the desktop app's
code did not change.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Round 5 |
| --- | --- | --- | --- | --- | --- | --- |
| API-R08 | all | No user sequence | Implementation's merge rerun plan, on the commit under test | Reused | IMP-27 (gates), IMP-28 (109 unit and architecture, API-D01 6, signed catalog 7, `CEL-01`), IMP-29 (extensions 242, packs), IMP-30 (parsers), IMP-31, IMP-32 (Remove while Off), IMP-33 (card) | Reuse |
| API-V14 | UC-001; AC-011 (older node), DEC-012 | Passed | The published AutoByteus 1.5.21-beta.7 app | Journey | run the published AppImage in the test desktop; its Extensions page reads today's published catalog plus the version-7 package; try to install | New |
| API-V15 | UC-002, UC-003, UC-006; AC-001, AC-002 | UC-002, as written | The merged built server, the real version-7 package, a real GNOME portal in the test desktop, a real agent run with a scripted model | Journey | install from the catalog; Allow; the Operator definition looks and presses; restart the server; act again with no prompt; Off; restart; On; act; Off; restart; Remove before anything lists the extension | New (AC-002 over changed code) |

#### Round 5 Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-V14 | The catalog entry goes out with the new beta; a user still on beta.7 opens Settings → Extensions | Everyone who has not updated yet | None | The catalog is a test one, read through the developer override the release itself has | Passed | |
| Call before `start()` | The node restarts and an agent's desktop call arrives before the start pass reached the part | Nobody: it needs a message sent and a model's tool call within the moment between listening and the pass, which starts every part at once | A turn faster than a module load | — | Drop | Needs a tool call within milliseconds of the node listening; the base's behaviour for every extension, not reachable by a user |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-D01 | `autobyteus-server-ts/tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | Nothing else proves the tools, the exposure rule, the agent's name and the installed provider together on a running server |
| API-D02 | `autobyteus-server-ts/tests/integration/desktop-control/desktop-control-composition.integration.test.ts` | The application refusal is wired in the composition, which no test exercises |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-D01/D02 | `TEST-CATALOG.md`, group `desktop-control` | Two folder lines and the description | Librarian duty |
| API-D01 | `tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` | Round 3, found reading it as a later runner before its review: drop the early build check, whose failure left teardown waiting on a publisher that never started | The server helper already refuses a missing build |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron. No Electron or core code changed since round 1's build inputs.
- What only the shell shows (API-V01, V02, V04, V05, V07): the installed app on a virtual Ubuntu desktop with its login
  screen, its systemd scopes, its own installer and updater.
- Web-equivalent behavior (API-E02 to E05, E07): the card and the tools on a built node inside the test desktop, with the
  web client in headless Chrome, as in round 1.
- The user's running application is not touched.

## Live Environment And Fixture Plan

- Virtual machine: round 2's disk (`/var/tmp/ab60-vm-round2`), QEMU with KVM, no display window, SSH on 127.0.0.1 only,
  started under `env -i`. The scripted install of round 2 is removed first; the app's own installer is used instead.
- Release for API-V01 and V05: two AppImages of core `62359603f4` built in a container by the release job's steps from a
  throwaway copy, with three build-only changes: the version number; the native tools' test origin (the project's
  `desktop_test` build tag); the updater's feed (`app-update.yml`) set to the same loopback origin. One disposable
  signing key for both. The origin is a static file server inside the machine.
- Extension: packed from a fresh clone of `1b917e5`, catalog signed with a throwaway key, served inside the machine.
- Codex for API-V02 to V05: the login file itself through a hard link in a read-only share, removed afterwards.
- API-E02 to E07: round 1's container scripts, `ab60-e2e:run` built again, a fresh clone and package.
- API-P08: an Ubuntu 24.04 copy of the test desktop image; only `check`, which opens no window.
- Host safety: the session program and the server part never run on this host. Checked before and after: no
  `com.autobyteus.DesktopControl.desktop` in the real applications folder.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Anything on the user's own desktop (AC-010, the real-desktop part of AC-002, a lock on his computer for AC-007) | The approved requirements name his desktop, with him; only he answers the prompt | His hardware, screens and settings | Yes, as a confirmation of what the virtual desktop shows | Delivery takes it to him |
| AC-011: the beta, the public package and the catalog entry | Nothing is released yet | A release that does not install | No: delivery-owned | Delivery, after the releases, on isolated nodes |
| Claude, Grok, AGY real models opening the picture | No test vault; the MCP route and Codex are exercised | A runtime's reader could refuse the file | No | Recorded as residual |

## Ambiguities Or Reroute Triggers

None at planning time for round 3, 4 or 5.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No` in round 5: the version boundary and the
  start pass have the base's and this ticket's durable tests; the journey needs a real desktop portal.
- Earlier: `No` in round 4. The changed core behaviour has durable tests (unit cases with fake parts, API-D01 on a built node); the published extensions' code is unchanged, so their Remove is proven by probe (API-V09, V11)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: FU-007 and FU-011 are known; FU-008 and FU-009 are outside this change.
