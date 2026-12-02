# Architecture Review Revision Record — application-configuration-follow-ups (autobyteus-39)

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Round A design (item 1), Medium / High | SR-001, SR-002 | N/A | Pass | None |
| ARCH-REV-002 | Round 2 / Round B design (items 2, 3, 4), Medium / High | SR-004 | Pass (Round A) | Fail (Design Impact) | AR-B01 |
| ARCH-REV-003 | Round 3 / SR-005 revision of Round B | SR-004, SR-005 | Fail | Pass | AR-B01 (resolved) |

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

### ARCH-REV-003 — Round B re-review (SR-005)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-review-report.md`
- Review round and trigger: round 3; SR-005, commit `2c63511b9c`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; AR-B01, N-B1, N-B2, MP-B01, MP-B02.
- Relevant solution revision IDs: SR-004, SR-005.
- Prior authoritative decision: Fail (ARCH-REV-002).
- Current authoritative decision: Pass. Medium / High confirmed.
- What changed: the data-dir extraction became two named parts plus the close. Each root calls them in its own stated order. The host's order is unchanged (verified at l.120-196). The command's server host value comes from the host's resolver.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-B01 | Open (blocking) | Resolved | SR-005 Ownership Map (`standalone-data-dir.ts`), DS-B1, Change Sequence step 1; design case 37 | Part 1 = materializer + `AppConfig` (l.124-126); Part 2 = migrations + vault source (l.133-142). The host-only steps keep their positions. `resolveStandaloneApplicationHostConfig` is pure and defaults to `127.0.0.1:43124` (`standalone-application-host-config.ts` l.52-81), so `initializeBaseUrl` passes in the command. Each skipped step has a reason. |
| N-B1, N-B2 (notes) | Open | Applied | SR-005 Ownership Map, Data Contract, Change Sequence | Both commits receive `oldInvalidApplicationIds`, and the restoring commit's plan is unused. Both rollback shapes are tested. The busy line is value-free. |

- New or remaining finding IDs: none. New implementation note N-B3 (`AppConfig` console lines go to stdout; route them to stderr in the command).
- Material classification changes: none.
- Recommended recipient: Implementation Engineer; informational pass to the Solution Designer.
- Remaining risks or uncertainty: FU-007; vault-source agreement documented in the README.
