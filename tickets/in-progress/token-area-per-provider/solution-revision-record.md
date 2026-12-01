# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Audit (P-01–P-19) put to the founder; his direction "Reflect the real fact … each runtime has their own token money … design the data contract first" | N/A | N/A | Approved (Solution Designer within the direction, user informed); DEC-006 needs the founder | BEH-001–009, REQ-001–014, AC-001–013, DEC-001–008 | Requirements basis |
| SR-002 | Design (contract) | Data contract C-1–C-5 designed and validated (prototype W1–W5; Claude and Codex billing probes) | N/A | N/A | Contract Draft, shown to the founder; waits for DEC-006 | REQ-001–007, 010; QR-001 | REQ-010 reworded to the validated contract (activity overlap + daily facets, UTC days) |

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
