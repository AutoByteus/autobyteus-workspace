# Handoff — application-configuration-follow-ups (autobyteus-39), Round B, revised for ARCH-REV-005 (SR-008)

- Classification: `Architecture Design Complete`. `task_size: Medium`, `architectural_risk: High`.
- Route (handoff rules): independent architecture review → `/architecture_reviewer`
- Package identifier: `application-configuration-follow-ups`
- Project Task: `autobyteus-39` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`). Requested by `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) for Ryan.
- Current solution revision: `SR-008`, revised for ARCH-REV-005. Earlier: SR-007 (delivery DR-002), SR-006 (ARCH-REV-004 Pass), SR-005, SR-004.
- Worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups` / `codex/application-configuration-follow-ups`
- Base: `origin/personal` @ `fb5ee68322` (Round A merged as `14776d702b`). Finalization target: `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups`

## Original request

The five follow-ups of autobyteus-37. Item 1 (app page isolation) was delivered in Round A (DR-001, verified, SR-003).

## This round: items 2, 3, 4

REQ-008…REQ-010 with AC-009…AC-013. REQ-011 / AC-014 closes item 5 by decision (FU-006), so nothing is built for it.

- Approval:
  - REQ-008: within the direction (SR-001), refined in SR-004.
  - REQ-009…REQ-011: decided by the Solution Designer under Ryan's explicit delegation (2026-12-01: "you decide because you are the solution engineer").
- Decisions: DEC-005 (A), DEC-006 (proposed texts), DEC-007 (none built).

## Design in short

- **Item 2.** The new devkit command `autobyteus-app config list|set|set-secret|clear [--dev|--data-dir|--package-root]` calls a new server export, `openStandaloneApplicationConfiguration`. That export opens the data dir with the host's own steps, shared as two named parts (`loadStandaloneDataDirConfig`, `migrateStandaloneDatabase`; SR-005), and uses the existing `ApplicationConfigurationService`.
  - Secret values come from a hidden prompt or from stdin, never from argv or output.
  - Standalone target paths get one devkit owner.
- **Item 3.** The transition plan gains `goneApplicationIds`: old valid and old invalid apps that are neither valid nor invalid in the staged candidate. After every successful commit (reload, single-app reload, removal), the secrets of gone apps are removed. `removeSecretsOfRemovedApplications` is renamed to `removeSecretsOfGoneApplications`.
- **Item 4.** The header variant (slots / settings / both) is computed after load, with en and zh-CN texts.

## Review focus

- The gone-versus-invalid rule, including package removal reaching invalid apps, and the rollback case.
- A second process writing a running host's data dir (SQLite, vault bootstrap on an existing vault).
- Secret input and output handling in the command.
- Re-review scope (as ARCH-REV-002 asked): AR-B01 and the sections it touches:
  - the `standalone-data-dir.ts` ownership entry (the parts, the server-host value, the host's unchanged order, the steps the command skips);
  - Change Sequence step 1;
  - DS-B1.
- Non-blocking notes also applied:
  - N-B1: the plan input reaches both commits, and both rollback shapes are tested.
  - N-B2: the busy line.
  - The vault README note.
  - MP-B01/MP-B02: module doc lines.

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (the Round B part follows the Round A part), `follow-ups.md`
- Round A's review documents are in the folder as history: `design-review-report.md`, `architecture-review-revision-record.md`.

## Open items

None. Follow-ups FU-001…FU-007 are sent when the ticket leaves the team.

## Next expected action

Architecture review of Round B.

## SR-006 revision (current)

- Trigger: CRR-006. CR-006 is a Design Impact (busy answers under load); CR-005 is a Local Fix that went to `/implementation_engineer`, to be folded into the same round.
- Review scope requested: the design spec section "Round B revision SR-006", plus REQ-010/AC-013 and AC-009 in the requirements doc.
  - A 5 s busy timeout through one owner, `openApplicationDatabase`, at the 16 `node:sqlite` open sites of application storage (F-31).
  - WAL is out of scope; persisted data `Not Affected`.
  - Setup page card pill and entry gate follow the setup kind (DEC-009).
- Evidence: `evidence/SD-03-sqlite-busy-timeout-probe.log`, `evidence/SD-04-prisma-busy-probe.log`, API/E2E's `evidence/B-11-config-under-write-load.log`.

## SR-007 revision (current)

- Trigger: delivery DR-002 Blocked, a Design Impact at the base integration: the base's devkit (autobyteus-45) no longer imports the server, and Round B's `config` did.
- Review scope requested:
  - the design spec section "Round B revision SR-007";
  - REQ-008/AC-009 and AC-010 in the requirements doc;
  - investigation notes F-33…F-39.
- Key points:
  - a third engine operation `configure`, and a third frozen export `configureStandaloneApplication` (added to DESIGN.md rule 9's third exception);
  - a capability check instead of a version floor;
  - the secret only over IPC;
  - stdout routing;
  - real-engine tests through a server-folder engine.
- Base for implementation: `origin/personal` @ `76049d5fe1`, merged with delivery's rerun plan (`release-deployment-report.md`, Round B section).

## SR-008 revision (current)

- Re-review scope, as ARCH-REV-005 asked: AR-B03, AR-B04 and the sections they touch. That is the design spec section "Round B revision SR-008", with the rule 9 text in it, and AC-009.
- AR-B03: the entry owns dedicated minimal shapes (open words; the manifest declarations are not frozen), with a reader rule, an engine rule for unknown actions, two examples, and the normative text in `applications.md`.
- AR-B04: the announcement goes to stderr for `configure`.
- The suggestion is taken: `canConfigure` in the `engine` event, so a secret is never prompted for when it would be refused.
