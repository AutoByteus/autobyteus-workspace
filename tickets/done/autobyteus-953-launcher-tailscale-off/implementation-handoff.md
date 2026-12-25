# Implementation Handoff: autobyteus-953, the Docker launcher with Tailscale switched off

## Upstream Artifact Package

All in this ticket folder.

- Upstream review applicability and handoff-rule result: independent architecture review not selected (`Small` / `Low`); the Solution Designer handed the design straight to implementation.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/docker-missing-address-probe.sh` and `.log`, `evidence/computer-has-address-probe.sh`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

Both launchers (bash and PowerShell):

1. The Tailscale address is used, for publishing and in the access code, only while this computer has it. Bash reads `ip -4 addr show` and `ifconfig`; PowerShell binds a socket to the address without listening.
2. A refusal for a missing address (three wordings: macOS, Linux, Windows) is no longer taken for a taken port: one `docker run`, then an error with Docker's text and the cause in plain words.
3. The final `docker run failed` error says the node has no container, its named volumes are kept, and the same command starts it again.
4. Launcher revision 3, so installed launchers print the reinstall notice.

Also: offline tests, Windows smoke and workflow, one sentence in `autobyteus-server-ts/docker/README.md`, NA-4 / NAS-27 wording in `node_access_model.md`.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: two small helpers and one error path per launcher; no new file in the launcher, contract, stored field or option. No escalation trigger was hit: the change only stops publishing on an address, the state file is unchanged, and no second container is kept.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: Tailscale off publishes on `127.0.0.1` only | `start_node` → `publish_addresses` → `host_tailscale_address` → `computer_has_address` (`bash/container-config.sh`); `Start-Node` → `Get-PublishAddresses` → `Get-HostTailscaleAddress` → `Test-ComputerHasAddress` (`powershell/ContainerConfig.ps1`) | Done. One run, saved port and volumes kept |
| UC-002 | Changed: a node left without a container starts again | Same path; `start_node` runs with the saved port | Done |
| UC-003 | Passing through: Tailscale on publishes both addresses | Same path, address present | Unchanged: same list, order and config hash, so the update recreates no node by itself |
| UC-004 | Changed: one attempt and a clear error | `is_missing_address_failure`, `is_bind_failure`, end of `start_node` (`bash/docker-runtime.sh`); `Test-MissingAddressFailure`, `Test-BindFailure`, end of `Start-Node` (`powershell/DockerRuntime.ps1`) | Done. In bash the error carries one extra line (FU-002) |
| UC-005 | Passing through: a taken port is retried | Same loop | Unchanged; the last error has the new sentence |
| UC-006 | Changed: the code carries the local-network address | `access_code_published_address` (unchanged) falls back when `host_tailscale_address` prints nothing | Done |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Launcher: `scripts/public/docker/autobyteus-docker.d/{bash/{container-config,docker-runtime}.sh, powershell/{ContainerConfig,DockerRuntime}.ps1}`; revision in both entry scripts and `launcher-revision.json`
- Tests: `scripts/tests/test_public_docker_launcher_published_address.py` (new); fakes in `..._shared_workspace.py`; `..._access_code.py`, `..._revision.py`, `..._update.py`
- Windows: `scripts/tests/windows/{launcher-access-code-smoke.ps1, docker.ps1, tailscale.ps1 (new)}`, `.github/workflows/docker-launcher-windows.yml`
- Docs: `autobyteus-server-ts/docker/README.md`, `autobyteus-server-ts/docs/design/node_access_model.md`

## Important Assumptions

- The Linux and Windows refusal wordings are the operating systems' standard texts; only the macOS one was measured (R-1). An unknown wording gives today's retries, then the new "volumes are kept" error.
- A computer with neither `ip` nor `ifconfig` gets no Tailscale publish. That errs on the side of publishing less (QR-001).

## Known Risks

- **Windows PowerShell 5.1 (FU-003). Read this one.** Under 5.1 the PowerShell launcher cannot create a node, before or after this change: it stops at its first probe of a missing container. The README's Windows install line and the installed `autobyteus-docker.cmd` both run 5.1. **So AC-008 is proved for PowerShell 7 only** (the Windows workflow's shell). I found it with a 5.1 case on the runner (`IMP-05`), removed that case, and left the launcher as it was there: fixing it means handling stderr for every Docker call, which is outside this ticket.
- **FU-002.** Bash `run_container` hides a refused `docker run`, so the final error has an extra `container <name> did not reach running state (...)` line between Docker's text and the cause. The design's example shape has no such line. Retry decision and messages are right; no criterion fails.
- **`docker start` path.** If the address vanishes between the check and `docker start` of a stopped node, the error stays `docker start failed: <Docker's text>` without the plain-words cause, as the design says ("stays as it is"). The container is kept, no other port is tried.
- **VPN port taken between its check and the run** keeps its own message, without the "volumes are kept" sentence (preserved behavior).
- R-2: after switching Tailscale, the next command recreates the node's container (intended; in the README).
- **For delivery:** no release is needed, the merge into `personal` publishes the launcher. Installed launchers are local copies, so the user has to run the install command again; please say so in the result.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Reviewed root-cause classification: `Local Implementation Defect`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: both users of the address still go through one function per launcher.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the Windows smoke's `if (-not $tailscale)` guards)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Size guardrails: `Yes`. Largest changed source file 444 non-blank lines (`docker-runtime.sh`); launcher diff +47 / −12
- Notes: none

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it: `Yes`. State files are read and written as before; `CONFIG_HASH_VERSION` unchanged.
- Migration: none

## Environment Or Dependency Notes

- No launcher ran against a real Docker daemon; the user's nodes were not touched.
- `pnpm install --frozen-lockfile --offline` in the worktree (for the boundary test and the gates); no lockfile or manifest change.
- PowerShell 7.7.1 (portable, temporary folder) for the local PowerShell cases.
- The Solution Designer's document commit `3c518ba8fd` is now `b0ce90de33`: I reset its author before the first push, because the address git had guessed held this computer's name and the repository is public. Same tree.

## Test Impact Plan

Recorded with this handoff.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `build-release` | `scripts/` holds the launcher and its tests | A behavior replaced |
| `others` | Always run | — |

Unaffected areas:

- Server and web code is unchanged (no `.ts`, `.vue`, `.js` or `.mjs` file in the diff): `node-access`, `remote-access` and every other feature group. Their tests run the server or the app, not a launcher.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Launcher files | `git grep -l 'public/docker'` over test files | the launcher tests, `test_docker_build_context_sources.py`, `dockerNodeLauncherCommands.spec.ts` (install URLs only) |
| Launcher revision | `git grep -l 'launcher-revision\|LAUNCHER_REVISION'` | revision, update and shared-workspace tests, Windows smoke |
| Address and bind functions | `git grep -l` for the bash and PowerShell names | none by name |
| Docs edited | `git grep -l 'node_access_model\|docker/README'` | `node-access-boundaries.test.ts`, shared-workspace tests; three node-access e2e files and one server-lifecycle test name the doc in comments only |
| Workflow and smoke | `git grep -l 'docker-launcher-windows\|launcher-access-code-smoke'` | `..._access_code.py` |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `..._published_address.py` | `build-release` | `Add` | AC-001 to AC-007 | The defect and each criterion |
| `..._shared_workspace.py` | `build-release` | `Needs Update` | AC-004 | A published Tailscale address now needs an interface that has it |
| `..._access_code.py` (NAS-32) | `build-release` | `Needs Update` | AC-004 | Same |
| `..._revision.py`, `..._update.py` | `build-release` | `Needs Update` | AC-009 | Hard-coded revisions; they read the current one now |
| Windows smoke | `build-release` | `Needs Update` | AC-008 | New cases; guards removed |
| `..._stop.py`, `..._vpn.py`, `..._state_ownership.py`, `test_docker_build_context_sources.py` | `build-release` | `Still Valid` | UC-005, preserved | Behavior unchanged |
| `node-access-boundaries.test.ts` | `others` | `Still Valid` | NAS IDs | Reads the edited design doc and the launcher test names |

- Selected to run: IMP-01 to IMP-04, IMP-06 to IMP-08

## Checks Run

Evidence files are in `evidence/`. The local machine was heavily loaded (load 25 to 55); no case timed out.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | New test file against the base launcher | tests `410131b1cd`, launcher `6a569d8bd7` | macOS, fake Docker | base launcher | AC-001 to AC-007 | `Fail` as expected (red) | `IMP-01-new-tests-on-base-launcher.log` | `FAILED (failures=11, errors=2)`; AC-001 shows `retrying with fresh ports (attempt 5/5)`. The one test that passes there is AC-004, preserved behavior |
| IMP-02 | All `test_public_docker_launcher_*.py`, with `pwsh` on PATH | `35b4cc69a1` | macOS, fake Docker | both launchers | AC-001 to AC-007, preserved | `Fail`: 109 pass, 1 stale test, 0 skipped | `IMP-02-launcher-suite.log` | `Ran 110 tests`, `FAILED (failures=1)`: the update test published revision 3 as "newer" |
| IMP-02 (rerun) | Update and revision test files | `410131b1cd` | same | the fixed test | AC-009 | `Pass` | `IMP-02-update-and-revision-rerun.log` | `Ran 11 tests` `OK` |
| IMP-03 | Revision-2 launcher runs `status`, `upgrade --all` with this change's revision file published | `410131b1cd` | macOS, fake Docker | revision notice | AC-009 | `Pass` | `IMP-03-previous-revision-notice.log` | `(revision 3; this one is 2). Reinstall it:` twice |
| IMP-04 | Windows workflow on the ticket branch, [run 51746149988](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/51746149988) | `35b4cc69a1` | windows-latest, PowerShell 7.6.11, fake Docker | PowerShell launcher, smoke, workflow | AC-008 | `Pass` | `IMP-04-windows-run-51746149988.log` | `All launcher access-code checks passed.`; `Tailscale off: new-container runs the node once`. Nothing it runs changed after `35b4cc69a1` |
| IMP-05 | A 5.1 case in an earlier run of the workflow | `8fcd46d98a` | windows-latest, Windows PowerShell 5.1 | PowerShell launcher under 5.1 | FU-003 | `Fail` (older defect) | `IMP-05-windows-powershell-51.log` | `at Test-ContainerExists, ... DockerRuntime.ps1: line 9` |
| IMP-06 | `node-access-boundaries.test.ts` under `env -i` | `410131b1cd` | macOS, Node 22 | design doc, launcher test names | NA-4, NAS-27 | `Pass` | `IMP-06-node-access-boundaries.log` | `Tests  5 passed (5)` |
| IMP-07 | `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:test-catalog`, `check:module-cycles --ticket` | `410131b1cd` | macOS | repository | — | `Pass` | `IMP-07-gates.log` | four `exit 0`; `new reciprocal folder pairs: 0` |
| IMP-08 | `test_docker_build_context_sources.py` | `410131b1cd` | macOS, Python 3.9 | Docker build context, the edited README's folder | preserved | `Pass` | `IMP-08-build-context-sources.log` | `Ran 9 tests` `OK` |

- Base merged this round: `No` (`origin/personal` was still `6a569d8bd7`)
- Not run, and why:
  - Web and server typechecks: no TypeScript, Vue or JavaScript file changed.
  - The other `others` tests (all but `node-access-boundaries`): they read or run TypeScript, web and package sources that did not change; the web and `autobyteus-ts` outputs are not built in this worktree.
  - Fresh-start build: changed paths match its list (`scripts/**`, `.github/workflows/**`, `autobyteus-server-ts/docker/**`), but no release job reads a changed file in its build: the only workflow naming `scripts/public/docker` is the Windows test (run, IMP-04), and the `autobyteus-server-ts/docker` change is a README sentence.
  - A real Docker daemon and a real Tailscale switch: the launcher must not reach the user's nodes (`TESTING.md`).
  - A Linux Docker engine, and Docker Desktop for Windows' own refusal text (R-1).

## Frontend Rendered-Result Check

`Not Applicable`: no rendered frontend changed. The person sees launcher text in a terminal; the exact messages are asserted in IMP-02 and IMP-04.

## Downstream Coverage Hints / Suggested Scenarios

- The user's state today: saved state and volumes, no container, Tailscale installed and off, then `access-code` (AC-003). It is the situation reported.
- A node created with Tailscale on, then `upgrade --all` with it off, then on again (AC-002). A normal evening and morning.
- `new-container` that fails, then the same command (AC-006, second half): it is what the error tells the person to do.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E's own group pick, coverage investigation and execution. The launcher has no end-to-end path against a real daemon that `TESTING.md` allows on this computer.
