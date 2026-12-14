# 792 Part B · IR-008 Desktop and Server Docker checks · 2026-12-13

Pre-delivery branch CI for API-REV-006 under DEC-023(a) after CRR-006.
`RELEASE.md` at `cee95ba020991b3bfdf30cbb7c6ac8a8d9979f64`, “Build-only
release run” and “Recovery”. Version 1.5.16 is the branch's package version;
these CI builds are not the published 1.5.16. **Do not relaunch the
previous Windows/WSL pair.**

## Revision, checks and dispatch

- `AutoByteus/autobyteus-workspace` · `codex/autobyteus-792-windows-computer-engine`.
  Verified no existing runs for this SHA. Confirmed old tip `ace5b3d1dd`,
  pushed only the requested commit via `git push --no-follow-tags` and
  verified the new ref. No uncommitted inputs.
- [IMP-99](IMP-99-fresh-witness-excerpt.log) at `7f7b6d3d8d`: fresh-clone
  desktop witness 33/33 and WSL tests 25/25. [IMP-104](IMP-104-tree-excerpt.log)
  confirmed trust files, licensing and hygiene. Confirmed only ticket records
  followed the checked code. Workflow SHA-256 from the pushed commit:
  `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
- Secret gate passed on all 16 incoming commits; repository hygiene passed
  on 119,843 tracked files (longest 200/200). `git diff --check` clean
  outside tickets. The full diff flags one whitespace-only line in this
  ticket's `design-review-report.md:77`; left the reviewed SHA intact.
- Ran `pnpm release:test --ref <ticket-branch>` (publication off) and
  `gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true`
  (WSL files under `autobyteus-server-ts/docker/**` changed).
  No release tag input. Standard runner-only checks including built-in
  signing confirmed by the requester. No separate signing.
  Verified both event types, workflows, branch and head SHA. Sent both
  run IDs to API/E2E at dispatch. The SDK paths, lockfile and workflow
  were unchanged since 49112239201; retained that verification only.

Both Linux and both macOS jobs passed. The Windows job passed without
a matching WSL archive. Authenticated Linux release signing and GitHub
Release publication were skipped. The remote ticket tip matched the
build SHA at the final artifact check. No tag, release, merge, or
deployment. The monitoring interruption during a local app update
did not affect the GitHub jobs; no duplicate dispatch.

## Desktop · failed, no usable pair

- **[WSL failure and log excerpt](DEL-B-CI-r3-wsl.md).** Job 151112487998
  passed the exact desktop-program check, but the imported-image sign-in
  check hit Chromium’s “No usable sandbox!” and the 45-second rendered-page
  timeout. No listener inventory or WSL upload. No WSL ID, ZIP size or
  digest exists. Classified as our archive-check / browser environment.
  Sent the failure to API/E2E per Recovery for reproduction and the
  defect route. No bypass or same-SHA retry. The subsequent local
  `TESTING.md` change `f7edbbcc89` requires rejoined-image verification
  with the real sandboxed browser and listener check; it is not a fix.
- Windows x64 job 151112488073 built the NSIS target
  `AutoByteus_personal_windows-1.5.16.exe` (line 1410). The 144,028,060-byte
  ZIP ID and digest match lines 1463/1465. Supplied metadata to API/E2E
  for traceability only. **Not usable with another run's WSL image.**

## Server Docker · passed

Job 151114360018 line 369 checked the dry-run index of exactly these two
untagged images:

- linux/amd64 `sha256:af55724a68d23591467be4d509ae0b278cfd1b96ebafb3b4a48335d3b7122993`
- linux/arm64 `sha256:cae24f00c3ffbb0c6df363c5d82e06b01f980279a46e02bd76c179022b694681`

Both packages were extracted, archived, described and signed on the
runners. Both build-only summaries passed, both release uploads and
the beta tag move were skipped. These artifacts are only Buildx records
and digest files. This success does **not** substitute for the WSL gate.

## Actions runs and jobs (UTC · 2026-12-13)

| Workflow | Attempt | Job | UTC start → end | Result |
| --- | ---: | --- | --- | --- |
| [desktop 49124166445](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445) | 1 | **Run** | 14:53:00 → 15:21:19 | **failure** |
| desktop | 1 | [Resolve Release Metadata 151112017510](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112017510) | 14:53:03 → 14:54:30 | success |
| desktop | 1 | [Build and verify Windows Linux archive 151112487998](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112487998) | 14:54:32 → 15:03:44 | failure |
| desktop | 1 | [Build Linux x64 151112488012](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112488012) | 14:54:32 → 15:02:52 | success |
| desktop | 1 | [Build Linux ARM64 151112488017](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112488017) | 14:54:35 → 15:03:46 | success |
| desktop | 1 | [Build macOS Intel x64 151112488022](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112488022) | 14:54:34 → 15:21:18 | success |
| desktop | 1 | [Build macOS ARM64 151112488035](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112488035) | 14:54:33 → 15:20:27 | success |
| desktop | 1 | [Build Windows x64 151112488073](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112488073) | 14:54:33 → 15:05:48 | success |
| desktop | 1 | [Sign authenticated Linux desktop releases 151115525516](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151115525516) | — | skipped |
| desktop | 1 | [Publish GitHub Release 151121458338](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151121458338) | — | skipped |
| [server-docker 49124169120](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120) | 1 | **Run** | 14:53:02 → 15:02:03 | **success** |
| server-docker | 1 | [Resolve Release Metadata 151112024865](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/job/151112024865) | 14:53:05 → 14:53:07 | success |
| server-docker | 1 | [Build Server Image (linux/amd64) 151112047780](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/job/151112047780) | 14:53:09 → 15:00:20 | success |
| server-docker | 1 | [Build Server Image (linux/arm64) 151112047786](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/job/151112047786) | 14:53:11 → 14:59:05 | success |
| server-docker | 1 | [Publish Server Image 151114360018](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/job/151114360018) | 15:00:22 → 15:00:33 | success |
| server-docker | 1 | [Publish Server Package (linux/amd64) 151114434622](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/job/151114434622) | 15:00:34 → 15:02:02 | success |
| server-docker | 1 | [Publish Server Package (linux/arm64) 151114434623](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/job/151114434623) | 15:00:35 → 15:02:00 | success |

## Workflow artifacts, not release assets

GitHub Actions metadata at collection. Digests refer to artifact ZIPs, not the inner files.

| Artifact | ID | Bytes | SHA-256 | Expires (UTC) |
| --- | --- | ---: | --- | --- |
| `macos-arm64` | [16681646274](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/artifacts/16681646274) | 791600674 | `d1b87674205a1805d61f8cc7c6ea7f25b99d6933c3df721cf0309143096eb3b5` | 2027-03-13 |
| `macos-x64` | [16681447304](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/artifacts/16681447304) | 839667322 | `56d41acb173d645b363b1f1e9cbfbe694839d4a778acc282bf122c6a5c5ffa88` | 2027-03-13 |
| `windows-x64` | [16680543797](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/artifacts/16680543797) | 144028060 | `5570855da1dc82f2f42e2df937eefe964a192643a8c29e63c4cb4df0923b1063` | 2027-03-13 |
| `linux-arm64` | [16680198413](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/artifacts/16680198413) | 350655759 | `1697b84cc5e82782c5d8bb6eee4b534f77e423b4b7534804fa625182445b0e05` | 2027-03-13 |
| `linux-x64` | [16680033998](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/artifacts/16680033998) | 360303488 | `e49e82f245220c127387b6f8105bba986cdbca31bbd12ac8809231b6b833a322` | 2027-03-13 |
| `server-image-digest-amd64` | [16680925701](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/artifacts/16680925701) | 185 | `2220e27fdba0b8638969ab6f20cf9f85cdd5bf5fa66823bd1f28bbd8c199f529` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~Z3OS6B.dockerbuild` | [16680885621](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/artifacts/16680885621) | 152991 | `26aabde09d5c617b1b2c784964b0ff559f82af7c77f27bdabdf7a8d29d6aad60` | 2027-03-13 |
| `server-image-digest-arm64` | [16680411758](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/artifacts/16680411758) | 186 | `eebe92cb78fff7295f2923beff181aa10d728afa33daeb7324d035360c3409f0` | 2026-12-20 |
| `AutoByteus~autobyteus-workspace~UOJMX2.dockerbuild` | [16680197830](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124169120/artifacts/16680197830) | 152230 | `30cc5006a451f5dda2f97f673234dc81db80b0b210826c2e0eb45b76e479117a` | 2027-03-13 |
