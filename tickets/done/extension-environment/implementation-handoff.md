# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected and passed (`ARCH-REV-002`, one Low finding AR-006, documents only, fixed here); classification `Medium` / `High` keeps the source-review route
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `screens/card-states.png` (behavior-defining); `evidence/prototype/` (a sketch from before the review, not the target)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A

## Current Implementation Summary

An extension may say in `extension.json` which desktop it needs (`requires.desktop`: `name`, `session`, `minVersion`). The node reads its user's desktop (`XDG_CURRENT_DESKTOP`, `XDG_SESSION_TYPE`, and for GNOME `gnome-shell --version`). Where the computer does not have what is required, the extension is listed without Install, `installExtension`/`updateExtension` refuse with the reason, and the card says why. No new contract version. Desktop Control 2.0.1 declares GNOME 48 or newer with Wayland; packing and the catalog check refuse a wrong form.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: AR-006

Where the work is (nothing is pushed):

| Repository | Worktree | Branch | Commits | Base |
| --- | --- | --- | --- | --- |
| AutoByteus (`autobyteus-workspace`) | `autobyteus-worktrees/autobyteus-94-extension-environment` | `codex/autobyteus-94-extension-environment` | `d1ac2769b7` (implementation), `576623eb15` (probe fixture), then this handoff and evidence | `origin/personal` `a7fef927d4` (unchanged when checked on 2026-12-26) |
| Extensions (`autobyteus-extensions`) | `autobyteus-worktrees/autobyteus-94-extension-environment-extensions` | `codex/autobyteus-94-extension-environment` | `c22e863` | `origin/main` `ae4dba9` (unchanged when checked) |

`autobyteus-application-{backend-sdk,sdk-contracts}/dist/` are untracked build output of this worktree; they are not part of the change.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: a new optional field in the frozen extension contract, a new GraphQL shape and a change in two repositories; nothing larger appeared
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Fits: Install as today | `user-desktop.ts` → `ExtensionManager.host()` → `unavailableReason` | Built node on real GNOME 50.1 installs 2.0.1; reader and rule also say available on 48.8 and 49.10 |
| UC-002 | KDE or X11: no Install, reason | `extension-requirements.ts` `unmetRequirement`; `ExtensionCard.vue`, `extensionDesktopText.ts` | Refused; direct install answers `EXTENSION_NOT_AVAILABLE` with the sentence |
| UC-003 | GNOME too old | same, numeric version comparison | Real GNOME 46.0: "...This computer runs GNOME 46.0 with Wayland." |
| UC-004 | No desktop | reader answers `null` | "AutoByteus does not see a desktop here." |
| UC-005 | Docker node, as today | `extension-availability.ts`: `container` is decided before requirements | Unit |
| UC-006 | Installed, desktop no longer fits | `updateOf` offers no update; the installed package is untouched | Unit with the real manager and a signed catalog |
| UC-007 | Released app reads the new field | no code; the released reader ignores it | v1.5.21-beta.14 code lists and installs |
| UC-008 | Unknown form asks for a newer AutoByteus | `readRequirements` `unknown` / `unknownDesktop` | Unit |
| UC-009 | Pack and check the field | extensions `scripts/lib/extension-package.mjs` | Extensions tests |
| UC-010 | Agent and application screens as today | `application-required-extension-service.ts` and `extensionKit.ts` unchanged: `desktop` falls to "not available" | Existing tests |
| UC-011 | No field, or macOS: as today | rule returns early | Unit |
| UC-012 | Windows app: own window names Windows | `ExtensionsManager.vue` `onWindows` → `extensionDesktopText` | Rendered in both window kinds with a node without desktop variables |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New: `autobyteus-server-ts/src/extensions/domain/extension-requirements.ts` (the field's reader, the rule, the refusal words), `src/extensions/services/user-desktop.ts` (the one reader of the desktop), `autobyteus-web/utils/extensionDesktopText.ts`.
- Changed: `extension-description.ts`, `extension-availability.ts`, `extension-item.ts`, `extension-manager.ts`, `extensions-composition.ts`, `api/graphql/types/extensions.ts`, `docker/wsl/check-archive.sh`; web card, manager page, types, query, generated types, `en`/`zh-CN` texts.
- Documents: `docs/modules/extensions.md`, `autobyteus-web/docs/settings.md`, `GLOSSARY.md` ("User's desktop"), `TEST-CATALOG.md`, the extensions `README.md`.
- AR-006: fixed in `investigation-notes.md` and `design-spec.md`.

## Important Assumptions

- A parsed description is not read again. `readRequirements` treats a `requires` that is not an object, `null` included, as unknown, as the design says, so feeding a parsed entry (`requires: null`) back into the reader would ask for a newer AutoByteus. No production code does that; the tests that re-read an entry pass `requires: undefined`.
- `runsInContainer` is now required by `ExtensionManager`; the default stays in `composeExtensions`, which already had it. This is part of how the 4 lines the design added were won back.

## Known Risks

- The Windows archive itself was not built or run. `check-archive.sh` runs only in the release build; its JavaScript passed against the built server here (IMP-11).
- The card was rendered in headless Chrome with a stand-in Electron bridge, not in the packaged app.
- GNOME versions were real; KDE and X11 were given by the environment variables, not by a real KDE or X11 session.
- A version once read is kept until the node restarts (design decision).
- Three checks are red on the base and already filed, so none is filed again: `test:native-input-history` does not load (autobyteus-823 FU-001); 8 `conversation-order` writer-gate cases, `run_id` missing (autobyteus-69 FU-004); `interrupt-result-presentation-probe.mjs` fails on refused connections (autobyteus-910 FU-910-10). For the last one, this run shows which request is refused: `GET /rest/voice-input`, unanswered by its fixture.
- Released apps ignore `requires`, so they offer 2.0.1 everywhere, as they offer 2.0.0 today.
- Order: `catalog.json` lists 2.0.1 only after the package is released (delivery). The Mac work changes the extension contract at the same time: fetch `origin/personal` right before merging and keep both changes.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: one rule and one reader, each in its own file; the manager only gathers the host's facts

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None. No `follow-ups.md`: the three failures on the base met here are already filed (see Known Risks)
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`
- Notes: `extension-manager.ts` was already over 500 lines and did not grow (536 → 535 lines; 495 → 494 non-empty). Every other changed source file is under 300 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: `design-spec.md`, "Persisted Data"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: installed packages without the field read as before (unit)
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No new dependency. `gnome-shell` is called only where the desktop calls itself GNOME, with a 5 s limit.
- The extensions suite needs a short `TMPDIR` (its socket paths pass 103 bytes under a long one): 67 cases failed under this host's long scratch path and all pass under `/tmp`.

## Test Impact Plan

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | The feature | — |
| `others` | Every ticket | — |
| `migrations`, `file-explorer`, `collaboration`, `user-files`, `server-lifecycle`, `app-runtime`, `remote-collaboration` | Their tests build the Extension Manager, which has a new required input (`readUserDesktop`) | 1 (required input of a server owner); 9 for `migrations`, `server-lifecycle`, `app-runtime`, `remote-collaboration` (`composeNodeExtensions` passes the input) |

`projects` (named by kind 9) was not picked: startup order and the server composition are unchanged; one composition function passes one more argument.

Unaffected areas: every other group. No name they use is removed or renamed, and they neither build the manager nor read the extension list's new fields; search hits in `computers`, `agent-definitions`, `desktop-shell`, `conversation-view` and `remote-access` were judged one by one below.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Building the manager (new required input) | `git grep -lE 'composeExtensions\(\|testExtensionManager'` | 17 test files: `extensions` 8, `remote-collaboration` 3, `migrations`, `file-explorer`, `collaboration`, `user-files`, `server-lifecycle`, `app-runtime` 1 each |
| Availability rule and words (`notAvailableText` takes the host) | `git grep -lE 'roleUnavailableReason\|notAvailableText\|unavailableReason\('` | 1, `extensions` |
| New list fields | `git grep -lE 'requiredDesktops\|userDesktop\|GetExtensions\|notAvailableReason\|useExtensionsStore'` | `extensions`, `computers`, `agent-definitions`, `desktop-shell`, `conversation-view`, `remote-collaboration`, `remote-access` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/extensions/extension-requirements.test.ts` | `extensions` | `Add` | AC-002 to 004, 009, 010 | The reader and the rule |
| `tests/unit/extensions/user-desktop.test.ts` | `extensions` | `Add` | AC-006, QR-001 | The reader; counts reads with a 30 ms stand-in; the 5 s limit |
| `tests/unit/extensions/extension-desktop-requirement.test.ts` | `extensions` | `Add` | AC-001, 002, 007 | Real manager and signed catalog |
| `utils/__tests__/extensions/extensionDesktopText.spec.ts` | `extensions` (folder added to the catalog) | `Add` | AC-002 to 004, 013 | Card sentence in both languages |
| `extension-signed-catalog.e2e.test.ts` `EXT-01h` | `extensions` | `Add` | AC-001, 002 | Built node: list, refuse, install |
| `extension-availability.test.ts`, `ExtensionCard.spec.ts`, `ExtensionsManager.spec.ts`, `computer-engine-role.test.ts`, `extension-parts.test.ts`, `extension-manager.test.ts` | `extensions`, `computers` | `Needs Update` (done) | AC-001 to 013 | New fields and the new input |
| `test-extension-manager.ts`, every direct `composeExtensions` call, typed store fakes | several | `Needs Update` (done) | — | The new required input and fields |
| `interrupt-result-presentation-probe.mjs` | `conversation-view` | `Needs Update` (done) | — | Its fixed answer to `GetExtensions` lacked `userDesktop` |
| Other search hits | `agent-definitions`, `desktop-shell`, `remote-collaboration`, `remote-access`, `computers` | `Still Valid` | UC-010, UC-011 | Run and passing unchanged |
| Extensions `pack-and-catalog.test.mjs`, `desktop-control.test.mjs` | extensions repository | `Add` / `Needs Update` (done) | AC-011 | Right and wrong forms; the declaration |

- Selected to run: IMP-01 to IMP-13 (IMP-06 covers the server unit and integration files of the seven groups added by the catalog's kinds of change)

## Checks Run

Host: Linux x64, Node 22.23.2 unless the row says otherwise. Evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `576623eb15` | host | server `src`, tests | — | Pass | `IMP-01-server-typecheck.log` | `[typecheck] PASS` (production 0; tests 760 in 261 files = baseline) |
| IMP-02 | web `typecheck`, two guards, localization audit | tree of `d1ac2769b7`; guards `576623eb15` | host | web app, Electron, cross-package tests | — | Pass | `IMP-02-web-typecheck-guards.log` | `[typecheck] PASS` (84 in 34 files = baseline) |
| IMP-03 | server `build`, then the `extensions` group's server files and the other files that build the manager | `d1ac2769b7` | host, `env -i` | extensions, private network, computer engine, built node | AC-001 to 010 | Pass | `IMP-03-server-extensions-tests.log` | `42 passed \| 4 skipped (46)`, `441 passed \| 9 skipped` (live gates) |
| IMP-04 | `test:nuxt` of the group's web files, agents specs, `windowsSetup`, demo coverage; then the other search hits | `576623eb15` | host | card, page, stores | AC-002 to 004, 013 | Pass | `IMP-04-web-tests.log` | `22 passed`, `272 passed`; search hits `7 passed`, `108 passed` |
| IMP-05 | the `others` group, layer by layer | `d1ac2769b7` | host, `env -i` | whole-code checks | — | Pass except two harnesses that fail on the base (autobyteus-823 FU-001, autobyteus-69 FU-004) | `IMP-05-others-group.log` | server `186 passed`; web `18`; scripts `116`; core `4`; harnesses `8 failed \| 77 passed` and a missing import |
| IMP-06 | `test:integration:prepare`, then the server unit and integration files of the seven other picked groups | `576623eb15` | host, `env -i` | every construction of the manager in those groups | — | Pass, with a longer time limit for 9 files: 33 tests timed out at 5 s on this disk (the kind filed as `linux-desktop-control-extension` FU-005) and all pass with more time | `IMP-06-rule1-groups.log` | first run `431 passed`, `9 failed`; then `53 passed`, 2 left; then `2 passed` |
| IMP-07 | licensing, artifact hygiene, secrets, `check:test-catalog`, `check:module-cycles --ticket` | `d1ac2769b7` | host | whole tree | — | Pass | `IMP-07-gates.log` | `result: no new reciprocal folder pair` |
| IMP-08 | built node or built reader and rule in containers with GNOME 46.0, 48.8, 49.10, 50.1; session bus watched while the reader runs | `d1ac2769b7` | Docker, `--network none` | `user-desktop.ts`, the rule, the part | AC-001 to 003, QR-002 | Pass | `IMP-08-real-gnome.log` | 50.1 install `installed`, "Not allowed yet."; `read: 0 method calls` against `control: 6` |
| IMP-09 | released v1.5.21-beta.14 extension code lists and installs from the catalog whose entry has `requires` | released code | Docker, `--network none` | released reader | AC-008 | Pass | `IMP-09-released-reader.log` | `catalog verified; 7 extensions listed`; `"installedVersion":"2.0.1"` |
| IMP-10 | render: five test-owned nodes, Nuxt dev, headless Chrome, seven cases in `en` and `zh-CN` | `d1ac2769b7` | host | card and page | AC-002 to 004, 013 | Pass | `IMP-10-card-render.json`, `IMP-10-*.png` | `"installButtons": 0` on every refused card, `1` when it fits |
| IMP-11 | the JavaScript of `check-archive.sh` against the built server | `576623eb15` | host | WSL archive check | AC-013 | Pass | `IMP-11-check-archive-js.log` | `ASSERTIONS-PASSED` |
| IMP-12 | clean checkout: `npm test`, `pack.mjs desktop-control --expect-version 2.0.1` | extensions `c22e863` | Node 22.24.0 | extensions repository | AC-011 | Pass | `IMP-12-extensions-fresh-start.log` | `# pass 263`, `# fail 0` |
| IMP-13 | interrupt-result presentation probe | `576623eb15` | host, headless Chrome | the changed probe | — | Fail on an unanswered voice input read, red on the base (autobyteus-910 FU-910-10); all scenarios pass | `IMP-13-interrupt-result-probe.log` | `probe passed` once that one read is answered |

- Base merged this round: `No`
- Not run, and why (left to API/E2E, gated, needs a live system):
  - `check-archive.sh` itself and a real Windows archive: need the release build.
  - The e2e and web tests of the seven groups added by rule 1, beyond those in IMP-03: they do not build the manager; left to API/E2E.
  - `extensions-page-probe` (macOS only) and `computer-engine-extensions-page-probe` (needs a VM), and the other three `extensions` probes: none checks the new sentence; the card was rendered instead (IMP-10).
  - Live-gated suites (agent kit live, private GitHub repositories, real Voice Input release): gates off; unrelated to the desktop requirement. The real-release test was updated for the new input and is typechecked only.
  - Desktop Control's live tests: no file under `desktop-control/server/` changed.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Settings → Extensions, the Desktop Control card
- Approved UI/UX, interaction, requirement, or design references: `screens/card-states.png`, requirements "UI, Interaction, And Experience Requirements"
- Existing design system, shared components, and adjacent product surfaces reviewed: the existing "not available" card state, its pill and text line
- Testing guideline or development / preview instructions and rendered surface used: Nuxt dev server against built test nodes with a test-signed catalog, headless Chrome
- States, layouts, viewports, and interactions inspected: fits; KDE; GNOME 46; GNOME X11; no desktop; Windows own window; another computer's window; `en` and `zh-CN`; 1280 px and 390 px; before the node answers; a failed read; focusable elements on the refused card
- Visual or interaction issues found and corrected: none in the render
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-10. The approved picture leaves the description out of its later examples to save space; the card keeps it, since only its text line is new. The packaged app was not used.

## Downstream Coverage Hints / Suggested Scenarios

- On a desktop node that fits, sign in to an X11 or other desktop session and restart the app with Desktop Control installed: it stays installed, Off and Remove work, no Update is offered (UC-006, a session switch).
- An application that requires Desktop Control, opened on a node that does not fit: "isn't available on this computer" (UC-010).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-013 in a real Windows archive and in the Windows app.
- AC-012 after release, on a test-owned node of the released beta with the public catalog (delivery).
- Independent validation of the built node and card. Never run Desktop Control's program or its test helpers on the user's desktop, and leave his node on port 29695 alone; delete `/.dockerenv` in test containers, or the answer is `container`.
