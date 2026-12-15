# Delivery and Beta rollout — autobyteus-771

DR-001, Large / High, independent review. [Handoff](handoff-summary.md) and [docs sync](docs-sync-report.md) updated. Guide: RELEASE.md on origin/personal, last changed a7ebaa88b0. Finalization target origin/personal. No project rule change.

## Initial delivery integration refresh

- Bootstrap a3492e07f0 → 940936fd26 → 9498dbb4fc (implementation handoff). CRR-029 followed 2f0f3f736f (validation fixes including fb78d01af3), evidence 8b3282adc3. Local checkpoint 89cc044395 protected all 11 outstanding record paths. Only the routing contract changed outside tickets after validation.
- Fetched 7fa69d388f, 137 commits ahead of the common base; merged into codex/router-pick-at-usage-limit as 7d092ca6bc. Both parents confirmed; no conflicts or manual product decisions. Delivery changes followed refresh. Rechecked before archive: still current.
- Reproduce sets with `git diff --name-only 9498dbb4fc 89cc044395 -- . ':!tickets'` (own: 280) and `git diff --name-only 89cc044395 7d092ca6bc -- . ':!tickets'` (incoming: 89). Both: server module model_routing.md (kept launch reason ownership) and phone/mobile-shell-probe.mjs (independent case registrations).
- Exact commands, selected output and exit statuses: [integrated.log](evidence/delivery/integrated.log). Node 22.23.1 macOS, isolated allowlist, one heavy job at a time; load 30.05 before mobile build and 37.92 before probe; capped concurrency, no devices.
  1. Both type gates passed (no production errors, test baselines 848 server and 85 web); codegen current, contract dist matched, catalog 3654/65, licensing and hygiene passed. Strict module cycles origin/personal target/base 7fa69d388f vs 7d092ca6bc: zero new reciprocal pairs. Retain the six IMP-37 dispositions: server file group 403→415 joins via typed switch, notice, proposal and tool dependencies without a reverse owner dependency; depths 1/2/3 stay at 77/243/276, same composition and ports. Web depths 2/3 grow by the delegationCard service (95→96, 109→110); one client adapter instead of Apollo in the card.
  2. Shared probe and incoming mobile shell: rebuilt server via codegen check and production mobile bundle. MSP-771-1 passed in Chrome; [receipt](evidence/delivery/peer.json) shows no overflow, Low on both, High on first and only peer launch after edit, no browser errors, cleanup complete.
  3. Launch reason extraction and type-only boundaries: 36/36 usability, resolver and late host checks. No change to decision logic.
  4. Incoming GraphQL freshness check against this schema: 1/1 including stale negative control. No incoming voice/bridge test drives a proposal; new dictation case has separate setup and action.
  5. No changed dependencies, shared test setup, migrations or configuration requiring broader reruns. Web package version only. The other evidence stands on its recorded commits.
  6. Mobile case ID checks 5/5; no shared migration or other extended lists.

## Verification

**Sufficient.** Verified all eight use cases against the [API-REV-011 proof](api-e2e-execution-coverage-report.md) and the evidence files below (under evidence/), not just the totals. Final broader confidence 95.7% (repository 92.1%, broader categories all at least 95%). Independent architecture ARCH-REV-022, source CRR-028 and test CRR-029 passed. No user check, waiver or unproven critical acceptance criterion.

| Scope | Evidence opened and finding |
|---|---|
| UC-001/002 | API-03R11-roots.log: all six delegated root cases, UL-20 edited choice not accepted, UL-24 old replay. API-07R8-clients.log and proposal-asking/time-limit screenshots: history while asking then router reason and settings. API-07R11-notice.log sw173 and phone screenshot: separate handover marker and structured notice, original input replayed on both. IMP-40/41 component and locale logs pass after correction. API-09R11-desktop.log and picker screenshot: packaged picker, one input and accepted switch. |
| Learning and settings | API-00R11-read, IMP-65, API-03R11-native and API-04R11-final logs: installed skills match, native correction and acceptance, Sonnet 5.5 standalone and queued Team cold miss → search → save before full and focused lists → proposal. Skill call first in qs19, no explicit load in ls19. API-04R11-study: three fresh teaching/reading trials, each saved and explained a lesson. DEC-033/035 require behaviour on this model, not visible skill invocation or universal model reliability. |
| Windows and cancellation | API-07-settings.log u71: 600000 then 1200000 ms for new requests. API-07-studio.log u72–75: delayed and expired queue, restart repair and capped app wait; use corrected runs, not failed setup assertions. API-03R10-queue.log UL-27/28/29/32: continue, disable, replace, stop. |
| UC-003/005 | API-03-manual, API-07-studio u74, API-03R11-roots and continuation logs: off and non-limit fallback, no extra request, stopped Team/Org recovery, one winner, invalid settings refusal and correction, no model (12 continuation cases). |
| UC-004 | API-01-local, API-07-settings, API-01R10-restore, API-03R7-discovery and API-08R11-schema: same-node defaults/inheritance, router start, retry, crash recovery and actual MCP settings shape. |
| UC-006 | API-05R11-apps: 10/10 host cases. API-03R11-roots UL-30: low effort retained on continuation. API-07-studio: interim result at 60450 ms while main card asking. |
| UC-007/008 | API-02R7/R8/R10 peers: paired loopback, explicit choice with omitted agents, transport bounds, stale report correction, Start race, restart and deletion. API-07R7-clients and peer phone screenshot: card, edit, one launch. Rechecked after integration above. |
| Build | API-08R11-build/gates, IMP-66: frozen unsigned arm64 build, Prisma, terminal spawn, guards and type gates; later template changes rebuilt and checked on isolated servers. |

Scripted CLI failures and local model fixtures reproduce limits without draining real subscriptions. Live learning remains probabilistic. Phone layout was tested in a browser, not a device. External relay long idle not exercised. FU-002: app SDK lacks live progress and reason; reopen after the 60 s cap for a later answer. FU-004: thrown peer Start may still show starting until restart. FU-001 and FU-003 folded into delivery. No claim about signing or other runners from local tests.

## Release decision and transition

DEC-036: founder requested release, Solution Designer chose the next 1.5.18 Beta. Archive to tickets/done/router-pick-at-usage-limit before finalization. [Release notes](release-notes.md) prepared; no mandatory user action. Routing requires a configured router, stored off stays off, automatic approval starts off. To continue switching automatically enable Auto-approve. No migration, discard or rebuild of user data; additive proposal, pending start and switch fields, restart/legacy evidence above. Built-in router template and skills refresh at startup. No hosted deployment. Rollback: stop rollout on incorrect launches or lost state; never move a tag. Revert the merge if needed and release forward; Docker can pin a previous version.

## Repository finalization

- Archive complete, 188 tracked ticket files in `tickets/done/router-pick-at-usage-limit/`, no paths in progress. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit`. Checked staged paths with the 200-character/portable-name hygiene gate.
- Ticket commit b284ca957e pushed to origin/codex/router-pick-at-usage-limit after Secret Gate (86 commits). Automatic Application SDK run [49607372997](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49607372997): four packages verified; npm publication skipped as intended.
- In the same worktree, finalize/router-pick-at-usage-limit from origin/personal 7fa69d388f, `git merge --no-ff` cf9c0e4b0f. Checked first parent 7fa69d388f, second b284ca957e, tree identical to ticket. No target advance before push. `scripts/check_secrets.sh` (87 commits), `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` and strict `pnpm check:module-cycles` passed (same target/base and six dispositions above). Fetched, confirmed original target, pushed HEAD:personal and verified cf9c0e4b0f on origin. No deviation.

## Beta gates, version and publication

- Official admin ryan-zheng-teki. Desktop trust passed including helper recheck: signing code 2be8978256, witness v1.5.18-beta.3 / 7570ade7f8, Desktop run 49569396972 attempt 1. Used process-local HTTPS URL mapping for the checker; no remote change.
- Public PEMs matched upstream catalog and listing public keys. Fixed releases held both JSONs and both signatures. Catalog included voice-input, private-network-tailscale, private-network-own-vpn and computer-engine. `node tickets/done/applications-catalog/probes/api-post-release-check.mjs` with built code and no override: verified, 2 entries, proofline 0.3.1 and lead-radar 1.3.0.
- Merged tree: frozen pnpm install and server prebuild passed; `python3 scripts/release_smoke.py` in allowlisted CLI environment, load 26.07 at start. All 13 checks passed, no waiver. Claude/Codex/Grok live, Antigravity and AutoByteus scripted.

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    cf9c0e4b0f157a40087d654cfe45afd5297b5ad0
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 109s, antigravity 24s, autobyteus 11s
result    PASS
```

- Scanned v1.5.18-beta.3..HEAD on merged code (149 commits). Moved aside only the two SDK dist folders generated by delivery. On a clean branch ran `bash scripts/desktop-release.sh beta --branch finalize/router-pick-at-usage-limit --no-push`. Migration recorder passed 1/1; registry unchanged. Version-only commit 0a9fc54e7455b7e7db763ef2dae3f5ee625415c6; annotated tag v1.5.18-beta.4 object 236d5b3eea25b493b747929dc40ef9a26c610cda. Secret Gate passed for single commit and whole release (150 commits). Re-fetched cf9c0e4b0f, pushed branch without tags, then tag explicitly; verified peeled tag and remote branch. Only this ticket added release notes after beta.3, no user-action sections; use generated beta notes.

## Rollout verified — 2026-12-15 UTC

**Released [v1.5.18-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.4)**, non-draft prerelease. Four tag-push runs on 0a9fc54e74, watched concurrently; all succeeded on attempt 1. No failed jobs, reruns, manual dispatch or guide deviation. [Rollout evidence](evidence/delivery/rollout.json) records jobs, release metadata, asset timestamps, sizes, digests and Docker Hub comparison.

| Workflow | Result |
| --- | --- |
| [Desktop 49608361339](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49608361339) | Both Mac architectures, both Linux builds and signed records, Windows installer and validated WSL archive (manifest and two parts). Publish job 152795986707 waited for server packages and published the updaters. |
| [Server Docker 49608361211](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49608361211) | Native AMD64 and ARM64, manifest and both signed server packages published. Docker Hub autobyteus/autobyteus-server:1.5.18-beta.4 and :beta have the same dual-architecture digest sha256:d66571ed3ea030a5b62aacde5c10289a24c24897798a725d4da6b16f31694b50. :latest and :1.5.18-beta.3 unchanged. |
| [Android 49608361229](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49608361229) | Signed APK published. Downloaded APK, verified SHA-256 against its sidecar and the GitHub digest. |
| [iOS 49608361294](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49608361294) | Build and test passed. App Store Connect/TestFlight upload job 152800679749: “UPLOAD SUCCEEDED with no errors” at 18:50:58 UTC. No claim about Apple processing or tester availability. |

Compared the release with the expected versioned names: 30/30 uploaded, nonempty, no extras. All six server files created by 18:06:28, first of four latest*.yml at 18:32:38. Publishers generated the same changelog link twice. Retained it once with a notes-only edit after completion; rechecked the assets and prerelease flag. No user actions to insert. Latest stable remains v1.5.17. Hosted deployment and separate SDK publication not required.

## Final records and checkout

The main checkout was already on personal at b9603776f9 (including the release) at rollout verification. The target advanced during publication only in other tickets' documentation, evidence and the iOS privacy policy. No overlap with 771, the guide or release bytes. Carry just these four unpublished records onto that tip; no new product integration or validation needed. No tag changes.

The post-push checkout and cleanup receipt is the local addendum to this report at `autobyteus-delivery-records/router-pick-at-usage-limit-autobyteus-771-20261215/receipt.md` under the organization directory. It records the actual records commit, fast-forward result, archive verification and removal of the clean task worktree and merged local branches. Keep the remote ticket branch. Only return Delivery Completed after those checks.
