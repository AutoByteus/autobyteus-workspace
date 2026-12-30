# Design Spec: fast downloads in China

## Solution And Approval Basis

- Current solution revision ID: `SR-007`
- Approved requirements baseline: `requirements-doc.md`, SR-007: the address (DEC-008) and REQ-009 are the user's own (2026-12-30); the rest approved by the Solution Designer within his direction, user informed
- Behavior-defining supplements: none
- User approval of the design: `Not required` ("I trust that after you did a good [design], you are able to move")
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read: `references/design-principles.md`, workspace `DESIGN.md` (c11a400ab9), website `DESIGN.md` and `TESTING.md` (4767b28), 2026-12-30
- Conflicts between project and general principles: none

## Current-State Read

- Website: `DownloadService.resolveRedirect` does limit, resolve, count, redirect to `download.downloadUrl` (GitHub). It receives `clientIp`. `isMainlandChinaIp(ip)` is on main (E-01, E-26).
- Windows app: `WslArchive.describe()` reads `autobyteus-wsl-<version>-x64.json` from GitHub; `fetch()` loads the parts in order into one file over one connection. An error truncates to the last whole part (`autobyteus-web/electron/windows/wslArchive.ts:45-111`). `WindowsSetup` owns the setup steps and messages and knows no address.
- After an app restart `WindowsSetup.check()` knows no drive, preselects the one with most free space and asks for the space of the whole archive (E-33).
- Resume inside a part exists on the paused branch of autobyteus-843, not merged (E-32).
- Server: a web server without `default_server`, whose first file answers unknown names; certbot without renewal hooks; Python 3.12; 67 GB free (E-19, E-35, E-36).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 4 production files in the app, 2 to 3 in the website, one script with its nginx and systemd files, tests and documents. No new screen, no stored schema, no release pipeline change.
- Architectural risk: `High`
- Risk rationale: a new address contract shared by three deployables in two repositories; a new public service on a server that has other services in use; the first start of every new Windows install runs through the changed download.
- Escalation trigger: a needed change in `release-desktop.yml`, in `WindowsSetup`'s states or screens, more of 843 than named here, in another nginx site, or any cost.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| E-10, E-11, E-21 | One GitHub connection is slow in China, 16 are not; the prototype fetched and verified a real file | The server fetches with 16 parallel Range requests |
| E-22 | Pushing to the server over SSH was very slow | The server pulls; no server login in the public pipeline |
| E-27 | The race picked the right source in all six cases | Measure in the app, in China only |
| E-39, E-41 | The website is reachable from China and already owns the list | The website tells the app whether it may use the mirror |
| E-40 | The list's gap leads to GitHub | Unknown always means outside |
| E-28 | GitHub answers Range with 206 through its redirect | Continue inside a part |
| E-29 | GitHub has a digest for every file | Check without own checksum files |
| E-23 | Only the same version's app reads the archive's `.json` | It can stay as it is and be copied like the other files |

| E-32 | Resume with tests exists in 843 | Take it over instead of writing it again |
| E-33 | Restart forgets the drive | `WindowsSetup` asks where an unfinished download is |
| E-34 | `latest.yml` goes up last; stable releases lie far apart in the list | Definition of "complete"; read page by page |
| E-35, E-36 | Load order; no hooks | Name and place of the site file; own deploy hook |
| E-37 | Kept pieces work | DS-005 |
| E-38 | The sum with the sleep rule goes on after sleep in both orders, and still ends when offline for good | When DS-003 gives up |

## Intended Change

A server that copies our stable release files by itself; the website sends mainland China visitors there; the Windows app asks the website whether it may use that server, takes its Linux system from the faster of the two sources if so and from GitHub if not, and goes on after a break.

## Change Scope (Mandatory)

- In scope: UC-001, UC-003, UC-004, UC-005. Areas: website `server/downloads/`; app `electron/windows/` (archive download); new `scripts/release/download-mirror/`; the documents named below.
- Derived consumers: `WindowsSetup` uses `describe`, `fetch`, `remove` with unchanged signatures and the new `missingBytes`. The website's listing (`/rest/downloads`) is unchanged.
- Deliberately left alone: `release-desktop.yml`, `build-wsl-archive.sh`, the setup's states, screens and texts, everything of 843 except the download code, `build.ts`, app updates, the server's other sites and services, `RELEASE.md` rules other than the passages named below, `DESIGN.md` of the workspace.
- Follow-ups: FU-878-01 (`follow-ups.md`).

## Terminology

- **Download mirror** (short: mirror): our server's copy of the release files at `https://www.niuzhirui.tech/`. One name in code, scripts and documents. Not "CDN", "OSS" or "China server".
- **Source**: where the app can load a release file from: GitHub, or the mirror when it is allowed.
- **Allowed**: the website has just told this app the mirror's address. Everything else means not allowed.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | route -> `DownloadService.resolveRedirect` -> GitHub address | the same, then `DownloadMirror.urlFor(download)` for a mainland China address | DS-001 |
| UC-002 | Passing through | same | same; the mirror is never asked | DS-001 |
| UC-003 | Changed | `WindowsSetup.check/proceed` -> `WslArchive` -> GitHub | `WindowsSetup` -> `WslArchive` -> `ReleaseFiles` -> website: allowed? -> no: GitHub; yes: faster source | DS-002 |
| UC-004 | Changed | error -> truncate the part -> `DOWNLOAD_FAILED`; after a restart the drive with most room | `ReleaseFiles` asks the website again, chooses again and goes on at the same byte; after a restart `WindowsSetup.check` asks `WslArchive.missingBytes` per drive | DS-003, DS-002 |
| UC-005 | New | none | systemd timer -> `mirror_releases.py` -> public folder -> nginx | DS-004, DS-005 |

## Relevant Supplemental Task Artifacts

| Path | Purpose |
| --- | --- |
| `evidence/pull-prototype.py.txt` | Parallel fetch with check, run on the server |
| `evidence/source-race-prototype.mjs.txt` | Choosing the source and Range through GitHub's redirect |
| `evidence/pieces-prototype.py.txt` | Fetching in kept pieces, giving up in bounded time |
| `evidence/silence-rule-prototype.mjs.txt` | When the app gives up, with sleep, on a simulated clock |

They are evidence, not code to copy unchecked.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No`. `DownloadService` is the one owner of the redirect; `WslArchive` of the archive on disk; `WindowsSetup` of the steps.
- Structural triggers: a second source would mix transport (which source, stall, retry) with the archive's own rule (parts, hashes, file on disk) in `WslArchive`. Response: transport moves to a new `ReleaseFiles`. No others: no duplicated policy, no file near the 500-line limit (`wslArchive.ts` 114, `download-service.ts` about 190).
- Deliberate deviations: the mirror's address exists in the website and in the nginx file. They are separate deployables without a shared package; the contract below is the authority. The app doesn't contain it.
- Root cause classification: `No Design Issue Found`
- Refactor needed now: `No`, apart from the extraction above.

## Data Contract (Mandatory)

Location: this section; afterwards RELEASE.md, "Download mirror". Shown to the user in plain words in the result message of 2026-12-30; no answer needed.

**C-1, mirror address:** `https://www.niuzhirui.tech/v<version>/<file name as on the GitHub release>`

| Record | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Release file | mirror -> website, app, browser | path | version tag and GitHub's file name | `mirror_releases.py` | website, app |
| | | `GET` / `HEAD` 200, `Content-Length` | the complete file | nginx | website (`HEAD`), browser |
| | | `Range` -> 206, `Content-Range: bytes <start>-<end>/<size>` | a piece; the app checks start and size | nginx | app, browser |
| | | 404 | not offered (not yet, beta, older) | nginx | website, app: use GitHub |
| Mirror answer (C-2) | website -> app | `url` | the mirror's base address, with `/` at the end, when the request comes from mainland China; `null` otherwise | website route | app |
| `state.json` | server only | `"v<version>/<file>": "<sha256>"` | the digest a public file was checked against | `mirror_releases.py` | `mirror_releases.py` |

**C-2, may I use the mirror:** `GET https://autobyteus.com/rest/download-mirror` -> 200, `Cache-Control: private, no-store`:

- from mainland China: `{ "url": "https://www.niuzhirui.tech/" }`
- from anywhere else, or unknown address: `{ "url": null }`

The app accepts only a 200 without redirect whose `url` is a string that parses as an `https:` address. Anything else, a time limit included, counts as `null`. An app of any version understands this answer as long as the field stays.

- Invariant I-0: **no request, connection or name lookup goes to the mirror unless the app has asked the website directly before and got the mirror's address.** Not for the race, the description, wrong bytes, or a second try.
- Invariant I-1: a file at a public path is complete and had GitHub's SHA-256 when it was put there. Files are written elsewhere on the same disk and renamed into place. When GitHub's digest changes, the file is removed at the script's next look at the release list, before any fetch. Until then the readers protect themselves: the app by hashes, the website by size.
- Invariant I-2: the newest three *complete* stable releases by publication time. **Complete** means: not a draft, not a prerelease, and `latest.yml` (which goes up last), the six installers, the archive's `.json` and at least one of its parts are all `uploaded` with a `sha256:` digest.
- Files of a release, by name (`<v>` = version without `v`): `AutoByteus_personal_windows-<v>.exe`, `..._macos-arm64-<v>.dmg`, `..._macos-x64-<v>.dmg`, `..._linux-x64-<v>.AppImage`, `..._linux-arm64-<v>.AppImage`, `..._android-<v>-release.apk`, `autobyteus-wsl-<v>-x64.json`, `autobyteus-wsl-<v>-x64.tar.gz.NNN`.
- Example: `https://www.niuzhirui.tech/v1.5.21/autobyteus-wsl-1.5.21-x64.tar.gz.002`, 909,108,063 bytes, ranges accepted.

### Data Contract Validation

| UC | Step | Reads | Served? |
| --- | --- | --- | --- |
| UC-001 | Is this exact file there? | `HEAD`: 200 and `Content-Length` = the release's size | Yes |
| UC-001 | Not there | 404, other size, error, timeout | Yes: GitHub |
| UC-003 | May I? | C-2 | Yes |
| UC-003 | Description | `.json` from GitHub, else, if allowed, from the mirror | Yes |
| UC-004 | Go on inside a part | `Range: bytes=<n>-` -> 206 | Yes (E-28 for GitHub; nginx serves ranges of static files) |
| UC-005 | A file was replaced on GitHub under the same name | digest differs from `state.json` | Yes: removed first, then fetched again |
| UC-004 | Bytes of a part were wrong | source the accepted description came from | Yes: that part then comes only from there, and from the mirror only if allowed |

## Persisted Data / State Transition Decision (Mandatory)

- Subject: an unfinished download on a PC (`downloads/autobyteus-wsl-<version>-x64.tar.gz`)
- Decision: `Directly Usable — No Migration`. The name carries the version, so another app version never reads it. The content was and stays a prefix of the joined file, and hashes decide.

## Data-Flow Spine Inventory

| ID | Scope | UC | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 002 | - | download route | 307 redirect | `DownloadService` |
| DS-002 | Primary | 003 | - | `WindowsSetup.proceed` | verified archive file | `WslArchive` |
| DS-003 | Bounded Local | 004 | DS-002 at `ReleaseFiles` | choose source | last byte, or given up | `ReleaseFiles` |
| DS-004 | Primary | 005 | - | systemd timer | public file | `mirror_releases.py` |
| DS-006 | Primary | 003, 004 | - | app's question | C-2 answer | `DownloadService` |
| DS-005 | Bounded Local | 005 | DS-004 at "fetch" | first missing piece | joined, checked file, or given up | `mirror_releases.py` |

- DS-001: `route -> DownloadService (limit -> resolve -> count) -> DownloadMirror -> redirect`
- DS-002: `WindowsSetup -> WslArchive -> ReleaseFiles -> website (allowed?) -> source; bytes -> WslArchive -> file -> hash check`
- DS-003: `ask the website -> not allowed: GitHub | allowed: race -> stream -> (break or 30 s silence) -> ask again, at the next byte`
- DS-006 (in the website): `route /rest/download-mirror -> DownloadService.mirrorFor(client address) -> C-2`
- DS-004: `timer -> (release list -> remove stale -> next missing file -> fetch -> check -> rename -> state) repeated -> remove old releases`
- DS-005: `missing pieces -> 16 at a time -> each: ask, quiet limit, try again -> all there -> join and hash -> or give up, keep pieces`

### Narratives

**DS-001.** After `counter.record()` the service picks the address. `mirrorFor(clientIp)` says whether this visitor may use the mirror: the client address is known and `isMainlandChinaIp`. If so, it asks `DownloadMirror.urlFor(download)`; a returned address is used, `undefined` means `download.downloadUrl`. Everything else in the answer is unchanged. `DownloadMirror` sends `HEAD` with a 3 s limit, does not follow redirects, and remembers each answer (yes and no) for 5 minutes per file, in memory, so a dead mirror costs one visitor 3 s and not everybody. Two requests at once for the same file share one `HEAD`. It never throws.

**DS-006.** The route passes `clientIp(event)` to the same `mirrorFor` and returns its result as C-2. So browser and app follow one rule. No counting, no `HEAD`, no logging of the address.

**DS-002.** `check()` calls `describe()`: GitHub's `.json`, at most 8 s, then, only if the website allows it now, the mirror's, at most 8 s; each is checked with `parseArchive`. If both fail it throws GitHub's error. GitHub comes first so that the mirror decides what is right only where GitHub can't be read. `ReleaseFiles` remembers which source gave the accepted description.

Then `check()` asks `missingBytes(folder, description)` for each drive's download folder and passes it with the drive to `setupDrives`, which subtracts the missing bytes instead of the whole archive. The preselected drive is: the one already chosen, if it fits; else the fitting drive with the fewest missing bytes, if any drive holds some; else the first that fits, as today. `proceed()` checks the space the same way.

`fetch()` takes its resume from 843 (E-32): hash the prefix that is on disk once, add new bytes to the hash as they arrive, compare at the part's end. Bytes proven wrong truncate the file to the part's start and throw `ArchiveMismatch`; a failed transport leaves them. The bytes come from `ReleaseFiles.bytes`. The joined hash check stays.

On `ArchiveMismatch` for a part, `WslArchive` calls `files.wrongBytes(file)`. From then on, until the app closes, `ReleaseFiles` takes that file only from the source of the accepted description, without a race. If that is the mirror and it is not allowed now, GitHub. The user sees today's "damaged" message, and Try again gets the right bytes.

**DS-003.** Before every connection for a part (its start, and after every break), `ReleaseFiles` asks the website (C-2), up to 3 times, 5 s each. No usable answer means not allowed.

*Not allowed:* it streams from GitHub at the next byte. No race, no sample; the mirror is not touched. This is today's way, and what everybody outside mainland China gets.

*Allowed:* the race asks both sources for the same next 4 MB with `Range`; the first to deliver all of it wins; after 8 s the one with more bytes wins; the loser is cancelled. The sample is thrown away (simple, at most 4 MB). Then the winner streams from the next byte to the part's end. An answer counts only as 206 with a `Content-Range` that has the requested start and the part's size from the description; anything else is a failed source. An error, an early end or 30 s without a byte ends the attempt, and `ReleaseFiles` starts again with the question, at the next byte, after a pause of 2 s if the attempt delivered nothing. **It gives up after 2 minutes of trying without a byte written**, and throws the last error, which becomes `DOWNLOAD_FAILED`.

*What counts as trying.* `ReleaseFiles` keeps a sum, not a start time. Each step without a written byte adds the time it took: the question (limit 15 s), a race (8 s), a silent stream since its last byte (30 s), a pause (2 s). A written byte sets the sum to zero; bytes of a sample don't. **A step that took more than 10 s longer than its own limit means that the PC slept: the sum goes back to zero**, so the app has the full 2 minutes after waking, whether a stream was open or a pause was running when it fell asleep. The time is read from `Date.now()`; a clock set back counts as no time. The next part asks the website again. If the answer is the same, the source is kept without a new race, so a normal download races once.

**DS-004.** Every 15 minutes a run starts. It repeats these steps until nothing is missing:

1. Read the release list, 50 entries a page, until three complete stable releases (I-2) are found or the list ends. If it can't be read, the run ends with exit 1 and changes nothing.
2. Remove every public file whose digest in `state.json` differs from GitHub's now, and every folder in `incoming/` whose digest no wanted file has.
3. Take the next missing file that hasn't failed in this run: newest release first, installers before the archive. Missing means no public file of the right size with GitHub's digest in `state.json`. Fetch it (DS-005), rename it into `public/`, then write `state.json`. A stop between the two only means one more fetch.

Reading the list again before each file means a replaced file stays public for at most one fetch. When all files of the three releases are public, files of other releases are removed; otherwise nothing old is removed. So an incomplete new release, a republished one that is incomplete for some minutes, or many betas can't delete anything. If any file failed, the run exits 1, and the next run tries again.

**DS-005.** A file is fetched in pieces of 4 MB, 16 at a time. Each finished piece is a file in `incoming/<digest>/`, written under another name and renamed; a piece that is there is not asked for again, in this run or a later one. A request ends after 30 s without a byte, or 15 minutes in all. A piece is tried 5 times, with pauses of 5, 10, 20 and 40 s. The file fails when one piece has used its tries, or at once on a 4xx other than 429 or a wrong `Content-Range`; then no new piece is started. Its pieces stay for the next run. When all are there they are joined and hashed in one pass. A wrong size or digest deletes the folder, and the file has failed. Before a file starts, the disk must keep 10 GB free after twice its size (pieces and joined file); otherwise it fails. systemd ends a run after 12 hours; the pieces are kept.

## Ownership Map

```text
DownloadService (server/downloads/download-service.ts; existing, modified)
- Decides: limit, which file, count, and After: whether this visitor or app may use the mirror (`mirrorFor`)
- Does not own: whether the mirror holds a file (DownloadMirror); which addresses are in China (mainland-china-ips)

DownloadMirror (server/downloads/download-mirror.ts; planned)
- Decides: whether the mirror holds exactly this file, and its address
- Holds: 5-minute answers per address
- Used by: DS-001. Does not own: visitors, counting

WslArchive (electron/windows/wslArchive.ts; existing, modified)
- Decides: parts, resume point, whether bytes are right, how much a folder still misses
- Holds or writes: the joined file
- Now: also makes the requests. After: asks ReleaseFiles and tells it when bytes were wrong

WindowsSetup (electron/windows/windowsSetup.ts; existing, modified)
- Decides: steps, messages, which drive fits and is preselected. After: counts only missing bytes and prefers the drive that holds some
- Does not own: what a folder holds (WslArchive), sources (ReleaseFiles)

ReleaseFiles (electron/windows/releaseFiles.ts; planned)
- Decides: which of the allowed sources, when to choose again, when to give up
- Holds: the source chosen last, the source of the accepted description, the files whose bytes were wrong
- Used by: DS-002, DS-003. Does not own: where the PC is (the website), the mirror's address, files on disk, hashes, messages

mirror_releases.py (scripts/release/download-mirror/; planned)
- Decides: which files are offered. Only writer of public/, incoming/, state.json
```

## Off-Spine Concerns

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| nginx site and certificate | DS-004 | the public folder | TLS, static files, ranges |
| Certificate deploy hook | DS-004 | the nginx site | Loads a renewed certificate |
| systemd service and timer | DS-004 | the script | When it runs, as which user, with which rights |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Holder | Decision |
| --- | --- | --- |
| Visitor or app in mainland China | `server/language/mainland-china-ips.ts` | Reuse where it is. Move nothing. No public service: it would get every user's address. No second list in the app or on the server |
| Client address | `server/utils/client-ip.ts`, already in the request | Reuse |
| Stable release, file names on the website | `download-catalog.ts` | Reuse through `ReleaseDownload` |
| Going on inside a part, space for the missing bytes only | `wslArchive.ts` on 843's paused branch, `2a8aa1c0d7` (E-32) | Take over `hashPrefix`, `receive`'s rule (only proven wrong bytes are cut), `missingBytes` and their tests. Not taken: data folder, notice, screens and texts, `checking`/`receiving` progress, `AbortSignal`, `removeOthers`, the proxy session, and accepting a 200 for a range (here only 206 counts) |
| Verified download in the app | `WslArchive`; `electron-updater` handles updates only | Extend `WslArchive` |
| Release files to the server | none; the SSH tools serve operators | Create the script |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason |
| --- | --- | --- | --- | --- |
| 1 | "Is the file right?" | `mirror_releases.py`, `WslArchive`, `DownloadMirror` | Separate owners | Offering (digest), importing (parts and whole), presence (size). The app must not trust the server |
| 1 | "Which source?" | `DownloadService`, `ReleaseFiles` | Separate owners | `DownloadService` says who may use the mirror, for both. `ReleaseFiles` only chooses among what it may use |
| 1 | File names | GitHub release; script patterns; `extensionPriority` in the website | Separate owners | GitHub's name is the fact. The script's list says what is copied. A missing name means GitHub, never a wrong file |
| 1 | "What does the PC already hold?" | `WslArchive.missingBytes` | One owner | `WindowsSetup` asks and never looks into the folder |
| 1 | Resume inside a part | this ticket, 843's branch | One owner: this ticket | Recorded in 843's documents (its SR-008); 843 rebases on it |
| 2 | Nothing new | | | |

## Ownership Boundaries And Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| `download-service.ts` | `download-mirror.ts` (constructor argument with default, like its siblings) | DS-001 | Allowed |
| `download-service.ts` | `../language/mainland-china-ips` | DS-001 | Allowed |
| `download-mirror.ts` | `download-catalog.ts` (type `ReleaseDownload`) | DS-001 | Allowed |
| `wslArchive.ts` | `releaseFiles.ts` | DS-002 | Allowed |
| `releaseFiles.ts` | `wslArchive.ts`, `windowsSetup.ts` | - | Forbidden |
| `windowsSetup.ts` | `releaseFiles.ts` | - | Forbidden: it knows no source |
| `routes/rest/download-mirror.get.ts` | `download-service.ts`, `client-ip.ts` | DS-006 | Allowed |
| Routes, `download-catalog.ts` | `download-mirror.ts` | - | Forbidden |
| Any file of the app | the mirror's address | - | Forbidden: it comes only through C-2 |

Process-wide bindings: the website's existing `downloadService()`; no new one.

## Interface Boundary Mapping

| Interface | Responsibility | Identity |
| --- | --- | --- |
| `DownloadMirror.urlFor(download: ReleaseDownload): Promise<string \| undefined>` | Address when the mirror holds exactly this file | release tag and file name |
| `DownloadService.mirrorFor(clientIp): string \| null` | The mirror's base address for those who may use it | client address |
| `new ReleaseFiles(version, request = fetch, addresses = { github, website })` | Sources of one release | version |
| `ReleaseFiles.json(name, parse)` | First source whose answer `parse` accepts | file name |
| `ReleaseFiles.bytes(name, start, total): AsyncGenerator<Uint8Array>` | The bytes from `start` to `total` in order, across sources | file name, offset |
| `ReleaseFiles.wrongBytes(name): void` | From now on this file only from the description's source | file name |
| `WslArchive.missingBytes(folder, description): Promise<number>` | Bytes of the archive this download folder doesn't hold yet (by size; hashes decide later) | download folder |
| `setupDrives(disks: (Disk & { missingBytes: number })[], description)` | As today, with the missing bytes | drive letter |
| `new WslArchive(version, files = new ReleaseFiles(version))` | As today; replaces the `request` argument | version |
| `mirror_releases.py --folder <dir> [--releases-url <url>]` | One run | folder |

`DownloadMirror` builds the address from the last two path segments of `downloadUrl` (`…/releases/download/<tag>/<file>`), because `ReleaseDownload.version` has lost the tag's `v` (`download-catalog.ts:90-93`).

## Final File Responsibility And Change Inventory

Workspace repository:

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-web/electron/windows/releaseFiles.ts` | Add | The question, sources, race, going on, giving up |
| `autobyteus-web/electron/windows/wslArchive.ts` | Modify | Uses `ReleaseFiles`; resume and `missingBytes` from 843; loses `releases` and `get` |
| `autobyteus-web/electron/windows/windowsSetup.ts` | Modify | `check()` and `proceed()` count missing bytes; preselection. No new state, no new text |
| `autobyteus-web/electron/application/composeWindowsServices.ts` | Keep | |
| `autobyteus-web/electron/windows/__tests__/desktop-shell/windowsSetup.spec.ts` | Modify | Restart: C: chosen although D: fits; two similar data drives; the rest just fits; none fits |
| `autobyteus-web/electron/windows/__tests__/desktop-shell/windowsStorage.spec.ts` | Modify | Archive cases: goes on inside a part, stale tail, wrong bytes |
| `autobyteus-web/electron/windows/__tests__/desktop-shell/releaseFiles.spec.ts` | Add | Not allowed, no answer, odd answers, answer changed after a break: any request to the mirror fails the test. Race, stall, break, two minutes, the clock jumping an hour with a stream open and again during a pause (both go on, and then have 2 minutes), wrong `Content-Range`, wrong bytes, against local HTTP servers |
| `scripts/release/download-mirror/mirror_releases.py` | Add | DS-004 and DS-005, Python standard library only |
| `scripts/release/download-mirror/autobyteus-download-mirror.service`, `.timer` | Add | Own user, limited rights, every 15 minutes, ended after 12 hours |
| `scripts/release/download-mirror/www.niuzhirui.tech.conf` | Add | The one new nginx site |
| `scripts/tests/test_download_mirror.py` | Add | The script against a local stand-in for GitHub |
| `RELEASE.md` | Modify | New section "Download mirror": address, installation, how to check after a stable release (are the files there, did the last run fail, is the certificate current), recovery, removal. One line in "Watching The Rollout" |
| `autobyteus-web/docs/electron_packaging.md` | Modify | Step 3 of the Windows first start: the question to the website, GitHub alone outside China, two sources in China, goes on where it stopped |
| `TESTING.md`, `TEST-CATALOG.md` | Modify | The new tests, by their own rules |
| `GLOSSARY.md` | Modify | "Download mirror", beside "Server package" |

Website repository:

| Path | Change | Responsibility |
| --- | --- | --- |
| `server/downloads/download-mirror.ts` | Add | DS-001's presence check |
| `server/downloads/download-service.ts` | Modify | `mirrorFor`; picks the address after counting |
| `server/routes/rest/download-mirror.get.ts` | Add | DS-006, thin |
| `.env.web.template` | Modify | `DOWNLOAD_MIRROR_URL` (default `https://www.niuzhirui.tech`) |
| `tests/server/downloads/download-mirror.test.ts` | Add | Answers, time limit, memory |
| `tests/server/downloads/download-service.test.ts`, `tests/built/downloads/downloads.test.ts` | Modify | AC-001 to AC-003; C-2 for a Chinese, another and an unknown address |
| `DESIGN.md` ("Download" flow), `README.md` ("Downloads"), `TEST-CATALOG.md` | Modify | The new step |

Every existing built and browser test that starts the app must set `DOWNLOAD_MIRROR_URL` to a local address, or use client addresses outside mainland China, so no test asks the real mirror. The fixtures' `203.0.113.*` addresses are outside.

## Server Installation (deployment, not code)

- Service user `autobyteus-downloads` (system user, no login). Folder `/var/lib/autobyteus-downloads/{public,incoming,state.json}`; the script in `/opt/autobyteus-download-mirror/`.
- Service: `Type=oneshot`, `TimeoutStartSec=12h`, `ProtectSystem=strict` with write access to that folder only, `NoNewPrivileges`, low CPU and disk priority.
- nginx: port 80 for the new name answers the certificate check and redirects the rest to HTTPS; port 443 serves `public/` for `GET` and `HEAD` only, no directory listing, `X-Content-Type-Options: nosniff`, `Content-Disposition: attachment`. No other site file is touched, except that name in the bare domain's file (below). `nginx -t` before every reload; never a restart.
- Place: `sites-available/www.niuzhirui.tech.conf`, linked from `sites-enabled/`. Never `conf.d/`: it is read first, and the first file answers unknown names. This name sorts last (E-35). `nginx -T` before and after must show the same first site.
- The present site file of the bare domain also names `www.niuzhirui.tech`, on both ports, and is read earlier, so it would keep answering for it. In the same step as the port 80 part, `www.niuzhirui.tech` is taken out of its two `server_name` lines and nothing else is changed there. Keep a copy of the file outside `sites-enabled/` first. `nginx -t` must not warn about a conflicting server name.
- Order: the name leads to the server -> port 80 part, with the name taken out of the bare domain's file -> certificate (`certbot certonly --webroot`) -> port 443 part -> script, one run by hand -> timer. The certificate is requested with its own `--deploy-hook "nginx -t && systemctl reload nginx"`, stored in its renewal settings; the other certificate's settings stay as they are.
- Proof of the renewal (AC-015): `certbot renew --cert-name <name> --dry-run --run-deploy-hooks` succeeds and the web server's log shows the reload.
- Before and after (AC-012): listening ports and services, answers of the existing sites and of an unknown name on both ports, and a connection to every other service that runs through the same web server. That list is private: the operator gets it by message, and the result says only "unchanged" or not.
- Removal: disable the timer, remove the site file, put `www.niuzhirui.tech` back into the bare domain's file, reload, delete the certificate, the folder and the user. Website and app then use GitHub by themselves.
- The server's address, login and keys never go into the repositories, which are public.

## Legacy Removal Policy And Plan (Mandatory)

| Remove | Why | Replaced By |
| --- | --- | --- |
| `releases` constant and `WslArchive.get` | Transport moves | `ReleaseFiles` |
| `WslArchive`'s `request` argument | Same | `files` argument |
| Truncating the part on a transport error | REQ-006 | Bytes stay; the hash decides |

Compatibility paths kept: `None`. GitHub as second source is approved behavior (REQ-001, REQ-005), not a leftover.

**autobyteus-843, when it goes on:** it updates its branch from `personal` and drops its own `receive`, `missingBytes`, `hashPrefix` and `archiveSource`. It keeps its data folder, screens and texts, `removeOthers`, progress phases and cancel signal. Its proxy session goes into `ReleaseFiles`' `request` argument. Its screen that names the source needs `ReleaseFiles` to say which one is in use. Its data places replace the drive preselection here. This is in its documents (SR-008 there).

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision |
| --- | --- | --- |
| Changing older app versions' download | They read GitHub only | `Rejected`: they stay as they are |

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Break at byte 700,000,000 of part 1 | race at 700,000,000, then `Range: bytes=700000000-` from the winner | start part 1 again |
| Download on C:, app closed, D: also fits | C: is preselected, because it misses fewer bytes | D:, from zero |
| Mirror still copying | `HEAD` 404 -> GitHub | showing a half file under its final name |

## Change Sequence

1. Workspace: script, its files and tests; app change and tests; documents.
2. Website: mirror check, C-2 route, tests, documents. Independent of 1, because a missing mirror means GitHub. It must be live before the app's change is of any use; an app that finds no such route uses GitHub.
3. After review: installation on the server, first copy of the newest three releases, real speed check (AC-011, AC-012).
4. Merge both. No release of the app or the website without the user's word.

## Key Tradeoffs

- Asking our website costs up to 15 s when it is down, and then a user in China gets slow GitHub until the next break. In return nobody outside China touches the mirror.
- Pull instead of push: files arrive up to hours after a release, and GitHub serves until then. In return no server key in a public pipeline and no change to the release.
- Description from GitHub first, not built into the app: a mirror under foreign control could mislead only a PC that can't read GitHub. The website already trusts the mirror with the installer itself, so building it in would not change the trust and would slow every release.
- The race costs up to 8 s once and up to 4 MB, on a 2.8 GB download.

## Risks

- About 0.72 MB/s for everything on the server (E-07). Several downloads at once are slow; the app then prefers GitHub if that is faster, the website doesn't measure. Remedy: the user's choice (E-18).
- The installer isn't code signed (E-24). Whoever controls the mirror controls what China visitors install. Hence the small rights, the single writer and the digest check.
- If the China filing doesn't cover the name, the provider blocks it. Seen at the first request; the website and the app then stay on GitHub.
- Nobody can place every address in the world. A Chinese company's network in Europe may be listed as China (ASM-002). Our public repositories show the mirror's address; the installed app doesn't.
- A home connection in China can't be measured by us. Say so in the result (AC-011).

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, holds / missing / wrong size / hanging | Pass | Answers remembered also when negative, or every visitor waits 3 s |
| UC-002 | Pass | |
| UC-003, outside China / website down / in China both, one, no source; beta | Fixed | C-2 and I-0; beta: mirror 404, GitHub wins |
| UC-004, break / silence / offline 90 s / PC asleep, stream open or pause running / restart on another drive / tight drive / wrong bytes | Fixed | Giving up by time spent trying, sleep not counted; missing bytes per drive; `wrongBytes` |
| UC-005, new / replaced / failed / hanging / fourth / incomplete / many betas / GitHub unreadable / disk low / certificate renewed | Fixed | `state.json`; list read before each file; "complete"; DS-005; deploy hook |
| Overlap, dependencies, inventory | Pass | |

## Guidance For Implementation

- Reproduction to start from: `None` (no bug). The prototypes show the measured behavior.
- Start the resume from `git show 2a8aa1c0d7 -- autobyteus-web/electron/windows/wslArchive.ts` and its tests in `windowsStorage.spec.ts`; don't merge the branch.
- Keep the numbers (4 MB, 8 s, 30 s, 2 min, 2 s, 10 s; 3 s, 5 min; DS-005's) as named constants beside their owner; no settings.
- `pnpm test:electron` for the app part. New Python tests follow `scripts/tests` (`unittest`).
- Website: never request `/rest/download/…` on autobyteus.com and never send it a simulated client address (its `TESTING.md`).
