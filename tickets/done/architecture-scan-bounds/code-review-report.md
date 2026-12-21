# Code Review Report — autobyteus-144 `architecture-scan-bounds`

## CRR-001: Implementation Review of IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1. IR-002 contains IR-001's tests and resolves DI-001 with the baseline shrink that SR-004 approved.
- **Scope:** `Full Review` of `2e9eb4e7d2..5851cea21c` outside this ticket's folder:
  - `6f0988be1b` (10 test files; +44 −423, including the new helper);
  - `4bb7fc5d66` (`typecheck-baseline.json`, −2).
  - No code changed after `4bb7fc5d66`: `5851cea21c` changes only ticket records.
- **Trigger:** the user's standing rule requires an independent code review for Small/Low work. ARCH-REV-003 passed at 9.94, and SR-005 rewrote AR-004's wording.
- **Classification:** Small / Low. Confirmed: tests and a generated test-diagnostic baseline only. No production code, vitest config or rule file changed.

### Use Cases And Behavior Basis

- **UC-001, the full unit run under load (REQ-002/004).**
  - **What changed:** the 27 whole-tree cases in 9 files now pass `WHOLE_TREE_SCAN_TIMEOUT_MS` as the third `it()` argument. Nothing else in those cases changed.
  - **Evidence the cases are unchanged:** IMP-03's AST compare finds the same titles, order, calls and body text for all 86 cases.
  - **Evidence the bounds are complete:** IMP-07 ran with a 1 s default. Only NAS-80 failed, so every case slower than 1 s has a bound.
  - **Evidence from the full unit run:** IMP-08 passed 11,178, skipped 15 and failed 8, with 0 test or hook timeouts. The 8 are the known 827 B/C failures. APC and AFB passed 39/39.
- **UC-002, one owner for a new case's bound (REQ-001/003).**
  - `tests/helpers/whole-tree-scan-timeout.ts` holds the design's exact text: one exported `60_000` and its measurement comment. It imports nothing.
  - My grep of `tests/architecture` found:
    - 27 cases using `WHOLE_TREE_SCAN_TIMEOUT_MS` and 9 import lines;
    - three unrelated bounds: package contents `120_000`, web codegen `180_000`, and the AFB fixture case `30_000`;
    - no other local constant or bare number. `WHOLE_SOURCE_SCAN_TIMEOUT_MS` and `REPOSITORY_SCAN_TIMEOUT_MS` are gone, with no alias.
- **REQ-005, removing uncalled code.**
  - `git grep -w` at HEAD finds no remaining reference to any of the 30 listed names, anywhere in the repository outside the ticket folder.
  - None of them was exported.
  - The three `expect` calls removed were inside `sr013RequiredObjectProperty`, which nothing called, so no running assertion was lost.
  - IMP-10 found no unused names in the 10 touched files.
- **Comparison with the design's own diffs.** I applied `SD-00-trial.diff` and `AR-01-dead-declarations.diff` to base in a scratch worktree, since removed, and compared every touched file with the branch. They are identical except for exactly the steps the design states separately:
  - the helper comment, rewritten to the step 1 text;
  - the AFB :1735 comment, removed;
  - one double blank line, tidied.

  No file in the folder has a double blank line.
- **The baseline shrink (AC-004/006).**
  - The diff only removes the APC (4) and AFB (1) entries. IMP-05 shows it was generated.
  - IMP-09: the remaining 840 diagnostics are byte-identical to base.
  - IMP-06: the gate exits 0.
  - IMP-13, on a fresh `--no-local` clone: a frozen install, then the server typecheck passes (0 production; tests 840 in 272) and the web typecheck passes (85 in 35).
- **Other checks:** cycles are 76/220/254 with no new or removed pair (IMP-11), and the repository checks pass (IMP-12).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The 60 s bound cannot interrupt a synchronous scan that never returns | Reject | vitest cannot interrupt a synchronous case at any bound (E13). The requirements, the design's risks and the handoff's limitations state this. The bound targets the scenario that actually occurs: a slow scan under load, 18 s observed (E1) |
| C-2 | Fast cases that walk a whole tree but filter early (APC :507 and the application-computers cases, 106–319 ms) also get 60 s | Reject | The design chooses the bound by the kind of work, not by measured time, so a new case has one rule to follow (UC-002). A larger limit changes no assertion, and a hang is not interrupted either way |
| C-3 | The constant lives in the shared `tests/helpers/` folder, not under `tests/architecture/` | Reject | `tests/helpers/` is the server's shared test-helper folder. The design compares it with its nearest neighbour, `os-latency-under-load.ts`, and keeps it separate on purpose: that file owns operating-system wait limits, this one owns CPU-bound scan work. It is one owner with one reason, and imports nothing |
| C-4 | A slow scan that would have failed at 5 s now takes up to 60 s to fail | Reject | The design accepts this trade, and it lets a legitimately slow scan pass. Such a slow scan is rare, while false timeouts cost a full re-check in a loaded round (TESTING.md Rule 12) |

### Structural Checks

- **Runtime correctness (category 1): Pass.** Each bound sits on exactly the listed case, and the 1 s and full runs show no timeout.
- **Data contract, spines (categories 2–3): N/A.** Tests only. The baseline only shrinks, and is generated.
- **Ownership (category 4): Pass.** Four local forms of the bound are now one owned constant that carries its reason. No second definition or alias remains.
- **Dependencies (category 5): Pass.** There is one new edge from `tests/architecture` to `tests/helpers`. The helper imports nothing. No source graph changed (IMP-11).
- **Interfaces, files and naming (categories 6–8): Pass.** The name says what work it bounds, and the comment cites its measurements.
- **Legacy and cleanup (categories 9–10): Pass.**
  - Removed: the two superseded constants and their comments, the stale AFB comment (it claimed "well under a second"; the measured time is 2–2.8 s), and 386 lines of declarations nothing called.
  - The five baseline errors that were inside the removed code are gone.
- **Tests and readiness (category 11): Pass.**
  - AC-001 through AC-006 have evidence at `4bb7fc5d66`, and no code changed after it.
  - API/E2E can reuse the unchanged results, and owns the choice of any independent rerun.

### Review Scorecard

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.
- FU-001: a shared parsed-source cache to speed up the suite.
- FU-002: the TESTING.md wording, sent through the Solution Designer to the Project Task Manager and not applied here.

This ticket also carries out the pattern I recorded as autobyteus-142 FU-002 (whole-tree scan bounds).

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
