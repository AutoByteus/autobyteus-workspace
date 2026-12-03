# API/E2E Execution Coverage Report — applications-catalog (autobyteus-46)

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1; Code Reviewer handoff "Code review for autobyteus-46 (applications listing): Pass, CRR-003" (Large, High risk; implementation head `2dc8260453`, review records `8c81c0bd0e`)
- Prior round reviewed: `None` (first round)
- Base merged since the prior round: `No` (`origin/personal` is 173 commits ahead of the base `5dd41fbd33`, six files changed on both sides; that merge is delivery's, and so is the rerun plan after it)
- Deviations from the investigation's plan, and why: WEB-02 became `Reused` (IMP-22); UPG-01 merged into API-46-19; EXT-01 uses a built node with the dev-catalog override instead of the real published catalog (the only Linux-arm64 extension there changes this machine's networking); API-46-18, API-46-19, EXT-02, KEY-01 and MUT-01 added; DSK-02 left for the next round; the Secret Gate script could not run (no gitleaks). All in the investigation's "Investigation Updates During Execution", except DSK-02, MUT-01 and the Secret Gate, which are explained in their Cases rows.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/evidence/` (files and folders named `API-*`; paths below are relative to it)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): Large
- Architectural risk (`Low`/`High`): High
- Input route (`Reviewed`/`Direct Low-Risk`): Reviewed
- Successful-output route (`Code Review`/`Delivery`): Code Review (the proportional test-code review comes once the round passes; this round's `Fail` goes to failure-origin review first)
- Proportional test-code review decision: `Required` (durable test code was added; see "Durable Coverage Changed In The Codebase")

## Tested Builds And Environments

Each case names the environment it ran in.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `789a2aba11` … `c6b8810bc5` (source identical to implementation head `2dc8260453`; every later commit changes tests, probes and tickets only) | Linux 6.12 aarch64 container, uid 0, Node v22.23.5, pnpm 10.28.2 | `pnpm -C autobyteus-server-ts build` of this worktree (`dist/app.js` as a child process per node); Chromium 156 through the web probe's Playwright | `env -i` clean environment with a resolved temp HOME for the server suites; every node on its own runtime root and database; loopback only; owner credential attached by the test runtime; real phone pairing for the phone credential; dummy secrets; no model, no account, no real key; locale en-US (and zh-CN in BRW-04); viewport 1280×1000 |
| ENV-2 | `c6b8810bc5` in a fresh `git clone --no-local` | same container | the `build-linux-arm64` job of `release-desktop.yml`, generated from the workflow by `/root/.autobyteus-e2e/scripts/gen-arm64-job.py` (build-only trust, pinned Go 1.27.4 first on `PATH`, `GOTOOLCHAIN=local`, `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace`) | no build output of any package before the job's own frozen-lockfile install |
| ENV-3 | `c6b8810bc5`, built in ENV-2 | same container, own UID 20391, own Xvnc display `:187`, own data root | the ENV-2 unpacked app (`autobyteus` 1.5.15-beta.7, Electron 42.11.16, Chrome 148) started through `autobyteus-web/scripts/isolated-app/cli.mjs start --app` | `file://` renderer origin, the node embedded in the app on loopback, Applications enabled by `updateServerSetting`, no override: the list source is the built-in one; the user's running AutoByteus (port 8000, display `:99`, `~/.autobyteus`) was never touched |

## Cases

`Reused` rows name the implementation check; the implementation handoff holds their environment, evidence and line to look for. Every other row's evidence is in the evidence folder.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RU-01 | all (server) | server typecheck | Reused: IMP-33 | — | Pass | — | — | `git diff --name-only 0d5a69ced4 HEAD -- . ':!tickets' ':!autobyteus-server-ts/tests'` has no source change; still true at `c6b8810bc5` |
| RU-02 | all (server unit) | 204 unit tests of the reached folders | Reused: IMP-35 | — | Pass | — | — | same |
| RU-03 | AC-010, REQ-012 | whole server integration | Reused: IMP-29 | — | Pass | — | — | the files changed since are not imported by those tests |
| RU-04 | AC-010 | whole server E2E | Reused: IMP-28 and IMP-36 | — | Pass | — | — | four files fail as on the base (FU-004/FU-005); BASE-01 |
| RU-05 | AC-001…015 (web) | whole web suite | Reused: IMP-27 | — | Pass | — | — | one spec fails as on the base (FU-007); BASE-01 |
| RU-06 | demo / mobile | mobile build checks | Reused: IMP-12 | — | Pass | — | — | no GraphQL operation changed since |
| RU-07 | AC-014, SCN-007 | repository scripts against the node's code | Reused: IMP-15 | — | Pass | — | — | the code it exercises is unchanged; REL-01 also runs the scripts |
| RU-08 | AC-001, 004…007, 009, 011, 013, 015 | browser probe LST-01…08c | Reused: IMP-25, and rerun inside BRW (below) | — | Pass | `API-BRW-01-04-browser-probe/` | `LST-01 … LST-08c` all `Pass` in `result.json` | rerun on this commit because the probe was extended; same result |
| RU-09 | REQ-002, REQ-013 | built-in key | Reused: IMP-34, IMP-35, IMP-39, and own re-check KEY-01 | — | Pass | — | — | |
| WEB-01 | all web | web typecheck | `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `API-WEB-01-typecheck-web.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | |
| WEB-02 | AC-001, 006, 009, 011, 013, 015 | web specs of the section | Reused: IMP-22 | — | Pass | — | — | IMP-22 ran at `94ca435779`, the commit that changed `ApplicationsManager.spec.ts`; no web file changed after it |
| SRV-01 | AC-001…007, 012, 015 | built server, listing and file journey | `env -i … pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-SRV-01-listing-e2e.log` | `Tests  9 passed (9)` | rerun after the harness change |
| EXT-02 | all (server tests) | server typecheck incl. the new test files | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `API-EXT-02-typecheck-server.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)` and `[typecheck] PASS` | the first run found one typing error of mine in the lifecycle test (a row array inferred with `null`); fixed and rerun |
| API-46-10 | AC-008, REQ-010 | real node, real phone pairing | `… vitest run tests/e2e/applications/application-listing-lifecycle.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-10 refuses a paired phone's credential and a made-up one on every listing and package operation and on the upload, and changes nothing (AC-008)` | 8 GraphQL operations and `POST /rest/application-package-files` with a paired phone's credential (`NODE_ROUTE_NOT_PERMITTED`) and a made-up one (HTTP 401 `NODE_CREDENTIAL_INVALID`); nothing installed; the owner's Update then works. MUT-01 proves the test fails without the gate |
| API-46-11 | AC-004, AC-005, REQ-006, REQ-007 | data survival | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-11 Update keeps data, value and secret; Remove clears the vault and keeps the data; Install again finds the data` | notes written through the application's backend, a configuration value and a secret; the vault entry id is checked, never the secret |
| API-46-12 | REQ-006, REQ-007 | node restart | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-12 keeps a list install and a file install across a node restart, and Update and Remove work after it` | the registry rows hold only the contract fields |
| API-46-13 | AC-013, REQ-014 | busy over real time | same file | ENV-1 | Pass | `API-46-lifecycle-final.log`, `API-MUT-01-mutation-checks.log` | `✓ API-46-13 refuses every other action on an application while its install or update runs, and decides the repeated ones` | the publisher holds the download; every other action → `APPLICATION_BUSY`; then ALREADY_INSTALLED, up to date, NOT_LISTED, NOT_INSTALLED. M3: with the lock disabled the test fails |
| API-46-14 | AC-003, QR-001 | first-install refusals | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-14 leaves nothing behind when a first install fails a check` | wrong checksum, another application's id, invalid manifest, `..` entry, absolute entry |
| API-46-15 | AC-009, AC-005 | folder install | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-15 installs from a folder in place, reloads it, and Remove clears the vault and leaves the folder; no GitHub link remains` | the GraphQL enum holds only `LOCAL_PATH`; a GitHub mutation is rejected by the schema |
| API-46-16 | AC-006, QR-002, QR-003 | no internet | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-16 shows and opens installed applications and installs from a folder and a file when the list cannot be reached or never answers` | HTTP 503 and a listing that never answers: the view answers `UNREACHABLE` within the 10 s bound |
| API-46-17 | QR-004, REQ-016 | upload limit | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-17 refuses an upload over 100 MiB with 413 and its reason, installing nothing, and the node keeps answering` | 100 MiB + 1 byte |
| API-46-18 | DEC-010, REQ-016 | same application from the list and a file | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-18 keeps the same application installed from the list and from a file as two installs, each with its own configuration` | |
| API-46-19 | persisted data, REQ-006, REQ-011 | registry as the released version wrote it | same file | ENV-1 | Pass | `API-46-lifecycle-final.log` | `✓ API-46-19 uses a registry the released version wrote: the folder install as it is, a GitHub-era row not read and dropped by the next write` | log line `APPLICATION_PACKAGE_RECORD_NOT_READ` |
| EXT-01 | AC-010, REQ-012 | built node, dev extension catalog over loopback HTTPS | `env -i … vitest run tests/e2e/extensions/extension-signed-catalog.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-EXT-01-extension-signed-catalog.log` | `Tests  7 passed (7)` | unreachable and unverifiable catalogs refuse Install; a verified list marks another platform and a newer contract as not available; Install, Update, restart, Remove; wrong checksum: `The download of Badsum 1.0.0 does not match the signed list of extensions (SHA-256). Nothing was installed.`; a `..` entry: `The package holds an entry it may not have`. The real published catalog was not installed (see Deviations). The macOS-only `test:e2e:extensions-page` voice probe is `Not Tested`: not this change |
| BRW-01a | REQ-001, SCN-001 | browser: the installed card offers Open | `pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<owned>` (the probe starts its own node, Nuxt and Chromium) | ENV-1 | **Fail** | `API-BRW-01-04-browser-probe/result.json`, `LST-03-installed.png`, `BRW-01-applications-page.png` | `"BRW-01a": "Fail" … the installed card offers Open; its buttons are: ["Remove"]` | **F-1.** See Preliminary Classification |
| BRW-01b | AC-002, SCN-001 | browser: the installed application is in Applications and its setup page opens | same run | ENV-1 | Pass | same folder, `BRW-01-setup-page.png` | `the installed application is in Applications and its setup page opens` | |
| BRW-02 | AC-015, QR-004 | browser: a file over 100 MiB | same run | ENV-1 | Pass | same folder, `BRW-02-file-too-large.png` | `a file over 100 MiB shows: "The package file is larger than 100 MiB."` | hypothesis H-2 (a generic network failure instead of the node's reason) is disproved |
| BRW-03 | AC-008, REQ-010 | browser: a window with a paired phone's credential | same run | ENV-1 | Pass | same folder, `BRW-03-phone-window.png` | `phone credential: owner note shown=true, install controls=0` | |
| BRW-04 | REQ-001, REQ-008 | browser: zh-CN locale; the off note's link | same run | ENV-1 | Pass | same folder, `BRW-04-zh-cn.png`, `LST-01b-server-settings.png` | `BRW-04a` the link opens Server Settings → Basics; `BRW-04b` Chinese section text; `BRW-04c` no raw message key or placeholder | |
| BRW-console | all browser | browser console | same run | ENV-1 | Pass | same folder, `result.json` | `browser errors: none` (the 409, 400 and 413 resource errors are the refusals the probe causes on purpose and are filtered by name) | |
| REL-01 | AC-012, AC-014, SCN-007, REQ-013, REQ-015 | real devkit output → the repository's check and sign jobs → published assets → a built node | `node tickets/in-progress/applications-catalog/probes/api-release-emulation.mjs --worktree … --package-root … --repo … --workflow … --out <new empty folder>` | ENV-1 | Pass | `API-REL-01-release-emulation/result.json`, `run.log`, `gh-calls.log` | `Pass: …/result.json`; `PASS REL-01d: the release job's steps ran in order … the release holds applications-listing.json, applications-listing.json.sig`; `PASS REL-01e: the node verifies the released listing and shows Brief Studio 1.0.0 by Acme Test (status VERIFIED)`; `PASS REL-01f` Install from it; `PASS REL-01h` Update; `PASS REL-01i` another key → UNVERIFIED; `PASS REL-01l` the real release URL answers HTTP 404, a node with the built-in source shows UNREACHABLE | the documented `tar` of real devkit output also holds `./README.md` (docs say the file holds exactly one folder): REL-01a, a wording note (DOC-01); `gh` is a stand-in that records its calls |
| KEY-01 | REQ-002, residual 1 | built-in key and the published repository | `curl` of the public key file and release list; `probes/api-post-release-check.mjs` self-test | ENV-1 | Pass | `API-KEY-01-built-in-key-and-release-state.log` | `comparison (whitespace removed): identical`; `releases -> []`; self-test A fails today (`status: unreachable`), B2 passes (`status: verified entries: 0`) | the fingerprint in the source comment matches the published key. The real signed listing cannot be verified before the first release (OA-002); the script is delivery's post-release check |
| MUT-01 | AC-008, AC-013 | strength of the durable tests | `probes/api-mutation-checks.sh`: three mutations of the built `dist/`, each restored byte-identical | ENV-1 | Pass | `API-MUT-01-mutation-checks.log` | `M1 … × API-46-10`, `M2 … expected { replace: false, status: 200, …(1) } to deeply equal { replace: false, status: 403, …(1) }`, `M3 … × API-46-13`, `restored:` three times | the owner gate, the upload route's gate and the busy lock are each protected by a test that fails without them |
| BASE-01 | FU-004, FU-005, FU-007 | pre-existing environment failures | Reused: IMP-03, IMP-05, IMP-27 (they ran on the base `5dd41fbd33` and on the branch); own cause checks | ENV-1 | Pass | `API-BASE-01-pre-existing-failures.log` | `root reads a folder with mode 000`; `sqlite3 … not installed`; the web spec failed 3 of 4 alone-runs | environmental or timing; identical on the base; none touches this change. Out of scope: FU-004, FU-005, FU-007 |
| DOC-01 | AC-014, REQ-015 | the documents against the commands actually run | read `docs/custom-application-development.md`, `autobyteus-server-ts/docs/modules/application_listing.md`, `applications-repository/README.md` and ran their commands in REL-01 | ENV-1 | Pass | `API-REL-01-release-emulation/run.log` | `PASS REL-01a … entries outside applications/brief-studio/: ["./README.md"]` | one wording point for delivery: the docs say the released file "holds exactly one folder", yet the documented `tar -C dist/importable-package -czf … .` also packs the package root's `README.md`; the node and `check-listing` accept it. Say "one application folder under `applications/`" or exclude the file |
| GATE-01 | repository gates | licensing, artifact hygiene, secrets | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `scripts/check_secrets.sh 8c81c0bd0e..HEAD` | ENV-1 | Pass for two; `Not Tested` for the Secret Gate | `API-GATE-01-repository-gates.log` | `Licensing is consistent.`; `Repository artifact hygiene check passed.`; `secret gate: gitleaks is not installed` | gitleaks is not installed here. Instead I scanned `git diff 8c81c0bd0e..HEAD` for private-key blocks, provider key prefixes and bearer values: no match. Delivery runs the Secret Gate on a machine that has it (RELEASE.md) |
| FSB-01 | build parity (changed build inputs `autobyteus-web/generated/graphql.ts`, `autobyteus-web/package.json`) | the release job in a fresh clone | the generated `build-linux-arm64` job (see ENV-2) | ENV-2 | Pass; two steps host-limited | `API-FSB-01-fresh-start-build.log`, `API-FSB-01-fresh-start-job.log.gz` | `Lockfile is up to date`; `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` `[typecheck] PASS`; `Verified signed desktop release 1.5.15-beta.7 arm64`; `Packaged server startup validation passed`; `FRESH_START_JOB_DONE` `exit=0` | not run here: "Check native and signed-record units" (27 of 77 fail as uid 0: `Trusted login home required`, a known root limit) and "Verify … AppImage runs in a clean Ubuntu image" (no docker): `Not Tested`; signing with the real trust, notarization, macOS, x64 and Windows need the runner |
| DSK-01 | AC-015, SCN-008 | the real Electron build: Install from a file in the desktop window | `/root/.autobyteus-e2e/a46-session.sh node …/probes/api-desktop-probe.mjs --worktree=<worktree> --app=/tmp/a46-own/app/autobyteus --output-dir=<owned> --data-root=<owned>` | ENV-3 | Pass | `API-DSK-01-desktop-file-install/result.json`, `DSK-01-*.png`, `run.log` | `DSK-01h … every upload of the window carried the credential the shell attaches`; `DSK-01i … ["false:200","false:409","true:200","false:400"]`; `DSK-01c` installed; `DSK-01d` `Replace Configuration Probe? … Its data and configuration are kept.`; `DSK-01f` `The package could not be unpacked: TAR_BAD_ARCHIVE: Unrecognized archive format`; `DSK-01g` Remove | runs 1 and 2 were my probe's mistakes (wrong fixture field names; upload statuses matched by order); run 3 is the evidence. The window opens on the built-in source, so the section shows `The list of applications cannot be reached` (the real state until OA-002) while the file journey works. The OS file dialog itself is not driven: `setInputFiles` fills the file input |
| DSK-02 | AC-015 "works for a Docker node window too" | the desktop window bound to another node | — | — | `Next Round` | — | — | not run: it needs a second test-owned node, a setup-code exchange and the node switch in the window; the shell's credential attachment is by node origin (`nodeCredentialAttacher`, unit-tested) and DSK-01h proves it for the embedded node. It waits for the rebuilt desktop of the round that fixes F-1, which has to be run in the window anyway |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 (the list and its cards) | Yes | SRV-01, RU-08, BRW-04, REL-01e, RU-02 | Proven | |
| AC-002 (Install; the application appears and its setup page opens) | Yes | SRV-01, API-46-11, BRW-01b, REL-01f, DSK-01c | Proven | |
| AC-003 (a failed check installs nothing) | Yes | API-46-14, SRV-01, RU-02 | Proven | |
| AC-004 (Update keeps data, configuration, secret) | Yes | API-46-11, REL-01h, SRV-01 | Proven | |
| AC-005 (Remove clears the vault, keeps the data, any install kind) | Yes | API-46-11, API-46-15, API-46-18, DSK-01g | Proven | |
| AC-006 (no internet, bad signature) | Yes | API-46-16, REL-01i, REL-01l, DSK-01a, RU-08 | Proven | |
| AC-007 (needs a newer AutoByteus) | Yes | SRV-01, RU-08 (LST-07) | Proven | |
| AC-008 (owner-only, `NODE_ROUTE_NOT_PERMITTED`) | Yes | API-46-10, BRW-03, MUT-01, DSK-01h | Proven | |
| AC-009 (folder install; no GitHub option) | Yes | API-46-15, RU-08 (LST-08a), API-46-19 | Proven | |
| AC-010 (Extensions unchanged) | Yes | EXT-01, RU-03, RU-04 | Proven | |
| AC-011 (Applications off) | No | RU-08 (LST-01), BRW-04a, RU-05 | Proven | |
| AC-012 (developer override) | Yes | SRV-01, REL-01e, KEY-01 | Proven | |
| AC-013 (one action at a time; busy shown) | Yes | API-46-13, MUT-01, RU-08 | Proven | |
| AC-014 (documentation) | No | REL-01, DOC-01 | Proven, with the `README.md` wording note | |
| AC-015 (Install from a file; replace; works for a Docker node window) | Yes | API-46-17, API-46-18, BRW-02, DSK-01, RU-08 (LST-08b/c) | Proven for the embedded node; the Docker/other-node window is `Next Round` (DSK-02) | not run, see DSK-02; the node side of the route does not depend on which node the window uses |
| REQ-001 / SCN-001, the card action **Open** on an installed application | No | BRW-01a | **Not Proven (Fail)** | the card offers only Remove (F-1) |
| Residual 1 (a node verifies the real signed listing) | Yes (for the release) | REL-01, KEY-01 | `Only The User Can Check` until OA-002 | there is no `listing` release (`releases -> []`); I must not create one or use the key. The mechanism is proven with a throwaway key; `probes/api-post-release-check.mjs` is the check for delivery after the release |
| Residual 2 (a phone credential on every listing and package operation and on the upload, against a real node) | Yes | API-46-10, BRW-03, MUT-01 | Proven | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 92% | every AC above is proven by a direct case except the Open action (F-1) and the real signed listing (OA-002) | F-1; the real listing | the F-1 fix and its case; the post-release check |
| Changed-boundary execution directness | 94% | 97% | built node over real HTTP, real files and archives, real vault and registry, a real browser, the real Electron build | none of the cases uses the real GitHub release | OA-002 |
| Cross-boundary integration realism and mock gap | 90% | 94% | API-46-10…19, REL-01, EXT-01, DSK-01 | the publisher is a loopback HTTPS stand-in; `gh` is a stand-in; keys are throwaway | the post-release check |
| Environment, configuration, identity, and fixture fidelity | 92% | 95% | real phone pairing, own roots, a fresh clone build, own UID and display | Linux arm64 root container only; no macOS, Windows, x64 or Docker | a run on the runner or a Mac |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 96% | API-46-10…19, MUT-01, EXT-01 | a download over 100 MiB is covered by the implementation's unit test only | none needed |
| User-surface, browser, and desktop-shell confidence | 85% | 91% | BRW-01…04, RU-08, DSK-01 | the Open action is missing (F-1); the window bound to another node is not run (DSK-02); no native file dialog; Linux only | the F-1 fix; DSK-02 in the next round |
| Durable regression coverage quality and relevance | 90% | 95% | three new durable files, shared harness, MUT-01, EXT-02 | the browser probe is a repository probe, not a vitest suite | none needed |

- Overall post-repository confidence: 91% (unweighted mean of the seven scores: 90, 94, 90, 92, 95, 85, 90 = 636 / 7 = 90.9)
- Overall final confidence: 94% (92, 97, 94, 95, 96, 91, 95 = 660 / 7 = 94.3)
- Calculation method: the mean of the seven category scores, each set from the cases named beside it; a category's score drops for every critical behavior it cannot show with direct evidence.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` for the acceptance criteria; the real signed listing is `Only The User Can Check` until OA-002
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%): the failing Open action, the unreleased listing and the unrun other-node window hold it back
- Confidence-limiting residual risks: F-1; the first release (OA-002) and the post-release check; DSK-02; platforms other than Linux arm64

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Browser`, `Lifecycle`, `Project Desktop Validation`, `Live API`
- Confidence gap or residual risk it addresses, and the expected gain: the user-surface and desktop-shell category (85% after the repository cases → 91%), the release path (REL-01), the build parity of the changed build inputs (FSB-01)
- Browser validation needed, and why or why not: yes; the Applications section is a rendered surface, and F-1 and H-2 can only be seen there
- If `Not Required`: not applicable
- If `Blocked`: not applicable

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: an isolated instance of the unpacked Electron app built in FSB-01 (not `--from-worktree`, because the fresh clone is under `/root`), as an unprivileged UID in its own `Xvnc :187`, driven by Chromium remote debugging; deviation: DSK-02 not run
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: BRW-01…04, RU-08; shell-specific: DSK-01 (the shell attaches the owner credential to the window's uploads; the `file://` renderer reaches its node; the packaged server starts: FSB-01)
- Effect on any already-running desktop application: `None` (the user's server on port 8000, display `:99` and `~/.autobyteus` were not touched; every process, port, display and data root of this run is mine and removed)
- Behavior not directly proven and its confidence consequence: the window bound to another node (DSK-02), the native file dialog, macOS and Windows: the user-surface score stays at 91%

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Directly Usable — No Migration` (a registry as the released version wrote it is read as it is; GitHub-era rows are not read and are dropped by the next write: DEC-015)
- Representative existing data used: a registry written while the node was stopped, with the released rows' extra fields and a GitHub-era row (API-46-19)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: API-46-19 (direct use, the unreadable row logged as `APPLICATION_PACKAGE_RECORD_NOT_READ` and dropped), API-46-12 (rows written by this version survive a restart and hold only the contract fields)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: a registry written by a version older than the released one; none exists in the approved basis

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts` | Added (10 tests) | API-46-10…19 | — |
| `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` | Added (shared harness: loopback HTTPS publisher, built node, restart, phone pairing, upload, hand-made tar) | all of the above, SRV-01, EXT-01 | — |
| `autobyteus-server-ts/tests/e2e/applications/application-listing.e2e.test.ts` | Updated (imports the shared harness; no assertion changed; header) | SRV-01 | — |
| `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | Added (7 tests) | EXT-01 | — |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated (BRW-01a/b, BRW-02, BRW-03, BRW-04a/b/c, console filter) | BRW-01…04 | — |
| `TESTING.md` | Updated (a bullet on the signed-list harness) | — | — |

- Added or updated paths attached for proportional test-code review: `Yes` (the handoff names these paths and the commit)
- Diff or repository evidence supplied for removed paths: `Not Applicable` (nothing removed)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| GitHub release `listing` of `AutoByteus/autobyteus-applications` | a loopback HTTPS publisher with a self-signed certificate (`NODE_EXTRA_CA_CERTS`) and the developer override | the release does not exist before OA-002; the real signing key is the founder's backup and must not be opened | the built-in key against a real signed listing is unverified until the first release; `probes/api-post-release-check.mjs` closes it |
| `gh` CLI in the release workflow | a stand-in that records its calls into a local release store | creating a release is delivery's and the founder's | the workflow's `gh` calls are checked as calls, not on GitHub |
| Signing keys | throwaway Ed25519 keys | no real key may be used | none beyond the one above |
| A paired phone | the real pairing exchange over HTTP, no device | no device | the credential is real; the phone UI is not used |
| The OS file dialog | `setInputFiles` on the file input | a native dialog cannot be driven here | the dialog itself is not exercised |
| The published Extensions catalog | the dev-catalog override | the one Linux-arm64 extension there changes networking | the real catalog is not fetched; the code path is the same |
| Docker, macOS, Windows, x64 | not available | no such machine or tool | `Not Tested` where named |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| built nodes, publishers and runtime roots of the vitest suites | Yes | `disposeHarness` in `afterAll` | removed; no process left |
| browser probe node, Nuxt dev server, Chromium, temp root | Yes | the probe's own cleanup; an earlier crashed run's orphans (pids 64243, 64244, 64379, 64380, 64095, temp root `/tmp/autobyteus-app-listing-probe-2IN5vW`) were killed and removed by me | removed |
| `dist/` mutations of MUT-01 | Yes | restored from backup, compared byte-identical | restored |
| REL-01 run folders `/tmp/api46-rel/` | Yes | evidence copied, folder deleted | removed |
| fresh clone `/root/.autobyteus-e2e/a46/fresh` (1.3 GB+) | Yes | evidence copied, folder deleted (a next round builds again from its own commit) | removed |
| Electron instance, `Xvnc :187`, `/tmp/a46-own` (app copy, data roots, outputs) | Yes | stopped through the launcher; the wrapper stopped Xvnc; no process left (checked with `ps`) | the folder is deleted | removed |
| the user's running AutoByteus (pid 12774, port 8000, display `:99`) | No | never touched | unchanged |
| the self-test publisher of KEY-01, the scratch folder `/tmp/api46-ext` and `/tmp/api46-*` logs | Yes | stopped by pid; folders deleted | removed |

## Preliminary Classification (On `Fail`)

**F-1 (BRW-01a): the installed application's card has no Open action.** `Design Impact` (recommended owner: Solution Designer for the card-action map, then Implementation Engineer). Evidence: `requirements-doc.md` lists the card actions "Install / Update / Remove / **Open**" (Required screens and states) and SCN-001 ends "installed → Open/setup"; `design-spec.md`'s action map (rows for SCN-001…003) names only Install, Update and Remove; `ApplicationListingCard.vue` offers only those; the implementation handoff says "installed with Open"; `LST-03-installed.png` and BRW-01a show `["Remove"]` only. The user can still reach the application from the Applications list, so nothing is lost, but the approved requirement is not met. The fix is small (an Open action on the installed card in en and zh-CN that opens the application, plus a corrected handoff statement). It would be a `Local Fix` if the designer confirms the requirement stands and the design only omitted it, and a `Requirement Gap` if the intent was that the Applications list is where an application is opened. The failure-origin review decides.

Findings that are not failures: the documentation wording on `README.md` in the released file (DOC-01); two host-limited steps of the release job; the Secret Gate script cannot run here.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): REQ-001/SCN-001 Open action (`Not Proven`, F-1); the real signed listing (residual 1, `Only The User Can Check` until OA-002); AC-015 for a window bound to another node (DSK-02, `Next Round`)
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None` (the one check that cannot run before OA-002 is the real listing; it is delivery's post-release check, not an evidence decision)
- Preliminary classification and recommended owner (on `Fail`): F-1 `Design Impact`, Solution Designer for the action map, then Implementation Engineer; failure-origin review requested from the Code Reviewer
- Next recipient from `get_handoff_rules` (`Blocked`: none): see the handoff message
- Notes: pre-existing failures FU-004, FU-005 and FU-007 are out of scope (BASE-01). Delivery inherits: (1) after OA-002 run `env -u AUTOBYTEUS_APPLICATIONS_LISTING_URL -u AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY node tickets/in-progress/applications-catalog/probes/api-post-release-check.mjs --expect-entries 0` from the repository root after a build: it must print `status: verified entries: 0` and `PASS`; (2) the 173-commit merge of `origin/personal` (six files changed on both sides) needs its own rerun plan; (3) the Secret Gate needs a machine with gitleaks; (4) the `README.md` wording point.
