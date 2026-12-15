# Implementation Coverage Investigation · autobyteus-105 (Task 98 Round 10)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `1100d70291` (the designer's). Re-fetched at the start: the tip is still `1100d70291`. Worktree HEAD `ace9332746` (documents only). C = `autobyteus-ts`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `C/src/utils/gemini-helper.ts`: line 4 import of `../llm/llm-endpoint.js` removed; transport option `endpoint?: LLMEndpoint` → `baseUrl?: string`; the `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` refusal (line 21) becomes `transport.baseUrl !== undefined && selection.kind !== 'aiStudio'` (presence, not truthiness), still before the `switch` (so before key resolution and client construction); AI Studio: `transport.baseUrl !== undefined ? { ...retry, baseUrl: transport.baseUrl } : httpOptions` | Modified |
| `C/src/llm/api/gemini-llm.ts:29` and `:146`: value import of `providerAddressThrough` with `LLMEndpoint` from `../llm-endpoint.js`; `initializeClient` passes `baseUrl: this.endpoint ? providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint) : undefined` (the literal inline, as the nine siblings do, for example `anthropic-llm.ts:289`, `mistral-llm.ts:53`) | Modified |
| `C/tests/unit/utils/gemini-helper.test.ts`: new direct cases (AC-003 a–d) | Added test cases |
| `C/tests/unit/llm/api/llm-endpoint-requests.test.ts`: one trailing-slash Gemini relay case | Added test case |
| Nothing removed or renamed except the old option name; no other export, error text, default, `package.json` field or script changes; `llm/llm-endpoint.ts`, the other LLM clients, the multimedia clients, the factory, `src/index.ts`, docs and rule files are not edited | — |

Preserved behavior boundary: same AI Studio relay address (`providerAddressThrough` result), same `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` error and timing (before key resolution and construction), same single-attempt retry options, same constructor options without a base, same `runtimeInfo`, the empty-base edge (E4: `''` counts as given).

## 2. Impact trace (entry → shared code → consumers → what the user sees)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 GeminiLLM with an endpoint, AI Studio | `LLMFactory.createLLM(..., endpoint)` or `new GeminiLLM(..., endpoint)` → `sendMessages/streamMessages` → `getClient()` or the isolated single-attempt `initializeClient(true)` → `initializeGeminiClientWithRuntime(selection, resolver, { singleAttempt, baseUrl })` → `new GoogleGenAI({ httpOptions: { [retryOptions,] baseUrl }, apiKey })` → request to `<relay>/v1beta/models/<model>:generateContent` | `gemini-llm.ts:146`, `gemini-helper.ts:21,25–27` |
| P2 GeminiLLM with an endpoint, Vertex Express or Vertex Project | same entry → helper refuses `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` before any key resolution or client | `gemini-helper.ts:21` |
| P3 GeminiLLM without an endpoint, every runtime | helper called with `baseUrl: undefined`; options per runtime, single-attempt retry options when asked | `gemini-helper.ts:19–20,25–27` (the `undefined` branch) |
| P4 Gemini image, audio, video clients | `initializeGeminiClientWithRuntime(selection, resolver)` (no transport argument) → default `{}` | `gemini-helper.ts:17` (type only; call sites untouched) |
| P5 core folder dependencies | `utils → llm` edge `gemini-helper.ts:4 → llm/llm-endpoint.ts` removed; `gemini-llm.ts → llm-endpoint.ts` is an intra-`llm` edge | the import lines |
| P6 build and public surface | `tsc -p tsconfig.build.json` (core build gate); `src/index.ts:33` re-exports the helper, so the option name is visible in the emitted `dist/utils/gemini-helper.d.ts` | `gemini-helper.ts` transport type |

Other consumers searched (`git grep -n "initializeGeminiClientWithRuntime\|gemini-helper"` outside `tickets/`, before any edit): the helper is called by GeminiLLM (`gemini-llm.ts:146`) and the audio (`:217`), image (`:114`) and video (`:267`) clients, all without or with only the GeminiLLM transport; re-exported at `src/index.ts:33`; mocked by name in six multimedia tests (`gemini-{audio,image,video}-client.test.ts`, `{audio,image,video}-client-factory.test.ts`; the audio client test also calls the real helper through `importActual` with no transport) and driven directly by `tests/unit/utils/gemini-helper.test.ts`. The server (`autobyteus-server-ts`), web, devkit and SDK packages have no caller (E6, rechecked). The option's old name `endpoint:` as a helper option appears only at `gemini-llm.ts:146`.

## 3. Hit classification (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| `utils/gemini-helper.ts:4` `from '../llm/llm-endpoint.js'` | The only `utils → llm` import (AC-001) | Removed; `git grep -n "/llm/" -- autobyteus-ts/src/utils` finds nothing |
| `utils/gemini-helper.ts:17,21,25–27` `transport.endpoint` | The option and its two uses | `transport.baseUrl` (presence test) |
| `llm/api/gemini-llm.ts:146` `{ singleAttempt, endpoint: this.endpoint }` | The only caller that passes an endpoint | `{ singleAttempt, baseUrl: … }` |
| `llm/api/gemini-llm.ts:29` `import type { LLMEndpoint }` | Type import | value import `providerAddressThrough` plus the type |
| `multimedia/{audio,image,video}/api/gemini-*-client.ts` | Callers without transport | Unchanged |
| `src/index.ts:33` | Re-export of the helper | Unchanged (option name visible; unpublished, E6) |
| `tests/unit/multimedia/**` six files | Helper mocked by name, no transport | Unchanged |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `ts-llm` (74 unit files under `tests/unit/llm/`, 34 under `tests/integration/llm/` as listed by `pnpm test-catalog:files`) | Picked | `src/llm` is its code; `gemini-llm.ts` changes; `llm-endpoint-requests.test.ts`, `gemini-llm.test.ts`, `compaction-single-attempt-transport.test.ts` and the Gemini wire-contract integration test are in it |
| `ts-other` (`tests/unit/utils/`, `tests/unit/multimedia/`, `tests/unit/secrets/`, `tests/unit/package/`, public surface …) | Picked | `src/utils` and `src/multimedia` are its code; `gemini-helper.test.ts` and the six multimedia Gemini tests are in it; the public-surface folder reads the re-export |
| `others` (always) | Picked | `pnpm check:test-catalog` (one test case is added to existing files, no file added or moved), licensing and hygiene gates, the module-cycle tool |
| `llm-providers` (server and web provider UI), `ts-tools`, `ts-agent`, `ts-memory`, every other server and web group | Not picked | None calls the helper or passes an endpoint option (`git grep` over `autobyteus-server-ts` and `autobyteus-web` finds no `initializeGeminiClientWithRuntime`); they use `LLMFactory` through its unchanged signature |

The exact file list is `pnpm test-catalog:files ts-llm ts-other` (155 files at the base: 108 + 47; 156 with the one test file this ticket adds); live-provider tests in it stay skipped without their gate. The whole picked list runs once after the change (`IMP-05`).

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `C/tests/unit/llm/api/llm-endpoint-requests.test.ts` → "Gemini (AI Studio) calls the endpoint under its own path with the resolver value" (:64–65, :68) | Real `GeminiLLM` + real helper + real `@google/genai` over a stubbed `fetch`: URL origin `http://127.0.0.1:45999`, path `/relay/fixture/v1beta/models/fixture:generateContent`, header `x-goog-api-key`, single attempt | **Keep** unchanged | P1 end to end through both changed files |
| same file → "Gemini refuses an endpoint on Vertex" (:78–81) | Vertex Express with an endpoint rejects `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` | **Keep** unchanged | P2 end to end |
| same file → **new** case: Gemini AI Studio with a base ending in `/` | Same origin, path and header as the case above (the address is computed by `providerAddressThrough`, not copied) | **Add** (AC-003 plus-one) | Not pinned at the GeminiLLM level; kills a mutant that passes the raw base |
| `C/tests/unit/utils/gemini-helper.test.ts` → five existing cases | AI Studio, Vertex Express, Vertex Project, ambient aliases, unconfigured, all without transport | **Keep** unchanged | P3/P4 shape (constructor options without a base) |
| same file → **new** cases (AC-003 a–d, plus one pin) | (a) AI Studio with a base → `{ httpOptions: { baseUrl }, apiKey }`, with `singleAttempt` → `{ httpOptions: { retryOptions: { attempts: 1 }, baseUrl }, apiKey }`, only the AI Studio slot resolved; (b) Vertex Express and Vertex Project with a base → rejects `GEMINI_ENDPOINT_NEEDS_AI_STUDIO`, no key resolved, no client constructed (the Express resolver holds **no** key, so a late refusal would surface as `SYNTHETIC_API_KEY_MISSING`); (c) `singleAttempt` without a base, for each runtime → `httpOptions: { retryOptions: { attempts: 1 } }`; (d) base `''` counts as given: AI Studio passes `baseUrl: ''`, Vertex refuses; pin: unconfigured with a base refuses `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` first (current order: the refusal is before the `switch`) | **Add** | E7 lists these as not pinned |
| `C/tests/unit/llm/api/gemini-llm.test.ts`, `compaction-single-attempt-transport.test.ts` (Gemini AI Studio, Express, Project; "isolated client … retries") | Real helper through GeminiLLM without an endpoint: single-attempt options, parent client untouched | **Keep** | P3 end to end; kills a mutant that passes a Google URL when there is no endpoint |
| `C/tests/unit/multimedia/{audio,image,video}/**` six Gemini tests | Helper mocked by name; audio also calls the real helper once | **Keep** | P4; no transport argument |
| `C/tests/unit/secrets/vault-module-graph.test.ts` (`llm/api/gemini-llm.ts` entry) | No vault module reachable statically from `gemini-llm.ts` | **Keep** | The new value import `llm-endpoint.ts → providers.ts` adds a file to that graph; must stay vault-free |
| `C/tests/integration/llm/api/gemini-llm-wire-contract.test.ts`, `gemini-llm.test.ts` | Loopback wire contract with an injected client / live (gated) | **Keep** | Injected-client tests do not call the helper; gated ones stay skipped |
| Tests that name the old option `endpoint:` for the helper | none exist besides the new ones | — | — |

No test is removed or replaced. The new helper cases are written first against the base helper with the OLD option (`endpoint: { baseUrl }`) and committed green (base-parity evidence); the source commit then renames the option in them.

## 6. Gaps and findings from the map

1. **Six behaviors of the helper are unpinned at the base** (E7): AI Studio `httpOptions` with a base (with and without single attempt); the refusal for Vertex Project; that the refusal precedes key resolution and construction; single-attempt retry options without a base for each runtime; the empty-string edge; the unconfigured-with-endpoint order. The new cases fix that. The GeminiLLM trailing-slash case is the only GeminiLLM-level addition.
2. **Presence, not truthiness.** `''` is falsy: a helper written `transport.baseUrl &&` (the experiment SD-01 used that shorter form to measure the graph) would not refuse Vertex for `{ baseUrl: '' }` and would drop `httpOptions.baseUrl` for AI Studio. Two mutation runs (`IMP-06`) show the (d) cases kill it.
3. **The AI Studio origin is a literal at the one use in `gemini-llm.ts`** (design: my choice between a module constant and the literal). Every sibling passes its provider URL to `providerAddressThrough` as an inline literal (`anthropic-llm.ts:289`, `deepseek-llm.ts:58`, `mistral-llm.ts:53`, …), and this is the only use in the file.
4. **No type-check gate for tests** in `autobyteus-ts`: `tsc -p tsconfig.json --noEmit` has about 202 test-file errors at the base (E-known), and the Vitest run does not type check. The core compile gate is `pnpm -C autobyteus-ts build` (`tsconfig.build.json`), run before and after. A new test file adds no new `tsc` error against the base's count.
5. `autobyteus-ts/dist` is untracked build output; never committed (`git add` by path).
6. Server and web typechecks run although neither changes: TESTING.md:206, "Both typechecks, whatever the change touches" (the server typecheck builds and reads `autobyteus-ts`). Baselines: web 85 test-file errors in 35 files, server 848 in 275, production 0 in both.
7. No gated live-provider test reads this change; nothing needs the test vault. No user node, real data or provider call.

## 7. Planned checks (private loopback-only namespace, scratch HOME, `env -i`)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Before-state `git grep` inventory (the `utils → llm` import, every use of the helper's option, callers) | AC-001 before |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base (expect core 11/30/3, 64/299/42, 78/348/47; totals 92/227/261) | AC-002 baseline |
| IMP-03 | `pnpm -C autobyteus-ts build` at the base; named Gemini tests at the base (helper test, endpoint requests, gemini-llm, single-attempt transport, vault graph, the six multimedia tests) | baseline, AC-003 existing |
| IMP-04 | Commit 1 (tests only): the new cases against the base helper with the OLD `endpoint` option, plus the whole files | AC-003 base parity |
| IMP-05 | Commit 2 (source + option rename in the tests): the same named tests, then the whole picked list `ts-llm` + `ts-other` (155 files at the base, 156 with the seam test added in §8) | AC-003 after, AC-001 behavior |
| IMP-06 | Mutations M1–M12 (presence vs truthiness twice, refusal after key resolution, refusal dropped (Vertex Project / unconfigured / all), AI Studio ignores the base, single attempt dropped with a base, GeminiLLM passes no base, raw untrimmed base, base always passed (Google URL without an endpoint), single attempt dropped without a base) each caught by a named case | the new cases can fail |
| IMP-07 | After-state inventory and `pnpm -C autobyteus-ts build` | AC-001 after, build |
| IMP-08 | `pnpm check:module-cycles --ticket` after (must equal SD-01: 11/29/2, 64/298/41, 78/347/46; totals 91/226/260; `llm ↔ utils` gone, 0 new) | AC-002 |
| IMP-09 | `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck` | AC-004 / TESTING.md:206 |
| IMP-10 | `pnpm check:test-catalog`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | gates |
| IMP-11 | Scope oracle (`git diff --stat` under `autobyteus-ts/src` is exactly the two files; four files in the product diff; no `package.json`, `llm-endpoint.ts`, multimedia, docs or rule-file change; no `endpoint` helper option left) | AC-001, AC-004 |
| IMP-12 | `tsc -p tsconfig.json --noEmit` error lists at the base and at HEAD (core's test-config baseline, 202 errors); unused locals/parameters sweep over the two touched src files | no new type error; no dead name left in a touched file |
| IMP-13 | Secret gate `bash scripts/check_secrets.sh <base>..HEAD` | hygiene |

Not planned and not run: any real provider call or live-gated test (no vault), the whole server and web suites (neither changes and no caller of the helper exists there), `check:module-cycles --strict` on the integrated merge (delivery's), release, publish, version or tag.

## 8. Execution notes (added after the checks; the sections above were written before any check)

1. **The design's trailing-slash GeminiLLM case cannot tell `providerAddressThrough` from the raw base.** I added it as designed (`llm-endpoint-requests.test.ts`, request-level: same origin, path and header), then mutated GeminiLLM to pass `this.endpoint.baseUrl` untouched (M12). The mutant **survived** all four existing/added files (`IMP-06-M12-without-seam-test.log`): the `@google/genai` SDK drops the trailing slash itself, so the request URL is identical either way. The case still pins the user-visible outcome (same URL with a trailing slash), but it does not prove where the address is computed. I added one small test file, `tests/unit/llm/api/gemini-llm-helper-transport.test.ts` (66 lines, four cases, the helper doubled by name as the six multimedia tests do), that reads the transport GeminiLLM hands the helper: trimmed relay address, single-attempt flag, an empty base as given, no base (not Google's own address) without an endpoint. With it all 14 mutants die (`IMP-06-mutations.log`). This departs from DEC-003 only in placement (a new file in the same catalog folder instead of a case in the existing file; the request-level case stays in `llm-endpoint-requests.test.ts`). It is test-only and changes no source, scope or behavior, so I record it as an evidence refinement, not a design impact.
2. **Unused import removed from a touched file.** The unused-names sweep (`IMP-12`) reports `src/llm/api/gemini-llm.ts(4,1): 'LLMProvider' is declared but its value is never read`, also at the base. The file is in scope, so I removed the one import (Core Principle 17); the src diff stays the same two files (+10 −9 under `autobyteus-ts/src`).
3. **The new seam test first added one `tsc` error** (`canonicalName` is a required `LLMModelOptions` field). Fixed in the next commit; the core's `tsc -p tsconfig.json` error list is identical to the base's (202 lines, `IMP-12`).
4. **Presence test, not the experiment's truthiness.** SD-01 measured the graph with `transport.baseUrl &&`; the shipped helper uses `!== undefined` as the design and the architecture review require. The graph does not depend on it: `IMP-08` equals SD-01's counts block byte for byte.
5. **No source change besides the design's.** The `gemini-llm.ts` hunk the design measured (import and `initializeClient`) is the experiment's hunk; the third `gemini-llm.ts` line change is the unused import.
