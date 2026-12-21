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
