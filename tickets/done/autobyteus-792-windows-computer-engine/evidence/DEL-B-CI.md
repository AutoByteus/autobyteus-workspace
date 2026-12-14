# 792 Part B · branch build checks, 2026-12-13

DEC-023(a) support for API-REV-004 only. Not a delivery, tag, public release,
approval for a beta, or Windows PC verification. Read with `RELEASE.md` at
the build commit (blob `b1f9923148e60afe9b7155940690af247f323b9a`),
“Secret Gate”, “Build-only release run” and “Recovery”.

## Revision and first push

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`
  · `ae327b1f13abbcf6d7c26ca5eca3aa7d1afbcc66` (committed SR-020).
  From `2f95912384` only six test paths and ticket records changed. No
  uncommitted API/E2E files or generated output in the push. Fetched
  `origin/personal` at `f711865e43377115160704e9e187d09e07a2f645`;
  114 ahead / one behind (records only). No base integration in this request.
- Passed `python3 scripts/check_licensing.py` (9,856) and
  `python3 scripts/check_repository_artifact_hygiene.py` (119,758,
  max path 200/200). `scripts/check_secrets.sh origin/personal..<build>`
  with Gitleaks 8.30.1 flagged one historical finding: the literal parent
  commit ID followed by punctuation after “API-REV-002 records:” in this
  ticket's `release-deployment-report.md`, revision `f7e312a313` line 12.
  Verified against Git; not a credential. Matched only that commit AND path
  AND exact punctuated hash for the one rule. Full 114-commit range passed
  with that local configuration **before** the first push. The config-only
  commit `9724aaac98` is local, **not** in the CI build (115 commits passed).
- Pushed only the exact build SHA to the ticket ref with `--no-follow-tags`.
  Verified the remote ref and each run's branch, SHA, event and workflow.
  Desktop: `pnpm release:test --ref <ticket-branch>` (publish off).
  Server: `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`.
  SDK: push verification, no manual dispatch. No release tag input.

## Outcome: Desktop blocked; Server Docker and SDK passed

The two macOS jobs passed their Prisma, terminal-runtime, signing policy
and upload steps. Windows and WSL artifacts were available independently
of Linux. Linux release signing and GitHub Release publication were
skipped. No merge, tag, publication or deployment. The remote ticket
ref still matched the build SHA at the end of the run. The two Linux
jobs require follow-up; this is **not** release clearance. Local evidence
and later work on the shared ticket are not inputs to these runs.

### Linux desktop · blocked, ours

Desktop 49112241661, “Check native and signed-record units”: x64 job
151074880880 lines 1245, 1251 and ARM64 job 151074880941 lines 1313, 1319.
Each 83/84; test 32 in `scripts/desktop-package/desktop-signing-witness.test.mjs:81`:

> Signing code at the commit to tag is not the latest reviewed version: .github/workflows/release-desktop.yml. Review the change and append it to reviewedSigningCode; no tag created.

The WSL workflow edit changed the reviewed file. API/E2E isolated the
same check on fresh exports: base `0c5c22e231` passes; this SHA fails.
See API/E2E’s `B-CI-linux.log` and `B-CI-repro.log`.
Reported both jobs to API/E2E for the local gate and defect route. Their
local follow-up `29c4a1db2d` makes the existing signing-witness suite
mandatory on a fresh checkout before desktop CI for these changes. It is
not the trust correction. No same-SHA retry, witness override, trust edit
or Linux desktop artifact in this run.
Require review/correction and a new branch run on the corrected revision.

### Windows / WSL · build artifacts ready

- Windows job 151074880923 line 1404 built the x64 NSIS target
  `AutoByteus_personal_windows-1.5.16-beta.11.exe`. The branch version is
  **not** a release. Its upload step selects the EXE and `latest.yml`.
- WSL job 151074880961 ran `scripts/release/build-wsl-archive.sh` on this
  checkout. The rejoined archive passed `check-archive.sh`: no root Docker
  marker, WSL settings, user restrictions, private VNC socket configuration,
  package version, non-container detection and contract-4 eligibility on
  linux-x64. These are runner checks, not a boot of WSL on Windows.
- Runner description (lines 1525–1539): `autobyteus-wsl-1.5.16-beta.11-x64.tar.gz`.
  Unpacked size reported: 5,844,172,800 bytes.

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `2e48e056b8dc7063a656487b3a01b90d1038068962e083808ec13c869bb2503d` |
| .002 | 533231506 | `dbceaf0d91b1ab185562cecaf4d6c64d72b8a820d247c36ba2d9b28082218c5a` |
| Rejoined gzip | 2433231506 | `16c9e3f4fd85df8c6b90101ca11604c73e19d7a718d0754f7131f892fcc15ac8` |

Both Windows and WSL ZIP digests in Actions metadata match the upload
logs (lines 1457 and 1851 respectively). IDs and digests supplied to API/E2E.
Download verification, unpacking and the isolated Windows checks are theirs.

### Server Docker and SDK · passed

- Server jobs built and pushed **untagged** images by digest. Job 151076747028
  line 369 confirmed exactly the following in the dry-run index:
  linux/amd64 `sha256:eed663df9d5f323b3d001f9d074264627b30b407b94c9f7a9fd88c7fadd14bc2`
  and linux/arm64 `sha256:56c4e53c8044dfb3a8d3ce8a11e42d9682315f2723e7fc03349609e3e4db8d6f`.
  No tag push; “Move beta tag” skipped. Both server package jobs extracted,
  archived, described and signed on the runners. Build-only summaries
  succeeded and release uploads were skipped. The artifacts below are
  digest files and Buildx records, not server release packages.
- SDK verification of all four packages including npm dry-run succeeded;
  tarballs retained and “Publish to npm” skipped.

## Actions runs and jobs (UTC · 2026-12-13)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49112241661](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661) | 1 | **Run** | 12:56:11 → 13:23:03 | **failure** |
| desktop | 1 | [Resolve Release Metadata 151074472151](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074472151) | 12:56:15 → 12:57:34 | success |
| desktop | 1 | [Build Linux x64 151074880880](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074880880) | 12:57:36 → 12:59:19 | failure |
| desktop | 1 | [Build macOS ARM64 151074880907](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074880907) | 12:57:37 → 13:22:56 | success |
| desktop | 1 | [Build macOS Intel x64 151074880913](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074880913) | 12:57:37 → 13:23:02 | success |
| desktop | 1 | [Build Windows x64 151074880923](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074880923) | 12:57:36 → 13:06:16 | success |
| desktop | 1 | [Build Linux ARM64 151074880941](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074880941) | 12:57:39 → 12:59:40 | failure |
| desktop | 1 | [Build and verify Windows Linux archive 151074880961](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151074880961) | 12:57:36 → 13:06:25 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151075507452](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151075507452) | — | skipped |
| desktop | 1 | [Publish GitHub Release 151082952391](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/job/151082952391) | — | skipped |
| [server-docker 49112254036](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036) | 1 | **Run** | 12:56:19 → 13:05:15 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151074510917](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/job/151074510917) | 12:56:22 → 12:56:26 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151074538822](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/job/151074538822) | 12:56:30 → 13:03:09 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151074538860](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/job/151074538860) | 12:56:28 → 13:03:32 | success |
| server-docker | 1 | [Publish Server Image 151076747028](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/job/151076747028) | 13:03:34 → 13:03:53 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151076854370](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/job/151076854370) | 13:03:55 → 13:05:12 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151076854407](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/job/151076854407) | 13:03:55 → 13:05:14 | success |
| [application-sdk 49112239201](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112239201) | 1 | **Run** | 12:56:10 → 12:59:31 | **success** |
| application-sdk | 1 | [Verify the four packages 151074460077](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112239201/job/151074460077) | 12:56:12 → 12:59:30 | success |
| application-sdk | 1 | [Publish to npm 151075457718](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112239201/job/151075457718) | — | skipped |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-arm64` | [16676577213](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/artifacts/16676577213) | 791525893 | `14938f90356389b774f2e9a8496276bf3301f9d7c127eba5f075240eaca0ae4c` | 2027-03-13 |
| `macos-x64` | [16676337989](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/artifacts/16676337989) | 839709630 | `ed9409611961ff90234108286b28aaa4aa0c0875456308c5e0e48fc3f941b283` | 2027-03-13 |
| `wsl-x64` | [16675887517](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/artifacts/16675887517) | 2433232632 | `402f9e6750e9d1e09d55688e1fc3e22852997df586fe81d395e9e33b39ac54bc` | 2027-03-13 |
| `windows-x64` | [16675164082](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112241661/artifacts/16675164082) | 144001755 | `7d89e050ecc78792979896aaaa3afa5e13a5a9e1ab355c614c70d7fdee029de0` | 2027-03-13 |
| `AutoByteus~autobyteus-workspace~WME6LB.dockerbuild` | [16676100348](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/artifacts/16676100348) | 154285 | `028626aab64cdc740eb3671d0f48026110c0a8b0a9a0eed151d7e86d797536c6` | 2027-03-13 |
| `server-image-digest-arm64` | [16675941673](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/artifacts/16675941673) | 186 | `0ab9896c4723640e7bdb9946f70fb41a736312998c53f4bfd1a8bbb9b91f7ac5` | 2026-12-20 |
| `server-image-digest-amd64` | [16675452744](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/artifacts/16675452744) | 185 | `48fbb0d3e860e5726cd4a2fcd1400d5709e156eabb7424810c79c4403f08d5f5` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~TFLXSE.dockerbuild` | [16675219719](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112254036/artifacts/16675219719) | 154983 | `7d73c9f97d55a031fb51906482ea34dbb76a53b50418e114b527e4a25d1ae09c` | 2027-03-13 |
| `application-sdk-tarballs` | [16675607231](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49112239201/artifacts/16675607231) | 238123 | `737bf589d8e716b50e6c6a4e7e5cf34129a24f33278a472560d3951b8a605269` | 2026-12-27 |
