# API/E2E Execution Coverage Report — autobyteus-512

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1; code review pass CRR-001 of IR-001
- Prior round reviewed: none
- Base merged since the prior round: `No` (first round; `origin/personal` has moved since the branch's base `4f85e08da4`, the refresh is delivery's)
- Deviations from the investigation's plan, and why:
  - API-12 added: API-07 indexed past work only after the semantic collections existed, so it did not show that data
    written by the previous build keeps working.
  - API-09 extended to the real Antigravity CLI: the suite's `agy` mode drives the scripted CLI, and AC-010 says every
    runtime. Run with a temporary copy of the suite (one line changed), not committed.
  - API-09, live suite assertion corrected: a real model may save notes of its own, so only the scripted agent's
    document list is exact.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches/tickets/in-progress/autobyteus-512-memory-searches/evidence/api-e2e`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

macOS arm64 (Darwin 25.5.0). Production code is the same in `e561c6450a` and `47ea87ef76` (the latter adds only my two
test files). Every data root was new and test-owned; the user's app and `~/.autobyteus` were not used.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `e561c6450a` | own fresh clone | Node v22.23.1; release-workflow desktop build `1.5.20-beta.7` | `env -i` |
| ENV-2 | `e561c6450a` | packaged server inside that build | Electron's Node v24.19.0 | real embedding model `granite-embedding-small-english-r2`, downloaded by the product |
| ENV-3 | test files of `47ea87ef76` | own clone | real Studio server in-process (Vitest) | scripted AGY CLI; deterministic fake embedding model |
| ENV-4 | test files of `47ea87ef76` | own clone | as ENV-3 with real runtimes: Claude Agent SDK (claude 2.1.354, haiku), Codex 0.179.0 (gpt-6.1-terra), Grok 2.0.25 (grok-4.7), native AutoByteus (deepseek-v4-flash), DeepSeek Harness 0.3.0-rc.4 (deepseek-v4-flash), Antigravity 1.6.2 (gemini-4-carbon-low) | host sign-ins (Codex: throwaway `CODEX_HOME`); test vault through a sharing node for the native and DeepSeek runs |
| ENV-5 | base `4f85e08da4`, then `e561c6450a` | two own clones | built servers on Node v22.23.1, one data root | real embedding model; scripted AGY |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | — | install | fresh clone, `pnpm install --frozen-lockfile` | ENV-1 | `Pass` | `API-02-fresh-start.log` | `EXIT 0` under the install heading | |
| API-02 | — | desktop release build | workflow's repository checks, `pnpm build:electron:mac -- --arm64`, its Prisma and terminal verify steps | ENV-1 | `Pass` | `API-02-fresh-start.log` | `[typecheck] PASS`; the DMG line; `ok: node-pty spawn probe`; no tracked file changed by the build | The implementation handoff says no build input changed; `autobyteus-server-ts/scripts/evaluate-memory-search.mjs` matches `*/scripts/**`, so this case was needed. Other platforms and signing not run |
| API-03 | AC-001..005, 008, 009; REQ-004 | unit, integration, typechecks, memory E2E, gates | `Reused` IMP-01..IMP-09 | — | `Pass` | — | — | Only ticket documents changed between their commit `c4a51296db` and `e561c6450a`. The one red left (NAS-83..89) is red on the base: out of scope, FU-001 |
| API-04 | REQ-009, AC-010 | runtime system prompt (heading rule moved) | base and branch `containAuthoredMarkdownHeadings` over every `.md` file and random documents | ENV-1 | `Pass` | `API-04-heading-containment.txt`, `.mjs.txt` | `"comparisons":1767568` … `"different":0` | |
| API-05 | AC-001, 002, 005, 010; REQ-007 | the tool through MCP on a real server | `SEARCH_MEMORY_LIVE_E2E=agy` live suite, the `tests/e2e/runtime/memory` folder and `agent-semantic-memory.e2e.test.ts` | ENV-3 | `Pass` | `API-05-memory-e2e.log`, `API-05-search-memory-agy.json` | `SM-agy`, `SM-agy-list`, `SM-agy-groups`, `SM-agy-upgrade` ✓; `Tests  18 passed (18)` | Listing has the whole description and `enum` `semantic`/`episodic`; unknown values refused |
| API-06 | AC-001, 002; REQ-002 | every kind of run, and restored runs | `search-memory-member-runs.e2e.test.ts` (new): standalone, Team shared and team-local member, Org direct agent and Team member, delegated agent and delegated team coordinator, two restored runs | ENV-3 | `Pass` | `API-06-member-runs.log`, `API-06-member-runs.json` | `MR-01`..`MR-04` ✓; per caller exactly its own and the global document | |
| API-07 | AC-008; REQ-007; UC-002 | packaged server, real embedding model | node without the model; the product's download; searches until coverage is absent; meaning match; another agent's document; edit; past work; restart | ENV-2 | `Pass` | `API-07-real-model.log`, `API-07-calls.json`, `API-07-probe.mjs.txt` | `PASS API-07.1 search downloaded nothing: files under embeddings/models: 0`; `coverage sequence: … not ready yet … "coverage":null`; `RESULT all checks passed` | Agent is scripted; model, server and search are real |
| API-08 | REQ-007 | in-memory FTS5 on the desktop's Node | covered by API-07.1 (word match in the packaged server) | ENV-2 | `Pass` | `API-07-real-model.log` | `PASS API-07.1 words without model` | |
| API-09 | AC-010, AC-005 | each real runtime converts the schema and calls | live suite, one runtime per run: search with no `memory_type` (twice), `semantic`, `episodic` | ENV-4 | `Pass` | `API-09-runtimes.log`, `API-09-search-memory-{claude,codex,grok,autobyteus,deepseek,agy-real}.json` | one passed `SM-<runtime>` per block; in each JSON the four calls and their groups | First Grok run failed on my test, not the product: Grok had saved its own note, which the search found |
| API-10 | AC-007; REQ-006; UC-001 | real agent behavior | an earlier writer run does a job and is corrected; three unrelated runs; a fresh run of the same agent gets a similar job with no path | ENV-2, Claude `sonnet` | `Pass` | `API-10-ac007-live.log`, `API-10-record.json`, `API-10-successor-work-journal.md`, `API-10-probe.mjs.txt` | `search_memory calls: 1`; `opened the earlier run's journal: 1`; `later outline: 6 bullet lines; marketing words: []` | It also read the note the earlier run had saved. All four corrections are applied in its outline. One run of one model |
| API-11 | — | repository gates for my test changes | both typechecks, `check:test-catalog`, `check:module-cycles --ticket`, licensing, artifact hygiene | ENV-1 | `Pass` | `API-11-gates.log` | two `[typecheck] PASS`; `717 folder lines; OK`; `no new reciprocal folder pair` | The first server typecheck found two type errors in my test edit; fixed (type annotation only) before commit |
| API-12 | design "Persisted Data" | data from the previous build | base server indexes past work with the real model; this build searches both memories on the same data | ENV-5 | `Pass` | `API-12-base-data.log`, `API-12-probe.mjs.txt` | `PASS API-12.1`..`API-12.6`; `RESULT all checks passed` | Two earlier attempts stopped on my probe's own GraphQL field name and enum case |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-05, API-06, API-07, API-09 | `Proven` | |
| AC-002 | Yes | API-06 (exact lists per caller), API-07.3 (also by meaning), API-05, API-09 | `Proven` | |
| AC-003 | Yes | API-03 (unit) | `Proven` | |
| AC-004 | Yes | API-03 (IMP-02 identical before/after; IMP-06 Memory page query), API-12.3 | `Proven` | |
| AC-005 | No (REQ-005 is Should) | API-03 (unit: the other memory is not read), API-05 (refusals), API-09 (each category on each runtime) | `Proven` | |
| AC-007 | Yes | API-10; EXP-02, EXP-03 (stub, upstream) | `Proven` | |
| AC-008 | Yes | API-07.1 (no index, no model: words, `coverage`, no download), API-03 (unit: no folder yet, empty group with a note) | `Proven` | |
| AC-009 | Yes | API-03 (unit: planted key in text, heading and journal) | `Proven` | |
| AC-010 | Yes | API-05 (listed contract), API-09 (six runtimes), API-04 and API-05's `agent-semantic-memory` cases (prompt unchanged) | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | API-03, 05, 06, 07, 09, 10 | AC-007 is model behavior: one live run (plus the upstream stub runs, 5 of 5) | more live runs, other models |
| Changed-boundary execution directness | 90% | 98% | API-07, 09, 10, 12 run the tool on real servers and runtimes | negligible | — |
| Cross-boundary integration realism and mock gap | 75% | 97% | real embedding model, six real runtimes, packaged server | the per-runtime suite uses fake embeddings; the real model is proven with a scripted and a Claude agent | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | API-06 (every run kind), API-12 | member and delegated runs were run on the MCP path only; a native member was not run: the native factory refuses an agent whose ID is not the run ID, so its identity is the run's by construction | a live native Team member |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 95% | restore (API-06), restart, download, edit (API-07), refusals (API-05), unit cases | switching the embedding model with semantic collections present not run (accepted in design review, unchanged embedding layer) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-02, 07, 08; no web or shell file changed | only the arm64 macOS build | release runners |
| Durable regression coverage quality and relevance | 95% | 95% | one new file, one updated | real-runtime cases are gated and paid; no real-Antigravity mode in the suite; AC-007 and the real-model checks are temporary probes | — |

- Overall post-repository confidence: 83%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: AC-007 rests on model behavior; a native member run was not exercised.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API`, `Project Desktop Validation`, `Lifecycle`
- Gap addressed: only a stub had shown AC-007; only the scripted runtime had shown the new argument; only a fake
  embedding model had run through a server; the new "run not active" failure needed every kind of run.
- Browser validation: not needed. No web file changed, and the Memory page builds its own strings from the unchanged
  GraphQL result (IMP-06 reused).

## Desktop Application Validation

- Approach: fresh-start release build; its packaged server run on Electron's Node as the desktop runs it (API-07,
  API-10). The application window was not launched: nothing in it changed.
- Cases: API-02 (packaging), API-07/08 (server on the desktop's Node, `node:sqlite` FTS5, the real model's worker).
- Effect on any already-running desktop application: `None`
- Not directly proven: other operating systems and CPU types, signing. No effect on this change's confidence.

## Persisted-Data Transition Checks

- Approved decision: `Directly Usable — No Migration`
- Representative existing data: journal-card vectors, memory index and Work Journals written by the base build (API-12)
- Followed without an unnecessary migration: `Yes` (index `READY` at once; store schema identical; base rows untouched)
- Version-specific branch, dual read/write, or compatibility fallback observed: `No`
- Residual risk: none material

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage retained only for compatibility: `No`
- Reroute classification: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `Yes` (commit `47ea87ef76`)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-member-runs.e2e.test.ts` | `Added` | API-06 | |
| `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts` | `Updated` | API-05, API-09 | |

- Attached for proportional test-code review: `Yes`
- Removed paths: none

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model behind an agent | scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`) in API-05, 06, 07, 12 and API-10's unrelated runs | exact, repeatable tool calls | none for the server; real models in API-09, 10 |
| Embedding model | deterministic fake in API-05, 06, 09 | repeatable meaning matches, no download | closed by API-07, 10, 12 with the real model |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Run roots `/private/tmp/api512`, `/private/tmp/api512b` (clones, builds, data roots, temporary homes with vault access copies, throwaway `CODEX_HOME`, probes, full logs) | Yes | removed | done |
| Test sharing node on 127.0.0.1:29780 (`~/.autobyteus-test/start-sharing-node.sh`, started under `env -i`) | Yes (the process) | stopped; its data and log stay | port free |
| Test servers and probe servers | Yes | stopped by the suites and probes | none left running |
| Claude and Grok session folders of my runs' temporary workspaces | Yes | removed by exact name | done |
| Two Antigravity conversations of the real-CLI run (`7b779e99-…`, `ba210bc5-…` under `~/.gemini/antigravity-cli`) | Yes | left: the CLI's shared index names them and I do not edit it | left in the CLI's history |
| Untracked `dist/` folders in the ticket worktree | No (there before this round) | untouched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, only for the user, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes:
  - No product defect found.
  - Observations, no action asked: a run's Work Journal records what `search_memory` returned, semantic snippets
    included (renderer unchanged; investigation note C-9 says it shows only the query). Grok and DeepSeek saved notes of
    their own during an earlier turn, and a later search found them.
  - FU-001 (red on the base) and FU-002 stand as recorded.
