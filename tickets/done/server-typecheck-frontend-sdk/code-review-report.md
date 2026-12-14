# Code Review Report — `server-typecheck-frontend-sdk` (urgent FU-001 of autobyteus-98)

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `b8485fcf1b..f38743e5da` outside `tickets/`.
  - That range has two files, in commits `51ed07d940` and `13bcadd85f`: `autobyteus-server-ts/tsconfig.tests.json` (+8/-1) and `TESTING.md:41` (one sentence).
- Trigger: the user's standing rule DEC-004 requires independent code review before merge. This is a user-selected review, not a reclassification. API/E2E runs on the direct route in parallel.
- Reviewed:
  - `requirements-doc.md` (SR-001, UC/REQ/AC-001..004, DEC-001..005), `design-spec.md`, `investigation-notes.md` (E1–E12), `design-review-report.md` (ARCH-REV-001 Pass)
  - `implementation-handoff.md` and `implementation-revision-record.md` (IR-001)
  - evidence IMP-01..IMP-13
  - the code: the SDK's `package.json` `exports`, `tsconfig.build.json`, `scripts/typecheck.mjs`, `scripts/integration-test-prerequisites.mjs`, and the integration tests that reach the SDK
- Classification: Small / Low (confirmed).

### Use Cases And Behavior Basis

| UC | Status | Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | A fresh clone with only a frozen install now passes: production errors 0, test files 848 in 275 (the baseline), and the SDK `dist` is absent before and after (IMP-02b). Base: 1 production TS2307 (IMP-01b) |
| UC-002 | Confirmed | With the SDK built: the same PASS and counts (IMP-04b). The result no longer depends on `dist`: with `dist` present, the name still resolves to `src/index.ts` (IMP-05) |
| UC-003 | Confirmed | A temporary misuse of the Brief Studio client is reported as a production TS2339 at `graphql-client.ts(143,33)`, and the gate fails (IMP-03). `isTestFile` (`typecheck.mjs:31-33`) classes `../applications/…` as production |

### Specific Checks Requested

1. **The three `paths` entries against `exports`.** They match exactly:
   - `.` → `src/index.ts`
   - `./computer-screen` → `src/computer-screen.ts`
   - `./agent-chat` → `src/agent-chat/index.ts`

   There is no wildcard, so a deep import that `exports` does not offer is still refused. IMP-06 resolves all three. The `/computer-screen` TS7016 for `@novnc/novnc` (its `src/novnc.d.ts` is outside the project) would appear only if a server test reached that entry, and none does (E4). This is the architecture reviewer's note, now measured.
2. **No inherited mapping lost.** `tsconfig.build.json` sets `"paths": {}`, so the tests project had no mappings. The new block replaces an empty object and drops nothing (for example, `autobyteus-ts` still resolves through its built package, as before). The paths resolve against `baseUrl: "."` (inherited from `tsconfig.json`), so the `../autobyteus-application-frontend-sdk/...` targets are correct.
3. **REQ-003, nothing else changed.** IMP-12's oracle: the product diff and the whole branch outside `tickets/` are exactly the two files. `git grep -n tsconfig.tests -- ':!tickets'` shows only `scripts/typecheck.mjs:23`, so the project has one reader. vitest (`tsconfig.json`), the build (`tsconfig.build.json`), prepare scripts, Docker and workflows are untouched.
4. **REQ-002, no weakening.** The diff adds no `exclude`, `@ts-ignore`/`@ts-expect-error`, `skipLibCheck` change, computed import, or `typecheck-baseline.json` change. The client stays a production file and is checked against the SDK's real source types (IMP-03).
5. **Docs.**
   - The TESTING.md sentence is accurate: "The tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build".
   - The comment's conclusion is accurate: "its public entries resolve to src here and the gate needs no SDK build". Its reasons are not; see CR-001.

### Structural Checks

- **Runtime correctness (category 1):** Pass. UC table above.
- **Data contract (category 2):** N/A. No data.
- **Spines (category 3):** Pass. The gate's prepare is unchanged; only resolution inside the tests project changes.
- **Ownership (category 4):** Pass.
  - The SDK's source and its `exports` remain the contract, and the mapping follows it (DEC-003).
  - The program now has one view of the SDK instead of two, its source, as the integration tests already used (E2).
- **Dependencies (category 5):** Pass.
  - No package edge: the server still does not declare the SDK.
  - IMP-10: `new reciprocal folder pairs: 0`, `review: no finding`.
  - DESIGN rule 5 is followed: the dependency on a build output is removed, not met by adding a build step.
- **Files and placement (categories 6–7):** Pass. One config file and its documented reader.
- **Naming and readability (category 8):** One `Low`, CR-001.
- **Legacy and cleanup (categories 9–10):** Pass. Nothing left behind.
- **Tests and readiness (category 11):** Pass.
  - The fresh-start (rule 12), built-tree, negative-probe and resolution proofs are all recorded.
  - The web typecheck stays at its baseline (IMP-07). Licensing, hygiene and the secret gate pass (IMP-08b/09b/13).
  - Not running `pnpm release:test` is justified: no release path runs this gate (E6), and the architecture review accepted that.

### Findings

#### CR-001: Low, category 8, Local Fix (implementation), optional before merge

- **Where:** `autobyteus-server-ts/tsconfig.tests.json:4-5`, the reasons in the new comment.
- **Problem:** the comment says "the server does not depend on it **or build it**, and **the one test** that reaches it compiles it from source". Neither reason is accurate:
  - The server's integration prerequisites do build the SDK (`scripts/integration-test-prerequisites.mjs:25,44-47`; investigation E3 says so). What doesn't build it is this gate's prepare.
  - Four integration tests reach the SDK's source by relative path: `application-agent-communication-ws`, `application-backend-custom-websocket`, `application-backend-mount-route-transport` and `brief-studio-imported-package`. Only one of them, `brief-studio-imported-package`, also reaches it by package name, through the generated client.
- **Consequence:** the comment is the REQ-004 explanation that a maintainer reads before touching the mapping or the integration prerequisites. As written, it suggests no server step builds the SDK and that a single test is involved. That is small, but it is a stated fact that is wrong.
- **Suggested wording:** "The frontend SDK is the exception: the server does not depend on it and this gate's prepare does not build it (only the integration prerequisites do). The tests that reach it already compile its source, so its public entries resolve to src here and the gate needs no SDK build."
- **Effect on the result:** it does not block the Pass.

### Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-001 (Low) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall **9.5/10**, `Pass` (no Medium or High; one Low).

### Follow-ups

None added. FU-001 (DESIGN rule 12 wording, recorded by Delivery from ARCH-REV-001) is outside this ticket.

### Recipient

`/api_e2e_engineer` (primary; its validation continues). `/implementation_engineer` (informational, with CR-001).

### Residual Risks

- If the SDK adds a public entry, this mapping must add it. The requirements state this (External Contracts) and the comment points to it.
- Delivery still runs the strict module-cycles check on the integrated commit and finalizes under DEC-005.
