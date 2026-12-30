# API/E2E Execution Coverage Report: autobyteus-878 (fast downloads in mainland China)

**Result: `Pass`** (round 1). Final confidence 95.3%, no category below 93%. Delivery still owes the checks on the real server (DEC-006) before the merge.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; code review Pass (CRR-001)
- Prior round reviewed: none
- Base merged since the prior round: `No` (first round). `origin/personal` has moved 22 commits past the merge base; none touches `autobyteus-web/electron`, `scripts/release` or `RELEASE.md`
- Deviations from the investigation's plan, and why:
  - WIN-02 pressed "Try again" when the first check failed, as a user would. PROBE-01 was added to find out why it failed
  - BLD-01 was split: GitHub gave the two macOS jobs no runner (BLD-02)
  - WIN-02 ran twice. The first run (847f8f1c6e) never reached the download: my driver took the failed screen for a running download and stayed open to the job's limit. The driver was fixed (10e6b29941). The second run is the result
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-878-china-downloads/tickets/in-progress/autobyteus-878-china-downloads/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Not Applicable` (API/E2E added, changed, moved and removed no durable test)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-2 | workspace `11b3663f9b` (code equals reviewed `40610b444f`) | GitHub hosted runners | build-only Desktop Release run 52733338964 | publishes nothing |
| ENV-3 | same; installer from ENV-2 | GitHub `windows-2025`, Windows 10.0.26100, NTFS, WSL 3.0.5 | app 1.5.22-beta.9 installed per user, production profile; node 22.24.0 for the app tests | outside China; real GitHub release files and the live website |
| ENV-4 | workspace `11b3663f9b`, website `80c9c444ff` | macOS arm64, Docker 29.0.1 | nginx 1.24.0 on Ubuntu 24.04 with the shipped site file; website image from its `Dockerfile`; Chromium; the app's download code under Node 24 | GitHub stand-in, test certificate, client place by `X-Real-IP` from the trusted proxy |
| ENV-5 | installer from ENV-2; website built output | macOS arm64 | unpacked as data, nothing run | — |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-003, UC-004; AC-007 to 010, 013, 014, 016 to 018 | app tests, typecheck, guards | `Reused`: IMP-01, IMP-02, IMP-11 | — | Pass | — | — | Holds: since `902f3b7670` only `RELEASE.md` and the ticket folder changed |
| REU-02 | UC-001, UC-002; AC-001 to 003 | website tests | `Reused`: IMP-03 | — | Pass | — | — | Same website commit `80c9c444ff` |
| REU-03 | UC-005; AC-004 to 006, 014 | mirror script tests, Python 3.9 and 3.12 | `Reused`: IMP-05 | — | Pass | — | — | Script unchanged since |
| REU-04 | UC-005; AC-015 and REQ-008 rehearsal | install guide in a container | `Reused`: IMP-06 | — | Pass | — | — | Since `d90d7f3fdd` nothing outside the ticket folder changed. A rehearsal; the real server is delivery's |
| BLD-01 | UC-003 | Windows x64, Linux x64 and arm64, Linux system archive on fresh runners | `pnpm release:test --ref codex/autobyteus-878-china-downloads` | ENV-2 | Pass | `BLD-01-build-run.log` | `job Build Windows x64: success`, `job Build and verify Windows Linux archive: success` | The run as a whole reads `failure` because of BLD-02 |
| BLD-02 | UC-003 | macOS arm64 and x64 on fresh runners | the same run, two attempts | ENV-2 | Not Tested | `BLD-01-build-run.log` | `The job was not acquired by Runner of type hosted even after multiple attempts` | No criterion depends on it: the change is the Windows app's. IMP-09 built macOS arm64 from a fresh clone at `d90d7f3fdd`; x64 was not built |
| SCAN-01 | UC-002; AC-016 | the shipped installer and website files | search the unpacked installer and `.output` for the mirror's address | ENV-5 | Pass | `SCAN-01-mirror-address.log` | `files naming niuzhirui in the unpacked app and resources: 0`; client bundle `0`; only `releaseFiles.js` names the question | The address reaches the app only in the website's answer |
| WIN-01 | UC-003, UC-004; AC-008 to 010, 013, 016 to 018 | the Windows app tests on Windows' own file system | `pnpm test:electron --run windows/__tests__` | ENV-3 | Pass | `WIN-01-windows-app-tests.log`, `WIN-02-run-jobs.log` | `Test Files  6 passed (6)`, `Tests  119 passed (119)`; the job passed again in run 52749858581 | Includes the `null` answer and every case that must send nothing to the mirror |
| CHN-01 | UC-001, UC-002, UC-003, UC-005; AC-001 to 003, 007, 016, 018 | script → nginx (shipped site file) → website image → browser and app download code | Docker network in which `download.niuzhirui.tech` is my nginx | ENV-4 | Pass | `CHN-01-*.log`, `CHN-01-harness-*` | see below | The only run that joins the three parts |
| WIN-02 | UC-003, UC-004; AC-008 to 010, 016, 017 | installed app on Windows with a network and name-lookup record | install, first start, choose C: although D: is preselected, 45 s outage, outage over 2 min, close, damage one byte, start, Try again, import into WSL, start | ENV-3 | Pass | `WIN-02-installed-app.log`, `WIN-02-network-record.log`, `WIN-02-capture.pcapng`, `WIN-02-dns-client.csv`, `WIN-02-file-sizes.jsonl`, `WIN-02-screen-*`, `WIN-02-harness-*`, `WIN-02-first-attempt.log` | see below | — |
| PROBE-01 | UC-003 | the app's reduced environment for PowerShell | time the call three times with it, once with the full one | ENV-3 | Pass (the probe answered) | `WIN-02-powershell-timing.log` | `call 1: 24.7 s`, `17.3 s`, `17.3 s`; `full environment: 0.2 s` | Explains WIN-02's first failure; FU-878-04, which adds to autobyteus-927's FU-009 |

### CHN-01: what it showed

- Web server with the shipped site file: `nginx -t` ok; `HEAD` 200 with the size; `Range` 206; unknown file and folder 404; POST 403.
- Question on the local website: no address and `8.8.8.8` get `{"url":null}`, `114.114.114.114` gets the mirror; `Cache-Control: private, no-store`.
- Browser elsewhere: `lines of the browser's network log naming "niuzhirui": 0`, file from GitHub. Browser in China: `307 -> https://download.niuzhirui.tech/…`, same SHA-256.
- New release the mirror does not hold yet: China visitor goes to GitHub; the next script run publishes it and `removed v1.5.19`.
- App outside China: `requests nginx (the mirror) received during this leg: 0`.
- App in China, VPN switched on at byte 20,004,494 while the mirror's connection breaks: it asks again, gets `null`, and GitHub goes on with `bytes=22281870-59999999`; the file passes its check.

### WIN-02: what it showed

Resume, wrong bytes and restart (`WIN-02-installed-app.log`, `checks: 8 ok, 0 failed`):

- 45 s without network: no failure shown; file stayed at 235,159,314 bytes; went on by itself within 6 s of the network returning.
- Longer outage: "The download didn't finish" after 121 s; file kept at 1,035,891,593 bytes, also after closing the app.
- One byte changed while closed. After the start: same drive C: although D: fits; went on from 1,035,891,593; the damaged part was refused with the "damaged" text and only that part was cut; Try again; the whole 2,824,794,262 bytes passed their checksums.
- Import into WSL succeeded and setup ended `ready` / `done`; `wsl -l -v` shows AutoByteus, version 2.

No contact with the mirror, outside China (`WIN-02-network-record.log`):

- **The record can fail:** control A (a deliberate lookup before the app is installed) and control B (the installed app's main process asking for the name afterwards) both appear, on the wire and in the Windows DNS client log.
- Between the two markers, 12:28:05.651 to 12:41:06.137 UTC, from before the install to after the app was closed: `of these inside the window: []`; no UDP 443; no connection to the address of the mirror's domain.
- `names behind the app's connections: autobyteus.com, github.com, release-assets.githubusercontent.com`. The other names in the window belong to Windows, the runner and the server inside WSL.
- App log lines naming the mirror: 0.
- The live route `autobyteus.com/rest/download-mirror` answered 404 before and after the run (not deployed), so this is the installed app on an error answer (AC-017). The `null` answer is WIN-01 and CHN-01.
- The mirror's name did not exist in DNS during the run (it still does not). A lookup of it would still be recorded, as the controls show.
- The DNS client log holds 520 queries for `autobyteus.com`. 504 are retries inside the two outages (none between them) and 16 are the ordinary questions. In an outage each cycle is three questions and one GitHub attempt, then the 2 s pause, ending at the 120 s limit, as the design sets (`releaseFiles.ts`, `ask` and `bytes`).

### First start on the runner (not caused by this change)

The first start showed "The download didn't finish" 30 s in, before any download, and "Try again" reached the drive screen. The app's first PowerShell call, made with its reduced environment, took longer than the app's 30 s limit. `environment()`, the limit and the error's text are unchanged from the base `e34ade4fb5`, and the change adds no PowerShell call. Whether a user's PC does this is not known. autobyteus-927 already found and sent on this failure (its FU-009); FU-878-04 adds the timing to it and asks for no second Task.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | CHN-01, REU-02 | Proven | — |
| AC-002 | Yes | REU-02, CHN-01 (missing file) | Proven | The 3 s limit against the real mirror: delivery (DEC-006) |
| AC-003 | Yes | CHN-01, REU-02 | Proven | — |
| AC-004, script | Yes | REU-03, CHN-01, IMP-07 | Proven | — |
| AC-004, real server and release | Yes | — | Not Proven | Delivery, on the real server before the merge (DEC-006) |
| AC-005 | No | REU-03 | Proven | — |
| AC-006 | No | REU-03, CHN-01 | Proven | — |
| AC-007 | Yes | WIN-01, CHN-01, REU-01 | Proven | — |
| AC-008 | Yes | WIN-02, WIN-01 | Proven | — |
| AC-009 | Yes | WIN-02, WIN-01 | Proven | — |
| AC-010 | Yes | WIN-02 (bad byte on disk), WIN-01 (bad bytes from a source) | Proven | — |
| AC-011 | Yes | — | Not Proven | Delivery (DEC-006). Speed at a home connection in China stays unproven (ASM-001) |
| AC-012 | Yes | — | Not Proven | Delivery (DEC-006) |
| AC-013, network away under 2 min | Yes | WIN-02, WIN-01 | Proven | — |
| AC-013, sleep | No | WIN-01 (jumping clock) | Accepted Unverified Risk (DEC-007) | A hosted runner cannot sleep and `autobyteus-windows` is off limits. FU-878-03 (the DEC-007 row) checks it on a real PC before the app's release |
| AC-014 | No | REU-03, REU-01, WIN-01 | Proven | — |
| AC-015 | No | REU-04 (rehearsal) | Not Proven | Renewal on the real server: delivery (DEC-006) |
| AC-016 | Yes | WIN-01, WIN-02, SCAN-01, CHN-01 | Proven | — |
| AC-017 | Yes | WIN-01, WIN-02 (live 404) | Proven | — |
| AC-018 | Yes | WIN-01, CHN-01 | Proven | — |

The import into WSL, which DEC-007 accepted unverified if the runner could not do it, was done on the runner.

## Validation Confidence Scorecard

"Post-repository" is after REU-01 to 04, BLD-01, SCAN-01 and WIN-01. Scores are over this round's scope: DEC-006's real-server checks and DEC-007's accepted sleep are not counted as gaps.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 96% | all cases | AC-018 is shown by app tests and the compiled code, not the packaged app | the VPN case on a PC in China |
| Changed-boundary execution directness | 80% | 96% | WIN-02, CHN-01, WIN-01 | the mirror path never ran inside the packaged app | the installed app where the website answers yes, after release |
| Cross-boundary integration realism and mock gap | 75% | 93% | CHN-01, WIN-02 | GitHub stand-in and test certificate in CHN-01; the new route is not live, so the packaged app never got `null` or an address from it | delivery's real-server checks; a run after the website is released |
| Environment, configuration, identity, fixture fidelity | 80% | 94% | ENV-3, ENV-4 | a hosted server runner, not a user's PC (antivirus, home network); location by header | FU-878-03 on a real PC |
| Failure, edge-case, lifecycle, recovery | 90% | 96% | WIN-02, WIN-01, CHN-01 | the outage is a firewall rule; no real sleep | FU-878-03 |
| User-surface, browser, desktop-shell | 70% | 95% | WIN-02 screens, CHN-01 browser | screens are unchanged; only the states reached were seen | — |
| Durable regression coverage | 95% | 97% | REU-01 to 03, IMP-10 (22 deliberate breaks caught), WIN-01 | no durable test joins the three parts (deliberate: too heavy) | — |

- Overall post-repository confidence: 80.7%
- Overall final confidence: **95.3%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts accepted as unverified risk or assigned to delivery by DEC-006: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the three in the next section's last paragraph

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation` (WIN-02), `Browser` and `Live API` (CHN-01)
- Confidence gap it addressed: no packaged app had run, no network record existed, and the script, web server, website and app had never run together
- Browser validation: needed for the website's redirect, to see what a visitor's browser looks up and contacts
- Residual risks: (1) speed at a home connection in China is unproven (ASM-001); (2) a user's Windows PC, including sleep, is checked only before the app's release (FU-878-03); (3) the real mirror server, certificate renewal and DNS are delivery's, and `download.niuzhirui.tech` has no DNS record yet

## Desktop Application Validation

- Approach executed: the installer built from the ticket commit, installed and driven on a disposable runner; `pktmon` capture plus the Windows DNS client log. No deviation except those under Round
- Shell-specific behavior proven by: WIN-01, WIN-02. No web-renderer behavior changed
- Effect on any already-running desktop application: `None`. No computer of the user was touched; `autobyteus-windows` was never connected to
- Not directly proven: sleep; the mirror path in the packaged app

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Directly Usable — No Migration`
- Representative existing data used: a partly downloaded archive left by the installed app (WIN-02); the Windows storage tests (WIN-01)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving direct use: WIN-02, WIN-01
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none material. The file is a plain beginning of the release's archive, and its name carries the version. The partial file in the run was written by the changed app, not by an earlier one

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`
- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| GitHub (CHN-01) | local stand-in with small releases | a release the script and the website can be given at will | CDN and redirect behavior; WIN-02 used the real GitHub |
| Certificate (CHN-01) | self-signed, trusted by the test clients | no public certificate for a local server | renewal and the real certificate are delivery's |
| Client place (CHN-01) | `X-Real-IP` to the local website from its trusted proxy range | no client in China | the production proxy chain; nothing was sent to the live website with a made-up address |
| Network outage (WIN-02) | Windows Firewall rule blocking the app's program | an outage for the app alone, without cutting the runner off | not a dropped Wi-Fi |
| Wrong bytes (WIN-02) | one byte flipped on disk with the app closed | wrong bytes on a real file | source-side wrong bytes are in the tests |
| Sleep | jumping clock in the tests | a runner cannot sleep | accepted (DEC-007) |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| CHN-01 containers, network, images, scratch folder | Yes | removed by name | done when the case ended |
| Branch `codex/autobyteus-878-windows-check` (local and remote), its worktree, runs 52735181752 and 52749858581 | Yes | evidence saved and committed first, then deleted (DEC-007) | done; `git ls-remote` shows only the ticket branch |
| One Actions cache (469 MB) that my first run created for that branch | Yes | deleted by its id; DEC-007 named branch and runs, so it is noted here | done |
| Build-only run 52733338964 on the ticket branch | Yes | left; its artifacts expire | — |
| Scratch folders `/tmp/ab878-*` | Yes | removed by name | done |
| `autobyteus-windows` | No | never connected to | — |

Publishing and safety notes:

- The one push of the ticket branch (at `11b3663f9b`) passed the secret check and a search for the server's address, logins and private services first. The report and evidence commits are local, not pushed.
- My network analysis had written the server's IP address into two evidence files. It was removed before anything was committed; the address is in no file of the ticket folder, the packet capture included.
- The throwaway workflow had `contents: read` **and `actions: read`**. DEC-007 names `contents: read`; the second read permission was needed to download the installer from the build run. It had no secrets, environment, tag or release.
- No request went to `/rest/download/…` on autobyteus.com, and no simulated client address was sent to it.

## Preliminary Classification

Not a `Fail`.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven or accepted as unverified risk: AC-011, AC-012, AC-015, the real-server part of AC-004 and the 3 s limit against the real mirror (delivery, before the merge, DEC-006); sleep in AC-013 (`Accepted Unverified Risk`, DEC-007)
- Evidence decisions requested: AC-011/012/015 and AC-004's real part, decided `DEC-006`; the Windows proof, decided `DEC-007`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (Pass with High architectural risk)
- Notes:
  - For delivery: DEC-006's checks with `RELEASE.md` "Install the mirror"; the DNS record for `download.niuzhirui.tech` is still missing; the list of private services comes from the Solution Designer by message, never into a file
  - CR-001 (four sentences "before every connection") is Delivery's, unchanged
  - `follow-ups.md` has two rows numbered FU-878-03 (for the Solution Designer)
