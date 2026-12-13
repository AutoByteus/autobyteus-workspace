# Code Review Report — autobyteus-98 Round 3 `module-dependency-r3-trace`

## CRR-002: User-requested Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `f711865e43..51a0015b28`.
- Trigger: the user asked for a code review of Round 3 ("you should definitely review the code").
  - This is an addition to the direct Small / Low route (IR-001); it does not reclassify the risk.
  - API/E2E had already passed (API-REV-002), and Delivery has refreshed the branch (`cec4736bc0`).
- Reviewed:
  - `requirements-doc.md` (SR-001, UC-001..004, AC-001..004, DEC-001..003), `design-spec.md` (SR-002), `implementation-handoff.md` (IR-001)
  - evidence IMP-01/03/04/05/07/08/09/17, API-02, API-06
  - the code at `51a0015b28`
  - the base refresh: `git diff f711865e43 959831e764` touches none of `autobyteus-ts/src/memory`, `autobyteus-ts/src/agent/loop`, `autobyteus-server-ts/src/agent-work-journal` or `autobyteus-ts/package.json`, and the three product files are identical at `cec4736bc0`
- Classification: Small / Low (confirmed: 2 files, +4/-2).

### Use Cases And Behavior Basis

| UC | Status | Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `git grep "operation_boundary"` over production sources finds exactly one site: `autobyteus-ts/src/memory/operation-boundary-trace.ts:3`. The writer (`agent-turn-runner.ts:20,126`) and the journal (`non-tool-record-lines.ts:1,68`) import `OPERATION_BOUNDARY_TRACE_TYPE`. The leaf's only import is `import type { RawTraceItem }`, so it has no outgoing runtime edge (IMP-05). |
| UC-002 | Confirmed | Only the `traceType` value at `:126` changed. Everything else in the block (`:107-138`) is byte-identical: the memory guard, the tool-fact and pending-call settlement before the append, `sourceEvent`, projection, notify, status and return. |
| UC-003 | Confirmed (passing through) | The selector `getOperationBoundaryNoteContent` is untouched and already used the constant. Type, turn and event are all still required. |
| UC-004 | Confirmed | The case label is now the constant with the same value. `interruptionLine`, the dispatch order and the generic `Record (...)` fallback are unchanged. Old records stored with the literal still match, because the value is identical (IMP-07: old vs new journal output equal). |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- |
| C-1 | The server imports the deep path `autobyteus-ts/memory/operation-boundary-trace.js`, not a barrel | REQ-001, design rule 2 | Reject | — | `autobyteus-ts` exports `"./*": "./dist/*"`, and the server already uses this form, including `SYSTEM_INSTRUCTION_TRACE_TYPE` in `turn-failure-records.ts:2`. Real-build resolution is proven: fresh-clone server src 0 errors (API-05), IMP-07 built probe, and the API-06 packaged startup |
| C-2 | The journal switch now mixes one constant with string literals for other trace types | — | Reject (this ticket) | — | The approved method is one trace fact at a time (DEC-001). The other literals are outside the Scope Guardrail (see C-3) |
| C-3 | Other repeated trace facts remain, with the same kind of drift risk: `"system_instruction"` (`non-tool-record-lines.ts:70`; core owns `SYSTEM_INSTRUCTION_TRACE_TYPE`), `"output_limit_recovery"` (`:73`; core owns `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE`), and `'llm_request_recovery'`, written as a literal in core `llm-request-recovery.ts:97` with no constant. If one drifts, a record that should be hidden would show in the journal as a generic `Record (...)` with its content, for example a system instruction's text | The same contract as UC-004 / REQ-004, for other trace kinds | Promote | Follow-up | The Scope Guardrail limits this round to "only the identity of this single trace kind". Recorded as FU-002 in `follow-ups.md` (part of the parent ticket's FU-002, "repeated trace facts") |
| C-4 | The interruption's `sourceEvent` `'AgentTurnInterruptedEvent'` is still written as a literal by the runner (`:121,:128`), defaulted in `memory-manager.ts:393`, matched as a literal by the selector (`operation-boundary-trace.ts:11`), and repeated in server `tool-result-interruption.ts:24`. A drift between the writer and the selector would make the next prompt miss the cancellation note, the same risk this round addressed for the type | UC-003 risk | Promote | Follow-up | Event names are explicitly out of scope. Recorded in FU-002 |
| C-5 | No test changed | AC-001..004 | Reject | — | Intentional (DEC-002): 15 test sites keep the literal as an independent check, so a change to the constant alone would be caught. IMP-08 (114) and IMP-09 (63) pass on the real paths |

### Structural Checks

- **Runtime (category 1):** Pass. UC table above.
- **Data contract and persistence (category 2):** Pass. The stored value is identical, so no migration is needed (IMP-07: bytes equal to the old literal schema).
- **Spine (category 3):** Pass. P1, P2 and P3 keep their owners and order. The runner never calls the journal.
- **Ownership and duplication (category 4):** Pass.
  - Memory owns the stored name.
  - The runner owns when to write it.
  - The selector owns whether a note reaches the prompt.
  - The renderer owns what readers see.
  - Both copies of the name were removed, and no shared predicate merges the two different reader decisions. This matches the design.
- **Dependencies (category 5):** Pass.
  - IMP-04 `--ticket`: no new or removed pairs, no warnings. Pairs stay at 94 / 231 / 265.
  - IMP-05: the only new value edges are the runner → leaf and the server → the core leaf. The leaf has no outgoing runtime edge, so it adds no cycle. The server → `autobyteus-ts` package direction already existed (417 → 418 value imports).
  - API-02 repeats the result on the tested commit.
- **Interfaces, files, naming (categories 6–8):** Pass. No new interface, file or name.
- **Legacy and cleanup (categories 9–10):** Pass. No alias, fallback or dual dispatch, and both literal copies are removed.
- **Tests and readiness (category 11):** Pass. See C-5. API/E2E already passed (API-REV-002).

Source size: runner 339 → 340, journal 74 → 75 non-blank lines. Both are well under the limits.

### Review Scorecard

Every category scores 10. Overall **10/10**, `Pass`. No findings for this ticket; FU-002 is a follow-up.

### Follow-ups

- FU-002, added by this review: the remaining repeated trace-type and source-event literals (C-3, C-4). It is not urgent, and it is the natural next "one fact at a time" round.

### Recipient

`/delivery_engineer`, which holds the ticket. The Solution Designer sends FU-002 when the ticket leaves the team.

---

## CRR-001: Failure-Origin Review of API-REV-001, API-05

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
