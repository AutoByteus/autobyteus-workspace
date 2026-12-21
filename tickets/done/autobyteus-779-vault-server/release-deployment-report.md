# Key Vault part 2 — delivery and beta release

## DR-001 · Blocked at initial integration (Local Fix)

Large / High, reviewed route. CRR-008 source Pass 10, API-REV-006 beta Pass 96%, CRR-010 test review Pass at 270bf036a7. These describe the candidate before integration, not the combined tree. See [delivery revisions](delivery-revision-record.md). Guide: root RELEASE.md on origin/personal 150b52b217 (last changed a8485b2853); no exception or change to the guide.

## Base refresh

- Worktree: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion, branch codex/autobyteus-779-vault-provider-discussion. Design started on 160544bea6; first ticket commit based on b2d014b1be. IR-005 merged 02ef7b30b0 at 08450c177b.
- After git fetch origin personal, 40 incoming commits to 150b52b217 (146 project index load, 144 architecture scan timeouts, 145 export cleanup). Architecture reviewer confirmed the two finished review records; checkpoint 025f67cc5c contains just those changes. Untracked dist folders left alone.
- `git merge --no-ff 150b52b21745708b5e42f8e78aff4304d7d7a32c -m "merge: refresh personal for autobyteus-779 key vault delivery"` exited 1. HEAD 025f67cc5c, MERGE_HEAD 150b52b217; `git diff --name-only --diff-filter=U` lists only autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-access.ts. Merge left open for implementation. No checks run on conflict markers.
- The incoming export cleanup makes the old two-state RelayedRuntimeStatus private next to the ticket's new ProviderRelayRunAccess. The ticket also defines the extended status below this hunk. The run grant's keyId (including null on a relayed node), unknown status and direct vs relayed decisions must survive without duplicate types or unnecessary exports. Check consumers of the other narrowed exports too. No new behavior is requested.

## Impact groups for implementation (pending, not results)

Record the actual merge SHA, resolution, commands, results and reuse decisions in the implementation handoff once. Confirm both parents. Compare `git diff --name-only 02ef7b30b0 025f67cc5c` (own: 580 non-ticket paths), `git diff --name-only 02ef7b30b0 150b52b217` (incoming: 37 non-ticket paths), and 025f67cc5c to the resulting merge. Four shared paths under autobyteus-server-ts: the conflict, its siblings provider-relay-refusals.ts and provider-relays.ts, and tests/architecture/others/application-database-opens.test.ts.

1. Cheap gates on integrated commit: pnpm -C autobyteus-server-ts typecheck; pnpm -C autobyteus-web typecheck; pnpm -C autobyteus-web codegen:check; pnpm check:contract-dist (own GraphQL/generated and presentation/team contract changes); python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:test-catalog; pnpm check:module-cycles (integrated mode on clean commit, record target/base/head/warnings). Use Node 22; serialize heavy work.
2. Hand resolution and overlap: check type consumers and emitted surface. Exercise run key identity, local vs paired relay, missing/unavailable key, status and launch shapes. From server tests, target unit/credential-proxy/{provider-relays,relayed-launch-shapes,credential-proxy-core}, available-llm-construction-relay, agent-runtime-status-service and agent-runtimes-resolver. Check the combined database opens exclusion list with incoming timeout.
3. Ticket tests reaching incoming paths: trace IMP-30/31, including proxy host and provider-relay / provider-relay-peer integrations; prepare fresh outputs as TESTING.md requires. Check configured MCP and Org imports against 145's removed exports. For API/E2E assess affected synthetic 04p, 08j, 09b and runtime availability paths against actual resolution. If only type visibility changed, show unchanged emitted runtime and explain reuse. No further test-provider calls.
4. Incoming tests reaching ticket changes: run the nine changed tests/architecture/others scans in 02ef7b30b0..150b52b217 against combined sources (database opens once). Project index gated load measures unrelated timing; no rerun unless an exercised dependency changed. No incoming lockfile, shared setup, Prisma, build config or shared list change requiring broad reruns; baseline shrinks. Unaffected results stand, including unrelated UI and migration cases. Each stage owns only its affected checks.

## Verification, documentation and release gates

Delivery evidence audit and post-integration verification pending, not a failure of the upstream validation. No user check requested. Not Tested: Claude API-key tool completion (DEC-043), Antigravity key tool completion and real relay (DEC-044), real GitHub connection (DEC-045); accepted for beta only. No physical two-machine home network or hardware keyboard claim. Do not touch the previous test vault or temporary sharing node.

No integrated docs sync, handoff summary, release notes or archive yet. After integration use design-spec.md line 570 plus the core LLM design, isolated instance guide/skill and Electron packaging; retain the AGENTS.md and TESTING.md corrections. Migration Required (20261220_label_saved_keys); no migration run by delivery. REQ-022 / AC-022: founder requested one beta on 2026-12-20 after merge and all release checks, never stable. Include actions for all nodes and Claude auto with inherited ANTHROPIC_API_KEY changing to sign-in. Verify published desktop, Docker, notes and previous-beta saved-key preservation. Stop on any failed gate; no rollback action now.

## Final status and escalation

Blocked — Local Fix to implementation engineer. No integrated commit, verification, final merge to personal, push, checkout update, release checks, tag, pipeline, publication, rollout or cleanup. Ticket remains in progress. No terminal return. Resume delivery with reviewed, validated integration evidence.

## DR-002 · Verification and integration after IR-007

This supersedes DR-001. Large / High, reviewed. IR-007 completed the conflict merge at 08ec816f3a, added focused coverage at 5a3af08238 and refreshed to 6aebb86d93. CRR-011 Pass 10; API-REV-007 Pass 96%, scorecard 97/96/95/95/96/95/95; CRR-012 retains CRR-010 test Pass. I inspected API-01r7 and IMP-39–43: three identical emitted JS modules, one local status type retaining unknown, run keyId retained, no change to 91 API exercise inputs, 270 unit, 35 loopback and 56 architecture checks. The four DR-001 groups are recorded in implementation-handoff.md. No conflict remains.

Fetched origin/personal 61c1561f6d, one more commit. `git merge --no-ff 61c1561f6d` → 5bbd16bd20, verified parents 02f7807ae1 and 61c1561f6d. Own diff from 6aebb86d93: Key Vault product, tests and records. Incoming: two completed embeddings-doc-load-budget reports only; no overlap, hand edits, changed execution inputs, shared lists or cases in either direction. All behavioral results stand. Node 22.23.1 macOS arm64, serialized cheap gates on 5bbd16bd20, all exit 0:

- `pnpm check:module-cycles` strict integrated target/base 61c1561f6d, no new pairs. Retain IR-007 seven dispositions: existing server file group (relay helpers), TS file group (resolver naming), server depths 1–3 (vault boundary and shared gateway scope), web depths 2–3 (Settings); incoming records add no edges.
- `pnpm check:test-catalog` 3665 files/65 groups; `python3 scripts/check_licensing.py` 10101 files; `python3 scripts/check_repository_artifact_hygiene.py` 127375 paths, maximum 200.
- `pnpm check:contract-dist` all three current; `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck` zero production errors, tests at baselines 840/272 and 85/35, cross-package web zero; `pnpm -C autobyteus-web codegen:check` current.

### Delivery evidence judgement

Sufficient to finalize the beta candidate. Checked the execution report's cases against evidence/api-e2e/API-*.log and named attachments below. No new user check required for this beta. Live exceptions are not passes. AC-022 is a separate release gate.

| AC | Files opened and observed | Decision |
|---|---|---|
| 001 | 07f: application, MCP, GitHub, custom, 83 responses, nine stored rows before/after, unreadable reason; 03c 14 pass | Proven |
| 002–004 | 04i two own/connected Use and Continue cases; 02b selection across restart; 02d follower Three vs pin Two; 07a 409 and confirmedRemoveWithoutFallback; 04m missing and refused × agent/team | Proven |
| 005–009 | 02b fixed source and off/revoke, 02c 73 s case warm/cold/recovery/one-minute revocation; 02d off, two grants, read-only, WRONG_NODE, zero plaintext bytes, two TLS captures without markers; 07g differentiated refusal and Studio connected without editor. Linux private bridge, not physical Wi-Fi. | Proven |
| 011 | 03e failed ledger no index, 17 decryptable originals, successful attempt 2, same 17 on restart with Default selected and Qwen/Vertex retained | Proven |
| 013 | 02a/b fixed read-only source, 02e named cold failures; 08a OpenAI and 08b DeepSeek actual completion; 06a/b/d unsigned fresh Mac package, marker 4 tests and isolated shared/local UI via deep link, ports closed. Marker data changed, not the build step, workflow or platform packaging. | Proven |
| 015–016 | 08g2/h-r3 and 08m3/n2 Codex/Grok Mac and Linux tool receipts; 08j no-key reasons all four; 04p and assertions: Antigravity relay 403 zero calls then 200 one synthetic provider call | Proven for stated subset |
| 015–016 live remainder | 08f Claude quota 400; 08i Google 429. No successful Claude or Antigravity key tool turn on Mac/Linux, no real relayed Antigravity run | Accepted risk DEC-043/044 for beta only |
| 017–018 | 07f-claude.png display only, 03c, 04o 54 cases, IMP-40 proxy; 08o GitHub TOKEN_REJECTED before run | Proven except real GitHub connection, accepted risk DEC-045, founder check outstanding |
| 019 | 07f rejected credentials not saved; 03f-r4 4/4, 03g-r4 next gateway client and configure both preserve sibling and see replacement | Proven |
| 020–021 | 07b.json and log: 116 English/Chinese layout checks, 76 narrow and 40 wide; 07b-en-360-keyboard.png visible masked field and Save (resize, not hardware); 07i 13/13, 07j seven routing cases and no marker hits | Proven |
| 022 | Founder REQ-022, 2026-12-20. One beta only after merge and guide gates. | Pending release |

010/012/014 removed. No further test-provider requests. Migration Required: 20261220_label_saved_keys, appended after 20261216_remove_old_model_routing_logs. Older versions do not honor new selections and moved settings; fix forward, do not roll back converted data or move published tags. No hosted service.

### Finalization and publication

[Docs sync](docs-sync-report.md), [handoff](handoff-summary.md) and [notes](release-notes.md) prepared after verification against integrated tree. Finalization target origin/personal via finalize/autobyteus-779-vault-server, no ticket push required by RELEASE.md. Release, rollout, checkout and safe cleanup not yet complete; no terminal return.

## DR-002 finalization and pre-tag evidence

- Archived tickets/done/autobyteus-779-vault-server on ticket commit f5001aa506; checkout-safe paths confirmed (127378, maximum 200), diff check clean. Secret scans passed on 86 ticket commits, then 87 including verified --no-ff merge 459c27f0f4 (parents 61c1561f6d and f5001aa506, tree identical to latter). Fetched 61c1561f6d again before push, pushed HEAD:personal and confirmed it on origin. Main checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo advanced ff-only f0f2cec371 → 459c27f0f4; unrelated edits retained.
- `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` and `scripts/check_secrets.sh v1.5.20-beta.4..HEAD` (206 commits) passed on the merge. First-parent list 139–147 and 779; only 779 supplied actions. Private temporary directory instead of shared /tmp/actions.md to avoid collisions.
- `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts prebuild` and `pnpm -C autobyteus-server-ts build` passed. Public keys matched the official Extensions and Applications repos via gh api; fixed catalog and listing had JSON and signatures; downloaded catalog contains voice-input. Built listing probe per guide with no overrides: verified Proofline 0.3.1 and Lead Radar 1.3.0.
- Initial desktop trust check stopped at “Verify the official origin fetch/push destinations”: this checkout uses SSH alias github.com-ryan, not a canonical hostname. Local checkout configuration, not a failed signing job. No tag or repo setting changed. Used a separate clean clone from the official HTTPS URL for release at the identical merge, preserving the original untracked dist folders. Verified admin ryan-zheng-teki, both remote URLs and `node scripts/desktop-package/check-release-trust.mjs`: witness v1.5.20-beta.4 f043c7a723 run 50646109848 attempt 1, code 2be8978256. No policy waiver.
- AC-022 upgrade: cloned and built previous beta f043c7a723 (frozen install, server build). In clean temporary HOME started that build, stopped it and seeded its own disposable database with synthetic encrypted records using that tag's encryption and actual migration ledger. Started the new server from 459c27f0f4 twice over this root. Both starts: migration succeeded, one attempt, 17/17 keyrings labelled Default and selected, Qwen URL and Vertex serving configuration intact, no sample in owner response; all 21 records (including four local secret samples) decrypted and ciphertext unchanged. Test root removed. Server data upgrade, not a desktop auto-update click or a check against real data.

### Smoke on merge

Clean environment, installed CLI sign-ins only, no test providers. `python3 scripts/release_smoke.py`, exit 0:

```text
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

commit    459c27f0f4d060e6a3ab3495c943f3918cdc04ce
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 142s, antigravity 21s, autobyteus 10s, grok-versions 326s
result    PASS
```

Separate signed-in Grok check exactly as in RELEASE.md (temporary directory, no retries): exit 0; one selected test passed, six filtered; one GROK_RELEASE_TURN 2.0.25, instruction marker present, one list_available_agents successful, TURN_COMPLETED, total equal, no invented call count. Grok plan complete with reset and sufficient headroom before both checks; after checks no on-demand increase. No waiver. These are signed-in and scripted checks, not a substitute for the unverified live key cases.

### Release preparation

Initial clean release clone failed in `migrations:record-released` before running a test: `Cannot find module '.prisma/client/default'`. Delivery environment: this additional HTTPS clone had only a frozen install, not the prebuild/build already completed in the ticket checkout. No commit or tag created. Restored only the helper's one version change there, ran the same server prebuild and build, then `pnpm -C autobyteus-server-ts migrations:record-released` (1/1; no ledger change). Moved its two newly generated untracked SDK dist folders aside in private scratch. No change to source, release checks, registration order or the ticket checkout.

On a clean tree at the same 459c27f0f4, confirmed the account, target and unused next beta. `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-779-vault-server --no-push` passed including trust and migration recording. Only autobyteus-web/package.json changed, to 1.5.20-beta.5. Secret gate passed on that commit. Fetched and checked parent 459c27f0f4 at origin/personal, pushed HEAD:personal then the annotated tag v1.5.20-beta.5. Remote branch and peeled tag both verified at 60e7d2903eb7a515352a841e63513e62a864a331 (tag object e46418d5382d55b50bfb915f93fb91ebae6b0bf5). Main personal advanced ff-only to 60e7d2903e with user edits retained. No stable, extra tag or manual dispatch.

### Rollout

Monitored all four tag push workflows together for the exact release SHA.

| Workflow | Attempt 1, UTC 2026-12-21 | Verified |
|---|---|---|
| [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50727163871) | Success 04:26:51 | Signed APK and SHA-256 file |
| [Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50727163988) | Success 04:29:36 | Both native images and both signed server packages |
| [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50727163910) | Success 04:51:03 | Mac ARM64 and x64 DMG/ZIP and blockmaps, both Linux AppImages with signed records, Windows EXE, verified WSL archive (JSON + 001/002), updater metadata |
| [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50727163939) | Success 05:01:11 | Upload IPA to App Store Connect/TestFlight step succeeded; no App Store release claimed |

- `docker buildx imagetools inspect` on `autobyteus/autobyteus-server:1.5.20-beta.5` and `:beta`: both linux/amd64 and linux/arm64, same index `sha256:d628683a927e9dcaebcf92804319fef9cf182f1fa064778f9de5e01f649438a6`.
- [GitHub beta](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.5): prerelease, not draft. All 30 expected names matched the previous beta with the updated version; all uploaded and non-empty. Six server files created 04:29:22–04:29:32 UTC, before all four latest*.yml at 04:50:59. After all four workflows passed, prepended the archived 779 action section (node updates, sharing, Claude, test setup, downgrade warning and live limits) to generated notes via `gh release edit --notes-file`. Re-read and compared the full notes and asset set. Only 779 contributed actions.
- **AC-022 passed.** One beta contains the full merge, no other software delta beyond the version. [Previous beta upgrade output](evidence/DR-002-upgrade.log). No stable or hosted deployment requested or performed. No incident or rollback. The beta-only evidence limits above still apply.

### Final disposition

Root RELEASE.md at integrated 61c1561f6d (a8485b2853), unchanged on release. No policy waiver. Used private scratch for isolation and a canonical origin for trust, not a bypass. No product or pipeline fix needed; repeat the documented server build when changing clones. User's personal checkout confirmed at the tagged 60e7d2903e. This final report-only commit follows the release; its push, final ff-only checkout SHA and cleanup result are identified in the terminal receipt to avoid a self-referential commit.

Verified f5001aa506 merged into origin/personal and deleted the local ticket branch. No remote ticket or finalize branch created. Clean release clone and generated SDK scratch removed. Retain the original ticket worktree in place: deleting it would remove five pre-existing untracked dist directories, explicitly to be preserved. Only detach and retire the merged finalize branch after the record push. No change to old test vault or temporary sharing node; FU-005 remains separate. No additional deployment required.
