# Handoff Summary

## Summary Meta

- Ticket: `test-maintenance-546` (Project Task `autobyteus-546`, with the merged items of 573, 613, 625, 643, 442, 465 and 637; requested by `/project_task_manager`, 2026-11-30). **This is Round A of three** (DEC-001); Rounds B (REQ-009, REQ-015) and C (REQ-010..014) are separate deliveries on their own branches.
- Date: `2026-11-30`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct low-risk (no architecture review, no code review); test-code review `Not Required` (API/E2E changed no durable test).
- Current Status: `Blocked at the integrated-state rerun; routed to the implementation engineer (Local Fix)`. This summary is the draft for the final delivery; its Verification and Release lines are written for the state after the fix and are updated then.
- Branch: `codex/test-maintenance-546`, base `origin/personal` `0fdf69b620` at bootstrap; integrated once with `origin/personal` `a6fbab07eb` (autobyteus-674: the person's own picture; merge `2da617c87d`, no conflict).
- Delivery rounds: `DR-001` (Blocked, routed) in `delivery-revision-record.md`; `DR-002` follows when the fix returns.

## Delivery Summary

- Delivered scope (Round A, REQ-001..008; **no product source changed**): tests, probes, fixtures, the iOS icon set and `TESTING.md`.
  - **Two new failures were test drift, not product defects.**
    - A1, `request-origin-and-phone-routes` 403: the run inherited the shell's `AUTOBYTEUS_SERVER_HOST` (the live app's, with 28 other `AUTOBYTEUS_*` variables), and dotenv never overrides a variable the process already has. The suite now removes the four settings it writes to its `.env` and restores them, so it passes from the agent shell too.
    - A2, open-task-tree OT-1: since the Org-units migration an Org's direct agent is the delegating run, so the test expects the delegating run per kind.
  - **Derived data and load (A3, A4, A6):** suites that fingerprint `memory/` leave `memory/episodic/` out (new TESTING.md rule); the file-watcher waits throw the shared timeout label; the two `chmod` cases skip for uid 0 with a reason; `studio-server-http-contract` asserts 403 outside a container and 200 inside one (NA-3, NA-4).
  - **Fixtures and assets (A7, A8):** the four iPad @1x icon slots are removed (iOS 17 has none; 14 slots remain); `agy-tps-cli.mjs` lists the eight registry names.
  - **Startup migration files (A10):** eight of the 12 use the faithful upgrade ledger; four record why an empty or hand-made ledger models their release; all 12 pass (30 tests).
  - **Restart reminder (A9):** RR-10 expects each reminder right after its input; RR-11 stays skipped (it needs a pre-526 build).
  - **Phone probe case IDs (A11):** new cases take `MSP-<ticket>-<n>`; the duplicate guard moved to `mobile-shell-case-ids.mjs` with a spec; TESTING.md has the rule.
  - **Browser probes (A12..A15):** the default-collapse probe passes 7/7; the large-hub probe passes all but L-010; the file-preview probe loads its fixture, answers the Org's tree rows and leaves no instance after a forced stop; SIR-002, IP-03, RSW-01 and WEB-002 pass.
- Already fixed and dropped (REQ-001): nine items verified as fixed, recorded in `investigation-notes.md` with `evidence/SD-verify/`.
- Docs synced (`docs-sync-report.md`): `TESTING.md` (three rules, updated by the ticket, checked against the code by delivery); no other doc needed a change.
- Durable coverage: the case-ID guard spec (4 tests); the changed suites themselves.

## Delivery's round

- **DR-001** found the base 9 commits ahead (autobyteus-674), merged it, and reran by impact: both typechecks, a server rebuild, the case-ID guard spec, four server E2E suites that boot a whole server, and the large-hub probe on the merged build (details in `release-deployment-report.md`). It then read the evidence, synced the docs (no change needed), and finalized.

## Verification Summary

- Verified from evidence by delivery for AC-001..AC-005, AC-007 and AC-008. **AC-006 is not proven on the integrated state**: after merging autobyteus-674, the WEB-002 probe (`github-skill-sources-probe.mjs`) fails its WEB-CHAT-A case in 2 of 4 runs (pre-merge: 0 of 6; with a settle wait: 0 of 6): a race in the probe between its model-menu click and the runtimes' catalogs loading (`release-deployment-report.md`, Escalation / Reroute). Nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95.0 % (API/E2E; the 95 % default target is met; no category below 90 %; the lowest, user-surface 92 %, was limited by probes reused from the implementation's runs. Delivery reran the large-hub probe on the merged build; see the report).
- **Known failures that are by design (SR-003), not gaps:**
  - large-hub **L-010** (a product defect: a cold open of a delegated Team copy's member loads its conversation twice; Round C, REQ-014, finds the cause and fixes it);
  - file-preview **N-001..N-009** (the probe's journey must open the copy as its own Team run since autobyteus-461; Round B, REQ-015, rebuilds it).
  - Both are manual probes (not part of a pipeline); on the merged `personal` they still fail until Rounds C and B land.
- Key evidence opened by delivery (details in `release-deployment-report.md`):
  - AC-002, AC-003, AC-007: `API-01-server/e2e.log`: 20 files, `Tests 59 passed | 4 skipped (63)`; request-origin 11, OT 3, containment 2; all 15 startup-migration files pass.
  - AC-004: `unit-integration.log`: 6 files, 75 tests; request-origin 11/11 from a shell that carries 29 `AUTOBYTEUS_*` variables.
  - AC-005: `API-03-ios-icons.log`: "all 14 slots match the logo", "iOS release contract checks passed.", actool warnings/errors `0`.
  - AC-006: `IMP-A12-large-hub-probe.log` (all but L-010), `IMP-A13-file-preview-probe.log` (`running after: []`), `IMP-A14-sir-002.log` (run 4: Pass), `IMP-A15-browser-probes.log` (Pass).
  - AC-008: `API-02-case-ids.log`: 4/4; and rerun by delivery on the merged tree: 4/4.

## Residual Risks For The User

- **L-010 and N-001..N-009 still fail** on `personal` after this round (above). They are owned by Rounds C and B.
- **Not exercised:** the uid-0 skips (no root run), RR-11 (needs a pre-526 build) and the large-hub probe at 50 Teams (12 Teams were used).
- **`token-meter-tps-transport.e2e` still fails** at its browser step "Agent stream did not connect", with the old and the new fixture alike (`follow-ups.md` FU-001): not caused by this round, not diagnosed.
- **None of this blocks a release:** this round changes no product code and nothing the apps ship, except that the iOS app's icon catalog lost four iPad slots that iOS 17 never uses (the icon checks pass on the remaining 14).

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent by delivery; none urgent):

- **FU-001:** the TPS browser probe's stream does not connect (first suspect: no node-access launch credential).
- **FU-002:** the comment on `runsInContainer()` says it "decides only the loopback hint, never a request"; NA-4 makes it decide admission.
- **FU-003:** `task-closure-tree-probe.mjs` reads an Agent run's old `collaboration/` path.
- **FU-004:** the delegated Team copy's double load (REQ-014; Round C owns it, so the Solution Designer need not send it).

## Release

- No release: no release was asked for and `RELEASE.md` makes none the default; API/E2E's handoff says "release only on the founder's word". No `release-notes.md`: this round changes no behavior a user can see, so there is nothing to announce (see the report).
