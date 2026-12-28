# Implementation Handoff

**IR-005: review and API/E2E cover this delta only. The release is waiting for it (DEC-013).**

## Upstream Artifact Package

All in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/tickets/in-progress/linux-desktop-control-extension/`.

- Upstream review applicability and handoff-rule result: architecture review selected, Pass (ARCH-REV-004 on SR-006, 10/10). Large and High → source review by `/code_reviewer`. No new design review for IR-005: it is the case DEC-012 covers.
- Requirements doc: `requirements-doc.md` (approved; DEC-012 says 7, DEC-013 says the release does not wait for the user's desktop check)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`; `solution-handoff.md`
- Design spec: `design-spec.md` ("The contract version")
- Supplemental task artifacts: `card/desktop-control-card.html` and `.png`; `evidence/gnome-lab/`; `evidence/results/prototype-contract.md`; `evidence/app-id/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering request: `/solution_designer`, IR-005: `autobyteus-945` (AutoByteus VPN) merged into `origin/personal` and released in v1.5.21-beta.7 with contract version 6, so Desktop Control moves to 7 (documents at `90311056af`)
- Before this round: source review CRR-007 (Pass), API/E2E API-REV-004 (Pass), delivery DR-002 (refreshed; `release-deployment-report.md`)

## Current Implementation Summary

The `desktop-control` extension fills a new node role of the same name, from **contract version 7**. Core gives the agents that list them six tools: `view_desktop`, `click_on_desktop`, `drag_on_desktop`, `scroll_on_desktop`, `type_on_desktop`, `press_keys_on_desktop`. The user allows it once in GNOME's own window. The session program speaks only the desktop's portals. The Computer Use Operator gets the tools and a Wayland section in its skill.

**IR-005 (this delta).**

- Both new bases are merged: core `origin/personal` `19397e0ec8` (85 commits), extensions `origin/main` `3dc7559`.
- Desktop Control is contract version 7: the role, `stop`'s `removing`, and the packer's "pack all of `server/`". Version 6 stays AutoByteus VPN's (`ownerRun`, `needsSetup`, `removeWarning`). AutoByteus VPN and every other package pack byte for byte as on the base; the VPN and Shared File System packages also equal their published catalog entries (IMP-29).
- The released beta.7 reads the version-7 package as not supported (IMP-30).
- Remove works for AutoByteus VPN while it is Off, both after its program ran and after a restart, where our Remove is the first to load the part (IMP-31).
- No behavior of Desktop Control changed: the session program is untouched, and `index.mjs` differs from `b5d0e8c` in the version in its header line only.

**Where to look.** What I decided by hand, and nothing else:

- core: `git show --remerge-diff 118d3ddc72` (7 files);
- extensions: `git show --remerge-diff 426a2e4` (8 files, the renumbering from 6 to 7).

| Repository | Worktree (all under `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/`) | Branch | Commit | Base |
| --- | --- | --- | --- | --- |
| autobyteus-workspace (core) | `autobyteus-60-linux-computer-use` | `codex/autobyteus-60-linux-computer-use` | merge `118d3ddc72` (parents `90311056af`, `19397e0ec8`), then `c8b79d1f09` (the Solution Designer's two documents, unchanged), then this round's ticket documents | `19397e0ec8` |
| autobyteus-extensions | `autobyteus-60-extensions` (a clone of its own, `origin` on GitHub) | same name | merge `426a2e4` (parents `b5d0e8c`, `3dc7559`) | `3dc7559` |
| autobyteus-agents | `autobyteus-60-agents` (worktree of the shared checkout) | same name | `f0de009` (unchanged; not merged in this round) | `3342df0` |

Nothing is pushed, released or deployed. Before any merge into `origin/personal` the Project Task Manager is told. The operator commit merges only after the AutoByteus release that has the tools.

- Implementation cycle: `Rework` (the base moved; DEC-012)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-005`
- Related solution revision IDs: `SR-006` (DEC-012 and DEC-013 need no new one)
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review / API/E2E / delivery revision IDs: `CRR-007` / `API-REV-004` / `DR-002`
- Triggering finding IDs: none. No review finding is open.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: three repositories, a new extension with its own session program, a new trust boundary and a frozen contract that grows; IR-005 merges a base that changed the same contract files.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`.

## Reviewed Behavior Implementation Trace

Paths: `S/` = `autobyteus-server-ts/`, `X/` = the extension's `desktop-control/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install; a missing part is named with its command; elsewhere not available, with the reason | `S/src/extensions/domain/extension-description.ts`, `extension-availability.ts` (container); `X/server/index.mjs` readiness and card line; `desktop_bus.check`; `X/ui/index.html` | IR-005: version 7, IMP-32 (real package on the merged node), IMP-33 (card, en and zh-CN), IMP-30 (beta.5 and beta.7 refuse it) |
| UC-002 | One grant in GNOME's window, which holds however the node is started; anything left off is said | Card → `allow` → `#startSession` → app file → `desktop_session.py` `run_session`: `Bus.register` → session → `permission.json` (0600) | IMP-16, IMP-14; not changed since |
| UC-003 | Look, click, drag, scroll, type, keys; refusals that say what to do | Tool → `S/src/desktop-control/desktop-control.ts` → `callAction` → `Control` → `#open` → `#startSession` → `desktop_session.py`: `act` → `require_same_screen` → the input | IMP-16, IMP-09, IMP-06; on the merged node IMP-28 (API-D01). One missing frame seen once (FU-011) |
| UC-004 | Top-bar stop or card Stop; stays stopped until Resume, also after a restart | `Control.#sessionEnded`, `stopControl`, `resume` | IMP-16; the card line "Stopped by you." and its Chinese: extensions unit cases |
| UC-005 | A lock ends control; the permission stays | `desktop_session.py` `on_closed` + `screen_locked` | IMP-16 with a stand-in lock. A real lock: API/E2E's virtual machine; on the user's desktop after the release (AC-007, DEC-013) |
| UC-006 | Forget and Remove revoke the permission; Remove leaves no file behind | `Control.#discard` → `forget` job; `stop(ctx, { removing })` → `deleteAppFile`; `server-part-host.ts`, `extension-manager.ts` (also for an Off extension) | IMP-16; IMP-28 (API-D01); IMP-31 (Off AutoByteus VPN), IMP-32 (Off Shared File System) |
| UC-007 | The Operator uses the tools on Wayland, its scripts elsewhere | `autobyteus-agents` `agent-config.json`, `computer-use-operation/SKILL.md` | Text only; no agent run of mine exercised it (API-E06 did) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Core, new: `src/desktop-control/`, `src/compositions/desktop-control-composition.ts`, `src/agent-tools/desktop-control/`, the MCP adapter provider, the work-journal converters, `docs/modules/desktop-control.md`.
- Core, changed: extension description, availability, server-part host, Extension Manager; studio server composition; tool loader; web role type; `TEST-CATALOG.md`; `GLOSSARY.md`; `docs/modules/extensions.md`.
- Extension: `server/index.mjs`, `server/desktop_session.py`, `desktop_bus.py`, `desktop_clipboard.py`, `ui/index.html`; packer; tests; `DESIGN.md`, `README.md`, `TESTING.md`. `catalog.json` is untouched (release only).
- **IR-005, core merge** (the resolved places):
  - `extension-description.ts`: `SUPPORTED_CONTRACT_VERSIONS` 1 to 7 (the list had merged without a conflict to 1 to 6; set by hand); `desktop-control` from 7; `OWNER_RUN_CONTRACT_VERSION` 6.
  - `extension-manager.ts`: both changes kept. The base's `this.starts.cancel(id)` (its new start handling) and our `unload(id, removing)`, which loads an Off part when removing.
  - `docs/modules/extensions.md`: versions 1 to 7, with 6 and 7 described apart; `stop(ctx, { removing })`, the `provides` row and the program files from 7.
  - Tests: availability (the base's literal "version 7 is newer" case dropped for the computed one; Desktop Control at 7, refused at 6), manager and `computer-engine-live` "newer" = highest supported + 1 (now 8), the built-server desktop e2e stand-in at 7.
- **IR-005, extensions:** packer (`desktop-control` and all of `server/` from 7; `shared-file-system` from 5), `pack.mjs` header, `README.md`, `DESIGN.md`, `desktop-control/extension.json` 7, `index.mjs` header line, both unit test files.

## Important Assumptions

- The app's node has `XDG_SESSION_TYPE` and `XDG_CURRENT_DESKTOP` in a normal launch.
- The node's `XDG_DATA_HOME` (or `HOME`) is the desktop session's: the portal looks for the app file in the session's folder, not the node's.
- GNOME 50's portal behaves as in the test desktop: the first input event of a session is lost (warm-up); on Cancel it answers and then closes the session; a newly written app file is accepted at once.

## Known Risks

- **Release order matters.** The released beta.4, beta.5 and beta.7 read the package as not supported (IMP-21, IMP-30), so the catalog entry goes out only after the AutoByteus beta that has contract version 7.
- If another change takes 7 before this one merges, ours takes the next number at the same places (DEC-012).
- One start of the test server in the `CEL-01` container failed (`TEST_SERVER_START_FAILED`); two later runs passed. The test helper keeps no output of a failed start, so the cause is not known.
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
- IR-005: no new owner, boundary or dependency edge; `check:module-cycles` reports no new pair against `19397e0ec8`.
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no version-5 or version-6 spelling of Desktop Control is read)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the merged manager keeps none of the base's replaced start fields)
- Dead code found elsewhere: `None`
- Shared structures remain tight: `Yes`
- Canonical design guidance reapplied: `Yes`
- Deviations from a design principle or the design's file mapping:
  1. The session program is three files, not the mapped one: one file was 539 non-empty lines.
  2. `server/index.mjs` stays one module. The contract and the extensions `DESIGN.md` require it: an Update reloads only `index.mjs`.
- Size guardrails: one file is over, as accepted in CRR-005: `server/index.mjs`, 532 lines without comment-only lines, not grown in IR-005. The resolved core files are under 500 non-empty lines (`build-studio-server.ts` 490, `extension-manager.ts` 464).
- Follow-ups: FU-005 (urgent, sent), FU-007, FU-011; **FU-013 added in IR-005** (not urgent: the AutoByteus VPN card says "Update AutoByteus" when the data folder path is too long for its socket).

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Persisted Data / State Transition Decision")
- Implementation follows it: `Yes`. `permission.json` and the app file are unchanged.

## Environment Or Dependency Notes

- The system packages are Ubuntu's own; nothing is downloaded and no dependency was added. Needs `xdg-desktop-portal` 1.19.4 or newer.
- The extension tests and the server e2e files need a short `TMPDIR` (Unix socket paths).
- **A built-server test run from this worktree's path gets no private-network connection socket** (`tests/.tmp/…/private-network/caller.sock` is over 103 bytes), so AutoByteus VPN never starts there. To run it for real I bind-mounted the worktree at `/tmp/w` in a private mount namespace (`unshare --user --mount`), with the test's `Studio` label shortened.
- `ANTIGRAVITY_CLI_COMMAND` must be an absolute path: it is resolved from the run's workspace.
- The computers `CEL-01` case needs a container with `openssl`: I used a fresh `--network none` container of `autobyteus/autobyteus-server:beta` (the `ab60-gnome-lab` image has none). Your two running containers were not touched.
- The two untracked `dist/` folders in the core worktree are build output, not part of the change.
- Every test part gets `XDG_DATA_HOME` in its own folder or a scratch `HOME`.

## Test Impact Plan

**IR-005** (contract version 7), written before the merge. No test file of mine is added, moved or removed in core.

| Test Path Or Case | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- |
| core `extension-availability.test.ts`, `extension-manager.test.ts`, `computer-engine-live.e2e.test.ts` | Needs Update | REQ-001 | Conflicts; the base's literal "newer" 7 becomes a supported version, so it moves to 8; Desktop Control at 7, `ownerRun` stays at 6 |
| core `desktop-control-tools-built-server.e2e.test.ts` | Needs Update | AC-005 | Stand-in package at 7 |
| extensions `tests/pack-and-catalog.test.mjs`, `tests/desktop-control.test.mjs` | Needs Update | REQ-001 | Boundary 7; at 6 only `index.mjs` is packed |
| core `extension-parts`, own-nodes role, stopping listeners, voice availability; `desktop-control` composition; `headless-vpn-start`, `private-network-resolver`; `extension-signed-catalog` e2e | Still Valid | REQ-001 | Run: they reach the manager, the host or the version list, where both sides changed |
| Remove while Off for AutoByteus VPN; again for Shared File System (the base rewrote the manager's starts) | Implementation checks | AC-001 | Asked for; the second is this ticket's check over changed code |
| The real version-7 package and its card (IMP-25, IMP-26 again) | Implementation checks | AC-001, REQ-012 | The number moved, and the base changed `ExtensionCard.vue` |

The checks of the last two rows use temporary test files, saved with the evidence. Whether any becomes a durable test is API/E2E's. Earlier plans are in this file at commits `05c6002f4c` (IR-004), `17a3f9cec9` (IR-003) and `658dcda9ca` (IR-001).

## Checks Run

Environment unless said otherwise: Ubuntu 26.04 x64, Node 22.23.2, `env -i` with a scratch `HOME`. Evidence in `evidence/`.

**IR-005**

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-27 | install, builds, both typechecks, licensing, hygiene, test catalog, codegen check, module cycles | core `118d3ddc72` (cycles at `c8b79d1f09`) | — | the merged tree | — | `Pass` | `IMP-27-merge-gates-v7.log` | `production errors: 0` (twice), `no new reciprocal folder pair` |
| IMP-28 | resolved and reached server unit, composition and architecture files; API-D01; signed catalog; `CEL-01` | core `118d3ddc72` | built server; `TMPDIR=/tmp/ab60t`; `CEL-01` in a container | merged manager, description, host, version list | REQ-001, 005; AC-005 | `Pass`: 109, 6, 7, and `CEL-01` twice after one failed server start | `IMP-28-rerun-after-merge-v7.log` | `Tests  109 passed`, `✓ CEL-01` |
| IMP-29 | `npm test`; pack every extension on base and branch | extensions `426a2e4`, clean clone | `TMPDIR=/tmp/ab60t` | packer, all extensions | REQ-001 | `Pass`, 242 of 242 | `IMP-29-extensions-merge-tests-pack.log` | `# fail 0`; `same` on six packages |
| IMP-30 | the beta.5, beta.7 and merged description parsers on three manifests | core `118d3ddc72`, tags `v1.5.21-beta.5`, `-beta.7` | pure function, no running app | version refusal | REQ-001 | `Pass` | `IMP-30-beta-parser-probe.log` | `desktop-control beta7 … supported: false` |
| IMP-31 | Remove of the real AutoByteus VPN while Off: after its program ran, and after a restart | core `118d3ddc72`, extensions `426a2e4` | built server from a short mount path; stand-in VPN program | merged Remove with the real part | AC-001 | `Pass`, 2 of 2 | `IMP-31-vpn-remove-off.log`, `.ts` | `program processes: 1`, then `"Off."` |
| IMP-32 | Remove of the real Shared File System while Off (three states); the real version-7 Desktop Control package: install, status, Off, Remove | same | built server, no desktop session | node ↔ real packages | AC-001, REQ-001 | `Pass`, 4 of 4 | `IMP-32-shared-file-system-and-package.log`; sources `IMP-22-…ts`, `IMP-25-…ts` | `The records could not be read`, `contractVersion 7` |
| IMP-33 | the card on Settings → Extensions, en and zh-CN, On and Off | same | headless Chrome | web card with the node's data | REQ-012 | `Pass` | `IMP-33-desktop-control-card.log`, `IMP-33-card-*.png`; source `IMP-26-…mjs` | `line=`, `page errors: 0` |
| IMP-34 | `gitleaks` over the unpushed commits of core and extensions | `c8b79d1f09`, `426a2e4` | — | commits to be pushed | — | `Pass` | `IMP-34-gitleaks.log` | `no leaks found` (twice) |

**Earlier results that stand**

| Check ID | Command Or Steps | Commit Tested | Environment | Why it stands | Behavior / Criteria IDs | Result | Evidence Files |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-20 (part) | API-R02, the five web extension specs, the two-server extension channel, the eight API-R03 files other than `CEL-01` | core `6efea588d4`; API/E2E's later runs are API-REV-004 | built server | the merge changes neither what they drive on this ticket's side (in `build-studio-server.ts` the base changed the start arguments of node access, not the release order) nor this ticket's web code (a role type, typechecked) | REQ-003, 005; AC-005 | `Pass` | `IMP-20-rerun-after-merge.log` |
| IMP-16 | the whole live suite | extensions `1b917e5` | test desktop | the session program is unchanged; `index.mjs` differs in card lines and comments the suite does not read | AC-002, 003, 004, 006, 008, 009 | `Pass`, 22 of 22 | `IMP-16-live-suite.log` |
| IMP-09, 11, 14, 15, 17 | screen probes, timing, reproductions, frame counts | as in IR-002 and IR-003 | test desktop | session program unchanged | CR-003, CR-004, FU-011 | as before | their files |
| IMP-05 | every state of the extension's own page | extensions `a4fd5bb` | headless Chrome | `ui/` unchanged | REQ-012, AC-004 | `Pass` | `IMP-05-card-behaviour.log`, `IMP-05-card-states-*.png` |
| IMP-06 | six tool manifests → `DesktopControl` → real part → program | core `833b79e6de`, extensions `a4fd5bb`; the core end is covered on the merged node by API-D01 | test desktop | neither end of the seam changed | REQ-003, 005, 006 | `Pass` | `IMP-06-core-tools-to-real-part.log` |
| IMP-01 | server unit suite | core `833b79e6de`, not rerun whole | — | see "Not run" | REQ-005, 006 | `Fail` on 22 tests, none from this change (FU-005) | `IMP-01-server-unit-suite.log` |

Replaced: IMP-19 (by IMP-27), IMP-21 (IMP-30), IMP-22 and 25 (IMP-32), IMP-23 (IMP-29), IMP-24 (IMP-34), IMP-26 (IMP-33). IMP-02, 03, 04, 07, 08, 10, 12, 13 and 18 were replaced earlier.

### Rerun plan after the base merge (IR-005)

- Merged: core `origin/personal` `19397e0ec8` (merge base `250b265b04`); extensions `origin/main` `3dc7559`; agents not touched.
- Validated before the merge: core `4b5efb5136`, extensions `b5d0e8c` (API-REV-004, DR-002).
- Changed by both sides in core: `extension-description.ts`, `extension-manager.ts`, `server-part-host.ts`, `build-studio-server.ts`, the built-server desktop e2e, the `extension-packages` fixture, the availability, manager and parts unit tests, `docs/modules/extensions.md`, `GLOSSARY.md`, web `settings.md` and `types/extensions.ts`.

| Group | What reran | Result |
| --- | --- | --- |
| 1. Cheap gates | IMP-27 | Pass |
| 2. Files resolved by hand | availability, manager, API-D01; `computer-engine-live` through `CEL-01`; extensions `npm test` and packs | Pass (IMP-28, IMP-29) |
| 3. This ticket's tests whose code the base changed | `extension-parts`, the desktop-control composition, the real package on the node and its card | Pass (IMP-28, 32, 33) |
| 4. Incoming tests on code this ticket changed | all of `tests/unit/extensions`, `headless-vpn-start`, `private-network-resolver`, the startup-load architecture test, the signed-catalog e2e; the extensions' incoming VPN and Tailscale tests | Pass (IMP-28, IMP-29) |
| Asked for | beta.7 parser; Remove of an Off AutoByteus VPN, and again of an Off Shared File System | Pass (IMP-30, 31, 32) |

- Product behavior decided by a conflict resolution: none beyond the design. An Off part is still loaded only for Remove; any pending start is cancelled first, on Update and on Remove.
- Not run, and why:
  - API-R02, API-R03 other than `CEL-01`, the web specs, the two-server channel e2e: they stand (above);
  - the live suite and the desktop journeys: the session program is unchanged;
  - whole server and web suites: no reason under `TESTING.md` beyond the files above;
  - the released beta.7 app itself: its parser was run, not the app;
  - anything on the user's desktop: he checks after the release (DEC-013);
  - an agent run with the tools on any runtime.

## Frontend Rendered-Result Check

- IR-005 changes no web code of this ticket. The base changed `ExtensionCard.vue`, so the card was rendered again on the merged code (IMP-33): On shows "Not available on this desktop." / "此桌面不支持。"; Off shows no line; the layout matches the other cards; no page errors.
- Not rendered: the other six states' lines (each needs a permission or a session on a desktop). Their texts are covered by the extensions unit cases.
- The extension's own page (`ui/`) is unchanged (IMP-05).

## Downstream Coverage Hints / Suggested Scenarios

For this delta only:

- The version-7 boundary: install and load of the real package, "newer than this app" at 8, a released beta.7 refusing it (IMP-30 ran the parser only).
- The merged Remove path: an Off AutoByteus VPN (IMP-31) and an Off Shared File System (IMP-32) are temporary checks, not durable tests.
- AutoByteus VPN installs and packs as before (IMP-29, IMP-31); a short data folder path is needed for it to start.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Coverage judgment and independent validation belong to API/E2E, after source review, for this delta. The live suite in the extensions repository is the surface for anything that must not touch a real desktop.
