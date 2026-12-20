# Code Review Report — autobyteus-142 `node-access-e2e-container-host`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `1b4121f8d3..d132ff0dbb` outside this ticket's folder: commit `da42e9e3a6`, 2 files, +9 −1.
  - `tests/e2e/node-access/node-access-model.e2e.test.ts`: one `vi.mock` plus a comment.
  - `src/server-addressing/runs-in-container.ts`: the doc comment only.
- **Trigger:** the user's standing rule (DEC-003) requires an independent code review, even though Small/Low work would normally go straight to API/E2E. The ticket's origin is autobyteus-141 FU-001 and FU-002.
- **What I read:**
  - Ticket documents: `requirements-doc.md`, `design-spec.md` (SR-001/002), `investigation-notes.md`, ARCH-REV-001 (Pass 10, no findings), `follow-ups.md`, `implementation-handoff.md`, and the evidence SD-01 (trial), IMP-03 (preservation) and IMP-05/05b/05c (architecture).
  - Code:
    - the full diff
    - the suite's imports (`vi` from vitest)
    - the server helper the suite uses, which runs in the same process (`buildStudioServer`, `fastify.listen`), so the module mock applies
    - every reader of `runsInContainer()` in `src`
- **Classification:** Small / Low. Confirmed: test setup plus a comment, with no production logic change.

### Use Cases And Behavior Basis

- **UC-001, the model suite tests a node on a computer (NA-3), wherever it runs.**
  - The suite now mocks `runsInContainer` to `false`. Before, it read the real `/.dockerenv`. In a container, NA-4 (`network-admission.ts:111`) admits every arrival, so NAS-07, NAS-11 and NAS-29 failed on every container host.
  - The suite's 23 cases and 94 `expect` calls are unchanged. Removing the six added lines restores the base suite byte for byte (IMP-03).
  - The suite was written for a node not in a container, and its expectations already passed on non-container hosts. The trial with the patch passes 23/23 in this container (SD-01), where the base gives 2 failed and 21 passed.
  - The mock also sets the other facts derived from the container flag, such as the local control socket (`node-access-composition.ts:37`), extensions and the private-network role. Those now match a computer node too, which is the setting the suite describes.
- **UC-002, NA-4 is still covered.**
  - The admission rule is untouched: `network-admission.ts` is identical, and the emitted JavaScript of the comment-only file is identical, 151 bytes.
  - NA-4 stays covered by `tests/unit/node-access/network-admission.test.ts` ("NA-4 …") and the container branch of `studio-server-http-contract.integration.test.ts`. The new comment names both.
  - The two AC-003 unit tests pass 17/17 (IMP-04). API/E2E still owns the unmocked integration test.
- **FU-002 from autobyteus-141, the stale comment.**
  - The old comment said "It decides only the loopback hint, never a request". The new one says the flag decides requests (NA-4) and lists what else it shapes.
  - I checked that list against the readers in `src`: network facts and admission (`node-network-service.ts:121–186`), the loopback hint (`peer-directory.ts:25`), the access-code and local-control path (`node-access-composition.ts:37`), the private-network role (`private-network-role.ts:229`) and extension availability (`extension-availability.ts:14–24`). It is accurate.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | A module mock in an e2e suite replaces a real fact about the host | Reject | The suite's subject is NA-3 admission for a node on a computer. Which host runs the test is not something it checks. NA-4 has its own unit and integration coverage, and the mock sits where the fact enters, as in Rounds 12–17 |
| C-2 | The mock also changes other facts derived from the container flag (local control socket, extensions) for this suite | Reject | They now consistently describe a node on a computer, the case the suite's expectations were written for. 23/23 pass in this container |
| C-3 | The application-framework-boundaries scan timed out again (FU-001). This is the third recorded time, and the tracked-imports scan had the same cause (fixed in autobyteus-137) | Reject as a finding of this ticket; **recorded the shared cause as FU-002** | Per the user's rule on recurring problems, the cause is a missing project rule: whole-tree scan tests run under the default 5 s limit while their work grows. Each round re-finds one test. FU-002 asks for one TESTING.md rule applied to every such case. Not urgent: the scan passes on the base (1,733 ms) and no assertion failed |

### Structural Checks

- **Runtime correctness (category 1): Pass.** Production is unchanged and the suite passes on a container host.
- **Data contract, spines (categories 2–3): N/A.**
- **Ownership (category 4): Pass.** The suite owns its host assumption, and NA-4 coverage stays with its own tests.
- **Dependencies (category 5): Pass.** The cycle check is unchanged at 76/220/254, with no finding.
- **Interfaces, files and naming (categories 6–8): Pass.** The comments say why.
- **Legacy and cleanup (categories 9–10): Pass.** The stale doc comment is corrected.
- **Tests and readiness (category 11): Pass.**
  - Typechecks are at baseline, and the cheap gates and web guards pass.
  - In the architecture suite, NAS-80 fails on both the base and the candidate (autobyteus-827 B).
  - API/E2E owns the rest:
    - the clean and the controlled inherited-environment model runs;
    - AC-002's temporary mutation, then restoring the file and proving with a diff that it matches;
    - AC-003's unmocked `studio-server-http-contract.integration` test after `test:integration:prepare`.

### Review Scorecard

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

Added **FU-002** (not urgent): one rule for scan bounds in the architecture tests, the cause behind FU-001 and Round 28 FU-003. FU-001 stands, and FU-002 would supersede it.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
