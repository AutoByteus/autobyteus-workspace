# Implementation Handoff — windows-launcher-ports-680

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/windows-launcher-ports-680`, branch `codex/windows-launcher-ports-680`, base `origin/personal` @ `a6fbab07eb`. Paths are relative to the worktree.

## Upstream Artifact Package

- Classification: `task_size=Small`, `architectural_risk=Low`, direct route.
- Requirements, investigation and design: `tickets/in-progress/windows-launcher-ports-680/requirements-doc.md` (SR-001, approved within the direction).
- Design review: `N/A`.

## Current Implementation Summary

- Implementation cycle: `Initial`. Revision record: `implementation-revision-record.md`. Current revision: `IR-001`. Related solution revisions: `SR-001`.
- Commits:
  - `8db27ed23a`: the cherry-pick of `17cb3dc5b8`;
  - then the ticket documents commit.
- **REQ-001:** the cherry-pick is the only launcher change. `DockerRuntime.ps1` `Get-UsedPorts` now ends `return ,$ports` with its two-line comment.
  - The patch is identical to `17cb3dc5b8`: `git patch-id --stable` gives `db3528775b…` for both.
  - Only the blob index line of the diff differs, because the 661 branch's copy of the file differs elsewhere (two other lines).
  - The commit message is kept as cherry-picked.
- **REQ-002:** proven on `windows-latest` in both shells, on a throwaway branch that is now deleted (see Checks Run).
  - The proof runs `new-container` three times in a row: with no, one and two nodes already in the state. Each is a different unrolled shape: `$null`, `Int32` and `Object[]`.
  - Both shells: pwsh 7.6.10 and Windows PowerShell 5.1.26100. The install shim runs `powershell`, i.e. 5.1, so 5.1 is what Windows owners use.
  - Each run must exit 0, show no method-call error, print the node's setup code, and give the node a port no other node holds.
  - It also checks that every docker call went to the fake.
- **REQ-003:** see the audit below. `Get-UsedPorts` is the only bug.
- **REQ-004:** the 661 branch is unchanged (I only read files from it). No tag, no release. No real Docker: the proof used a fake `docker.ps1` on a GitHub runner, and nothing touched Docker on this computer.

### REQ-005: the PM's "402" is wrong

- **Bug since:** `517a0bce53` (2026-05-12, "chore(ticket): checkpoint docker end user start flow"), the commit that added the PowerShell launcher. Its `Get-UsedPorts` already ended with a bare `$ports`, and its `Pick-Port` already called `.Contains`/`.Add` on the result. Every later version has the same lines: `9076542c07` (the module split), the commit before 402, 402 (`2575d870e8`) and the base.
- **What 402 changed:** it only removed the VNC/debug port picks. With one port per node, the one-node state now unrolls to an `Int32` instead of an `Object[]`, and both fail anyway.
- **First release:** `v1.3.3` (2026-05-12) is the first tag containing it. `v1.3.2` had no PowerShell launcher.
- **Who got it:** the launcher is served from the `personal` branch's raw URL (`autobyteus-docker.ps1:8`), so every Windows owner since 2026-05-12 got it. `new-container`, `reset`, and a recreate with fresh ports have never worked on Windows. `upgrade --all` of a node that keeps its saved ports does not pick ports, so it works.
- **Found before:** the same bug was already recorded on 2026-10-30 as FU-006 of `docker-node-in-place-server-update`. It was reproduced with pwsh 7.4 there and traced to `517a0bce53` (`tickets/done/docker-node-in-place-server-update/evidence/API-22-cause.log`).
- Evidence: `evidence/IMP-05-history.log`.

### REQ-003: audit of every launcher `.ps1`

Files: `autobyteus-docker.ps1` and `autobyteus-docker.d/powershell/{Core,ContainerConfig,DockerRuntime,NodeUpdate,Commands}.ps1`, read whole. `scripts/repair-windows-prisma-sqlite-url.ps1` is not part of the launcher.

**Functions that return a collection through the pipeline:**

| Function | Returns | Callers | Verdict |
| --- | --- | --- | --- |
| `Get-UsedPorts` (DockerRuntime) | `HashSet[int]` | `Select-Ports` `$used = Get-UsedPorts`, then `Pick-Port` calls `.Contains`/`.Add` | **The bug**; fixed by `return ,$ports` |
| `Get-ManagedNodeNames` (DockerRuntime) | `string[]` | `@(…)` at Commands `:16,:31,:56`, DockerRuntime `:459`, NodeUpdate `:90`; then `.Count` and `foreach` | Safe |
| `Get-ManagedContainerNames` (DockerRuntime) | `string[]` | `@(…)` at DockerRuntime `:387,:429`; `foreach` | Safe |
| `Get-ExactManagedContainerNames` (DockerRuntime) | `string[]` | `@(…)` at DockerRuntime `:410`; `.Count`, `[0]` | Safe |
| `Get-ManagedContainerImageIds` (DockerRuntime; not in the SD's list) | `string[]` | `@(…)` at DockerRuntime `:427,:461`; passed to `Remove-UnusedImageIds([string[]])`, which wraps `@($ImageIds)` | Safe |
| `Get-PublishAddresses` (ContainerConfig) | `@('127.0.0.1'[, tailscale])` or `@('all')` | `(…) -join ','` (`:51`: an operator, fine for a scalar) and `@(…)` (`:59`) | Safe |
| `Get-ContainerRunArgs` (ContainerConfig) | `object[]` (always about 30 items) | `$runArgs = …; $runArgs += …; & docker @runArgs` | Safe (never empty or a single item; `+=` and splatting do not call methods) |

**Not collections:** these return hashtables or objects, which PowerShell does not unroll: `Select-Ports` (an ordered dictionary), `Invoke-StarterCommand`, `Get-UpdateTrack`, `New-NodeState`, `Resolve-DestroyTarget`. `Test-AutoByteusDockerDirectoryOnPath` returns at most one string and is only used in an `if`.

**Native command output:** `docker ps` and `tailscale ip` output are always wrapped as `@($containers)` or `@($answer)[0]` before indexing or `.Trim()`. NodeUpdate uses `Select-Object -First 1`.

## Routing Classification

- `Small` / `Low`: `Confirmed`. One line in a launcher script, identical to a reviewed commit. No data, no API.
- Selected route: API/E2E (direct). Lightweight self-review: `Yes`.

## Behavior Trace

| Requirement | Result |
| --- | --- |
| REQ-001 | Cherry-pick `8db27ed23a`; patch-id identical to `17cb3dc5b8` (IMP-01) |
| REQ-002 | `windows-latest` run `46386969822` without the fix: failure (both shells, `You cannot call a method on a null-valued expression. at Pick-Port … line 137`); run `46387422751` with the fix: success (both shells, 0/1/2 nodes) (IMP-02, IMP-03) |
| REQ-003 | Audit above: only `Get-UsedPorts` |
| REQ-004 | No 661 change, no tag, no release, no real Docker |
| REQ-005 | `517a0bce53` (2026-05-12); first release `v1.3.3`; not 402 (IMP-05) |

## Legacy / Compatibility / Size

- No compatibility path. Persisted data: `Not Affected` (state files unchanged).

## Environment Notes

- No PowerShell is installed on this Mac. The proof therefore ran on GitHub's `windows-latest`, on the throwaway branch `codex/autobyteus-680-windows-proof`:
  - `192989154f`: base `a6fbab07eb` plus the proof workflow, smoke and fake. The fake is 661's `docker.ps1` with `exec` reduced to personal's `setup-code` client.
  - `b94f6a8fa1`: that commit plus the fix.
  - Both the remote and the local branch are deleted, and so is the proof worktree. The proof's sources are kept in `evidence/proof-sources/`. The runs stay viewable by their IDs.
- On the runner, node 0 took a random port instead of its preferred 8001 (63189 and 64980). This is the launcher's normal fallback when 8001 is taken, not part of the bug.

## Checks Run

| Check ID | Command | Commit | Criteria | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `git cherry-pick 17cb3dc5b8`; `git patch-id --stable` both | `8db27ed23a` | REQ-001 | Pass | `evidence/IMP-01-cherry-pick-identity.log` | the same `db3528775b210b8e…` twice |
| IMP-02 | GitHub Actions `windows-latest`, proof without the fix, pwsh and powershell | `192989154f` | REQ-002 | Fails as expected | `evidence/IMP-02-windows-proof-without-fix.log`, run `46386969822` | `You cannot call a method on a null-valued expression.` / `at Pick-Port` in both shells |
| IMP-03 | the same, with the fix | `b94f6a8fa1` | REQ-002 | Pass | `evidence/IMP-03-windows-proof-with-fix.log`, run `46387422751` | `All new-container checks passed (pwsh).` and `(powershell).` |
| IMP-04 | read every launcher `.ps1` | `8db27ed23a` | REQ-003 | Only `Get-UsedPorts` | this handoff, REQ-003 table | — |
| IMP-05 | `git log`/`git grep`/`git tag --contains` | — | REQ-005 | `517a0bce53`, `v1.3.3` | `evidence/IMP-05-history.log` | `v1.3.3`; an empty v1.3.2 list |

- Not run: the bash launcher tests (`scripts/tests/test_public_docker_launcher_*.py`). They run the bash launcher, which this change does not touch.

## Follow-up

The design's FU-001 still applies: when 661 merges, its Windows workflow should also run `new-container` with an empty state, and on pushes to `personal` (today it runs only on 661 branches and PRs). For the 661 team. The proof smoke in `evidence/proof-sources/` covers no, one and two nodes and both shells, and can serve as its model.
