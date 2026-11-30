# Handoff Summary

## Summary Meta

- Ticket: `windows-launcher-ports-680` (Project Task `autobyteus-680`, urgent; requested by `/project_task_manager` from the 661 team's report, FU-661-09)
- Date: `2026-11-30`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct low-risk (no architecture review, no code review); test-code review `Not Required` (no durable test code changed).
- Current Status: `Verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`). **The merge publishes the fix: the launcher is served from `personal`.**
- Branch: `codex/windows-launcher-ports-680`, base `origin/personal` `a6fbab07eb` (unchanged from bootstrap to the push).
- Delivery rounds: `DR-001` delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope: **one line in the PowerShell launcher** (`scripts/public/docker/autobyteus-docker.d/powershell/DockerRuntime.ps1`, `Get-UsedPorts`): `return ,$ports` with a two-line comment. PowerShell unrolls a returned collection, so an empty set arrived as `$null`, one port as a bare `int`, and `Pick-Port`'s `.Contains`/`.Add` failed with "You cannot call a method on a null-valued expression": `autobyteus-docker new-container` (and `reset`, and a recreate with fresh ports) failed on Windows.
  - The patch is the 661 team's reviewed commit `17cb3dc5b8` (same `git patch-id --stable`, `db3528775b…`), so it merges cleanly into 661. The 661 branch was not touched.
  - The audit found `Get-UsedPorts` to be the only affected function: every other collection-returning launcher function is wrapped in `@(…)` by its callers (implementation's table, API/E2E's independent grep, delivery's re-grep of method calls).
- Which releases carry the bug: the PowerShell launcher entered in `517a0bce53` (2026-05-12) with this bug; first tag `v1.3.3`; `v1.5.14` still has it (not 402, as the Task guessed). The launcher is served from the `personal` branch, so every Windows owner since then has had it, whatever their app version.
- Docs synced (`docs-sync-report.md`): `RELEASE.md` Deployment now says the launcher scripts are served from `personal` and published by the merge (delivery). TESTING.md's launcher row overstates the PowerShell coverage: follow-up FU-002, not edited (API/E2E's document; 661 edits the file too).
- Durable coverage: none added in this ticket. The Windows proof used a throwaway branch (now gone) whose workflow, smoke and fake `docker.ps1` are kept in `evidence/proof-sources/`.

## Delivery's round

- **DR-001** found the base unchanged (nothing to integrate), audited the evidence against GitHub's own run records, git and the code, ran the repository's offline launcher tests (60 pass; 3 skip without `pwsh`), synced the docs, and finalized. It found no defect.

## Verification Summary

- Verified from evidence by delivery. Every critical acceptance criterion (REQ-001..REQ-004) and REQ-005 is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 94.1 % (API/E2E; the 95 % default target is **not** met, stated by API/E2E: the Task forbids real Docker, so the proof used a fake `docker.ps1`, and `personal` has no Windows workflow until 661 merges, FU-001; no category below 90 %). Delivery accepts that as bounded by the Task, not as a gap this ticket can close.
- Key evidence opened by delivery (details in `release-deployment-report.md`):
  - REQ-001: `git patch-id --stable` of `8db27ed23a` and `17cb3dc5b8`: both `db3528775b210b8e395593c411f0a7eaacdca598`; the only non-ticket change is `DockerRuntime.ps1`, +3/−1.
  - REQ-002: GitHub run `46386969822` (the base's file): both Windows jobs fail; run `46387422751` (this branch's file, blob `96a2839981`): both jobs pass (`new-container (pwsh)`, `new-container (powershell)`); the failing head's file blob is the base's `d8fdc5b1ba`, so the pair isolates the fix.
  - REQ-003, REQ-005: re-grepped and re-read in git (above). REQ-004: the 661 branch head is still `17cb3dc5b8`; no tag contains `8db27ed23a`.
  - The offline launcher tests: `Ran 60 tests … OK (skipped=3)`.

## Residual Risks For The User

- **The merge makes the fix live for the install command.** People who already installed the launcher keep the broken local copy until they run the install command again (the release notes give it).
- **Real Docker was not exercised** (the Task forbids it): the proof is a Windows runner with a fake Docker, in Windows PowerShell 5.1 (the shell the install shim runs) and PowerShell 7. A Windows owner's first real `new-container` after reinstalling is the last check; only the founder or a Windows tester can make it.
- **No permanent Windows check on `personal` yet** (FU-001); a regression of this kind would again be found by a user until 661 merges its workflow and widens its trigger.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent by delivery; none urgent): **FU-001** (for the 661 team: its Windows workflow should also cover `new-container` with an empty, a one-node and a two-node state on pushes to `personal`); **FU-002** (TESTING.md's launcher row and a rule that a PowerShell launcher change is proven on Windows; to go with 661's workflow).

## Release

- No release: no release was asked for ("release only on the founder's word") and `RELEASE.md` makes none the default. The launcher is not part of a release in any case (RELEASE.md, Deployment, updated). `release-notes.md` holds a short, user-facing note for the release that includes this change, with the re-install command.
