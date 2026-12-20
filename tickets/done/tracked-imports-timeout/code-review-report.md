# Code Review Report — autobyteus-137 `tracked-imports-timeout`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `b2d014b1be..4b07bb7b7c` outside this ticket's folder: one test file, `S/tests/architecture/others/tracked-imports.test.ts`, +5 −1, in commit `f98d4dc4cd`.
- **Trigger:** the user's standing rule (DEC-005) requires an independent code review, even though Small/Low work would normally go straight to API/E2E.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (REQ-001/002, AC-001–004, DEC-001–005), `design-spec.md`, `solution-revision-record.md` (SR-001–003), ARCH-REV-001 (Pass 9.92, AR-001 Low, resolved by option (a) in SR-003), `follow-ups.md` (FU-001, urgent), `implementation-handoff.md` (IR-001), and the evidence SD-01, IMP-02 and IMP-04.
  - Code: the full test file, as changed.
- **Classification:** Small / Low. Confirmed: one per-test timeout and its comment, with no source or build input changed.

### Use Cases And Behavior Basis

- **UC-001, the repository case in the unit suite.**
  - The case's only change is a third argument, `REPOSITORY_SCAN_TIMEOUT_MS` (60 s).
  - `runCheck`, the spawned `python3 … --only tracked-imports`, both assertions, the control case (which keeps the default 5 s timeout) and `vitest.config.ts` are unchanged.
  - The comment states both reasons REQ-001 asks for: the scan is synchronous over the whole checkout and grows with the repository and the machine's load, and the bound is sized to the work, not a timing assertion.
  - Its "about 3–11 s alone" matches DEC-003's observations: 2.7–4.9 s, 8.7 s and 11.0 s.
- **The value.** 60 s is more than five times the slowest observation. It is below the timeout of a whole-suite run, and it still fails a scan that finishes very late.
  - After AR-001 the design states the limit correctly: Vitest cannot interrupt a synchronous `spawnSync`, so a scan that never finishes is not stopped.
  - The code makes no claim beyond that, and no hang of the checker has been observed.
- **The evidence.**
  - AC-002: three standalone runs. The repository case took 2379, 2316 and 2316 ms; the control 70, 70 and 67 ms.
  - AC-004: with the timeout temporarily set to 1 ms, the case failed with "Test timed out in 1ms", and the file was restored byte for byte afterwards (IMP-02).
  - AC-003: in the whole unit suite the repository case passed in 2268 ms. The suite has 11,119 passes, 15 skips and 8 failures. The failures are the same as on the base, by file, case and message, with 0 new (IMP-04). They are NAS-80 (owned by autobyteus-827 B) and seven migration-order cases (FU-001, urgent).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | A scan that hangs is not stopped by the bound (AR-001) | Reject | No supported trigger for a hang has been established, and none has been seen. The design now says what the bound does, and the code claims nothing more. Adding a `spawnSync` timeout would be machinery for a scenario that has not happened |
| C-2 | The bound was raised instead of making the scan faster | Reject | DEC-002: the checker is a build input that the desktop release's metadata job also runs. The failure is the test's own bound against CPU-bound work, which TESTING.md lets a heavy test set for itself. The repository fixed the same failure the same way before (autobyteus-426) |
| C-3 | The same test has timed out before (Round 28 FU-003 and an earlier report), so per the user's rule I checked whether this area keeps producing bugs | Reject (no Design Impact) | Each occurrence has one cause: the default 5 s bound against a scan that grows with the repository. This ticket fixes that cause with a bound sized to the work, so there is no separate design or ownership cause to raise |
| C-4 | The whole unit suite is still red | Reject (follow-up recorded) | All eight failures are the base's, unchanged. FU-001 (urgent) and autobyteus-827 B own them |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The case passes alone and in the suite, and the negative control fails as intended.
- **Data contract, spines (categories 2–3): N/A.** Test only.
- **Ownership (category 4): Pass.** The test owns the bound for its own heavy case. The global configuration is untouched.
- **Dependencies (category 5): Pass.** No imports changed. The cycle check is unchanged at 79/221/255, with no finding.
- **Interfaces, files and naming (categories 6–8): Pass.** A named constant with a comment that explains why.
- **Legacy and cleanup (categories 9–10): Pass.** Nothing left behind, and the temporary 1 ms change was restored.
- **Tests and readiness (category 11): Pass.**
  - Typechecks are at baseline.
  - The test catalog, licensing, artifact hygiene and secret checks pass.
  - No fresh-start build is needed (DEC-004, since only a test file changed).

Source size: no implementation source changed. Size limits do not apply to test files.

### Review Scorecard

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (urgent) stands.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
