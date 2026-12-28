# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; implementation_engineer handoff IR-001 (direct route)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No` (`origin/personal` is still `6a569d8bd7`)
- Deviations from the investigation's plan, and why:
  - API-06: the same three commands also run on the base launcher, so "unchanged" is a comparison.
  - API-14 / API-15: the first run hung. The macOS Tailscale app binary, started under `env -i` without `TERM` and `SHLVL`, did not return. The two stuck processes were stopped and the probe rerun with those variables set.
  - API-13: both red suites were also run on the base commit.
  - API-16: added before the handoff. A macOS VM made it possible to run the Tailscale-on case on the user's platform, which the first draft had left to reading Apple's source.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-953-launcher-tailscale-off/tickets/in-progress/autobyteus-953-launcher-tailscale-off/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

Launcher code last changed in `410131b1cd`; the one test file this role changed is in `5870c875c9`. Later commits change ticket documents only.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `e9879720c5` plus the test edit committed as `5870c875c9` | macOS 26.7.5, arm64 | bash 3.2.57, Python 3.9.6 | fake Docker, unreachable `DOCKER_HOST`, scratch home |
| ENV-2 | launcher `e9879720c5`; base `6a569d8bd7` | the same Mac | the installed bash launcher | this Mac's real Tailscale CLI (switched off by its owner; only read) and real `ifconfig`; fake Docker |
| ENV-3 | launcher `e9879720c5`; base `6a569d8bd7` | throwaway Ubuntu 24.04 arm64 VM | bash 5.2.21, iproute2 6.1.0 (no `ifconfig`), Tailscale 1.106.6, headscale 0.29.9, Docker Engine 29.1.3 | the Tailscale client joined to a control server in the same VM; the launcher meets only the fake Docker |
| ENV-4 | `5870c875c9`, fresh clone | macOS 26.7.5, arm64 | Node 22.23.1, pnpm 10.28.2 | `env -i`; unsigned desktop build |
| ENV-5 | base `6a569d8bd7` in the same clone | the same | the same | the two suites that were red |
| ENV-6 | launcher `410131b1cd`; base `6a569d8bd7` | the same Mac | temporary PowerShell 7.7.1 (checksum verified) | the Windows workflow's fake Docker; real Tailscale CLI (off) and real sockets |
| ENV-7 | launcher `24b3a75321` (code as of `410131b1cd`); base `6a569d8bd7` | throwaway macOS 26.6.2 arm64 VM | bash 3.2.57, Tailscale 1.106.7 (Homebrew `tailscaled`, `utun`), headscale 0.29.9 | its own control server inside the VM; the launcher meets only the fake Docker |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, 002, 004, 006 / AC-001 to AC-007 | tests on the base launcher | IMP-01 | | `Pass` | | | Reused: red on the base as expected; base and those tests unchanged then |
| API-02 | all / AC-001 to AC-007, AC-009 | offline launcher and build-context suites | IMP-02, IMP-08 | | `Pass` | | | Reused: after the suite run only the update test changed, and it was rerun (IMP-02 rerun on `410131b1cd`) |
| API-03 | UC-001, 003, 004, 006 / AC-008 | PowerShell 7 on a Windows runner | IMP-04 (run 51746149988) | | `Pass` | | | Reused: nothing the workflow runs changed after `35b4cc69a1`; this role read the run's record (`conclusion success`, `headSha 35b4cc69a1…`) and its PASS lines. "Switched off" there is the fake CLI naming an address the runner lacks |
| API-04 | UC-001, 002, 004, 005 / AC-002, AC-006, AC-007, REQ-004 | bash launcher, fake Docker | `python3 -m unittest scripts/tests/test_public_docker_launcher_published_address.py -v`; the new and changed tests again on the base launcher | ENV-1 | `Pass` | `API-04-published-address-tests.log`, `API-04-added-tests-on-base-launcher.log` | `Ran 10 tests` `OK`; on the base `FAILED (failures=4, errors=7)` | durable tests extended (below) |
| API-05 | UC-001, 002 / AC-002, AC-003 | the reported node, installed launcher | `python3 evidence/probes/mac_journey.py <worktree> <base launcher> <evidence>` | ENV-2 | `Pass` | `API-05-reported-journey.log` | `the reported failure: five refused runs, no container left`; then `one run, on this computer only, on its saved port 8001`; `with the same named volumes` | the node was first made with Tailscale on by stand-ins |
| API-06 | UC-003 / AC-004 | the update over a node the base launcher made, Tailscale on | `python3 evidence/probes/api06.py <worktree> <base launcher> <evidence>` | ENV-2 (Tailscale and `ifconfig` are fakes) | `Pass` | `API-06-update-over-existing-node.log` | `none of them runs a container: the update recreates nothing`; `the container is the same one`; `RESULT all checks passed` | a first run failed two checks of the probe's own, written too strictly (`volume inspect` counted as a change; `UPDATED_AT` compared) |
| API-07 | UC-001, 002 / AC-001, AC-003 | this Mac's real CLI and `ifconfig` | the API-05 script | ENV-2 | `Pass` | `API-07-this-mac-real-tailscale-off.log` | `tailscale status` says stopped: True; `ip -4` exit 0; `interfaces holding it: 0`; `published: 127.0.0.1:8002:8000` | real address replaced |
| API-08 | UC-001, 002, 003 / AC-001, AC-002, AC-004 | Linux, real Tailscale client and `ip` | `python3 -I evidence/probes/guest_linux_journey.py` in the VM | ENV-3 | `Pass` | `API-08-linux-real-tailscale-journey.log` | 21 `PASS`, 0 `FAIL`, `RESULT all checks passed` | on, off, on, two nodes, `upgrade --all` |
| API-09 | UC-004 / AC-006 | a real Linux Docker engine's words | plain `docker run` / `start` in the VM (`probes/guest-docker-words.sh`); the captured text through the launcher (last section of the API-08 log) | ENV-3 | `Pass` | `API-09-linux-docker-refusal.log`, `API-08-linux-real-tailscale-journey.log` | `failed to bind host port 100.64.0.1:18000/tcp: cannot assign requested address`; `one docker run, no retry, exit not 0` | closes R-1 for Linux |
| API-10 | UC-002 / AC-009 | installed bash launcher: notice, reinstall | the API-05 script | ENV-2 | `Pass` | `API-10-installed-launcher-reinstall.log` | `(revision 3; this one is 2). Reinstall it:`; `the installed modules are now the ticket's, file for file` | |
| API-11 | - | licensing, hygiene, test catalog, module cycles, secret gate | the five commands in the evidence, on `5044f35f83` | ENV-1 (Node 22.23.1) | `Pass` | `API-11-gates.log` | `Licensing is consistent.`; `Repository artifact hygiene check passed.`; `new reciprocal folder pairs: 0`; `secret gate: PASS (no secrets found)` | the commit after it adds only this row, the gate log and the progress row |
| API-12 | - | fresh-start build | `probes/fresh.sh`: fresh clone, hygiene, licensing, frozen install, the desktop release job's build and runtime checks | ENV-4 | `Pass` | `API-12-fresh-start-build.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)`; `FRESH-START-OK` | the web typecheck runs inside this build. macOS ARM64 only; no server Docker release run (no Dockerfile copies the changed README) |
| API-13 | - | server typecheck and the `others` group | `probes/others.sh`; the two red suites again on the base | ENV-4, ENV-5 | `Pass` | `API-13-others-group.log` | server typecheck `-> exit 0`; 116, 4, 184 and 18 tests pass; `8 failed \| 77 passed (85)` on both commits; the same load error on both | `conversation-order` and `native-input-history` are red on the base too: FU-004, FU-005. Not run: `tests/e2e/others/native-video-node.mjs`, a server for a phone app with no pass or fail |
| API-14 | UC-002 / AC-009 | installed PowerShell launcher of the previous revision | `pwsh -File probes/mac_pwsh.ps1 ...` | ENV-6 | `Pass` | `API-14-15-powershell-on-this-mac.log` | `PASS  status: one notice with the install command`; `PASS  upgrade: one notice with the install command` | |
| API-15 | UC-001 / AC-001, AC-008 | PowerShell address check on a computer with Tailscale off | the same probe | ENV-6 | `Pass` | `API-14-15-powershell-on-this-mac.log` | `real CLI: ip -4 exit 0; answered a 100.x address: True`; `PASS  Get-HostTailscaleAddress returns nothing`; `RESULT all checks passed` | |
| API-16 | UC-001, 003 / AC-001, AC-002, AC-004 | macOS with a real Tailscale client, on and off | `probes/mac-guest-net.sh`, then `python3 guest_mac_journey.py` in the VM | ENV-7 | `Pass` | `API-16-macos-real-tailscale-journey.log` | `ifconfig lines with it: ['inet 100.64.0.1 --> 100.64.0.1 netmask 0xffffffff']` on, `[]` off; `computer_has_address is true on utun`; `RESULT all checks passed` | also the base launcher's failure with a real client: `docker run x5` |

## Acceptance-Criteria Proof

`Critical` follows the requirement's priority.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (Tailscale off: `127.0.0.1` only, one run) | `Yes` | API-02, API-07, API-08, API-15, API-16 | `Proven` | |
| AC-002 (on, off, on: same port and volumes) | `Yes` | API-04, API-05, API-08, API-16 | `Proven` | |
| AC-003 (node left without a container starts) | `Yes` | API-04, API-05, API-07 | `Proven` | |
| AC-004 (on: both addresses; no prefix match) | `Yes` | API-02, API-03, API-06, API-08, API-16 | `Proven` | |
| AC-005 (`--allow-local-network`, off) | `Yes` | API-02 (`test_allow_local_network_with_tailscale_off_...`, also in API-04's run) | `Proven` | |
| AC-006 (refused address: one run, clear error) | `No` (High) | API-02, API-04, API-08, API-09, API-03 (Windows wording) | `Proven` | |
| AC-007 (taken port: retries, volumes kept) | `No` (High) | API-04 | `Proven` | |
| AC-008 (PowerShell launcher on Windows) | `Yes` | API-03; API-15 on macOS | `Proven` for PowerShell 7, the run the criterion names | Windows PowerShell 5.1 cannot create a node before or after this change (FU-003) |
| AC-009 (installed launcher gets the notice) | `No` (High) | API-02, API-10, API-14 | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 97% | all cases; AC table above | PowerShell 5.1 (older, outside the ticket) | FU-003 |
| Changed-boundary execution directness | 85% | 97% | API-05, 07, 08, 14, 15, 16: the real launchers against real interfaces and a real Tailscale client | Docker is faked behind the launcher, by rule | - |
| Cross-boundary integration realism and mock gap | 70% | 94% | API-08, API-16: real client, on and off, with real `ip` and real `ifconfig`; API-09: real engine words | Windows with a real Tailscale off and Docker Desktop for Windows' text are unmeasured | a Windows computer on a tailnet |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | macOS bash 3.2, Linux bash 5, PowerShell on Windows and macOS; the installed launcher | Windows PowerShell 5.1 | FU-003 |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 96% | API-04, 05, 06, 08: each recreating command, rerun after failure, retries, update over an old node | Docker starting a node by itself with Tailscale off (FU-001, outside the ticket) | - |
| User-surface, browser, and desktop-shell confidence (the CLI's messages) | 85% | 95% | real output of the errors, the code line and the notice | bash prints one extra line before the new error (FU-002, older) | FU-002 |
| Durable regression coverage quality and relevance | 95% | 95% | API-04: 10 tests, red on the base; the Windows smoke | real `ip` / `ifconfig` output is not in the repository's tests | - |

- Overall post-repository confidence: 85%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - **Windows, real Tailscale off:** not measured. The check asks Windows to bind the address, the question Docker's publish asks; present and absent addresses are proven on the runner.
  - **Docker Desktop for Windows' refusal text:** not measured. An unknown wording gives the old retries and then the new "volumes are kept" line.
  - **The user's own Mac with Tailscale on:** not run, because the user's Tailscale is never switched. Measured in a macOS VM with the Homebrew `tailscaled`; the user runs the Tailscale app, whose interface the same `ifconfig` lists.
  - **Older, outside the ticket:** FU-003 is the weightiest for users: the README's Windows install line runs PowerShell 5.1, where no node can be created.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `CLI` / `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: repository tests fake the Tailscale CLI, the interface list and Docker. Linux had nothing measured, and the reported node had never been taken through both launcher versions. API-05 to 10 and 14 to 16 closed these.
- Browser validation needed, and why or why not: no; nothing with a browser or an application surface changed.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: the node state file and named volumes made by the base launcher
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-05, API-06, API-10
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: not applicable
- Upstream recipient notified: not applicable

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `scripts/tests/test_public_docker_launcher_published_address.py` (commit `5870c875c9`, +45 lines, now 10 tests): `reset` in the off/on loop; a new test that the command that failed starts the node when run again (`access-code`, `upgrade --all`, `workspace apply`, `vpn`, `reset`); a rerun after five taken ports | `Updated` | API-04 | - |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct route)
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Docker daemon behind the launcher | `fake_docker_environment`; `windows/docker.ps1` | `TESTING.md` forbids running the launcher against a real daemon | Docker's refusal words measured apart from the launcher (macOS by the design, Linux API-09); Windows not |
| Tailscale CLI and `ifconfig` in repository tests | fake scripts | tests run without a tailnet | the real ones measured on Linux and macOS |
| Tailscale control server | headscale inside each VM | the user's account and keys are not used | the client, daemon and interface are real |
| Published download branch | a local folder or local HTTP server | nothing is published before the merge | the real download address was not exercised |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Linux VM with headscale and its keys | `Yes` | `limactl delete -f` | deleted |
| macOS VM `ab953-mac` with headscale and its keys | `Yes` | `tart stop`, `tart delete`; the cached base image was there before and stays | deleted |
| Scratch folder: fresh clone and build output, temporary PowerShell, Lima, base launcher copy | `Yes` | removed (18 GB) | gone |
| Local HTTP servers; the stuck `pwsh` and `Tailscale ip -4` of the first PowerShell probe | `Yes` | stopped | no process left |
| Temporary folders of the launcher tests and probes | `Yes` | removed by the test helper | gone |
| The user's Tailscale | `No` | only read | still stopped |
| The user's Docker nodes | `No` | no launcher ran against a real daemon | untouched |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: not applicable
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes:
  - Delivery: an installed launcher is a local copy, so the user has to run the install command again after the merge.
  - Follow-ups FU-001 to FU-005 are in `follow-ups.md`; FU-004 and FU-005 are urgent and were reported to the Solution Designer when found.
