# 792 Part B · IR-014 build-only checks · 2026-12-14

Pre-delivery branch CI for API-REV-011, DEC-023(a), CRR-017 Pass. Guide:
`RELEASE.md` at `7def4fb3e076423f508339ddf4027e77e07a75ec`, “Build-only
release run”, “Secret Gate” and “Recovery”. Version 1.5.17-beta.1 identifies the
branch package, not a release of this ticket.

## Revision and preflight

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`.
  Verified no existing runs on the requested commit. The previous tip was
  `ab74281aeb`. Pushed the named SHA only with `git push --no-follow-tags`
  and verified the new ref before dispatch. The local branch head was one
  records-only commit further (`c71112f874`); it was not pushed.
- Since `ab74281aeb`: base merges `17e97c25ce` (`origin/personal`
  `2102e534b9`) and `10564ed112` (`b8485fcf1b`), the move of the branch's
  tests into the test catalog, and IR-014's Windows port-conflict guidance
  (SR-031). The requested commit contained all of `origin/personal` as
  fetched during preflight (`b8485fcf1b`). `personal` moved to `a3492e07f0`
  at 06:31–06:33 UTC, after dispatch (`TESTING.md` and the server's test
  type config outside `tickets/`); it is not in this build and a trial merge
  has no conflict.
- The signing-pinned workflow, scripts and metadata validator have not
  changed since `7f7b6d3d8d`, so the
  [IMP-99](IMP-99-fresh-witness-excerpt.log) 33/33 clean-clone desktop
  witness is reused. Workflow SHA-256:
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
- Secret gate passed on `origin/personal..7def4fb3e0` (220 commits) and, with
  `git show --remerge-diff` piped to gitleaks, on both merge commits' own
  resolutions. A first call passed extra arguments the script ignores and so
  scanned all history: 104 findings, none dated on or after the 2026-10-20
  history audit (autobyteus-221) and none in the push range.
- Licensing is consistent and repository hygiene passed on 121,155 tracked
  files (longest 200/200). `git diff --check` is clean for the branch's files
  outside `tickets/`.
- Ran `pnpm release:test --ref <ticket-branch>` (publication off) and
  `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`.
  The push itself started the verify-only Application SDK run (the pushed
  range holds SDK files); npm publish needs a tag and was skipped.

**Desktop, Server Docker and SDK verify passed on attempt 1.** All required
jobs passed without retries. Both Linux architectures passed native and
signed-record units (84/84), clean Ubuntu AppImage checks and packaged
server startup. Both macOS jobs passed signing policy checks. Only built-in
runner checks were used; authenticated Linux release signing, GitHub Release
publication and npm publication were skipped. These runs made no release tag,
publication, merge into `personal` or deployment.

## Windows / WSL gate · passed

Fresh matched artifacts, Desktop run **49225904656**, version 1.5.17-beta.1.
Runner job **151438942412** checked the rejoined WSL export on Linux x64:

- Line 1562 lists exactly `copyq, dbus, disable_screensaver, fcitx, tigervnc, xfce`.
  Lines 1563–1569 contain non-fatal Chromium system-bus/UPower diagnostics
  in this isolated container. No substitute browser or skip.
- Line 1570: “Chromium opened the sign-in page; fixture listener closed.”
  The check exercised the local rendered fixture, not a live account.
  Lines 1575–1577 and the `LISTEN` lines before them show the full
  post-open TCP inventory and ownership:

```text
127.0.0.1:36517 node pid=43 (server)
127.0.0.1:36285 node pid=43 (server)
127.0.0.1:29700 node pid=43 (server)
```

- Lines 1579–1593: `autobyteus-wsl-1.5.17-beta.1-x64.tar.gz` (unpackedBytes
  5,844,135,936). Each part is within 1,900,000,000 bytes. Counts sum to
  the joined size. These are the runner's file digests, not ZIP digests.

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `43a835c8b4be381cb4345510240ef9e7ac86a8d36b04f163b30dc4e20ae6efe9` |
| .002 | 533237623 | `0ce074bcd3e454c4725780fef190a677908a5398d31b524872a64fca94167181` |
| Rejoined gzip | 2433237623 | `16ce53c050be332364dfb1c037aa5321eb6b7a8d2790b4c2d87bb592cff69fa6` |

Windows job 151438942472 line 1385 built NSIS x64
`AutoByteus_personal_windows-1.5.17-beta.1.exe`. The two ZIP IDs, sizes and
SHA-256s in the artifact table match the upload records (Windows lines
1438–1441 and WSL 1905–1908). Sent Windows **16723711963** and
WSL **16723344143** to API/E2E. These checks do not prove behavior on a
Windows machine; API/E2E does not use the founder's PC this round (DEC-030).

## Server Docker

Job 151441772431 line 369 verified the dry-run index of exactly:

- linux/amd64 `sha256:3a3db72c52f77b016aa15af349cbb0a317079148cb50605ae55150d23f61656a`
- linux/arm64 `sha256:5dc816b80684afd8e73717da4d530f7016a9fcd57294a8663fd42d4a0a61fa36`

Images were pushed untagged by digest; the beta-tag, GitHub-release wait and
package upload steps were skipped. Docker Hub's newest tags (`beta`,
`1.5.17-beta.1`, 03:20 UTC) predate the 06:18 dispatch and belong to another
release. The server artifacts are digest files and Buildx records, not
packages.

## Actions runs and jobs (UTC · 2026-12-14)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49225904656](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656) | 1 | **Run** | 06:18:06 → 06:46:11 | **success** |
| desktop | 1 | [Resolve Release Metadata 151438141393](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438141393) | 06:18:09 → 06:20:04 | success |
| desktop | 1 | [Build macOS Intel x64 151438942363](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438942363) | 06:20:07 → 06:46:10 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151438942412](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438942412) | 06:20:05 → 06:32:32 | success |
| desktop | 1 | [Build Linux ARM64 151438942417](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438942417) | 06:20:08 → 06:29:26 | success |
| desktop | 1 | [Build macOS ARM64 151438942433](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438942433) | 06:20:07 → 06:46:10 | success |
| desktop | 1 | [Build Linux x64 151438942450](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438942450) | 06:20:05 → 06:26:34 | success |
| desktop | 1 | [Build Windows x64 151438942472](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151438942472) | 06:20:05 → 06:29:20 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151442963607](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151442963607) | — | skipped (expected) |
| desktop | 1 | [Publish GitHub Release 151450335868](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/job/151450335868) | — | skipped (expected) |
| [server-docker 49225908790](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790) | 1 | **Run** | 06:18:08 → 06:28:25 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151438152410](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/job/151438152410) | 06:18:11 → 06:18:14 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151438187662](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/job/151438187662) | 06:18:16 → 06:26:39 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151438187724](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/job/151438187724) | 06:18:19 → 06:25:24 | success |
| server-docker | 1 | [Publish Server Image 151441772431](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/job/151441772431) | 06:26:41 → 06:27:00 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151441919760](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/job/151441919760) | 06:27:02 → 06:28:25 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151441919944](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/job/151441919944) | 06:27:02 → 06:28:21 | success |
| [sdk-verify 49225895207](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225895207) | 1 | **Run** | 06:18:01 → 06:23:52 | **success** |
| sdk-verify | 1 | [Verify the four packages 151438103216](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225895207/job/151438103216) | 06:18:04 → 06:23:51 | success |
| sdk-verify | 1 | [Publish to npm 151440572162](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225895207/job/151440572162) | — | skipped (expected) |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-arm64` | [16724248290](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/artifacts/16724248290) | 791330947 | `7c36f5e519cd3101dfa69c5aada605e7602310db4b702664cde5333459b3cce2` | 2027-03-14 |
| `macos-x64` | [16724019544](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/artifacts/16724019544) | 840052092 | `25ab1a1acb2b7eaa3296bd450e34bf5eb1d81265faed8729bb12ba3341659f58` | 2027-03-14 |
| `linux-arm64` | [16724005400](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/artifacts/16724005400) | 350664799 | `483518067a469f847c80e480fbc24ffa54a900b60c3349c80c14530e8ce66cd9` | 2027-03-14 |
| `windows-x64` | [16723711963](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/artifacts/16723711963) | 144030906 | `7d1040962dc33b9dcbda8a33d5ab04120a41f04ee2b6a71d810fb3124ab426cb` | 2027-03-14 |
| `linux-x64` | [16723711274](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/artifacts/16723711274) | 360316808 | `9b9be013a99bc46d53ed48f3d22363fea5d7fb0d8b44fe86884127655c1fd184` | 2027-03-14 |
| `wsl-x64` | [16723344143](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225904656/artifacts/16723344143) | 2433238740 | `cb547a89259d3b27749dc7a2457ca224ad56d78669579928c572d318fe77853c` | 2027-03-14 |
| `AutoByteus~autobyteus-workspace~SVSL4F.dockerbuild` | [16723870247](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/artifacts/16723870247) | 154858 | `ca1152d210dae150485cd0a8b60ae0a2bdff01696979ca0fd1e98a4f16633cc0` | 2027-03-14 |
| `server-image-digest-amd64` | [16723781133](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/artifacts/16723781133) | 185 | `93ee75febaa6150e985cedc4f04fce171995dececd005db5531e9304a006beb7` | 2026-12-21 |
| `server-image-digest-arm64` | [16723725174](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/artifacts/16723725174) | 185 | `8daa6f0fd24ad1309754f78b022ce42af46fc0f204ee2c7010918656ced89d07` | 2026-12-21 |
| `AutoByteus~autobyteus-workspace~WO0RGF.dockerbuild` | [16723680353](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225908790/artifacts/16723680353) | 153424 | `571f7d6491c1550d7af632513c0a89b7ac11effbf5333b3f2436f9efcd411104` | 2027-03-14 |
| `application-sdk-tarballs` | [16723730108](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49225895207/artifacts/16723730108) | 238279 | `2dbc8cff3b4dbca70b47480622df6c5832275faad449edcf88c65597021c4c94` | 2026-12-28 |
