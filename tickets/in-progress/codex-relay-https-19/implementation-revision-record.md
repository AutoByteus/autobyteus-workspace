# Implementation Revision Record: autobyteus-19

The current code and [implementation-handoff.md](implementation-handoff.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, [design-review-report.md](design-review-report.md), ARCH-REV-001 Pass | N/A (non-blocking N-1..N-5 handled) | `Initial Baseline` | SR-002, SR-003, SR-004, ARCH-REV-001 | Implemented, checks pass; for code review |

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
