# API/E2E Coverage Investigation: autobyteus-878 (fast downloads in mainland China)

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004, Approved; decision rows to DEC-007)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-005)
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: `evidence-decision-dec-006.md`, `evidence-decision-dec-007.md`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-004, Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: code review Pass (CRR-003) of IR-002 (DEC-008, the mirror's new address); task_size `Medium`, architectural_risk `High`
- Prior Investigation Reviewed: round 1 (this file)
- Latest Authoritative Investigation: this file
- Commits under test: round 1: workspace `11b3663f9b` (code equals reviewed `40610b444f`), website `80c9c444ff`; round 2: workspace `8144a5b016`, website `21168c4`

## Current Requirement And Design Basis

- A visitor in mainland China who presses Download gets the file from our own server when it holds exactly that file, otherwise from GitHub (AC-001, AC-002). Everybody else gets GitHub (AC-003).
- The Windows app downloads its Linux system from the faster of GitHub and the mirror, but only where our website says mainland China; it asks before every connection to the mirror (AC-007, AC-018).
- **REQ-009 (the user: "extremely important"): outside mainland China, or without a clear yes, neither the app nor a visitor's browser contacts the mirror, not even by a name lookup** (AC-016, AC-017).
- A broken or silent download goes on at the same byte; after 2 minutes awake without a byte it says so, and Try again or a restart goes on where it stopped, on the same drive (AC-008, AC-009, AC-013). Wrong bytes are refused and loaded again (AC-010).
- The server copies the newest three complete stable releases, never offers a damaged or replaced file, and changes nothing else on the server (AC-004 to AC-006, AC-012, AC-014, AC-015).
- DEC-006: AC-011, AC-012, AC-015, the real-server part of AC-004 and the website's 3 s limit against the real mirror are proven by delivery on the real server, before the merge. Not part of this round.
- DEC-007: the Windows checks run on GitHub's Windows machines in this round. `autobyteus-windows` stays off limits. Accepted unverified for the merge only what such a machine cannot do: importing into WSL, and real sleep. Not accepted: a missing AC-016 record or a failing Windows file test.

### Round 2: what changed and what still holds

- The mirror's address is `https://www.niuzhirui.tech/` (DEC-008, C-1, C-2). That name already leads to the real server, which answers it from the bare domain's site: 410 over http, the https handshake refused. `download.niuzhirui.tech` did not resolve at all. **No test of this round may reach the real server.**
- Ticket changes: website default `DOWNLOAD_MIRROR_URL` and its test (`21168c4`), text (`3aceee4`); workspace nginx site file renamed with the name inside, `RELEASE.md`, `GLOSSARY.md`, one app document
- Unchanged, checked by an empty diff from `11b3663f9b`: `autobyteus-web/electron/windows`, the mirror script, its service, timer and tests
- Base merged by delivery (`2726336911`). Its rerun plan (`release-deployment-report.md`): the cheap gates only; no test of this ticket exercises an incoming file and no incoming test exercises a ticket file

| Earlier Result | Round 2 Decision | Reason |
| --- | --- | --- |
| REU-01, REU-03 | Stands | code and tests they exercise are unchanged |
| REU-02 (website suites at `80c9c444ff`) | Replaced by WEB-01 | server code and a test changed |
| REU-04 (IMP-06 rehearsal) | Replaced by REU-05 | the guide and the site file changed |
| BLD-01, PROBE-01 | Stand | the ticket's app code is unchanged |
| WIN-01 | Stands | nothing under `electron/windows` changed, merge included |
| WIN-02 (installed app) | Stands for download, resume, drive, import and the network record | the download code is byte for byte the same and holds no address. The merge brought autobyteus-1037's change to `windowsServerManager.ts` and the setup screen, which is reached when a server update is refused, not on a first start. The installed app of the merged tree was not run |
| SCAN-01 | Stands, extended by SCAN-02 | the installer's ticket code is unchanged |
| CHN-01 | Replaced by CHN-02 | it ran with the old site file and the website's old default |

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 (China visitor), UC-002 (visitor elsewhere), UC-003 (first start), UC-004 (break and resume), UC-005 (the server copies releases)
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): the three deployables used together as they would be after release (CHN-01)
- Scenarios that fit no listed use case: None
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): C-02 of the design review (a VPN switched on within the race of at most 8 s while the connections survive)

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | design DS-001, DS-006 | Redirect to the mirror proven against a real web server with the shipped site file |
| UC-002 | Passing through | DS-001 | A browser outside China shows no contact with the mirror |
| UC-003 | Changed | DS-002, DS-006 | Installed app on Windows; real network record |
| UC-004 | Changed | DS-003 | Real outage, restart and damaged byte on Windows' file system |
| UC-005 | New | DS-004, DS-005 | Script tests (reused) and one real run behind real nginx |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | website `DownloadMirror`, `mirrorFor`; `mirror_releases.py` | unit, built and script tests | The check against a real web server's `HEAD` answer | three parts together |
| API / transport / contract | Yes | C-1 (file layout on the mirror), C-2 (`/rest/download-mirror`) | built tests, app tests with local servers | Script, nginx, website and app never ran together | three parts together |
| Frontend component / state | No | Setup screens unchanged | existing | — | — |
| Browser integration / user journey | Yes | the redirect a browser follows | built tests (HTTP client) | A real browser's lookups and connections | browser with network log |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | Yes | `releaseFiles.ts`, `wslArchive.ts`, `windowsSetup.ts` in the main process | `electron/windows` tests on macOS | Windows file handles; the packaged app's real network traffic | GitHub Windows runner |
| Process / lifecycle | Yes | close and restart; break; sleep | tests with a jumping clock | Real quit and restart on Windows; sleep | GitHub Windows runner (no sleep) |
| Persisted-data transition | Yes (no migration) | an unfinished download on a PC | `windowsStorage.spec.ts` | Windows file system | same |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | GitHub releases, nginx, certbot | IMP-06 rehearsal, IMP-07 | The real server (delivery, DEC-006) | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `autobyteus-worktrees/autobyteus-878-china-downloads`; website `autobyteus-com-workspace-worktrees/china-downloads`
- Project type and runtime stack: Electron 42 desktop app (Vitest), Nuxt website (Vitest, built tests), Python 3 standard-library script, nginx
- Project testing guideline path(s): `TESTING.md` and `TEST-CATALOG.md` in both repositories
- Conflicting, missing, or unclear project instructions: `RELEASE.md` allows a build-only release run "for a change a Mac cannot reproduce"; used here on DEC-007
- Changed build-input paths: `scripts/**` only (IMP-09 ran the fresh macOS build at `d90d7f3fdd`; no build input changed since). All five desktop targets are also built from the ticket commit (BLD-01)
- Required environment variables or secrets available: N/A (no case needs a secret)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| workspace `TESTING.md` | layers and rules | `pnpm -C autobyteus-web test:electron`; one heavy run at a time |
| workspace `RELEASE.md` | build-only run, mirror guide | `pnpm release:test --ref <branch>`; publishes nothing |
| website `TESTING.md` | layers and rules | never `/rest/download/…` on autobyteus.com, never a simulated client address to production; a browser run that clicks Download intercepts `github.com` |
| website `Dockerfile` | the production image | used unchanged for the website in CHN-01 |
| `download.niuzhirui.tech.conf` | the nginx site | used unchanged in CHN-01 |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Build-only desktop release | ticket branch | `pnpm release:test --ref codex/autobyteus-878-china-downloads` | GitHub runners | run status | nothing to stop; artifacts expire |
| Windows check | throwaway branch `codex/autobyteus-878-windows-check` | push starts `ab878-windows-check.yml` | `windows-2025`, read-only token | run status | save evidence, delete that branch and its runs |
| Mirror server | Docker network of my own | Ubuntu 24.04, `nginx`, shipped site file, self-signed certificate, `mirror_releases.py` against a GitHub stand-in | container named `ab878-*` | `curl` 200 | `docker rm` by name |
| Website | same network | image built from the website's `Dockerfile` | default mirror address (no `DOWNLOAD_MIRROR_URL`) | `/api/health` | `docker rm`, `docker rmi` by name |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Releases for the mirror | local GitHub stand-in serving small files with their SHA-256 | no production request | containers removed |
| Client places | `X-Real-IP` from a proxy address the local website trusts | local website only | — |
| Real release files | published `v1.5.22-beta.9` on GitHub (read only) | used by the installed app on the runner | runner is discarded |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec and implementation-handoff references: "Persisted Data / State Transition Decision"; "Persisted Data Transition Check"
- Representative existing-data setup and required behavior: a partly downloaded `autobyteus-wsl-<version>-x64.tar.gz`; the app goes on inside it and cuts only bytes proven wrong
- Evidence planned: `windowsStorage.spec.ts` on Windows (WIN-01); the installed app's restart on a real partial file (WIN-02)
- Migration-specific completion/recovery scenarios: N/A
- Upstream ambiguity or reroute required: None

## Independent Group Pick

Written from the requirements (SR-004), the design spec, both repositories' `TESTING.md` and `TEST-CATALOG.md`, before the implementation handoff or the code review report was opened (2026-12-30).

Workspace repository:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `desktop-shell` | The Windows setup and the download of its Linux system (`autobyteus-web/electron/windows/`) change | #3: the old behavior "a transport error cuts the current part" is removed; `releases`, `WslArchive.get` and the `request` argument are removed |
| `build-release` | New `scripts/release/download-mirror/` with its service, timer, nginx file and `scripts/tests/test_download_mirror.py` | — |
| `others` | Every ticket | always |

Not picked: `updates` (app updates stay on GitHub, out of scope), `server-lifecycle`, `app-runtime` and all server and web-renderer groups (no server, web page or GraphQL file changes).

Website repository (`autobyteus-com-workspace`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `downloads` | The redirect choice, the new mirror check and the new route `/rest/download-mirror` | #10: the redirect no longer always goes to GitHub |
| `site` | A new route | #9: a route or address |
| `others` | Every ticket | always |

Not picked: `site-language` (the mainland address list and its lookup are reused unchanged; #15 names changes to them), homepage, article, admin, apps-page and migration groups. The website's own rule also runs `yarn typecheck`, `yarn test`, `yarn build` and `yarn test:built` whole on every change, which covers them outside the browser layer; no picked group has a browser folder.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `desktop-shell` | Both | Reused suite (REU-01); its Windows tests again on Windows (WIN-01); installed app (WIN-02) |
| `build-release` | Both | Reused script tests and guide rehearsal (REU-03, REU-04); real run behind nginx (CHN-01); five targets built (BLD-01) |
| `others` | Both | Reused (REU-01) |
| website `downloads` | Both | Reused (REU-02); real browser, web server and app together (CHN-01) |
| website `site` | API/E2E only | Its tests are part of the whole website run already recorded (REU-02); no browser folder, no change of its own |

### Round 2 pick

Written from the requirements (SR-008: DEC-008, DEC-009), the design (SR-007), both catalogs and the code diff since round 1, before the implementation handoff, the code review report or delivery's report of this round were opened (2026-12-30).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| website `downloads` | The mirror's default address changes, and a test asserts it | #10: a default replaced |
| website `others` | Every ticket | always |
| workspace `build-release` | The nginx site file under `scripts/release/` is renamed with the new name inside. No test reads it | — |
| workspace `others` | Every ticket; `RELEASE.md`, `GLOSSARY.md` and one app document change | always |
| workspace `desktop-shell` | Not changed by the ticket since round 1. The merge of `personal` brought another ticket's Windows server-start changes into the group | the merge's rerun plan decides |

Not picked: website `site` (#9 is about the site's own routes and addresses; none changes).

### Group Evaluation

Judged from each group's folder, catalog entry and files after the cases ran. The plan's answers (implementation handoff, "Group Evaluation") are the same, so nothing is to settle and no group is changed.

| Group | Tests This Ticket Adds Or Changes | Still One Feature? | Reason | Plan's Answer |
| --- | --- | --- | --- | --- |
| `desktop-shell` | `releaseFiles.spec.ts` (new), `windowsSetup.spec.ts`, `windowsStorage.spec.ts` | Yes | The group is the desktop app's shell; its Windows folder is the app's own AutoByteus in WSL, and the new file is the download step of that first start. Its "Proves" line says so | Still one feature |
| `build-release` | `scripts/tests/test_download_mirror.py` (new) | Yes | It tests a release script under `scripts/`, this group's code; the "Proves" line names the mirror | Still one feature |
| website `downloads` | `download-mirror.test.ts` (new), `download-service.test.ts`, `downloads.test.ts` | Yes | All three are about where a download is sent or told to come from | Still one feature |

No test was moved. The moved-test run and the catalog check are therefore not owed; the catalog check itself is in IMP-08.

Round 2, judged after the cases ran: the only test changed since round 1 is `download-mirror.test.ts` (its default-address case) in website `downloads`. The group is still one feature, as the plan of IR-002 also says. No workspace test changed.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/electron/windows/__tests__/desktop-shell/releaseFiles.spec.ts` (new) | who may use the mirror, faster source, same byte, two minutes, sleep, wrong bytes | AC-007 to 010, 013, 016 to 018 | Still Valid | read whole | run on Windows (WIN-01) |
| `…/windowsStorage.spec.ts` (updated) | resume inside a part, cut only proven wrong bytes | AC-008, 010 | Still Valid | diff read | run on Windows |
| `…/windowsSetup.spec.ts` (updated) | drive that holds the download, space for what is missing | AC-009 | Still Valid | diff read | run on Windows |
| `scripts/tests/test_download_mirror.py` (new) | complete releases, newest three, replaced files, failures | AC-004 to 006, 014 | Still Valid | case list read | reused |
| website `tests/server/downloads/download-mirror.test.ts` (new) | the `HEAD` check, limit, memory | AC-001, 002 | Still Valid | case list read | reused |
| website `tests/built/downloads/downloads.test.ts` (updated) | redirects and the C-2 answers on the built site | AC-001 to 003 | Still Valid | diff read | reused |
| website `tests/server/downloads/download-service.test.ts` (updated) | the redirect's choice between GitHub and the mirror | AC-001 to 003 | Still Valid | changed file of the branch, part of IMP-03 | reused |

No stale test found: the removed behaviors' assertions were rewritten in `windowsStorage.spec.ts` and `windowsSetup.spec.ts`.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-003, UC-004; AC-007 to 010, 013, 016 to 018 | No user sequence | app tests, typecheck | Reused | IMP-01, IMP-02, IMP-11 (753 tests, typecheck) | since `902f3b7670` only `RELEASE.md` and the ticket folder changed |
| REU-02 | UC-001, UC-002; AC-001 to 003 | No user sequence | website tests | Reused | IMP-03 (345 unit, 151 built) | same commit `80c9c444ff` |
| REU-03 | UC-005; AC-004 to 006, 014 | No user sequence | script tests, Python 3.9 and 3.12 | Reused | IMP-05 | script unchanged since |
| REU-04 | UC-005; AC-015 rehearsal, REQ-008 rehearsal | No user sequence | install guide in a container | Reused | IMP-06 | guide unchanged since `d90d7f3fdd` except as the handoff records; real server is delivery's (DEC-006) |
| BLD-01 | UC-003 | No user sequence | Windows, Linux x64 and arm64, and the Linux system archive on fresh runners | Existing Test | build-only Desktop Release, run 52733338964 | DEC-007 |
| BLD-02 | UC-003 | No user sequence | the two macOS targets on fresh runners | Existing Test | the same run | DEC-007; split from BLD-01 when GitHub gave the macOS jobs no runner |
| SCAN-01 | UC-002; AC-016 | No user sequence | the shipped code | Temporary Probe | search the Windows installer's `app.asar` and the website's client bundle for the mirror's address | a one-time scan; the behavior has durable tests |
| WIN-01 | UC-003, UC-004; AC-008 to 010, 013, 016 to 018 | No user sequence | `electron/windows` tests on Windows | Existing Test | `pnpm test:electron --run windows/__tests__` on `windows-2025` | Windows file handles differ |
| WIN-02 | UC-003, UC-004; AC-008, 009, 010, 016, 017 | Passed | installed app on Windows with a network and name-lookup record | Journey | install the build-only installer; first start; app's network away 45 s; away over 2 min; close; damage one byte; start; Try again; import | temporary: needs a Windows runner and GitHub's release files |
| CHN-01 | UC-001, UC-002, UC-003, UC-005; AC-001, 002, 003, 004, 007, 016, 018 | Passed | script → nginx (shipped site file) → website image (default address) → browser and app download code | Journey | Docker network in which `download.niuzhirui.tech` is my nginx; browser with a network log | the only case that joins the three parts; too heavy to keep as a test |

| PROBE-01 | UC-003 | No user sequence | the app's reduced environment for PowerShell | Temporary Probe | on a fresh runner, time the app's kind of call three times, and once with the full environment | added during WIN-02: its first check failed after 31 s, before any download; tells whether this change causes it |

| REU-05 | UC-005; AC-015 and REQ-008 rehearsal | No user sequence | the guide's blocks with the new name, in a container | Reused | IMP-14 (`c660b66e87`) | site file and guide unchanged since |
| WEB-01 | UC-001, UC-002; AC-001 to 003 | No user sequence | website, every-change layers whole | Existing Test | `yarn typecheck`, `yarn test`, `yarn build`, `yarn test:built` at `21168c4`, in a container with no network | `TESTING.md` "What Runs"; IMP-13 ran the download tests only |
| CHN-02 | UC-001, UC-002, UC-003, UC-005; AC-001, 002, 003, 007, 016, 018 | Passed | CHN-01 again under the new name, with the new site file, beside a bare domain's site and another first site | Journey | a private engine; an internal Docker network in which `www.niuzhirui.tech` is my nginx | the join changed |
| CHN-03 | UC-001, UC-003; AC-002, 007 | Passed | the mirror removed (the bare domain answers `www` again) and switched off (the first site answers `www`) | Journey | same harness; a China visitor and an app in China in each state | new with this address: the name now resolves to a live server |
| SCAN-02 | UC-002; AC-016 | No user sequence | where the domain appears in both repositories | Temporary Probe | `git grep` at the commits under test | the merged tree was not scanned |

- Changed during execution: WIN-02 presses "Try again" when the first check fails, as a user would, and records it (PROBE-01 explains why it failed). Everything else ran as planned
- Changed during round 2: CHN-03's two states ran a second time with the GitHub stand-in slowed, because at full speed the app's mirror sample was cancelled before the certificate error arrived; the first run's logs are kept
- Test progress log needed: Yes

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| WIN-02 | A new Windows user outside China starts the app; the network is away for a moment, later for over two minutes; he closes the app and starts it again; a byte of the half-loaded file is bad; he presses Try again | A first-time user. A dropped Wi-Fi, a restarted router, closing a program that says it did not finish are daily events | One per step; each step is checked on its own and none needs another's timing. AC-009, AC-010 and AC-016 name the restart, the wrong bytes and the combination with a break | outage 45 s and about 2.5 min by a firewall rule on the app only; one byte changed while the app is closed (a damaged write or transfer) | Passed | — |
| CHN-01 | A release is published and copied; a visitor in China and one elsewhere press Download; an app in China downloads its Linux system; its user switches a VPN on and the connection breaks | The ordinary life of the feature after release; AC-018 names the VPN | One (the break, seen as AC-018 requires) | the place of a client by `X-Real-IP` from the trusted proxy; a break by closing the mirror's connection | Passed | — |

| CHN-02 | As CHN-01: a release is copied; visitors in China and elsewhere press Download; an app in each place downloads its Linux system; a VPN is switched on and the connection breaks | The ordinary life of the feature after release | One (the break, seen as AC-018 requires) | client place by `X-Real-IP` from the trusted proxy; the break by stopping the mirror's nginx; GitHub is a stand-in; test certificates | Passed | — |
| CHN-03 | The operator uses the guide's "stop offering files now" or "Remove the mirror"; afterwards a China visitor presses Download and an app in China starts its download | The operator, when something is wrong; users as usual | None | the two nginx states are set by hand as the guide's steps leave them | Passed | — |

## Durable Coverage To Add

None planned. The behavior is covered by the tests the implementation added; what is missing is real surfaces, which are one-time journeys.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron 42
- Testing guideline used: `TESTING.md`; `RELEASE.md` "Build-only release run"
- Web-equivalent behavior: none changed
- Shell-specific or lifecycle behavior: the download, resume, drive choice, quit and restart
- Chosen validation approach: the installer the release workflow builds from the ticket commit, installed and started on a disposable `windows-2025` runner; driven through its debugging port; recorded with `pktmon` (name lookups, every TCP connection opened, UDP 443) and Windows' DNS client log. `windows-2022` cannot run it: setup requires build 22000 or later
- Server/frontend setup when browser validation is used: see CHN-01
- How the run avoids disturbing an already-running desktop application: it runs on a runner of its own; no computer of the user is touched

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: CHN-01: mirror container (script, then nginx), GitHub stand-in, website container, then browser and app download code
- Environment choices that materially affect the run: the live website's new route answers 404 until it is deployed, so the installed app gets an error (AC-017) and not `{"url": null}`; the `null` answer is shown by the app tests on Windows (WIN-01) and by CHN-01
- Health / readiness checks: HTTP 200 from each part
- Seed data / fixtures: stand-in releases
- Test identities: none
- Requirement-linked journeys: as in Planned Cases
- Evidence to capture: packet capture and DNS client log with a deliberate lookup of the mirror's name shown in both; screens and their text; file sizes over time; web server access log; browser network log
- Owned processes and temporary state to clean up: `ab878-*` containers, network and images; scratch folders; the throwaway branch and its runs

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-011, AC-012, AC-015, real-server part of AC-004, `HEAD` time from the website's host | need the installed server; DNS record missing | the mirror is slow or the server changes | No | delivery, before the merge (DEC-006) |
| Speed at a home connection in China (ASM-001) | no client there | the mirror does not help some users | Yes | the result says it is unproven (DEC-006) |
| Real sleep (AC-013) | not possible on a hosted runner | the user presses Try again | No | accepted unverified (DEC-007); FU-878-03 (the DEC-007 row) checks it on a real PC before the app's release. The import into WSL, also accepted there if the runner could not do it, was done on the runner |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| `follow-ups.md` has two rows numbered FU-878-03 (the flaky PortOwnerInspector test, and DEC-007's real-PC check) | Unclear (record keeping, not behavior) | `follow-ups.md` lines 7 and 8 | `/solution_designer` |

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: No
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: N/A
- Notes: The first version of this file held only the independent group pick, written before the handoff was read. The rest was completed while the build-only run, which DEC-007 had already approved, was building.
