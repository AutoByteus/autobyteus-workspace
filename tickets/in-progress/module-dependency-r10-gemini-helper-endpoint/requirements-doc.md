# Round 10 · Core's Gemini client helper stops importing llm

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task **autobyteus-105** (part of autobyteus-98). Base origin/personal `1100d70291`.
- Evidence: investigation-notes.md E1–E8.

## Problem And Desired Outcome

`utils/gemini-helper.ts` builds the Google GenAI client for the Gemini LLM and the Gemini image, audio and video clients. For the LLM's relay endpoint it imports `providerAddressThrough` and `LLMEndpoint` from `llm/`, while `llm/` already uses `utils/` (E1, E2). Every other LLM client computes its own relay address (E3). The import makes llm ↔ utils a two-way pair at every depth (E5).

Desired: the helper takes the final address as a plain base URL; GeminiLLM computes it like its siblings; behavior identical; the pair disappears at depths 1–3 with none added.

## Stakeholders, Actors And Outcomes

- Core maintainers: one-way layering; one place per provider computes its relay address.
- Users of Gemini through a relay or directly: no change.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Maintainer follows core folder dependencies | utils → llm (E1); llm → utils | utils → nothing in llm; pair removed at D1–D3; none added | Supported Normal Scenario · 105 done-when |
| UC-002 | System · Refactored | GeminiLLM with an endpoint, AI Studio runtime | Calls `<relay base>/v1beta/models/<model>:generateContent`; single-attempt retry when asked (E1, E7) | Identical | Supported Normal Scenario · E7 |
| UC-003 | System · Refactored | GeminiLLM with an endpoint, Vertex Express or Vertex Project runtime | `GEMINI_ENDPOINT_NEEDS_AI_STUDIO`, before any key resolution or client construction (E1) | Identical | Supported Normal Scenario · E1, E7 |
| UC-004 | System · Refactored | Any Gemini client without an endpoint (LLM, image, audio, video) | Constructor options per runtime; single-attempt retry options when asked (E1, E7) | Identical | Supported Normal Scenario · E7 |

### Rejected Or Unclear Scenarios

- Moving `LLMEndpoint`/`providerAddressThrough` into utils: 12 llm importers change and the LLM concept would live in utils.
- Moving the helper into llm: the multimedia clients would then import llm for a Google client builder.

## Scope Guardrail (Mandatory)

### In Scope

- `utils/gemini-helper.ts` transport option; `llm/api/gemini-llm.ts` computing the address; direct helper tests.

### Out Of Scope

- `llm/llm-endpoint.ts`, the other LLM clients, the multimedia clients, the factory, public exports other than the helper's option name, rule files, publish, version or tag, real provider calls.

### Non-Goals

- Relay support for Vertex or for the multimedia clients.

### Preserved Behavior Boundary

- Same relay address, same refusal (error text and timing: before key resolution and construction), same retry options, same options without an endpoint, same `runtimeInfo`.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `utils/` imports nothing from `llm/`. `initializeGeminiClientWithRuntime`'s transport takes `baseUrl?: string` (the address calls go to instead of Google's; AI Studio only) instead of `endpoint?: LLMEndpoint`. GeminiLLM computes it with `providerAddressThrough('https://generativelanguage.googleapis.com', endpoint)` when it has an endpoint. The image, audio and video clients and all other files are unchanged in behavior. | E1–E3, E6 · DEC-002 |
| REQ-002 | UC-001 | The 98 module-cycle check shows llm ↔ utils removed at depths 1, 2 and 3 and no pair added. | E5 |
| REQ-003 | UC-002–004 | Behavior identical. The helper tests the base URL for presence (`!== undefined`), so the refusal and the AI Studio options keep their current behavior also for an endpoint whose base is empty (E4). | E1, E4, E7 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep -n "/llm/" -- autobyteus-ts/src/utils` finds nothing. The diff under `autobyteus-ts/src` touches only `utils/gemini-helper.ts` (import removed; option `baseUrl?: string`; presence test; AI Studio `httpOptions.baseUrl` from the option) and `llm/api/gemini-llm.ts` (computes and passes `baseUrl`). Core build and type check pass; the multimedia clients are unchanged. | Source inspection, build |
| AC-002 | REQ-002 · UC-001 | `pnpm check:module-cycles --ticket` (and strict on the integrated merge): llm ↔ utils gone at D1–D3, 0 new, no finding; compared with evidence/SD-01. | Graph check |
| AC-003 | REQ-003 · UC-002–004 | Existing tests pass unchanged: `llm-endpoint-requests.test.ts` (Gemini relay path :64–65; Vertex refusal :78–81), `gemini-helper.test.ts`, the multimedia Gemini client and factory tests. New direct helper tests in `tests/unit/utils/gemini-helper.test.ts`: (a) AI Studio with `baseUrl` → constructor `{ httpOptions: { baseUrl }, apiKey }`; with `singleAttempt` too → `{ httpOptions: { retryOptions: { attempts: 1 }, baseUrl }, apiKey }`; (b) Vertex Express and Vertex Project with `baseUrl` → rejects `GEMINI_ENDPOINT_NEEDS_AI_STUDIO`, no key resolved, no client constructed; (c) `singleAttempt` without `baseUrl`, for each configured runtime → `httpOptions: { retryOptions: { attempts: 1 } }`; (d) `baseUrl: ''` counts as given (Vertex refuses; AI Studio passes `baseUrl: ''`). Plus one GeminiLLM-level assertion that a relay base with a trailing slash yields the same request URL as without (the address is computed by `providerAddressThrough`). The new helper tests also run against the base's helper with the old option (`endpoint: { baseUrl }` mapped to the same expected options), recorded, to show identical results. | Unit tests; base parity run |
| AC-004 | REQ-001–003 | Core build passes; server typecheck unchanged (server does not use the helper, E6); no package.json version, publish or tag change; no doc names the module (E8). | Gates, doc check |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- utils stays free of llm imports.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

- The helper's option rename is visible through `src/index.ts`, but autobyteus-ts is not published and has no caller of the helper outside itself (E6).

## Supplemental Artifacts

None.

## Assumptions

- None beyond E5.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "Round 10 please", within "you decide … slowly and steady". analysis rank 4 "core endpoint policy". Task autobyteus-105's done-when and constraints adopted verbatim. No release, publish, version or tag. | User; Task 105 · Decided |
| DEC-002 | GeminiLLM owns its relay address like the nine other LLM clients; the helper stays a Google client builder shared by LLM and multimedia, taking a plain base URL. The refusal stays in the helper (it is where the runtime selection is known), keyed on the base URL's presence. | Solution Designer · Decided |
| DEC-003 | Direct tests go into the existing `tests/unit/utils/gemini-helper.test.ts`; the GeminiLLM-level check into `llm-endpoint-requests.test.ts`. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 105: re-fetch before the merge; tell the Project Task Manager the merge commit. | User; Task 105 · Applies |

## Traceability

UC-001 → REQ-001, REQ-002 → AC-001, AC-002; UC-002–004 → REQ-003 → AC-003; all → AC-004.

## Architecture Phase Input

- DEC-002, DEC-003, E4 (presence test), E5 (measured).

## Readiness Check

### Content Ready For Approval

- Effect measured; callers, siblings, exposure and coverage mapped.

### Approved Basis Ready For Design

- Yes. SR-001.
