# Architecture Review Revision Record

Canonical report: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/design-review-report.md`

## ARCH-REV-001

- Date: 2026-12-14
- Round: 1
- Trigger: Architecture Design Complete (`Large` / `High`, design approved by the founder)
- Reviewed solution revisions: SR-002 (design), SR-001 (requirements basis)
- Evidence basis: branch `codex/autobyteus-344-harnesses-on-every-node` at `c6f093ab84` (base `origin/personal` `76002e753d`; the rebase from `3ffdc89654` touches no cited code)
- Prior decision: N/A
- Decision: `Fail`, classification `Design Impact`
- Score: overall 9.2/10. Category 1 at 9.5, categories 2, 3, 5 and 11 at 8, all others at 10.
- New findings: AR-001 (cat 11, Medium), AR-002 (cat 5, Medium), AR-003 (cat 3, Medium), AR-004 (cat 2, Medium), AR-005 (cat 2, Medium), AR-006 (cat 2, Medium), AR-007 (cat 2, Low), AR-008 (cat 5, Medium), AR-009 (cat 5, Medium), AR-010 (cat 1, Low)
- Material premises: P-001…P-004, all `Reachable`
- Follow-up added: FU-003 (kept cycle `agent-runtime-strategy.ts` ↔ `agent-runtime-sign-in-reader.ts`)
- Classification: `Large` / `High` confirmed

### Prior-Finding Resolution

None (first round).

## ARCH-REV-002

- Date: 2026-12-14
- Round: 2
- Trigger: design revision SR-003 (answers AR-001…AR-010)
- Reviewed solution revisions: SR-003 (design), SR-002, SR-001 (requirements basis)
- Evidence basis: `a5c0669684` (base `76002e753d`). Only ticket documents changed since `c6f093ab84`, so the round 1 code evidence and module graph were reused, and the code the new design sections cite was opened again.
- Prior decision: `Fail` (ARCH-REV-001)
- Decision: `Pass`
- Score: overall 9.95/10; category 6 at 9.5 (AR-011, Low), all others at 10
- New findings: AR-011 (cat 6, Low): the GraphQL reader of the install mode is not in the planned graph
- Classification: `Large` / `High` confirmed
- Delta: C-10 outcome port, C-11 skipped-version rule, DS-008 and DS-009, no `schemaVersion`, `install.json` removed, C-6 private Node lifecycle, image references refreshed, glossary words, `persistence/file` atomic text write, citations corrected

### Prior-Finding Resolution

| ID | Resolution | Verified Against |
| --- | --- | --- |
| AR-001 | Resolved | C-11, DS-005 walk; `update-notification-records.ts:52-62`, `update-pass.ts:105,162,176` |
| AR-002 | Resolved | C-10, DS-003, Ownership pass 3 |
| AR-003 | Resolved | DS-008, DS-009; `runtime-version.ts:61` (exit 127 → not installed) |
| AR-004 | Resolved | C-2 |
| AR-005 | Resolved | C-1, C-5, C-6, validation row "new Node pin" |
| AR-006 | Resolved | DS-002 steps 2–3 |
| AR-007 | Resolved | Invariants |
| AR-008 | Resolved | Words line, Terminology, file mapping for `GLOSSARY.md` |
| AR-009 | Resolved | `atomic-text-sync.ts`; `atomic-json-sync.ts` and its four importers checked |
| AR-010 | Resolved | design and F-16 |
