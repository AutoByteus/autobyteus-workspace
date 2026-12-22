# API/E2E Coverage Investigation — autobyteus-512

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (SR-003, approved)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec (required on every route): [design-spec.md](design-spec.md) (SR-004)
- Supplemental Task Artifacts: [tool-description.txt](tool-description.txt)
- Design Review Report: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md) (ARCH-REV-002)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md) (IR-001)
- Code Review Report: [code-review-report.md](code-review-report.md) (Pass; CR-001, CR-002 Low)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md) (CRR-001)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Current API/E2E Revision ID: `API-REV-001` (first round)
- Current Investigation Round: 1
- Trigger: code review pass CRR-001 from `/code_reviewer` (Medium / High)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

`search_memory {query, limit?, memory_type?}` answers with `semantic` (matching parts of the asking agent's own and the
global semantic memory, at most 5, one per document: scope, file, lines, heading, snippet, with its own
`coverage`/`note`) then `episodic` (the past-work result of before, unchanged except the note's words "in episodic
memory"). Who asks is read from the active run (`AgentRunManager.getActiveRun`), never sent by the agent. Words always
match; meaning only with the embedding model on disk; a search never starts a download. The description is
`tool-description.txt`. Nothing is added to the system prompt (REQ-009).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004, UC-005.
- Real-use scenarios added from investigating the implemented behavior:
  - UC-001/002 by **every kind of run that can call the tool**, each with its own start path: standalone run, Team
    member (shared and team-local agent), Org direct agent and Org Team member, delegated agent, delegated Team member,
    and a run restored after Stop. Trigger: the agent calls `search_memory` during its turn. Why added: the change makes
    the call fail ("Agent run '<id>' is not active.") when the run is not found, which was not possible before, and the
    design says to verify the asking agent's identity on every runtime. The motivating case (2026-12-19) was a Team member.
  - UC-002 across a server restart (vectors are stored; the next search loads the model again).
  - UC-002 on a node where the user downloads the embedding model after agents already searched.
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected (not tested): another agent's or a teammate's semantic documents as a search target
  (tested only as a refusal to show them, AC-002), other nodes, narrowing episodic memory to own/team runs.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 one search gives lessons and past work apart, the agent opens them | `Changed` | design DS-001 | Server-level proof of both groups; live run (AC-007) |
| UC-002 find a rule in own/global semantic memory | `New` | DS-002 | Server-level proof; real embedding model; privacy |
| UC-003 node-wide recall of past work | `Refactored` | DS-003; AC-004 | Unchanged: reuse IMP-02 and IMP-06, and the live suite's past-work case |
| UC-004 search one memory | `New` | `memory_type` | Server-level and per-runtime call with the enum |
| UC-005 Memory page | `Passing through` | GraphQL → `searchEpisodicMemory` | Unchanged: reuse IMP-06 (`memory-search-graphql` E2E) |
| Runtime system prompt (heading rule moved to `utils/markdown-headings.ts`) | `Refactored` | REQ-009 | Prove the containment output is unchanged |
| Tool schema on every runtime | `Changed` | AC-010 | A real call with `memory_type` per runtime; listing where readable |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `memory-search/semantic`, manifest | unit suite (fake embeddings) | real embedding model; real folders through the server | built server with the real model |
| API / transport / contract | Yes | tool schema, result shape, description (MCP and native) | unit, scripted AGY E2E | each runtime's own schema conversion | gated live suite per runtime |
| Frontend component / state | No | no web file changed | — | — | none |
| Browser integration / user journey | No | Memory page result unchanged | `memory-search-graphql` E2E | — | none |
| Authentication / session / permissions | Yes | which semantic folders a run reads (privacy, REQ-002) | unit (watches folder reads) | identity of member/delegated runs | scripted runtime through real root/run paths |
| Desktop renderer / web-equivalent UI | No | — | — | — | none |
| Desktop shell / Electron-specific integration | No | no shell change; `node:sqlite` in-memory FTS5 runs on the desktop's Node too | Node 22 tests | the packaged desktop's Node (24) | fresh-start desktop build; a probe of the in-memory FTS5 on Electron's Node |
| Process / lifecycle | Yes | run restore; model load after restart | none | restore and restart paths | scripted E2E; built-server restart |
| Persisted-data transition | Yes (derived only) | new vector collections | unit | existing embeddings store with other collections | built-server probe |
| Worker / queue / distributed coordination | Yes | background embedding of documents | unit with fake runner | the real worker | built server with the real model |
| External integration | Yes | real models calling the tool; embedding model download not triggered | stub experiments only | real agent behavior (AC-007) | live runs |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches`
  (reports, evidence, test commits). Execution checkout: my own clone `/private/tmp/api512/clone` of `e561c6450a`.
- Project type and runtime stack: pnpm workspace; server Node 22 / Fastify / GraphQL / WebSocket; Vitest.
- Project testing guideline path(s): `TESTING.md`; test catalog `TEST-CATALOG.md`.
- Conflicting, missing, or unclear project instructions: the live suite's header uses the host login for Claude/Grok,
  TESTING.md prefers a throwaway CLI config. I follow the header for Claude and Grok and use a throwaway `CODEX_HOME`
  for Codex.
- Changed build-input paths: `autobyteus-server-ts/scripts/evaluate-memory-search.mjs` (matches `*/scripts/**`). The
  implementation handoff says none changed; by the guideline's list one did. Fresh-start build case API-02.
- Required environment variables or secrets available: `Yes` (test vault access file; signed-in CLIs).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, environments, vault, safety | E2E under `env -i`; test-owned data; fresh-start build; both typechecks |
| `TEST-CATALOG.md` | groups | `memory`, `agent-tools`; runtime groups for prompt/every-runtime changes |
| `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts` header | live gates | `SEARCH_MEMORY_LIVE_E2E=<runtime>` |
| `tests/e2e/helpers/collaboration-root-harness.ts` | real Agent/Team/Org roots with scripted AGY | `startCollaborationHarness` |
| `~/.autobyteus-test/start-sharing-node.sh` | test sharing node on 127.0.0.1:29780 | not running after a Mac restart; start it under `env -i` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Clone | `/private/tmp/api512/clone` | `pnpm install --frozen-lockfile`, fresh build, then `prepare:source` + `build` | Node 22 | exit 0 | `rm -rf /private/tmp/api512` |
| Test server (E2E) | clone | started by vitest | test-owned data dir | suite | suite teardown |
| Built server (probe) | clone | `node dist/app.js --port <free> --data-dir <own>` under `env -i` | own data root | health request | kill own PID |
| Test sharing node | 779 worktree build | as its script, under `env -i` | loopback | answers on 29780 | kill the PID I started |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agents, teams, orgs | GraphQL creation in the test server | test-owned data root | removed with the root |
| Semantic documents | files written into the folders the run's prompt names | as an agent writes them | removed with the root |
| Embedding model | downloaded by the product into the probe's data root | public pinned files; never the user's folder | removed with the root |
| Provider keys | test vault | never printed or stored | access copy removed with the home |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`
- References: design-spec "Persisted Data / State Transition Decision"; implementation-handoff check section
- Representative existing data and required behavior: journal-card vectors and index already in the embeddings store
  keep working after semantic collections are added; past-work results unchanged
- Evidence planned: API-12, base build writes, this build reads (journal vectors and store schema unchanged; past work
  found by meaning beside the new semantic collections); API-07 shows both kinds of collection in one store
- Upstream ambiguity or reroute required: none

## Independent Group Pick

Disclosure: I read the implementation handoff (with its Test Impact Plan) before writing this pick, so it is not blind.
I made the pick from the diff and the catalog's rules.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `memory` | memory search, its tool, its live suite | — |
| `agent-tools` | `search_memory`'s argument, result, description | behavior removed or replaced (flat result) |
| `agent-runs` | heading rule under the prompt composer | runtime system prompt |
| runtime groups (`autobyteus`, `claude`, `codex`, `antigravity`, `grok`, `deepseek`) | AC-010: every runtime converts the new schema; catalog rule 8 (prompt) | runtime system prompt |
| `teams`, `orgs`, `collaboration` | the asking agent must be found for every member and delegated run | — |
| `others` | always | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `memory` | Both | durable cases added/updated; reuse unit results |
| `agent-tools` | Both | reuse unit/integration results |
| `agent-runs` | Both | reuse unit results; differential containment probe (API-04) |
| `others` | Both | reuse IMP-03/IMP-09; rerun catalog, typechecks, module cycles for my test changes |
| runtime groups | API/E2E only | one live `search_memory` call each (API-09); no other runtime-group test reads the changed schema or result |
| `teams`, `orgs`, `collaboration` | API/E2E only | member-kind case in the `memory` folder (API-06); their own suites do not call the tool, so none is rerun |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/memory-search/semantic-memory-search.test.ts` | semantic search rules | AC-001..003, 008, 009 | `Still Valid` | IMP-03 | reuse |
| `tests/unit/agent-tools/memory/search-memory-tool.test.ts` | two groups, `memory_type`, both entry forms | AC-001, 004, 005, 009 | `Still Valid` | IMP-03 | reuse |
| `tests/unit/memory-search/memory-search.test.ts`, `memory-search-evaluation.test.ts` | past work | AC-004 | `Still Valid` | IMP-03 | reuse |
| `tests/architecture/others/application-database-opens.test.ts` | listed DB opens | — | `Still Valid` | IMP-03 rerun | reuse |
| `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts` | tool on every run; asserts run IDs only | AC-010 | `Needs Update` | read | add semantic group, `memory_type`, schema assertions; add `deepseek` runtime |
| `tests/e2e/memory/memory/memory-search-graphql.e2e.test.ts` | Memory page search | AC-004, UC-005 | `Still Valid` | IMP-06 | reuse |
| `tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts` | journal words searchable | — | `Still Valid` | IMP-06 | reuse |
| `usage-limit-switch-built-server`, `autobyteus-native-tool-search`, `model-routing-delegation`, `project-task-boundaries`, `configured-skill-on-demand-loading` | tool name / success / ID containment | — | `Still Valid` (none reads the flat shape) | grep | not run: no asserted behavior changed |
| `autobyteus-ts` tool-search tests with a `search_memory` stub | tool search over a stub | — | `Out Of Scope` | own stub description | none |

## Planned Cases

| Case ID | UC / AC / REQ | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | — | install | `Temporary Probe` | fresh clone, `pnpm install --frozen-lockfile` | fresh-start rule |
| API-02 | — | desktop release build | `Temporary Probe` | workflow's repository checks, `pnpm build:electron:mac -- --arm64`, Prisma and terminal verify steps | build-input path changed |
| API-03 | AC-001..005, 008, 009; REQ-004 | unit, integration, typechecks, E2E, gates | `Reused` | IMP-01..IMP-09 | only ticket documents changed since `c4a51296db` |
| API-04 | REQ-009 | prompt heading containment | `Temporary Probe` | base and branch containment functions over every `.md` file and adversarial inputs | a refactor: the equivalence is one-off |
| API-05 | AC-001, 002, 005, 010; REQ-007 | tool through MCP on a real server, fake embeddings | `Durable` | live suite, `SEARCH_MEMORY_LIVE_E2E=agy` | wiring from run to folders |
| API-06 | AC-001, 002; REQ-002 | every member kind and a restored run | `Durable` | new E2E with `startCollaborationHarness` | new failure mode; privacy per identity |
| API-07 | AC-008; REQ-007; UC-002 | built server, real embedding model | `Temporary Probe` | no model → no download; product download; coverage states; meaning match; edit; privacy by meaning; restart; past work | needs a 55 MB model download and depends on model ranking |
| API-08 | REQ-007 | the in-memory FTS5 index on the desktop's Node | `Temporary Probe` | run the word match under Electron's Node | the desktop runs the server on Node 24 |
| API-09 | AC-010; AC-005 | each real runtime: call with and without `memory_type` | `Durable` (the live suite) / run | live suite for `autobyteus`, `claude`, `codex`, `grok`, `deepseek` | each runtime converts the schema itself |
| API-10 | AC-007; REQ-006; UC-001 | real agent behavior | `Temporary Probe` | predecessor does a job and is corrected; fresh run gets a similar job without a path; record its tool calls | model behavior, paid, not deterministic |
| API-11 | — | repository gates for my test changes | `Existing Test` | both typechecks, `check:test-catalog`, artifact hygiene, licensing, `check:module-cycles --ticket` | guideline |
| API-12 | design "Persisted Data": `Directly Usable — No Migration` | data written by the base build, used by this build | `Temporary Probe` | base server (own clone of `4f85e08da4`) indexes past work with the real model; this build then searches both memories on the same data root | added during execution: API-07 indexed past work only after the semantic collections existed, so it did not show this |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-06 | `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-member-runs.e2e.test.ts` | no test calls the tool from a Team, Org or delegated run, where the asking agent's identity now decides what is read and whether the call succeeds |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-05, API-09 | `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts` | semantic group and `memory_type` cases; schema assertion; `deepseek` runtime | IMP-07's temporary case is the starting point |

Decision changed during execution (API-09, Grok): a real model may save notes of its own in its semantic folder
during the earlier turn (Grok and DeepSeek did), and the search rightly finds them. The live suite therefore asserts
the exact document list only for the scripted agent; for a real model it asserts that the two planted documents are
there and that every other document lies in the asking agent's folder or the global one. Another agent's document is
still asserted absent.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order: fresh-start build first (nothing prepared), then prepare the clone, then one heavy run at a time.
- Environment: every server under `env -i`; scripted AGY needs `ANTIGRAVITY_CLI_COMMAND` and a throwaway `HOME`.
- Readiness: suite hooks; built server health.
- Seed data: agents, semantic documents and past runs made through the product in the test root.
- Identities: signed-in `claude`, `grok` (host login), `codex` (throwaway home, linked auth), test vault for
  `autobyteus` and `deepseek`.
- Evidence: suite JSON (`SEARCH_MEMORY_E2E_EVIDENCE_DIR`), probe JSON and logs, tool-call lists.
- Cleanup: terminate runs, stop servers and the sharing node I start, remove `/private/tmp/api512`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| macOS x64, Linux and Windows desktop builds, signing | need the release runners | none specific to this change | No | release pipeline |
| The user's own nodes and their real semantic folders with the changed build | the user's data is never used by a test | none beyond synthetic coverage | No | none |

## Ambiguities Or Reroute Triggers

None that reroutes. One inaccuracy noted: investigation note C-9 says the Work Journal renderer shows only the query of
`search_memory`. It also shows the result (seen in API-10's journals; the renderer is unchanged by this ticket), so the
semantic snippets a run received are part of its journal. No requirement or acceptance criterion depends on C-9, and
journals already hold the text of the semantic documents an agent writes or reads.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: the base branch has moved (autobyteus-896 merged into `origin/personal`); this round validates the ticket
  branch as handed off, and the base refresh is delivery's.
