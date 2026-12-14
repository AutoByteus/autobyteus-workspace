# 792 Part B · IR-013 build-only checks · 2026-12-14

Pre-delivery branch CI for API-REV-010, DEC-023(a), CRR-015 Pass. Guide:
`RELEASE.md` at `ab74281aebd4dc53683c52a84272fba3e3a69165`, “Build-only
release run” and “Recovery”. Version 1.5.16 identifies the branch package,
not a new public release.

## Revision and preflight

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`.
  Verified no existing runs on the requested commit. The previous tip
  was `110d507787`. Pushed the named SHA only with `git push --no-follow-tags`
  and verified the new ref before dispatch. The push carried the ticket's
  local record commits too (API/E2E `d78dc182d0`, IR-011 receipt
  `b0aae7c6c5`). No untracked test output. No base integration in this
  request; the IR-013 handoff leaves the `origin/personal` merge to delivery.
- Since `110d507787`: IR-012 and IR-013 change the Windows port check and
  port-holder report, the waiting note and refusal screens, the starter's
  WSL port wait and their tests (15 files). Only ticket records followed
  `ce37ed5c8e`. Reused the
  [IMP-99](IMP-99-fresh-witness-excerpt.log) 33/33 clean-clone desktop
  witness after verifying that the workflow, pinned scripts and metadata
  validator have not changed since `7f7b6d3d8d`. Workflow SHA-256:
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
- Secret gate passed on the 21 incoming commits. Licensing is consistent and
  repository hygiene passed on 120,126 tracked files (longest 200/200).
  `git diff --check` flags trailing whitespace only in raw `IMP-*` logs
  under this ticket's evidence, left as captured; clean outside `tickets/`.
- Ran `pnpm release:test --ref <ticket-branch>` (publication off) and
  `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`
  (starter inputs changed). No release tag input. SDK inputs, lockfile and
  workflow unchanged: retained verification 49112239201 only. No reuse of
  an earlier installer or image.

**Desktop and Server Docker passed on attempt 1.** All required jobs
passed without retries. Both Linux architectures passed native and
signed-record units (84/84), clean Ubuntu AppImage checks and packaged
server startup. Both macOS jobs passed signing policy checks. Only
built-in runner checks were used; authenticated Linux release signing and
GitHub Release publication were skipped. Remote branch still at the
requested SHA at completion. These runs made no release tag, publication,
merge or deployment.

## Windows / WSL gate · passed

Fresh matched artifacts, Desktop run **49205296751**, version 1.5.16.
Runner job **151372600544** checked the rejoined WSL export on Linux x64:

- Line 1522 lists exactly `copyq, dbus, disable_screensaver, fcitx, tigervnc, xfce`.
  Lines 1523–1529 contain non-fatal Chromium system-bus/UPower diagnostics
  in this isolated container. No substitute browser or skip.
- Line 1530: “Chromium opened the sign-in page; fixture listener closed.”
  The check exercised the local rendered fixture, not a live account.
  Lines 1535–1537 and the `LISTEN` lines before them show the full
  post-open TCP inventory and ownership:

```text
127.0.0.1:40245 node pid=43 (server)
127.0.0.1:29700 node pid=43 (server)
127.0.0.1:43057 node pid=43 (server)
```

- Lines 1539–1553: `autobyteus-wsl-1.5.16-x64.tar.gz` (unpackedBytes
  5,844,115,456). Each part is within 1,900,000,000 bytes. Counts sum to
  the joined size. These are the runner's file digests, not ZIP digests.

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `91192412f4588e098182eb0bdd59386b236096f27b7518520d6c2f5acca4d960` |
| .002 | 533233454 | `c02e7d20340416015595419b81636c16b0ba4e90c877cbf92d8170a08360614e` |
| Rejoined gzip | 2433233454 | `1bd9dbc32727558e38a7fef3d615ce4bd40b0ae5a2d931bb5aba7c61adcff564` |

Windows job 151372600913 line 1382 built NSIS x64
`AutoByteus_personal_windows-1.5.16.exe`. The two ZIP IDs, sizes and
SHA-256s in the artifact table match the upload records (Windows lines
1435–1438 and WSL 1865–1868). Sent Windows **16715340040** and
WSL **16715017259** to API/E2E for download integrity checks and isolated
testing. These checks do not prove the port check, the waiting notes or
mirrored networking on a Windows machine.

## Server Docker

Job 151374647116 line 369 verified the dry-run index of exactly:

- linux/amd64 `sha256:a09784d9a93072c7a553174b87d1ed4ce7c06534c361f8951093115b73ad295a`
- linux/arm64 `sha256:60d220c5b7617ae4d12576e257776649d4023706057e2a9662a08777292aafab`

Images were pushed untagged by digest; the beta-tag, GitHub-release wait and
package upload steps were skipped. Docker Hub's newest tags (`beta`,
`1.5.17-beta.1`, 03:20 UTC) predate the 03:26 dispatch and belong to another
release. The server artifacts are digest files and Buildx records, not
packages.

## Actions runs and jobs (UTC · 2026-12-14)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49205296751](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751) | 1 | **Run** | 03:26:01 → 03:55:01 | **success** |
| desktop | 1 | [Resolve Release Metadata 151372066780](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372066780) | 03:26:03 → 03:27:27 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151372600544](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372600544) | 03:27:28 → 03:37:43 | success |
| desktop | 1 | [Build Linux x64 151372600581](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372600581) | 03:27:29 → 03:36:33 | success |
| desktop | 1 | [Build Linux ARM64 151372600584](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372600584) | 03:27:31 → 03:33:31 | success |
| desktop | 1 | [Build macOS ARM64 151372600602](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372600602) | 03:27:29 → 03:52:03 | success |
| desktop | 1 | [Build macOS Intel x64 151372600624](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372600624) | 03:27:32 → 03:55:01 | success |
| desktop | 1 | [Build Windows x64 151372600913](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151372600913) | 03:27:29 → 03:37:21 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151376021967](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151376021967) | — | skipped (expected) |
| desktop | 1 | [Publish GitHub Release 151382761316](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/job/151382761316) | — | skipped (expected) |
| [server-docker 49205299916](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916) | 1 | **Run** | 03:26:02 → 03:34:49 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151372080958](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/job/151372080958) | 03:26:06 → 03:26:09 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151372111070](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/job/151372111070) | 03:26:13 → 03:32:52 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151372111131](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/job/151372111131) | 03:26:11 → 03:32:52 | success |
| server-docker | 1 | [Publish Server Image 151374647116](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/job/151374647116) | 03:32:54 → 03:33:10 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151374756011](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/job/151374756011) | 03:33:12 → 03:34:35 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151374756090](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/job/151374756090) | 03:33:12 → 03:34:48 | success |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `windows-x64` | [16715340040](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/artifacts/16715340040) | 144026570 | `3082975024d7762417fe662616d9ca1d7baa328eb8d27947fea6d5b6023a8e98` | 2027-03-14 |
| `macos-x64` | [16715068426](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/artifacts/16715068426) | 839948969 | `9b29a6472e0a303d197ac243de19226d8ad71fc2bbfd261061516d86da209303` | 2027-03-14 |
| `wsl-x64` | [16715017259](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/artifacts/16715017259) | 2433234508 | `9715c19580dd435a9306249df69c38b8450e132801e5be5f0522be7989eaff09` | 2027-03-14 |
| `linux-x64` | [16714931548](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/artifacts/16714931548) | 360316458 | `9468580e5b77eab26c9abaf9c758f5f553411ee4583641e7fa6f5c009abffe4f` | 2027-03-14 |
| `linux-arm64` | [16714571666](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/artifacts/16714571666) | 350667023 | `7c898d5a6793ed7385993dd45ffdd6e82f32af7a81ac250bf4eb79e436d9d2f2` | 2027-03-14 |
| `macos-arm64` | [16714564262](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205296751/artifacts/16714564262) | 791520702 | `fc3252c4c38c403c3abda6606a3d29b599bd8282a22d890d181c3572a4f1a38b` | 2027-03-14 |
| `AutoByteus~autobyteus-workspace~3IC81L.dockerbuild` | [16714935708](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/artifacts/16714935708) | 152481 | `078f7ec20e5f2df7eb7983fa10ea6b07e5d4bd7d904dc2cbaf224b97d038f3a9` | 2027-03-14 |
| `server-image-digest-arm64` | [16714348876](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/artifacts/16714348876) | 183 | `71902e28679ae33cbd6c2dbd180f7ec019f1b4329e9203b3dfb29ce1a5f27f69` | 2026-12-21 |
| `AutoByteus~autobyteus-workspace~SEODE6.dockerbuild` | [16714324158](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/artifacts/16714324158) | 153604 | `599f7256aff9e4748ee7c0e66aaea6c9dcba0cd83f905b60d65204baafef7e6d` | 2027-03-14 |
| `server-image-digest-amd64` | [16713954142](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49205299916/artifacts/16713954142) | 186 | `fa278b2e8c20e23378a5f1679f80cbc01d4f223ee172cd2aa1ae8d79aba63db9` | 2026-12-21 |
