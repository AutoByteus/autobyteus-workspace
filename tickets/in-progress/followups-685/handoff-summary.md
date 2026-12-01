# Handoff Summary — Round A

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`; requested by `/project_task_manager` for the founder, 2026-12-01: one Task for the small follow-ups of 654, 677 and others). This summary covers **Round A, test code only**. Rounds B (test code and test infrastructure), C and D (web items) are not delivered here; the ticket stays in `tickets/in-progress/` until the last round.
- Date: `2026-12-01`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct (no architecture review, no source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-A1` `Pass`, confidence 95 %.
- Current Status: `Round A verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/followups-685`, base `origin/personal` `b835c56f5c` at bootstrap; the base had not moved before delivery, so nothing was merged into the ticket branch.
- Delivery rounds: `DR-001` (Round A) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (three test files; no product code, no shared fixture, no GraphQL document):
  - **`languageDetector.spec.ts`** (REQ-A1, 654 FU-008): the cold import of Monaco's editor API gets its own 120 s hook timeout (`MONACO_COLD_IMPORT_TIMEOUT_MS`) instead of failing at the default 10 s when the machine is loaded. No global change.
  - **`remote-delegation-two-server.e2e.test.ts`** (REQ-A2, REQ-A3; 677 FU-004):
    - RC-50 sends its messages with no spacing, so same-millisecond ties are forced, and asserts the whole order against the node's own log by the product's rule (`participantMessageOrder`: newest `createdAt`, then message ID);
    - RC-35 sets up its own remote run instead of reading RC-31's `ids.treeRun`, which RC-31 set only at its end;
    - RC-31 records its run as soon as it exists, and RC-37 names its precondition;
    - RC-12 wakes the Team's coordinator first and asserts its premise (both members run when the busy task starts), so it no longer depends on how long the earlier cases took.
  - **`peer-runtime-switch-two-server.e2e.test.ts`** (REQ-A4; 677 FU-005): PRS-01 waits (`until`, 30 s, labelled) for the Antigravity agent's `assistant` trace before it reads the run's records.
  - Both two-server files refuse to start a node on data under `~/.autobyteus` (the PM's isolation rule after autobyteus-675).
- Docs synced (`docs-sync-report.md`): no product doc is affected; **delivery added Rule 11 to `TESTING.md`** (assert the product's order and wait for what the assertion reads; a heavy `beforeAll` gets its own hook timeout), committed on its own as `docs(testing)`.

## Verification Summary

- Verified from evidence by delivery. Every Round A acceptance criterion (AC-A1 to AC-A5) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met).
- What I opened myself, and what it showed:
  - AC-A1: on the base at load 273 to 322 the spec's hook fails (`Hook timed out in 10000ms`, 38 skipped); the changed spec passes 38 of 38 at load 290 to 378 and when quiet; API/E2E's runs at load 222 and 54 pass too;
  - AC-A4: PRS passes without and with 677's 600 ms CLI delay (PRS-01 3320 ms, so the delay applied), and **the base's test file with the same delay fails PRS-01 at `:359`**: 677's reproduction is red before and green after;
  - AC-A2 and AC-A3: the whole RC file `62 passed (62)` in 742 s at load 82 falling to 18; RC-50's receipt shows `ownLogTies 46` and `mateRowTies 36`, so the ties the old assertion could not survive were present and the new assertion held; RC-12's premise was live; and the implementation's classification of the four heavy-load runs (`IMP-A3-00`) names each failure's cause (test-side causes fixed; three remain, below);
  - AC-A5: the diff from the base lists exactly the three test files.
- Delivery's own checks on the ticket commit, in a separate worktree (`evidence/delivery/`): web typecheck at baseline (85 in 35 files, production 0), server typecheck at baseline (971 in 298 files, production 0), `languageDetector.spec.ts` 38 of 38 at load 70.
- Not tested here: heavy-load behavior beyond the implementer's four runs (API/E2E's runs were at load 18 to 82); the whole RC file and PRS on delivery's own build (the base is unchanged and the test code is the code API/E2E ran); Round B to D.

## Residual Risks For The User

- Test code only; nothing the product does changed. At heavy load (250 to 485 on 10 cores) RC-57, RC-33 and RC-60 each failed once in the implementer's runs: follow-ups FU-A1, FU-A3 and FU-A4 below, each with its cause recorded.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet):

- **FU-A1 (test):** RC-57's oversize-piece check can fail with `fetch failed: write ECONNRESET` under load, because the route refuses the body before reading it and closes while the client is still writing.
- **FU-A2 (product):** a Stop of an AGY run can fail with "AGY exact background ownership discovery remains unconfirmed." when the process table cannot be read; the underlying error is not named in the message (677's RC-31 failed so at load 184 to 197; not reproduced).
- **FU-A3 (test):** RC-33's 30 s wait for the studio coordinator's live answer ran out at load 400 to 485 (the wait includes a restore).
- **FU-A4 (product candidate):** RC-60's first delegation, seconds after beta restarted on the same port, was refused "could not be reached (fetch failed)" at load about 450: a possibly stale pooled connection.
- Round A **resolves** 677's FU-004 and FU-005 and 654's FU-008. 677's FU-003 (the five Org-root journeys) is Round B's.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default, and Round A changes no behavior a user sees (so there is no `release-notes.md`).
