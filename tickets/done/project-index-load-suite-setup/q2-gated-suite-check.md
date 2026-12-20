# autobyteus-146 · Second question: a cheap routine check for gated suites that no longer load and set up

Question (Task text): can a cheap routine check catch gated suites that no longer even load and set up (for example a collect-only or setup dry run of every gated suite)? Report what is feasible and its cost. Any TESTING.md or gate-script wording goes to the Project Task Manager first; no rule file is edited in this Task.

## Answer

**A collect-only check does not catch this class; running the reached suites' hooks does, and costs little if it is limited to flag-only gates the change reaches.**

| Option | Catches this defect? | Cost (measured or estimated) | Verdict |
| --- | --- | --- | --- |
| A. Collect-only of every gated file (`vitest list <files>`) | **No.** On the broken base suite with its gate on, `vitest list` exits 0 and lists the test: collection runs `describe` bodies, never `beforeAll` (`evidence/Q2-list-base-this-suite.log`). It catches import and collection errors only, which the test typecheck (count against its baseline) already catches in most cases. | 171 s for the 123 files that use `runIf`/`skipIf` (vitest 4.1.12, this host; `evidence/Q2-list-all-gated.tail.log`) | Not worth adding |
| B. Setup dry run of every gated suite (gate on, hooks run) | Yes, for suites whose gate is only a flag | Unbounded as a routine: of the 123 gated files about 21 need only a `RUN_*` flag (9) or a flag plus a platform check (12) (heuristic classification, `evidence/Q2-gated-files.txt`); the rest need provider keys and credits, Docker, a built package or binary, or a second host, and a dry run of those is no longer cheap. Running all ~21 at smoke size on every ticket adds minutes to every ticket | Too broad for every ticket |
| C. **Reach-based:** when a change reaches a module a gated suite imports, and that suite's gate is only its flag, run it with the gate on at its smallest documented size | **Yes.** autobyteus-500 changed `project-task-service.ts`, which this suite imports; the run would have failed the day it broke. Round 32's API/E2E did exactly this by choice (API-02), which is how the defect surfaced | Only on tickets that reach such a suite; at smoke size seconds to a minute each (this suite: 4 × 50 in under 10 s of test time) | **Recommended** |

TESTING.md already asks for the search: "find every client by searching the test folders, gated files included, and update them" (Gates, line 546) and Step 2's "search all tests, gated files included" (line 159). autobyteus-500 searched and updated five ungated suites, but missed this gated one; a miss there stays invisible because a skipped suite never fails. Option C makes the miss visible at the cost of running what the change reaches.

## Proposed wording (TESTING.md, needs the user's yes on the exact text)

In `TESTING.md`, section with the **Gates.** bullet (line 544), append this sentence at the end of that bullet, after "belongs in a unit check (for example `tests/unit/e2e-helpers/`).":

> A gated suite whose gate is only its flag (no provider key, Docker, built package, binary or second host) runs with its gate on, at its smallest documented size, whenever the change reaches a module it imports: skipped, it cannot show that it no longer starts.

No gate script changes. The API/E2E engineer applies it when picking tests (Step 2); the file header already names each suite's gate and size options.

## Follow-up

- FU-002 in `follow-ups.md`: the wording above, pending the user's decision through the Project Task Manager.
