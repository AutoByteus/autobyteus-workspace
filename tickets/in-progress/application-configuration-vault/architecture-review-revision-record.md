# Architecture Review Revision Record — application-configuration-vault (autobyteus-37)

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High) | SR-001 | N/A | Fail (Design Impact) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2 / SR-002 design revision | SR-001, SR-002 | Fail | Pass | AR-001, AR-002, AR-003 (resolved) |

## Revision Entries

### ARCH-REV-001 — Initial review of SR-001

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault/tickets/in-progress/application-configuration-vault/design-review-report.md`
- Review round and trigger: round 1; Solution Designer's Architecture Design Complete, 2026-11-30, commit `fa72967b84`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`, classification `Design Impact`. Basis confirmed. `Large` / `High` confirmed.
- Baseline established:
  - These pass: the data contract, spines DS-001/002/004/005, ownership, the vault consumer and provider lookup, the bridge and identity rules, removal sequencing, the web gate, and the persisted-data decision.
  - DS-003's text redaction can break protocol frames for secrets that match non-string JSON tokens (measured, MP-001).
  - Two small corrections: vocabulary, and removed-app storage access.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium-High, blocking), AR-002 (Low), AR-003 (Low).
- Material classification changes: none.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: residual notes N-1 (redactor wiring), applications dropped by a reload, writes that bypass the streams (ASM-001).

### ARCH-REV-002 — Re-review of SR-002

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault/tickets/in-progress/application-configuration-vault/design-review-report.md`
- Review round and trigger: round 2; Solution Designer's SR-002 revision, commit `575152358c`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md` (SR-002 section); AR-001, AR-002, AR-003, N-1.
- Relevant solution revision IDs: SR-001, SR-002.
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass. Requirements are unchanged, and the classification stays `Large` / `High`.
- What changed: SR-002 changed DS-003, DS-004, Terminology, the Data Contract worker-frame row, the Ownership Map, the File Mapping, Risks and the Escalation trigger. All were rechecked against the code. Round-1 verdicts for unaffected sections stand.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (blocking) | Resolved | SR-002: DS-003 bounded local spines and closed frame-member list; Risks row; A-13; W10 | Frames are redacted only in the app-data member, at the value level (strings and keys, after `toJSON`), and written without the text pass. Protocol members, numbers, booleans and null are untouched. The member list matches `protocol.ts` (responses: `result`/`error`; notification: `topic`/`payload`/`publishedAt`; capability: `capability`/`operation`/`input`; WebSocket action: `action`/`sessionId`/`frame`/`code`/`reason`). I reproduced W10 with secret `1234`: every frame parses, and `id` 1234/12345 and the numbers are unchanged. |
| AR-002 | Open (low) | Resolved | SR-002 Terminology | "Secret reference" widened (GLOSSARY l.286); no new term; "Secret field" scoped against the MCP entry. |
| AR-003 | Open (low) | Resolved | SR-002 DS-004, A-14 | DS-004 uses `withExistingDatabase`/`withExistingTransaction`. Citations l.145/159/176/187 and lifecycle l.61-66/102-103 verified. |
| N-1 (note) | Open | Resolved | SR-002 Ownership Map, File Mapping | The worker entry creates the redactor, passes `writeFrame` to frame builders and passes `remember` through the `ApplicationBackendHost` constructor; no singleton. |

- New or remaining finding IDs: none.
- Material classification changes: none.
- Recommended recipient: Implementation Engineer; informational pass to the Solution Designer.
- Remaining risks or uncertainty: N-2 (keep `JsonLineFrameWriter`'s queue, limits and drain for frames); accepted over-redaction of app-data identifiers for short or numeric secrets; FU-004.
