# 792 Part B · IR-010 build-only checks · 2026-12-13

Pre-delivery branch CI for API-REV-008, DEC-023(a), CRR-010 Pass. Guide:
`RELEASE.md` at `c1d87651fd12ab0d5826464181d64daae11ed908`, “Build-only
release run” and “Recovery”. Version 1.5.16 identifies the branch package,
not a new public release.

## Revision and preflight

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`.
  Verified no existing runs on the requested commit. The previous tip
  was `05604f6fe0`. Pushed the named SHA only with `git push --no-follow-tags`
  and verified the new ref before dispatch. No local or untracked test
  output was included.
- IR-010 changes the starter, WSL session, shared folders, UI and tests.
  Only ticket records followed `f5e0ffba17`. Checked
  [IMP-130](IMP-130-scope-excerpt.log) for licensing and reused the
  [IMP-99](IMP-99-fresh-witness-excerpt.log) 33/33 clean-clone desktop
  witness after verifying the workflow, pinned scripts and metadata
  validator have not changed. Workflow SHA-256:
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
  Secret gate and `git diff --check` passed on the 19 incoming commits;
  repository hygiene passed on 119,965 tracked files (longest 200/200).
- Ran `pnpm release:test --ref <ticket-branch>` (publication off) and
  `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`
  (both starter and WSL inputs changed). No release tag input. Verified
  both workflows, events, branch and SHA; sent IDs to API/E2E at dispatch.
  Unchanged SDK paths, lockfile and workflow: retained verification
  49112239201 only. No reuse of an earlier installer or image.

**Desktop and Server Docker passed on attempt 1.** All required jobs
passed without retries. Both Linux architectures passed native and
signed-record units, clean Ubuntu AppImage checks and packaged server
startup. Both macOS jobs passed signing policy checks. Only built-in
runner checks were used; authenticated Linux release signing and GitHub
Release publication were skipped. Remote branch still at the requested
SHA at completion. No release tag, publication, merge or deployment.

## Windows / WSL gate · passed

Fresh matched artifacts, Desktop run **49138647100**, version 1.5.16.
Runner job **151158671290** checked the rejoined WSL export on Linux x64:

- Line 1540 lists exactly `copyq, dbus, disable_screensaver, fcitx, tigervnc, xfce`.
  Lines 1541–1547 contain non-fatal Chromium system-bus/UPower diagnostics
  in this isolated container. No substitute browser or skip.
- Line 1548: “Chromium opened the sign-in page; fixture listener closed.”
  The check exercised the local rendered fixture, not a live account.
  Lines 1549–1555 show the full post-open TCP inventory and ownership:

```text
127.0.0.1:29700 node pid=43 (server)
127.0.0.1:37263 node pid=43 (server)
127.0.0.1:43675 node pid=43 (server)
```

- Lines 1557–1571: `autobyteus-wsl-1.5.16-x64.tar.gz` (unpackedBytes
  5,844,107,264). Each part is within 1,900,000,000 bytes. Counts sum to
  the joined size. These are the runner's file digests, not ZIP digests.

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `ee552c6358fc91535dd5834161ec28799cad6ce5f8ecb9d08cbf186cfb781044` |
| .002 | 533233641 | `86ddcd242260fb8e315a23c374ba57896f1d9a9179623ad5223d01a17746624b` |
| Rejoined gzip | 2433233641 | `3c3d9de0a3b384ca9aba2d543bbe270c60f584d00ecf91c87d4c693ae2ab79c7` |

Windows job 151158671396 line 1381 built NSIS x64
`AutoByteus_personal_windows-1.5.16.exe`. The two ZIP IDs, sizes and
SHA-256s in the artifact table match the upload records (Windows
lines 1434–1437 and WSL 1883–1886). Sent Windows **16686579720** and
WSL **16686623106** to API/E2E for download integrity checks and isolated
testing. These checks do not prove shutdown, shared-root recovery or
mirrored networking on a Windows machine.

## Server Docker

Job 151160494687 line 369 verified the dry-run index of exactly:

- linux/amd64 `sha256:e2100ee92d6bca728b000623932b8a43b65671d5dd01342aa244bdb67dc1f967`
- linux/arm64 `sha256:55e8af18a6b48c55e93ebad8d3c016fb508069998cac4e83fbf520e2026291d3`

Images were pushed untagged by digest. Both jobs extracted, archived,
described and signed the server packages on the runners. Both build-only
summaries passed. Both package uploads and the beta move were skipped.
The server artifacts are digest files and Buildx records, not packages.

## Actions runs and jobs (UTC · 2026-12-13)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49138647100](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100) | 1 | **Run** | 17:09:55 → 17:38:14 | **success** |
| desktop | 1 | [Resolve Release Metadata 151158194130](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158194130) | 17:09:59 → 17:11:20 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151158671290](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158671290) | 17:11:22 → 17:22:25 | success |
| desktop | 1 | [Build macOS ARM64 151158671382](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158671382) | 17:11:26 → 17:34:16 | success |
| desktop | 1 | [Build Windows x64 151158671396](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158671396) | 17:11:22 → 17:21:36 | success |
| desktop | 1 | [Build macOS Intel x64 151158671404](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158671404) | 17:11:26 → 17:38:13 | success |
| desktop | 1 | [Build Linux x64 151158671487](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158671487) | 17:11:22 → 17:20:31 | success |
| desktop | 1 | [Build Linux ARM64 151158671564](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151158671564) | 17:11:24 → 17:21:46 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151162242217](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151162242217) | — | skipped |
| desktop | 1 | [Publish GitHub Release 151167835820](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/job/151167835820) | — | skipped |
| [server-docker 49138649896](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896) | 1 | **Run** | 17:09:57 → 17:18:25 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151158201089](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/job/151158201089) | 17:10:00 → 17:10:03 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151158229324](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/job/151158229324) | 17:10:05 → 17:16:39 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151158229374](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/job/151158229374) | 17:10:07 → 17:16:07 | success |
| server-docker | 1 | [Publish Server Image 151160494687](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/job/151160494687) | 17:16:41 → 17:16:55 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151160585090](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/job/151160585090) | 17:16:57 → 17:18:24 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151160585163](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/job/151160585163) | 17:16:58 → 17:18:15 | success |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-x64` | [16687419394](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/artifacts/16687419394) | 839433175 | `5e7ad7933f101326c472d66e2b3da9a59c0f96398dc72040b7667c798271fc75` | 2027-03-13 |
| `macos-arm64` | [16687287275](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/artifacts/16687287275) | 791642980 | `86e03d97f1bb4de2227dc3df7fc23ccb56b70339edf13ef895d9549b1bad4349` | 2027-03-13 |
| `linux-x64` | [16687126347](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/artifacts/16687126347) | 360308942 | `4cfd7169bcd34835a23231281bc8d937f7ed91d0a2f7b3409f649cfcbcf5bdc8` | 2027-03-13 |
| `linux-arm64` | [16686862168](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/artifacts/16686862168) | 350657379 | `f0102c5073935b67af90f21b6061ae3763dc54d810650b8e49fad16486acd9c9` | 2027-03-13 |
| `wsl-x64` | [16686623106](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/artifacts/16686623106) | 2433234695 | `d87889ec4f04a9d499fab7da7af215fa7ee64e92c31c5358412a24c5642a6efe` | 2027-03-13 |
| `windows-x64` | [16686579720](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138647100/artifacts/16686579720) | 144028452 | `7778b8cc9afa95ba255604833c2c5fd3bfa8fac52e716e7903d56a02875e79b4` | 2027-03-13 |
| `server-image-digest-amd64` | [16687280544](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/artifacts/16687280544) | 185 | `03e9924249ae72c8034db2f9077f001e74674c0470dfa7bac4af0755dccb1c94` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~9TPOK2.dockerbuild` | [16687275365](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/artifacts/16687275365) | 149722 | `6ab618877f4a96db8d8ee2834d700ae57a810f31505349109d1d61766746a222` | 2027-03-13 |
| `server-image-digest-arm64` | [16687155924](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/artifacts/16687155924) | 185 | `d52f5770f24a58453238cf0aff259e629a1898c41a26f239e7faaa7b1d27c870` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~XKRLDB.dockerbuild` | [16686279896](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49138649896/artifacts/16686279896) | 152450 | `ed12a72a968164d0888e4a7c1a465552fb947697e5165616a919df95aac3498d` | 2027-03-13 |
