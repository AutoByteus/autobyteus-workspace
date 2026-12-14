# API/E2E Execution Coverage Report — autobyteus-840, round 2 (parts 2, 3 and 4)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2, code review pass CRR-001 on parts 2–4 (IR-005)
- Prior round reviewed: 1 (part 1, API-REV-001, Pass 95.7%; delivered)
- Base merged since the prior round: the ticket branch, no. The build under test is the ticket head merged with `origin/personal` `76002e753d` (memory files of `autobyteus-ts`, one packaging doc, version 1.5.17-beta.3; none meets this ticket's code)
- Deviations from the plan: API-840-15 added (the founder pressed "Restart now" on the released beta.3); API-840-12 run for both install kinds
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups/tickets/in-progress/autobyteus-840-windows-follow-ups/evidence`

## Routing Classification

- Task size: Medium
- Architectural risk: High
- Input route: Reviewed
- Successful-output route: Code Reviewer (proportional test-code review)
- Proportional test-code review decision: Requested by route. API/E2E added, changed or removed **no** durable test

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `51c036ad56` (`47bc6d250f` + base) | GitHub runners | Desktop Release `49274491169`, Server Docker Release `49274497012` (`build_only`) | temporary branch `e2e/840-parts-2-4-build`; nothing published |
| ENV-2 | same, installer from ENV-1 | founder's PC, Windows 11 Home 10.0.22631 x64 | released 1.5.17-beta.3 (set up fresh today), then the build's installer | Your AutoByteus on D:, mirrored networking unless said; test data: one agent, one chat, a stand-in model provider, one shared folder, a marker file in `vncuser`'s home |
| ENV-3 | same | inside Your AutoByteus on that PC | node 22.23.5, bash 5.2.21, coreutils 9.4 | user `nobody`, `/tmp` only |

The build and the released beta.3 carry the same version number. The build is told apart by `resources\wsl-layer.tar` and the file time of `AutoByteus.exe` (12:33:38; released 11:23:24).

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-840-07 | UC-2, 3 / AC-6, AC-10 | fresh runners | `pnpm release:test --ref e2e/840-parts-2-4-build` | ENV-1 | Pass | `API-840-07-build-runs.log` | `LAYER installed 76c7a5d9… restart` in the image build; `Chromium opened the sign-in page; fixture listener closed.`; every build job `success` | the installer's first run on real Linux as root |
| API-840-08 | AC-6 | Server Docker image | `gh workflow run release-server-docker.yml -f build_only=true` | ENV-1 | Pass | same file | `Server Docker Release … success` | |
| API-840-09 | UC-2 / AC-10 | the built installer's bytes | `7za` unpack of the installer; `install-wsl-layer.sh --id` on its layer and on the checkout's | Mac | Pass | `API-840-09-layer-in-installer.log` | both ids `76c7a5d9…25484d2`; `no difference`; `CR bytes … 0` | the archive's mark equals the checkout's id by `check-archive.sh` (API-840-07) |
| API-840-10 | UC-2, 3 / AC-7, AC-8 | real `wsl.exe`, root, the user's Linux | beta.3 setup with data; snapshot; update; first start; snapshot; two more starts | ENV-2 | Pass | `API-840-10-layer-on-existing-setup.log` | `layer mark: none` → `76c7a5d9…`; `Linux layer installed`, then `unchanged` twice; four `match` files; no `leftover` line | 26 of 27 data files byte-identical; the 27th, `restart-resume/running-runs.json`, is the server's own running-runs list |
| API-840-11 | UC-2 / AC-4 | real X server and desktop | before: second start of the fresh beta.3 setup. After: 3 starts mirrored (one after `wsl --shutdown`), 1 in NAT | ENV-2 | Pass | `API-840-11-before-baseline.log`, `API-840-11-after-update.log`, `API-840-11-desktop-after-update.png` | before `xfce4-panel 134 s` with `xrdb` waiting on `127.0.0.1:6099`; after 1, 1, 2 s; NAT 1 s; picture shows the desktop and the kept chat | `.wslconfig` set aside for the NAT start and restored (same hash) |
| API-840-12 | UC-4 / AC-11 | real NSIS installer, Windows' permission prompt | installer started as beta.3's updater starts it (`--updated --force-run`, user session, not elevated), app closed: per-user, all users with Yes, all users with No; also started by hand | ENV-2 | Pass | `API-840-12-silent-update-per-user.log`, `API-840-12-silent-update-all-users.log`, `API-840-12-declined-prompt.log`, `API-840-12-by-hand-shows-pages.jpg` | per-user: no window, back in 17 s; Yes: prompt 13:16:40, back 13:17:00, `6 AutoByteus processes: normal`; No: `task result: 1223`, exe unchanged; by hand: "Choose Installation Options" | after **No**, AutoByteus stays closed until opened (design part 4; FU-840-04) |
| API-840-13 | AC-5, 6, 9, 12 | suites and gates | Reused `IMP-16`, `-18`, `-23`, `-24`, `-25` | — | Pass | implementation's `evidence/` | `# pass 50`; `282 passed`, `99 passed` | only ticket documents changed since `bbc6d242a3`; `git diff` shows no file under `docker/` outside `wsl/` |
| API-840-14 | AC-5, 8, 9 | real bash and GNU tools | `node --test tests/*.test.mjs` in a copy of `docker/wsl` | ENV-3 | Pass | `API-840-14-wsl-tests-on-linux.log` | `tests 50`, `pass 50`, `fail 0` | a first run failed one file because my copy left out `check-listeners.mjs` |
| API-840-15 | UC-1 / AC-1 (part 1) | released beta.3, the real button | WSL turned off; the founder installed beta.3 and pressed "Restart now" | ENV-2 | Pass | `API-840-15-restart-now-released-beta3.log`, `API-840-15-restart-now-screen.png` | `12:47:29 1074 … shutdown.exe … restart`; reopened by itself 12:48:51 | closes API-REV-001's residual "button not pressed on a build with the fix" |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-4 | Yes | API-840-11 | Proven | — |
| AC-5 | No | API-840-13, API-840-14 | Proven | — |
| AC-6 | Yes | API-840-07, -08, -13 | Proven | — |
| AC-7 | Yes | API-840-10 | Proven | on a setup made from beta.3's archive (not beta.2's) |
| AC-8 | Yes | API-840-10, -14 | Proven | — |
| AC-9 | Yes | API-840-13, -14 | Proven (by tests, the method the criterion names) | — |
| AC-10 | Yes | API-840-09, -07 | Proven | on build-only artifacts of the release workflow |
| AC-11 | Yes | API-840-12 | Proven, except the clause "the in-place server update follows" | that needs a different version number. The code is unchanged and was seen working on this PC today (beta.2 → beta.3, FU-792-11 step 5) |
| AC-12 | Yes | API-840-13, -07 | Proven | — |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 96% | 09–12, 14 | the server-update clause of AC-11 | first update to the next beta |
| Changed-boundary execution directness | 60% | 95% | 10–12 on the real PC | the updater's launch reproduced with its arguments, not through the release feed | next beta |
| Cross-boundary integration realism and mock gap | 60% | 95% | installer → `wsl.exe` → root installer → desktop, unmocked | the new app's own `quitAndInstall(true, true)` not exercised on Windows | the update after next |
| Environment, configuration, identity, and fixture fidelity | 50% | 95% | the founder's PC, per-user and all users, mirrored and NAT | one PC; data made today; no beta.2-made setup | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | No at the prompt, cold start, 14 | a failed layer update not induced on Windows (tests only) | — |
| User-surface and desktop-shell confidence | 60% | 96% | screen watched during updates, desktop picture, by-hand pages | the app's own restart timing into the installer | next beta |
| Durable regression coverage quality and relevance | 90% | 90% | focused tests; `check-archive.sh` runs in every release | no script or workflow runs the WSL image's tests (FU-840-03) | wire them in |

- Overall post-repository confidence: 65.7%
- Overall final confidence: **94.6%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: Yes, except the clause noted under AC-11 (reused)
- Any final applicable category below 90%: No
- Default 95% target met: No (0.4 short). The gap is durable coverage (FU-840-03, outside this ticket) and what only a published next version can show; no further surface in this ticket closes either
- Confidence-limiting residual risks: those two

## Broader Validation Decision

- Decision: Required
- Execution mode: build-only release runs; Project Desktop Validation and Lifecycle on the real Windows PC
- Gap addressed: nothing had run on WSL or Windows
- Browser validation needed: No

## Desktop Application Validation

- Approach executed: the `build-windows` artifact on the founder's PC; no local Mac build
- Web-equivalent: none changed. Shell-specific and lifecycle: 09–12, 15
- Effect on a running application: the founder's freshly set up app on the PC, with his knowledge; closed and reopened several times. None on the Mac
- Not directly proven: see AC-11 and the Scorecard

## Persisted-Data Transition Checks

- Decision: Directly Usable — No Migration. Result: API-840-10, data byte-identical through the layer update

## Compatibility / Legacy Scope Check

- Backward compatibility in scope: No
- Compatibility-only behavior observed: No
- Durable coverage for compatibility-only behavior: No

## Durable Coverage Changed In The Codebase

- Added, updated, or removed by API/E2E this round: No

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Update feed and download (12) | installer copied to the PC and started with beta.3's arguments | a build-only artifact is in no feed | see AC-11 |
| Model provider (10) | a stand-in server inside the Linux, fixed reply | no personal key | none for this change |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| PC: `D:\autobyteus-test\clean792`, tasks `ab-clean792-*`, `ab-840-*` | Yes | removed | gone |
| PC: test agent, chat, stand-in provider, shared folder, marker file | Yes | removed | gone; Daily Assistant untouched |
| PC: `.wslconfig` (NAT start) | changed for one start | restored | same hash |
| PC: app | — | left as released beta.3, all users, `D:\Program Files\AutoByteus` | **Your AutoByteus keeps the build's layer** (black screen stays fixed; a later release brings it to its own) |
| PC: one reinstall landed in `D:\Program` (my `/D=` path was cut at the space) | Yes | silent uninstall (keeps data), empty folder removed, reinstalled | gone |
| Remote branch `e2e/840-parts-2-4-build`, worktree `/private/tmp/ab840-build`, unpacked installer on the Mac | Yes | deleted after this report | see revision record |

## Latest Authoritative Result

- Result: **Pass**
- Criteria not proven, user-only, or accepted risk: the server-update clause of AC-11 (not exercisable before the next published beta)
- Evidence decisions requested: None
- Next recipient: `/code_reviewer`
- Notes: code review's CR-1 (a comment in `layer/desktop-programs.mjs`) is still open; changing it changes the layer id, which the next build carries by itself. Delivery: the first update to the next published beta should show the server update following (AC-11).
