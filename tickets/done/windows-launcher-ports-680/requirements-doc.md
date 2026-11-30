# Requirements, Investigation and Design — windows-launcher-ports-680 (Project Task autobyteus-680)

Small, urgent; one document for the whole package (proportionate).

## Status

- Status: `Approved` (Solution Designer within the direction; the Task prescribes the fix; user informed 2026-11-30)
- Solution revision: `SR-001` (requirements + design)
- Requested by: `/project_task_manager` (from the 661 Solution Designer's report, FU-661-09)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/windows-launcher-ports-680`, `codex/windows-launcher-ports-680`; base `origin/personal` (fetched 2026-11-30); finalization target `origin/personal`
- Authorities read: skill `SKILL.md`, `references/requirements-engineering.md`, `architecture-design.md`, `design-principles.md`; project `DESIGN.md`, `TESTING.md`

## Problem (evidence)

- `scripts/public/docker/autobyteus-docker.d/powershell/DockerRuntime.ps1:115-128` `Get-UsedPorts` ends with `$ports` (a `HashSet[int]`): PowerShell unrolls a returned collection, so an empty set arrives as `$null` and one port as an `int`. Its only caller `:145` `$used = Get-UsedPorts` passes it to `Pick-Port` (`:130-...`), which calls `.Contains`/`.Add` → "You cannot call a method on a null-valued expression": `new-container` fails on Windows.
- Proof from 661: GitHub Actions `windows-latest` run `46385095852` (workflow "Docker launcher access code (Windows)", `3f9f7d1940`) fails with that error; run `46385497999` (`17cb3dc5b8`) passes with the fix.
- `git show 17cb3dc5b8 --stat`: one file, `DockerRuntime.ps1` (+3/-1): `return ,$ports` with a two-line comment. Nothing else.
- The same pattern elsewhere (Solution Designer's check): `Get-ManagedNodeNames`, `Get-ManagedContainerNames`, `Get-ExactManagedContainerNames` also return collections through the pipeline, but every caller wraps them in `@(...)` (`Commands.ps1:16,31,56`; `DockerRuntime.ps1:385,408,427,457`; `NodeUpdate.ps1:90`), which is safe for empty and one-item results. `Get-UsedPorts` is the only raw caller followed by a method call. Implementation confirms this across all launcher `.ps1` files.
- The Windows workflow (`.github/workflows/docker-launcher-windows.yml`) and its smoke (`scripts/tests/windows/`) exist only on the 661 branch (push filter `codex/autobyteus-661-**`); `origin/personal` has none.

## Requirements and acceptance criteria

| ID | Requirement | Acceptance |
| --- | --- | --- |
| REQ-001 | `Get-UsedPorts` returns its set, so `new-container` works on Windows with no, one or several used ports | The launcher change is byte-identical to `17cb3dc5b8`'s (cherry-pick) — so 661 merges cleanly |
| REQ-002 | Proven on a Windows runner | A `windows-latest` run of `new-container` against a fake Docker passes with the fix; one run without the fix fails with the null-valued error (cheap) — run IDs recorded |
| REQ-003 | Other launcher functions checked for the same bug | The audit lists each collection-returning function and its callers, with the verdict |
| REQ-004 | No 661 change, no release, no tag | — |
| REQ-005 | Which releases carry the bug | The commit that made `Pick-Port` call methods on `Get-UsedPorts`' result is named (the PM says 402, 2026-11-06; `git log -S'function Get-UsedPorts'` first finds `9076542c07`, 2026-05-31, so check which commit made it fail) and the first release tag that contains it |

## Design

- Change: cherry-pick `17cb3dc5b8` onto `codex/windows-launcher-ports-680` (only `DockerRuntime.ps1`).
- Proof (no new permanent CI job; the 661 job exists and arrives with 661): a **throwaway proof branch** (for example `codex/autobyteus-680-windows-proof`), never merged, with the 661 workflow file (its push filter pointed at that branch) and a minimal smoke derived from 661's `launcher-access-code-smoke.ps1` and its fake `docker.ps1`, reduced to what `origin/personal`'s `new-container` does (exit 0, no "null-valued expression", ports picked with an empty and a one-node state). Run it once on the base (fails) and once with the fix (passes). Delete the proof branch after.
- Docs/tests: personal has no Windows launcher test (`scripts/tests/test_public_docker_launcher_*.py` run the bash launcher); the Windows smoke and workflow come with 661. Record the proof in this ticket and the follow-up below.
- Classification: `task_size` Small, `architectural_risk` Low (one line in a launcher script, identical to a reviewed commit; no data, no API).
- Follow-up: FU-001 — when 661 merges, its Windows workflow should also cover `new-container` with an empty state on pushes to `personal` (today it runs only on 661 branches and PRs); for the 661 team.
