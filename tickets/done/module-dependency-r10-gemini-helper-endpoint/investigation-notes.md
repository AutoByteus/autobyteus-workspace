# Investigation Notes · autobyteus-105 (Task 98 Round 10) · module-dependency-r10-gemini-helper-endpoint

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r10-gemini-helper-endpoint`, branch `codex/module-dependency-r10-gemini-helper-endpoint`, created right after `git fetch origin personal` from origin/personal `1100d70291c82896d3e051a2c9c9ba0439d86be2`.
- C = `autobyteus-ts/src`.

## Initial Request And Clarifications

- User, 2026-12-14: "Round 10 please", within the standing direction "you decide … follow the same approach and do it slowly and steady". analysis.md rank 4 names "core endpoint policy" among the remaining T/L leaves; the pair is assessed "L: shared input, model or provider fact" (evidence/pairs.tsv: `llm ↔ utils`, reverse witness `utils/gemini-helper.ts:4 -> llm/llm-endpoint.ts (V)`, 0/1/0).
- Project Task Manager created **autobyteus-105** (part of 98). Done-when as saved: "(1) utils/ imports nothing from llm/. utils/gemini-helper.ts takes the address to call instead of Google's as a plain base URL, and no longer takes an LLMEndpoint. GeminiLLM computes that address with providerAddressThrough, as the other LLM clients do. No other file changes behaviour; the image, audio and video Gemini clients are unchanged. (2) Behaviour is unchanged, in these ways: The same AI Studio relay address is used. The same GEMINI_ENDPOINT_NEEDS_AI_STUDIO refusal is raised for Vertex with an endpoint. The same single-attempt retry options are passed. Nothing changes without an endpoint. This is shown by the existing tests (llm-endpoint-requests.test.ts, gemini-helper.test.ts and the multimedia Gemini tests) plus direct helper tests where they don't cover it. (3) The autobyteus-98 module-cycle check shows llm <-> utils removed at depths 1, 2 and 3 and no pair added. (4) Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded." Constraints: re-fetch before the merge and report the merge commit; no rule-file change without the user's yes on the exact wording; no publish, version or tag; no node touched; no real provider call. Manager's attention note: the Vertex-with-endpoint refusal must still happen with the same error wherever the code now decides it. autobyteus-102 (another manager's Task, autobyteus-ts native-runtime) has no known overlap.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | The only utils → llm import in C: `utils/gemini-helper.ts:4` imports `providerAddressThrough` and `LLMEndpoint` from `llm/llm-endpoint.ts`. Used in `initializeGeminiClientWithRuntime(selection, resolver, transport = {})`: `transport.endpoint?: LLMEndpoint`; line 21 throws `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` when `transport.endpoint` is set and `selection.kind !== 'aiStudio'` (before any key resolution or client construction); lines 25–27, AI Studio with an endpoint: `httpOptions = { ...retry, baseUrl: providerAddressThrough('https://generativelanguage.googleapis.com', transport.endpoint) }`; otherwise `httpOptions = singleAttempt ? { retryOptions: { attempts: 1 } } : undefined`. | Read, `git grep` |
| E2 | Callers of the helper: `llm/api/gemini-llm.ts:146` (`{ singleAttempt, endpoint: this.endpoint }`), and `multimedia/{audio,image,video}/api/gemini-*-client.ts` (no transport argument). Only GeminiLLM passes an endpoint. | `git grep` |
| E3 | The nine other LLM clients in `llm/api/` (anthropic, deepseek, glm, grok, kimi, minimax, mistral, openai, qwen) each import `providerAddressThrough` and compute their own relay address. Gemini is the only client that hands the `LLMEndpoint` down to a helper. | `git grep` |
| E4 | `providerAddressThrough(url, endpoint)` keeps the provider URL's path after the endpoint's base. For the AI Studio origin (empty path) it returns the endpoint's base with trailing slashes removed. With `{ baseUrl: '' }` it returns `''`, so the old helper (testing `transport.endpoint`, an object) used `baseUrl: ''` and refused Vertex. A new helper must test the base URL for **presence** (`!== undefined`), not truthiness, to keep that edge identical. | Read llm-endpoint.ts:12–17 |
| E5 | **Measured by experiment** (throwaway worktree at the base): helper takes `transport.baseUrl?: string`, no llm import; GeminiLLM passes `baseUrl: this.endpoint ? providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint) : undefined`; commit; `check.mjs --ticket`. C: depth 1 11/30/3 → 11/29/2, depth 2 64/299/42 → 64/298/41, depth 3 78/348/47 → 78/347/46. Totals 92/227/261 → 91/226/260. Gone: llm ↔ utils at depths 1, 2, 3. **New pairs 0**; "review: no finding". Experiment removed. | Measured (evidence/SD-01-gemini-endpoint-experiment-cycle-check.log) |
| E6 | Exposure: `src/index.ts:33` re-exports the helper (`export * from './utils/gemini-helper.js'`). autobyteus-ts is not one of the four npm-published Application SDK packages (RELEASE.md "Application SDK packages"; no workflow references it); it is bundled with the server. No code outside `autobyteus-ts/src` and its tests calls `initializeGeminiClientWithRuntime`, `providerAddressThrough` or `LLMEndpoint` (`git grep` across the repository, tickets excluded). | `git grep`, Read |
| E7 | Existing coverage: `tests/unit/llm/api/llm-endpoint-requests.test.ts:64–65` (GeminiLLM with an endpoint calls `http://127.0.0.1:45999/relay/fixture/v1beta/models/fixture:generateContent` with the key header, single attempt) and `:78–81` (Vertex Express with an endpoint → `GEMINI_ENDPOINT_NEEDS_AI_STUDIO`). `tests/unit/utils/gemini-helper.test.ts` pins the constructor options for AI Studio, Vertex Express, Vertex Project, unconfigured, **without** transport. The multimedia Gemini tests mock the helper (no transport). **Not pinned directly:** the helper's AI Studio `httpOptions` with a base URL (with and without single attempt); the refusal for Vertex Project; that the refusal happens before key resolution and construction; single-attempt retry options without a base URL; the empty-string edge (E4). | Read, `git grep` |
| E8 | Docs: no Markdown outside tickets names `gemini-helper` or `initializeGeminiClientWithRuntime` (only the historical `autobyteus-ts/tickets/file_naming_ticket/FILE_NAMING_PROGRESS.md`, a ticket record). | `git grep` |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- The refusal stays in the helper (now keyed on the base URL), so its error and timing are unchanged; GeminiLLM cannot decide it earlier because it learns the runtime selection only when the client is built.

## Requirement Implications

- Helper option `endpoint?: LLMEndpoint` → `baseUrl?: string`, tested for presence; GeminiLLM computes the address; direct helper tests for the unpinned cases.

## Notes For Architecture Design

- Keep the AI Studio origin string in GeminiLLM (the other clients own their provider URLs the same way). Tests go into the existing `tests/unit/utils/gemini-helper.test.ts`.
