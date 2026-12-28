# Implementation Handoff: autobyteus-995

A ready-made computer viewer for applications: the new SDK entry `@autobyteus/application-frontend-sdk/computer-viewer`
with `mountComputerViewer({ client, element, computerId })`, and Computer Desk using it.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large or High goes to architecture review; this is High. Passed: ARCH-REV-002, score 10, no open findings.
- Requirements doc: `requirements-doc.md` (SR-001, approved by the user on 2026-12-28)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-003)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/prototype/` (`desktop.png`, the approved look; `computer-viewer.ts.txt`, `sdk-additions.patch`, `checks.txt`), `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `N/A`

All paths are in this ticket folder.

## Current Implementation Summary

Code: branch `codex/autobyteus-995-computer-viewer-component`, base `origin/personal` `cd65def067`, head `ee8048cb1a`.

| Commit | What |
| --- | --- |
| `3736f57a6c` | Refactor: the page's line to AutoByteus's viewer is named `Host…` (`host-computer-viewer.ts`); `showComputerScreen`'s body moves to `open-computer-screen.ts`; `page-style.ts` adds a style once (the chat uses it) |
| `178a09ea84` | Internal additions to the screen: `onPicture`, `focus`, `openHostViewer`, the `background` around the picture |
| `49774da74d` | The viewer and its entry, type tests, the browser probe, its script and catalog lines |
| `ee8048cb1a` | Computer Desk uses the viewer; phone cases; builder's guide, README, glossary, server and web documents |

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: a new public entry of a published npm package; no persistence, server, security, bridge or host change. The largest new source file is 215 lines.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The bridge messages, the host, the node's stream and `showComputerScreen`'s published behavior are unchanged.

## Reviewed Behavior Implementation Trace

`viewer` is `src/computer-viewer/computer-viewer.ts`. SDK paths are under `autobyteus-application-frontend-sdk/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The picture appears, view only, with Take over and Maximize | `mountComputerViewer` → `import()` of `open-computer-screen.ts` → session or hosted screen | As designed. "Connecting…" after 600 ms; Take over is disabled until the screen's code is loaded |
| UC-002 | Take over, type, give back | viewer button → `setMode` → reconnect → `onModeChanged`/`onPicture` → state, button, `focus()` | As designed. Escape reaches the computer and not the application; the page does not scroll |
| UC-003 | Maximize fills the application's page | viewer: `.acv-frame` as a manual popover; holder keeps its height | As designed. Maximized and in view, the frame has the focus (AR-001) |
| UC-004 | On a phone, Take over opens AutoByteus's viewer in control | screen `setMode("control")` → host line → `MobileDesktopViewer` | As designed. Leaving it reports `view`; the viewer copies only reports |
| UC-005 | On a phone, Maximize or a tap opens AutoByteus's viewer in view | `openHostViewer()` (hosted screen) / tap layer | As designed. Without a host viewer it maximizes in the page |
| UC-006 | A text where the picture was; Try again where it can help | screen `onEnded` → viewer `end()` | As designed. An end leaves Maximize first; the next screen starts in `view` (AR-003) |
| UC-007 | The application gives control back | `giveBack()` → `setMode("view")` only when the last reported mode is `control` | As designed (AR-002) |
| UC-008 | The application removes the viewer | `dispose()` → `screen.close()`, root removed | As designed, also while still loading |
| UC-009 | `showComputerScreen` works as before | `computer-screen.ts` → `openComputerScreen` with `mode` only | Type and behavior unchanged; it passes no `background` |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

Two small things the design did not spell out, both inside the change:

- The viewer's style selectors are `.acv .acv-btn` and `.acv .acv-icon`, so an application's own `button` rules do not restyle it. Computer Desk has such rules.
- Computer Desk at phone width got `align-content: start`: with an auto-height viewer the two stacked grid rows shared the window's spare height, which showed as uneven gaps.

## Key Files Or Areas

- New: `src/computer-viewer/{index,computer-viewer,computer-viewer-styles}.ts`, `src/open-computer-screen.ts`, `src/page-style.ts`, `autobyteus-web/tests/e2e/app-pages/application-computer-viewer-probe.mjs`
- Changed: `src/computer-screen.ts`, `src/computer-screen-session.ts`, `src/hosted-computer-screen.ts`, `src/novnc.d.ts`, `package.json` (`exports["./computer-viewer"]`), `autobyteus-server-ts/tsconfig.tests.json`
- Renamed: `src/application-computer-viewer.ts` → `src/host-computer-viewer.ts` (and its test); four `application-startup/*` files take the new names
- Sample app: `applications/computer-desk/src/frontend/{app.ts,styles.css}`, its README
- Phone cases: `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs`
- Documents: `docs/custom-application-development.md` ("Computers"), SDK `README.md`, `GLOSSARY.md`, `TEST-CATALOG.md`, one line each in the server and web docs

## Important Assumptions

- The browser supports `popover` (Chrome 114, Safari 17, Firefox 125 or later), as the design's tradeoff states. There is no fallback; in an older browser only Maximize would fail.
- ASM-001 holds: the devkit puts the lazily imported screen code into its one file and it runs (Computer Desk builds and its phone cases run).

## Known Risks

- **R-001:** no real computer and no real phone. The probes use a scripted computer; the phone cases run the phone bundle in headless Chrome.
- **Clipboard read at Take over.** noVNC reads the clipboard when its canvas takes the focus. The viewer focuses the picture at Take over (AC-002), so the read happens there instead of at the first click. Headless Chrome refuses it and noVNC logs `Clipboard read failed: NotAllowedError`; the probe ignores exactly that line. Not seen in Studio, or in a browser that asks the user.
- Control taken with the Control button inside AutoByteus's own viewer, after Maximize, is not reported to the page and `giveBack()` does not end it (design risk; in the handle's comment and the guide).
- A computer removed while AutoByteus's viewer shows it reads "This computer can't be shown" on the page afterwards (design risk).
- For delivery: `package.json` is still 0.8.0. The version and the builder's guide's version row and version text come with the release (design file mapping).
- For delivery, before the push: `follow-ups.md` FU-001 (the Solution Designer's) names two applications in the Task's own words. The repository is public.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Boundary Or Ownership Issue`
- Reviewed refactor decision: `Refactor Needed Now` (small: the rename and moving `showComputerScreen`'s body)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the viewer is the only copy of the mode, written only from the screen's reports; Computer Desk has none.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (Computer Desk's controls, end texts and unused style rules)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (largest: `computer-viewer.ts`, 215 lines, new)
- Notes: none

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Direct-use evidence or discard/rebuild result: `N/A`
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No dependency and no lockfile change.
- In a worktree, Computer Desk's `autobyteus-app` command exists only after the devkit is built and `pnpm install` is run again.
- Building the SDK packages leaves untracked `dist/` folders that git does not ignore (FU-003). I removed the ones I made.
- The viewer probe needs Playwright's Chromium, and WebKit for `--browser=webkit`.

## Test Impact Plan

Written before the first source edit, on base `cd65def067`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | The frontend SDK gets the new entry and internal changes; Computer Desk, a sample application, changes. | — |
| `app-pages` | A new ready-made part shows in application pages; the agent chat's style element is added through a shared helper. | — |
| `phone` | The viewer and Computer Desk are visible on the phone; its cases press the controls Computer Desk removes. | 3, a behavior removed or replaced (Computer Desk's own controls) |
| `others` | Every ticket. Its architecture tests read the frontend SDK's source by path, and source files are renamed and split. | — |

Unaffected areas:

- Server computer code, desktop streams and their close codes are not changed; the viewer only consumes them: `computers`, `app-runtime`, `app-config`, `app-catalog`.
- No server or web product source changes (the web package only gains a probe and its script): every other group.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `application-computer-viewer`, `ApplicationComputerViewerWindow`, `createStudioIframeComputerViewer`, `offerComputerViewer`, `computerViewerOf`, `createComputerViewer` | `git grep -lE <names>` over test files | SDK `application-computer-viewer.test.mjs`, `application-startup.test.mjs` |
| `showComputerScreen`, `computer-screen`, `createComputerScreenSession`, `createHostedComputerScreen` | same | SDK `application-startup.type-test.ts`, `typed-backend-calls.type-test.ts`, `computer-screen-session.test.mjs`, `hosted-computer-screen.test.mjs`; the earlier-SDK page `phone/fixtures/application-sdk-0.7.1/computer-page.js` |
| `ensureAgentChatStyles`, `data-autobyteus-agent-chat` | same | SDK `application-agent-conversations.test.mjs` |
| `data-mode`, `data-screen`, `data-screen-notice`, `data-screen-title` (Computer Desk) | same | `mobile-applications-986-cases.mjs`, the 0.7.1 fixture page; web hits (`MobileDesktopViewer.spec.ts` and others) are attributes of web components, not of Computer Desk |
| `computer-desk` | same | server tests that use the name as a fixture id only; `mobile-applications-986-cases.mjs` builds and runs the real application |
| Frontend SDK source read by path | `git grep -lE 'application-frontend-sdk/(src\|dist)'` | SDK-bundling probes in `app-pages` and `phone`; server `application-backend/*` integration tests; the two architecture tests in `others` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| SDK `tests/application-computer-viewer.test.mjs` | app-sdks | Replace (renamed `host-computer-viewer.test.mjs`) | QR-001, AC-010 | The internal host line is renamed; assertions unchanged. |
| SDK `tests/application-startup.test.mjs` | app-sdks | Needs Update | AC-010 | The renamed internal names. |
| SDK `tests/computer-screen-session.test.mjs` | app-sdks | Needs Update (add cases) | AC-001, AC-002 | `onPicture` and `focus()`. |
| SDK `tests/hosted-computer-screen.test.mjs` | app-sdks | Needs Update (add cases) | AC-005, AC-006 | Passing on `onPicture`/`focus`, and `openHostViewer()`. |
| SDK `tests/application-startup.type-test.ts`, `typed-backend-calls.type-test.ts` | app-sdks | Needs Update (add cases) | QR-001 | The new entry's types; the three internal methods stay off `showComputerScreen`'s result. |
| Other SDK tests | app-sdks | Still Valid | AC-010 | Same package; run with the suite. |
| Devkit tests | app-sdks | Still Valid | AC-010 | They pack applications with the SDK. |
| Sample application tests (brief-studio, computer-desk backend, socratic-math-teacher) | app-sdks | Still Valid | — | Backend or own-frontend logic only. |
| Contracts and backend SDK tests | app-sdks | Still Valid | — | Neither package changes; they ran anyway in IMP-02. |
| `application-computer-viewer-probe.mjs` (new) | app-pages | Add | AC-001 to AC-008 | Focus, keys, presses, Maximize and layout need a real browser. |
| `application-chat-message-box-probe.mjs` | app-pages | Still Valid, run | — | The chat's styles now go through the shared helper. |
| Other `app-pages` probes, server tests and web specs | app-pages | Still Valid, not run | — | Their product code is unchanged; the renamed startup method is covered by `application-startup.test.mjs` and, in a real host, by the phone cases. |
| `mobile-applications-986-cases.mjs` (MSP-986-1 to -11) | phone | Needs Update | AC-005, AC-006, AC-011 | It presses Computer Desk's removed buttons and reads its removed lines. |
| `phone/fixtures/application-sdk-0.7.1/` (MSP-986-9) | phone | Still Valid | AC-010 | An application built on the earlier SDK stays as it is. |
| Other phone cases and phone web specs | phone | Still Valid, not run | — | No web source changes; their pages do not show a computer. |
| Server `application-backend/*` integration tests | app-runtime (search hit) | Still Valid, not run | — | They import SDK source files this change does not edit. |
| `others` group | others | Still Valid | — | Run as a whole. |

- Selected to run: the IMP checks under Checks Run.

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `app-pages` | 83 → 84 | Still one feature | The new probe proves how the SDK's ready-made parts behave in a page; `TEST-CATALOG.md`'s Proves and Code lines now name the computer viewer. |
| `app-sdks` | 46 → 46 | Still one feature | One test renamed with its module, five extended: all tests of the SDK packages and sample applications. |
| `phone` | 108 → 108 | Still one feature | One case module follows Computer Desk's new controls; it still proves computers in an application on the phone. |

`pnpm check:test-catalog` passes (IMP-01).

## Checks Run

Environment for all: macOS 26.7.5 (arm64), Node 22.23.1, pnpm 10.28.2. Evidence files are in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Catalog, licensing, hygiene, module cycles | `ee8048cb1a` | Whole tree | — | `Pass` | `IMP-01-gates.log` | `new reciprocal folder pairs: 0` |
| IMP-02 | Fresh clone, `pnpm install --frozen-lockfile`, then the SDK release workflow's `verify` steps | `ee8048cb1a` | The four SDK packages, their build, tests, pack and install | QR-001, AC-010 | `Pass` | `IMP-02-fresh-clone-sdk-verify.log` | contracts 27, frontend `# pass 107`, backend 14, devkit 127, release 13; `=== STEP: DONE` |
| IMP-03 | `test:e2e:application-computer-viewer` (Chromium 145) | `ee8048cb1a` | The viewer and the screen code in a real browser | AC-001 to AC-008, QR-002 | `Pass` | `IMP-03-viewer-probe-chromium-result.txt`, `IMP-03-CV-*.png` | `Pass (chromium, 16/16 cases)`; CV-01 shows the screen chunk loaded only after mounting |
| IMP-04 | The same with `--browser=webkit` | `ee8048cb1a` | Same | AC-002, AC-004 | `Pass` | `IMP-04-viewer-probe-webkit-result.txt` | `Pass (webkit, 16/16 cases)` |
| IMP-05 | Break the viewer 8 ways, one at a time, and run IMP-03's probe | `49774da74d` (SDK source unchanged since) | The probe's cases | AC-002 to AC-007, QR-002 | `Pass` (each break caught) | `IMP-05-viewer-mutation-checks.txt` | 8 lines, each naming failing cases |
| IMP-06 | Computer Desk typecheck, test, build, validate; the two other sample apps' tests | `ee8048cb1a` | `applications/*` with the SDK | AC-011 | `Pass` | `IMP-06-computer-desk-and-samples.log` | `Package is valid`; 3, 1 and 28 tests passed |
| IMP-07 | Computer Desk's page rendered and operated at three widths | `ee8048cb1a` | `computer-desk` frontend, the viewer | AC-009 | `Pass` | `IMP-07-desk-rendered-measurements.txt`, `IMP-07-desk-*.png` | `browser errors: []`; `wide view: viewer [352, 16, 912, 558]` |
| IMP-08 | `test:e2e:application-chat-message-box` | `ee8048cb1a` and base `cd65def067` | The agent chat's style and sizing | — | `Fail`, the same on the base | `IMP-08-chat-message-box-head-and-base.log` | `6 of 97 cases failed`, identical lines on both (FU-004) |
| IMP-09 | The `others` group, layer by layer; its failures again on the base | `ee8048cb1a` and base `cd65def067` | Architecture, script and boundary tests | — | `Fail` in 3 checks, the same on the base | `IMP-09-others-base-comparison.log` | Branch: conversation-order 8 failed / 77 passed, native-input-history does not load, 1 server check of 185; same on the base (FU-002) |
| IMP-10 | `build:mobile-web`, then phone cases MSP-986-1 to -11 | the tree committed as `ee8048cb1a` | The phone bundle, a real node, Computer Desk, the viewer | AC-005, AC-006, AC-010, AC-011 | `Pass` | `IMP-10-phone-cases.log`, `IMP-10-MSP-986-*.png` | 11 `Pass` lines, `"unknownBrowserErrors": 0` |
| IMP-11 | Web and server `typecheck` | `ee8048cb1a` | All TypeScript | — | `Pass` | `IMP-11-typechecks.log` | `production errors: 0`; both test-file counts equal their baseline |

- Base merged this round: `No` (`origin/personal` was still `cd65def067` at the last fetch)
- Not run, and why:
  - A real computer, a real phone, the Android emulator and Studio's desktop app with a real application: API/E2E (R-001).
  - The desktop and server-Docker release builds: no build input of theirs changed in a way they compile; web product source imports nothing from the frontend SDK.
  - The branch's `verify` run on GitHub: nothing is pushed.
  - Server, web and library suites outside the groups above: no source of theirs changed.

In IMP-10, one test setup check needed a fix: it looked for the words `computer-viewer` in the page built with SDK 0.7.1, and esbuild's path comments carry the checkout's folder name, which holds them here. It now looks for the viewer's message names, which a current page holds and that page does not.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Computer Desk's page (desktop widths and phone); any application page that mounts the viewer
- References: `evidence/prototype/desktop.png` (approved), requirements' UI section, design-spec "Keys and presses"
- Existing design reviewed: the prototype, the Computers tab's bar as the design names it, the agent chat's styling approach, Computer Desk's page
- Surface used: the browser probe's fixture pages (TESTING.md), a one-off page of Computer Desk with a scripted computer, and the phone bundle with a real node
- States, layouts, viewports, interactions inspected: connecting, view, control, maximized in both, the four ends and Try again, themed, sandboxed frame, inside a modal dialog, tall window; 1280x800, 700x700, 390x780; keyboard, Escape, presses, Maximize
- Issues found and corrected: the uneven gaps at phone width (above). The wide layout matches the approved picture (panel 558 px watching, 514 px ended)
- Check IDs and remaining limits: IMP-03, IMP-04, IMP-07, IMP-10. Screen readers and touch on a real device were not tried

## Downstream Coverage Hints / Suggested Scenarios

- Studio on a real computer: Take over, type without clicking first, press Escape inside the computer, Give back; Maximize inside the real application frame. Reason: R-001; the sandboxed frame and a real desktop were only stood in for.
- A real phone: Take over and Maximize open AutoByteus's viewer; leaving it shows View only and Take over. Reason: the daily phone journey (UC-004, UC-005).
- Watch what Take over does with the clipboard in Studio and in a standalone application's browser. Reason: the read now happens at Take over.
- Remove the computer while it is watched, and open a fifth screen. Reason: the two ends users can actually cause (UC-006).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. Independent group pick and coverage investigation; real computer and real phone (R-001); the Android emulator when available (AC-005).
