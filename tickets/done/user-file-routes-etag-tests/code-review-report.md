# Code Review Report — autobyteus-111 / Task 98 Round 16 `user-file-routes-etag-tests`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `ef1543f079..3f42291db2` outside `tickets/`. That is one test file, +41 −3, in commit `db7ec490f2`. `origin/personal` has moved to `940936fd26`, which only adds another ticket's records. There is no merge in this branch.
- **Trigger:** the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification.
- **Reviewed:**
  - Documents: `requirements-doc.md` (REQ-001, REQ-002, the Scope Guardrail, UC-004), `design-spec.md` (SR-002), `design-review-report.md` (ARCH-REV-001 Pass), `implementation-handoff.md` (IR-001), `follow-ups.md` (FU-001, FU-002).
  - Evidence:
    - IMP-01 (base failures)
    - IMP-02 (30 consecutive runs)
    - IMP-04 (uid 65534)
    - IMP-05 (mutants)
    - IMP-06 (folder)
    - IMP-07a–e (three suite runs, the comparison and the timeout check)
    - SD-01 (production stale-304 probe)
  - Code:
    - the whole rewrite case and the new case
    - `user-file-reply.ts` (`UserFileStat`, `versionOf` at `:33–34`, the `ETag` header at `:80`)
- **Classification:** Small / Low. Confirmed: test-only, with no `src` change.

### Use Cases And Behavior Basis

- **The version.** `versionOf` is `"${size}-${mtimeMs}-${ctimeMs}-${ino}"`, using the raw `ctimeMs` float. The in-place rewrite keeps the same size and sets mtime back to the whole second, so only `ctimeMs` can tell it apart. When the write and the earlier `utimes` fall in one kernel timestamp tick, `ctimeMs` repeats and so does the ETag. That made F3 and F9–F15 flaky (IMP-01: F10 and F15). The repeat is a real product defect (SD-01), which REQ-001 and the Task leave to **autobyteus-113**.
- **REQ-001, the bounded wait.**
  - `before` is read after the `utimes` that produced `original`, so it is the `ctimeMs` that `original` was built from.
  - The loop repeats `utimes` with the whole-second times until `ctimeMs !== before`, or for at most 3 s. That is well inside the 5 s case timeout.
  - The exit test compares the same float the ETag is built from, so the ETag is certain to differ once the loop exits.
  - After the loop, `expect(...ctimeMs).not.toBe(before)` turns a deadline exit into a clear failure instead of a silent pass. The existing check that `mtimeMs` equals the second still holds.
  - The replacement (`.next` and `rename`) is created while the old file still exists, so its inode is always different and it needs no wait.
  - All the existing assertions remain: the new ETag, the `200` with the new bytes for the old `If-None-Match`, and the replacement's new ETag.
- **REQ-002, the field-by-field case.** The case calls the real `sendUserFile` with a stat the test builds. It keeps the real `size` and `ino` and sets fixed times.
  - The same stat gives the same ETag.
  - `+1` on `mtimeMs`, on `ctimeMs` or on `ino` alone each gives a new ETag.

  This pins every version field without depending on the kernel's tick. The local server is closed in `finally`.
- **The comment is honest.** It names the tick, says that same-tick rewrites can still share an ETag, and points to autobyteus-113.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The wait steers the route cases away from the same-tick stale-304 defect: does it hide a product bug? | Reject | The defect is real and is recorded, not hidden. The design probed it (SD-01). FU-001 sent it to the Project Task Manager as autobyteus-113, which awaits the user. The test comment names it, and REQ-001 and the Task forbid a product change here. The test now pins what is supported, a rewrite in a new tick, instead of failing at random |
| C-2 | The busy loop calls `utimes` repeatedly | Reject | At a 1 ms tick it runs only a few iterations. It is bounded at 3 s and ends with an assertion. Each iteration sets the times the test needs anyway |
| C-3 | In two of the three full-suite runs a different `application-framework-boundaries` scan timed out at 5 s | Reject (this ticket) | Not this file. SR-011 also timed out once when run alone (IMP-07e). Recorded as FU-002 (not urgent). The offline Corepack/codegen red is unchanged and already known |

### Structural Checks

- **Runtime correctness (category 1):** Pass.
  - Before: F10 and F15 failed (IMP-01).
  - After:
    - 30 of 30 consecutive runs pass on overlay, and 5 of 5 on the workspace.
    - 25 of 25 pass as uid 65534 with no capabilities.
    - The folder passes 67 of 67.
    - All 25 F cases pass in each of the three suite runs of 10,901 cases.
- **Data contract and spines (categories 2–3):** N/A. No product code changed.
- **Ownership (category 4):** Pass. The wait sits in the one helper that performs the rewrite. The version rule is pinned at its owner, `sendUserFile`, with a built stat.
- **Dependencies (category 5):** Pass. The test imports a `src` type and function it already reached through the routes. There are no `src` edges, and 0 new cycle pairs (IMP-11).
- **Interfaces, files and naming (categories 6–8):** Pass. Clear names, and the comments say why.
- **Legacy and cleanup (categories 9–10):** Pass. The file body is restored in `finally` and the local server is closed.
- **Tests and readiness (category 11):** Pass.
  - IMP-05: removing `ctimeMs`, `ino` or `mtimeMs` from the version is caught in 3 of 3 runs each. Removing the wait brings the flakes back in 3 of 3.
  - The server and web typechecks are at baseline. The catalog, licensing, hygiene, scope and secret gates pass.

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (autobyteus-113, the same-tick stale 304) is already sent. FU-002 (the architecture scan timeouts) is recorded and not urgent.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
