# Design Spec: autobyteus-953, the Docker launcher with Tailscale switched off

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements: SR-001, by the Solution Designer within the direction, user informed (2026-12-25); supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (F-*, P-*)
- Authorities read (2026-12-25): `design-principles.md`; project `DESIGN.md`, `TESTING.md`, `RELEASE.md`. Conflicts: none

## Current-State Read

`start_node` pulls the image, compares the config hash (which holds the publish list), removes the old container and runs
a new one, up to five times on "bind failures". `host_tailscale_address` supplies the publish list and the access code's
address (F-1, F-2). The PowerShell launcher mirrors it (F-3).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. Two functions and one error path in each launcher, their tests, three doc sentences, the revision number.
- Architectural risk: `Low`. Same owners, no new file, contract, stored field or option. Published ports decide who reaches a
  node (NA-4), and this change only takes an address away that could not be bound. Escalation trigger: a need to publish on
  any further address, to change the state file, or to keep a second container.

## Architecture Investigation Evidence

F-1 to F-9 and P-1 to P-3 in the investigation notes; cited where used.

## Intended Change

The Tailscale address counts only while this computer has it. A missing address is told apart from a taken port. The last
error says that the data is kept.

## Change Scope (Mandatory)

- In scope: UC-001, 002, 004, 006; the files in the mapping below.
- Derived consumers: N/A, no stored or shared structure changes.
- Deliberately left alone: `start_node`'s order of removing and running (DEC-002), port choice, the VPN port's check and
  message, state files, `CONFIG_HASH_VERSION` (the hash input keeps its shape), the "Only AutoByteus on this computer"
  text, `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Follow-ups: FU-001.

## Terminology

None new.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001, 002 | Changed | command -> `start_node` -> `publish_addresses` (dead address) -> `docker run` refused five times | same path; `host_tailscale_address` prints nothing, so one run on `127.0.0.1` | DS-001 |
| UC-003 | Passing through | same, address bound | unchanged | DS-001 |
| UC-004 | Changed | five attempts, Docker's raw text | one attempt, the clear error | DS-001, DS-002 |
| UC-005 | Passing through | retry with fresh ports | unchanged; the last error has one more sentence | DS-002 |
| UC-006 | Changed | the code carries the dead address | `access_code_published_address` falls to the local-network address | DS-001 |

## Relevant Supplemental Task Artifacts

The two probes (evidence only).

## Task Design Health Assessment (Mandatory)

- Posture: `Bug Fix`. Design issue found: `No`. Root cause: `Local Implementation Defect`: the right owner takes a CLI's
  answer for a fact about the computer, and the bind-failure test is too wide.
- Triggers: "Several kinds or forms" (two launchers, three systems): each is named below. "Repeated coordination" is ruled out:
  both users of the address already go through one function per launcher (F-1). None other fires.
- Deviations: none. Refactor needed now: `No`; the files stay well below 500 lines (F-9).

## Data Contract

`Not Affected`: no stored or exchanged shape changes.

## Persisted Data / State Transition Decision

`Not Affected`. Existing state files are read as today; a saved port is reused.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | all | - | launcher command | running node, access code | `start_node` / `Start-Node` | the business path |
| DS-002 | Bounded Local | UC-004, 005 | DS-001 at `start_node` | refused run | retry, or the final error | `start_node` / `Start-Node` | tells the two refusals apart |

DS-001: `command -> start_node -> publish_addresses -> host_tailscale_address (CLI, then this computer's interfaces) -> docker run -> write state -> access code`

DS-002: `refused run -> remove the failed container -> VPN port taken? (its own error) -> port taken? (fresh port, next attempt) -> final error`

**Area:** `container-config.sh`, `docker-runtime.sh`, `commands.sh` (keep), `vpn.sh` (keep) and their PowerShell twins.

## Ownership Map

- `container-config.sh` / `ContainerConfig.ps1`. Decides: where the port is published. Now: the Tailscale address is what the
  CLI says. After: what the CLI says and this computer has. Holds, creates, starts, publishes: none.
- `docker-runtime.sh` / `DockerRuntime.ps1`. Decides: attempts, and what a refusal means. Now: every "ports are not
  available" is a taken port. After: a missing address is not. Writes the state file through `write_state`, as today.
- `commands.sh` / `Commands.ps1`. Decides: the access code's address, from `host_tailscale_address`. Unchanged.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Does this computer have an address? | `ifconfig`, `ip -4`, `getifaddr`, `NetworkInterface` in `scripts/public/docker` | `host_local_network_address` finds the default route's address, another question. `port_is_available` tests only `127.0.0.1` | New small function beside its one caller |
| Refusal texts | `is_bind_failure`, `Test-BindFailure` | one owner per launcher | Extend |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason |
| --- | --- | --- | --- | --- |
| 1 | "Is the Tailscale address usable" | `host_tailscale_address` only; publishing, hash and access code read it | One owner | - |
| 1 | "What does a refusal mean" | `is_bind_failure` (used by `start_node`, `vpn.sh`) | One owner | The new test is part of it, so `vpn.sh` follows without a change; it publishes on every address and never meets a missing one |

Nothing new in a second pass. The two launchers are two programs for two shells, kept alike as today.

## Dependency Rules And Interfaces

No new dependency between modules. `computer_has_address` is called only by `host_tailscale_address`; `is_missing_address_failure` only within `docker-runtime.sh`. Same in PowerShell. No new option, command or environment variable. Data flows by arguments.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh` | Modify | `computer_has_address`; `host_tailscale_address` asks it |
| `scripts/public/docker/autobyteus-docker.d/bash/docker-runtime.sh` | Modify | `is_missing_address_failure`; `is_bind_failure` excludes it; the final `docker run` error |
| `scripts/public/docker/autobyteus-docker.d/powershell/ContainerConfig.ps1` | Modify | `Test-ComputerHasAddress`; `Get-HostTailscaleAddress` asks it |
| `scripts/public/docker/autobyteus-docker.d/powershell/DockerRuntime.ps1` | Modify | `Test-MissingAddressFailure`; `Test-BindFailure` excludes it; the final error |
| `scripts/public/docker/autobyteus-docker.sh`, `autobyteus-docker.ps1`, `launcher-revision.json` | Modify | revision 2 -> 3 and the files' digest |
| `bash/commands.sh`, `bash/vpn.sh`, `powershell/Commands.ps1`, `powershell/Vpn.ps1` | Keep | - |
| `scripts/tests/test_public_docker_launcher_shared_workspace.py` and the launcher tests that use its Tailscale double | Modify | an `ifconfig` double; the new cases; the revision test's own number |
| `scripts/tests/windows/launcher-access-code-smoke.ps1`, `docker.ps1`; `tailscale.ps1` (Add); `.github/workflows/docker-launcher-windows.yml` | Modify / Add | the Windows cases |
| `autobyteus-server-ts/docker/README.md`; `autobyteus-server-ts/docs/design/node_access_model.md` (NA-4, NAS-27) | Modify | see Docs below |

## Legacy Removal, Decommission And Compatibility

Nothing becomes unnecessary; no dead code found in the touched functions; no compatibility path. Rejected: believing the CLI when the interface tools are missing (behavior by absence, QR-001).

## Concrete Shapes

Bash (3.2, `set -euo pipefail`; measured in P-3):

```bash
# True when one of this computer's network interfaces has the address now (Linux: ip; macOS: ifconfig).
computer_has_address() {
  local listing
  listing="$( { ip -4 addr show || true; ifconfig || true; } 2>/dev/null )"
  grep -Eq "inet (addr:)?${1//./\\.}([/ ]|\$)" <<<"$listing"
}
```

`host_tailscale_address`: the CLI answers with its address also while Tailscale is stopped, so the line becomes
`if [[ <the 100.x pattern> ]] && computer_has_address "$address"; then printf …; fi`. Capture before `grep`: a pipe into
`grep -q` fails under `pipefail`.

PowerShell (5.1 and 7, every system): ask the system by binding, without listening, so that Windows shows no firewall question:

```powershell
function Test-ComputerHasAddress([string]$Address) {
  $socket = [System.Net.Sockets.Socket]::new([System.Net.Sockets.AddressFamily]::InterNetwork, [System.Net.Sockets.SocketType]::Stream, [System.Net.Sockets.ProtocolType]::Tcp)
  try { $socket.Bind([System.Net.IPEndPoint]::new([System.Net.IPAddress]::Parse($Address), 0)); return $true } catch { return $false } finally { $socket.Dispose() }
}
```

Listing interfaces would need rules for adapters that are down but keep an address. Bash has no socket without python3, which is optional there.

Refusal texts (case-insensitive): `can't assign requested address`, `cannot assign requested address`, `requested address is not valid in its context`. In PowerShell, remove line breaks before matching, as `Assert-VpnPortNotRefused` does.

Final error of the run loop (both launchers); the second line only for a missing address:

```text
error: docker run failed: <Docker's text>
This computer does not have the address the node should be published on, so another port cannot help. This is usually Tailscale being switched on or off right now; if it comes back, switch Tailscale off first.
autobyteus-server-0 has no container now. Its named volumes are kept: run the same command again to start it.
```

`docker start failed` stays as it is: that branch removes nothing.

| Topic | Good | Avoided |
| --- | --- | --- |
| Test double | the fake CLI answers although no interface has the address, like the real one | the present double: silent when Tailscale is off, which hid the fault (F-8) |

## Docs

- `docker/README.md`: at "when Tailscale runs here" (publishing) add that after switching Tailscale on or off, `access-code` publishes the node anew and keeps its port and data.
- `node_access_model.md`: NA-4 "when present" -> "when one of this computer's network interfaces has it (the Tailscale CLI names it also while Tailscale is off)"; NAS-27: with Tailscale off, this computer only.

## Change Sequence

1. The test doubles and the failing cases (AC-001 red on today's launcher). 2. Bash. 3. PowerShell and the Windows cases. 4. Docs. 5. Revision and digest last, after the final launcher edit. 6. The Windows workflow on the ticket branch.

## Key Tradeoffs

- Switching Tailscale recreates the container at the next command (existing rule). Accepted: the published addresses then are true.
- No restore of the old container: DEC-002.

## Risks

R-1, R-2 in the investigation notes.

## Design Walk (Mandatory)

| Walk | Result | Note |
| --- | --- | --- |
| UC-001 `access-code` on a node with the dead address | Pass | the hash differs (publish list), so it is recreated with its saved port on `127.0.0.1`; the code's address is `127.0.0.1` with the existing note |
| UC-001 `vpn`, `upgrade --all`, `workspace apply`, `reset`, `new-container` | Pass | all go through `start_node` |
| UC-002 container absent | Pass | `start_node` skips the comparison and runs with the saved port |
| UC-003 | Pass | the address is found; list, order and hash as today, so no node is recreated by this update itself |
| UC-004 | Fixed | the refusal must leave `is_bind_failure` false, or the loop still retries: the exclusion is inside that function |
| UC-005 | Pass | taken-port texts do not hold the new wordings (P-2 C) |
| UC-006 | Pass | `commands.sh` falls to `host_local_network_address` when the first is empty |
| "Run the same command again" is true | Pass | state is written only on success and never deleted by a failure; for a first `new-container` the name is free again, and its own volumes are accepted (`assert_volumes_owned`) |
| VPN port refused | Pass | checked before, text unchanged |

## Guidance For Implementation

- Reproduction to start from: AC-001 as a test on the unchanged launcher.
- `TESTING.md`: never run any launcher against the real Docker, never touch the user's nodes; `fake_docker_environment` only. Test addresses: 100.88.1.2, 192.0.2.10.
- An `ifconfig` double alone serves macOS and Linux, because both tools are read; give one case an `ip` double for the `inet a.b.c.d/32` form. Existing tests that set `FAKE_TAILSCALE_IP` and expect it published must give the interface that address too.
- Let the fake `docker run` refuse with the measured text (P-2 A) for AC-006, and assert the number of runs.
- Revision test: it writes its own numbers ("this one is 2"); read the current revision instead of raising the literals.
- Windows smoke: with a `tailscale.ps1` double always first on `PATH`, the `if (-not $tailscale)` guards become unnecessary; remove them. Its positive case needs an address the computer has: let the workflow add 100.88.1.2 to the runner's loopback interface (`netsh interface ipv4 add address`) and name it to the script in an environment variable; without the variable the script prints SKIP for that case. The script itself changes no network setting.
- Run the Windows workflow by hand on the ticket branch (`TESTING.md`) and name the passing run.
