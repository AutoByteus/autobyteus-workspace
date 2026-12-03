# Design Spec

## Solution And Approval Basis

- SR: `SR-001` · Requirements `requirements-doc.md` SR-001 (REQ-001..006, AC-001..008), Solution Designer within the direction, user informed 2026-12-03 · User approval of design: `Not required` · Status: `Ready`
- Investigation notes: `tickets/in-progress/agy-live-model-706/investigation-notes.md`
- Authorities read (2026-12-03): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `TESTING.md` · Conflicts: none

## Current-State Read

Each live AGY suite chooses its model itself (constants, env defaults, preference pickers with a first-offered fallback) under two env names. Nothing checks that a run actually ran on AGY with that model, except 701's `delegated-copy-live-gate.ts`, which asserts its copy's runtime. Product behavior (refusal of a standalone run with an unoffered model; fallback of a copy with passive notes) is unchanged by this ticket.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium` — one new shared test helper and small edits across roughly a dozen live suites and two helpers; within test ownership.
- Architectural risk: `Low` — test code only; public surfaces; no product change.
- Escalation trigger: a product defect found by step 4 (stop, report); Hydrogen unusable on the sample (switch per DEC-001, record).

## Architecture Investigation Evidence

See investigation notes Source Log (model list, the suites' model sources, scripted vs live classification, product notes and unit tests).

## Intended Change

Add `autobyteus-server-ts/tests/e2e/helpers/agy-live-model.ts` owning the live AGY model and its checks; make every live AGY path use it; prove the check red with the retired model and a sample green; answer the product question with evidence.

## Change Scope (Mandatory)

- In scope: UC-001..UC-004; the new helper; the live AGY suites and helpers listed in the notes (final list in the implementation handoff); 701's `delegated-copy-live-gate.ts` and its AGY gate use the shared constant and check.
- Derived consumers: `N/A`.
- Deliberately left alone: scripted AGY suites and the fixture CLI; historical-data fixtures; Gemini API suites (FU-001); product source.
- Follow-ups: FU-001.

## Task Design Health Assessment (Mandatory)

- Posture: `Bug Fix` (test). Design issue: `Yes` (test code): one policy ("which AGY model a live test uses, and that it really ran on it") repeated across suites with drifting names and silent fallbacks → **Repeated coordination** (Principle 13) and **Behavior by absence** (a picker's `?? models[0]` decides by a missing preference). Response: one owner, the shared helper; pickers removed. Not an empty layer: it owns the default, the override, the offered-model preflight and the launch comparison, used by many suites.
- Root cause: `Duplicated Policy Or Coordination`. Refactor now: `Yes` (this change).

## Data Contract / Persisted Data

`Not Affected`.

## Spines

- DS-001 (preflight): `suite beforeAll → requireOfferedAgyModel(graphql or server) → the server's Antigravity model catalog (as the product reads it from agy) → offered? continue : throw "AGY model <m> is not offered by the installed agy (agy models); set AGY_E2E_MODEL"`.
- DS-002 (launch check): `suite creates a run or a copy → reads its launch (run tree row `launch` for copies; the run's own launch/resume config for standalone runs) → expectAgyLaunch(launch) → runtimeKind antigravity_cli and model = AGY_LIVE_MODEL, else throw with the fallback's layer, reason and detail`.

## Ownership Map

- `agy-live-model.ts`: `AGY_LIVE_MODEL` (`process.env.AGY_E2E_MODEL?.trim() || "gemini-4-hydrogen-medium"`), `requireOfferedAgyModel`, `expectAgyLaunch`. No suite-specific logic. A failure is a thrown error (a failed test), never a skip.
- Suites: call both checks on their live AGY path; keep their own assertions.
- `delegated-copy-live-gate.ts`: its existing runtime assertion calls `expectAgyLaunch` when the worker is AGY (one comparison owner).

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Per-suite AGY model constants and env defaults | Duplicated policy | `AGY_LIVE_MODEL` |
| `AGY_E2E_TOOL_MODEL` in touched suites and headers | Second name for one setting | `AGY_E2E_MODEL` |
| Preference pickers' first-offered fallback for AGY | Behavior by absence | Preflight + constant |

## Dependency Rules

Suites → `agy-live-model.ts` → the in-process server's GraphQL (or the server's catalog service the suites already use) → public surfaces. Collaborators passed as arguments.

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| A suite | `beforeAll: await requireOfferedAgyModel(graphql)`; create with `llmModelIdentifier: AGY_LIVE_MODEL`; after creation `expectAgyLaunch(await launchOf(runId))` | `const MODEL = "gemini-…"`; `preferred(...) ?? models[0]` |
| Red proof | `AGY_E2E_MODEL=gemini-3.8-flash-high` → the suite fails in `beforeAll` with the reason, no inference spent | A skip |

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| Keep `AGY_E2E_TOOL_MODEL` as an alias | Rejected (one name) |

## Change Sequence

1. Helper; typecheck.
2. Classify every suite naming an AGY model (live / scripted / both / historical data / Gemini API); move live paths to the helper; 701's helper uses `expectAgyLaunch`.
3. Red run: one live suite with the retired model fails at preflight (no inference).
4. Sample green (DEC-003), one at a time at load ≤ 40.
5. Step 4 evidence: scripted run(s) with `agy-failure-cli.mjs` where the copy's default model is not offered (delegator's `launch_notes`, tree fallback, copy conversation), and a standalone start / stopped-run resume with an unoffered model (the refusal text); plus the unit tests named in the requirements. No product change.
6. Server typecheck at its baseline.

## Risks

- Hydrogen compliance (DEC-001 fallback). Cost: three live runs plus scripted ones. The AGY host login adds conversations to the user's history (stated).

## Guidance For Implementation

- Product defect from step 4: stop, report to the Solution Designer (urgent if a run changes runtime with no record anywhere).
- Founder's rules: one result per round then stop; stop background tasks before routing; one committed tree per validation round; no Docker against the real daemon.
