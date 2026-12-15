# Code Review Report — autobyteus-109 / Task 98 Round 14 `package-root-and-computer-folder-tests`

## CRR-001: Implementation Review of IR-001 / IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of the final diff `21ca4244b7..a4656d09bd` outside `tickets/`.
  - That diff is one test file, `unreadable-package-root.test.ts`, +46 −2.
  - The product commit `0db333f960` also has the `/System` stand-in written against the old base. SR-003 withdrew it, and the merge `837f5d521d` left it out. `computer-folder-refusals.test.ts` at HEAD is the same as at the tip (`git diff --quiet` passes).
  - The reviewed file has not changed since `0db333f960`, so the mutation and probe evidence recorded there still applies.
  - `origin/personal` was re-fetched; it is still `21ca4244b7`, and HEAD contains it.
- **Trigger:** the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification.
- **Reviewed:**
  - Documents: `requirements-doc.md`, `design-spec.md`, `solution-revision-record.md` (SR-001..003), `design-review-report.md` (ARCH-REV-001, ARCH-REV-002 Pass), `implementation-handoff.md` (IR-001, IR-002) and `follow-ups.md`.
  - Evidence: IMP-04a, 07 (mutants), 08 (probes), 09/09c (uid 65534), 11b (suite comparison), 14b (scope), 15b/c (merged targets and folders), 16a (cycles).
  - Code:
    - the whole test file
    - the services helper and its `vi.fn` members
    - the `fs` import of every module the services read through: package definitions, agent, team and org providers, and admission
    - every `stat`/`lstat`/`access`/`realpath` call in those modules
    - every sync `fs` call in those modules
    - every consumer of `.syscall`
    - the vitest version, 4.1.12
- **Classification:** Small / Low. Confirmed: test-only, with no `src` change.

### Use Cases And Behavior Basis

- **The defect.** As root, `chmod 0o000` does not stop reads. Both REQ-015/BEH-008 cases saw `ext` where they expect only `alpha`. The problem was in the test, not the product.
- **The probe.** At module load, a temporary folder is set to mode `0o000` and listed.
  - It answers `true` only if the listing succeeds, which happens as root.
  - `finally` always sets mode `0o755` and removes the folder, even if `chmodSync(0)` or `readdirSync` throws. If `mkdtempSync` throws, there is nothing to clean up.
  - IMP-08: as root the probe answers `ignored`; as uid 65534 it answers `permissions work`, and then neither `denyReads` nor any refusal runs. So nothing is installed where permissions work.
- **The stand-in reaches the code under test.** Every module the services read through uses the shared `fs.promises` object (`import fs from "node:fs/promises"` or `import { promises as fs } from "node:fs"`), and none uses named imports. So `vi.spyOn(fs, name)` on that object intercepts their calls. IMP-08 records 3 refused `readdir` calls as root.
- **Matching POSIX for what the code calls.** For a folder with mode `0o000`:
  - Listing or opening the folder is refused (`readdir`, `opendir`, `open`, `readFile`, with `folderToo`).
  - Anything below it is refused, because searching the folder is denied.
  - The folder itself can still be stat-ed, which only needs search permission on its parent.

  The code under test calls `access` with F_OK or W_OK only on paths below the package folder. It calls `stat` on the registered root, which is the folder's parent and is not affected. The stand-in therefore returns what an ordinary user's kernel would return for every call the code makes.
- **Restore paths.**
  - `denyReads` restores first, so calling it again does not wrap a spy twice.
  - `chmod` with any other mode restores. `afterEach` restores before the real `chmod(0o755)`.
  - In vitest 4, `restoreAllMocks` restores only `vi.spyOn` spies. The helper's `vi.fn` members are not affected, and the file has no other spies.
  - M2 (never restored) fails "then recovers".
- **Type casts.** `fs[name] as (...args) => Promise<unknown>` and `as never` are confined to the spy wrapper, which forwards unchanged arguments through `read.call(fs, …)` to the original. They are the usual way to spy on the overloaded `fs` signatures; no product type is affected.
- **The assertions are unchanged.** Both cases and all nine `expect(` lines are as they were. The scope oracle (IMP-14b) confirms that the removed lines are exactly the old vitest import and the old one-line `chmod`.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The stand-in's error always says `syscall: "access"`; a real `readdir` would say `scandir` | Reject | Nothing in the code under test reads `.syscall` (`grep` finds none). The code and the reason text are what matter, and they match |
| C-2 | Only `readdir` is refused today (IMP-08); the other seven spies are never reached | Reject | They cover paths the code really has (`access` and `readFile` below the folder) and follow POSIX. A future change of the reading order would then still meet the refusal an ordinary user meets. They are small and documented, and there is no unsupported premise behind them |
| C-3 | `access` with R_OK or W_OK on the folder itself would be refused for an ordinary user, but the stand-in lets it through | Reject | No code calls `access` on the package folder itself with a mode. The only calls with a mode are W_OK on files below it, which are refused |
| C-4 | Sync `fs` calls and `fs.watch` are not covered by the stand-in | Reject | The org index reads org folders, not `<external>/agents`, and the watcher's `existsSync` checks for existence, which `0o000` does not change. As uid 65534 the real permissions decide, and the base file and the committed file both pass (IMP-09) |
| C-5 | The design's `/System` stand-in is not in the final diff | Reject | SR-003 withdrew it: the case already passes on the tip (autobyteus-27, `71f7cdc9c0`). ARCH-REV-002 passed the reduction |

### Structural Checks

- **Runtime correctness (category 1): Pass.**
  - As root, the file goes from 2 failed to 2 of 2 passing (IMP-04a, IMP-15b).
  - As uid 65534, both the committed file and the base's file pass 2 of 2, and the whole `agent-package-definitions` folder passes 145 of 145. This includes the watcher's chmod case, which is skipped as root (IMP-09).
- **Data contract and spines (categories 2–3): N/A.** No product code changed.
- **Ownership (category 4): Pass.** The stand-in lives in the file's own `chmod` helper, the one place the machine's permission behavior enters these tests.
- **Dependencies (category 5): Pass.** No `src` edges. The merged tree has 0 new pairs (IMP-16a).
- **Interfaces, files and naming (categories 6–8): Pass.** The names say what they do, and both comments say why. The `chmod` comment limits the claim to `fs.promises`.
- **Legacy and cleanup (categories 9–10): Pass.** The probe folder is always removed, and the spies are always restored.
- **Tests and readiness (category 11): Pass.**
  - M1 (never installed) fails 2 of 2, M2 (never restored) fails 1, and M3 (the folder's own listing let through) fails 1.
  - The whole suite compared case by case: the 3 targets are fixed and nothing new fails outside the ETag flake family (IMP-11b).
  - Merged: both targets and both group folders pass (22 files, 302 passed, 1 skipped).
  - Typechecks are at baseline: server 848 errors in 275 files, web 85 in 35.
  - The gates, the scope oracle and the secret gate pass.

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. The other reds that already fail on the base are Tasks 110–112 and autobyteus-55 FU-009.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
