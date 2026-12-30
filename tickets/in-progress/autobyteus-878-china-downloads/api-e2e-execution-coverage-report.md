# API/E2E Execution Coverage Report: autobyteus-878 (fast downloads in mainland China)

**Result: `Pass`** (round 2). Final confidence 95.3%, no category below 93%. The mirror's new address `https://www.niuzhirui.tech/` is proven through the script, the web server, the website, a browser and the app's download code, without reaching the real server. Delivery still owes the checks on the real server (DEC-006) before the merge.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; code review Pass of IR-002 (CRR-003): the mirror's address is `https://www.niuzhirui.tech/` (DEC-008)
- Prior round reviewed: 1 (`API-REV-001`, Pass 95.3%); it left no failure open
- Base merged since the prior round: `Yes`, by delivery (`2726336911`, no conflict). Its rerun plan (`release-deployment-report.md`): the cheap gates only, all pass on `4e047d962e`
- Deviations from the investigation's plan, and why:
  - Round 2: CHN-03's two states ran twice. At full speed the app cancelled its mirror sample because GitHub finished first, so the certificate error never arrived. The second run holds GitHub to 2 MB/s for the app; the first run's log is kept (`CHN-03-first-run.log`)
  - Round 2: WEB-01 ran after CHN-02 and CHN-03, not before them, because the same private engine was being set up for them
  - Round 1: WIN-02 pressed "Try again" when the first check failed, as a user would, and PROBE-01 was added to find out why. BLD-01 was split (GitHub gave the two macOS jobs no runner, BLD-02). WIN-02 ran twice; the first run (847f8f1c6e) never reached the download because of my driver, fixed in 10e6b29941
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
| ENV-4 | workspace `11b3663f9b`, website `80c9c444ff` | macOS arm64, Docker 29.0.1 | nginx 1.24.0 with the site file of that commit; website image from its `Dockerfile`; Chromium; the app's download code under Node 24 | round 1, old address |
| ENV-5 | installer from ENV-2; website built output | macOS arm64 | unpacked as data, nothing run | — |
| ENV-6 | workspace `8144a5b016`, website `21168c4` | macOS arm64; a private engine of my own (Lima VM, Docker 29.10.2, linux/arm64). Docker Desktop not started | nginx 1.24.0 on Ubuntu 24.04 with the shipped `www.niuzhirui.tech.conf`, beside the bare domain's file and another first site; website image from its `Dockerfile`; Chromium; the app's download code under Node 24 | internal network with no way out, in which `www.niuzhirui.tech` is my nginx; `DOWNLOAD_MIRROR_URL` unset (the default); GitHub stand-in; test certificates; client place by `X-Real-IP` from the trusted proxy |
| ENV-7 | website `21168c4` | the same private engine | `node:24-bookworm-slim`, frozen install | container started with `--network none` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-003, UC-004; AC-007 to 010, 013, 014, 016 to 018 | app tests, typecheck, guards | `Reused`: IMP-01, IMP-02, IMP-11 | — | Pass | — | — | Holds in round 2: IR-002 changes no app code or script |
| REU-02 | UC-001, UC-002; AC-001 to 003 | website tests at `80c9c444ff` | `Reused`: IMP-03 | — | Pass | — | — | Replaced in round 2 by WEB-01: the website's code and a test changed |
| REU-03 | UC-005; AC-004 to 006, 014 | mirror script tests, Python 3.9 and 3.12 | `Reused`: IMP-05 | — | Pass | — | — | Holds in round 2: script and tests unchanged |
| REU-04 | UC-005; AC-015 and REQ-008 rehearsal | install guide with the old name | `Reused`: IMP-06 | — | Pass | — | — | Replaced in round 2 by REU-05 |
| REU-05 | UC-005; AC-015 and REQ-008 rehearsal | install guide with the new name, in a container | `Reused`: IMP-14 (`c660b66e87`); IMP-15 matched its patterns against the real file, read only | — | Pass | `IMP-14-server-rehearsal.log`, `IMP-15-server-read-only.txt` | `install block exit 0`, `not reloaded`, `as before the install, byte for byte` | Nothing outside `tickets/` changed since `c660b66e87`. A rehearsal; the real server is delivery's |
| BLD-01 | UC-003 | Windows x64, Linux x64 and arm64, Linux system archive on fresh runners | `pnpm release:test --ref codex/autobyteus-878-china-downloads` | ENV-2 | Pass | `BLD-01-build-run.log` | `job Build Windows x64: success`, `job Build and verify Windows Linux archive: success` | The run as a whole reads `failure` because of BLD-02. Holds in round 2: app code unchanged |
| BLD-02 | UC-003 | macOS arm64 and x64 on fresh runners | the same run, two attempts | ENV-2 | Not Tested | `BLD-01-build-run.log` | `The job was not acquired by Runner of type hosted even after multiple attempts` | No criterion depends on it: the change is the Windows app's. IMP-09 built macOS arm64 from a fresh clone at `d90d7f3fdd`; x64 was not built |
| SCAN-01 | UC-002; AC-016 | the shipped installer and website files | search the unpacked installer and `.output` for the mirror's address | ENV-5 | Pass | `SCAN-01-mirror-address.log` | `files naming niuzhirui in the unpacked app and resources: 0`; client bundle `0` | Holds in round 2, extended by SCAN-02 |
| SCAN-02 | UC-002; AC-016 | where the domain appears in both repositories | `git grep` at `8144a5b016` and `21168c4`, `tickets/` aside | — | Pass | `SCAN-02-address-in-source.log` | app and server source `0`; website client code `0`; old name `download.niuzhirui` `0` | Outside docs, the guide and the site file, only the website's server default and its test name it. One server test uses "Niuzhirui" as a project name |
| WIN-01 | UC-003, UC-004; AC-008 to 010, 013, 016 to 018 | the Windows app tests on Windows' own file system | `pnpm test:electron --run windows/__tests__` | ENV-3 | Pass | `WIN-01-windows-app-tests.log`, `WIN-02-run-jobs.log` | `Test Files  6 passed (6)`, `Tests  119 passed (119)` | Holds in round 2: nothing under `electron/windows` changed, the merge included |
| WIN-02 | UC-003, UC-004; AC-008 to 010, 016, 017 | installed app on Windows with a network and name-lookup record | install, first start, choose C: although D: is preselected, 45 s outage, outage over 2 min, close, damage one byte, start, Try again, import into WSL, start | ENV-3 | Pass | `WIN-02-installed-app.log`, `WIN-02-network-record.log`, `WIN-02-capture.pcapng`, `WIN-02-dns-client.csv`, `WIN-02-file-sizes.jsonl`, `WIN-02-screen-*`, `WIN-02-harness-*`, `WIN-02-first-attempt.log` | see below | Holds in round 2: the download code is byte for byte the same and holds no address. The merge brought autobyteus-1037's change to the server-update refusal screen, not reached on a first start; an installed app of the merged tree was not run |
| PROBE-01 | UC-003 | the app's reduced environment for PowerShell | time the call three times with it, once with the full one | ENV-3 | Pass (the probe answered) | `WIN-02-powershell-timing.log` | `call 1: 24.7 s`, `17.3 s`, `17.3 s`; `full environment: 0.2 s` | Explains WIN-02's first failure; FU-878-04, which adds to autobyteus-927's FU-009 |
| CHN-01 | UC-001, UC-002, UC-003, UC-005; AC-001 to 003, 007, 016, 018 | the three parts joined, old address | Docker network in which `download.niuzhirui.tech` was my nginx | ENV-4 | Pass | `CHN-01-*.log`, `CHN-01-harness-*` | — | Replaced in round 2 by CHN-02 |
| WEB-01 | UC-001, UC-002; AC-001 to 003 | the website's every-change layers, whole (`TESTING.md` "What Runs") | `yarn typecheck`; `env -u DATABASE_URL yarn test`; `env -u DATABASE_URL yarn build`; `env -u DATABASE_URL yarn test:built` | ENV-7 | Pass | `WEB-01-website-suites.log`, `WEB-01-harness-*` | `Tests  345 passed (345)`, `Tests  151 passed (151)`, four times `exit 0`, `network: none (EAI_AGAIN)` | No network, so no test can have reached the real server |
| CHN-02 | UC-001, UC-002, UC-003, UC-005; AC-001 to 003, 007, 016, 018 | script → nginx (shipped site file) → website image (address from its default) → browser and app download code | `CHN-02-harness-up.sh.txt`, then `CHN-02-harness-legs.sh.txt` | ENV-6 | Pass | `CHN-02-*.log`, `CHN-02-harness-*` | see below | The join of the three parts, under the new address |
| CHN-03 | UC-001, UC-003; AC-002, 007 | the guide's "switched off" and "removed" states, the name still answering | `CHN-03-harness-states.sh.txt` | ENV-6 | Pass | `CHN-03-state-off.log`, `CHN-03-state-removed.log`, `CHN-03-first-run.log` | see below | New with this address. The two states are set as the guide's steps leave them |

### CHN-02: what it showed

- **The real server was not reached.** `www.niuzhirui.tech resolves to 172.30.78.3` (my nginx), and from that network `no way to 1.1.1.1 - ENETUNREACH` (`CHN-02-up-and-containment.log`).
- Web server with the renamed site file, beside the bare domain's file and another first site: `nginx -t` ok; `HEAD` 200 with the size; `Range` 206; unknown file and folder 404; POST 403.
- Question on the local website, address unset: no client address and `8.8.8.8` get `{"url":null}`, `114.114.114.114` gets `https://www.niuzhirui.tech/`; `Cache-Control: private, no-store`.
- Browser elsewhere: `lines of the browser's network log naming "niuzhirui": 0`, file from GitHub. Browser in China: `307 -> https://www.niuzhirui.tech/v1.5.21/…`, same SHA-256.
- A new release the mirror does not hold yet: the China visitor goes to GitHub; the script's next run publishes its nine files and `removed v1.5.19`.
- App outside China: `requests nginx (the mirror) received during this leg: 0`.
- App in China, place changed at byte 20,037,262 while the mirror's web server stops: it asks again, gets `null`, GitHub goes on with `bytes=21167758-59999999`, and the 80,000,000 bytes pass their check.
- Website image: `0 of 80` client files name the mirror; one server chunk does.

### CHN-03: what it showed

The new name already leads to a live server, so China users meet one of these answers before the installation, after a removal and after a switch-off.

| State | What `www` answers | China visitor on the website | App in China |
| --- | --- | --- | --- |
| Switched off (the first site answers) | http 404; https with another name's certificate | GitHub after 0.055 s; browser log names the mirror `0` times | the mirror attempt fails `ERR_TLS_CERT_ALTNAME_INVALID`; the file completes from GitHub |
| Removed (the bare domain's file answers, as before the install) | http 410; https handshake refused | GitHub after 0.051 s; browser log `0` | fails `ERR_SSL_TLSV1_UNRECOGNIZED_NAME`; completes from GitHub |

In both states the website's question still gives the address, and the website logs `the download mirror did not answer`. In both, the visitor and the app still got the whole file, with its checks passing.

### WIN-02: what it showed

Resume, wrong bytes and restart (`WIN-02-installed-app.log`, `checks: 8 ok, 0 failed`):

- 45 s without network: no failure shown; file stayed at 235,159,314 bytes; went on by itself within 6 s of the network returning.
- Longer outage: "The download didn't finish" after 121 s; file kept at 1,035,891,593 bytes, also after closing the app.
- One byte changed while closed. After the start: same drive C: although D: fits; went on from 1,035,891,593; the damaged part was refused with the "damaged" text and only that part was cut; Try again; the whole 2,824,794,262 bytes passed their checksums.
- Import into WSL succeeded and setup ended `ready` / `done`; `wsl -l -v` shows AutoByteus, version 2.

No contact with the mirror, outside China (`WIN-02-network-record.log`; the round 1 name, `download.niuzhirui.tech`):

- **The record can fail:** control A (a deliberate lookup before the app is installed) and control B (the installed app's main process asking for the name afterwards) both appear, on the wire and in the Windows DNS client log.
- Between the two markers, 12:28:05.651 to 12:41:06.137 UTC, from before the install to after the app was closed: `of these inside the window: []`; no UDP 443; no connection to the address of the mirror's domain.
- `names behind the app's connections: autobyteus.com, github.com, release-assets.githubusercontent.com`. The other names in the window belong to Windows, the runner and the server inside WSL.
- App log lines naming the mirror: 0.
- The live route `autobyteus.com/rest/download-mirror` answered 404 before and after the run (not deployed), so this is the installed app on an error answer (AC-017). The `null` answer is WIN-01 and CHN-02.
- The DNS client log holds 520 queries for `autobyteus.com`. 504 are retries inside the two outages (none between them) and 16 are the ordinary questions. In an outage each cycle is three questions and one GitHub attempt, then the 2 s pause, ending at the 120 s limit, as the design sets (`releaseFiles.ts`, `ask` and `bytes`).

### First start on the runner (not caused by this change)

The first start showed "The download didn't finish" 30 s in, before any download, and "Try again" reached the drive screen. The app's first PowerShell call, made with its reduced environment, took longer than the app's 30 s limit. `environment()`, the limit and the error's text are unchanged from the base `e34ade4fb5`, and the change adds no PowerShell call. Whether a user's PC does this is not known. autobyteus-927 already found and sent on this failure (its FU-009); FU-878-04 adds the timing to it and asks for no second Task.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | CHN-02, WEB-01 | Proven | — |
| AC-002 | Yes | WEB-01, CHN-02 (missing file), CHN-03 (mirror off or removed) | Proven | The 3 s limit against the real mirror: delivery (DEC-006) |
| AC-003 | Yes | CHN-02, WEB-01 | Proven | — |
| AC-004, script | Yes | REU-03, CHN-02, IMP-07 | Proven | — |
| AC-004, real server and release | Yes | — | Not Proven | Delivery, on the real server before the merge (DEC-006). Delivery has installed the script part (`DEL-01`) |
| AC-005 | No | REU-03 | Proven | — |
| AC-006 | No | REU-03, CHN-02 | Proven | — |
| AC-007 | Yes | WIN-01, CHN-02, CHN-03, REU-01 | Proven | — |
| AC-008 | Yes | WIN-02, WIN-01 | Proven | — |
| AC-009 | Yes | WIN-02, WIN-01 | Proven | — |
| AC-010 | Yes | WIN-02 (bad byte on disk), WIN-01 (bad bytes from a source) | Proven | — |
| AC-011 | Yes | — | Not Proven | Delivery (DEC-006). Speed at a home connection in China stays unproven (ASM-001) |
| AC-012 | Yes | — | Not Proven | Delivery (DEC-006) |
| AC-013, network away under 2 min | Yes | WIN-02, WIN-01 | Proven | — |
| AC-013, sleep | No | WIN-01 (jumping clock) | Accepted Unverified Risk (DEC-007) | A hosted runner cannot sleep and `autobyteus-windows` is off limits. FU-878-03 checks it on a real PC before the app's release |
| AC-014 | No | REU-03, REU-01, WIN-01 | Proven | — |
| AC-015 | No | REU-05 (rehearsal) | Not Proven | Renewal on the real server: delivery (DEC-006) |
| AC-016 | Yes | WIN-01, WIN-02, SCAN-01, SCAN-02, CHN-02 | Proven | — |
| AC-017 | Yes | WIN-01, WIN-02 (live 404) | Proven | — |
| AC-018 | Yes | WIN-01, CHN-02 | Proven | — |

The import into WSL, which DEC-007 accepted unverified if the runner could not do it, was done on the runner.

## Validation Confidence Scorecard

"Post-repository" is what the repository evidence shows without CHN-02 and CHN-03: the reused results, WEB-01, SCAN-02, and round 1's BLD-01, SCAN-01, WIN-01 and WIN-02. Scores are over this round's scope: DEC-006's real-server checks and DEC-007's accepted sleep are not counted as gaps.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 88% | 96% | all cases | AC-018 is shown by app tests and the compiled code, not the packaged app | the VPN case on a PC in China |
| Changed-boundary execution directness | 85% | 95% | CHN-02, CHN-03, WIN-02, WIN-01 | the mirror path never ran inside the packaged app | the installed app where the website answers yes, after release |
| Cross-boundary integration realism and mock gap | 80% | 93% | CHN-02, CHN-03, WIN-02 | GitHub stand-in and test certificates; the website's route is not live; the real server is not joined | delivery's real-server checks; a run after the website is released |
| Environment, configuration, identity, fixture fidelity | 90% | 94% | ENV-3, ENV-6 | a hosted server runner, not a user's PC (antivirus, home network); location by header; the bare domain's file is a copy of its form, not the file | FU-878-03 on a real PC |
| Failure, edge-case, lifecycle, recovery | 92% | 97% | WIN-02, WIN-01, CHN-02, CHN-03 | the outage is a firewall rule; no real sleep | FU-878-03 |
| User-surface, browser, desktop-shell | 90% | 95% | WIN-02 screens, CHN-02 and CHN-03 browser | screens are unchanged; only the states reached were seen | — |
| Durable regression coverage | 97% | 97% | REU-01, REU-03, WEB-01, IMP-10 (22 deliberate breaks caught), WIN-01 | no durable test joins the three parts (deliberate: too heavy) | — |

- Overall post-repository confidence: 88.9%
- Overall final confidence: **95.3%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts accepted as unverified risk or assigned to delivery by DEC-006: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the four under Broader Validation Decision

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Browser` and `Live API` (CHN-02, CHN-03) on a private engine. Round 1's `Project Desktop Validation` (WIN-02) stands and was not rerun
- Confidence gap it addressed: the address, the website's default and the site file changed, and the new name already leads to a live server, so the join and the not-installed states had to be shown again
- Browser validation: needed for the website's redirect, to see what a visitor's browser looks up and contacts
- Residual risks: (1) speed at a home connection in China is unproven (ASM-001); (2) a user's Windows PC, including sleep, is checked only before the app's release (FU-878-03); (3) the real mirror server, its certificate and renewal, and the time of a `HEAD` from the website's host are delivery's (DEC-006); (4) WIN-02's installer was built before the base was merged in; the merged change touches the server-update screen, not the download, and an installed app of the merged tree was not run

## Desktop Application Validation

- Approach executed: round 1, the installer built from the ticket commit, installed and driven on a disposable runner; `pktmon` capture plus the Windows DNS client log. Not rerun in round 2 (see WIN-02's Notes)
- Shell-specific behavior proven by: WIN-01, WIN-02. No web-renderer behavior changed
- Effect on any already-running desktop application: `None`. No computer of the user was touched; `autobyteus-windows` was never connected to
- Not directly proven: sleep; the mirror path in the packaged app; an installed app of the merged tree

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
| The real mirror server (CHN-02, CHN-03) | my nginx under the same name on a network with no way out | no test may reach the real server | its certificate, renewal and other sites are delivery's |
| The bare domain's site and the first site (CHN-02, CHN-03) | files in the harness, in the shape IMP-14 and IMP-15 recorded | to show the guide's edit and the two not-installed states | not the server's own files |
| GitHub (CHN-02, CHN-03) | local stand-in with small releases; held to 2 MB/s for CHN-03's app | a release the script and the website can be given at will | CDN and redirect behavior; WIN-02 used the real GitHub |
| Certificates (CHN-02, CHN-03) | self-signed, trusted by the test clients | no public certificate for a local server | renewal and the real certificate are delivery's |
| Client place (CHN-02, CHN-03) | `X-Real-IP` to the local website from its trusted proxy range | no client in China | the production proxy chain; nothing was sent to the live website with a made-up address |
| Network outage (WIN-02) | Windows Firewall rule blocking the app's program | an outage for the app alone, without cutting the runner off | not a dropped Wi-Fi |
| Wrong bytes (WIN-02) | one byte flipped on disk with the app closed | wrong bytes on a real file | source-side wrong bytes are in the tests |
| Sleep | jumping clock in the tests | a runner cannot sleep | accepted (DEC-007) |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Round 2: CHN containers and network, website test image | Yes | removed; the engine that held them was then removed | done |
| Round 2: private engine (Lima VM) and its folders, scratch folder | Yes | stopped with its own `--remove`, scratch removed by name | done; no process left |
| Round 1: CHN-01 containers, network, images, scratch folder | Yes | removed by name | done when the case ended |
| Round 1: branch `codex/autobyteus-878-windows-check` (local and remote), its worktree, runs 52735181752 and 52749858581 | Yes | evidence saved and committed first, then deleted (DEC-007) | done |
| Round 1: one Actions cache (469 MB) that my first run created for that branch | Yes | deleted by its id; DEC-007 named branch and runs, so it is noted here | done |
| Round 1: build-only run 52733338964 on the ticket branch | Yes | left; its artifacts expire | — |
| Docker Desktop | No | not started | — |
| `autobyteus-windows` | No | never connected to | — |

Publishing and safety notes:

- Round 2 pushed nothing and sent no request to the real server or to the live website. The reports and evidence commits are local.
- Round 1: the one push of the ticket branch (at `11b3663f9b`) passed the secret check and a search for the server's address, logins and private services first. My network analysis had written the server's IP address into two evidence files; it was removed before anything was committed.
- Round 1's throwaway workflow had `contents: read` **and `actions: read`**. DEC-007 names `contents: read`; the second read permission was needed to download the installer from the build run. It had no secrets, environment, tag or release.
- No request went to `/rest/download/…` on autobyteus.com, and no simulated client address was sent to it.

## Preliminary Classification

Not a `Fail`.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven or accepted as unverified risk: AC-011, AC-012, AC-015, the real-server part of AC-004 and the 3 s limit against the real mirror (delivery, before the merge, DEC-006); sleep in AC-013 (`Accepted Unverified Risk`, DEC-007)
- Evidence decisions requested: none in round 2 (round 1: `DEC-006`, `DEC-007`)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (Pass with High architectural risk)
- Notes:
  - For delivery: DEC-006's checks with `RELEASE.md` "Install the mirror"; no DNS record is needed (DEC-008). The list of private services comes from the Solution Designer by message, never into a file
  - For delivery's order of release (DEC-009): CHN-03's "removed" state has the form the real server has today. There a China visitor and the app in China get the file from GitHub, so a released website or app beta does not break China downloads before the mirror is installed. The real server itself was not asked
