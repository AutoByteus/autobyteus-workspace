# Investigation Notes: autobyteus-953

## Investigation Meta

- Package identifier: `autobyteus-953-launcher-tailscale-off`; request: Project Task autobyteus-953
- Repository mode: Git. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-953-launcher-tailscale-off`, branch `codex/autobyteus-953-launcher-tailscale-off`
- Base: `origin/personal` at `6a569d8bd7`; finalization target: `origin/personal`
- Bootstrap: done, no blocker. Current revision: SR-002
- Authorities read (2026-12-25): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `design-principles.md`, `handoff.md`; `DESIGN.md`; `TESTING.md` (launcher and Docker parts); `RELEASE.md` (Deployment)
- Status: complete

## Initial Request And Clarifications

The Task's description (no comments). User-supplied fact: the pasted failure of 2026-12-25. Limits: no addresses or computer names of his in the repository; nothing on his own nodes without his yes.

## Source Log

| ID | Source | Finding |
| --- | --- | --- |
| F-1 | `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:4-13` | `host_tailscale_address` takes the first CLI's `ip -4` answer. Callers: `publish_addresses` (`:18-25`, used by the config hash and `run_container`) and `access_code_published_address` (`commands.sh`) |
| F-2 | `bash/docker-runtime.sh`, `is_bind_failure`, `start_node` | "Ports are not available" counts as a taken port. The loop removes the container before the first run and after each failure, then tries fresh ports. State is written only on success, so a rerun finds the saved port |
| F-3 | `powershell/ContainerConfig.ps1:5-16`, `DockerRuntime.ps1` (`Test-BindFailure`, `Start-Node`) | The same fault and the same retry (Read; no Windows computer here) |
| F-4 | `git grep` for `tailscale ip` / `ip -4` | No other code takes the CLI's answer |
| F-5 | `ifconfig` on macOS; `ip` on Linux | Present wherever Docker and Tailscale run; Tailscale's Linux client uses `ip` itself (Read, general knowledge of its packages) |
| F-6 | `RELEASE.md`, Deployment; `launcher-revision.json`; `core.sh` `launcher_revision_notice` | The merge publishes the launcher, but **an installed launcher is a local copy**: the user must run the install command again. The Task's note "reaches users with the merge" holds only for the download. The notice appears after `upgrade`, `update` and `status` when the revision is raised |
| F-7 | `autobyteus-server-ts/docker/README.md:63-92`, `node_access_model.md` NA-4, NAS-27 | Docs say "when Tailscale runs here" / "when present": the intended behavior |
| F-8 | `scripts/tests/test_public_docker_launcher_shared_workspace.py:1281` | The Tailscale double is silent when Tailscale is off, which the real CLI is not. That is why the tests could not show the fault |
| F-9 | Non-blank lines | `docker-runtime.sh` 435, `DockerRuntime.ps1` 432, `container-config.sh` 113, `ContainerConfig.ps1` 126: room below 500 |

## Runtime, Probe, Or Reproduction Findings

| ID | Method | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| P-1 | On the user's Mac, read only: `tailscale ip -4`, `tailscale status`, `ifconfig` | The CLI prints a 100.x address with exit 0; status "Tailscale is stopped."; no interface has a 100.x address | Reproduced | this row (address left out) |
| P-2 | Plain `docker run`/`create`/`start` of own throwaway containers (no volumes, no launcher labels, port 48953, 192.0.2.10 as the missing address), Docker Desktop 4.52, engine 29.0.1 | A: refused in 0.1 s, `ports are not available: exposing port TCP … bind: can't assign requested address`, a `created` container is left. B: `docker start` of it is refused the same way. C: a taken port says `Bind for … failed: port is already allocated`. D: stop, rename, failed run, rename back, start: restored in 2.9 s when the old container's addresses exist | Measured | `evidence/docker-missing-address-probe.sh`, `.log` |
| P-3 | `ip`/`ifconfig` match in the system's bash 3.2 under `set -euo pipefail` | Found an address the Mac has; not a prefix of it; not the stopped Tailscale's; no tool at all: "not found", no crash | Measured | `evidence/computer-has-address-probe.sh` |

- P-2 cleanup: `docker ps -a` and the volume count (16) were the same before and after.
- `autobyteus-server-0` still has no container. It was not touched: recreating it is the user's decision.
- Not run: the launcher against a real Docker (forbidden by `TESTING.md`); Linux and Windows engines; a restart of Docker with Tailscale off (P-2 B shows the refusal it would meet).
- Temporary diagnostics: none in the repository.
- Reproduction for implementation: AC-001's test on the unchanged launcher (fake CLI answers, no interface has the address) publishes the dead address: red before, green after.

## Persisted Data And State Facts

Launcher node files `<state>/nodes/<node>.env|json`: no field changes. The config hash already holds the publish list, so switching Tailscale recreates the container once at the next command, as today.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related | Status |
| --- | --- | --- | --- | --- |
| `evidence/docker-missing-address-probe.sh`, `.log` | Solution Designer | P-2 | REQ-003, DEC-002 | final; evidence only |
| `evidence/computer-has-address-probe.sh` | Solution Designer | P-3 | REQ-001 | final; evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| R-1 | Risk | The Windows refusal text is the system's standard text, not measured with Docker Desktop there | The address check removes the usual cause; an unknown text gives today's retries and the REQ-004 error |
| R-2 | Risk | `access-code` right after switching Tailscale recreates a running node's container | Existing rule for every configuration change; it corrects the published addresses |
