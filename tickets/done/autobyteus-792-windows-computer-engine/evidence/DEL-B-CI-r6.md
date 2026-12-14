# 792 Part B · IR-011 build-only checks · 2026-12-13

Pre-delivery branch CI for API-REV-009, DEC-023(a), CRR-012 Pass. Guide:
`RELEASE.md` at `110d5077873a03486ddc71da9f6c64a73399a9c6`, “Build-only
release run” and “Recovery”. Version 1.5.16 identifies the branch package,
not a new public release.

## Revision and preflight

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`.
  Verified no existing runs on the requested commit. The previous tip
  was `c1d87651fd`. Pushed the named SHA only with `git push --no-follow-tags`
  and verified the new ref before dispatch. No local or untracked test
  output was included. No base integration in this request.
- IR-011 changes the starter's port handling, the desktop's server
  connections and stop handling, private-network proxy polling and their
  tests (15 files). Only ticket records followed `5f2444b299`. Checked
  [IMP-141](IMP-141-scope-excerpt.log) for licensing and reused the
  [IMP-99](IMP-99-fresh-witness-excerpt.log) 33/33 clean-clone desktop
  witness after verifying the workflow, pinned scripts and metadata
  validator have not changed. Workflow SHA-256:
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
- Secret gate passed on the 15 incoming commits; repository hygiene passed
  on 120,023 tracked files (longest 200/200). `git diff --check` flags
  trailing whitespace only in the raw Windows logs `P-36-probe1.log` and
  `P-36-probe2.log`, left as captured; clean elsewhere.
- Ran `pnpm release:test --ref <ticket-branch>` (publication off) and
  `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`
  (starter inputs changed). No release tag input. SDK inputs, lockfile and
  workflow unchanged: retained verification 49112239201 only. No reuse of
  an earlier installer or image.
- Delivery's runtime was replaced after 18:47 UTC (usage limit). Collection
  resumed from GitHub's state; no run was restarted or dispatched again.
- The local ticket branch holds a later records-only commit (`2508d93670`,
  SR-028), not pushed and not part of this build.

**Desktop and Server Docker passed on attempt 1.** All required jobs
passed without retries. Both Linux architectures passed native and
signed-record units (84/84), clean Ubuntu AppImage checks and packaged
server startup. Both macOS jobs passed signing policy checks. Only
built-in runner checks were used; authenticated Linux release signing and
GitHub Release publication were skipped. Remote branch still at the
requested SHA at completion. No release tag, publication, merge or
deployment.

## Windows / WSL gate · passed

Fresh matched artifacts, Desktop run **49147711947**, version 1.5.16.
Runner job **151187696600** checked the rejoined WSL export on Linux x64:

- Line 1535 lists exactly `copyq, dbus, disable_screensaver, fcitx, tigervnc, xfce`.
  Lines 1536–1542 contain non-fatal Chromium system-bus/UPower diagnostics
  in this isolated container. No substitute browser or skip.
- Line 1543: “Chromium opened the sign-in page; fixture listener closed.”
  The check exercised the local rendered fixture, not a live account.
  Lines 1548–1550 and the `LISTEN` lines before them show the full
  post-open TCP inventory and ownership:

```text
127.0.0.1:39113 node pid=43 (server)
127.0.0.1:46071 node pid=43 (server)
127.0.0.1:29700 node pid=43 (server)
```

- Lines 1552–1566: `autobyteus-wsl-1.5.16-x64.tar.gz` (unpackedBytes
  5,844,115,456). Each part is within 1,900,000,000 bytes. Counts sum to
  the joined size. These are the runner's file digests, not ZIP digests.

| Stream | Bytes | SHA-256 |
| --- | ---: | --- |
| .001 | 1900000000 | `e16b0165a09cde95b0ca4f3fde9fd96b6e0489d2ee8ad25379efcba47c4f935a` |
| .002 | 533232558 | `e8eac474766faaaa8fe32404a7751ba02e76c1fbd2e3ef20afe2fdb1cc1f8ec6` |
| Rejoined gzip | 2433232558 | `c8353ea5209a1fc0130a54e84fc0831bc3160e4bdf3602f275a35a130a4f1c14` |

Windows job 151187696574 line 1380 built NSIS x64
`AutoByteus_personal_windows-1.5.16.exe`. The two ZIP IDs, sizes and
SHA-256s in the artifact table match the upload records (Windows lines
1433–1436 and WSL 1878–1881). Sent Windows **16691196377** and
WSL **16690862324** to API/E2E for download integrity checks and isolated
testing. These checks do not prove port reuse after a stop, shutdown or
mirrored networking on a Windows machine.

## Server Docker

Job 151190061461 line 369 verified the dry-run index of exactly:

- linux/amd64 `sha256:553245fc0082fe4ca604d2979cc4c4cff2f1b1459cce49bbcb454f738d9c613b`
- linux/arm64 `sha256:5aef4313257b54c572d861fe18478fd535e5037dd61f64164c79d556636e0b5c`

Images were pushed untagged by digest; no tag or package publication. The
server artifacts are digest files and Buildx records, not packages.

## Actions runs and jobs (UTC · 2026-12-13)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49147711947](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947) | 1 | **Run** | 18:34:59 → 19:09:44 | **success** |
| desktop | 1 | [Resolve Release Metadata 151187183053](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187183053) | 18:35:04 → 18:36:32 | success |
| desktop | 1 | [Build Linux ARM64 151187696557](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187696557) | 18:36:47 → 18:44:58 | success |
| desktop | 1 | [Build macOS Intel x64 151187696571](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187696571) | 18:41:35 → 19:00:52 | success |
| desktop | 1 | [Build Windows x64 151187696574](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187696574) | 18:36:59 → 18:47:48 | success |
| desktop | 1 | [Build Linux x64 151187696589](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187696589) | 18:36:34 → 18:42:19 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151187696600](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187696600) | 18:36:34 → 18:47:34 | success |
| desktop | 1 | [Build macOS ARM64 151187696613](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151187696613) | 18:46:35 → 19:09:43 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151190547715](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151190547715) | — | skipped |
| desktop | 1 | [Publish GitHub Release 151198875407](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/job/151198875407) | — | skipped |
| [server-docker 49147715603](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603) | 1 | **Run** | 18:35:01 → 18:45:30 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151187192765](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/job/151187192765) | 18:35:05 → 18:35:07 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151187217974](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/job/151187217974) | 18:35:11 → 18:41:45 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151187217988](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/job/151187217988) | 18:35:10 → 18:43:33 | success |
| server-docker | 1 | [Publish Server Image 151190061461](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/job/151190061461) | 18:43:35 → 18:44:00 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151190209681](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/job/151190209681) | 18:44:01 → 18:45:21 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151190209741](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/job/151190209741) | 18:44:02 → 18:45:30 | success |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-x64` | [16691701331](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/artifacts/16691701331) | 839713191 | `ea61c8b8937f257431a50cbf292fc64b56474bc7e315b418cef34b3b54a16826` | 2027-03-13 |
| `macos-arm64` | [16691474094](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/artifacts/16691474094) | 791275035 | `edd8d39edeffd4d37ba395c08d8fbeb72c0f37c92d3407260616348c10bd8105` | 2027-03-13 |
| `windows-x64` | [16691196377](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/artifacts/16691196377) | 144027933 | `55d59d712c8ea0f540e302325662abc2b75a6082ebd494e71c23d26dfddfbacb` | 2027-03-13 |
| `linux-arm64` | [16691185921](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/artifacts/16691185921) | 350655304 | `4e1edd15207735ac2ade890573405f73c8f696820e466bf3f7dcad42ecfee7c9` | 2027-03-13 |
| `wsl-x64` | [16690862324](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/artifacts/16690862324) | 2433233612 | `e337afc73fc7b93ad7dc43e6c2572d088089d85f08965d7d0bb8a71072bd7078` | 2027-03-13 |
| `linux-x64` | [16690483335](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147711947/artifacts/16690483335) | 360307226 | `abd3f01cb9461182a5d6ee640f20d509765f14fbe3b96f19d525026d0c66441b` | 2027-03-13 |
| `server-image-digest-arm64` | [16690446758](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/artifacts/16690446758) | 185 | `c89e38a899677d499bf17ce7b5af0df4612a5eff3a4f49070444ad894579cba9` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~7CKVH1.dockerbuild` | [16690209484](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/artifacts/16690209484) | 155412 | `c98778e088a47d0ae9ff281f2143d48671ba72678c063d47a54104355f97d608` | 2027-03-13 |
| `server-image-digest-amd64` | [16690199439](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/artifacts/16690199439) | 185 | `20ce2fa99dde9a82b694f431f811dcd4592de979b497b437ff68b2064f924ae8` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~T9Z2C4.dockerbuild` | [16690003133](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49147715603/artifacts/16690003133) | 154053 | `2a80c6a7a66cda22a8562a7db87af0580f582fd8fed48dfb19513b522d2f673f` | 2027-03-13 |
