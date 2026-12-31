# Stable v1.5.23 — release and deployment

## Decision and scope

The user requested stable immediately on 2026-12-31 (release-request.md, replacing the plan in 1047 FU-004). DR-001, release only. No software changes, feature merge, new docs sync, handoff summary, user check, or design/review route required. RELEASE.md blob 2402716c43; no deviations, exceptions or proposed changes.

- Worktree stable-release-v1.5.23-1047, bootstrap codex/stable-release-v1.5.23-1047 at 0ba239ac35. Fresh origin/personal matched the assigned 929d43181d. Created finalize/stable-release-v1.5.23-1047 there; no bootstrap push or merge. Only six ticket records differed from the beta. No integration reruns needed; the beta's feature validation stands (tickets/done/autobyteus-1047-closed-request-card/release-deployment-report.md).
- Since v1.5.22: Windows app/data separation (e569d8c41b), opt-in requests and chat improvements (e7b28793bf). After fetching tags, only v1.5.23-beta.1 contained e569d8c41b before the cut. Archived the exact request and curated notes in tickets/done/stable-release-v1.5.23-1047 at 66bf43f73f. The notes retain the pre-1.5.14 upgrade step, explicit opt-in even for existing agents, starting a new chat, and all Windows upgrade, downgrade, pinning and data guidance.

## Verification before tagging

On the target product code, with only ticket records added: licensing and repository artifact hygiene passed. Secret Gate passed from both v1.5.22 and v1.5.23-beta.1. Serial frozen offline install, server prebuild and build passed. Both non-empty built-in catalog/listing keys matched upstream; both fixed releases had their JSON and signature. Voice Input listed. The built node with no overrides verified the listing: proofline 0.3.1 and lead-radar 1.4.0.

Fresh python3 scripts/release_smoke.py, exit 0. Existing logins, clean environment. Complete Grok plan with reset and within cap before both checks; no on-demand increase. No waiver.

```text
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.31)  PASS
grok        brand-new team member (2.0.31)                PASS
grok        different same-named skill (2.0.31)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.122)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.31)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    66bf43f73f611c5bd4afd7562e751cf58f719129
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 115s, antigravity 26s, autobyteus 8s, grok-versions 442s
result    PASS
```

Separate signed-in Grok check, fresh TMPDIR, one worker, no retries: exit 0; one selected test passed, one GROK_RELEASE_TURN for 2.0.31. Instruction marker present; list_available_agents succeeded once, turn completed, recorded tokens equal the turn total and call accounting matched.

## Cut and publish

Removed generated SDK outputs from the clean release input. Official admin login checked. Used scripts/desktop-release.sh release 1.5.23 with the archived notes, finalize branch and --no-push. Process-only URL normalization of the official SSH alias for trust inspection. Signing readiness passed with v1.5.23-beta.1 witness 52946822638 attempt 1; migration recorder passed, order unchanged. Outside ticket documents the release differs from that beta only by the version and curated release notes.

Fetched origin/personal again, still 929d43181d. Secret Gate passed over the full stable range (90 commits) and two outgoing commits; identity/privacy scan passed. Pushed personal and then the single annotated tag v1.5.23 (9a87e0a4636b983bcf7dfad9e50dd38b97a14d75); both resolved remotely to 7ef7b6757b6e7974e2da46819eacdd09c1c463c7. No manual dispatch. The user's personal checkout fast-forwarded from 929d43181d to 7ef7b6757b; local status entries unchanged.

## Rollout

All four tag-push runs on 7ef7b6757b were monitored together. All succeeded on attempt 1; no failed jobs or recovery.

| Workflow | Run | Verified |
|---|---|---|
| Desktop | 52963996800 | Linux signing, macOS, Windows, WSL and updater files |
| Android APK | 52963996438 | APK and checksum |
| Server Docker | 52963996249 | Both native images and both signed packages |
| iOS App Store Connect | 52963996240 | Build/test 163984281790, upload 163998956361. TestFlight upload step succeeded at 13:12:03 UTC; not a public App Store release. |

[GitHub Latest](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.23) is public stable, with the exact curated text. Checked all 30 assets (evidence/publication.txt), APK checksum, WSL part sizes and digests, signed server descriptors and referenced archive hashes and sizes against GitHub. All four updater manifests point to published files and arrived after the six server files. Docker Hub 1.5.23, latest and beta indexes match for linux/amd64 and linux/arm64; prior stable and beta version pins unchanged.

At 13:12 UTC all nine mainland China mirror HEAD requests returned 404; certificate current. The timer copies these files independently over hours. Until then use GitHub; the mirror does not block release. No changes to the mirror or user servers required.

Rollback: keep the tag immutable, fix forward with the next patch. No new migration. Do not install older Windows versions over this one due to the data-loss risk. Docker users can pin a previous version.

## Completion

Confirmed personal contained the release and the exact archived request, the only addition on the unpushed bootstrap branch. Removed the clean dedicated worktree, merged finalize branch and exact verified local bootstrap ref. No matching worktree, local branch or remote side branch remains. No change to either tag.

DR-001: Delivery Completed. Verification, publication, archive and cleanup passed. No blocker or accepted unverified risk. This documentation-only receipt is pushed from a separate sparse checkout; the terminal message records its own commit and final personal fast-forward, which cannot be self-referenced here.
