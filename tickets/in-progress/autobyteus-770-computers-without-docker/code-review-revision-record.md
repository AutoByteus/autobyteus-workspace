# Code Review Revision Record — autobyteus-770

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record indexes every completed review result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, T-1) | N/A | Fail (9.7; category 1 = 7, category 11 = 9.5) | F-1, F-2, F-3 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002, SR-007, T-1) | Fail | Pass (9.95; category 11 = 9.5) | F-1, F-2, F-3 resolved; F-4 (Low) |

## Revision Entries

### CRR-001 — T-1 implementation review: structure sound, the package fails long account names and omits the disk figure

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Reviewed superrepo `ceed7e2364` (base `526161cb80`), extensions `b6a52ca`/`3c198f0`, skills `6145f6a`.
- What changed in the review result and why: initial result. madge (`evidence/code-review/CR-01-madge-graph.txt`) shows no forbidden edge and no new or grown cycle; the four recorded deviations hold. F-1 and F-2 break UC-001 (REQ-001, REQ-004/AC-001); F-3 corrects a handoff risk statement.
- Supported product scenario / material-premise basis changes: S-1 (long account name) and S-2 (card cost) promoted; S-3 (Remove during an engine start) held as Unclear for the Solution Designer.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: F-1 (High, cat. 1), F-2 (High, cat. 1), F-3 (Low, cat. 11)
- Material score or classification changes: N/A (initial)
- Recommended recipient: `/implementation_engineer` (Local Fix)
- Remaining risks or uncertainty: C-4/S-3 Remove during an engine start (Residual Risks); R-F and the live criteria with API/E2E; base not merged.

### CRR-002 — T-1 round 2: F-1…F-3 resolved through SR-007's short folder; Pass with one Low

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Full Re-Audit` of the round-2 changes (SR-007 changes `ServerPartHost.load`, `ExtensionStateStore` and the part context); the unchanged computers side carried from CRR-001
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002), CRR-001 F-1…F-3
- Relevant solution revision IDs: SR-006, SR-007
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass. Reviewed superrepo `c8481d8492` (base `526161cb80`; `a1a4c76355` documents only), extensions `2950057`/`c41988b`, skills `6145f6a`.
- What changed in the review result and why: SR-007's `ctx.shortDir` (`<app data>/vm/<6 hex>`, engine role only, kept on Update, deleted before `<id>/` on Remove and in the sweep) and the package's checks resolve F-1; the card text resolves F-2; Known Risks resolves F-3's Remove case. madge rerun (`evidence/code-review/CR-02-madge-graph-r2.txt`): one edge more than CR-01, `extension-install-sweep → installed-extension`, no forbidden edge, no new or grown cycle. New F-4: the Update bullet of Known Risks is wrong (the old module's queued stop still stops the VM once its start ends); my CRR-001 F-3 text had the same error.
- Supported product scenario / material-premise basis changes: S-1 and S-2 now pass; S-5 (handoff contract) added for F-4; S-3/C-4 still held as Unclear.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| F-1 | Open, High, cat. 1 | Resolved | `server-part-host.ts:138`; `extension-state-store.ts:35`; `index.mjs:82-90`, 106-116, 400, 435; package tests at the 103/104-byte boundary and through a symlink; arithmetic 69 + n < 104 |
| F-2 | Open, High, cat. 1 | Resolved | `extension.json:4`, 15; package description test (en, zh-CN); README; design C-1 l.40 |
| F-3 | Open, Low, cat. 11 | Resolved | handoff Known Risks l.145-148 (Remove case right) |

- New or remaining finding IDs: F-4 (Low, cat. 11)
- Material score or classification changes: category 1 7 → 10; category 11 stays 9.5 (F-3 resolved, F-4 opened); overall 9.7 → 9.95
- Recommended recipient: `/api_e2e_engineer` (primary), then `/implementation_engineer` (informational, F-4)
- Remaining risks or uncertainty: C-4/S-3 Remove during an engine start; the 65-byte app data bound (test nodes, note 5); the real VM install, R-F and the live criteria with API/E2E; base not merged.
