# API/E2E Revision Record · module-dependency-r10-gemini-helper-endpoint

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This record keeps the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer handoff (direct route, Small / Low), Round 1 | SR-001, SR-002 (solution), ARCH-REV-001 (architecture review), IR-001 (implementation), CRR-001 (code review) | N/A | Pass / 95.7% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the Gemini helper's plain base URL (core's helper stops importing llm)

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, Round 1 (Task autobyteus-105 / Task 98 Round 10), with the user's standing rule DEC-004; code review CRR-001 (Pass 10/10, no findings, review commit `c994767565`) arrived during planning
- Triggering finding or case IDs: none (first round)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002; ARCH-REV-001; IR-001; CRR-001; delivery `N/A`
- Why this baseline was recorded: first completed validation result of the ticket
- Coverage decisions or durable test paths changed: none by me. The implementer's three test paths (`autobyteus-ts/tests/unit/utils/gemini-helper.test.ts`, `…/llm/api/llm-endpoint-requests.test.ts`, `…/llm/api/gemini-llm-helper-transport.test.ts`) judged `Still Valid`: 19 of 20 of my mutants of the helper and GeminiLLM are killed, the 20th (another host in the Google literal) is equivalent by design. The seam test is the only killer of three of them (raw base, empty base dropped, single-attempt flag not forwarded), which confirms the implementer's finding that the request-level trailing-slash case alone cannot discriminate the address computation.
- Cases added, changed, removed, or rechecked: API-01 to API-13 (see the report's Cases table); no implementer result was reused: every implementer claim was rerun first hand at the final tree (named Gemini tests 194 → 210, `ts-llm` + `ts-other` 145 files passed / 11 live-gated skipped / 953 tests, cycle result equals SD-01, typechecks, core `tsc` error lines, new cases against the base helper); added by me: the emitted-output comparison (API-06c), 20 own mutants (API-07), the real-SDK loopback journey with base-vs-HEAD equality and four negative controls (API-08a/b/c), the rest of the `others` group (API-10a–g)
- Commands, environment, fixture, or broader-validation delta: a fresh clone of `c994767565` (product tree `735c89f767`) in a loopback-only, unprivileged sandbox (`/tmp/api105r10`, removed); frozen install; cycle check first, then catalog, licensing, hygiene; core build; base-vs-HEAD runs in one clone (named files 194 vs 206 + 4, new helper cases against the base helper with the old option 27/27, every emitted file hashed: 1864 of 1872 identical, the 8 that differ are the two modules' `.js`, `.d.ts` and maps); the journey drove the built `GeminiLLM`, the real helper and the real `@google/genai` 2.24.0 against a loopback relay (78 observations, base = HEAD, 0 scenario errors); server and web typechecks; the always-run `others` group.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Independent Group Pick, Union, basis, scenarios, surfaces, discovery, inventory, Planned Cases, Not Tested, Ambiguities, decision); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-001); `evidence/API-*.log` and `evidence/API-scripts/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.7% overall (97 / 97 / 94 / 95 / 96 / N/A / 95); no applicable category below 90%
- New or remaining failure IDs: none (`Fail`: none). Two non-green cases are closed with causes: API-10b (the `web-generated-graphql-current` test fails only in the loopback-only sandbox because corepack cannot fetch pnpm; passes with the cached pnpm, API-10b2) and API-10f's `native-input-history` (known red since round 6: the harness imports a module deleted by `c17a11f2ef`; absent at the base and at HEAD; follow-up FU-001, already sent, Task autobyteus-827 confirmed open 2026-12-14)
- Recommended owner: `/delivery_engineer` (Pass on the direct Small / Low route; no test-code review required)
- Remaining risks, blocked evidence, or untested scope: no real Gemini or relay call was made (the live-gated tests need `RUN_LIVE_PROVIDER_TESTS=1` and a Gemini key in the test vault; the sandbox is loopback-only), so the real service is not exercised, only the request the real SDK sends; `@google/genai` 2.24.0 makes one attempt on a 503 unless `retryOptions` are present, so the single-attempt option is pinned by the unit tests and the SDK client's recorded options, not by retry counts on the wire; the `web-probe` `native-video-node.mjs` file needs `ffmpeg` and a phone; Linux aarch64 and Node v22.23.5 only; the strict module-cycle run on the integrated merge is delivery's (expect autobyteus-ts 11/29/2, 64/298/41, 78/347/46 and totals 91/226/260 on the base I used, `1100d70291`)
