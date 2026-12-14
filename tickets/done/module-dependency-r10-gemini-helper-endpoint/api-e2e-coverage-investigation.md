# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md`
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-gemini-endpoint-experiment-cycle-check.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10.0/10, no findings)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10 in all 11 categories, no findings; it arrived while I was planning, review commit `c994767565`, documents only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` until the first result is recorded
- Current Investigation Round: Round 1 of ticket `module-dependency-r10-gemini-helper-endpoint` (Task autobyteus-105 / Task 98 Round 10)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer`
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved. (Rounds 8 and 9, tickets `module-dependency-r8-devkit-close-timeout` and `module-dependency-r9-devkit-standalone-target`, are the models; their lessons are in my semantic memory.)
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (row "Core library tests", "Both typechecks, whatever the change touches", "Fresh-start build", "Using the test catalog", the test-vault rules, Rules 2, 5, 6, 9); `TEST-CATALOG.md` (groups `ts-llm`, `ts-other`, `autobyteus-runtime`, "Changes that reach other features"); `AGENTS.md`; `DESIGN.md`; no closer `TESTING*.md` in `autobyteus-ts/`.
- Commit validated: `c99476756515eceb44732f53150971c1d4168a02` (the code review's documents commit on top of the implementer's documents and its last product commit `735c89f767`). The product tree equals `735c89f767`: `git diff --name-only 735c89f767 HEAD -- . ':!tickets'` is empty (case API-01 in the fresh clone). Base `origin/personal` `1100d70291c82896d3e051a2c9c9ba0439d86be2` (re-fetched at the start and again before the result; see the report).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the five diff paths, `TEST-CATALOG.md` ("Changes that reach other features" and each group's folders), and my own searches:

- **The changed paths (all under `autobyteus-ts/`; `git diff --name-status 1100d70291 HEAD -- . ':!tickets'`):**
  - `src/utils/gemini-helper.ts` (M): the `../llm/llm-endpoint.js` import is removed; the transport option `endpoint?: LLMEndpoint` becomes `baseUrl?: string`; the refusal `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` is tested as `baseUrl !== undefined` (was truthiness of `endpoint`) and still sits before the `switch` (so before key resolution and client construction); the AI Studio `httpOptions` take `{ ...retry, baseUrl }` from the option.
  - `src/llm/api/gemini-llm.ts` (M): `initializeClient` now computes `baseUrl: this.endpoint ? providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint) : undefined` and passes it; an unused `LLMProvider` import is removed.
  - tests: `tests/unit/utils/gemini-helper.test.ts` (M), `tests/unit/llm/api/llm-endpoint-requests.test.ts` (M), `tests/unit/llm/api/gemini-llm-helper-transport.test.ts` (A).
  - Unlike round 9, this is **not type-only**: the address computation moves from the helper into `GeminiLLM` and the option's type and the refusal's test change, so the emitted JavaScript of both modules must differ and has to be proven equivalent by behavior, not by hash.
- **Users by name** (`git grep` for `initializeGeminiClientWithRuntime|gemini-helper|GeminiRuntimeInfo|LLMEndpoint|providerAddressThrough`, outside `tickets/`): `GeminiLLM` is the only caller that passes a transport; the Gemini image, audio and video clients call `initializeGeminiClientWithRuntime(selection, resolver)` with no transport; `src/index.ts:33` re-exports the helper (`export * from './utils/gemini-helper.js'`), so the option's name is visible through core's public surface, but nothing outside `autobyteus-ts` (server, web, applications, docs) names the helper, `GeminiLLM` or `GeminiRuntimeInfo`. The other nine LLM clients compute their own relay address with `providerAddressThrough` (the model for the change). `LLMFactory.createLLM(…, endpoint)` is the entry that hands an endpoint to a client (`llm-factory.ts:224–240`).
- **What the code decides, and who sees it:** (1) AI Studio runtime + an endpoint: calls go to `<relay base>/v1beta/models/<model>:generateContent` (and the streaming path), with the resolver's key in `x-goog-api-key`; (2) Vertex Express or Vertex Project + an endpoint: `GEMINI_ENDPOINT_NEEDS_AI_STUDIO` before any key is resolved or a client built; (3) `singleAttempt` adds `retryOptions: { attempts: 1 }` to the options, with or without a base URL; (4) no endpoint: the options per runtime are what the four clients got before; (5) an endpoint whose base is empty (`providerAddressThrough` returns `''` for an empty base and a provider with no path): the presence test must keep treating it as "given" (requirement REQ-003 / E4).
- **Catalog groups:** `ts-llm` ("Changes to autobyteus-ts LLM code"; code `autobyteus-ts/src/llm`; 109 files, layer key `package:autobyteus-ts`) and `ts-other` (multimedia, prompts, secrets, skills, **utilities**, public surface; 47 files, layer key `package:autobyteus-ts`) — the helper lives in `src/utils`, so both. `node scripts/test-catalog/files.mjs ts-llm ts-other` lists 156 files; 13 of them are named Gemini (the helper, the LLM, the three multimedia clients, the converter, the prompt renderer, the model metadata and mapping tests, the wire contract and the live-gated LLM test). The live-gated files (`RUN_LIVE_PROVIDER_TESTS=1` plus a test-vault key) stay skipped without their gate (TESTING.md: "a missing key is never a pass").
- **Catalog rules of "Changes that reach other features":** rule 3 ("the shape of a field … every group with a test that asserts the old behavior") applies to the option rename: I search every test for the old option name passed to the helper (only the helper's own test and the new seam test name the helper). Rules 1, 2, 4–10 do not apply: no server owner, tool, run status, GraphQL, storage, test infrastructure, startup or availability change. `autobyteus-runtime` ("autobyteus-ts behaviour it exposes") has no test that names Gemini (`git grep -l -i gemini -- autobyteus-server-ts/tests` finds server tests only for unrelated words; the native runtime reaches Gemini only through `LLMFactory`, which is unchanged), so it is not picked.
- **Build inputs (TESTING.md "Fresh-start build"):** none of the five paths is a manifest, tsconfig, script, workflow, contract package or SDK package; no `package.json` changes and no new import of another workspace package: the fresh-start proof is not triggered. I still use a fresh clone and the install-then-build order because it costs nothing.
- **Module graph and typechecks:** `pnpm check:module-cycles --ticket` (AC-002: `llm <-> utils` must be gone at depths 1–3 and no pair added; compared with the designer's `evidence/SD-01-gemini-endpoint-experiment-cycle-check.log`); core `build` (`tsc -p tsconfig.build.json` plus `verify-runtime-dependencies`); core's test-config `tsc` (the implementer mentions a baseline of 202 error lines); both workspace typechecks as TESTING.md requires "whatever the change touches" (server and web read core's built types; neither names the helper).

Picked groups, with what I run from each:

| Group / layer | Why picked | Files / checks I run |
| --- | --- | --- |
| `ts-llm` → `package:autobyteus-ts` | `gemini-llm.ts` changed; the new seam test and the trailing-slash relay case live here | the whole layer (109 files) by vitest in a fresh clone, at HEAD; the endpoint/relay request file and the Gemini files at the base for parity |
| `ts-other` → `package:autobyteus-ts` | the helper (`src/utils`) and the three multimedia Gemini clients that call it | the whole layer (47 files) at HEAD; the multimedia and helper files at the base |
| `others` (always) | every ticket | `pnpm check:test-catalog`, licensing, hygiene, `pnpm check:module-cycles --ticket`, the `others` layer keys by their commands |
| Real SDK over real HTTP (a journey beyond the unit tests, which double `fetch` or mock the helper) | the unit tests that cover the relay path double only `fetch`; the seam test mocks the helper; no test drives the built `GeminiLLM` → the real helper → the real `@google/genai` SDK → a socket | a loopback HTTP server as the relay; `GeminiLLM` from the built `dist` with an AI Studio runtime and a synthetic key; request path, headers and retry count recorded, base vs HEAD compared; Vertex + endpoint refusal with a spy resolver (no key resolved) |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| every server group (incl. `autobyteus-runtime`) and every web group | no server or web file changed; neither package names the helper or `GeminiLLM`; catalog rules 1–2 and 4–10 do not apply |
| `ts-agent`, `ts-tools`, `ts-memory` | not on the path of the changed files |
| the application SDK/devkit groups, `build-release`, `desktop-shell`, `message-gateway`, … | not on the path |
| live Gemini provider tests (`gemini-llm.test.ts` integration, `gemini-read-file-m4a-live.test.ts`, `gemini-tool-call-handler-live.test.ts`) | need the live gate and a Gemini key in the test vault; see Not Tested (the loopback journey exercises the real SDK and the real wire path without a provider) |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

`implementation-coverage-investigation.md` (IMP-01..IMP-13) was read after the pick above was saved. Its plan matches my pick (same groups, same module-graph and typecheck checks, same named Gemini files). What it adds, and what I add:

| Item | From | Decision |
| --- | --- | --- |
| `tests/unit/secrets/vault-module-graph.test.ts` (the `llm/api/gemini-llm.ts` entry must stay vault-free now that `gemini-llm.ts` has a value import of `llm-endpoint.ts`, which imports `providers.ts`) | implementer | included in my named run (API-05b) |
| `compaction-single-attempt-transport.test.ts`, the six multimedia Gemini tests (helper mocked by name) | implementer and me | included (API-05b) |
| the 14 implementer mutants (IMP-06a) and the M12 survivor (IMP-06b) that led to the seam test | implementer | **not reused**: I write my own 20 mutants (API-07) and reproduce the M12 finding myself (L2 is killed only by the seam test; journey control N2 shows the wire differs only at two trailing slashes) |
| real SDK over real HTTP to a loopback relay; base-vs-HEAD observation diff; negative controls on mutated build output | me | API-08a/b/c |
| emitted-output comparison base vs HEAD | me | API-06c |
| new helper cases against the base helper (old option name mapped) | implementer (IMP-04, at the first test commit) and me | rerun by me (API-06a) at the final tree; nothing reused |
| the rest of the `others` group (server-unit with the graphql control, scripts-node, `package:autobyteus-ts`, server-integration, web-nuxt, the two harnesses, the web-probe layer) | me | API-10a..g |
| core `tsc -p tsconfig.json --noEmit` error lines base vs HEAD | implementer (IMP-12) and me | rerun by me (API-09c) |

Nothing from the implementation handoff is planned as `Reused`: every implementer result is rerun first-hand at the validated commit in a fresh clone.

*Order note:* the Independent Group Pick above was written first, as required. The cases and probes were fixed one by one in the progress log and in `evidence/API-scripts/probes/` before each ran; this section and the tables below were completed after the run, with the cases as executed. No durable test was changed by me, so no durable-coverage edit preceded this plan.

## Current Requirement And Design Basis

A behavior-preserving move (Round 10, Task autobyteus-105): `autobyteus-ts/src/utils/gemini-helper.ts` stops importing from `src/llm`. The helper's transport option `endpoint?: LLMEndpoint` becomes `baseUrl?: string`; `GeminiLLM` computes its relay address (`providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint)`) when it has an endpoint, as the nine other LLM clients do for their own providers (DEC-002); the helper presence-tests the base (`!== undefined`, so an empty base behaves as before: REQ-003 / E4). Required proofs, from `requirements-doc.md` and `design-spec.md`:

- **AC-001 / REQ-001 / UC-001:** `git grep -n "/llm/" -- autobyteus-ts/src/utils` finds nothing; the source diff touches only the two files; the core build and typecheck pass; the image, audio and video Gemini clients are unchanged.
- **AC-002 / REQ-002:** `pnpm check:module-cycles --ticket`: `llm <-> utils` gone at depths 1–3, no pair added; equal to the designer's SD-01 experiment (autobyteus-ts 11/30/3 → 11/29/2, 64/299/42 → 64/298/41, 78/348/47 → 78/347/46, totals 92/227/261 → 91/226/260). Strict mode on the integrated merge is delivery's.
- **AC-003 / REQ-003 / UC-002..004:** the existing Gemini tests pass unchanged (`llm-endpoint-requests.test.ts` Gemini relay and Vertex refusal, `gemini-helper.test.ts`, the multimedia Gemini and factory tests); new direct helper tests for (a) AI Studio with a base URL, with and without single attempt, (b) Vertex Express/Project with a base URL (rejected, no key resolved, no client built), (c) single attempt without a base URL per runtime, (d) an empty base counts as given; a GeminiLLM-level trailing-slash relay case; the new helper tests also run against the base helper with the old option, recorded.
- **AC-004:** core build passes; both workspace typechecks unchanged; no `package.json` version, publish or tag change; no document names the module.
- **Persisted data:** `Not Affected` (design). No legacy or compatibility retention is allowed: the old `endpoint` option must be gone with no alias (I check the source and the emitted `.d.ts`).
- **Decisions in force:** DEC-001 (no release, publish, version or tag), DEC-002 (GeminiLLM owns its relay address), DEC-003 (tests in existing files; the implementer's seam test is a new file, see Ambiguities), DEC-004 (review no matter how small: done, ARCH-REV-001 and CRR-001), DEC-005 (delivery finalizes after reviews and validation pass, re-fetching before the merge, and tells the Project Task Manager the merge commit, Task 105).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 (structure: utils imports nothing from llm), UC-002 (GeminiLLM with an endpoint, AI Studio runtime), UC-003 (GeminiLLM with an endpoint and a Vertex Express/Project runtime: refusal), UC-004 (any Gemini client without an endpoint; single-attempt options per runtime).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A GeminiLLM with a relay endpoint (the way `LLMFactory.createLLM(…, endpoint)` builds it) sends one message and streams one message through the real SDK to a relay (UC-002; trigger: `sendMessages` / `streamMessages`).
  - The same with a base ending in one or two slashes (UC-002; the base a user types).
  - `retryMode: 'single_attempt'` (the compaction path) on an endpoint client, on a 503 from the relay (UC-002 + UC-004).
  - A GeminiLLM with an endpoint whose base is empty (UC-002 / E4; REQ-003).
  - A GeminiLLM with a Vertex Express, Vertex Project or unconfigured runtime and an endpoint: refused before any key lookup (UC-003), including the unconfigured order (the refusal comes first: pinned current behavior).
  - A GeminiLLM with Vertex Express and no endpoint, and the helper with no transport (the shape the image, audio and video clients use) (UC-004; passing through).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): the helper called by code outside `autobyteus-ts` (none exists: E6); a Vertex runtime through a relay (refused by design).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | `Refactored` (structure) | REQ-001, REQ-002, AC-001, AC-002, SD-01 | prove `utils` has no `/llm/` import (API-03, API-06c), the cycle pair is gone with no new pair and equals SD-01 (API-04, API-04b) |
| UC-002 | `Refactored` (the address computation moves; request behavior unchanged) | REQ-001, REQ-003, AC-003, E1–E4 | prove the relay request is unchanged: unit (API-05b), base parity (API-06a), real SDK over HTTP base vs HEAD (API-08a/b), mutants (API-07) |
| UC-003 | `Passing through` | REQ-003, AC-003(b) | prove the refusal and its order are unchanged: unit, base parity, journey S8, mutants H3–H5, H12 |
| UC-004 | `Passing through` | REQ-003, AC-003(c) | prove no-endpoint options and single-attempt options are unchanged: unit, base parity, journey S5/S9–S12, emitted-output diff |
| The helper's public option name (re-exported by `src/index.ts:33`) | `Changed` (type) | E6 (unpublished core, no outside caller), AC-004 | prove no outside caller (API-03), no alias (API-03, API-06c `.d.ts` diff), server and web typechecks unchanged (API-09a/b) |
| The seam GeminiLLM → helper | `New` coverage | IMP-06b (M12) | prove the seam test discriminates (API-07 L2, L3, L6) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes (library code) | `GeminiLLM.initializeClient` and `initializeGeminiClientWithRuntime` | helper unit tests (real helper, constructor mocked), request-level test (real helper, real SDK, `fetch` doubled), seam test (helper mocked) | the unit tests mock the SDK constructor or `fetch`; the real SDK's own treatment of `baseUrl` (empty, slashes, env fallback) is not exercised | the loopback journey (real SDK, real socket): selected |
| API / transport / contract | Yes | the Gemini HTTP request's address (path, key header) and the helper's published type | `llm-endpoint-requests.test.ts` (path, header), the wire-contract integration test (real socket, injected client) | no test drives GeminiLLM → real helper → real SDK → socket | the journey (API-08) |
| Frontend component / state | No | none | none needed | none | none |
| Browser integration / user journey | No | none | none | none | none |
| Authentication / session / permissions | No | the key lookup order (refusal before key resolution) is pinned | helper and base-parity tests; journey S8 with a spy resolver | none | none |
| Desktop renderer / web-equivalent UI | No | none | none | none | none |
| Desktop shell / Electron-specific integration | No | none | none | none | none |
| Process / lifecycle | No | the single-attempt flag reaches the client (client rebuilt per single-attempt call) | seam test, helper test, compaction test | the SDK makes one attempt without `retryOptions` (SDK 2.24.0), so the wire cannot tell single-attempt from default | the journey reads the real SDK client's recorded options (S5, S12) |
| Persisted-data transition | No | none (`Not Affected`) | design spec | none | none |
| Worker / queue / distributed coordination | No | none | none | none | none |
| External integration | Yes (Google Gemini API and provider relays) | the address Gemini calls go to | loopback relay with the real SDK | a real Google or relay call (no key, live gate off) | `Not Tested`, see below |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r10-gemini-helper-endpoint` (branch `codex/module-dependency-r10-gemini-helper-endpoint`); the validation ran in a fresh clone of the commit under test (sandbox `/tmp/api105r10`, removed afterwards).
- Project type and runtime stack: pnpm monorepo, TypeScript; core `autobyteus-ts` (vitest 4.1.12, `tsc`); Node v22.23.5, pnpm 10.28.2, Linux aarch64.
- Project testing guideline path(s): `TESTING.md` (root), `TEST-CATALOG.md`; no closer `TESTING*.md`. `AGENTS.md`, `DESIGN.md`, `RELEASE.md` read for scope.
- Conflicting, missing, or unclear project instructions: none. (TESTING.md's "Core library tests" row names `pnpm -C autobyteus-ts test`; I ran the catalog's groups `ts-llm` and `ts-other` as the catalog says for changes to LLM and utility code, in one vitest command per group.)
- Changed build-input paths (TESTING.md list compared with `git diff --name-only 1100d70291 HEAD -- . ':!tickets'`): `None` (five paths: two `autobyteus-ts/src` files and three `autobyteus-ts/tests` files); the fresh-start build proof is not triggered, and I still used a fresh clone, a frozen install and the core build.
- Required environment variables or secrets available: `N/A` (none needed; synthetic keys only; the test vault is deliberately unset, no key was read from any `.env` file or the environment).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` ("Core library tests", "Using the test catalog", "Both typechecks, whatever the change touches", Rules 2, 5, 6, 9) | the project's test layers and rules | catalog groups by `node scripts/test-catalog/files.mjs <group>`; both typechecks; never test against the user's running AutoByteus; stop what I start; assertions first; no failure closed as pre-existing without its cause |
| `TEST-CATALOG.md` | groups `ts-llm`, `ts-other`, `others` | file lists per layer key; "Changes that reach other features" rule 3 |
| `autobyteus-ts/package.json` | scripts | `build` = `clean-dist.mjs && tsc -p tsconfig.build.json && verify-runtime-dependencies.mjs`; `test` = `vitest run` |
| `scripts/module-cycles` (`pnpm check:module-cycles --ticket`) | AC-002 | needs the base ref in the clone (`git update-ref refs/remotes/origin/personal <base>`); refuses uncommitted changes in files it reads; run before any build |
| `AGENTS.md` (real provider keys) | keys only through the test vault | none used |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| fresh clone, unprivileged uid 65534, private loopback-only network namespace, `env -i`, disposable HOME with offline caches | `/tmp/api105r10` | `bin/prepare gate`, `bin/clone gate <worktree> <sha>`, `bin/run <case> <command…>` | one heavy run at a time; `uptime` checked | `git status` clean, HEAD equals the commit under test | `rm -rf /tmp/api105r10`; scripts archived in `evidence/API-scripts/` |
| loopback HTTP relay (`http.createServer` on `127.0.0.1:<random port>`) inside `journey.mjs` | the clone | started and closed by the script | records method, URL, `x-goog-api-key`, authorization; answers 200 JSON, SSE or 503 | the first scenario's request arrives | `server.close()` at the end of the script; process exits |
| built core `dist` (HEAD) and `dist-base` (base build, same compiler, in the clone) | `autobyteus-ts/` | `pnpm -C autobyteus-ts build`; `tsc -p tsconfig.build.json --outDir dist-base` at the base | needed by the journey and the emitted-output comparison | the build exits 0 | removed with the sandbox |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| a synthetic key value, a spy key resolver, an AI Studio / Vertex runtime selection | `SecretValue.fromString('synthetic-…')`; runtime selections `{ kind: … }`; the unit tests' own helpers | no real key, no network beyond loopback, no user node, no port 8000/8001, no data of the user | in-process only |
| environment base URLs (`GOOGLE_GEMINI_BASE_URL`, `GOOGLE_VERTEX_BASE_URL`) set to the loopback relay inside the journey process only, removed after each scenario | the SDK's own documented fallback (it reads them when no `baseUrl` is given) | the process environment is `env -i` plus the allowlist; nothing persistent | unset in `finally` |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design spec; the change touches no stored data).
- Design-spec and implementation-handoff references: `design-spec.md` (persisted data), `implementation-handoff.md` (Persisted Data Transition Check).
- Representative existing-data setup and required behavior: none.
- Evidence planned for the approved outcome: none beyond confirming no storage path is in the diff (API-03: five paths, all under `autobyteus-ts/src` and `autobyteus-ts/tests`).
- Migration-specific completion/recovery scenarios: `N/A`.
- Upstream ambiguity or reroute required: `No`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/utils/gemini-helper.test.ts` (the existing runtime-selection and key cases; plus 11 new cases in "Gemini client transport: a base URL (a provider relay) and single attempt") | per-runtime constructor options; the new cases pin AI Studio + base URL (with and without single attempt), the refusal (Express, Project, unconfigured) before key resolution and client construction, single attempt per runtime without a base, an explicit `false`, an empty base on AI Studio and on Vertex | AC-003 (a)–(d), UC-002..004 | `Still Valid` | API-05b, API-06a P2 (the new cases pass against the base helper with the option name mapped), API-07 H1–H12 | none (no edit by me) |
| `autobyteus-ts/tests/unit/llm/api/llm-endpoint-requests.test.ts` | seven LLM clients (OpenAI, Anthropic, DeepSeek, Grok, GLM, Mistral, Gemini) under an endpoint with only `fetch` doubled: path and key header, among them the Gemini AI Studio relay (path `/relay/fixture/v1beta/models/fixture:generateContent`, `x-goog-api-key`); the origin-replacement unit case; the Gemini Vertex Express refusal; the factory's refusal for a provider without an endpoint; plus the new trailing-slash Gemini case | AC-003, UC-002, UC-003 | `Still Valid` | API-05b, API-06a P2, API-07 L1, L4, L5, L8 | none |
| `autobyteus-ts/tests/unit/llm/api/gemini-llm-helper-transport.test.ts` (new, 4 cases) | what GeminiLLM hands the helper (address from the endpoint with the Google origin replaced and trailing slashes dropped, the single-attempt flag, an empty base as given, no base without an endpoint and not Google's address); the helper is mocked by name | REQ-001, REQ-003, DEC-002; the M12 finding | `Still Valid` | API-05b; API-06a P3 (3 of 4 fail at the base: GeminiLLM passes `endpoint` there); API-07 L2, L3, L6 killed only by this file | none |
| `autobyteus-ts/tests/unit/llm/api/gemini-llm.test.ts`, `compaction-single-attempt-transport.test.ts` | GeminiLLM behavior and the single-attempt path | UC-002, UC-004 | `Still Valid` | API-05b | none |
| `autobyteus-ts/tests/unit/secrets/vault-module-graph.test.ts` | the `llm/api/gemini-llm.ts` entry stays vault-free (it now has a value import of `llm-endpoint.ts`) | design E-notes, AC-004 | `Still Valid` | API-05b | none |
| six multimedia Gemini tests (`tests/unit/multimedia/{audio,image,video}/api/gemini-*-client.test.ts` and `*-client-factory.test.ts`) | the three clients call the helper with no transport; the helper is mocked by name (the audio test also uses `importActual`) | AC-001 ("multimedia unchanged"), UC-004 | `Still Valid` | API-05b | none |
| `autobyteus-ts/tests/integration/llm/api/gemini-llm-wire-contract.test.ts` | GeminiLLM against the installed SDK over a real loopback socket with an injected client (it does not call the helper) | UC-002 (wire shape) | `Still Valid` | runs in `ts-llm` (API-05c, passes) | none |
| live-gated Gemini tests (`tests/integration/llm/api/gemini-llm.test.ts`, `gemini-read-file-m4a-live.test.ts`, `gemini-tool-call-handler-live.test.ts`) | real Gemini calls | UC-002..004 | `Still Valid` (not runnable here) | skipped without the live gate and a key (API-05c lists 8 skipped tests in the first) | `Not Tested`, see below |
| the other six clients' endpoint cases in `llm-endpoint-requests.test.ts` and the rest of `ts-llm` / `ts-other` | unchanged behavior of untouched clients | passing through | `Still Valid` | API-05c, API-05d | none |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 scope, base | repository state | `Existing Test` | `probes/state.sh` in the fresh clone: HEAD, base present, product diff 5 paths, product tree = `735c89f767` | proves what is validated |
| API-02a | AC-004 | install | `Existing Test` | `pnpm install --frozen-lockfile` alone | the release job's own install order |
| API-03 | AC-001, AC-004, UC-001 | static inventory | `Temporary Probe` | `probes/inventory.sh`: no `/llm/` in `src/utils`, the two-file source diff with its hunks, the option gone with no alias, users by name, manifests and docs | an oracle of my own, independent of the implementer's |
| API-04 | AC-002, AC-004 | module graph, catalog, licensing, hygiene | `Existing Test` | `probes/cheap.sh`: `pnpm check:module-cycles --ticket` first, then `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py` | cycles before any build |
| API-04b | AC-002 | module graph | `Temporary Probe` | diff of my count/result lines with SD-01's | the designer's experiment is the reference |
| API-05a | AC-001, AC-004 | core build | `Existing Test` | `pnpm -C autobyteus-ts build` | build gate |
| API-05b | AC-003, UC-002..004 | unit | `Existing Test` | `probes/named.sh`: the 12 Gemini-related files, verbose (expect 210) | the directly changed boundary |
| API-05c / 05d | AC-003, passing through | catalog groups | `Existing Test` | `probes/layers.sh ts-llm` and `ts-other` (156 files) | the catalog's picks for this change |
| API-06a | AC-003, REQ-003 | base parity | `Temporary Probe` | `probes/base-parity.sh`: the named files at the base (194); HEAD's new helper cases and the trailing-slash case against the base helper with the option mapped; the seam test at the base | "new tests run against the base helper" |
| API-06b | AC-003 | test inventory | `Temporary Probe` | diff of the verbose test lines HEAD vs base (expect +12, none lost; +4 seam) | nothing lost or renamed |
| API-06c | UC-001, REQ-001, AC-004 | emitted output | `Temporary Probe` | `probes/emit-compare.sh`: base build vs HEAD build, hashes of every `.js`, `.d.ts`, map; the diff of the two modules | proves the rest of core is byte-identical and the two modules differ only by the hunks |
| API-07 | REQ-003, AC-003 | mutation | `Temporary Probe` | `probes/mutations.sh`: 20 mutants of the helper and GeminiLLM against the 12 files | proves the durable tests discriminate |
| API-08a / 08b | UC-002..004, REQ-003 | real SDK over a real socket | `Journey` | `probes/journey.mjs` against HEAD's `dist` and the base's `dist-base`, then `journey-diff.sh` | the one boundary no durable test drives |
| API-08c | the journey's own sensitivity | journey | `Temporary Probe` | `probes/journey-controls.sh`: four mutated copies of HEAD's `dist` must change the observations | a journey that cannot fail proves nothing |
| API-09a / 09b | AC-004 | typechecks | `Existing Test` | server and web `typecheck` (each compares with its committed baseline) | TESTING.md: both typechecks |
| API-09c | AC-004 | core test-config typecheck | `Temporary Probe` | `tsc -p tsconfig.json --noEmit` at HEAD and the base, sorted error lines diffed; unused-locals sweep of the two touched files | no type gate exists for core tests |
| API-10a–g | `others` always run | catalog `others` | `Existing Test` | server-unit (+ graphql control), scripts-node, `package:autobyteus-ts`, server-integration, web-nuxt, `conversation-order`, `native-input-history`, web-probe; cause of the known red by git queries | the catalog's always-run group |
| API-11 | secrets | repository | `Existing Test` | `scripts/check_secrets.sh <base>..HEAD` and gitleaks over the ticket folder (host, after the evidence commit) | the project's secret gate |
| API-13 | cleanliness | the clone | `Temporary Probe` | `probes/final-state.sh`; sandbox removal | what the run leaves behind |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

None. The implementer's five product-test paths cover every case I planned to make durable (helper options, refusal before key lookup, empty base, GeminiLLM seam, request-level relay path). See Ambiguities for the one sharper variant I considered and did not add.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None. (No test asserted the old option name except the helper's own tests, which the implementer rewrote around the new option: API-03 shows no existing test line was deleted.)

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| live Gemini provider tests and a real Google AI Studio or relay call | gated by `RUN_LIVE_PROVIDER_TESTS=1` and a Gemini key in the test vault; not set up for this run; the sandbox is loopback-only; AC-003 does not require one | low: the SDK, key header and path are observed over a real socket against a loopback relay; the request shape is identical at the base and at HEAD | `No` (no criterion needs it) | none; delivery may run them if the user wants live proof |
| Vertex Project without an endpoint, on the wire | needs Google credentials (the SDK stops at "Could not load the default credentials") | very low: only the constructor options (project, location, base) are observed through the real SDK client (S12) and the unit tests; the code path is untouched | `No` | none |
| `autobyteus-web/tests/e2e/others/native-video-node.mjs` (web-probe layer) | needs `ffmpeg` and a phone or simulator; no code of this ticket is on its path | none | `No` | none (same decision in rounds 6–9) |
| `pnpm check:module-cycles --strict` on the integrated merge | the merge commit does not exist yet | the ticket-scope check equals SD-01 (API-04b) | `No` | delivery runs it on the merge (expect autobyteus-ts 11/29/2, 64/298/41, 78/347/46; totals 91/226/260 on this base) |
| other operating systems and CPU architectures; Node versions other than v22.23.5 | one environment | very low: pure TypeScript logic, no platform code | `No` | none |
| the whole server and web suites | no server or web file changed; the catalog's `others` group and both typechecks ran | very low | `No` | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| The design asked for a GeminiLLM-level trailing-slash relay case in `llm-endpoint-requests.test.ts` to pin the address computation; it cannot, because `@google/genai` drops one trailing slash itself (raw base and computed base give the same request URL). The implementer found it (IMP-06b, M12) and added a seam test in a new file in the same folder instead. I reproduced it: mutant L2 (raw base) is killed only by the seam test; journey control N2 shows the wire differs only at two trailing slashes. | none: a placement departure from DEC-003 that the implementer disclosed, with no source, scope or behavior change; reviewers passed it | API-07 L2; API-08c N2; `implementation-handoff.md` Known Risks 1 | none |
| With `@google/genai` 2.24.0 a client without `retryOptions` makes exactly one attempt on a 503, so the single-attempt option cannot be told from the default on the wire (the request-level pin in `applySingleAttemptRetry` also exists). The helper's client-level option is pinned by the constructor-argument tests and by the real SDK client's recorded options (journey S5, S12). | none: SDK behavior, not this ticket's; the explicit `attempts: 1` is a protective pin and its behavior is unchanged | `API-08a` S4, S4b, S5; `node_modules/@google/genai` `apiCall` | none |
| With an endpoint and an unconfigured runtime the answer is `GEMINI_ENDPOINT_NEEDS_AI_STUDIO`, not `GEMINI_RUNTIME_UNCONFIGURED` (the refusal is before the `switch`), as at the base. The implementer pinned it (Known Risk 3). | none: unchanged behavior, recorded as current | API-06a P2, API-08a S8 | none |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes` (executed; see the report)
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the validation's value beyond the implementer's is first-hand reruns at the final tree in a fresh clone, 20 own mutants, an emitted-output byte comparison, and a real-SDK-over-socket journey with base-vs-HEAD observation equality and negative controls.
