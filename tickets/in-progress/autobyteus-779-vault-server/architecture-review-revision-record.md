# Architecture Review Revision Record: Key Vault (autobyteus-779, part 2)

The latest `design-review-report.md` is authoritative. This file holds the history only. Part 1 has its own record.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, Architecture Design Complete | SR-027 | N/A | Fail | 8.9; 7 (3 Data-Flow Spines, 11 Design Walk) | AR-001 to AR-009 |
| ARCH-REV-002 | Round 2, design revision after Fail | SR-028 | Fail | Fail | 9.5; 7 (11 Design Walk) | AR-001 to AR-009 resolved; AR-010, AR-011, AR-012 new |
| ARCH-REV-003 | Round 3, design revision after Fail | SR-029 | Fail | Pass | 10; 10 | AR-010, AR-011, AR-012 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review of the Key Vault design

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the completed design of SR-027
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr027-design.md`, none
- Relevant solution revision IDs: `SR-027`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`
- What baseline was established: behavior basis confirmed; the five points of the handoff judged sound; nine findings, two High and seven Medium

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 to AR-009 (Medium)
- Material classification changes: none; all `Design Impact`, none changes approved behavior
- Score change and the findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: how Gemini and xAI refuse a key was checked on their model lists, not on a model call; no build or test suite was run

### ARCH-REV-002 — Review of the revision SR-028

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, the revision for AR-001 to AR-009
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr028-design.md`, AR-001 to AR-009
- Relevant solution revision IDs: `SR-028`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`
- What changed: all nine findings resolved; three new ones, found by running the planned Codex resume and the planned `autobyteus-ts` imports

#### Prior Finding Resolution

| Finding | Severity | Result | Evidence |
| --- | --- | --- | --- |
| AR-001 | High | Resolved | DEC-040; `RunKeys` drops a refused key; `provider-client.ts` keeps no failure; releasing the Codex thread makes the run inactive (`codex-agent-run-backend.ts:108`), so Continue restores it. What the app-server then does with the resume is another cause: AR-010 |
| AR-002 | High | Resolved | one rule in `refused-api-key.ts` for proxy and native (F-41); the Codex sign-in question only with a sign-in; a refused start has its text |
| AR-003 | Medium | Resolved | table "Where `key_problem` Travels" names every hop found by `git grep` |
| AR-004 | Medium | Resolved | `key-vault/` adds no pair (X-4) |
| AR-005 | Medium | Resolved | C13: `choice`, `showTestKeys`, the check request, the refusal table, the owner of "the first one is active" |
| AR-006 | Medium | Resolved | C4's read answer holds `baseUrl` and `servingConfig`; `addedAt` changes with them; unused route change dropped; FU-004 |
| AR-007 | Medium | Resolved | C6, BL-1: 5 s, then 30 s |
| AR-008 | Medium | Resolved | C8: real data folder, denied paths, `409 VAULT_SET_BY_TEST_ADDRESS`; both start files mapped |
| AR-009 | Medium | Resolved | step 1 builds the index in memory for the test vault |

- New or remaining finding IDs: AR-010 (High), AR-011 (Medium), AR-012 (Low)
- AR-010 and AR-011 were already in SR-027 and were not found in round 1. They are not caused by the revision
- Material classification changes: none; all `Design Impact`, none changes approved behavior
- Score change and the findings behind it: 8.9 to 9.5. 2: 8 to 9.5 (AR-012); 3: 7 to 10; 6: 8 (AR-004 closed, AR-011 open); 8: 8 to 10; 11: 7 (four closed, AR-010 open)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: X-5 used Codex 0.179.0 and a local stand-in; a change to or from the sign-in was not tried in it; no build or test suite was run

### ARCH-REV-003 — Review of the revision SR-029

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, the revision for AR-010 to AR-012
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr029-design.md`, AR-010 to AR-012
- Relevant solution revision IDs: `SR-029`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed: the three findings are resolved; no new one

#### Prior Finding Resolution

| Finding | Severity | Result | Evidence |
| --- | --- | --- | --- |
| AR-010 | High | Resolved | unsubscribe before every resume at `resumeRemoteThread`; both refusals known; the provider in the answer checked, which also covers key to sign-in, where Codex refuses nothing. Probe C-2 run again by me (X-6); stopped during a turn (X-7) |
| AR-011 | Medium | Resolved | five files directly in `ts/secrets/`; cycle check exit 0 on `b2d014b1be` (X-8) |
| AR-012 | Low | Resolved | C1, C2 and C4 name `OwnKeyrings`, `VaultConnectionStore`, `NodeKeyrings` and `KeyVault` |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the findings behind it: 9.5 to 10. 2: 9.5 to 10; 6: 8 to 10; 11: 7 to 10
- Recommended recipient: `/implementation_engineer`, with a notice to `/solution_designer`
- Remaining risks or uncertainty: no ChatGPT account was used in the Codex probes; no build or test suite was run; the design's own open list (Antigravity with a tool call, Docker's published port, the certificate on Windows)
