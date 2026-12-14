# 792 Part B · corrected Desktop branch check · 2026-12-13

DEC-023(a), API-REV-005. Pre-delivery CI on the committed IR-007 / CRR-004
revision. No merge, release, version change, publication or Windows PC work
by Delivery. See [the first build](DEL-B-CI.md) for the original failure
and the retained Server Docker and Application SDK checks.

## Input and dispatch

- Repository: `AutoByteus/autobyteus-workspace`,
  `codex/autobyteus-792-windows-computer-engine`.
  Exact SHA: `ace5b3d1dd4799afec5e9835f8f120e70fa9a32e`.
  `RELEASE.md` at that SHA, “Build-only release run” and “Recovery”.
- Since `ae327b1f13`, CR-6 corrects Windows archive writes and adds a
  regression test; CR-7 records the reviewed workflow digest in the trust
  check without changing the workflow, signer, or older entries. Other
  changes are records, `TESTING.md` and the scoped Gitleaks exception.
  No Server Docker or SDK input changed. Reuse 49112254036 and 49112239201
  respectively; no new run requested for either.
- [IMP-82](IMP-82-witness-excerpt.log) clean-clone desktop witness on
  `65dccd40ae`: 33/33, including drift. [IMP-87](IMP-87-reviewed-tree.log)
  confirmed the only digest change, review at `2be8978256`, and licensing
  consistency. Verified no non-ticket changes from the tested code and
  computed the same workflow SHA-256 from the requested Git object:
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
- Incremental secret scan and `git diff --check` passed on all 12 new
  commits; repository hygiene passed on 119,783 tracked files including
  the new evidence (max path 200/200). Pushed just the requested SHA
  with `git push --no-follow-tags` after verifying the old tip; verified
  the new tip before `pnpm release:test --ref <ticket-branch>`.
  Run 49116622140 matched the branch, SHA and Desktop workflow dispatch,
  with `publish_release=false` and no release tag. The ID and SHA went
  directly to API/E2E on dispatch. No dirty files included.

## Result: Desktop build-only passed

All six builds and metadata resolution succeeded on attempt 1. The Linux
clean Ubuntu AppImage checks and packaged server startup passed on both
architectures. The macOS Prisma, packaged terminal and signing policy
checks passed on ARM64 and Intel. Authenticated Linux release signing and
GitHub Release publication were **skipped**. The remote ticket branch
still matched the named commit at completion. No release clearance implied.

### Resolution of the two Linux failures

The previously failing native and signed-record step passed on both
architectures. The workflow and test ran without exceptions or bypasses.

- x64 job 151088731490: line 1247 `ok 32 - (f) repository drift`;
  lines 1565–1568 show 84/84, zero failures.
- ARM64 job 151088731506: line 1309 the same `ok 32`; lines 1627–1630
  show 84/84, zero failures.

Both Linux jobs then built and uploaded. This supersedes the Linux CI
failure of 49112241661 for this corrected revision, not the independent
Windows PC checks.

### Windows / WSL pair for API/E2E

- Windows job 151088731559 line 1404: x64 NSIS target
  `AutoByteus_personal_windows-1.5.16-beta.11.exe`. The branch version
  label does not identify a published release. Use artifact **16677846620**.
- WSL job 151088731449 verified the rejoined export before upload, including
  no root Docker marker, WSL settings, user restrictions, VNC socket
  configuration, server version, non-container detection and contract-4
  eligibility on linux-x64. Use artifact **16677907285**.
- The two new ZIP digests in Actions match the job upload logs (Windows
  line 1457, WSL line 1876). Delivered each ID and digest to API/E2E as
  available. Do not mix with the previous run. Delivery did not download
  or run the installers. Download checks, Windows setup and runtime proof
  are separate API/E2E responsibilities.
- WSL log lines 1550–1564, `autobyteus-wsl-1.5.16-beta.11-x64.tar.gz`;
  runner-reported unpacked size 5,844,115,456 bytes:

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `c417a92c07b00e738be43aa9959cf805ed7b04369166169f6960581e38c0d620` |
| .002 | 533229770 | `767c7743b9bc82fe087689ffe9adc1be3114c6727c7cc0f5f49c6e6cb7113c17` |
| Rejoined gzip | 2433229770 | `6e2bd2f6d7f8e96e291b770261d51ea3da2f59c07a1224f021385020dc376cdc` |

## Actions runs and jobs (UTC · 2026-12-13)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49116622140](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140) | 1 | **Run** | 13:39:45 → 14:05:37 | **success** |
| desktop | 1 | [Resolve Release Metadata 151088259320](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088259320) | 13:39:49 → 13:41:15 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151088731449](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088731449) | 13:41:17 → 13:53:50 | success |
| desktop | 1 | [Build Linux x64 151088731490](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088731490) | 13:41:16 → 13:47:44 | success |
| desktop | 1 | [Build macOS Intel x64 151088731492](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088731492) | 13:41:17 → 14:05:36 | success |
| desktop | 1 | [Build Linux ARM64 151088731506](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088731506) | 13:41:19 → 13:49:45 | success |
| desktop | 1 | [Build macOS ARM64 151088731528](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088731528) | 13:41:17 → 14:05:05 | success |
| desktop | 1 | [Build Windows x64 151088731559](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151088731559) | 13:41:17 → 13:52:32 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151091421215](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151091421215) | — | skipped |
| desktop | 1 | [Publish GitHub Release 151096469469](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/job/151096469469) | — | skipped |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-arm64` | [16678481002](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/artifacts/16678481002) | 791432224 | `d831070314a13105d1216997698996a498d1a4d8acbdd749763af795caa7233b` | 2027-03-13 |
| `wsl-x64` | [16677907285](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/artifacts/16677907285) | 2433230896 | `e0762bd800fad2706e0856ddc75a5884fb40f0d7f749490a61cfde69d8d87d67` | 2027-03-13 |
| `macos-x64` | [16677878212](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/artifacts/16677878212) | 840006266 | `5708bb4ce60a73d0a2de4458369304a3f9a32c3ebcef92bfa1ece7224f201a3d` | 2027-03-13 |
| `windows-x64` | [16677846620](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/artifacts/16677846620) | 144001139 | `7ec22c4837e64b43518b843e86f21dde74f54b87ffa6dd67e8d21c991e87fcfe` | 2027-03-13 |
| `linux-arm64` | [16677606843](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/artifacts/16677606843) | 350653814 | `33b15cb3d26b4b3b46bcad42b60c23eb9ca3ebda965fad36047544f38b876879` | 2027-03-13 |
| `linux-x64` | [16677423267](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49116622140/artifacts/16677423267) | 360305971 | `8f1ee13082dcd955f33908a0b4565b3a0f49e5530acf537d567006460171feae` | 2027-03-13 |
