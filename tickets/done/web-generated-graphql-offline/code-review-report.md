# Code Review Report — autobyteus-112 / Task 98 Round 17 `web-generated-graphql-offline`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `a4048795bb..9eb6795893` outside `tickets/`: one test file, +17 −2, in commit `1f9b6e0392`.
- **Trigger:** the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification. The ticket is urgent.
- **Reviewed:**
  - Documents: `requirements-doc.md`, `design-spec.md` (SR-002), `design-review-report.md` (ARCH-REV-001 Pass), `implementation-handoff.md` (IR-001)
  - Base and offline runs: IMP-01 (base), IMP-02a–c (offline), IMP-03 (runner), IMP-04 (online)
  - Cache-location runs: IMP-05a–c (uid 65534 with HOME only, XDG only, LOCALAPPDATA)
  - Guard-failure runs: IMP-06a–c (stale file, empty cache, network disabled)
  - Suite, scope and cycles: IMP-09/09b (full suite and comparison), IMP-10 (scope), IMP-11 (cycles)
  - Code:
    - the whole test file
    - `getCorepackHomeFolder` in the installed Corepack 0.36.0 (`dist`, `:13017–13021`)
- **Classification:** Small / Low, confirmed: test-only, with no `src`, script, version pin, lock or generated-file change.

### Use Cases And Behavior Basis

- **The defect.** The check runs the web codegen in a child process. The child gets a scratch `HOME` and `TMPDIR` and nothing else from the environment. Corepack derives its cache from `HOME`, so the child could not see the caller's cached pnpm 10.28.1. Offline it tried to download pnpm and failed (IMP-01). The failure came from the test's sandboxing, not from the schema or the generated file.
- **The fix.** `corepackEnv()` resolves the cache folder in the parent process, exactly as Corepack does. It is byte-for-byte the same rule as `getCorepackHomeFolder` in 0.36.0:
  1. `COREPACK_HOME`
  2. otherwise `XDG_CACHE_HOME` / `LOCALAPPDATA` / `homedir()` + `AppData/Local` or `.cache`, joined with `node/corepack`

  It runs in the parent because the child's `HOME` is the scratch folder. The parent's `homedir()` reads the real `HOME`. The child then gets that folder as `COREPACK_HOME`.
- **What reaches the child.** Only `COREPACK_ENABLE_NETWORK` is forwarded from the environment, and only when it is set. The child keeps the scratch `HOME` and `TMPDIR`, and no other variable is forwarded.
- **The guard is intact.**
  - The `describe` block is byte-identical, with 3 expectations and no skip (IMP-10).
  - Offline, a stale `generated/graphql.ts` still fails with "out of date with the server schema" (IMP-06a).
  - An empty cache fails loudly: Corepack's download error, or the disabled-network message when `COREPACK_ENABLE_NETWORK=0` (IMP-06b, 06c).
  - So the fix only gives the child the pnpm it needs. A drifted file still fails, and a missing pnpm cannot pass silently.
- **Behavior.**
  - Offline: passes 3 of 3 as root.
  - As uid 65534 without capabilities: passes with HOME only and with XDG only.
  - With `LOCALAPPDATA`: passes.
  - Isolated runner with the cache pre-filled: passes.
  - Online download: passes.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The test reimplements Corepack's cache rule, which could drift in a later Corepack | Reject | It matches the installed rule exactly. If a later Corepack moves its cache, the offline run fails loudly with a download error, never a false pass. The comment says where the rule comes from |
| C-2 | An online run downloads into the caller's real Corepack cache | Reject | `pnpm codegen:check` does exactly the same; the comment states it and the design accepted it. Nothing else of the caller is written |
| C-3 | Proxy, registry and other Corepack variables are still not forwarded | Reject | The base forwarded none of them, and REQ asks only for the cache and the network policy. Forwarding no more than needed keeps the child isolated, so this is no regression |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The base failure is fixed. The full offline `test:unit` run has 10,886 passed, 15 skipped and 0 failed. It matches Round 16's IMP-07a baseline exactly, apart from this fix (IMP-09b).
- **Data contract and spines (categories 2–3): N/A.** No product code changed.
- **Ownership (category 4): Pass.** The cache is resolved at the one place the child's environment is built.
- **Dependencies (category 5): Pass.** There are no `src` edges, and the cycle check finds 0 new pairs (IMP-11).
- **Interfaces, files and naming (categories 6–8): Pass.** The function is small and well named, and its comment says why.
- **Legacy and cleanup (categories 9–10): Pass.** The scratch folder is still removed in `afterAll`.
- **Tests and readiness (category 11): Pass.** The guard's negative runs (stale, empty, disabled) all fail as they should. Both typechecks are at baseline. The catalog, licensing, hygiene and secret gates pass.

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. For later validation runs: the runner's `COREPACK_HOME` must keep both pnpm 10.28.1 (web) and 10.28.2 (root), as the handoff notes.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
