# Architecture Review Revision Record — autobyteus-792 Part B

### ARCH-REV-001: Round 1, SR-009

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md`
- Review round and trigger: round 1. Architecture Design Complete, SR-009 @ `6c32603c17`, Large / High. SR-010 @ `ea9993eb98` (DEC-015, the Windows app without `resources/server`) arrived during the review, and the package was reviewed cumulatively at `ea9993eb98`.
- Triggering role, report path and finding IDs: Solution Designer, `handoff-design-round-1.md`
- Relevant solution revision IDs: SR-010, SR-009 (SR-008 shape B)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed in the review result: first review.

#### Prior Finding Resolution

N/A (first round).

- New finding IDs:
  - AR-001 (High, the embedded window's same-computer flows);
  - AR-002 (High, the engine install at first start);
  - AR-003 (High, the stop through `wsl.exe`);
  - AR-004 (High, the starter's update and socket preconditions);
  - AR-005 (Medium, the desktop ↔ renderer messages);
  - AR-006 (Medium, the 2 GiB release asset limit);
  - AR-007 (Medium, `/.dockerenv` and the image ENV in the archive);
  - AR-008 (Medium, the `electron/server ↔ electron/server/wsl` pair);
  - AR-009 (Medium, DS-B3's driver and order);
  - AR-010 (Low, stale text; also the DEC-015 row placed outside the table);
  - AR-011 (Medium, SR-010's reader inventory: the base start sequence, `AppDataService`, the dispatch branch and `npm-before.mjs` are missing, and the workflow lines cited belong to Linux ARM64);
  - AR-012 (Medium, where the devkit's Windows refusal appears).
- Material classification changes: none (Large / High confirmed)
- Score: 8.6 overall. Category 1 = 7, 2 = 8, 3 = 7, 6 = 8, 10 = 8, 11 = 7; the rest are 10.
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty:
  - MP-1 (`/.dockerenv` in the export) was not verified on the founder's PC.
  - The drvfs namespace without systemd has a decided fallback.
  - AC-B2 needs an evidence decision.

### ARCH-REV-002: Round 2, SR-011

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 2: SR-011 Resolution Review")
- Review round and trigger: round 2. SR-011 @ `2500a020fe`, re-review after ARCH-REV-001. It adds DEC-016…DEC-018, UC-B10/UC-B11, REQ-B12/REQ-B13 and AC-B13/AC-B14.
- Relevant solution revision IDs: SR-011
- Prior authoritative decision: Fail (ARCH-REV-001, 8.6)
- Current authoritative decision: Fail
- What changed in the review result:
  - all twelve round-1 findings are resolved, each checked against the code and P-25…P-29;
  - DS-B11's additive core change checked: only `DesktopStream` reads `DesktopTarget`'s fields;
  - one new High finding, AR-013 (phone and remote access to the node from the LAN), which round 1 missed;
  - one new Low finding, AR-014.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-001 | Resolved | B.9 consumer table checked against my search; DEC-017 and DEC-018 |
| AR-002 | Resolved | DS-B10; `notAvailableReason` exists |
| AR-003 | Resolved | DS-B5; P-27 and P-28 |
| AR-004 | Resolved | DS-B2 prepare step; P-26 |
| AR-005 | Resolved | C-W5 |
| AR-006 | Resolved | C-W1 parts |
| AR-007 | Resolved | C-W1 export and environment; P-25 |
| AR-008 | Resolved | `electron/windows/` with one direction; B.10 edges |
| AR-009 | Resolved | DS-B3 |
| AR-010 | Resolved | requirements and design texts |
| AR-011 | Resolved | `NativeServerManager`, B.11 inventory |
| AR-012 | Resolved | B.11 devkit rule |

- New finding IDs:
  - AR-013 (High, Requirement Gap: phone access and pairing from the LAN do not reach a node in WSL);
  - AR-014 (Low: the supervisord path; `stores/sharedFoldersStore.ts` as the branching owner).
- Score change: 8.6 → 9.7. Category 1 = 7 (AR-013); category 11 = 9.5 (AR-014); every other category 10.
- Recommended recipient: Solution Designer (for the founder's decision on AR-013)
- Remaining risks or uncertainty: implementation notes 1–4 in the report (the stop timeout, where the start rule sits, the tar member name and the archive check, the picker's refusal shape).
