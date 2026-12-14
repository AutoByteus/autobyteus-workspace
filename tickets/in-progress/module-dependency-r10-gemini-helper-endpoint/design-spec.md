# Design Spec · Round 10 · GeminiLLM computes its relay address; the Gemini client helper takes a base URL

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-105.
- Evidence: investigation-notes.md E1–E8 (E5 measured).
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

`initializeGeminiClientWithRuntime` (utils) builds a `GoogleGenAI` client for a runtime selection. Besides that it knows the LLM relay concept: it takes an `LLMEndpoint`, refuses it for Vertex, and turns it into an address with `providerAddressThrough` (E1). Every other LLM client computes its relay address itself (E3). The helper's knowledge of the endpoint is the only utils → llm edge.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two source files (about 10 lines) plus tests.
- **architectural_risk: Low.** Same requests, same refusal, same options (E1, E4, E7); graph effect measured (E5); no published API, build, gate or data change (E6).
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | utils/gemini-helper.ts:4, :17, :21, :25–27 | Endpoint → address and refusal inside the helper | Helper takes a base URL | — |
| E2 | gemini-llm.ts:146; multimedia clients | Only GeminiLLM passes an endpoint | Change one caller | — |
| E3 | nine llm/api clients | Each computes its own address | GeminiLLM does the same | — |
| E4 | llm-endpoint.ts:12–17 | Empty base yields `''` | Presence test | — |
| E5 | evidence/SD-01 | D1–D3 gone, 0 new | Expected graph | None |
| E6 | index.ts:33; RELEASE.md | Re-exported, unpublished, no outside caller | Option rename acceptable | — |
| E7 | tests | Gemini path and Vertex Express refusal pinned at LLM level; helper transport unpinned | Direct tests | — |

## Intended Change

1. `autobyteus-ts/src/utils/gemini-helper.ts`
   - Remove the `../llm/llm-endpoint.js` import.
   - Transport becomes `{ singleAttempt?: boolean; baseUrl?: string }`, documented as "the address calls go to instead of Google's (for example a provider relay); AI Studio only".
   - Refusal: `if (transport.baseUrl !== undefined && selection.kind !== 'aiStudio') throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');` (same place: before the switch, so before key resolution and construction).
   - AI Studio: `transport.baseUrl !== undefined ? { ...retry, baseUrl: transport.baseUrl } : httpOptions`.
   - Everything else unchanged.
2. `autobyteus-ts/src/llm/api/gemini-llm.ts`
   - Import `providerAddressThrough` (value) with `LLMEndpoint` from `../llm-endpoint.js`.
   - In `initializeClient`, pass `baseUrl: this.endpoint ? providerAddressThrough(GEMINI_AI_STUDIO_URL, this.endpoint) : undefined`, with a module constant `GEMINI_AI_STUDIO_URL = 'https://generativelanguage.googleapis.com'` (or the literal, as siblings do; implementer's choice).
3. Tests per AC-003.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/utils/gemini-helper.ts` | Option `baseUrl`; no llm import | REQ-001, REQ-003 |
| `src/llm/api/gemini-llm.ts` | Computes and passes `baseUrl` | REQ-001 |
| `tests/unit/utils/gemini-helper.test.ts` | Direct transport tests | REQ-003 |
| `tests/unit/llm/api/llm-endpoint-requests.test.ts` | Trailing-slash relay case for Gemini (optional placement within the file) | REQ-003 |

Not changed: `llm-endpoint.ts`, other LLM clients, multimedia clients, factory, index.ts, package.json, docs, rule files, other packages.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | helper → llm-endpoint | GeminiLLM → llm-endpoint; helper → nothing in llm | DS-001 |
| UC-002 | Refactored | GeminiLLM(endpoint) → helper(endpoint) → address | GeminiLLM → address → helper(baseUrl) | DS-002 |
| UC-003 | Refactored | helper refuses on endpoint + Vertex | helper refuses on baseUrl + Vertex | DS-002 |
| UC-004 | Refactored | helper without transport endpoint | Same | DS-002 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause L (a provider fact, the relay address, computed in the shared lower helper). The fix returns it to the provider's client, matching the siblings. No new abstraction.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Structural | UC-001 | — | helper | its inputs | gemini-helper | Direction |
| DS-002 | Primary | UC-002–004 | — | Gemini client build | `GoogleGenAI` with options | GeminiLLM (address), helper (client) | Where calls go |

## Primary Execution Spine(s)

DS-002: same steps; the address is computed one call earlier.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | GeminiLLM resolves the runtime, computes its relay address if it has an endpoint, and asks the helper for a client; the helper refuses a base URL outside AI Studio and builds the client | GeminiLLM, helper | GeminiLLM, helper | — |

## Spine Actors / Main-Line Nodes

`GeminiLLM.initializeClient`, `initializeGeminiClientWithRuntime`, `providerAddressThrough`.

## Ownership Map

- GeminiLLM owns its provider address (like the other LLM clients). The helper owns building the Google client per runtime, including the AI-Studio-only rule for a custom base URL.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Relay address | `providerAddressThrough` | llm/api | Used by nine clients | Reuse in GeminiLLM |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Helper option | `baseUrl` | Yes (matches `@google/genai` `httpOptions.baseUrl` and `LLMEndpoint.baseUrl`) | Yes | Low | none |

## Dependency Rules

- utils/ imports nothing from llm/ (REQ-001).

## Interface Boundary Mapping

- `initializeGeminiClientWithRuntime(selection, resolver, { singleAttempt?, baseUrl? })`. Return unchanged.

## Interface Boundary Check

- Re-exported but unpublished and not called outside core (E6).

## Subsystem / Capability-Area Allocation

autobyteus-ts utils (Google client) and llm/api (Gemini LLM).

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None new.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `utils/gemini-helper.ts` | Build the Google GenAI client for a runtime selection, with an optional base URL (AI Studio only) and single-attempt retries |
| `llm/api/gemini-llm.ts` | The Gemini LLM, including where its calls go |

## Applied Patterns

- Keep a provider fact with the provider's client; pass plain values to shared helpers.

## Target Subsystem / Folder / File Mapping

No file moves.

## Folder Boundary Check

- utils stays below llm.

## Derived Layering

llm → utils (unchanged); utils → llm removed.

## Legacy Removal Policy (Mandatory)

- No `endpoint` alias on the helper; the old option is removed.

## Removal / Decommission Plan (Mandatory)

- `transport.endpoint` and the llm import removed from the helper.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Accept both `endpoint` and `baseUrl` | Keeps the llm import; no outside caller needs it (E6) |
| Move llm-endpoint to utils | 12 importers; puts an LLM concept in utils |
| Move the helper to llm | Multimedia would import llm |
| Refuse Vertex in GeminiLLM | It learns the runtime only when building the client; moving it changes timing and splits the rule |

## Concrete Examples / Shape Guidance

```ts
// gemini-llm.ts
return initializeGeminiClientWithRuntime(selection, this.apiKeyResolver, {
  singleAttempt,
  baseUrl: this.endpoint ? providerAddressThrough(GEMINI_AI_STUDIO_URL, this.endpoint) : undefined,
});
```

## Change / Refactor Sequence

1. Helper. 2. GeminiLLM. 3. Tests. 4. Base parity of new tests. 5. Cycle check and gates.

## DESIGN.md Rule 12 Obligations

- Not triggered: no script, tsconfig, gate or cross-package import change.

## Key Tradeoffs

- The helper's option is renamed (an internal export changes shape) in exchange for one-way layering and a GeminiLLM that matches its siblings.

## Risks

- Truthiness instead of presence would change the empty-base edge (E4); AC-003 (d) pins it.

## Design Walk (Mandatory)

- Relay + AI Studio: GeminiLLM computes `<relay>` (path empty) → helper sets `httpOptions.baseUrl` → same request URL (existing test :64–65).
- Relay + Vertex: helper refuses before resolving the key (existing :78–81; new (b) for Vertex Project).
- No relay: options unchanged (existing helper tests; new (c)).
- Graph: llm ↔ utils gone at D1–D3 (E5).

## Guidance For Implementation

- Proofs: AC-001 (`git grep`, `git diff --stat` under src, build), AC-002 (`pnpm check:module-cycles --ticket`), AC-003 (the named autobyteus-ts unit tests per TESTING.md; new tests also against the base helper, recorded), AC-004 (server typecheck unchanged; no package.json version change).
- No real provider calls; tests use the existing fixtures and synthetic keys. No user nodes, no real data, no release, publish, version or tag.
