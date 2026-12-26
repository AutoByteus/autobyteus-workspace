# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review Pass (CRR-001)
- Prior round reviewed: none
- Base merged since the prior round: `No` (first round; `origin/personal` `a7fef927d4`)
- Deviations from the investigation's plan, and why: API-11 added (catalog check after the test edits); DESK-04 restarted the VM's app once with a DevTools port, because the node refuses a call without the window's credential; WSL-01 ran twice, the first time stopped by the VM's `/tmp` quota.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `ad27ceeaf1` (product sources equal `576623eb15`) | Ubuntu 26.04 host | Node 22.23.2; built server `dist/`; Google Chrome headless for the probe | `env -i`, scratch HOME, test-owned data roots, loopback only, no model, no key |
| ENV-2 | `ad27ceeaf1` | `ubuntu:22.04` container | Node 22.23.2, pnpm 10.28.2, Go 1.27.4, uid 1000 | fresh clone, build-only trust |
| ENV-3 | ENV-2's AppImage over a released `v1.5.21-beta.14` managed install | QEMU/KVM Ubuntu 26.04 VM, GDM, GNOME Shell 50.1 and Plasma 6.6.7, both Wayland | the packaged app, opened from the desktop | test-signed catalog through the developer override; Desktop Control packed from `ae4dba9` (2.0.0) and `c22e863` (2.0.1; 2.0.2 is a renumbered copy) |
| ENV-4 | `ad27ceeaf1` | the same QEMU/KVM Ubuntu 26.04 VM, its own Docker 29.1.3 | Node 22.23.2 on the VM; the image carries its own Node | `git archive` of the commit without `tickets/`; `TMPDIR` on the VM's disk |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-07 | unchanged behavior around the change | unit, integration, web, Electron, scripts | `key-*` file lists of the eight extra groups (`pnpm test-catalog:files`), run under `env -i`: server `vitest run` (unit and integration files together), `test:electron`, `test:nuxt --maxWorkers=2`, `node --test`, `python3 -m unittest` | ENV-1 | `Pass` (one failure that is red on the base) | `API-07-server.log`, `API-07-electron.log`, `API-07-web-nuxt.log`, `API-07-web-settings-catalog-alone.log`, `API-07-starter-wsl.log`, `API-07-scripts-node.log`, `API-07-scripts-python.log` | server `Tests  625 passed (625)`; Electron `378 passed \| 11 skipped (389)`; web `1 failed \| 1461 passed \| 2 skipped (1464)`; `# pass 105`; `# pass 172`; `Ran 326 tests` `OK (skipped=8)` | The web failure is the server-setting descriptions catalog: neither side is in this diff, both keys are missing on `a7fef927d4`; already filed and sent (autobyteus-69 `FU-003`). Go files of `build-release` run in FRESH-01 |
| API-01 | gates | whole tree | `IMP-01`, `IMP-02`, `IMP-05`, `IMP-07` | | `Pass` (`Reused`) | | | No file outside `tickets/` changed since `576623eb15` |
| API-02 | UC-001 to 011 | server and web | `IMP-03`, `IMP-04`, `IMP-06` | | `Pass` (`Reused`) | | | Same; server sources equal `d1ac2769b7` |
| API-03 | UC-001 to 003; AC-001 to 003; QR-002 | real GNOME Shell 46, 48, 49, 50 | `IMP-08` | | `Pass` (`Reused`) | | | The reader is unchanged since `d1ac2769b7` |
| API-04 | UC-007; AC-008 | released v1.5.21-beta.14 reader | `IMP-09` | | `Pass` (`Reused`) | | | Released code does not change |
| API-05 | AC-002 to 004, 013 | rendered card, en and zh-CN, both windows | `IMP-10` | | `Pass` (`Reused`) | | | Card and texts unchanged since `d1ac2769b7` |
| API-06 | UC-009; AC-011 | extensions repository | `IMP-12` | | `Pass` (`Reused`) | | | `c22e863` is still the head |
| API-08 | UC-010 and unchanged behavior | built node | the ungated end-to-end files of the extra groups that name extensions, in one `vitest run` with API-09 and API-10 under `env -i` | ENV-1 | `Pass` | `API-08-09-10-server.log` | `Test Files  7 passed (7)`, `Tests  46 passed \| 7 skipped (53)` | The 7 skipped are gated cases of `agent-semantic-memory`. The seven `computer*-live` files need a Computer Engine machine and were not run: the engine's availability rule is unchanged |
| API-09 | UC-006, UC-004; AC-004, 007 | built node, restarted in another session and with no desktop | EXT-01i in `extension-signed-catalog.e2e.test.ts` | ENV-1 | `Pass` | `API-08-09-10-server.log`; `API-09-10-server-typecheck.log` | `✓ EXT-01i signed in to another desktop, an installed extension stays and what does not fit is not offered`; `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` | The type check covers both edited test files (API-09, API-10) |
| API-10 | UC-010 | application status of a node | `application-required-extension-service.test.ts`, the desktop assertion | ENV-1 | `Pass` | `API-08-09-10-server.log`; `API-10-unit.log` | `application-required-extension-service.test.ts (9 tests)` | The first run failed by my mistake: the assertion used the made-up test platform, and only Linux is asked about its desktop (`API-10-unit.log`) |
| API-11 | gates | test catalog | `node scripts/test-catalog/check.mjs` | ENV-1 | `Pass` | `API-11-test-catalog-check.log` | `check:test-catalog: 3801 test files in 66 groups, 723 folder lines; OK` | Run because two existing test files were edited |
| WEB-01 | UC-010; AC-002, 013 | application notice, Extensions card, agent's Extensions field, en and zh-CN, this node and a second node | temporary probe: built node started as a "KDE with Wayland" session, signed stand-in catalog, Nuxt dev server, headless Chrome (`web01-probe.mjs`, shortened from the required-extensions probe) | ENV-1 | `Pass` | `WEB-01-probe.log`, `WEB-01-backend.log`, `WEB-01-frontend.log`, `WEB-01-result.json`, `WEB-01-application.png`, `WEB-01-application-zh.png`, `WEB-01-application-second-node.png`, `WEB-01-agent-detail.png`, `WEB-01-agent-detail-zh.png`, `WEB-01-extensions-card.png`, `WEB-01-extensions-card-zh.png`, `WEB-01-agent-edit.png`, `WEB-01-agent-edit-zh.png` | `Desk Thing isn't available on this computer.`; card `Works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.` with no Install; agent field `Not available on this node.` | Temporary: the durable probe covers this rendering path and only the reason's value is new, which API-10 holds. No browser errors |
| FRESH-01 | build inputs (generated types, `docker/wsl`) | release job "Build Linux x64" | fresh clone; `job.sh`, the job's steps in order in `ubuntu:22.04`; the clean-image step on the host's Docker | ENV-2 | `Pass` | `FRESH-01-release-job.log`, `FRESH-01-clean-image.log` | `=== STEP: JOB COMPLETE`, `Packaged server startup validation passed`, `Verified the AppImage runtime loads and extracts AppRun in a clean ubuntu:24.04 image without libz.so` | |
| DESK-01 | UC-001; AC-001 | packaged app on a real GNOME 50 Wayland session | open the app from GNOME's search; Extensions; Remove; Install | ENV-3 | `Pass` | `DESK-01-a-gnome-card-offers-install.png`, `DESK-01-b-gnome-installed-2.0.1.png`, `DESK-01-node-environment.log` | card `Desktop Control 2.0.1 Not installed` with Install, then `Not allowed yet.` installed | The packaged node has the session's two variables and `gnome-shell --version` answers there |
| DESK-02 | UC-001 for an existing user; AC-001 | released beta.14, then this build over it | install the released app with its own installer; Install 2.0.0; quit; put the new AppImage in the managed install; publish 2.0.1; open; Update | ENV-3 | `Pass` | `DESK-02-a-released-beta14-with-2.0.0.png`, `DESK-02-b-new-build-offers-update.png`, `DESK-02-c-updated-to-2.0.1.png` | `Update to 2.0.1` offered, then version `2.0.1` with no update badge | The offer needs the read "GNOME 48 or newer with Wayland" |
| DESK-03 | UC-006; AC-007 | real session switch GNOME to Plasma | log out; publish 2.0.2; sign in to Plasma (Wayland); open the app; Off; On; Remove | ENV-3 | `Pass` | `DESK-03-a-kde-installed-no-update.png`, `DESK-03-b-kde-off.png`, `DESK-03-c-kde-on.png` | 2.0.1 stays with `Not available on this desktop.`, no Update although 2.0.2 is served; `Off`; Remove deletes its folder | |
| DESK-04 | UC-002; AC-002 | packaged app on a real KDE Wayland session | the card after Remove; `installExtension` asked from the window | ENV-3 | `Pass` | `DESK-04-kde-card-after-remove.png`, `DESK-04-direct-install.log` | `Works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.`, no Install; `EXTENSION_NOT_AVAILABLE` with the same sentence | GNOME Shell is installed beside Plasma and is not what counts. The direct call used a DevTools port on the VM's app, since the node needs the window's credential |
| WSL-01 | UC-012; AC-013 (the rule in the real Windows archive) | the release job's archive step: the node inside the exported WSL image | `bash scripts/release/build-wsl-archive.sh`, which ends by running `docker/wsl/check-archive.sh` on the rejoined archive; then a control copy of the gate with the desktop expectation changed | ENV-4 | `Pass` | `WSL-01-wsl-archive.log`, `WSL-01-control.log`, `WSL-01-first-attempt-tmp-quota.log` | `SCRIPT EXIT 0`, `bytes: 2808880273`, `unpackedBytes: 7058243584`; control `+ 'desktop'` `- 'container'`, `CONTROL EXIT 1` | The gate asserts no desktop is read, the Computer Engine entry is available and an entry needing GNOME is `desktop`. A first attempt stopped at rejoining the parts on the VM's `/tmp` quota, before the gate; rerun with `TMPDIR` on the VM's disk |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | DESK-01, DESK-02, API-03, API-09 | `Proven` | |
| AC-002 | Yes | DESK-04 (KDE, packaged app), WEB-01, API-05 (card, GNOME 50.1 with X11), API-03 (refusal with X11, real GNOME Shell) | `Proven` | |
| AC-003 | Yes | API-03 (GNOME Shell 46.0 on Ubuntu 24.04) | `Proven` | |
| AC-004 | Yes | API-09 | `Proven` | |
| AC-005 | No | API-02 | `Proven` | |
| AC-006 | No | API-02 | `Proven` | |
| AC-007 | Yes | API-09, DESK-03 | `Proven` | |
| AC-008 | Yes | API-04 | `Proven` | |
| AC-009 | Yes | API-02, API-09 (file also holds EXT-01h, unknown key on a built node) | `Proven` | |
| AC-010 | Yes | API-02, API-07 | `Proven` | |
| AC-011 | Yes | API-06 | `Proven` | |
| AC-012 | Yes | — | `Not Proven` | After release by the requirements' own verification intent (Delivery, published artifacts): the public catalog does not carry `requires` until the release. Not reachable from a ticket branch |
| AC-013 | Yes | WSL-01, API-05 (card in both windows) | `Proven` | The Windows app itself was not run (no Windows here); the rule ran in the real archive and the card was rendered for both windows |

## Validation Confidence Scorecard (Mandatory)

Post-repository: API-01 to API-11 (with the reused implementation checks). Final: adds WEB-01, FRESH-01, DESK-01 to 04 and WSL-01.

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85 | 97 | API-02 to 06, 09; DESK-01 to 04; WSL-01 | AC-012 is provable only after release (Delivery) | the published catalog on the released beta |
| Changed-boundary execution directness | 85 | 98 | API-03, API-09 (built node); DESK-01 to 04 (packaged app reads the desktop); WSL-01 (gate in the real archive) | negligible: the Windows app's own window was not run | a Windows host |
| Cross-boundary integration realism and mock gap | 80 | 95 | DESK-01 to 04: app, node environment, GNOME Shell, manager, window on real sessions; WEB-01 (node, second node, window) | the catalog is test-signed and local; 2.0.2 is a renumbered 2.0.1 | the published catalog |
| Environment, configuration, identity, and fixture fidelity | 80 | 95 | DESK (GDM sessions, released beta installed by its installer); FRESH-01 (release job's image and steps); API-03 (GNOME 46, 48, 49 in containers) | a virtual machine, not a physical computer; GNOME below 50 only in containers | other physical distributions |
| Failure, edge-case, lifecycle, and recovery evidence | 90 | 95 | API-09 (restart in another session and with none), API-02 (reader failures, unit), DESK-02 (upgrade), DESK-03 (session switch), DESK-04 (refusal) | a hanging `gnome-shell --version` is proven with a stand-in only | nothing material |
| User-surface, browser, and desktop-shell confidence | 80 | 95 | API-05, WEB-01 (en, zh-CN, both windows); DESK-01 to 04 (packaged app on GNOME and KDE) | the Windows app's own window | a Windows host |
| Durable regression coverage quality and relevance | 95 | 95 | API-09 (EXT-01i), API-10, the implementation's unit and web tests, the archive gate (WSL-01 control shows it can fail) | the packaged app's hand-over of the session to its node has no automated test: it needs a real desktop session | a desktop lane, outside this ticket |

- Overall post-repository confidence: 85%
- Overall final confidence: 95.7%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` for every criterion provable before release. AC-012 is assigned to Delivery after release by the approved requirements and is outside this gate
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the Windows app itself was not run; the published artifacts exist only after release; the two build-only GitHub runs need a pushed branch

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode (`Browser`/`Live API`/`Project Desktop Validation`/`CLI`/`Lifecycle`/`Worker or Distributed`/`Other`/`None`): `Project Desktop Validation`, `Browser`, `CLI` (release job and archive step)
- Confidence gap or residual risk it addresses, and the expected gain: after the repository cases nothing showed that the packaged app's node can read a real desktop, that a released install updates, that a real session switch behaves, that the release build still works from a fresh clone, or that the rule holds in the real Windows archive. Gain: 85% to 95.7%
- Browser validation needed, and why or why not: yes, for UC-010 (WEB-01): an application's status and an agent's Extensions field with the new reason
- If `Not Required`: the cases that already exercise the real changed boundary: `N/A`
- If `Blocked`: the exact unavailable dependency or access, and what you tried: `N/A`

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: as planned (release-job AppImage over the released managed install, opened from the desktop). Added under DESK-04: one restart with a DevTools port inside the VM to make the direct install call, because the node refuses a call without the window's credential.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: WEB-01, API-05 (web); DESK-01 to DESK-04 (packaged app, environment handed to the node, restart in another session).
- Effect on any already-running desktop application: `None`. Everything ran in the VM; the user's node on port 29695 and his containers were not touched.
- Behavior not directly proven and its confidence consequence: the Windows app's own window (no Windows); the same card is rendered for that window (API-05).

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`.
- Representative existing data used: Desktop Control 2.0.0 installed by the released v1.5.21-beta.14 in its own data folder.
- Approved transition followed without an unnecessary migration: `Yes`.
- Cases proving the direct-use outcome: DESK-02 (the new build read it, showed it installed and updated it).
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`.
- Residual untested persisted-data risk: none found.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | `Updated` (EXT-01i added; the session variables moved into an object the case can change; file header) | API-09 | |
| `autobyteus-server-ts/tests/unit/application-platform/application-required-extension-service.test.ts` | `Updated` (one assertion for another desktop) | API-10 | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The public extension catalog | test-signed catalog through the developer override | the real one cannot carry `requires` before release | AC-012 stays for delivery |
| Desktop Control 2.0.2 | 2.0.1 renumbered | no newer release exists | none: only the version differs |
| Desktop session on a node (EXT-01i, WEB-01) | `XDG_*` given to the built node | deterministic; DESK-01 to 04 use real sessions | none material |
| Physical computer | QEMU/KVM virtual machine | the user's desktop is off limits | none material: GDM, both real desktops |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| QEMU/KVM VM and `/var/tmp/ab94-vm` (disk, cloud image, key, password file, shots, released AppImage), with the Docker images built inside it | `Yes` | powered off, folder deleted | removed; no process and no listener left |
| Host image `ab94-release-job:run` and its two build cache records | `Yes` | removed by name and by record ID | host images as before the run |
| Host container `ab94-fresh` | `Yes` | removed after FRESH-01 | removed |
| Scratch `scratch-ab94-api-e2e-d7df8b2394` (two clones, packed extension versions, test catalog and its keys, probe and VM scripts) | `Yes` | deleted | removed |
| WEB-01 processes (built node, Nuxt dev server, headless Chrome) and temporary test homes under `/tmp` | `Yes` | stopped and removed by the probe and the run wrapper | none left |
| Another role's `scratch-ab94`, `/tmp/ab94-proto.txt`, `/tmp/ab94_edit.py`; the user's two node containers and port 29695 | `No` | none | untouched |
| Untracked `autobyteus-application-{backend-sdk,sdk-contracts}/dist/` in the worktree (build output) | `No` | left in place | not committed |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): AC-012 (after release, Delivery's by its verification intent). No user-only part and no accepted risk
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (proportional test-code review)
- Notes:
  - For Delivery, before the merge (the diff changes `autobyteus-server-ts/docker/wsl/check-archive.sh`; DESIGN.md rule 12, RELEASE.md): the desktop build-only run (`pnpm release:test --ref <branch>`) and the Server Docker Release build-only run, both on the pushed branch.
  - For Delivery, at and after release: AC-012 on the released beta with the public catalog; release order AutoByteus beta, then the Desktop Control 2.0.1 package, then the catalog.
  - The web setting-descriptions test red on the base is already filed (autobyteus-69 `FU-003`); no new follow-up from this round.
  - Seen once, not investigated and not filed: the VM's app, started as a systemd user unit for DESK-04, took over 90 s to stop. A user does not start it that way, and nothing shows it is a product problem.

