# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Audit (P-01–P-19) put to the founder; his direction "Reflect the real fact … each runtime has their own token money … design the data contract first" | N/A | N/A | Approved (Solution Designer within the direction, user informed); DEC-006 needs the founder | BEH-001–009, REQ-001–014, AC-001–013, DEC-001–008 | Requirements basis |
| SR-002 | Design (contract) | Data contract C-1–C-5 designed and validated (prototype W1–W5; Claude and Codex billing probes) | N/A | N/A | Contract Draft, shown to the founder; waits for DEC-006 | REQ-001–007, 010; QR-001 | REQ-010 reworded to the validated contract (activity overlap + daily facets, UTC days) |

| SR-003 | Design (contract) | Founder asked 2026-12-06 whether the contract was validated, consistent and clean; Solution Designer's own review | CR-1–CR-8 | Contract Draft (SR-002) | Contract Draft (SR-003), shown to the founder | REQ-001–005, DEC-006 | Rows become the only usage store with migration M-1; redundant and unsourced fields removed |
| SR-004 | Requirements | Founder 2026-12-14 (spend limits), 2026-12-17 (autobyteus-873), 2026-12-19 (autobyteus-880 F-004) | P-20 to P-26 | Draft | Ready for Approval | UC-001 to UC-018, REQ-015 to REQ-029, AC-014 to AC-027, DEC-009 to DEC-019 | Waits for the founder's approval with DEC-006 |

## Revision Entries

### SR-001 — Requirements from the audit and the founder's direction

- Trigger: Task autobyteus-687 and its dispatch comment; the audit report (`audit-report.md`); the founder's answer on 2026-12-01.
- Decisions made within the direction: DEC-001–DEC-005, DEC-007, DEC-008. Needs the founder: DEC-006 (new stored data).
- Approval: Solution Designer within the direction; the founder informed in the contract message.

### SR-002 — Data contract first

- Contract: `design-spec.md` § Data Contract (C-1 new table per run per runtime model; C-2 billing on daily facets; C-3 `billing` on observations; C-4 summary with `runtime_models[]` and true overall figures, cost/pricing top-level fields removed; C-5 Statistics).
- Validation: prototype test W1–W5 pass; Claude SDK `apiKeySource` and Codex `account/read` measured.
- Requirement change from validation: REQ-010 / AC-009 reworded (a per-run per-day store was rejected; Run details uses activity overlap with lifetime figures labelled; per-model period usage from facets; UTC days). Within the direction; reported to the founder.
- Next: the founder's answer on DEC-006, then the rest of the design.

### SR-003 — Contract self-review

- Trigger: the founder, 2026-12-06: "have you validated the data contract yourself? consistent and clean?"
- Findings CR-1–CR-8 (`data-contract.md` § Self-Review): usage stored twice (record and rows); two derivable token fields; an unread field; a row flag without a stored source; a count the rows could not compute; per-currency lists without a second currency; a run count too coarse for its text; a key the web would rebuild.
- Changes: rows are the only store of usage; M-1 copies existing totals into one before row per run and drops the record's usage columns; fields trimmed. Prototype revised and rerun (5/5 pass).
- Approval impact: DEC-006 now asks for M-1 (a change to stored token data, backup first).

### SR-004 - Spend limits, native refusals and failed turns, F-004

- Trigger: the three scope additions above.
- Changes: requirements restructured by use case (BEH-* and SCN-* replaced by UC-*; REQ-001 to 014 and AC-001 to 013 keep their IDs); REQ-015 to 029 and AC-014 to 027 added. DEC-009 to DEC-014 had been written into the Requirements table by mistake on 2026-12-14; they are in Decisions now.
- F-004 decisions: read again after a reconnect (DEC-016); the compaction note stays live only, with a label that stays true after a reload (DEC-017).
- Approval impact: the founder approves UC-007 to UC-018 and DEC-006 together. The data contract is extended after that.
- Addition, 2026-12-19 (PM, nonblocking): cleanup item R-5 from autobyteus-880 F-002 (dead display-entries function), under REQ-014. No behavior or approval impact.
