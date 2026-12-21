# Release report — v1.5.20-beta.7

Release Requested • DR-001 • [founder request](release-request.md) via Solution Designer, 2026-12-21. Beta only. No software changes or refreshed product verification required. No stable release, hosted deployment, manual update or restart of the founder’s apps or nodes, or live data operation by delivery.

## Scope and pre-tag verification

- Followed RELEASE.md at a14b56fc00 (last changed a8485b2853), no waivers. Fetched origin/personal a14b56fc00f85965988088978cded58655896863; matched bootstrap. First-parent merges since v1.5.20-beta.6: 888 (5d9ba16204, runtime sign-ins, saved Codex handover) and 729 (3f083dcd42, Team member stop, settings and delegated run tools) only. Live switch prerequisite certified by Solution Designer at d63b4a6f35. Neither docs/testing-cli-logins nor manager definition included. Founder moved manager scope to autobyteus-891; DEC-022 no longer blocks 729. FU-729-15 is the unrelated node-access-boundaries baseline issue, not a release gate.
- No changes to workflow, packaging, gates or SDK release inputs requiring build-only dispatch or npm publication. Existing label-saved-keys migration corrected in 888; no new migration, order change or manual data task.
- Preflight on merged state: `python3 scripts/check_licensing.py` (10139), `python3 scripts/check_repository_artifact_hygiene.py` (128032; max 200) and `scripts/check_secrets.sh v1.5.20-beta.6..HEAD` passed (118 commits). All three passed again after bump (119 commits). `node scripts/server-package/check-system-level.mjs`: level 4 unchanged.
- Local checkout configuration: standalone signing preflight initially refused “Verify the official origin fetch/push destinations.” The shared github.com-ryan SSH alias is not accepted. As for beta.6, used a process-only Git URL mapping to the canonical https://github.com/AutoByteus/autobyteus-workspace.git for both directions; verified canonical fetch and push and matching remote HEAD for personal, used GitHub CLI admin ryan-zheng-teki. No shared configuration, trust rule or signing material changed. `node scripts/desktop-package/check-release-trust.mjs` and automatic helper check passed, witness v1.5.20-beta.6 run 50777671040 attempt 1 (f32c94c351; signing code 2be8978256). No guide change proposed.
- Frozen pnpm install, server prebuild and build including sanitized bootstrap passed. Both non-empty embedded public keys matched upstream main. GitHub fixed releases catalog and listing contained nonempty JSON/signature pairs, catalog included voice-input. Built node probe tickets/done/applications-catalog/probes/api-post-release-check.mjs with overrides unset verified proofline 0.3.1 and lead-radar 1.3.0.
- Clean environment with existing CLI sign-ins only. Checked Grok plan before and after each gate via _x.ai/account/usage: complete, future reset, within 80% limit, no partial failure and no on-demand increase. Private comparison removed.
- `python3 scripts/release_smoke.py` exit 0. Signed-in Claude, Codex and Grok, local models for versioned Grok, scripted Antigravity and AutoByteus.
~~~
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    a14b56fc00f85965988088978cded58655896863
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 114s, antigravity 20s, autobyteus 9s, grok-versions 354s
result    PASS
~~~

Separate signed-in Grok check: RELEASE.md command in autobyteus-server-ts, clean environment, RUN_GROK_E2E=1 RUN_GROK_RELEASE_TURN=1, retry 0, one invocation. Exit 0, exactly one selected test passed; one GROK_RELEASE_TURN 2.0.25: instruction marker present, one successful list_available_agents, TURN_COMPLETED/end_turn, recorded total equals Grok's, no inferred call count.

## Cut and rollback

From finalize/release-v1.5.20-beta.7 based directly on origin/personal, clean tree, `bash scripts/desktop-release.sh beta --branch finalize/release-v1.5.20-beta.7 --no-push`. Migration recorder passed 1/1; only autobyteus-web/package.json changed. No target advancement on re-fetch. Pushed HEAD:personal then annotated tag a97ce694aa17ddd2315b5cd267115c19a8f239c3; remote tag resolves to **25af5b86de3080275a059a5d3313b5293b57ade9**. Never move a published tag. Fix forward with a newer version; disabling beta waits for a newer stable desktop, no downgrade. No rollback of persisted data claimed.

## Rollout

The platform reported an automatic update to v1.5.20-beta.7 and restart at 14:25 UTC during publication. After the interruption, verified tag, remote, files and existing GitHub runs, resumed read-only monitoring, and did not repeat the tag, workflows or live tests. The main personal checkout was fast-forwarded to 25af5b86de with local edits retained. No node rollout or local app control was requested or performed.

[Asset inventory](assets.txt) lists the GitHub filenames, byte counts and UTC publication times. 30 nonempty files, including 27 standard assets and WSL manifest with two contiguous parts. Last of six signed server package files at 14:01:19Z, all four updater metadata files at 14:20:03Z. Downloaded Android APK matched the published SHA-256. Docker Hub linux/amd64 and linux/arm64 present, version and beta shared digest `sha256:ab2d97da1f969b143ce0c29adee7892acb76a56d99a401214e2bb1d882174160`; latest was distinct. GitHub Latest remained v1.5.19.

**Published and verified** — [GitHub beta](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.7). All four tag-push runs succeeded on the release commit at attempt 1; no failed pipeline jobs, retry or manual dispatch.

- [Server Docker Release](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50815252248) — 50815252248
- [Android APK Release](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50815252295) — 50815252295
- [Desktop Release](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50815252400) — 50815252400
- [iOS App Store Connect Release](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50815252375) — 50815252375

iOS 1.5.20 (417): upload step succeeded, log “UPLOAD SUCCEEDED with no errors”. TestFlight upload only; no App Store review submission. Desktop release, Android and server files verified as above.

[Published notes](release-notes.md) include 888's sign-in instructions and 729's matching app/node requirement for the renamed Team save command. Collected before tagging in a private temporary directory. Prepended after all four succeeded; kept the identical generated changelog link once instead of twice. Read back the published body and compared the full asset inventory before and after the edit, unchanged. No stable release or additional deployment.

## Repository closeout

Release request only, no ticket merge. Archived release-request.md, notes, asset inventory, this report and [DR-001](delivery-revision-record.md) at tickets/done/release-v1.5.20-beta.7 in the records-only follow-up on personal. This commit is outside the tag. See completion receipt for final records SHA, checkout sync and cleanup, which follow the record commit. No further rollout required.
