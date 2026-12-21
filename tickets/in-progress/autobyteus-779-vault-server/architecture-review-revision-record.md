# Architecture Review Revision Record: Key Vault (autobyteus-779, part 2)

The latest `design-review-report.md` is authoritative. This file holds the history only. Part 1 has its own record.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, Architecture Design Complete | SR-027 | N/A | Fail | 8.9; 7 (3 Data-Flow Spines, 11 Design Walk) | AR-001 to AR-009 |
| ARCH-REV-002 | Round 2, design revision after Fail | SR-028 | Fail | Fail | 9.5; 7 (11 Design Walk) | AR-001 to AR-009 resolved; AR-010, AR-011, AR-012 new |
| ARCH-REV-003 | Round 3, design revision after Fail | SR-029 | Fail | Pass | 10; 10 | AR-010, AR-011, AR-012 resolved |
| ARCH-REV-004 | Round 4, design delta after code review | SR-032 | Pass | Fail | 9.8; 8 (8 Shared Structures) | AR-013 new |
| ARCH-REV-005 | Round 5, revision after Fail | SR-033 | Fail | Fail | 9.8; 8 (8 Shared Structures) | AR-013 still open |
| ARCH-REV-006 | Round 6, revision after Fail | SR-034 | Fail | Pass | 10; 10 | AR-013 resolved |
| ARCH-REV-007 | Round 7, design delta after IR-003 | SR-035 | Pass | Pass | 9.95; 9.5 (9 Owner-To-File Mapping) | AR-014 (Low) new |
| ARCH-REV-008 | Round 8, design delta after CRR-007 | SR-036 | Pass | Pass | 9.9; 9.5 (2 and 9) | AR-015 (Low) new; AR-014 (Low) with implementation |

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

### ARCH-REV-004 — Review of the delta SR-032

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 4, delta after code review CRR-003 (CR-005; API-REV-001 API-F01, API-04h)
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr032-design.md` (commit `2f7c12a419`), CR-005
- Relevant solution revision IDs: `SR-032`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail`
- What changed: the two texts and their owner hold; the list of places where an application reads a run's error is incomplete

#### Prior Finding Resolution

No finding was open after ARCH-REV-003. AR-001 to AR-012 stay resolved.

- New or remaining finding IDs: AR-013 (Medium)
- Material classification changes: none
- Score change and the findings behind it: 10 to 9.8; category 8 from 10 to 8 (AR-013)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: X-9 read the code; it ran nothing. The masked key part in a provider's text is a residual note

### ARCH-REV-005 — Review of the revision SR-033

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 5, SR-033 for AR-013
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr032-design.md` (SR-033 section, commit `e27e72af44`), AR-013
- Relevant solution revision IDs: `SR-033`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`
- What changed: every place is named and one function serves them; the native diagnostic `ERROR` and the team `ERROR` field are not covered

#### Prior Finding Resolution

| Finding | Severity | Result | Evidence |
| --- | --- | --- | --- |
| AR-013 | Medium | Still open (narrowed) | resolved for the live stream, the conversation read back, the single agent's `RUN_FAILED` and a refused start; open for a native team member (X-10) |

- New or remaining finding IDs: AR-013 (Medium)
- Material classification changes: none
- Score change and the findings behind it: unchanged at 9.8; category 8 at 8 (AR-013)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: X-10 read the code; it ran nothing

### ARCH-REV-006 — Review of the revision SR-034

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 6, SR-034 for AR-013
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr032-design.md` (SR-034 section, commit `f721b9bb5d`), AR-013
- Relevant solution revision IDs: `SR-034`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed: every `ERROR` of a run with a key problem carries it; the team hops are named

#### Prior Finding Resolution

| Finding | Severity | Result | Evidence |
| --- | --- | --- | --- |
| AR-013 | Medium | Resolved | lifecycle-status transformer marks every `ERROR`, diagnostics included; `TeamAgentErrorDetails`, adapter and `errorCommon` pass it on (X-11) |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the findings behind it: 9.8 to 10; category 8 from 8 to 10
- Recommended recipient: `/implementation_engineer`, with a notice to `/solution_designer`
- Remaining risks or uncertainty: code read, nothing run; an unrelated `ERROR` while a key problem lasts gets the key text (residual note)

### ARCH-REV-007 — Review of the delta SR-035

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 7, SR-035 after IR-003 Design Impact (IMP-24, reproduction `43210188d3`)
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr032-design.md` (SR-035 section; commits `6a38f536dd`, `d283521631`), IMP-24
- Relevant solution revision IDs: `SR-035`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed: one rule at the application boundary; the key problem on events, errors and refusal results

#### Prior Finding Resolution

No finding was open after ARCH-REV-006.

- New or remaining finding IDs: AR-014 (Low)
- Material classification changes: none
- Score change and the findings behind it: 10 to 9.95; category 9 from 10 to 9.5 (AR-014)
- Recommended recipient: `/implementation_engineer` (AR-014 named), with a notice to `/solution_designer`
- Remaining risks or uncertainty: code read, nothing run; the error carrier needs every wrapper to keep `cause` (residual note)

### ARCH-REV-008 — Review of the delta SR-036

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 8, SR-036 after code review CRR-007 (CR-007; API-F03, API-03f)
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-sr032-design.md` (SR-036 section, commit `73b7a9d293`), CR-007
- Relevant solution revision IDs: `SR-036`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed: after each committed MCP server save, the gateway's instance is closed; new `closeServerInstance`; the scope id in its own file

#### Prior Finding Resolution

| Finding | Severity | Result | Evidence |
| --- | --- | --- | --- |
| AR-014 | Low | With the implementation (not a design change) | named in the round 7 handoff |

- New or remaining finding IDs: AR-015 (Low)
- Material classification changes: none
- Score change and the findings behind it: 9.95 to 9.9; category 2 from 10 to 9.5 (AR-015)
- Recommended recipient: `/implementation_engineer` (AR-014, AR-015 named), with a notice to `/solution_designer`
- Remaining risks or uncertainty: code read, nothing run; deleting a server is outside this delta
