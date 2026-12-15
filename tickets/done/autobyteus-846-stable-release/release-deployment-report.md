# Stable v1.5.17 — autobyteus-846

## DR-001 — Blocked on host load, 2026-12-15 07:28 CET

Release Requested; no software change. Authority: task-autobyteus-846.md and release-request.md at 1b0d733396. RELEASE.md e66d99f7f4 at the current base. Stable publication authorized only after all checks and proofs. No separate approval requested.

The Task forbids starting heavy runs at a one-minute load above 20. At intake uptime read 30.84; after the read-only refresh and scope review, 35.60. The prior exception was for 826 only. No applicable waiver. Per the explicit stop instruction, no heavy checks started, no polling loop. Classification: non-deployment scheduling constraint requiring Solution Designer to inform PM and obtain the founder's decision if an exception is needed. Resume on an eligible host or the founder's express scheduling exception; do not skip any gate.

### Read-only findings

- Fetched origin/personal and tags. Base 243af4955b unchanged, contained by the request branch. GitHub Latest v1.5.16 at 6bcf695aef (2026-12-13), v1.5.17-beta.1 through beta.6, beta.6 published 2026-12-15 03:16:47 UTC with 30 assets. 827 commits since stable, 32 first-parent merges. The two merges after beta.6 are a7a92da758 and 2d1a4a90d3. Coverage outstanding.
- System level 3, identical Git blob 9294562c7e45104b9ef7d3d0019154e35bdddcde on stable and personal. Not yet evidence for older-node behavior.
- Microsoft WSL releases API at intake: newest stable 3.0.5, newest prerelease 3.1.0; earlier FU-840-02 evidence was on 3.0.1.0. No result claimed on a newer installation. No Windows runner dispatched.
- No tag created or pushed, no publication, no finalization or deployment, no additional worktrees, processes, containers or images started. Did not touch the user's desktop installation, installed apps or nodes. Only local request records in the assigned worktree.

### Remaining

Refresh again and identify intervening changes. Prove direct upgrade from released 1.5.16 and applications, Windows data and newest WSL networking, Docker upgrade and Linux/Mac engine behavior. Perform release gates and curated notes. Do not publish an engine. Stop on failure or a founder decision. If all pass, release on the latest personal, verify workflows, WSL parts and joined archive, website downloads and distribution, then finalize records and clean up.

## DR-002 — Blocked: hosted Windows runner cannot enable mirrored networking, 2026-12-15 06:33 UTC

- **Authority:** release-request.md e85abaf7d9. Answer to the load exception question, verbatim: "Yes, waive codex because I have no limit now". DR-001 scheduling hold resolved. One heavy run at a time, capped, load recorded. Codex smoke waived because the founder has no usage left; **not proven**. No other check waived. Refreshed origin/personal still 243af4955b.
- **Only heavy run:** one isolated Windows job, two guest CPUs / 2 GB, one-minute load 39.65 at dispatch. [Actions 49479977963, job 152320797992](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49479977963/job/152320797992), [diagnostic](evidence/FU-840-02-diagnostic.yml.txt), [log](evidence/FU-840-02.log.txt). Disposable read-only workflow on ae80658dc3; no product edits or publication.
- **Result:** Server 2025 build 26100, both Windows features enabled. Verified hashes and installed newest Microsoft WSL 3.1.0.0 (preview), kernel 6.18.64.2-1. During WSL2 import Windows rejected mirrored networking with ConfigureNetworking/0x803b0015 and explicitly fell back to None. Separately, the minimal guest lacked the selected wslinfo executable. The import succeeded but the mode check stopped before either socket control. This is an environment block, **not** evidence that the two-minute delay persists or is fixed. No AutoByteus code ran.
- **Decision needed:** notify PM through Solution Designer. Recommend a disposable Windows 11 x64 runner with working mirrored WSL2 and a guest with a verified mode probe. Prove an open Windows listener connects, then time refusal after closing it. No use of the founder's PC without specific permission. A non-mirrored result cannot substitute; a waiver requires the founder's own words.
- **Stop and cleanup:** unregistered disposable guest, finished job, removed remote and local diagnostic branches, diagnostic worktree and scratch. Only the assigned in-progress worktree and branch remain for resumption. No tag, version bump, personal update, engine or other publication. No user app, data, device or node touched. DR-001 remaining work still open, including direct 1.5.16 Windows and application upgrades, Docker, the post-beta merges and other runtimes' smoke. Refresh before resuming.

## DR-003 — Resumed after founder's Windows instruction, 2026-12-15

Founder to delivery, verbatim:

> Why it's can you tell me why you stopped the windows is working I have to tell you because I currently already installed the latest Windows you you know the latest the beta because the latest the beta because the latest the better I mean even your stable release is still coming from the latest beta so I think we can actually yeah no worry about Windows

The founder reports the latest beta works on his Windows installation and says not to worry about Windows in direct response to the networking hold. Waiver scoped to the blocked FU-840-02 mirrored networking recheck only. Not a pass; the closed-port delay remains unproven on newest WSL. No permission to use his device. Windows upgrade/data review and release artifact gates remain. DR-002 scheduling exception and Codex-only smoke waiver remain. Refetched personal: still 243af4955b.

### Evidence before tagging

Release-only route. No additional software change, design, review, docs sync or implementation handoff. RELEASE.md e66d99f7f4, TESTING.md on personal. Ran on a separate canonical worktree at 243af4955b. Authenticated official repo via process-local HTTPS mapping, ryan-zheng-teki admin. No changes to remote settings. No PM go needed.

- Clean pnpm frozen install (2 children), server build including prebuild, sanitized built-in agent smoke passed. Direct upgrade, Windows first launch into setup and native data retention, level-3 package switch and level-2 refusal: see [upgrade-test-report.md](upgrade-test-report.md) for what was observed and what was not.
- Post-beta.6 **a7a92da758** and **2d1a4a90d3**: full changed server unit test selection plus computers, runtime install and update suites under env -i, max two workers: 270/270 across 20 files, including peer pairing, kept computers, unreadable package root and shared-folder refusal. Docker starter 55/55 serial plus two older-starter probes. See evidence/tests.log.txt. Not a complete all-platform test rerun. No product web code change since beta.6.
- Built-in public keys nonempty and equal official sources. Signed catalog and listing assets present; Voice Input listed. No Computer Engine in the catalog; no package or catalog published by this release. Mac (Intel or Apple silicon) and Linux (including x64) do not get an installable engine. No new Linux host or Mac VM claim. Public notes omit instructions dependent on an unpublished extension. Actual listing verification passed in built server with both overrides unset: Proofline 0.3.1, Lead Radar 1.2.2.
- Licensing and artifact hygiene passed. Secret gate v1.5.16..243af4955b passed, 827 commits. Official signing check passed with witness beta.6, run 49452644155 attempt 2. See evidence/gates.log.txt. No pre-tag build-only release or local production signing.

### Release smoke

Unmodified python3 scripts/release_smoke.py after prebuild. Codex deliberately excluded from this process PATH per DR-002 (no remaining usage); no Codex call. Expected exit 1 for the three waived cases only. All other cases passed: live Claude and Grok, scripted Antigravity and AutoByteus. Summary verbatim:

```
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      FAIL    not available: codex not on PATH
codex       brand-new team member                    FAIL    not available: codex not on PATH
codex       different same-named skill               FAIL    not available: codex not on PATH
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    243af4955bfd6ecacb851cd9fc8f9c1908653323
models    {"claude": "haiku", "grok": "grok-4.7"}
duration  live 74s, antigravity 21s, autobyteus 9s
result    FAIL
```

Before preparing the release, fetched personal and all tags again: still 243af4955b. Latest v1.5.16. No additional changes since validation. Ready to cut, not yet published.

### Release commit and dispatch

- After local preparation the founder wrote “I got again the Codex limit” and, when asked to clarify, “Continue”. Continued with the existing explicit Codex waiver. No additional quota used.
- Archived locally on the request branch in 911c99e062. No product-ticket merge on a release request. Ran desktop-release.sh release 1.5.17 --branch finalize/autobyteus-846-stable-release --release-notes <archived release-notes.md> --no-push on a clean canonical worktree from origin/personal. Helper confirmed the same signing witness, synced notes byte-for-byte, recorded released migration order (passed, no file change), changed the web package version and created the annotated tag. Nothing else changed. Re-ran licensing, hygiene and full stable-range secret scan on the exact commit: PASS (828 commits). No additional commits on personal before push.
- Fast-forwarded origin/personal from 243af4955b to **875e43a7959e6d81e5fff61ecfafe4e8e91e5fc6**; fetched and confirmed before pushing **v1.5.17** at 06:53:53 UTC. Remote annotated tag 531bc6bbe463182438fb1b2018793898a7eb009a resolves to the same commit. No additional dispatch.
- Workflows triggered: [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49483165806), [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49483165776), [TestFlight](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49483165854), [Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49483165823). At dispatch this is **tagged, workflows running**, not yet fully released. Never move or delete the published tag. Follow RELEASE.md recovery for partial publication.

### Verified rollout — 2026-12-15 07:55 UTC

All four runs succeeded on the release commit. [GitHub Latest v1.5.17](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.17) is public, stable, not draft. Published notes match the archived notes. See [publication evidence](evidence/publication.log.txt) and [loads before runs](evidence/loads.log.txt), plus DR-002's separate diagnostic log. The single tag dispatch starts the four interdependent release workflows. No additional build-only or manual publication. No separate deployment or rollback needed.

- Desktop 49483165806: Mac Intel/ARM, Linux x64/ARM64 and Windows x64, Windows Linux archive and updater manifests. The signing checker verified the stable tag as its own witness, attempt 1. Downloaded the manifest and streamed both WSL parts in sequence. Both sizes and SHA-256 values matched the description and GitHub, and the joined 2,777,640,896 bytes matched the overall SHA-256.
- Android 49483165776: signed APK and checksum. iOS 49483165854: implementation tests, archive and **Upload IPA to App Store Connect/TestFlight** succeeded. This is not a public App Store approval.
- Server Docker 49483165823: Docker Hub 1.5.17, latest and beta resolve to the same amd64 and arm64 image index. Verified both server descriptions with the tagged Ed25519 public key, version, architecture, level 3 and archive metadata against GitHub. All six server assets precede all four latest updater files. Exact expected set of 30 nonempty uploaded files. No Computer Engine or SDK release.
- The six entries at https://autobyteus.com/rest/downloads matched GitHub in version, filename, size and digest. An initial probe treated download_url as origin-relative and got 404. The site resolves it against its REST base. Following those six real /rest/download/... redirects gave HTTP 206 and the requested first 32 bytes for each, including Windows. Not a complete redownload or fresh install of each published binary.
- No changes rode along between checks and tag. **After** the tag, personal took fcd90015af (two test changes) and records to ef1543f079. Not included in the tag. Fast-forwarded the user's personal checkout from 86a04b4aec to ef1543f079; identical uncommitted status before and after. Only the archived ticket is added for the release receipt. No changes to the user's running desktop, applications, Docker nodes or Windows PC.
- Cleanup: temporary diagnostics removed. No local containers, images or new services to retain. The test nodes were stopped. The local-only ticket and finalize worktrees/branches and scratch are removed after the records push and final fast-forward; these final operations and their exact commit are confirmed in the terminal receipt, not assumed by this commit.
