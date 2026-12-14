# Handoff — autobyteus-839: design revision SR-003 (after CRR-001)

- Package: `autobyteus-839-testing-everywhere`. Classification `Architecture Design Complete` (revised), `task_size` **Medium**, `architectural_risk` **Low**, unchanged. Direct implementation route.
- Trigger: code review CRR-001 (`code-review-report.md`, commit `c267cffba4`):
  - CR-002, `Design Impact` (mine), resolved here;
  - CR-001, `Local Fix` (implementation), to be done in this same round.
- Requirements: approved by the founder (SR-001). No change to intended behavior; no renewed approval needed.

## What changed in the design (`design-spec.md`)

1. **CR-002.** Appendix B "What Runs, Lead Radar" has a new text, to copy word for word into Lead Radar `TESTING.md` "What Runs", replacing the current bullets at lines 127–129:
   - each picked group's `tests/e2e/<group>/` suites run whole, **one file at a time** (`--no-file-parallelism`);
   - a table names every suite's inputs beyond the shared ones: upgrade needs `AUTOBYTEUS_BASE_SERVER_DIR` and `LEAD_RADAR_110_RELEASE_FILE`; phone needs `AUTOBYTEUS_WEB_DIR` with the `build:mobile-web` bundle; UI needs `AUTOBYTEUS_WEB_DIR`; deletion must run as a user that cannot ignore folder modes;
   - "a skipped suite or case has not run";
   - the whole-run bullet adds "with every input above, one file at a time".

   Lines 15–17 and 28 of Lead Radar's `TESTING.md` ("Test Layers", "Gated suites") stay as they are.
2. **FU-002 absorbed.** The table names all five real-node suites; `follow-ups.md` FU-002 is marked absorbed and is not sent.
3. **CR-001, recorded in the design.** The website group `apps-page` (folders `tests/server/apps-page/`, `tests/built/apps-page/`, `tests/browser/apps-page/`) and "Changes that reach other features" item 11 (`apps-page`, `homepage-apps`). Check the folder names against the merged `main` and adjust names only.
4. Design Walk rows for both; `solution-revision-record.md` SR-003.

## Implementation round (CR-001 + CR-002)

- Website: merge `origin/main` (`6346051` or later) into `codex/autobyteus-839-testing`. Then:
  - add the `apps-page` group and move its 5 tests, fixing their imports;
  - resolve `DESIGN.md`, `README.md` and `TESTING.md` so that both sides stay and every test path named is a moved path;
  - rerun where the two sides meet: the website's every-change layers, plus the `apps-page` and `homepage-apps` browser folders.
- Lead Radar: put the new "What Runs" text in `TESTING.md`.
- All three repositories: before the handoff, fetch and record each branch against a fresh `origin/main` (base check).
- All earlier constraints stand (`handoff-architecture-design-complete.md`): moves only, nothing private in the public repositories, no release, Proofline's keychain caution, one heavy run at a time.

## Documents

`T = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere`

- `T/design-spec.md`
- `T/solution-revision-record.md`
- `T/requirements-doc.md`
- `T/investigation-notes.md`
- `T/follow-ups.md`
- `T/code-review-report.md`
- `T/api-e2e-execution-coverage-report.md`

My SR-003 edits to `design-spec.md`, `solution-revision-record.md` and `follow-ups.md`, and this file, are uncommitted in the ticket worktree. Commit them with your round's documents.

## Route

`get_handoff_rules` (2026-12-14): Medium / Low → `/implementation_engineer`.
