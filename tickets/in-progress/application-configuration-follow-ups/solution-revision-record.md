# Solution Revision Record — application-configuration-follow-ups (autobyteus-39)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-39) | N/A | N/A | Approved (REQ-001…REQ-008); Ready for Approval (REQ-009…REQ-011) | BEH-001…BEH-008; REQ-001…REQ-011 | Round A (item 1) proceeds to design; items 3–5 wait for Ryan |
| SR-002 | Mixed | Round A architecture design; probe SD-02 | F-17…F-22 | Approved requirements, no design | Approved requirements (REQ-001 refined); design Ready | BEH-001…BEH-004; REQ-001…REQ-007 | Design complete; Medium / High |
| SR-003 | Evidence | Round A Delivery Completed (DR-001); delivery's AC-006 question | API-25, FU-002 | Round A in delivery | Round A delivered and verified; AC-006 wording clarified | REQ-006 / AC-006 | Round A done; Rounds B/C open |
| SR-004 | Mixed | Ryan delegated DEC-005…DEC-007 to the Solution Designer; Round B design | F-23…F-27 | REQ-009…REQ-011 Ready for Approval | Approved (REQ-001…REQ-011); Round B design Ready | BEH-005…BEH-008; REQ-008…REQ-011; AC-009…AC-014 | Round B Medium / High; no Round C |
| SR-005 | Design | ARCH-REV-002 Fail (Design Impact) | AR-B01; N-B1, N-B2, MP-B01, MP-B02 | Round B design Ready (reviewed Fail) | Round B design Ready (revised) | BEH-005, BEH-006; REQ-008, REQ-009; AC-009, AC-012 | Data-dir steps split into named parts; host order unchanged |
| SR-006 | Mixed | CRR-006 (API-REV-002 Fail) CR-006 Design Impact; API/E2E FU-008 | CR-006; F-28…F-32 | Round B in validation (Fail) | Round B design Ready (revised); REQ-010 widened | BEH-005, BEH-007; REQ-008, REQ-010; AC-009, AC-013 | Bounded 5 s wait on application databases (host and command); setup page card and gate follow the kind |
| SR-007 | Mixed | Delivery DR-002 Blocked (Design Impact): base devkit engine boundary | F-33…F-39 | Round B validated (API-REV-005 Pass, CRR-011 Pass), blocked at base integration | Round B design Ready (revised); REQ-008/AC-009, AC-010 refined | BEH-005, BEH-006; REQ-008, REQ-009; AC-009, AC-010 | `config` through a third engine operation and frozen export; capability check; merge items |
| SR-008 | Design | ARCH-REV-005 Fail (Design Impact) | AR-B03, AR-B04; residual note on F-29 | SR-007 design (reviewed Fail) | Round B design Ready (revised); AC-009 refined | BEH-005; REQ-008; AC-009 | Dedicated minimal frozen shapes with open words and a reader rule; capability before the prompt; announcement to stderr |

## Revision Entries

### SR-001 — Requirements baseline for the five follow-ups

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Project Task autobyteus-39 from `/project_task_manager`, merging FU-001…FU-005 of autobyteus-37 at Ryan's request
- Scenario-basis or scenario-validity changes: N/A (first baseline). SCN-002 and SCN-004 are `Supported Explicit Edge Scenario` on the Task's security direction.
- Why this baseline was recorded: item 1 is urgent and its requirements are complete within the direction; items 3–5 need Ryan.
- Canonical sections: all of `requirements-doc.md` and `investigation-notes.md` (new)
- Supplemental artifacts added: `probes/sandbox-origin-probe.mjs`, `evidence/SD-01-sandbox-origin-probe.log`
- Product design evidence: N/A
- Intended behavior changed: N/A (first baseline)
- Approval impact: REQ-001…REQ-008 approved by the Solution Designer within the direction, with the user informed (message to Ryan, 2026-12-01). REQ-009…REQ-011 `Needs user` (DEC-005, DEC-006, DEC-007).
- Behavior-defining supplement versions: none
- Affected design/review basis: N/A
- Post-design classification: N/A
- Applied handoff-rule outcome: N/A
- Downstream impact: Round A design next
- Remaining gaps: DEC-005, DEC-006, DEC-007
- Next action: Round A architecture design (item 1). Ask Ryan for DEC-005…DEC-007.

### SR-002 — Round A design: application pages isolated from the node

- Phase and classification: Mixed. Evidence clarification (REQ-001 refined) and the initial Round A design.
- Trigger: architecture investigation for item 1; probe SD-02 showed that maintained apps need `allow-forms` and `allow-modals`.
- Scenario changes: none
- Canonical sections changed:
  - `requirements-doc.md`: REQ-001 wording, supplemental artifacts.
  - `investigation-notes.md`: F-17…F-22, supplement inventory.
  - `design-spec.md`: new.
- Supplements added: `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-02-sandbox-flags-probe.log`
- Intended behavior changed: slightly. REQ-001 now allows form submission handlers and dialogs inside the sandbox, which keeps existing apps working (REQ-005). The isolation from the node (REQ-002…REQ-004) is unchanged.
- Approval impact: within the direction. Approved by the Solution Designer, with the user informed in the Round A message.
- Design: `design-spec.md` (Round A). `task_size: Medium`, `architectural_risk: High` (security boundary, every app's route families, host↔page contract).
- Applied handoff-rule outcome: see `handoff.md`
- Downstream impact: architecture review of Round A.
- Remaining gaps: DEC-005, DEC-006, DEC-007 (Ryan) for Rounds B/C.
- Next action: hand Round A to architecture review.
- Review result (recorded 2026-12-01): ARCH-REV-001 `Pass` (`design-review-report.md`), classification confirmed Medium / High; the reviewer routed the package to `/implementation_engineer`. N-1 wording in the design spec's Task Design Health corrected (factual; no design change). N-2 (docs `remote_access.md`, `application_backend_api_gateway.md`) and the optional suggestions went to implementation with the report.

### SR-003 — Round A delivered; AC-006 wording

- Phase and classification: Evidence clarification (`Refinement`). Intended behavior unchanged.
- Trigger: `/delivery_engineer` Delivery Completed DR-001 for Round A (2026-12-01), which asked whether to reword AC-006 or take FU-002 first.
- Receipt verification (Solution Designer, 2026-12-01, read-only):
  - `origin/personal` = `fb5ee68322`. Merge `14776d702b` (parents `ccf47662c3`, `6e0b74f815`) has a tree identical to the ticket branch.
  - Reviews: ARCH-REV-001 Pass, CRR-002 Pass, API-REV-001 Pass at 95%, CRR-003 Pass.
  - AC-001…AC-005, AC-007 and AC-008 proven (`api-e2e-execution-coverage-report.md` rows API-10/10m/11/20…24/26).
  - Real Electron run: both escalation triggers hold.
  - Maintained apps work (API-22). Mutation controls fail as they should (API-10m1/m2).
  - No release (RELEASE.md default). The ticket folder stays in `tickets/in-progress` for Rounds B/C.
  - Scenario IDs renumbered to NAS-56…NAS-59 by delivery; earlier documents keep NAS-47…NAS-50 as history.
- AC-006 decision (Solution Designer, within the direction): reworded to the calls the devkit makes, which API-25 proves unchanged with the owner credential. The devkit's missing credential fails on the base too. It is not caused by this change and is not needed by any Round A criterion, so it stays a follow-up (FU-002) and is not taken first.
- Approval impact: none. REQ-006 and its intent are unchanged.
- Open:
  - The user's checkout `/home/autobyteus/workspace/autobyteus-workspace` was not fast-forwarded because of a stale 0-byte `.git/index.lock` (2026-11-21). Removing it needs Ryan's approval.
  - Follow-ups FU-001…FU-005 are not sent yet; they go when the ticket leaves the team.
  - DEC-005…DEC-007 are with Ryan.
- Next action: Round B (REQ-008, plus REQ-009/REQ-010 once Ryan decides).

### SR-004 — Ryan's delegation; Round B requirements and design

- Phase and classification: Mixed (`Refinement`: requirements decided; design for Round B).
- Trigger: Ryan, 2026-12-01, in this conversation: "you decide because you are the solution engineer". This answers the open decisions DEC-005, DEC-006 and DEC-007 by delegating them.
- Decisions taken under the delegation, all as previously recommended to Ryan:
  - DEC-005 (A): remove the secrets of really-gone applications on reload; invalid apps keep theirs; package removal includes apps invalid at the time.
  - DEC-006: the proposed header texts.
  - DEC-007: build none of the three extensions; FU-006 records them.
- Also under the delegation:
  - The stale `.git/index.lock` in the user's checkout was removed (nothing held it: no git process, no open file descriptor).
  - The checkout was fast-forwarded to `origin/personal` @ `fb5ee68322`, as the delivery engineer's DR-001 asked.
- Requirements changed:
  - REQ-008 refined (command shape, `--dev`, running or stopped host).
  - REQ-009…REQ-011 written.
  - AC-009 refined; AC-010…AC-014 added.
  - DEC-008: no Round C.
- Follow-ups added: FU-006 (item 5 extensions), FU-007 (drops while the server is stopped).
- Investigation: F-23…F-27.
- Design: `design-spec.md` Round B. `task_size: Medium`, `architectural_risk: High` (deletes persisted secrets; a second writer process handling secret input).
- Approval impact: REQ-009…REQ-011 approved under Ryan's delegation. Round A's approvals and reviews are unaffected (they covered REQ-001…REQ-007).
- Downstream: architecture review of Round B.
- Remaining gaps: none.

### SR-005 — Round B design revised for ARCH-REV-002

- Phase and classification: Design (`Design Impact`).
- Trigger: `/architecture_reviewer` ARCH-REV-002 Fail, AR-B01 (Medium, blocking), with notes N-B1, N-B2, MP-B01, MP-B02 and a vault note. Report: `design-review-report.md`.
- Verified (read):
  - `app-config.ts` l.247-258 refuses to start without `AUTOBYTEUS_SERVER_HOST`.
  - `app-config.ts` l.480-485 reads settings from `process.env`, then the data dir's `.env`.
  - `start-standalone-application-host.ts` l.120-196 puts the logging bootstrap between app config and migrations, and the token-usage check between Prisma and the vault.
- Design changes:
  - `standalone-data-dir.ts` now holds two named parts (`loadStandaloneDataDirConfig`, `migrateStandaloneDatabase`) and `closeStandaloneDataDir`. Each root calls them in its own order. The host's order is written out and unchanged.
  - The command's `AUTOBYTEUS_SERVER_HOST` comes from the host's own config resolver (the host default URL), and nothing reads it.
  - The steps the command skips are listed with their reasons.
  - DS-B1 and Change Sequence step 1 updated.
  - N-B1: `oldInvalidApplicationIds` passes through `commitAndRecover`, and both rollback shapes are tested.
  - N-B2: the busy line.
  - The vault note and the MP-B01/MP-B02 doc lines are added.
- Design case added: `docs/design-cases.md` Case 37.
- Intended behavior changed: No. Approval impact: none.
- Classification: unchanged, Medium / High.
- Downstream: re-review of AR-B01 and the touched sections.
- Review result (recorded 2026-12-01): ARCH-REV-003 `Pass` (`design-review-report.md`); classification confirmed Medium / High. The reviewer routed the package to `/implementation_engineer` with N-B3 (route AppConfig's console.info to stderr; the design spec's Ownership Map already states it). No design change.

### SR-006 — Bounded wait on application databases (CR-006); setup page wording widened (DEC-009)

- Phase and classification: Mixed. `Design Impact` (CR-006) plus a requirement refinement under Ryan's delegation (DEC-009).
- Trigger: `/code_reviewer` CRR-006, the failure-origin review of API-REV-002 `Fail`:
  - CR-006, Design Impact: the design's escalation trigger fired, with 5.5% busy answers under agent write load (B-11).
  - CR-005, Local Fix, went to implementation (hidden-prompt control keys).
  - API/E2E's FU-008 (card pill and entry gate wording) was left to me.
- Investigation, measured in this round:
  - SD-03: a 5 s `node:sqlite` busy timeout on both sides removes every refusal, with waits up to 0.34 s.
  - SD-04: Prisma already waits 5 s, so the vault and operational database are covered and the cause is the `node:sqlite` stores.
  - F-31 lists the 16 open sites.
- Decisions:
  - CR-006: a bounded wait (5 s, matching Prisma) through one owner, `openApplicationDatabase`, used by host and command. WAL is out of scope. Persisted data `Not Affected`.
  - DEC-009: the setup page's card pill and entry gate follow the setup kind (REQ-010 and AC-013 widened), under Ryan's delegation of item 4's wording.
- Requirements changed: REQ-010 and AC-013 (widened); AC-009 (load condition named). REQ-008 unchanged.
- Approval impact: within Ryan's delegation; the user is informed in this conversation.
- Design: `design-spec.md`, section "Round B revision SR-006". Classification unchanged, Medium / High (a shared storage behavior change across application stores, and a host event-loop wait bounded at 5 s).
- Downstream: architecture review of the SR-006 section (High risk), then implementation together with CR-005, source review, and an API/E2E rerun including B-11.
- Follow-ups: FU-008 is resolved into scope (row kept with a note). FU-009 stays a follow-up.
- Review result (recorded 2026-12-03): ARCH-REV-004 `Pass`, classification confirmed Medium / High. The reviewer routed the package to `/implementation_engineer` with AR-B02 (Low: document the minimum Node version, at least 22.16, for `node:sqlite`'s `timeout`; F-29 named the builder image rather than the operator's Node, so the gap is documentation and needs no design round), N-B3 and N-B4 (a guard test against new bare `DatabaseSync` opens). MP-B03 (a nested same-file write would wait out the bound) is Not Reachable. No design change.
- Urgent follow-ups (team rule updated 2026-12-02): FU-005 and FU-009 describe tests that also fail on the base. They were re-marked urgent and sent to `/project_task_manager` at once (2026-12-03).

### SR-007 — `config` through the devkit's engine boundary (DR-002)

- Phase and classification: Mixed. A `Design Impact` from the base integration, plus requirement refinements under Ryan's delegation.
- Trigger: `/delivery_engineer` DR-002 Blocked. `origin/personal` @ `76049d5fe1` carries autobyteus-45 (the devkit uses the installed AutoByteus's engine and no longer imports the server). Round B's `config` imported the server, so the merged devkit fails to build. Report: `delivery-base-integration-findings-round-b.md`.
- Investigation: F-33…F-39, read on the base.
- Decisions:
  - **`config` uses a third engine operation, `configure`, and a third export of the frozen engine entry, `configureStandaloneApplication`** (one function, the SDK's change and view shapes, value-free errors), added to DESIGN.md rule 9's third exception under its own growth rule. This is the one permanent part, decided under Ryan's delegation and flagged to him.
  - The floor is a capability check in the runner, not `MINIMUM_AUTOBYTEUS_VERSION`.
  - The child's stdout goes to stderr for `configure`.
  - The secret travels only over IPC.
  - Real-engine tests use a server-folder engine in their own script with its own prepare step.
- Merge items: design case 37 → 39; the stale Part 1 comment; AC-010 extended to the base's `update` kind; five mechanical conflicts.
- Requirements changed: REQ-008 (installation use, refusal, the secret's channel), AC-009 (refusal case), AC-010 (update kind). Approval: within Ryan's delegation; the user is informed.
- Classification: Medium / High, unchanged (a frozen cross-version contract and secret handling across processes).
- Downstream: architecture review of the SR-007 section, then implementation merges the base with delivery's rerun plan, then source review, API/E2E (the real-engine config tests), and delivery DR-003.

### SR-008 — A dedicated, minimal frozen shape for `configure` (ARCH-REV-005)

- Phase and classification: Design (`Design Impact`), with an AC refinement under Ryan's delegation.
- Trigger: `/architecture_reviewer` ARCH-REV-005 Fail.
  - AR-B03 (Medium): the rule 9 text froze the SDK's whole configuration view, with the manifest declarations inside it, closed unions and no reader rule.
  - AR-B04 (Low): the announcement line goes to stdout.
  - A residual note on F-29.
- Confirmed by the review and kept: the one-function operation, the capability check, the secret's path.
- Design changes:
  - Dedicated shapes owned by the frozen entry (a change list, and a result with open words), translated from the internal view by the export.
  - The devkit's reader rule, and the engine's rule for unknown actions.
  - Two examples.
  - The normative text in `autobyteus-server-ts/docs/modules/applications.md`, with rule 9 pointing to it and freezing only those fields.
  - `canConfigure` in the `engine` event, so a secret is never asked for that the engine cannot take.
  - The announcement line goes to stderr for `configure`.
  - F-29's runtime note corrected.
- Requirements: AC-009 refined (refusal before the prompt; unknown words shown as given). Intent is unchanged.
- Classification: Medium / High, unchanged.
- Downstream: re-review of AR-B03, AR-B04 and the touched sections.
- Review result (recorded 2026-12-03): ARCH-REV-006 `Pass` (10.0/10); AR-B03 and AR-B04 resolved; classification confirmed Medium / High. The reviewer routed the package to `/implementation_engineer` with N-B6 (MP-B05 Unclear, not a finding): load the entry early only for `configure`, so `validate`, `start` and `dev` keep rule 9's update message first. No design change.
