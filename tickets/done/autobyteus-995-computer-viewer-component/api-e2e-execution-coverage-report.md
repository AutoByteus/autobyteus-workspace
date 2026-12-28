# API/E2E Execution Coverage Report: autobyteus-995

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, source review pass CRR-001
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-17 was added during the run (planned and reality-checked first): the plan had not covered control taken with
    AutoByteus's own Control button after Maximize.
  - API-10: the window was resized by viewport emulation over CDP; Electron offers no window-bounds call there.
  - API-12: the web frontend ran as `nuxt dev` with the settings `pnpm dev` uses, against the journey node (restarted
    with `AUTOBYTEUS_ALLOWED_ORIGINS`), in headless Google Chrome.
  - API-13: the first agent `destroy_computer` was refused (`COMPUTER_NOT_YOURS`): that computer belonged to an earlier
    agent run. It was repeated with a computer of the current run.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-995-computer-viewer-component/tickets/in-progress/autobyteus-995-computer-viewer-component/evidence`
  (harness and step scripts in `evidence/API-08-17-harness/`)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

Code is the same in every environment: code head `ee8048cb1a`; `86b79c181f` adds ticket documents, `3cefa401fd` adds
this round's two probe lines. Host: macOS 26.7.5 arm64, Node 22.23.1.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `86b79c181f` | macOS host | Playwright Chromium 145.0.7632.6, WebKit 26.0 | API-09 ran with the two probe lines before they were committed as `3cefa401fd` |
| ENV-2 | `86b79c181f` | macOS host | Isolated desktop built from the worktree, with a node window on the journey node | Journey node: the worktree's built server on loopback, the Computer Engine on a test engine VM, sample Computer Desk, agent runtime = scripted AGY CLI, real computers |
| ENV-3 | `86b79c181f` | macOS host | Headless Google Chrome 159, new profile; Studio web served by `nuxt dev` with the dev proxy | Same journey node setup, restarted with the frontend's origin allowed |
| ENV-4 | `86b79c181f`, `3cefa401fd` | Android 35 arm64, own headless Pixel 7 AVD | Debug APK and `build:mobile-web` pages from the worktree | Phone paired to the journey node through `10.0.2.2` |
| ENV-5 | `3cefa401fd` | macOS host | Fresh `git clone --no-local`, pnpm 10.28.2 | `env -i` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | Gates | Tree | IMP-01 | — | `Pass` | — | — | Reused: code unchanged since `ee8048cb1a` |
| API-02 | QR-001, AC-010; fresh start | SDK packages | IMP-02 | — | `Pass` | — | — | Reused: fresh clone of the code head; the SDK workflow's `verify` steps |
| API-03 | — | `others` | IMP-09 | — | `Fail` in 3 checks, the same on the base (FU-002) | — | — | Reused: not from this ticket, follow-up FU-002 |
| API-04 | — | Typechecks | IMP-11 | — | `Pass` | — | — | Reused; run again from a fresh clone in API-08 |
| API-05 | AC-011 | Sample applications | IMP-06 | — | `Pass` | — | — | Reused |
| API-06 | AC-005, AC-006, AC-010 | Phone bundle, real node | IMP-10 | — | `Pass` | — | — | Reused |
| API-07 | QR-001 | Published types | SDK declarations of base and head built in scratch; every public entry's exports and the declarations they reach compared | ENV-1 | `Pass` | `API-07-public-type-surface.txt` | `removed public entries or names: 0`; `differing: 0` for `.`, `./computer-screen`, `./agent-chat` | The file shows the comparison reporting a change when one is made |
| API-08 | Build input | Fresh clone | Hygiene and licensing checks, `pnpm install --frozen-lockfile`, both typechecks | ENV-5 | `Pass` | `API-08-fresh-clone-typechecks.txt` | `production errors: 0` in both; test files equal their baselines | — |
| API-09 | AC-001 to AC-008, QR-002 | Browser, scripted computer | `pnpm -C autobyteus-web test:e2e:application-computer-viewer --browser=chromium` and `--browser=webkit`, with the two added waits | ENV-1 | `Pass` | `API-09-viewer-probe-chromium.txt`, `API-09-viewer-probe-webkit.txt`, `API-09-CV-07-maximized-in-control.png` | `Result: Pass, 16/16 cases`; after Restore and after narrowing the canvas equals its stage | — |
| API-10 | AC-001 to AC-004, AC-008, AC-009 | Desktop app, real computer | Show; click and type in view; Take over; type without a click; Escape; Give back; Maximize, Take over, Escape, Give back, Restore; resize; Show another computer, also from control and twice without waiting | ENV-2 | `Pass` | `API-10-13-14-desktop-journeys.txt`, `API-10-desktop-1-view-only.png` … `-7-second-computer.png`, `API-10-15-node-stream-lines.txt` | Nothing reaches the computer in view; typed text and one Escape arrive in control; one viewer and one stream after each switch | — |
| API-11 | AC-002 (clipboard) | Desktop app frame and web frame | Clipboard permission state, console and dialogs at Take over; the console listener proven with a self-check line | ENV-2, ENV-3 | `Pass` | `API-11-clipboard-desktop.txt`, `API-12-web-studio-journey.txt` | `clipboard-read` `denied` in both; no clipboard line, no dialog | noVNC reads the clipboard only when read and write are both allowed, so in Studio it never does |
| API-12 | AC-001 to AC-004 | Web Studio in Chrome, real computer | Show; type in view; Take over; type without a click; Escape; Give back; Maximize; Escape | ENV-3 | `Pass` | `API-12-web-studio-journey.txt`, `API-12-web-1-view-only.png`, `-2-control.png`, `-3-maximized.png` | `"f": "web995"`, `"esc": 1`; Studio stays on the application page | — |
| API-13 | AC-007 (removed) | Desktop app, real node | Page's **Remove** while watching in view; agent `destroy_computer` while maximized and in control | ENV-2 | `Pass` | `API-10-13-14-desktop-journeys.txt`, `API-13-desktop-1-removed-in-view.png`, `-2-before-agent-destroys.png`, `-3-removed-while-controlling.png` | `This computer was removed`, `retry: false`, `bar: false`, `maximized: false`, no open stream | — |
| API-14 | AC-007 (too many screens) | Desktop app, real node limit | Four other screens held open; Show; Try again while still full; close one; Try again | ENV-2 | `Pass` | `API-10-13-14-desktop-journeys.txt`, `API-14-desktop-1-too-many-screens.png`, `-2-after-try-again.png` | `Too many screens are open. Close one first.` with Try again; then the picture, and Take over works | noVNC logs `Failed when connecting … 4429` to the console for each refusal; the user sees the viewer's text only |
| API-15 | AC-005, AC-006, AC-007 | Android app, real computers | Show; Take over, tap, type, leave; Maximize, tap, leave; tap the picture; destroy while watched in the page; destroy while watched in AutoByteus's viewer; Try again | ENV-4 | `Pass` | `API-15-android-journeys.txt`, `API-15-android-00-paired.png` … `-08-after-try-again.png` | The `MARK ok` lines; `phone995` on the computer | Removed while AutoByteus's viewer showed it, the page says `This computer can't be shown` with Try again, which repeats it. The design's Risks section states this; see Residual risks |
| API-16 | AC-011 | Source and guide | Search of Computer Desk's page for the viewer's texts and mode calls; order of the two entries in the guide | ENV-1 | `Pass` | `API-16-computer-desk-source-and-guide.txt` | Only two comment lines match; the guide's viewer (line 941) comes before the bare screen (line 965) | — |
| API-17 | AC-005, AC-006 | Android app, real computer | Maximize; **Control** in AutoByteus's viewer; tap, type; leave | ENV-4 | `Pass` | `API-17-android-control-inside-viewer.txt`, `API-17-android-09-control-inside-host-viewer.png`, `-10-back-after-control-inside-viewer.png` | `"typed":"inviewer"`; afterwards `control has ended: one view stream and no control stream` | As the design says, the page behind still reads View only while that viewer has control |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-09, API-10, API-12, API-15 | `Proven` | — |
| AC-002 | Yes | API-09, API-10, API-11, API-12 | `Proven` | — |
| AC-003 | Yes | API-09 (CV-04, by the button and by the application), API-10, API-12 | `Proven` | — |
| AC-004 | Yes | API-09, API-10, API-12 | `Proven` | — |
| AC-005 | Yes | API-15, API-17, API-06, API-09 (CV-15, CV-16: older AutoByteus) | `Proven` | — |
| AC-006 | Yes | API-15, API-06, API-09 (CV-16) | `Proven` | — |
| AC-007 | Yes | API-09 (CV-08, CV-09, includes connection failed), API-13, API-14, API-15 | `Proven` | One path reads differently, as designed: see Residual risks |
| AC-008 | Yes | API-09 (CV-10, also while connecting), API-10 | `Proven` | — |
| AC-009 | No | API-09 (CV-14), API-10, API-13, API-14: screenshots compared with `evidence/prototype/desktop.png` | `Proven` | — |
| AC-010 | Yes | API-02, API-06 (MSP-986-9), API-07 | `Proven` | — |
| AC-011 | No | API-05, API-16 | `Proven` | — |
| QR-001 | Yes | API-07 | `Proven` | — |
| QR-002 | No | API-09 (CV-01) | `Proven` | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 97% | Every criterion above | One phone path reads "can't be shown" | A design change, if wanted |
| Changed-boundary execution directness | 80% | 97% | API-10, API-12 to API-15, API-17 | — | — |
| Cross-boundary integration realism and mock gap | 65% | 95% | Real node, engine, computers and apps | Scripted agent runtime (not under test) | — |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | ENV-2 to ENV-5 | Web on the dev server; emulator, not a physical phone | A released build on a physical phone |
| Failure, edge-case, lifecycle, and recovery evidence | 88% | 95% | API-09, API-13 to API-15 | A dropped connection was scripted only (CV-08) | — |
| User-surface, browser, and desktop-shell confidence | 65% | 95% | Desktop, Chrome, Android | iPhone app, Safari and Firefox Studio not run (WebKit probe covers the viewer); desktop resize emulated | Run on those |
| Durable regression coverage quality and relevance | 95% | 95% | SDK tests, viewer probe, phone cases | The durable cases use a scripted computer by design | — |

- Overall post-repository confidence: 78%
- Overall final confidence: 95%
- Calculation method: simple average
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  1. Phone: a computer removed while AutoByteus's viewer shows it reads "This computer can't be shown" on the page
     afterwards, with a Try again that cannot help (AutoByteus's viewer itself says "The computer disconnected"). The
     design states it; AC-007's wording for removal is "This computer was removed".
  2. Phone: control taken with AutoByteus's own Control button is not reported to the page, so an application's
     `giveBack()` does not end it; it ends when the user leaves that viewer (design Risks; API-17 confirms the leaving).
  3. No physical phone, iPhone app, Safari or Firefox Studio run.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation`, `Browser`, Android emulator
- Confidence gap it addresses: a real computer's picture and input, Studio's real application frame, the clipboard
  permission there, the node's removal and stream limit, and the phone app's own viewer.
- Browser validation needed, and why: yes; the change is what the user sees and does in a page.

## Desktop Application Validation

- Approach executed: an isolated desktop built from the worktree, with a window on a test-owned node that holds the
  Computer Engine.
- Cases: web-equivalent API-10, API-13, API-14; shell-specific API-11 (the frame's clipboard permission).
- Effect on any already-running desktop application: `None` (own instance, data folder and ports).
- Not directly proven: an operating-system window resize (viewport emulated); negligible.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
  (`showComputerScreen` stays as the published contract, AC-010)
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: not applicable

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/app-pages/application-computer-viewer-probe.mjs` (CV-05, CV-13; commit `3cefa401fd`) | `Updated`: waits for the picture to fit after Restore and after narrowing | API-09 | — |

- Added, updated or moved paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: nothing removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime | Scripted AGY CLI fixture | No provider key needed; the model is not under test | None for the viewer |
| Computer Engine install | The real engine package from a test-signed catalog, on a test engine VM | The user's engine must not be touched | Negligible |
| A computer in API-09 and the phone cases | Stand-in screen server | Deterministic ends and key records | Covered by real computers in API-10 to API-17 |
| Other open screens (API-14) | Four WebSockets held by the harness | Stands for the Computers tab and other windows; the node counts them alike | Negligible |
| Phone | Android emulator | AC-005 names it | No physical device |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated desktop `iso-52404-8d1a` and its data root | Yes | `isolated-app stop` | Stopped, data root removed |
| Journey node (three starts), its temporary test file in the server's `tests/` | Yes | `/quit`; the start script removes the file | Stopped, file gone |
| Test engine VM (two) | Yes | SIGTERM with `--remove`; the first stop was cut short, so `/tmp/a995s` was removed by name | No VM process, folder gone |
| Web dev server, headless Chrome, step drivers | Yes | Stopped | Stopped |
| Android emulator and AVD `a995` (twice) | Yes | `emu kill`, `avdmanager delete` | Deleted; Gradle ran with `--no-daemon` |
| Desktop build outputs, SDK `dist/` folders, Android build folders | Yes | Deleted by name | Gone. Build folders that existed before the run stay |
| Scratch `/private/tmp/a995-api` | Yes | Deleted after the evidence was committed | Gone |
| Other isolated instances, the user's AutoByteus | No | Not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: see the handoff (proportional test-code review)
- Notes: CR-001 (two outdated comments, `Low`) is still open with code review; this round did not test comments.
  Follow-ups FU-001 to FU-004 in `follow-ups.md` are unchanged; FU-001 must be settled before publishing.
