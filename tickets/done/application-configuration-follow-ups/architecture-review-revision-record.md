# Architecture Review Revision Record — application-configuration-follow-ups (autobyteus-39)

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Round A design (item 1), Medium / High | SR-001, SR-002 | N/A | Pass | not recorded | None |
| ARCH-REV-002 | Round 2 / Round B design (items 2, 3, 4), Medium / High | SR-004 | Pass (Round A) | Fail (Design Impact) | not recorded | AR-B01 |
| ARCH-REV-003 | Round 3 / SR-005 revision of Round B | SR-004, SR-005 | Fail | Pass | not recorded | AR-B01 (resolved) |
| ARCH-REV-004 | Round 4 / SR-006 revision of Round B (CR-006, DEC-009) | SR-004, SR-005, SR-006 | Pass | Pass | 9.9; category 1 at 9 | AR-B02 (Low) |
| ARCH-REV-005 | Round 5 / SR-007 revision of Round B (DR-002) | SR-004…SR-007 | Pass | Fail (Design Impact) | 9.8; category 2 at 8 | AR-B02 (resolved), AR-B03 (Medium), AR-B04 (Low) |
| ARCH-REV-006 | Round 6 / SR-008 revision of Round B | SR-004…SR-008 | Fail | Pass | 10.0; all categories 10 | AR-B03, AR-B04 (resolved) |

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

### ARCH-REV-004 — Round B revision SR-006: bounded wait on application databases, setup-kind wording

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-review-report.md`
- Review round and trigger: round 4; SR-006, commit `d6d134f625`, after CRR-006 (CR-006 Design Impact, from API-REV-002 F-2) and DEC-009 (from API/E2E FU-008).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; CR-006; DEC-009.
- Relevant solution revision IDs: SR-004, SR-005, SR-006.
- Prior authoritative decision: Pass (ARCH-REV-003).
- Current authoritative decision: Pass. Medium / High confirmed.
- What changed:
  - Checked:
    - all 16 `node:sqlite` open sites (grep at `d6d134f625`);
    - the SD-03, SD-04 and B-11 evidence;
    - the bound shared with Prisma;
    - the WAL exclusion (a Principle 5 transition the measured problem does not need);
    - the DEC-009 flow, where the panel stays the only owner of the setup kind.
  - A same-thread lock probe showed that a nested same-file write would now wait out the full bound. No working path has one (MP-B03 Not Reachable).
  - The new review scorecard was applied for the first time on this ticket.

#### Prior Finding Resolution

None open before this round (ARCH-REV-003 had no open findings). CR-006 is the code reviewer's finding; SR-006 answers it and this round verified that answer.

- New or remaining finding IDs: AR-B02 (Low, category 1: Node ≥ 22.16 for the `timeout` option; F-29 names the builder image, not the runtime).
- Material classification changes: none.
- Score change and the resolved or new findings behind it: first scorecard on this ticket, 9.9 overall. Category 1 is at 9 because of AR-B02 (Low); all others are 10.
- Recommended recipient: Implementation Engineer (with AR-B02, N-B3, N-B4); informational pass to the Solution Designer.
- Remaining risks or uncertainty: a host event-loop wait of up to 5 s on a cross-process lock (stated in the design); FU-007.

### ARCH-REV-005 — Round B revision SR-007: `config` through the devkit's engine boundary

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-review-report.md`
- Review round and trigger: round 5; SR-007, commit `35e4a99d5c`, answering delivery DR-002 (Blocked, Design Impact: TS2307 after autobyteus-45 moved the devkit behind an engine runner).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; DR-002 (`delivery-base-integration-findings-round-b.md`).
- Relevant solution revision IDs: SR-004…SR-007.
- Prior authoritative decision: Pass (ARCH-REV-004).
- Current authoritative decision: Fail, `Design Impact`. Medium / High confirmed.
- What changed:
  - Checked on the base (`76049d5fe1`): rule 9's third exception, the engine protocol, the runner and the controller; on the branch, the SDK view and change types and the devkit formatter.
  - Sound: one engine operation, the capability check in the devkit's own runner, the secret's path (IPC `run` only, after the version check; no echo; value-free errors owned by the export), the stdout routing of the child, and the merge items.
  - Not settled: the proposed rule 9 text freezes the whole SDK view. That includes the embedded manifest declarations (package format, which the same exception keeps a clean cut) and closed unions, with no reader rule for unknown members (AR-B03, MP-B04).
  - The controller's version announcement goes to stdout, contrary to the stdout statement (AR-B04).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-B02 | Open (Low, for implementation) | Resolved | IR-005 (F-29 corrected); SR-007 design l.711 | Node ≥ 22.16 is stated where it applies: a server-folder engine on the developer's Node; an installation brings Node 24 |

- New or remaining finding IDs: AR-B03 (Medium, category 2), AR-B04 (Low, category 2).
- Material classification changes: none.
- Score change and the resolved or new findings behind it: 9.9 → 9.8. Category 1 goes 9 → 10 (AR-B02 resolved). Category 2 goes 10 → 8 (AR-B03 Medium, AR-B04 Low).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: F-29's runtime sentence predates the engine boundary (residual note); the suggestion to report the capability before the secret prompt.

### ARCH-REV-006 — Round B revision SR-008: a dedicated, minimal frozen shape for `configure`

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/design-review-report.md`
- Review round and trigger: round 6; SR-008, commit `85f106dfbc`, answering ARCH-REV-005.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; AR-B03, AR-B04, and the capability suggestion.
- Relevant solution revision IDs: SR-004…SR-008.
- Prior authoritative decision: Fail (ARCH-REV-005).
- Current authoritative decision: Pass. Medium / High confirmed.
- What changed: the export uses its own small shapes with open words. The reader and engine rules are written in a normative doc subsection, and the rule 9 text freezes only those fields. The announcement goes to stderr. The runner reports `canConfigure` before the secret prompt.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-B03 | Open (Medium) | Resolved | SR-008 l.767-829 | Dedicated `StandaloneConfigurationChange` / `StandaloneConfigurationResult`. Open word fields with the current words listed; no `state.kind`. Reader rule and engine rule stated. Two examples, one with an unknown kind, state and member. The normative doc is the owner, and both copies are proved by `test:engine-config`. The rule 9 text freezes only those fields and keeps the declarations a clean cut. |
| AR-B04 | Open (Low) | Resolved | SR-008 l.837-839 | The announcement goes to stderr for `configure`; the base controller's `console.log` at l.190-195 is the line in question. |

- New or remaining finding IDs: none. New implementation note N-B6, keeping the base order for `validate`, `start` and `dev` (MP-B05 Unclear).
- Material classification changes: none.
- Score change and the resolved or new findings behind it: 9.8 → 10.0. Category 2 goes 8 → 10 (AR-B03, AR-B04 resolved).
- Recommended recipient: Implementation Engineer; informational pass to the Solution Designer.
- Remaining risks or uncertainty: N-B6; engine output next to the hidden prompt (cosmetic); `set` typing on an unknown kind (one doc line).
