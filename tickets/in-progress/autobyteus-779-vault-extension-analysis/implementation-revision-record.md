# Implementation Revision Record — autobyteus-779

The current code and [implementation-handoff.md](implementation-handoff.md) are the authority. This record locates
each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, [design-review-report.md](design-review-report.md), round 2 (Pass) | DI-001 (raised here) | `Initial Baseline`, ends in `Design Impact` | SR-008, ARCH-REV-002 | Implemented; DI-001 to the Solution Designer |
| IR-002 | Architecture reviewer, [design-review-report.md](design-review-report.md), round 3 (Pass), after SR-009 | DI-001, AR-007 (code part), AR-008 | `Design Impact rework` | SR-009, ARCH-REV-003 | Launch intake built; DI-001 closed; to Code Review |

## Revision Entries

### IR-001 — Editable test instance, refusal hint, docs

- Triggering role, report path, and round: `/architecture_reviewer`, [design-review-report.md](design-review-report.md),
  round 2 (`Pass`, 9.9/10); the Solution Designer's note that AR-005/AR-006 are fixed in its documents and that the
  TESTING.md exception must name the custom-provider delete effect.
- Triggering finding IDs: N/A (AR-005 and AR-006 were fixed by the Solution Designer in design-spec.md and
  investigation-notes.md; the AR-005 TESTING.md wording is carried in this round's TESTING.md change).
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented to design-spec.md (SR-008); the focused checks, both typechecks and
  13 negative controls pass (handoff IMP-01…IMP-06). Design Impact DI-001: a data-folder `.env` reaches
  `process.env` before the server reads the edit setting, so the design's "process environment only" invariant
  does not hold (probe `DI-001-probe.log`).
- Related solution revision IDs: SR-008
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first implementation of the approved design.
- Approved behavior or requirement IDs affected: REQ-003 (UC-005, UC-001/UC-002 through UC-005), REQ-004 (UC-004),
  REQ-005 preserved (UC-003, UC-006, UC-007).
- Implementation delta: see the handoff's Reviewed Behavior Implementation Trace and Key Files.
- Changed files or areas: server `secret-management` (source, runtime, new `test-vault/editable-test-vault.ts`),
  `server-runtime.ts`, `standalone-data-dir.ts`; autobyteus-ts `secret-vault-types.ts`, `secret-vault-store.ts`
  (comment); test-support `live-provider-test.ts`, `live-server-vault.ts`; web launcher, Electron env, marker
  contract 2; docs (TESTING.md, `secret_management.md`, `docs/isolated-app-instances.md`,
  `electron_packaging.md`); tests.
- Local validation and result: Pass (handoff Checks Run IMP-01…IMP-06). Whole suites are held until DI-001 is
  decided.
- Next recipient or routing: `/solution_designer` (DI-001); then the fix round and Code Review (Medium + High).
- Remaining limitations or risks: the AC-003 isolated-instance journey on a throwaway vault and the server E2E suite
  are left to API/E2E; R-1 (Docker reader during a write) is accepted and untested, per the design.

### IR-002 — DI-001 closed: the edit setting comes from a launch intake

- Triggering role, report path, and round: `/architecture_reviewer`, [design-review-report.md](design-review-report.md),
  round 3 (`Pass`, 9.9/10, ARCH-REV-003) of the Solution Designer's SR-009 (option A for DI-001). The Solution
  Designer fixed AR-007, AR-008 and AR-009 in its documents and assigned me AR-007's code comment and the AR-008 tests.
- Triggering finding IDs: DI-001; AR-007 (code part); AR-008. AR-009 is a document-only finding, fixed by the
  Solution Designer.
- Classification: `Design Impact rework`
- Prior authoritative result: IR-001, implemented, with DI-001 open. A data-folder `.env` line reached `process.env`
  before the server read the edit setting.
- Current authoritative result: implemented to design-spec.md SR-009. A `.env` line no longer turns editing on and
  no longer fails startup (IMP-01 regression tests; IMP-13 6/6 controls caught). For the whole suites and the server
  typecheck, see the handoff's Checks Run.
- Related solution revision IDs: SR-009 (SR-008 unchanged otherwise)
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this change is recorded: the design premise S-29 was disproved in IR-001; SR-009 replaced the reader.
- Approved behavior or requirement IDs affected: REQ-003 / UC-005 (where the setting is read), REQ-005 / UC-003 and
  UC-007 (the invariant enforced). No intended behavior changed.
- Implementation delta:
  - New `autobyteus-server-ts/src/secret-management/test-vault/test-vault-edit-intake.ts`. It imports nothing. At
    module evaluation it captures and trims `AUTOBYTEUS_EDIT_TEST_VAULT` and deletes it from `process.env`. It owns
    `TEST_VAULT_EDIT_SETTING_NAME` and exports `launchTestVaultEditSetting()`.
  - `src/app.ts`: imports the intake second, after `launch-credential-intake.js`.
  - `src/server-runtime.ts`: `testVaultEditSetting: launchTestVaultEditSetting()` replaces the `process.env` read.
  - `src/secret-management/secret-vault-source.ts`: imports the name from the intake; its own export is removed; the
    field doc is corrected (AR-007).
  - Tests:
    - new `tests/unit/secret-management/test-vault-edit-intake.test.ts`: the intake unit test, the import order,
      the only-reader scan, and the DI-001 regression through `AppConfig.initialize()` (AR-008);
    - `test-vault-read-path.test.ts` imports the name from the intake;
    - `tests/architecture/application-database-opens.test.ts`: the whole unit suite (IMP-08) found that IR-001's
      writer open in `editable-test-vault.ts` was missing from the guard's list of excluded bare SQLite opens. It
      is added, with its reason. IMP-08b reruns that file.
- Changed files or areas: the six files above (commit `2f9cafffb8`) and the guard's list (commit `985c2c1340`).
- Local validation and result: Pass. IMP-01 (67/67), IMP-02 and IMP-03 rerun; IMP-13 new. IMP-04 and the whole
  suites (IMP-07…IMP-12) ran once, on `2f9cafffb8` and `985c2c1340`. IMP-08 found the guard miss above (fixed;
  IMP-08b). IMP-10's two reds are not from this ticket. The `run_bash` timing test passes alone. The LM Studio
  tool-call test fails on base too: urgent follow-up FU-001, filed under autobyteus-725 (IMP-10b). IMP-05 and IMP-06 are reused: the web is unchanged, and so are
  the guarded lines.
- Next recipient or routing: `/code_reviewer` (Medium + High).
- Remaining limitations or risks: the AC-003 isolated-instance journey on a throwaway vault, its DI-001 Settings case,
  and the server E2E suite are left to API/E2E. R-1 (a Docker reader during a write) is accepted and untested, per
  the design.
