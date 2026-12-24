# Implementation Handoff

## Upstream Artifact Package

All in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/`.

- Upstream review applicability and handoff-rule result: architecture review selected, Pass (ARCH-REV-004 on SR-006, 10/10). Large and High → source review by `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`; `solution-handoff.md`
- Design spec: `design-spec.md` ("The contract version"; `status(ctx)` texts)
- Supplemental task artifacts: `card/desktop-control-card.html` and `.png`; `evidence/gnome-lab/`; `evidence/results/prototype-contract.md`; `evidence/app-id/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `release-deployment-report.md`, DR-001 `Blocked` (`Design Impact`: contract version 5 was taken by autobyteus-834), answered upstream by SR-006

## Current Implementation Summary

The `desktop-control` extension fills a new node role of the same name, from **contract version 6**. Core gives the agents that list them six tools: `view_desktop`, `click_on_desktop`, `drag_on_desktop`, `scroll_on_desktop`, `type_on_desktop`, `press_keys_on_desktop`. The user allows it once in GNOME's own window. The session program speaks only the desktop's portals. The Computer Use Operator gets the tools and a Wayland section in its skill.

**IR-002, IR-003 (unchanged).** The screen is checked before anything is sent; the permission is kept under the program's own app id.

**IR-004 (SR-006).**

- Both new bases are merged, keeping both features at each place: core `origin/personal` `674938a23c` (Shared File System, contract 5), extensions `origin/main` `b3ec7c6`.
- Desktop Control is contract version 6: the role, and the packer's "pack all of `server/`". Version 5 stays the Shared File System's. Every package at version 5 or lower packs byte for byte as on the base (IMP-23).
- The card's status line now comes in Chinese too (`messageTranslations`, the design's texts).
- `autobyteus-945` (not merged) also takes 6. It had not landed when I merged; if it lands first, this moves to 7 at the same places.

| Repository | Worktree (all under `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/`) | Branch | Commit | Base |
| --- | --- | --- | --- | --- |
| autobyteus-workspace (core) | `autobyteus-60-linux-computer-use` | `codex/autobyteus-60-linux-computer-use` | merge `6efea588d4` (parents `d04935989f`, `674938a23c`), then the ticket documents | `674938a23c` |
| autobyteus-extensions | `autobyteus-60-extensions` (a clone of its own, `origin` on GitHub) | same name | `72e6baf` (merge `d3b5802`, then the Chinese line) | `b3ec7c6` |
| autobyteus-agents | `autobyteus-60-agents` (worktree of the shared checkout) | same name | `f0de009` (unchanged; its base did not move) | `3342df0` |

Nothing is pushed, released or deployed. Before any merge into `origin/personal` the Project Task Manager is told. The operator commit merges only after the AutoByteus release that has the tools.

- Implementation cycle: `Rework` (`Design Impact` from delivery, answered by SR-006)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review / API/E2E / delivery revision IDs: `CRR-006` / `API-REV-003` / `DR-001`
- Triggering finding IDs: DR-001. No review finding is open.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: three repositories, a new extension with its own session program, a new trust boundary and a frozen contract that grows; IR-004 merges a base that changed the same contract files.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`.

## Reviewed Behavior Implementation Trace

Paths: `S/` = `autobyteus-server-ts/`, `X/` = the extension's `desktop-control/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install; a missing part is named with its command; elsewhere not available, with the reason | `S/src/extensions/domain/extension-description.ts`, `extension-availability.ts` (container); `X/server/index.mjs` readiness and card line; `desktop_bus.check`; `X/ui/index.html` | IR-004: version 6, IMP-25 (real package on the merged node), IMP-26 (card, en and zh-CN), IMP-21 (beta.4 and beta.5 refuse it). IMP-04, IMP-18 |
| UC-002 | One grant in GNOME's window, which holds however the node is started; anything left off is said | Card → `allow` → `#startSession` → app file → `desktop_session.py` `run_session`: `Bus.register` → session → `permission.json` (0600) | IMP-16, IMP-14; not changed by IR-004 |
| UC-003 | Look, click, drag, scroll, type, keys; refusals that say what to do | Tool → `S/src/desktop-control/desktop-control.ts` → `callAction` → `Control` → `#open` → `#startSession` → `desktop_session.py`: `act` → `require_same_screen` → the input | IMP-16, IMP-09, IMP-06; on the merged node IMP-20 (API-D01). One missing frame seen once (FU-011) |
| UC-004 | Top-bar stop or card Stop; stays stopped until Resume, also after a restart | `Control.#sessionEnded`, `stopControl`, `resume` | IMP-16; the card line "Stopped by you." and its Chinese: extensions unit cases |
| UC-005 | A lock ends control; the permission stays | `desktop_session.py` `on_closed` + `screen_locked` | IMP-16 with a stand-in lock. **A real lock is not tested (AC-007, with the user)** |
| UC-006 | Forget and Remove revoke the permission; Remove leaves no file behind | `Control.#discard` → `forget` job; `stop(ctx, { removing })` → `deleteAppFile`; `server-part-host.ts`, `extension-manager.ts` (also for an Off extension) | IMP-16, IMP-18; IMP-20 (API-D01); IMP-22 (the merged Remove on an Off Shared File System) |
| UC-007 | The Operator uses the tools on Wayland, its scripts elsewhere | `autobyteus-agents` `agent-config.json`, `computer-use-operation/SKILL.md` | Text only; **no agent run of mine exercised it** (API-E06 did) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Core, new: `src/desktop-control/`, `src/compositions/desktop-control-composition.ts`, `src/agent-tools/desktop-control/`, the MCP adapter provider, the work-journal converters, `docs/modules/desktop-control.md`.
- Core, changed: extension description, availability, server-part host, Extension Manager; studio server composition; tool loader; web role type; `TEST-CATALOG.md`; `GLOSSARY.md`; `docs/modules/extensions.md`.
- Extension: `server/index.mjs`, `server/desktop_session.py`, `desktop_bus.py`, `desktop_clipboard.py`, `ui/index.html`; packer; tests; `DESIGN.md`, `README.md`, `TESTING.md`. `catalog.json` is untouched (release only).
- **IR-004, core merge** (`git show 6efea588d4`, the resolved places):
  - `extension-description.ts`: `SUPPORTED_CONTRACT_VERSIONS` 1 to 6, `desktop-control` from 6. The version list had merged without a conflict to 1 to 5; I set it by hand.
  - `extension-availability.ts`: both new roles need this computer (refused in a container).
  - `build-studio-server.ts`: the release step releases desktop control, then computers, then remote collaboration.
  - `autobyteus-web/types/extensions.ts`: both roles. `docs/modules/extensions.md`: both sections; contract versions 5 and 6 described apart.
  - Tests: availability (both describe blocks, Desktop Control at 6), the "newer than this app" cases (highest supported + 1, now 7), the built-server desktop e2e (6).
- **IR-004, extensions** (`git diff b3ec7c6..72e6baf`, merge resolutions in `git show d3b5802`): packer (`shared-file-system` from 5, `desktop-control` and all of `server/` from 6), both READMEs' rows and sections kept, `extension.json` 6, `index.mjs` header and card lines, both unit test files.

## Important Assumptions

- The app's node has `XDG_SESSION_TYPE` and `XDG_CURRENT_DESKTOP` in a normal launch.
- The node's `XDG_DATA_HOME` (or `HOME`) is the desktop session's: the portal looks for the app file in the session's folder, not the node's.
- GNOME 50's portal behaves as in the test desktop: the first input event of a session is lost (warm-up); on Cancel it answers and then closes the session; a newly written app file is accepted at once.

## Known Risks

- **Release order matters.** The released beta.4 and beta.5 read the package as not supported (IMP-21), so the catalog entry goes out only after the AutoByteus beta that has version 6.
- **`autobyteus-945` takes the same number.** Whichever merges second moves to the next one.
- A node whose environment names another `XDG_DATA_HOME` than the desktop session's writes the app file where the portal does not look: every Allow and call fails with "the desktop did not accept the name of this program". It fails safely and keeps the permission.
- A permission given by the earlier code (`5d7fb8b`) asks for Allow once more. Nothing was released.
- One look got no picture once (FU-011). Cause unknown.
- A screen that changes between the check and the last input of the same action is not caught. The first look after a screen change still fails in the program's own words.
- With two screens, keys and typed text go to the window with the keyboard focus (FU-007).
- Typing pastes: the clipboard holds the agent's text for about a second (design trade-off).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature
- Reviewed root-cause classification: Missing Invariant (Remove invisible to the extension); otherwise no design issue
- Reviewed refactor decision: `Refactor Needed Now`, only `stop(ctx, { removing })`
- Implementation matched the reviewed assessment: `Yes`
- IR-004: no new owner, boundary or dependency edge; `check:module-cycles` reports no new pair against the current base.
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no version-5 spelling of Desktop Control is read)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (nothing made dead in IR-004)
- Dead code found elsewhere: `None`
- Shared structures remain tight: `Yes`
- Canonical design guidance reapplied: `Yes`
- Deviations from a design principle or the design's file mapping:
  1. The session program is three files, not the mapped one: one file was 539 non-empty lines.
  2. `server/index.mjs` stays one module. The contract and the extensions `DESIGN.md` require it: an Update reloads only `index.mjs`.
- Size guardrails: one file is over, as accepted in CRR-005: `server/index.mjs`, 532 lines without comment-only lines (533 before IR-004). The resolved core files stay under 500.
- Follow-ups: FU-005 (urgent, sent), FU-007, FU-011; none added in IR-004.

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Persisted Data / State Transition Decision")
- Implementation follows it: `Yes`. `permission.json` and the app file are unchanged by IR-004.

## Environment Or Dependency Notes

- The system packages are Ubuntu's own; nothing is downloaded and no dependency was added. Needs `xdg-desktop-portal` 1.19.4 or newer.
- The extension tests and the server e2e files need a short `TMPDIR` (Unix socket paths). With my long scratch folder, three server e2e files stalled at startup without an error; the cause was not traced.
- `ANTIGRAVITY_CLI_COMMAND` must be an absolute path: it is resolved from the run's workspace.
- The computers `CEL-01` case needs a container with `openssl`; the earlier `ab60-e2e` image is gone, so I ran it in a fresh `--network none` container of the local `autobyteus-server:beta` image. Your two running containers were not touched.
- The two untracked `dist/` folders in the core worktree are build output, not part of the change.
- Every test part gets `XDG_DATA_HOME` in its own folder or a scratch `HOME`.

## Test Impact Plan

**IR-004.** Core has a test catalog; no test file was added, moved or removed there, and `check:test-catalog` passes. The extensions repository has `N/A — no test catalog`.

| Test Path Or Case | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- |
| core `extension-availability.test.ts` | Needs Update | REQ-001 | Resolved by hand: Desktop Control at 6, version 5 releases only `shared-file-system` |
| core `extension-manager.test.ts`, `computer-engine-live.e2e.test.ts` | Needs Update | REQ-001 | "Newer than this app" is now 7 |
| core `desktop-control-tools-built-server.e2e.test.ts` | Needs Update | AC-005 | Stand-in package at 6 |
| extensions `tests/pack-and-catalog.test.mjs` | Needs Update | REQ-001 | Boundary 6; at 4 and 5 only `index.mjs` is packed |
| extensions `tests/desktop-control.test.mjs` | Needs Update | REQ-012 | Version 6; each card line with its Chinese, and "Not allowed yet." added |
| Remove of an Off Shared File System; the real package on the node; the card | Implementation checks only (IMP-22, 25, 26) | AC-001 | Temporary files, saved with the evidence. Whether any becomes a durable test is API/E2E's |

Earlier plans (IR-001, IR-003) are in this file at commits `1036d81047` and `d04935989f`.

## Checks Run

Environment unless said otherwise: Ubuntu 26.04 x64, Node 22.23.2, `env -i` with a scratch `HOME`. Evidence in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-19 | cheap gates: both typechecks, licensing, hygiene, test catalog, contract dist, codegen check, module cycles | core `6efea588d4` | — | the merged tree | — | `Pass` | `IMP-19-merge-gates.log` | `production errors: 0` (twice), `new reciprocal folder pairs: 0` |
| IMP-20 | the rerun plan's server, web and e2e files | core `6efea588d4` | built server; `TMPDIR=/tmp/ab60t` for the e2e files that needed it; `CEL-01` in a container | merged core | REQ-001, 003, 005; AC-005 | `Pass`; setup failures on first tries are listed | `IMP-20-rerun-after-merge.log` | `passed` under each step |
| IMP-23 | Chinese line cases before and after; `npm test`; pack every extension on base and branch | extensions `72e6baf`, clean clone | `TMPDIR=/tmp/ab60t` | packer, all extensions, card line | REQ-001, 012 | `Pass`, 211 of 211; 7 cases failed before the code | `IMP-23-extensions-merge-tests-pack.log` | `# fail 7` then `# fail 0`; `same` on five packages |
| IMP-22 | Remove of the real Shared File System while Off: three states | core `6efea588d4`, extensions `72e6baf` | built server | merged Remove with the real part | AC-001 (review's added case) | `Pass`, 3 of 3 | `IMP-22-shared-file-system-remove-off.log`, `.ts` | `The records could not be read` in the third |
| IMP-25 | the real version-6 package: install, status, Off, Remove | same | built server, no desktop session | node ↔ real package | AC-001, REQ-001 | `Pass` | `IMP-25-desktop-control-package.log`, `.ts` | `messageTranslations` |
| IMP-26 | the card on Settings → Extensions, en and zh-CN, On and Off | same | headless Chrome | web card with the node's data | REQ-012 | `Pass` | `IMP-26-desktop-control-card.log`, `.mjs`, `IMP-26-card-*.png` | `line=`, `page errors: 0` |
| IMP-21 | the beta.4, beta.5 and merged parsers on both manifests | core `6efea588d4` | pure function | version refusal | REQ-001 | `Pass` | `IMP-21-beta-parser-probe.log` | `supported: false` |
| IMP-24 | `gitleaks` over the unpushed commits of core and extensions | `6efea588d4`, `72e6baf` | — | commits to be pushed | — | `Pass` | `IMP-24-gitleaks.log` | `no leaks found` (twice) |
| IMP-16 | the whole live suite | extensions `1b917e5`, reused: the session program is unchanged; `index.mjs` differs in the card's lines and comments, which the suite does not read | test desktop | real server part and session program | AC-002, 003, 004, 006, 008, 009 | `Pass`, 22 of 22 | `IMP-16-live-suite.log` | `# pass 22` |
| IMP-09, 11, 14, 15, 17 | screen probes, timing, reproductions, frame counts | as in IR-002 and IR-003, reused | test desktop | session program | CR-003, CR-004, FU-011 | as before | their files | — |
| IMP-05 | every state of the extension's own page | extensions `a4fd5bb`, reused: `ui/` unchanged | headless Chrome | `ui/index.html` | REQ-012, AC-004 | `Pass` | `IMP-05-card-behaviour.log`, `IMP-05-card-states-*.png` | 14 `ok` lines |
| IMP-06 | six tool manifests → `DesktopControl` → real part → program | core `833b79e6de`, extensions `a4fd5bb`, reused; the core end is also covered on the merged node by API-D01 | test desktop | seam between the repositories | REQ-003, 005, 006 | `Pass` | `IMP-06-core-tools-to-real-part.log` | `SEAM` lines |
| IMP-01 | server unit suite | core `833b79e6de`, not rerun whole (see the plan below) | — | server unit, migration, architecture tests | REQ-005, 006 | `Fail` on 22 tests, none from this change (FU-005) | `IMP-01-server-unit-suite.log` | `Tests  22 failed \| 11633 passed` |

Replaced by the rows above: IMP-02 and 13 (IMP-19, IMP-20), IMP-07 (IMP-25), IMP-18 (IMP-23, IMP-24). IMP-03, 04, 08, 10 and 12 were replaced earlier.

### Rerun plan after the base merge

- Merged: core `origin/personal` `674938a23c`; extensions `origin/main` `b3ec7c6`; agents nothing to merge.
- Validated before the merge: core `d04935989f` (code `833b79e6de`, `62359603f4`), extensions `1b917e5`.

| Group | What reran | Result |
| --- | --- | --- |
| 1. Cheap gates | IMP-19 | Pass |
| 2. Files resolved by hand | availability, manager, API-D01, API-D02, web extension specs; `computer-engine-live` through CEL-01; extensions `npm test` and packs | Pass (IMP-20, IMP-23) |
| 3. This ticket's tests whose code the base changed | `extension-parts`, `extension-manager`, API-D01, D02, R02, R03 (eight e2e files and CEL-01) | Pass (IMP-20) |
| 4. Incoming tests on code this ticket changed | own-nodes role, voice availability, stopping listeners, routes, channel unit and two-server, startup-load architecture test, file shares composition, web specs; extensions `shared-file-system.test.mjs` | Pass (IMP-20, IMP-23) |
| Added by the review | Remove of an Off Shared File System | Pass (IMP-22) |

- Stands: the session program and its live suite (IMP-16) and the desktop journeys that do not depend on the version number. API/E2E judges which of its own cases the new number reaches.
- Product behavior decided by a conflict resolution: none beyond the design. Both new roles are refused in a container; the release order in `build-studio-server.ts` is as above.
- Not run, and why:
  - whole server and web suites: no reason under `TESTING.md` beyond the files above;
  - real systemd scopes, log out, reboot and a real app update with the fixed id: API/E2E on the virtual machine, before any release;
  - a real desktop with a portal older than 1.19.4: proven with a stand-in only;
  - anything on the user's desktop (AC-007, AC-010): only with him present;
  - an agent run with the tools on any runtime.

## Frontend Rendered-Result Check

- Applies to IR-004 for one thing: the status line on the generic extension card now follows the page's language. No web code of this ticket changed for it.
- Rendered on the real Settings → Extensions page, built node, real package, headless Chrome (IMP-26): On shows "Not available on this desktop." / "此桌面不支持。"; Off shows no line; layout matches the other cards; no page errors.
- Not rendered: the other six states' lines (each needs a permission or a session on a desktop). Their texts are covered by the extensions unit cases.
- The extension's own page (`ui/`) is unchanged (IMP-05).

## Downstream Coverage Hints / Suggested Scenarios

- Cases the new number reaches: install and load of the real package, "newer than this app" at 7, a released beta refusing it (IMP-21 used the parser only, not a running beta app).
- The merged Remove path for Off extensions of other roles (IMP-22 covers Shared File System only).
- On the virtual machine (API-V02, API-V05): allow once, then restart, log out, reboot and update, and act each time without a prompt; Remove deletes the permission and the app file.
- With the user present: Allow on the real card, a click-and-type task (AC-010), lock and unlock (AC-007).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Coverage judgment and independent validation belong to API/E2E, after source review. The live suite in the extensions repository is the surface for anything that must not touch a real desktop.
