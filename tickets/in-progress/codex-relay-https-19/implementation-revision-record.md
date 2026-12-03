# Implementation Revision Record: autobyteus-19

The current code and [implementation-handoff.md](implementation-handoff.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, [design-review-report.md](design-review-report.md), ARCH-REV-001 Pass | N/A (non-blocking N-1..N-5 handled) | `Initial Baseline` | SR-002, SR-003, SR-004, ARCH-REV-001 | Implemented, checks pass; for code review |
| IR-002 | `/delivery_engineer`, [release-deployment-report.md](release-deployment-report.md), DR-001 Blocked | DR-001 | `Local Fix` | IR-001, CRR-001, API-REV-001, DR-001 | Fixed; typecheck at baseline, API-13 pass; for test-code review, then API/E2E's gated rerun |

## Revision Entries

### IR-001 — Codex on the relay node's ChatGPT login through the plain-HTTP relay

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-001 (Pass)
- Triggering finding IDs: N/A. Non-blocking N-1..N-5 handled as recorded in the handoff's "Review Notes N-1..N-5".
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: design-spec Change / Refactor Sequence steps 1–4 implemented at `ccc09d2282`; step 5's live proof run as an implementation-scoped check of the product relay path with real Codex 0.173 and 0.172 (no Docker pair: left to API/E2E, see handoff)
- Related solution revision IDs: SR-002 (requirements), SR-003 (design), SR-004 (N-1/N-3 corrections)
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: BEH-001..BEH-004 (REQ-001..REQ-005, REQ-007, REQ-008); BEH-005 preserved (REQ-006)
- Implementation delta: `codex_app_server` in `LOGIN_TOKEN_RUNTIME_KINDS`; `RelayedRuntimeKind` simplified; `RelayCredential.accountId`; `codexLogin` source; `openai` login-token route to `chatgpt.com` (`codex/*`, `wham/*` GET); `readCodexLogin` (581's, with a login without `account_id` read as `missing`); handler `credentialOf` for Codex with Codex texts and the account in the redaction secrets; offer lists Codex; Codex `loginToken` launch (custom provider on the ChatGPT login, placeholder login written through a rename); descriptions, docs, glossary; tests
- Changed files or areas: see handoff "Key Files Or Areas"
- Local validation and result: IMP-01..IMP-08 Pass (handoff "Checks Run")
- Next recipient or routing: per `get_handoff_rules` (Medium / High → code review)
- Remaining limitations or risks: the DEC-006 Docker pair (AC-001 container side, AC-005 live) not run here; remote vs local compaction not distinguished (compaction completes and context carries over); R-1, R-2

### IR-002 — Docker suite follows autobyteus-623's test-runtime API (DR-001 Local Fix)

- Triggering role, report path, and round: `/delivery_engineer`, `release-deployment-report.md`, DR-001 (`Blocked`, Local Fix)
- Triggering finding IDs: DR-001
- Classification: `Local Fix`
- Prior authoritative result: IR-001 at `ccc09d2282`, plus API/E2E's gated Docker suite `codex-login-token-relay-docker.e2e.test.ts`. After the merge of origin/personal @ `8e1609ec00` (`bc23191b1a`), that suite failed the server typecheck: TS2353 (`databaseUrlOverride`) and TS2554 (two-argument `removeOwnedTestRuntime`)
- Current authoritative result: the suite drops the `DATABASE_URL` constant and the `databaseUrlOverride` option, and calls `removeOwnedTestRuntime(relay.runtimeRoot)`; its header says the database is inside the relay node's data root
- Related solution revision IDs: SR-002, SR-003, SR-004 (unchanged)
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: CRR-001 (IR-001)
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: DR-001
- Why this revision is recorded: base refresh (autobyteus-623 retired the test DB location settings and changed the bootstrap API)
- Approved behavior or requirement IDs affected: none (test code only; the suite's cases CRD-01..06 are unchanged)
- Implementation delta: 3 lines in the suite. A search for other dependence on retired location settings found none: no `DB_TYPE`, no `AUTOBYTEUS_LOG_DIR`, and no DB or log path read. Its `.env` C2 line is kept by `materializeTestRuntime`, and `RUNTIME_ROOT` (under `tests/.tmp`) passes the account-data-folder check
- Changed files or areas: `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts`
- Local validation and result: IMP-09 (server typecheck, 965 in 296 = baseline) Pass; IMP-10 (API-13, 73/73) Pass
- Next recipient or routing: per `get_handoff_rules` (Medium / High → code review of the test-code fix)
- Remaining limitations or risks: the gated suite CRD-01..06 has not run on the merged state; API/E2E owns that rerun after the review
