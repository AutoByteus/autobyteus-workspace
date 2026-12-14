# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/server-typecheck-frontend-sdk/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/server-typecheck-frontend-sdk/investigation-notes.md` (E1–E12; E1 and E8–E10 measured in a fresh clone)
- Upstream Solution Revision Record: `tickets/in-progress/server-typecheck-frontend-sdk/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/server-typecheck-frontend-sdk/design-spec.md` (SR-002, commit `e558d5c6e6`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/server-typecheck-frontend-sdk/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. The task is Small/Low; the review runs under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `b8485fcf1b`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk`, branch `codex/server-typecheck-frontend-sdk`, HEAD `e558d5c6e6` (ticket documents only).
  - S = `autobyteus-server-ts`, SDK = `autobyteus-application-frontend-sdk`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one config file and one TESTING.md sentence. There is no runtime code, data, or build or release path. The changed file has one reader (E5, which I verified).
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the gate's result does not depend on the SDK `dist`, and the gate gains no build step.
  - REQ-002: the Brief Studio client stays checked as a production file against the SDK's real types.
  - REQ-003: only the tests project changes.
  - REQ-004: the two texts say so.
  - DEC-002 chooses option B (read the SDK from source). DEC-003 maps all three public entries.
- Relevant existing behavior and evidence confirmed:
  - `S/tsconfig.tests.json` extends `tsconfig.build.json`, which sets `"paths": {}` over `tsconfig.json`'s `baseUrl "."` and `autobyteus-ts` mappings.
  - Its only reader is `S/scripts/typecheck.mjs:23` (`git grep tsconfig.tests`, excluding `tickets/`).
  - `brief-studio-imported-package.integration.test.ts:129–137` imports both `graphql-client.ts` and `…/frontend-sdk/src/index.ts` by literal path.
  - `graphql-client.ts:1` is `import type { ApplicationClient } from "@autobyteus/application-frontend-sdk"`.
  - The SDK's `exports` (`package.json:36–49`) define three entries, `.`, `./computer-screen` and `./agent-chat`, whose types point to `dist`. Their sources `src/index.ts`, `src/computer-screen.ts` and `src/agent-chat/index.ts` exist.
  - `prepare:shared` (`S/package.json:15`) builds core, contracts and the backend SDK, but not the frontend SDK.
- Scope guardrail confirmed:
  - In scope: the tests project's resolution, plus TESTING.md:41 and the file's own comment.
  - Out of scope: the build, vitest, scripts, baseline, web, Docker and workflows.
  - Preserved: build output, test runtime, release paths.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.
- Use cases missing from the design: none. I considered the server build, vitest, the web typecheck and the desktop or Docker release. None reads the changed file (below), so none is a use case of this change.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (clean tree → PASS) | Changed | Pass | Pass (E1 measured) | Pass (DS-001) | Confirmed | None |
| UC-002 (with or without SDK `dist` → same result) | Unchanged result | Pass | Pass (E9) | Pass (DS-001: `paths` takes precedence over `exports`) | Confirmed | None |
| UC-003 (misuse caught as a production error) | Kept coverage | Pass | Pass (E10) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

None. `solution-handoff.md` is the routing note and agrees with the core artifacts.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec "Task Design Health Assessment" | None |
| Root cause explicit | Pass | A gate reads a build output that its prepare step does not make (the anti-pattern of DESIGN.md rule 12). Within the program, the SDK is seen twice: from source by the test, and from `dist` by the client (E2). | None |
| Decision explicit | Pass | Remove the read instead of adding a build (DEC-002) | None |
| Decision supported | Pass | E8–E10 measured. Option A's cost is traced: `prepare:shared` also runs before `build`, `pretest` and the Docker `prebuild`. | None |

## Data Contract Verdict

`N/A`. No stored or exchanged data.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 (gate run: prepare → typecheck.mjs → tests project → resolution → baseline → result) | Pass | Pass | Pass (`typecheck.mjs` runs the gate; `tsconfig.tests.json` owns resolution) | Pass | Pass | Pass (baseline unchanged) | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| SDK public entries (`exports`) | Pass | Pass | Pass | Pass | Only the three public entries are mapped. There is no wildcard, so deep imports stay impossible, as `exports` already makes them. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Resolve a workspace package to source in one type project | Pass | Pass | N/A (reuses `paths`, the same mechanism `S/tsconfig.json:21–23` uses for `autobyteus-ts`) | Pass | |
| Build the frontend SDK for the gate | Pass | Pass (not reused) | N/A | Pass | `integration-test-prerequisites.mjs` builds it for the integration *runtime*. The gate needs types only, and the client's import is `import type`. |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Which SDK declarations the tests program reads | Today two: the test's source import (`integration.test.ts:136`) and the client's package name → `dist` | One, the source, through `tsconfig.tests.json` | Pass | None after the change; the "two views" overlap is removed |
| Build outputs the gate reads | `prepare:source` → `prepare:shared` | Unchanged, one owner (rule 12) | Pass | None. The frontend SDK leaves this list instead of growing it. The SDK's own import of contracts resolves to the contracts `dist` that `prepare:shared` already builds (E11), as before. |
| Public entry list | SDK `package.json` `exports` | SDK owns it; the mapping follows it | Pass | A new entry needs a new line, and a missing one fails loudly with TS2307 on a tree without a `dist` (R1) |

## Dependency Graph Verdict

No source file and no import changes, so the module graph of the current code is unaffected. I did not rerun the module-cycle checker, because it parses imports, not tsconfig resolution. At type level, the tests program's dependency on the SDK source already exists (E2: the test imports `src/index.ts`). The change redirects the client's type-only import to that same source. No package edge is added: the server's `package.json` still does not declare the SDK (REQ-003).

The planned graph is explicit: `Pass`. The design names the three mappings exactly, lists everything that stays unchanged, and introduces no process-wide binding.

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | No imports change | — | Pass |
| Back-edge against a spine | No | — | — | Pass |
| Shared/lower depending on higher | No | The server's src project is unchanged; only the tests project reads the SDK source | — | Pass |
| Boundary bypass | No | Public entries only | — | Pass |
| Hidden dependency | No (it removes one) | The gate's hidden reliance on a developer-built `dist` is removed | The read moves to the source the program already holds | Pass |
| Unused or missing edge | No | The `./computer-screen` and `./agent-chat` mappings are not reached today (E4). They are kept by DEC-003 so that no entry resolves from `dist`, and they cost nothing when unreached. | — | Pass. The DEC-003 deviation is recorded and its reason holds. |

The design's claim that the file has a single reader, and is not a release input, was checked with grep, as follows: `Pass`.
- `git grep tsconfig.tests` finds only `typecheck.mjs:23`.
- No `.github` workflow and no Dockerfile runs a typecheck.
- `scripts/application-sdk/verify-packed-packages.mjs` typechecks a generated starter, not the server.
- `build:electron` runs the web typecheck, whose `tsconfig.cross-package-tests.json` extends the web `tsconfig.json` and lists seven web files. It never reads `S/tsconfig.tests.json`, the Brief Studio client or the frontend SDK.

### DESIGN.md rule 12 (the point you asked about)

- **What the gate reads, who builds it, and the single owner of that build:** stated and correct. The list loses the frontend SDK; `prepare:source` stays the only builder.
- **Fresh-start proof:** AC-001, required.
- **Build-only release run:** the design records why it does not apply. The rule's text ("for a change to a build step or gate") would cover any gate. Its stated purpose is narrower: "a gate that passes [locally] can fail on the runner". That failure can only happen where a release runner executes the changed gate. No release path reads `tsconfig.tests.json`, so `pnpm release:test` would never run the changed file and could prove nothing about it. The clean-clone run in AC-001 is the proof that serves the rule's purpose here. Verdict: `Pass — deviation recorded, reason holds` (design-spec, "DESIGN.md Rule 12 Obligations"). AC-004 rechecks the single-reader fact on the final branch, which guards against the premise changing.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| The three `paths` entries ↔ the SDK `exports` | Pass | Pass | Pass (exact specifiers, no wildcards) | Low | Pass |

Empty indirection check: `N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server type-gate configuration | Pass | Pass | Pass | Pass | The tests project owns resolution for its own program. `tsconfig.build.json` and `tsconfig.json` are untouched, so the build and vitest are unaffected. |

## Reusable Owned Structures Verdict

`N/A`. None introduced.

## Shared Structure Tightness Verdict

`N/A`. Principle 9 (one name per concept): `Pass` ("tests project", "frontend SDK").

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tsconfig.tests.json` | Pass | Pass | N/A | Pass | One documented exception to "build policy", with its reason in the header comment |
| `TESTING.md` row "Server typecheck" (:41) | Pass | Pass | N/A | Pass | "It builds the shared packages first" stays true |

## Subsystem / Folder / File Placement Verdict

`N/A`. No files move.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The gate's read of the SDK `dist` | Pass | Pass (SDK source) | Pass | Pass | Removed, not kept alongside. There is no fallback and none is possible, because `paths` takes precedence. |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| SDK resolution in the tests project | No | Pass | Pass | The partial mapping and the "build it as well" alternatives were rejected, with reasons |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Edit two files, then run AC-001 to AC-004 and the web typecheck once | Pass | Pass (the AC-003 probe is reverted and never committed) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The target `tsconfig.tests.json` | Yes | Pass (exact entries) | Pass (partial map; build in addition) | Pass | |

## Design Walk Verdict

`Pass`. My walk:

1. **Clean tree.** `pretypecheck` builds core, contracts, the backend SDK and the Prisma client. The `server src` project, under `tsconfig.build.json`, is unchanged and reports 0 errors. The tests project reaches the client. Its `import type` maps to `SDK/src/index.ts`, the same file the test imports, so the program has one view of the SDK. The SDK's import of contracts resolves to the contracts `dist`, which `prepare:shared` built. The result is 848/275, which is the baseline, so the gate passes (E8).
2. **Stale or present `dist`.** `paths` takes precedence over the package `exports`, so the `dist` is never read, and the result is the same (UC-002).
3. **Misuse.** A misuse of `ApplicationClient` is reported as a production error (E10).
4. **Inheritance.** The new `paths` replaces the inherited empty `paths`. `baseUrl "."` is still inherited from `tsconfig.json`, which is the same directory as the config file. `autobyteus-ts` keeps resolving through its `dist`, so the "build policy" for every other package is unchanged.
5. **Other readers.** The server build, vitest, the web typecheck and Docker never read the file.

No rule is left for implementation to decide.

## Material Premise Validation

None needed for a finding. I considered whether a server test could reach `@autobyteus/application-frontend-sdk/computer-screen`. Today nothing does (E4), so this is not reachable and there is no finding. See Residual Risks.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (no data) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`. An independent code review is required before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **The mapping for `./computer-screen` is not exercised.** `SDK/src/computer-screen.ts:1` imports `@novnc/novnc`. Its types come only from the ambient `SDK/src/novnc.d.ts`, which the SDK's own `include: ["src/**/*"]` picks up but the server tests project does not. If a later server test reaches that entry, the gate fails loudly, most likely with TS7016 at that import. It cannot pass silently. The fix then is to add `../autobyteus-application-frontend-sdk/src/novnc.d.ts` to the tests project. This adds to R1 in the investigation notes. It is not reachable today, so it is not a finding.
- **Rule 12 wording (suggestion only).** DESIGN.md rule 12 says the release run applies "for a change to a build step or gate". This ticket shows that the run matters only when a release path executes the changed gate or build. Whether to clarify the rule's text is the Solution Designer's call as owner of DESIGN.md. It is not a finding and not part of this ticket.
- **AC-001 must be measured with all three mappings.** E8 measured `.` only, and E10 measured three mappings with the misuse probe applied.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (no premise needed for a finding)
- Score: overall 10.0/10; no category below 10
- Notes:
  - DEC-002 (option B) and DEC-003 (all three entries) are sound against the code.
  - Rule 12's build-only release run does not apply: no release path reads the changed file. The deviation is recorded and its reason holds.
