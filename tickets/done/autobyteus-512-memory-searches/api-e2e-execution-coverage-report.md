# API/E2E Execution Coverage Report — autobyteus-512

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-002`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 2; code review pass CRR-003 of IR-002 (SR-005: every agent's semantic memory, `owner` in words)
- Prior round reviewed: 1 (API-REV-001, `Pass`, 96%). Its semantic evidence for AC-001, 002, 007, 008 and 010 is replaced
  by this round's; its evidence for past work, the release build and existing data still holds.
- Base merged since the prior round: `No` (`origin/personal` is at `2adb47d78c`; a trial merge has no conflict; the
  refresh is delivery's)
- Deviations from the investigation's plan, and why:
  - API-13 gained a temporary probe after its first run found that one unreadable application file also costs other
    application agents their names (FU-004).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches/tickets/in-progress/autobyteus-512-memory-searches/evidence/api-e2e`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

macOS arm64 (Darwin 25.5.0), Node v22.23.1. Production code tested is `624fd67c78`; `828b11fc85` adds only my test file.
Every data root was new and test-owned; the user's app and `~/.autobyteus` were not used.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-6 | `624fd67c78` | own fresh clone | frozen install, server build | `env -i` |
| ENV-7 | `624fd67c78` + the new test file | own clone | real Studio server in-process (Vitest) | scripted AGY CLI; deterministic fake embedding model |
| ENV-8 | `624fd67c78` | own clone | built server `dist/app.js` | real embedding model `granite-embedding-small-english-r2`, downloaded by the product |
| ENV-9 | `624fd67c78` | own clone | Studio server in-process with real runtimes: Claude Agent SDK (claude 2.1.354, haiku), Codex 0.179.0 (gpt-6.1-terra), Grok 2.0.25 (grok-4.7), native AutoByteus (deepseek-v4-flash), DeepSeek Harness 0.3.0-rc.4 (deepseek-v4-flash), Antigravity 1.6.2 (gemini-4-carbon-low) | host sign-ins (Codex: throwaway `CODEX_HOME`); test vault through a sharing node for native and DeepSeek |

## Cases

Cases API-01 to API-12 keep their round-1 IDs; API-13 and API-14 are new.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | — | install and build | fresh clone, `pnpm install --frozen-lockfile`, `prepare:source`, server build | ENV-6 | `Pass` | — | — | Three exit codes 0; this is the checkout the later cases ran in |
| API-02 | — | desktop release build | round 1 | — | `Pass` | `API-02-fresh-start.log` | the DMG line | Reused: no build-input path changed since `e561c6450a` |
| API-03 | AC-001..005, 008, 009, 011; REQ-004 | unit, integration, typechecks, module cycles, repository checks, web gates | `Reused` IMP-10..IMP-17 (and IMP-02) | — | `Pass` | — | — | Only ticket documents changed between `dd39e06de2` and `624fd67c78`. The two reds are outside the ticket (FU-001, FU-003) |
| API-04 | REQ-009 | prompt heading containment | round 1 | — | `Pass` | `API-04-heading-containment.txt` | `"different":0` | Reused: that code is unchanged |
| API-05, API-06 | AC-001, 002, 005, 010 | the tool through MCP on a real server; every member kind and a restored run | `Reused` IMP-15 | — | `Pass` | — | — | Ran at `dd39e06de2`, same code; `Tests  15 passed (15)` with `SM-agy*` and `MR-01`..`MR-04` |
| API-07 | AC-001, 002, 008; REQ-007; UC-002 | built server, real embedding model, documents of three agents and the global one | no model → word match and no download; the product's download; searches from the first until the index is complete; meaning matches; edit; removed folder; past work; restart | ENV-8 | `Pass` | `API-07-r2-real-model.log`, `API-07-r2-calls.json`, `API-07-r2-probe.mjs.txt` | `PASS API-07.1 search downloaded nothing`; `not-ready -> partial -> absent`; `PASS API-07.3 meaning match in another agent's document` with its owner; `304 -> 4`; `memory-journal-cards|3, semantic-memory|4` | A first run failed two checks of my probe (it demanded rank 1; it listed the store before the background journal sync); corrected and rerun in full |
| API-08 | REQ-007 | FTS5 on the desktop's Node | round 1 | — | `Pass` | `API-07-real-model.log` | `PASS API-07.1 words without model` | Reused: word matching is unchanged |
| API-09 | AC-010, 002, 005 | each real runtime: `owner` and `memory_type` | the live suite, one runtime per run: no `memory_type` (twice), `semantic`, `episodic` | ENV-9 | `Pass` | `API-09-r2-runtimes.log`, `API-09-r2-search-memory-{claude,codex,grok,autobyteus,deepseek,agy-real}.json` | one passed case per runtime; in each JSON the planted documents each with `owner`, and one group when `memory_type` is set | Real Antigravity through a temporary one-line copy of the suite, as in round 1 |
| API-10 | AC-007; REQ-006; UC-001 | real agent behavior | a writer run does an outline and is corrected; three unrelated runs; another agent holds a fitting lesson; a fresh writer run gets a similar outline with no path | ENV-8, Claude `sonnet` | `Pass` | `API-10-r2-ac007-live.log`, `API-10-r2-record.json`, `API-10-r2-successor-work-journal.md`, `API-10-r2-probe.mjs.txt` | `search_memory calls: 1`; `opened the earlier run's journal: 1`; `opened the other agent's lesson: 1`; `approval requests (auto-approve on): 0` | The outline follows all four corrections (6 bullets, opens with the problem, no marketing word, example last) and the reviewer's lesson (reading minutes). It also read the note the earlier run had saved. One run of one model |
| API-11 | — | repository gates for the new test | server typecheck, `check:test-catalog`, `check:module-cycles --ticket`, licensing, artifact hygiene | ENV-6, clone at `828b11fc85` | `Pass` | `API-11-r2-gates.log` | `[typecheck] PASS`; `3677 test files … OK`; `no new reciprocal folder pair` | The 3 module-cycle review items are the source change's, as in IMP-12 |
| API-12 | design "Persisted Data" | data of the previous build | round 1 | — | `Pass` | `API-12-base-data.log` | `RESULT all checks passed` | Reused: journal store and pipeline unchanged; API-07.5 shows both collections in one store |
| API-13 | AC-002; UC-002 | `owner` from the real definition loaders | `search-memory-owners.e2e.test.ts` (new): org-owned agent, org-owned team's agent, application team agent and application agent (shortened folders), renamed, broken while running, never loaded, unreadable application file, deleted, packages removed; plus a temporary probe of the unreadable-file case with two applications | ENV-7 | `Pass` | `API-13-owners.log`, `API-13-search-memory-owners.json`, `API-13-broken-application-file-probe.log`, `API-13-probe.e2e.test.ts.txt` | `3 passed`; the owner at each step in the JSON; the probe's `broken` line | The probe found the pre-existing listing problem of FU-004 (below) |
| API-14 | UC-001, "opens the files" | tool approval when reading files, auto-approve off | a Claude run and a Codex run read their own lesson, another agent's, and an earlier journal | ENV-8 | `Pass` | `API-14-approval.log`, `API-14-probe.mjs.txt` | the request count per read | An observation, no criterion: Claude asks for another agent's lesson and for an earlier journal, not for its own; Codex asks for none |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-05 (IMP-15), API-07, API-09 | `Proven` | |
| AC-002 | Yes | API-13 (org, application, shortened folders, gone and unreadable), API-06 (team), API-07.3 (another agent, by meaning), API-09 | `Proven` | |
| AC-003 | Yes | API-03 (unit) | `Proven` | |
| AC-004 | Yes | API-03 (IMP-02 identical; IMP-17 shows the code unchanged) | `Proven` | |
| AC-005 | No (REQ-005 is Should) | API-03 (unit), API-05 (refusals), API-09 (each category on each runtime) | `Proven` | |
| AC-007 | Yes | API-10; EXP-06 (stub, upstream, 8 of 8) | `Proven` | |
| AC-008 | Yes | API-07.1, API-07.2, API-03 (unit: no document, empty group with a note) | `Proven` | |
| AC-009 | Yes | API-03 (unit) | `Proven` | |
| AC-010 | Yes | API-05 (listed contract, IMP-15), API-09 (six runtimes), API-04 (prompt unchanged) | `Proven` | |
| AC-011 | No | API-03 (unit) | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | API-03, 05, 07, 09, 10, 13 | AC-007 is model behavior: one live run (plus the upstream stub runs) | more live runs, other models |
| Changed-boundary execution directness | 90% | 98% | API-07, 09, 10, 13 run the tool on real servers and runtimes | negligible | — |
| Cross-boundary integration realism and mock gap | 75% | 97% | real embedding model; six real runtimes; real definition, team, org and application loaders | the per-runtime suite uses fake embeddings; the real model is proven with a scripted and a Claude agent | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | API-13, API-06; packages imported as a user imports them | the semantic group no longer depends on who asks; a user's own node and folders are not used | — |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | every `owner` fallback, rename, removal (API-13); loading states, edit, removed folder, restart (API-07) | switching the embedding model with semantic collections present not run (embedding layer unchanged) | — |
| User-surface, browser, and desktop-shell confidence | 90% | 95% | no web or shell file changed; API-02; approval behavior observed (API-14) | only the arm64 macOS build | release runners |
| Durable regression coverage quality and relevance | 95% | 95% | the new owner test; the two reviewed suites | real-runtime cases are gated and paid; AC-007 and the real-model checks are temporary probes | — |

- Overall post-repository confidence: 86%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: AC-007 rests on model behavior.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API`, `Lifecycle`
- Gap addressed: only a stub had shown AC-007 with the new description; only the scripted runtime had returned `owner`;
  only fake embeddings had searched several agents' folders through a server.
- Browser and desktop validation: not needed. No web or shell file changed, and no build input changed.

## Persisted-Data Transition Checks

- Approved decision: `Directly Usable — No Migration`
- Representative existing data: round 1's data written by the base build (API-12, reused); this round journal and
  semantic vectors in one store (API-07.5)
- Followed without an unnecessary migration: `Yes`
- Version-specific branch, dual read/write, or compatibility fallback observed: `No`
- Residual risk: none material

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility: `No`
- Compatibility-only or legacy-retention behavior observed: `No` (`scope` and the asking-agent lookup are gone)
- Durable coverage retained only for compatibility: `No`
- Reroute classification: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `Yes` (commit `828b11fc85`)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-owners.e2e.test.ts` | `Added` | API-13 | |

- Attached for proportional test-code review: `Yes`
- Removed paths: none

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model behind an agent | scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`) in API-05, 06, 07, 13 and API-10's unrelated runs | exact, repeatable tool calls | none for the server; real models in API-09, 10, 14 |
| Embedding model | deterministic fake in API-05, 06, 09, 13 | repeatable, no download | closed by API-07, 10 with the real model |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Run root `/private/tmp/api512r2` (clone, data roots, temporary homes with a vault access copy, throwaway `CODEX_HOME`, probes, full logs) | Yes | removed | done |
| Test sharing node on 127.0.0.1:29780 | Yes (the process) | stopped; its data and log stay | port free |
| Test servers and probe servers | Yes | stopped by the suites and probes | none left running |
| Claude (5) and Grok (2) session folders of my runs' temporary workspaces | Yes | removed by exact name | done |
| Antigravity conversation of the real-CLI run under `~/.gemini/antigravity-cli` | Yes | left: the CLI's shared index names it and I do not edit it | left in the CLI's history |
| Untracked `dist/` folders in the ticket worktree | No (there before) | untouched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, only for the user, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes:
  - No defect found in the changed code.
  - **FU-004 (pre-existing, not urgent):** while one application-package team agent's `agent-config.json` cannot be
    parsed, the definition listing fails as a whole. The Agents page query errors, and `search_memory` names every
    application agent's documents, healthy ones included, by the long folder name until the file is fixed. The search
    itself succeeds; Org and shared agents keep their names. I judged it outside the ticket because the listing code is
    unchanged and the product's agent list already fails in that state. REQ-002 ("each names its owner") does not hold
    for those agents meanwhile; reclassify if you judge it part of this ticket.
  - **For the user, no action asked:** with auto-approve off, a Claude agent is asked for approval when it opens another
    agent's lesson, as it is for an earlier run's journal. Codex does not ask. With auto-approve on, neither asks.
  - FU-001 to FU-003 stand as recorded.
