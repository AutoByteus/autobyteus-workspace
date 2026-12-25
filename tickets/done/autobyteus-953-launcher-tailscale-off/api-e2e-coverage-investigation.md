# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/docker-missing-address-probe.sh`/`.log`, `evidence/computer-has-address-probe.sh`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable`
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation_engineer handoff IR-001, direct route (`Small` / `Low`)
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this file

All paths are in `tickets/in-progress/autobyteus-953-launcher-tailscale-off/`.

## Current Requirement And Design Basis

With Tailscale installed and off, its CLI still names the computer's Tailscale address. Both launchers must use that
address, for publishing and in the access code, only while the computer has it (REQ-001, 002); a Docker refusal for a
missing address gets one attempt and a clear error (REQ-003); a failure after the container was removed says the named
volumes are kept and the same command starts the node (REQ-004); the launcher revision is raised (REQ-005). State files,
ports, volumes and the config hash's shape are unchanged. Validation commit: `e9879720c5` (code and tests as of
`410131b1cd`); base `origin/personal` `6a569d8bd7`, unmoved.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-006
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): `reset` with
  Tailscale off (the requirements' Problem names `reset` among the affected commands; no AC or test names it); "the same
  command starts it again" for every command that can print that sentence, not only `new-container`; the reported node's
  whole journey across the launcher versions (old launcher fails, new one repairs it); the update itself over a node the
  previous launcher made; the installed launcher's notice and reinstall
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): a computer with
  neither `ip` nor `ifconfig`; restoring the previous container

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | `Changed` | AC-001, 002, 008 | Prove `127.0.0.1` only, one run, same port and volumes |
| UC-002 | `Changed` | AC-003 | Prove the node left without a container starts from its state |
| UC-003 | `Passing through` | AC-004 | Prove both addresses still published, and no node recreated by the update itself |
| UC-004 | `Changed` | AC-006, 008 | Prove one attempt and the error; prove its advice is true |
| UC-005 | `Passing through` | AC-007 | Prove the retries unchanged and the last sentence |
| UC-006 | `Changed` | AC-005 | Prove the code carries the local-network address |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | `No` | - | - | - | - |
| API / transport / contract | `No` | - | - | - | - |
| Frontend component / state | `No` | - | - | - | - |
| Browser integration / user journey | `No` | - | - | - | - |
| Authentication / session / permissions | `Yes` | which address a Docker node is published on (NA-4) | fake-Docker tests | the address test against real interfaces | real hosts |
| Desktop renderer / web-equivalent UI | `No` | - | - | - | - |
| Desktop shell / Electron-specific integration | `No` | - | - | - | - |
| Process / lifecycle | `Yes` | launcher's recreate and failure paths (CLI) | fake-Docker tests, Windows smoke | the previous launcher's node and state; the installed launcher | CLI journeys |
| Persisted-data transition | `No` | state files unchanged (`Not Affected`) | tests read state | a state file written by the previous launcher | CLI journey |
| Worker / queue / distributed coordination | `No` | - | - | - | - |
| External integration | `Yes` | Tailscale CLI, `ip`/`ifconfig`, Docker's refusal text | doubles written by hand; macOS measured (P-1 to P-3); Windows runner with a loopback alias | **Linux: nothing measured** (real Tailscale off, real `ip`, real Docker's words) | a throwaway Linux VM; this Mac |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-953-launcher-tailscale-off`
- Project type and runtime stack: bash (3.2 and later) and PowerShell launchers for Docker; tests in Python `unittest` and a PowerShell smoke
- Project testing guideline path(s): `TESTING.md` (root; no closer one for `scripts/`)
- Conflicting, missing, or unclear project instructions: the Fresh-start build list matches `scripts/**`,
  `.github/workflows/**` and `autobyteus-server-ts/docker/**` although no release build reads the changed files. Followed
  literally (API-12). Its "build-only release run for `autobyteus-server-ts/docker/**`" sentence is about build steps and
  gates; the change there is one README sentence, so no release run is taken (noted for delivery).
- Changed build-input paths: `scripts/**` (12 files), `.github/workflows/docker-launcher-windows.yml`,
  `autobyteus-server-ts/docker/README.md` -> API-12
- Required environment variables or secrets available: `N/A` (none needed)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md`, Test layers | launcher layers | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'`; Windows workflow `docker-launcher-windows.yml` |
| `TESTING.md`, "The public Docker launcher can reach the user's nodes" | safety | never the real daemon; only `fake_docker_environment` and the Windows runner |
| `TESTING.md`, rule 11 | PowerShell proof | a passing Windows run, named in the report |
| `TESTING.md`, Cheap gates, Fresh-start build | gates | typechecks, licensing, hygiene, catalog, module cycles; fresh clone for a build-input path |
| `TEST-CATALOG.md` | groups | `others` runs on every ticket |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Offline launcher tests | worktree | `python3 -m unittest ...` | macOS, Python 3.9, bash 3.2 | - | temporary folders removed by the helper |
| Throwaway Linux VM (Lima, vz) | a `mktemp` folder | `limactl start` with its own `HOME`/`LIMA_HOME`, no mounts, no port forwards | Ubuntu 24.04 arm64 | `limactl shell` answers | `limactl delete -f`, remove the folder |
| Fresh clone | a `mktemp` folder | `git clone --no-local`, `pnpm install --frozen-lockfile` | one heavy run at a time | exit codes | remove the folder |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Launcher state, volumes, Docker | `fake_docker_environment` (scratch home, unreachable `DOCKER_HOST`) | never the user's state or daemon | removed by the helper |
| Tailscale on/off on Linux | real client in the VM, joined to a throwaway control server (headscale) in the same VM | no account, no key of the user's | deleted with the VM |
| Tailscale off on macOS | this Mac's real CLI, read only | its state is never changed; the address is not written anywhere | - |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected`
- Design-spec and implementation-handoff references: "Persisted Data / State Transition Decision"; handoff's Persisted Data Transition Check
- Representative existing-data setup and required behavior: a node file written by the base launcher is read by the new
  one; same port, same volumes, no recreation while the publish list is unchanged
- Evidence planned: API-05, API-06, API-10
- Migration-specific completion/recovery scenarios: `N/A`
- Upstream ambiguity or reroute required: `No`

## Independent Group Pick

Written 2026-12-25 before opening the implementation handoff, from `TEST-CATALOG.md`, the requirements, the design, the
diff's file list and a search of all tests for the touched names (`host_tailscale_address`, `is_bind_failure`,
`Test-BindFailure`, `retrying with fresh ports`, `docker run failed`, `launcher-revision`, `FAKE_TAILSCALE`,
`node_access_model`, `scripts/public`, `docker/README.md`).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `build-release` | `scripts/` is its code; every launcher test is in `scripts/tests/`, as is `test_docker_build_context_sources.py`, which reads the launcher files and the Docker README | 3 (behavior replaced: "publish what the Tailscale CLI says", "every refused publish is a taken port") |
| `others` | Every ticket; `tests/architecture/others/node-access-boundaries.test.ts` reads the changed `node_access_model.md` | — |
| `node-access` | Where a node's port is published is who can reach it (NA-4, NAS-27 reworded). Its tests are server tests and none runs a launcher, so this pick is for the contract document only | — |

Not picked: `remote-access` and `remote-collaboration` (the address an access code carries changes, but no server or web
code that makes, reads or connects with a code changes; no test there runs a launcher); `computers`
(`dockerNodeLauncherCommands.spec.ts` asserts the launchers' download addresses, which are unchanged); every runtime,
page, phone, desktop, data and package group (no file of theirs changes, and no test of theirs names a touched item).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `build-release` | `Both` | launcher tests (reused and extended), `test_docker_build_context_sources.py` (reused IMP-08) |
| `others` | `Both` | runs the whole group on the fresh clone (API-13); the handoff ran only the boundary test |
| `node-access` | `API/E2E only` | the finding: the group's only tie is the contract document, which `node-access-boundaries.test.ts` (in `others`) reads. Its e2e files name the document in comments only and drive a server, not a launcher: `Out Of Scope` |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `scripts/tests/test_public_docker_launcher_published_address.py` | AC-001 to AC-007 on the bash launcher | REQ-001, 003, 004 | `Needs Update` | `reset` untested; "same command starts it again" asserted for `new-container` only | extend (API-04) |
| `..._shared_workspace.py` | launcher commands; fakes; NAS-27 | AC-004 | `Still Valid` | IMP-02; the fake CLI now answers while off, as the real one | reuse |
| `..._access_code.py`, `..._stop.py`, `..._vpn.py`, `..._state_ownership.py` | preserved behavior | UC-005 and preserved | `Still Valid` | IMP-02 | reuse |
| `..._revision.py`, `..._update.py` | revision notice | AC-009 | `Still Valid` | IMP-02 rerun | reuse |
| `scripts/tests/test_docker_build_context_sources.py` | build context, README links | preserved | `Still Valid` | IMP-08 | reuse |
| `scripts/tests/windows/launcher-access-code-smoke.ps1` | PowerShell launcher, steps 1-8 | AC-008 | `Still Valid` | IMP-04, run record read by this role | reuse |
| `autobyteus-server-ts/tests/architecture/others/node-access-boundaries.test.ts` | the contract document and routes | NA-4, NAS-27 | `Still Valid` | IMP-06 | run again with its group on the clone |
| `autobyteus-web/utils/__tests__/computers/dockerNodeLauncherCommands.spec.ts` | install addresses | - | `Out Of Scope` | addresses unchanged | - |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, 002, 004, 006 / AC-001 to AC-007 | `No user sequence` | tests on the base launcher | `Reused` | IMP-01 | neither the base nor the tests changed since |
| API-02 | all / AC-001 to AC-007, AC-009, preserved | `No user sequence` | offline launcher and build-context suites | `Reused` | IMP-02, IMP-08 | only the update test changed after the suite run, and it was rerun on `410131b1cd` |
| API-03 | UC-001, 003, 004 / AC-008 | `UC-*, as written` | PowerShell launcher on Windows | `Reused` | IMP-04 (run 51746149988) | no file the workflow runs changed after `35b4cc69a1` |
| API-04 | UC-001, 002, 004, 005 / AC-002, AC-006, AC-007, REQ-004 | `UC-*, as written` | bash launcher, fake Docker | `Durable` | extend and run `..._published_address.py`: `reset` in the off/on loop; after a refused run the same command starts the node (six commands); after five taken ports too | the criteria's clauses without a test |
| API-05 | UC-001, 002 / AC-002, AC-003 | `UC-002, as written` | the reported node, base launcher then new | `Temporary Probe` | base launcher makes a node (on), fails with Tailscale off; new launcher `access-code`; then on again | needs the base launcher, which leaves the tree with the merge |
| API-06 | UC-003 / AC-004 | `UC-003, as written` | the update over an existing node | `Temporary Probe` | node made by the base launcher with Tailscale on; `access-code`, `upgrade --all`, `workspace apply` on the base launcher (control, added in execution), then on the new one: no `docker run` | same |
| API-07 | UC-001, 002 / AC-001, AC-003 | `UC-001, as written` | this Mac's real Tailscale CLI (off) and `ifconfig`; Docker faked | `Journey` | read-only CLI facts; the launcher's own function; `new-container`, `access-code` against the fake Docker | depends on this computer |
| API-08 | UC-001, 002, 003 / AC-001, AC-002, AC-004 | `UC-001, as written` | Linux: real Tailscale client, real `ip`, bash 5; Docker faked | `Journey` | throwaway VM: on, off, on again; base launcher for the premise | needs a VM and a control server |
| API-09 | UC-004 / AC-006 | `No user sequence` | Linux Docker engine's words for a missing address; the launcher's handling of exactly them | `Temporary Probe` | plain `docker run` on the VM's engine (never the launcher), then the captured text in the fake Docker | a measurement |
| API-10 | UC-002 / AC-009 | `Passed` | installed launcher: notice, reinstall, repair | `Journey` | `install` base launcher; `status`; reinstall; `access-code` | what delivery will ask the user to do |
| API-11 | - | `No user sequence` | licensing, hygiene, catalog, module cycles, secret scan | `Existing Test` | the gate scripts on the final commit | files added after IMP-07 |
| API-12 | - | `No user sequence` | fresh clone | `Existing Test` | frozen install, the desktop release job's build commands | `TESTING.md` Fresh-start build |
| API-13 | - | `No user sequence` | typechecks and the `others` group | `Existing Test` | both typechecks; `pnpm test-catalog:files others` by layer | every ticket |
| API-14 | UC-002 / AC-009 | `Passed` | installed PowerShell launcher of the previous revision: notice | `Temporary Probe` | base `.ps1` launcher `status` and `upgrade --all` with the new revision file published; `pwsh`, fake Docker | AC-009 says "an installed launcher"; only bash ran it |
| API-15 | UC-001 / AC-001, AC-008 | `UC-001, as written` | PowerShell address check on a real computer with Tailscale off | `Temporary Probe` | `Get-HostTailscaleAddress` with this Mac's real CLI and real sockets; `Test-ComputerHasAddress` for present and absent | the Windows runner uses a stand-in CLI |
| API-16 | UC-001, 003 / AC-001, AC-002, AC-004 | `UC-003, as written` | macOS: a real Tailscale client on a real `utun` interface, real `ifconfig`, the system's bash 3.2; Docker faked | `Journey` | throwaway macOS VM, its own control server: a node the base launcher made with Tailscale on is not recreated by the update; then off, then on; the base launcher off for the premise | the user's platform with Tailscale on had not been run live; added after the first result, before the handoff |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-14 | The owner of a Windows computer has the installed launcher from before the fix and runs `status` or `upgrade --all` | The owner, in everyday use | 0 | nothing delayed; Docker is a double; the published file is a local one | `Passed` | |
| API-10 | The owner's installed launcher is a copy from before the fix. He runs `status`, reads the notice, runs the install command it prints, then `access-code` for his node that has no container, Tailscale off | The owner, to get his node back after the failure, or because delivery tells him to reinstall | 0 | nothing delayed; Docker and Tailscale are doubles; the published files come from local folders | `Passed` | |

## Durable Coverage To Add

None (no new file).

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 | `scripts/tests/test_public_docker_launcher_published_address.py` | `reset` in the AC-002 loop; rerun-after-refusal test over six commands; rerun after five taken ports in the AC-007 test | group `build-release`; not a path of the Windows workflow |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

`N/A` — no desktop code changes.

## Live Environment And Fixture Plan

- Startup order: VM up -> headscale -> tailscaled and `tailscale up` -> probes -> delete VM.
- Environment choices: no mounts and no port forwards; Ubuntu's `docker.io` engine inside the VM only.
- Readiness checks: `tailscale ip -4` answers; `docker info` in the VM.
- Seed data: none. Identities: throwaway control-server key.
- Journeys: API-08, API-09.
- Evidence: command output per step, `ip -4 addr show` excerpt, published mappings.
- Owned: the VM and its folder.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Windows with the real Tailscale switched off | no Windows computer with a tailnet here; a runner cannot join one without the owner's account | low: the check asks the system to bind the address, proven on the runner for present and absent | `No` | none |
| Docker Desktop for Windows' own refusal text (R-1) | no such engine available | low: an unknown text gives the old retries and the new "volumes are kept" line | `No` | none |
| A real daemon behind the launcher | `TESTING.md` forbids it | low: the run arguments are asserted | `No` | none |
| Windows PowerShell 5.1 | the launcher cannot create a node there before or after (FU-003) | the Windows install line runs 5.1 | `No` | FU-003 |
| The user's own Mac with its Tailscale switched on | the user's Tailscale is never switched | negligible: run in a macOS VM with a real client (API-16) | `No` | none |
| `tests/e2e/others/native-video-node.mjs` (group `others`) | a server a phone app is run against; no pass or fail | none for this change | `No` | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None | - | - | - |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: -
- Notes: no `Open` reality check.
