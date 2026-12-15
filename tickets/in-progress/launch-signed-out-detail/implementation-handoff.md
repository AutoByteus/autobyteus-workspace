# Implementation handoff · autobyteus-124 · Task 98 Round 24

## Test Impact Plan

Before source or test edits: product base `f1128b47c5`, reviewed package through [SR-003](solution-revision-record.md) `54a4fa27ac`. S = `autobyteus-server-ts`. Read project DESIGN.md, TESTING.md, AGENTS.md (root and S), TEST-CATALOG.md and [investigation E1–E13](investigation-notes.md). Scoped with `pnpm test-catalog:files runtime-management agent-runs collaboration remote-collaboration app-runtime acp-runtime antigravity-runtime claude-runtime codex-runtime grok-runtime deepseek-runtime others`.

- **Search:** E9's grep over S/tests finds 19 files, not just SD-01's 11. Searched across tests including gates for the two filenames, check class, detail phrase, moved helper, two exports, error type, code and run-time text. No external consumer of the two exports or second caller of the helper. The extra code hit is Claude's session-event converter test.
- **runtime-management:** add one case in the existing signed-out block of `launch-usability-check.test.ts`. Keep the availability and runtime-only cases and the Codex facts case unchanged. Cover the exact five literal details via node facts while availability is enabled, including the three gaps (Claude, Grok and DeepSeek). Native AutoByteus is not signable. Run on base source and after moving the function.
- **collaboration / remote-collaboration:** keep resolver, model routing, runtime choice, exhaustion/defaults and remote receiver cases. The frames embedding this detail are unchanged. **agent-runs / app-runtime:** keep command and binding continuation coverage.
- **acp-runtime / antigravity-runtime / claude-runtime / codex-runtime / grok-runtime / deepseek-runtime:** keep backend factory, missing session, failure, session and replay expectations. No change to providers or sign-in detection. Run all 15 E9 unit files plus the extra converter. API/E2E owns E9's four E2E files: Grok replay runs ungated, contract stories and the Claude/Codex cases keep their gates off (SR-003).
- **others:** tracked imports, committed cycles, declaration and JS emit checks, both typechecks, catalog, licensing, artifact and secret checks. API/E2E owns independent broader selection.
- **Unaffected:** no tool, prompt, registration, availability, run-state, transport, configuration, client/UI, localization, storage, release or shared test infrastructure changes. No other group has a removed-name consumer. No tests removed, replaced or weakened. No live or full-suite runs in implementation.

## Upstream and implementation result

- **Initial IR-001** · [Revision record](implementation-revision-record.md). Worktree `/home/autobyteus/workspace/.codex/worktrees/launch-signed-out-detail`, branch `codex/launch-signed-out-detail` from `origin/personal` at `f1128b47c5`. Plan `fe61c54695` → test `74a7dba764` → production change `55fd331024`. Subsequent implementation commits contain only ticket records.
- [Approved SR-001](requirements-doc.md), [design SR-002](design-spec.md) in `baf9b4d4fb`; [solution handoff](solution-handoff.md), [investigation](investigation-notes.md), [SD-01](evidence/SD-01-measure.log) and [SD-02](evidence/SD-02-test-prototype.log) prototypes. [ARCH-REV-001](architecture-review-revision-record.md) / [review](design-review-report.md) at `19824535e8`: Pass, 9.95/10. The Solution Designer addressed AR-001 (Low, wording, counts and FU-001) in [SR-003](solution-revision-record.md), `54a4fa27ac`. No change to behavior, no code finding or rework trigger. Other supplements, CRR, API-REV and DR: N/A.
- **Small / Low confirmed** per design Task Size And Architectural Risk. One helper relocation, two unused exports made local and one test case. **Code Review** required under DEC-005 despite the ordinary direct route. Lightweight self-review completed below; no design escalation.

### Behavior trace

| ID | Production path and outcome |
| --- | --- |
| UC-001 · REQ-001/004/005 | `S/src/launch-preferences/launch-usability-check.ts` no longer imports agent-execution. `process-run-supervisor.ts` still builds the check. No new dependency. |
| UC-002 · REQ-002/003 | Collaborator add, delegation and launch → `LaunchUsabilityCheck.check` → `runtimeVerdict`. Signed-out availability or node facts still return the same unusable verdict, reason and parenthesized detail. `runtimeSignedOutDetail` and its comment now live before the workspace context declaration, private to the check. One literal table exercises all five external runtimes through facts with availability enabled. |
| UC-003 · REQ-002 | `S/src/agent-execution/domain/runtime-not-signed-in-error.ts` keeps the backend error code, run-time text and start error. Only the launch helper block was removed. No frame, refusal formatting, backend or client change. |

### Self-review, removal and data

- Scope Guardrail and Change Scope met. Dependency-direction refactor needed now: the function was owned by a module that never calls it. The pre-launch sentence must survive frames stripping punctuation; run-time failure text serves a different situation. Only the settings location is shared. [FU-001](follow-ups.md) records that existing overlap (two server sentences and two web localization strings); ownership of the hint is outside this ticket. No new follow-up or design principle exception.
- No alias, re-export, compatibility layer or stale path. Checked imports, exported names, references and entry points. `LaunchUsabilityResult` and `invalidModelMessage` have only local uses; both stay, now private. No barrel, namespace, dynamic or public package dependency on them. Remaining launch-preferences and error exports have readers. In a TypeScript identifier scan of both files and the test, the only import or named variable with no second in-file reference is `RUNTIME_NOT_SIGNED_IN`, which has external users. No other dead item found.
- 31 / 239 nonempty source lines (error/check; −10 and net +9). Assessed the longer file: the helper belongs alongside the check's other detail helpers, has one caller, and does not merit a new module (DEC-002). No file nears 500 or change approaches a 220-line delta.
- Data Contract: **Not Affected**. No schema, persistence, migration, frozen snapshot or wire change. Rendered frontend: **Not Applicable**, no client or wording change. Rule 12: one case in an existing test file, no new file, gate, config, generated input or cross-package import.

### Reproduction notes

Linux arm64, Node 22.23.5, pnpm 10.28.2, TypeScript 5.9.3, Vitest 4.1.12. `iso` = cleared environment, scratch HOME/TMPDIR, cached offline Corepack and isolated network namespace with loopback only. Reused the worktree's prepared dependencies, shared outputs and generated Prisma client; verified pinned engine checksums. Heavy jobs serialized; one Vitest worker. Test data only. No user node, user data or real provider credentials. No build output staged.

IMP-10 compares the Git sources against the exact allowed edits including whitespace and doc comment, then uses `ts.transpileModule` (ESNext target and module, comments removed). Compare UTF-8 buffers with the base error module minus the helper statement and the base check with its import replaced by that same statement without `export` and `invalidModelMessage` made local. The review's 1093→847 and 9065→9198 are **string lengths**. Because `→` occupies three UTF-8 bytes, byte counts are 1097→849 and 9065→9200. Both comparisons match exactly. The reference-count script was corrected to strip type annotation colons (e.g. `PROCESS_RUNTIME_EXHAUSTION:`), not a product change.

## Checks Run

Environment as above; see logs for exact commands, paths and timestamps. V = `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1 --reporter=verbose`. File counts come from verbose Vitest results.

| Check and evidence | Command or steps | Commit / environment | Code and criteria | Result / look for |
| --- | --- | --- | --- | --- |
| [IMP-01](evidence/IMP-01-before.excerpt.log) | V launch-usability-check.test.ts | 74a7dba764 / base source | facts and availability, AC-003 | Pass, 8/8 including the new literal table |
| [IMP-02](evidence/IMP-02-control.excerpt.log) | V same file, `-t "reports the exact launch detail"`, add one space after "isn't" in expected Grok detail | 74a7dba764 / temporary test mutation | exact wording, AC-003 | Pass, expected one failure (`AssertionError: grok_build`), restored and diff checked |
| [IMP-03](evidence/IMP-03-cycles.log) | `pnpm check:module-cycles --ticket` | 55fd331024 / committed trees | module edges, AC-001 | Pass, 84→83 / 224 / 258, only agent-execution ↔ launch-preferences gone, 0 new, `review: no finding` |
| [IMP-04](evidence/IMP-04-units.excerpt.log) | V 15 E9 unit files | 55fd331024 / worktree | launch, delegation and backend paths, AC-003/004 | Pass, 284/284, including all 8 launch checks |
| [IMP-05](evidence/IMP-05-extra.excerpt.log) | V claude-session-event-converter and tracked-imports | 55fd331024 / worktree | code propagation and imports | Pass, 40/40 |
| [IMP-06](evidence/IMP-06-emit.log) | `pnpm -C autobyteus-server-ts exec tsc -p tsconfig.build.json --emitDeclarationOnly --outDir <scratch> --pretty false` | 55fd331024 / scratch output | declarations, AC-002 | Pass, zero diagnostics, `# exit 0`; declaration excerpts in IMP-10 |
| [IMP-07](evidence/IMP-07-server.log) | `pnpm -C autobyteus-server-ts typecheck` | 55fd331024 / worktree | server, AC-004 | Pass, 0 production; test baseline 848 in 275 files |
| [IMP-08](evidence/IMP-08-web.log) | `pnpm -C autobyteus-web typecheck` | 55fd331024 / worktree | web and cross-package imports | Pass, 0 production; test baseline 85 in 35 files |
| [IMP-09a](evidence/IMP-09a-catalog.log) | `pnpm check:test-catalog` | 55fd331024 / worktree | catalog | Pass, 3655 files in 65 groups |
| [IMP-09b](evidence/IMP-09b-license.log) | `python3 scripts/check_licensing.py` | 55fd331024 / worktree | licensing | Pass, 10028 files |
| [IMP-09c](evidence/IMP-09c-hygiene.log) | `python3 scripts/check_repository_artifact_hygiene.py` | 55fd331024 / worktree | artifacts | Pass, 125517 files |
| [IMP-10](evidence/IMP-10-proof.log) | Diff, import/reference searches, TS source, JS and d.ts comparisons above | 55fd331024 / vs f1128b47c5 and 74a7dba764 | scope and emit, AC-001/002 | Pass, no back import, only two source files and one test, both `PASS exact expected JS` |
| [IMP-11](evidence/IMP-11-secret.log) | `bash scripts/check_secrets.sh f1128b47c5..HEAD` | f67e03698d / worktree | seven commits through IR-001 and IMP-01–10 evidence | Pass, `secret gate: PASS (no secrets found)` |

## Remaining validation

- No base merge or rebase. No known implementation risk beyond the unchanged shared settings hint. Diff checks for implementation and product changes are clean; three upstream whitespace flags in the SD-01 trial diff are unchanged.
- Independent Code Review first, then API/E2E's independent coverage assessment. **AC-004 E2E portion outstanding**: reuse IMP-04 for the 15 unit files and cover the four E9 E2E files below with normal gates. The architecture trial was not on this committed implementation. The E2E subset, broader suites and remaining `others` and web guards are for API/E2E. No live providers, UI sessions or broader runs here; no GraphQL operation or contract package changed.
  - tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts
  - tests/e2e/runtime/claude-runtime/claude-agent-auth-marker-reply.e2e.test.ts
  - tests/e2e/runtime/codex-runtime/codex-not-signed-in.e2e.test.ts
  - tests/e2e/runtime/grok-runtime/grok-build-runtime-replay.e2e.test.ts
- No push, merge, release, version, publish or tag by implementation. Delivery owns integration with `personal` after validation.
