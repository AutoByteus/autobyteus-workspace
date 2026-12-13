# Code Review Report — autobyteus-98 Round 3 `module-dependency-r3-trace`

## CRR-001: Failure-Origin Review of API-REV-001, API-05 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`. Review Scope: `N/A` (failure-origin round). No scorecard.
- Classification: Small / Low, direct route (IR-001). This round is the failure-origin exception; no source review was selected or requested.
- Commits: base `f711865e43`; product commit `51a0015b28`, tested on `219568725d`. Evidence at `241f106503`, report at `eac6281735`.
- Reviewed:
  - `requirements-doc.md` (AC-001), `design-spec.md`, `implementation-handoff.md`
  - `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md` (Cases, AC proof), `api-e2e-revision-record.md`, `follow-ups.md` (FU-001)
  - evidence: `API-05-candidate.log`, `API-05-base.log`
- Failing case: API-05, the fresh-start check for AC-001. In a clean clone with a frozen install, `pnpm -C autobyteus-server-ts typecheck` expected 0 production errors. It got 1: `TS2307` in `applications/brief-studio/frontend-src/generated/graphql-client.ts:1`, because `@autobyteus/application-frontend-sdk` has no `dist/index.d.ts`.

### Origin: a pre-existing problem in how the check is prepared, unrelated to this change (FU-001)

1. **The same result on base and candidate.** Both runs were fresh `--no-local` clones on the same isolated runner (no `node_modules`, no `dist`):
   - hygiene passed and licensing is consistent in both
   - server src: 0 errors in both
   - server tests: 849 errors in both, made of the same single production `TS2307` plus 848 test-file errors in 275 files (the baseline)
   - web: 0 production errors
   - Apart from timestamps and durations, the two logs differ in one line ("Done in 4s"), with no error difference.
2. **No causal path from the change.** The product diff is two lines:
   - `autobyteus-ts/src/agent/loop/agent-turn-runner.ts`
   - `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts`

   `git diff --stat f711865e43 HEAD` is empty for every input of the failure: `applications/brief-studio`, `autobyteus-application-frontend-sdk`, `autobyteus-server-ts/tests/integration/application-backend`, the server's `package.json` and tsconfigs, the root `package.json` and `pnpm-lock.yaml`.
3. **Mechanism.** The unchanged integration test (`brief-studio-imported-package.integration.test.ts:130`) brings Brief Studio's generated client into the server's tests project. That client imports the frontend SDK, whose types exist only after it is built. The server's `prepare:shared` does not build it. The prepared run (IMP-16) passes.
4. **AC-001 is not blocked.**
   - What AC-001 asks for, one production literal used by all three sites and resolving in the real build, is proven elsewhere: server src typecheck 0 errors on a fresh clone (this log), the built resolution checks (IMP-07/08/09), the graph comparison (API-02) and the clean Linux ARM64 build with packaged startup (API-06).
   - The red line is a test-project input this change never reaches.
   - So it is a follow-up, not this ticket's problem or a prerequisite.
5. **Review gap: none.** No code review was selected for this direct route, and the failure lies outside the change.

### The same problem came back in the next round

This is the same failure as Round 2's FU-001: same file, same missing package, same `prepare:shared` cause. A second round found it, because every fresh-start check of the server typecheck will hit it until it is fixed. The cause is ownership: no setup step owns building the workspace packages that the server's tests project reads. It is outside this ticket, so it stays a follow-up, not a Design Impact here. But it should be fixed once where it starts (the server's prepare step, or the test's dependency on the generated client), with DESIGN rule 12's build-only check. It should not be re-recorded every round. I recommend the Solution Designer make sure FU-001 becomes one dispatched Task rather than a recurring note.

### Follow-ups

- FU-001 (existing, recorded by API/E2E and sent by the Solution Designer). I added no new follow-up.

### Classification and route

- Pre-existing problem, unrelated to this change. No source or test fix in this ticket.
- Returned to `/api_e2e_engineer` with FU-001, to record API-05's typecheck line as out of scope.
- No rerun is needed. The strict check of the integrated graph stays with Delivery.
