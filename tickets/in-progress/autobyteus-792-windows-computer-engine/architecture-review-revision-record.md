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
