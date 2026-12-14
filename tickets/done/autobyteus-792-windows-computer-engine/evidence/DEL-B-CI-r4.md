# 792 Part B · IR-009 branch checks · 2026-12-13

Pre-delivery CI for API-REV-007 under DEC-023(a), CRR-008 Pass. Followed
`RELEASE.md` at `05604f6fe01b696f95824919939f9d865496da9a`, “Build-only
release run” and “Recovery”. The branch package version is 1.5.16; these
are CI artifacts, not published assets.

## Inputs and verification

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`.
  Verified no existing runs for this SHA. Verified tip `cee95ba020`, pushed
  the named SHA only with `git push --no-follow-tags` and confirmed the
  remote before dispatch. No uncommitted changes or previous images used.
- Since [the failed run](DEL-B-CI-r3.md), only the archive verification
  container settings and `TESTING.md` changed outside tickets. No signing,
  browser or installed payload change. See [IMP-108](IMP-108-isolation.log).
  Only ticket records followed `7d064d3609`. Reused
  [IMP-99](IMP-99-fresh-witness-excerpt.log) (fresh-clone witness 33/33;
  verified unchanged workflow, signing and metadata inputs, workflow SHA-256
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`).
  Licensing passed [IMP-111](IMP-111-repo.log). The secret gate and
  `git diff --check` passed on the seven incoming commits; repository hygiene
  passed on 119,862 tracked files (longest 200/200).
- Ran `pnpm release:test --ref <ticket-branch>` (publication off) and
  `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`
  (change in `autobyteus-server-ts/docker/**`). No release tag input.
  Verified workflow, event, branch and SHA for both. API/E2E received
  both IDs on dispatch. Retained SDK verification 49112239201 after
  checking unchanged SDK inputs, lockfile and workflow.

**Desktop and Server Docker passed on attempt 1.** Both Linux architectures
passed native and signed-record units, clean Ubuntu AppImage checks and
packaged server startup. Both macOS jobs passed signing policy checks.
Only built-in runner checks were used; authenticated Linux release signing
and GitHub Release publication were skipped. Remote branch still at the
requested SHA at completion. No release tag, publication, merge or deployment.

## Windows / WSL gate · passed

Fresh matched artifacts, Desktop run **49128267056**, version 1.5.16.
Runner job **151125656727**, checking the rejoined WSL export on Linux x64:

- Line 1533 lists exactly `copyq, dbus, disable_screensaver, fcitx, tigervnc, xfce`.
  Lines 1534–1540 contain non-fatal Chromium system-bus/UPower diagnostics
  from the isolated container. No substitute browser or skip.
- Line 1541: “Chromium opened the sign-in page; fixture listener closed.”
  The check exercised the local rendered fixture, not a live account.
  Lines 1542–1548 show the full post-open TCP inventory and ownership:

```text
127.0.0.1:29700 node pid=42 (server)
127.0.0.1:37617 node pid=42 (server)
127.0.0.1:37275 node pid=42 (server)
```

- The earlier `No usable sandbox!` failure did not recur. This satisfies
  the runner portion of F-792-B14-CI. It is not proof of the Windows WSL
  runtime, a real sign-in flow, or desktop shutdown. No PC work by Delivery.
- Lines 1550–1564: `autobyteus-wsl-1.5.16-x64.tar.gz` (unpackedBytes
  5,844,123,648). Each part is within 1,900,000,000 bytes. Counts sum to
  the joined size. These are the runner's file digests, not ZIP digests.

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `96561ff6a1be9d0b507ec0cd21d6e931aa30361ca1db47597703e91861e301e4` |
| .002 | 533241970 | `31893f91ead389d42362d16c0ec6a0404bbc3574130b73a8e96d59e8493d0234` |
| Rejoined gzip | 2433241970 | `fb126334e7ab39d297e094e4d09d1e01042f8312a0c02d44f10a103ac09fde78` |

Windows job 151125656703 line 1375 built NSIS x64
`AutoByteus_personal_windows-1.5.16.exe`. The two ZIP IDs, sizes and
SHA-256s in the artifact table match the upload records (Windows
lines 1428–1431 and WSL 1876–1879). Supplied Windows **16682561634**
and WSL **16682292622** together to API/E2E for download integrity
checks and isolated testing. No prior installer or image substitution.

## Server Docker

Job 151127416900 line 369 verified the dry-run index of exactly:

- linux/amd64 `sha256:57517e636e452d5aa3ce3874a2ee7045575af10d4e470c6cceeeb7cb1b8438b7`
- linux/arm64 `sha256:9650cf71ec9b0534734c76dc381890a3da8b3bcb26206fb89bbc939794fd11c6`

Images were pushed untagged by digest. Both jobs extracted, archived,
described and signed the server packages on the runners. Both build-only
summaries passed. Both package uploads and the beta move were skipped.
The server artifacts are digest files and Buildx records, not packages.

## Actions runs and jobs (UTC · 2026-12-13)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49128267056](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056) | 1 | **Run** | 15:31:56 → 15:56:00 | **success** |
| desktop | 1 | [Resolve Release Metadata 151125043231](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125043231) | 15:31:59 → 15:33:47 | success |
| desktop | 1 | [Build Linux x64 151125656701](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125656701) | 15:33:49 → 15:40:58 | success |
| desktop | 1 | [Build Windows x64 151125656703](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125656703) | 15:33:49 → 15:42:13 | success |
| desktop | 1 | [Build Linux ARM64 151125656726](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125656726) | 15:33:52 → 15:42:33 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151125656727](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125656727) | 15:33:49 → 15:43:26 | success |
| desktop | 1 | [Build macOS Intel x64 151125656728](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125656728) | 15:33:57 → 15:56:00 | success |
| desktop | 1 | [Build macOS ARM64 151125656768](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151125656768) | 15:34:02 → 15:55:43 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151128602161](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151128602161) | — | skipped |
| desktop | 1 | [Publish GitHub Release 151133116732](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/job/151133116732) | — | skipped |
| [server-docker 49128269929](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929) | 1 | **Run** | 15:31:57 → 15:40:52 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151125052206](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/job/151125052206) | 15:32:01 → 15:32:04 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151125082384](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/job/151125082384) | 15:32:08 → 15:38:40 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151125082392](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/job/151125082392) | 15:32:06 → 15:39:03 | success |
| server-docker | 1 | [Publish Server Image 151127416900](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/job/151127416900) | 15:39:05 → 15:39:21 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151127513705](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/job/151127513705) | 15:39:23 → 15:40:51 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151127513753](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/job/151127513753) | 15:39:23 → 15:40:51 | success |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-x64` | [16682932646](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/artifacts/16682932646) | 839698998 | `8b2eb92faa527c96b946d45ed32c38cc522ae63d6ee1870de92c04293899c694` | 2027-03-13 |
| `macos-arm64` | [16682603548](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/artifacts/16682603548) | 791737580 | `c5e37f772cceb7ffc04dd3c9d5e89618dd2d300016fec541b670b6cc29c94ca0` | 2027-03-13 |
| `windows-x64` | [16682561634](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/artifacts/16682561634) | 144025275 | `4d0427198ffd980c677bbec9fd27f9beadcf749abfd6f1a90e7ed85519dd14b0` | 2027-03-13 |
| `wsl-x64` | [16682292622](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/artifacts/16682292622) | 2433243024 | `b40dc8e62c05ab31ec118a34beae9e492f4d05af7bb2f6b3d6fd76af0d283585` | 2027-03-13 |
| `linux-x64` | [16681688750](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/artifacts/16681688750) | 360302096 | `b9a6b4c7a13e32da1aacee7763ce9d1a0e2c726854f04971df206c19d4c95613` | 2027-03-13 |
| `linux-arm64` | [16681439967](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128267056/artifacts/16681439967) | 350653588 | `8a7fe1f1555541cd8639db37ea1446d5799466bc7ed577cf5cc6bea6d2f2a9e4` | 2027-03-13 |
| `server-image-digest-arm64` | [16682581896](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/artifacts/16682581896) | 186 | `07a521547cf9042e0917e6bcc8041579787dd50f2e6b0446f7b46cbf672926d2` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~41CVJM.dockerbuild` | [16682257942](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/artifacts/16682257942) | 151409 | `09f0d25391592c5e10ca21eb58e3d6e35430441bc21881f0adde17426d9e3349` | 2027-03-13 |
| `AutoByteus~autobyteus-workspace~VIFLKX.dockerbuild` | [16681629598](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/artifacts/16681629598) | 153714 | `828b0865e82501cda6b0ae5575231944d15ce7b555f0cb7cc546ea36b71a08e8` | 2027-03-13 |
| `server-image-digest-amd64` | [16681629592](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49128269929/artifacts/16681629592) | 185 | `991790f98b66ff52cf51d8f5e666677ed4c3e84a927092a8220cf2fd390db2d5` | 2026-12-20 |
