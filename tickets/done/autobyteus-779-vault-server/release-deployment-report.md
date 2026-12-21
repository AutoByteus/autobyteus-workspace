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
