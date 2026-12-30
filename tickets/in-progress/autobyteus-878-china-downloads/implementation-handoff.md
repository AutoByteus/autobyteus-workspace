# Implementation Handoff: autobyteus-878, fast downloads in mainland China

## Upstream Artifact Package

All in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-878-china-downloads/tickets/in-progress/autobyteus-878-china-downloads/`.

- Upstream review applicability and handoff-rule result: architecture review selected (`Medium` / `High`); `Pass`, ARCH-REV-004 on SR-004
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/*-prototype.*.txt` (four prototypes, evidence only)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

All three parts of SR-004 are implemented.

- **Website** (other repository): a download from a mainland China address is redirected to the download mirror when the mirror holds exactly that file; `GET /rest/download-mirror` tells the app whether it may use the mirror.
- **Windows app:** asks the website before it touches the mirror, takes GitHub only unless the answer is a clear yes, races the two sources when allowed, goes on at the same byte after a break, and counts already loaded bytes when a drive is picked.
- **Server:** one script, a systemd service and timer, one nginx site; install, check, recovery and removal in `RELEASE.md`, "Download mirror". **Nothing is installed on the server.**

Repositories and commits:

| Repository | Worktree / branch | Commits | Base |
| --- | --- | --- | --- |
| Workspace | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-878-china-downloads`, `codex/autobyteus-878-china-downloads` | `fadddeea71` app, `77a48673b9` server and documents, `902f3b7670` merge of `origin/personal`, `d90d7f3fdd` one `RELEASE.md` fix, `4f62a8add5` the ticket folder, then one commit adding the last record | `origin/personal`, merged |
| Website | `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/china-downloads`, `codex/china-downloads` | `80c9c444ff` | `origin/main` `4767b28`, nothing new on it |

Nothing is pushed.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `AR-009`, `AR-010` (the two Low findings left for implementation)

**AR-009 (old answer after sleep):** settled. A question or speed test that the PC slept through makes the app ask again before any connection to the mirror, the winner's stream included; a connection open across a sleep is dropped. Test: `releaseFiles.spec.ts`, "asks again before the mirror when the PC slept during the speed test" (clock jumps an hour, website then says `null`, no further mirror request).

**AR-010 (one reader of the setting):** settled. `DownloadMirror` reads `DOWNLOAD_MIRROR_URL` once and offers `baseUrl` with `/` at the end; `DownloadService.mirrorFor` returns that and reads no setting.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the delta is about the size the design named (2 new and 2 changed production files in the app, 3 in the website, one script with three server files); the risk reasons hold (address contract across two repositories, a public service on a server with other services, every new Windows install's first start). None of the escalation triggers occurred: no change to `release-desktop.yml`, to the setup's states or screens, to more of 843 than named, to another nginx site, and no cost.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | China visitor gets the file from the mirror, else GitHub; counted once | route → `DownloadService.resolveRedirect` (limit, resolve, count) → `mirrorFor` → `DownloadMirror.urlFor` (`HEAD`, 3 s, no redirect, size must match, remembered 5 min) → redirect | Implemented; unit and built-site tests |
| UC-002 | Everybody else: GitHub, mirror not asked | same path; `mirrorFor` returns `null` for outside or unknown | Preserved |
| UC-003 | Windows app: faster source in China, GitHub only elsewhere | `WindowsSetup` → `WslArchive` → `ReleaseFiles` (`json`, `bytes`) → C-2 → GitHub, or race | Implemented. Description from GitHub first (8 s), mirror only if GitHub fails and the website allows it |
| UC-004 | Goes on by itself at the same byte; 2 minutes without a byte give up, sleep not counted; restart keeps the drive; wrong bytes refused | `ReleaseFiles.bytes` / `source`; `WslArchive.receive`, `missingBytes`; `setupDrives`, `preselect` | Implemented; screens and texts unchanged |
| UC-005 | Server copies the newest three complete stable releases by itself | timer → `mirror_releases.py` → `public/` → nginx | Implemented and rehearsed in a container; not installed |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Workspace:

- `autobyteus-web/electron/windows/releaseFiles.ts` (new): the question, the sources, race, going on, giving up.
- `autobyteus-web/electron/windows/wslArchive.ts`: uses `ReleaseFiles`; resume and `missingBytes` from 843's `2a8aa1c0d7` (not merged; only proven wrong bytes are cut).
- `autobyteus-web/electron/windows/windowsSetup.ts`: missing bytes per drive; preselection.
- `scripts/release/download-mirror/`: `mirror_releases.py`, `.service`, `.timer`, `download.niuzhirui.tech.conf`.
- `scripts/tests/test_download_mirror.py`; three specs in `electron/windows/__tests__/desktop-shell/`.
- `RELEASE.md`, `GLOSSARY.md`, `TEST-CATALOG.md`, `autobyteus-web/docs/electron_packaging.md`.

Website:

- `server/downloads/download-mirror.ts` (new), `server/downloads/download-service.ts`, `server/routes/rest/download-mirror.get.ts` (new), `.env.web.template`, `DESIGN.md`, `README.md`, `TEST-CATALOG.md`, tests under `tests/server/downloads/` and `tests/built/downloads/`.

## Important Assumptions

- The app's question goes to `https://autobyteus.com/rest/download-mirror` (C-2); only the website knows the mirror's address. The website's default for it is `https://download.niuzhirui.tech`.
- One speed test per download while the website's answer stays the same: the answer obtained just before a test (at most 8 s old) also covers the winner's stream, unless the PC slept (AR-009).
- A DNS record for `download.niuzhirui.tech` will point to the server. It did not exist on 2026-12-30 11:11.

## Known Risks

- **Order of deployment:** until the website with the new route is live, every app gets 404 (three tries) and uses GitHub. Seen live, read only (IMP-04). Safe, but the app change is of no use before it.
- **Real Windows sleep** is not exercised; tests move the clock. The rule reads `Date.now()` gaps.
- **Speed from a home connection in China** can't be measured by us (design risk).
- **The mirror's files are not code signed installers;** whoever controls the server controls what China website visitors install (design risk). The app checks every byte against the release's SHA-256.
- **A failed question costs up to 15 s** before GitHub goes on (design trade-off).
- The first copy on the real server takes hours at its bandwidth; the rehearsal used small stand-in files.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `No Refactor Needed`, apart from moving transport into `ReleaseFiles`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `wslArchive.ts` keeps parts, hashes and the file; no address or source in `windowsSetup.ts`; `releaseFiles.ts` imports neither.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`releases` constant, `WslArchive.get`, the `request` argument, truncation on a transport error)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None` beyond the design's own (the mirror's address in the website and the nginx file)
- Changed source implementation files within size guardrails: `Yes`. Non-empty lines: `releaseFiles.ts` 211 and `mirror_releases.py` 276, both new; `wslArchive.ts` 104; `windowsSetup.ts` 204. The two new files are over the 220 changed-line signal or close to it: each is one owner (the app's transport; the server's one script, installed as one file), so neither is split.
- Notes: `TESTING.md` is unchanged although the design lists it: its existing layers run the new tests and its own rule keeps per-suite text out.

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration` (an unfinished download on a PC)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it: `Yes`
- Direct-use evidence: the file stays a prefix of the joined file under the same versioned name; `windowsStorage.spec.ts` covers going on inside a part and a stale tail (IMP-01).
- Migration: `N/A`

## Environment Or Dependency Notes

- The web typecheck's out-of-memory failure that I first hit is fixed on the base (autobyteus-1018), now merged; IMP-02 is the real gate.
- No new package dependency. The server script uses the Python standard library only.
- Server facts checked read only, matching the rehearsal: Ubuntu 24.04, nginx 1.24.0, certbot 2.9.0 with one registered account, Python 3.12.3.

## Test Impact Plan

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `desktop-shell` | The Windows setup's download | 3 (truncation on a break removed) |
| `build-release` | New server script under `scripts/release/` with tests in `scripts/tests/`; the catalog's "Proves" now names the mirror | — |
| `others` | Every ticket | — |
| website `downloads` | Redirect target and the new route | 10 (redirect target for China visitors changed) |

Unaffected areas:

- No server package code changes: all runtime, run, team, org, data and server lifecycle groups.
- No screen or text change: web UI groups, `web-shell`, `phone`, `ios-app`, `android-app`.
- App updates keep their own path (design, Change Scope): `updates`.
- Website: page, language, article and admin groups; the China address list is used, not changed.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `WslArchive`, `setupDrives` | `git grep -lE 'WslArchive\|setupDrives\|wslArchive' -- '*.spec.*' '*.test.*' '*.mjs' ':!tickets'` | the three `desktop-shell` specs below |
| `DownloadService`, redirect | `git grep -lE 'DownloadService\|resolveRedirect\|downloadService' -- tests` (website) | `tests/server/downloads/download-service.test.ts` |
| Test addresses in China that could reach the mirror | `isMainlandChinaIp` over every address in website `tests/` | only the new and changed download tests request a download with one, against a local mirror stand-in; the language tests call listing routes only or answer downloads inside the page |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `electron/windows/__tests__/desktop-shell/releaseFiles.spec.ts` | `desktop-shell` | `Add` | AC-007..010, 013, 014, 016..018 | New owner |
| `.../windowsStorage.spec.ts` | `desktop-shell` | `Needs Update` | AC-008, 010 | Archive takes its bytes from `ReleaseFiles`; resume inside a part |
| `.../windowsSetup.spec.ts` | `desktop-shell` | `Needs Update` | AC-009 | Drive preselection and space count missing bytes |
| `scripts/tests/test_download_mirror.py` | `build-release` | `Add` | AC-004..006, 014 | New script |
| website `tests/server/downloads/download-mirror.test.ts` | `downloads` | `Add` | AC-001, 002 | New owner |
| website `tests/server/downloads/download-service.test.ts`, `tests/built/downloads/downloads.test.ts` | `downloads` | `Needs Update` | AC-001..003, C-2 | New rule and route |

- Selected to run: IMP-01 to IMP-12

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `desktop-shell` | one file added, two changed | Still one feature | The Windows setup's download is part of the desktop shell's first start |
| `build-release` | one file added in `scripts/tests/` | Still one feature | Release and distribution scripts; its "Proves" line names the mirror |
| website `downloads` | one file added, two changed | Still one feature | Where a download is sent |

## Checks Run

Evidence in `evidence/`. macOS 26.7.5, node 22.23.1 unless named.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-web test:electron` | `902f3b7670` | macOS | `autobyteus-web/electron/**` | AC-007..010, 013, 014, 016..018 | Pass, second run; first run 752/753 (FU-878-05) | `IMP-01-electron-suite.log` | `Tests  753 passed (753)` |
| IMP-02 | `pnpm -C autobyteus-web typecheck` | `902f3b7670` | macOS | web and Electron types | — | Pass | `IMP-02-typecheck.log` | `[typecheck] PASS`; `test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-03 | website install, typecheck, test, build, test:built, two `validate:` scripts | website `80c9c444ff` | macOS, yarn 1.22.22 | website | AC-001..003, C-2 | Pass | `IMP-03-website.log` | `Tests  345 passed (345)`, `Tests  151 passed (151)` |
| IMP-04 | app's `ReleaseFiles` against the built website, local stand-ins; then live, read only | app `d90d7f3fdd`, website `80c9c444ff` | macOS | both sides of C-2 | REQ-009, AC-016 | Pass | `IMP-04-c2-probe.log`, `IMP-04-probe.mjs.txt` | `elsewhere: … requests to the mirror 0` |
| IMP-05 | `python3 scripts/tests/test_download_mirror.py` | `902f3b7670` | Python 3.9.6; Ubuntu 24.04, Python 3.12.3 | `mirror_releases.py` | AC-004..006, 014 | Pass | `IMP-05-script-tests.txt` | `Ran 28 tests` and `OK`, twice |
| IMP-06 | `RELEASE.md`'s install, renewal, check, emergency-off and removal blocks as written, with stand-ins for Let's Encrypt, GitHub and DNS | `d90d7f3fdd` | Ubuntu 24.04 container with systemd, nginx 1.24, certbot 2.9, Pebble | server files, `RELEASE.md` | C-1, AC-015 (rehearsal), REQ-008 (rehearsal) | Pass | `IMP-06-server-rehearsal.log`, `IMP-06-rehearsal-driver.sh.txt` | `unchanged`, `unchanged from before the install`, two different `serial=` lines, nine `ok` lines |
| IMP-07 | the script's selection and fetch against real GitHub, read only | `902f3b7670` | Python 3.9.6 | `mirror_releases.py` | AC-004 | Pass | `IMP-07-real-github.txt` | `SHA-256 matches GitHub's: True` |
| IMP-08 | test catalog, secret gate, artifact hygiene, licensing | `d90d7f3fdd` | macOS | whole tree | — | Pass | `IMP-08-repository-gates.log` | `OK`, `PASS`, `passed`, `consistent` |
| IMP-09 | `TESTING.md` fresh-start build, macOS ARM64, unsigned: clone, frozen install, the workflow's checks, `build:electron:mac`, Prisma and terminal-runtime checks | `d90d7f3fdd` | fresh clone, macOS arm64, load 24 to 46 | the desktop release's macOS build | — | Pass | `IMP-09-fresh-build.log` | `== ALL DONE`; every step `== exit 0` |
| IMP-10 | each rule broken on purpose, its tests must fail | app `d90d7f3fdd`, website `80c9c444ff` | macOS | `releaseFiles.ts`, `wslArchive.ts`, `windowsSetup.ts`, website download code | AC-002, 003, 009, 010, 013, 016..018, AR-009 | Pass | `IMP-10-broken-rules.log` | 22 `caught`, `survivors: []` three times |
| IMP-11 | the catalog's `others` group: module-cycle and catalog tools, core test setup, web guards, server architecture and helpers, the two harnesses | `d90d7f3fdd` | macOS, `env -i` for server and harnesses | guards and helpers over the whole tree | — | Pass (58 of 59 files; the phone video node is not a test) | `IMP-11-others-group.log` | 116, 4, 18, 186, 85 and 2 tests passed, none failed |
| IMP-12 | `pnpm check:module-cycles` and `--ticket` | `4f62a8add5` | macOS | committed module graph | — | Pass | `IMP-12-module-cycles.log` | `no new reciprocal folder pair (exit 0)`, `review: no finding`, twice |

- Base merged this round: `Yes`. Merged `origin/personal` (13 commits, autobyteus-1018: web typecheck gate and its documents) as `902f3b7670`; validated before it: the content of `fadddeea71` and `77a48673b9`. (1) Cheap gates rerun: IMP-02, IMP-08, IMP-12. (2) No file resolved by hand. (3) The base changed no code, fixture or data of this ticket's tests; IMP-01 ran the whole Electron suite on the merge anyway, its first full run. (4) No incoming test exercises code this ticket changed. Website results stand.

- Not run, and why:
  - Server installation and everything that needs it: AC-011 (speed and SHA-256 over HTTPS), AC-012 (before and after), AC-015 (renewal on the server), the first real copy. They need the DNS record and belong after review.
  - **AC-016's network record of a packaged app outside China: for API/E2E.** It is the proof of REQ-009 on the shipped app.
  - A real Windows PC: first start, real sleep, a break, a restart on another drive.
  - Code signing, notarization, Linux and Windows desktop builds.
  - Website browser tests: no picked group with a browser folder changed.

## Frontend Rendered-Result Check

`Not Applicable`: no screen, text or style changes. The setup's messages and progress are the existing ones; only the preselected drive can differ (IMP-01 covers the rule).

## Downstream Coverage Hints / Suggested Scenarios

- **REQ-009 on a packaged Windows app outside China:** record name lookups and connections from first start to finished setup, after a pulled network cable too. Expected: `autobyteus.com` and GitHub only.
- The same with the website route missing (today's live state): GitHub only, setup finishes.
- A VPN switched on or off mid-download, then a break (AC-018): the normal way a user's place changes.
- Close the app mid-download and start it again (AC-009): the same drive is preselected and it goes on.
- A PC that sleeps mid-download: laptops do during an hour-long download.
- To test the app against local servers, map the address in `ReleaseFiles`' `request` argument; the https rule stays.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-016 (packaged app network record), the Windows PC scenarios above, and, after the installation, AC-011, AC-012 and AC-015 on the server.
- For the installation: what to compare for AC-012 is not in any file; it is passed on by message. Ask the Solution Designer.
- Never request `/rest/download/…` on autobyteus.com and never send it a simulated client address.
