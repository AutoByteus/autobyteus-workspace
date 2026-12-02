# Architecture Review Revision Record — application-configuration-follow-ups (autobyteus-39)

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Round A design (item 1), Medium / High | SR-001, SR-002 | N/A | Pass | None |
| ARCH-REV-002 | Round 2 / Round B design (items 2, 3, 4), Medium / High | SR-004 | Pass (Round A) | Fail (Design Impact) | AR-B01 |

## Revision Entries

### ARCH-REV-001 — Round A: application pages isolated from the node

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-review-report.md`
- Review round and trigger: round 1; Solution Designer's Architecture Design Complete for Round A, 2026-12-01, commit `74ab97db13`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A.
- Relevant solution revision IDs: SR-001, SR-002.
- Prior authoritative decision: N/A.
- Current authoritative decision: Pass. Basis confirmed. Classification Medium / High confirmed.
- Baseline established:
  - The admission rule (`null` only on page-route patterns, path for `OPTIONS`) plus the HMAC page token keeps previews, extension pages, other apps and other sites out (REQ-004).
  - The path-based preflight runs no handler.
  - The clean-cut gateway move has no other product caller.
  - MP-001 (bootstrap to a navigated-in document) is Not Reachable: acceptance is once per launch and bound to the launch id.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none.
- Material classification changes: none.
- Recommended recipient: Implementation Engineer; informational pass to the Solution Designer.
- Remaining risks or uncertainty: notes N-1 to N-3 and two suggestions in the report. The Electron and credential-attacher premises are confirmed only by the desktop E2E (escalation trigger).

### ARCH-REV-002 — Round B: standalone configuration command, gone apps' secrets, setup header

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-review-report.md` (now Round B; Round A's result is ARCH-REV-001 above and in git history)
- Review round and trigger: round 2; Solution Designer's Architecture Design Complete for Round B, 2026-12-02, commit `f61bfe2151`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A.
- Relevant solution revision IDs: SR-004.
- Prior authoritative decision: Pass (ARCH-REV-001, Round A, delivered).
- Current authoritative decision: Fail, `Design Impact`. Basis confirmed. Classification Medium / High confirmed.
- What was established:
  - Item 3's gone-versus-invalid rule is sound: diagnostics carry the folder-derived id, and removal now reaches invalid apps. Rollback never cleans up.
  - Item 4 is sound.
  - The second-writer handling is sound: no caches, per-call reads, and a clear error on contention.
  - The command's secret handling is sound.
  - The `openStandaloneDataDir` extraction is not: `appConfig.initialize()` needs `AUTOBYTEUS_SERVER_HOST`, which the design leaves in the host, and two host-only steps are interleaved in the shared sequence (AR-B01).
  - MP-B01 and MP-B02 are recorded as approved behavior or out of scope.

#### Prior Finding Resolution

None (no prior Round B findings; Round A had none).

- New or remaining finding IDs: AR-B01 (Medium, blocking).
- Material classification changes: none.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: notes N-B1 and N-B2; vault-source agreement between the shell and the host; FU-007.
