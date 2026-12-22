# API/E2E Coverage Investigation — autobyteus-512

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (SR-005, approved)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec (required on every route): [design-spec.md](design-spec.md) (SR-005)
- Supplemental Task Artifacts: [tool-description.txt](tool-description.txt)
- Design Review Report: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md) (IR-002)
- Code Review Report: [code-review-report.md](code-review-report.md) (Pass)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md) (CRR-003)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: code review pass CRR-003 (IR-002, SR-005) from `/code_reviewer` (Medium / High)
- Prior Investigation Reviewed: round 1 (this file before this update; API-REV-001, commit `e780191c11`)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

SR-005 replaces two behaviors round 1 proved. `search_memory {query, limit?, memory_type?}` now searches **every
agent's** semantic memory and the global one (not only the asking agent's own), and each semantic result says `owner`
(whose document it is, in words) in place of `scope`:

- global folder → `Everyone (shared by all agents)`;
- an agent's folder → the definition's name, with its team or org in brackets when it belongs to one;
- definition gone or unreadable → the definition ID as the folder says it; a shortened folder name → that name.

The episodic group and the code that finds past work are unchanged. The search no longer needs to know who asks for the
semantic group. The description is `tool-description.txt` (new: open both the fitting lessons and the most similar
earlier run's journal). Nothing is added to the system prompt. Files' permissions do not change (Scope Guardrail).

**What round 1's evidence still proves:** AC-004 (past work unchanged), REQ-009 (heading containment code unchanged),
the desktop release build (no build input changed since), the in-memory FTS5 on Electron's Node (word matching
unchanged), and existing data usable without migration (store and journal pipeline unchanged). Its semantic evidence
for AC-001, AC-002, AC-007, AC-008 and AC-010 no longer holds.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004, UC-005.
- Real-use scenarios added from investigating the implemented behavior (UC-002, the owner a result names):
  - the document's agent is defined inside an Org (org-owned agent; an org-owned team's local agent);
  - it is bundled with an installed application (the application's team member; the application's own agent). Their
    IDs are long, so their folders have shortened names and are found only through the definition list;
  - its definition was deleted, or its application removed, while its folder stays;
  - the user renamed it, or hand-edited its files into something that cannot be read.
  Trigger in all: another agent calls `search_memory` during its turn and reads `owner`.
- UC-001, the step "opens the files": the agent reads a file in **another agent's** folder, which is outside the
  folders a Claude or Codex run is prepared with. Trigger: the agent's own file read, with tool approval on or off.
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected (not tested): narrowing past work to own or team runs; other nodes; hiding one
  agent's notes from another (accepted by Ryan; #497).

## Changed Behavior Summary (since round 1)

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-002 every agent's semantic memory | `Changed` | SR-005, REQ-002 | Server-level proof with several agents; real embedding model across folders |
| UC-002 `owner` in words | `New` | design Data Contract; `memory-owners.ts` | Real definitions through the server, every kind and every fallback |
| UC-001 open both groups, another agent's lesson among them | `Changed` | description; EXP-06 (stub) | Live run (AC-007) with the real tool |
| UC-001 reading another agent's file under tool approval | `New` consequence | implementation handoff; review | Observe per runtime that treats the two folders differently |
| Result shape on every runtime (`owner`, no `scope`) | `Changed` | AC-010 | Real calls per runtime |
| UC-003, UC-005 past work, Memory page | `Passing through` | IMP-17 (no difference) | Reuse |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `memory-owners`, `semantic-memory-search` | unit (stubbed definitions, fake embeddings) | real definition loading (org, application, deleted, unreadable); real model across folders | server E2E; built server with the real model |
| API / transport / contract | Yes | result field `owner`; description | unit, scripted AGY E2E (IMP-15) | each runtime's conversion and reading of the result | gated live suite per runtime |
| Frontend / browser | No | — | — | — | none |
| Authentication / permissions | Yes | what one agent sees of another's notes (accepted); runtime file access to another agent's folder | unit | approval behavior of real runtimes | live probe |
| Desktop shell | No | — | — | — | none |
| Process / lifecycle | No new | — | MR-04 restore (IMP-15) | — | none |
| Persisted-data transition | Yes (derived only) | one `semantic-memory` collection | unit | the real store with journal vectors beside it | built-server probe |
| Worker / queue | Yes | background embedding of all folders | unit with fake runner | the real worker across folders | built server with the real model |
| External integration | Yes | real models calling the tool and opening files | stub experiments | real agent behavior (AC-007) | live runs |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches` (reports,
  evidence, test commits). Execution checkout: my own clone `/private/tmp/api512r2/clone` of `624fd67c78`.
- Project type and runtime stack: pnpm workspace; server Node 22 / Fastify / GraphQL / WebSocket; Vitest.
- Project testing guideline path(s): `TESTING.md`; test catalog `TEST-CATALOG.md`.
- Conflicting or unclear project instructions: the live suite's header uses the host login for Claude and Grok;
  TESTING.md prefers a throwaway CLI config. As in round 1, I follow the header and use a throwaway `CODEX_HOME`.
- Changed build-input paths since round 1's fresh-start build (`e561c6450a`): none (`git diff --name-only`).
- Required environment variables or secrets available: `Yes` (test vault access file; signed-in CLIs).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, environments, vault, safety | E2E under `env -i`; test-owned data; typechecks; load limits |
| `TEST-CATALOG.md` | groups | `memory`, `agent-tools`, `agent-definitions` |
| live suite header (`search-memory-default-tool-live`) | live gates | `SEARCH_MEMORY_LIVE_E2E=<runtime>` |
| `tests/fixtures/application-configuration/build-package.mjs` | importable application package with a bundled team and agent | `importApplicationPackage`, `LOCAL_PATH` |
| `tests/e2e/helpers/collaboration-root-harness.ts` | real Agent/Team/Org roots with scripted AGY | `startCollaborationHarness` |

| Component / Dependency | Start / Setup | Readiness | Stop / Cleanup |
| --- | --- | --- | --- |
| Clone | `git clone --no-local`, `pnpm install --frozen-lockfile`, `prepare:source`, `build` (Node 22) | exit 0 | `rm -rf /private/tmp/api512r2` |
| Test server (E2E) | started by vitest | suite hooks | suite teardown |
| Built server (probes) | `node dist/app.js --data-dir <own> --port 0` under `env -i` | listening line and GraphQL answer | kill own PID |
| Test sharing node | 779 worktree build, under `env -i` | answers on 29780 | kill the PID I started |

| Data / Fixture / Identity Need | Creation Method | Safety | Cleanup |
| --- | --- | --- | --- |
| Agents, teams, orgs, application | GraphQL creation and package import in the test server | test-owned data root | removed with the root |
| Semantic documents | files written into the folders the server names | as an agent writes them | removed with the root |
| Embedding model | downloaded by the product into the probe's data root | public pinned files | removed with the root |
| Provider keys | test vault | never printed or stored | access copy removed with the home |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration` (only derived vectors; SR-004's per-folder collections were never
  released).
- Representative existing data and required behavior: journal vectors and index already in the store keep working beside
  the `semantic-memory` collection.
- Evidence: round 1's API-12 (base build writes, branch reads) stays valid for the journal side, which did not change;
  API-07 this round shows both kinds of collection in one store.

## Independent Group Pick

Disclosure: I had read the implementation handoff (with its Test Impact Plan) before writing this pick, so it is not
blind. I made the pick from the SR-005 diff and the catalog's rules.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `memory` | search, owners, semantic folders, both `search_memory` suites | behavior removed or replaced: own-and-global only |
| `agent-tools` | result and description; `asking-agent` removed | behavior removed or replaced: `scope` |
| `agent-definitions` | search reads definitions; Model Router template text | — |
| runtime groups | AC-010: every runtime returns the new result | — |
| `others` | always | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `memory` | Both | reuse unit and E2E results; add owner cases (API-13) |
| `agent-tools` | Both | reuse unit results |
| `agent-definitions` | Both | reuse; owner lookups proved in API-13 |
| `llm-providers`, `agent-runs` | Plan only | reuse the unit results the plan ran (template text; heading rule unchanged since round 1) |
| `others` | Both | reuse; rerun catalog, typechecks, gates for my test change |
| runtime groups | API/E2E only | one live `search_memory` run each (API-09); no adapter changed, so their own suites are not rerun |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/memory-search/memory-owners.test.ts` | owner per kind and fallbacks, stubbed definition service | AC-002 | `Still Valid` | IMP-11 | reuse |
| `tests/unit/memory-search/semantic-memory-search.test.ts` | every agent's documents, one collection | AC-001..003, 008, 009, 011 | `Still Valid` | IMP-11 | reuse |
| `tests/unit/agent-tools/memory/search-memory-tool.test.ts` | two groups, `owner`, `memory_type` | AC-001, 004, 005, 009 | `Still Valid` | IMP-11 | reuse |
| `tests/unit/agent-memory/{definition-folder-names,agent-semantic-memory}.test.ts` | folder names, `agentFolders` | AC-002 | `Still Valid` | IMP-11 | reuse |
| `tests/unit/memory-search/memory-search{,-evaluation}.test.ts` | past work | AC-004 | `Still Valid` | IMP-02, IMP-11 | reuse |
| `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts` | tool on every run; own, global and another agent's document with owners | AC-001, 002, 005, 010 | `Still Valid` (rewritten by implementation, reviewed) | IMP-15; read | run per real runtime (API-09) |
| `tests/e2e/runtime/memory/search-memory-member-runs.e2e.test.ts` | every member kind, restore; owners of shared, team-local, standalone agents | AC-001, 002 | `Still Valid` | IMP-15 | reuse |
| `tests/e2e/agent-definitions/agent-definitions/agent-semantic-memory.e2e.test.ts` | prompt sections, folder view | REQ-009 | `Still Valid` (prompt unchanged) | unchanged code | not run |
| `tests/e2e/memory/**` (GraphQL search, work journal) | Memory page | AC-004, UC-005 | `Still Valid` | IMP-15 | reuse |

No existing test still asserts `scope` or own-and-global (`grep` over `autobyteus-server-ts/tests`).

Gap: no test with a real server shows the owner of an org's own agent, an application's agent or a removed
definition. The unit tests stub the definition service, which is where these cases can go wrong.

## Planned Cases

| Case ID | UC / AC / REQ | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | — | install | `Temporary Probe` | fresh clone, `pnpm install --frozen-lockfile`, server build | the checkout for this round |
| API-02 | — | desktop release build | `Reused` | round 1's run | no build input changed since `e561c6450a` |
| API-03 | AC-001..005, 008, 009, 011 | unit, integration, typechecks, gates | `Reused` | IMP-10..IMP-17 | only ticket documents changed since `dd39e06de2` |
| API-04 | REQ-009 | heading containment | `Reused` | round 1 | code unchanged |
| API-05, API-06 | AC-001, 002, 005, 010 | tool through MCP on a real server; every member kind | `Reused` | IMP-15 (15 passed at `dd39e06de2`) | same code; header and counts in the evidence |
| API-07 | AC-001, 002, 008; REQ-007; UC-002 | built server, real embedding model, documents of several agents | `Temporary Probe` | no model → no download; download; "not ready yet" → partial → absent; meaning match in another agent's document; edit; owners; restart | needs the model download; depends on model ranking |
| API-08 | REQ-007 | FTS5 on Electron's Node | `Reused` | round 1 | word matching unchanged |
| API-09 | AC-010, 002, 005 | each real runtime: `owner`, `memory_type` | `Durable` (run) | live suite for `claude`, `codex`, `grok`, `autobyteus`, `deepseek`; real `agy` through a temporary copy | each runtime passes the result and schema itself |
| API-10 | AC-007; REQ-006; UC-001 | real agent behavior | `Temporary Probe` | predecessor is corrected; another agent holds a fitting lesson; a fresh run gets a similar job with no path; record tool calls and approval requests. Passes when it opens the earlier journal | model behavior, paid |
| API-11 | — | repository gates for my test change | `Existing Test` | typechecks, `check:test-catalog`, hygiene, licensing, `check:module-cycles --ticket` | guideline |
| API-12 | Persisted Data decision | base data with the new build | `Reused` | round 1 | journal store and pipeline unchanged |
| API-13 | AC-002; UC-002 | owner names from real definitions through the server | `Durable` | new E2E: org-owned agent, org-owned team's local agent, application team member and application agent (shortened folders), renamed, unreadable, deleted, application removed | the gap above |
| API-14 | UC-001 step "opens the files" | tool approval when reading another agent's file | `Temporary Probe` | Claude and Codex, approval not automatic: ask a run to read its own document, then another agent's; record which reads ask | only these two runtimes are prepared with a folder list |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-13 | `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-owners.e2e.test.ts` | `owner` depends on how real definitions load (org packages, application bundles, shortened folders, removal); a change there would not fail any stubbed test |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order: clone and build first, then one heavy run at a time.
- Environment: every server under `env -i`; scripted AGY needs `ANTIGRAVITY_CLI_COMMAND` and a throwaway `HOME`.
- Identities: signed-in `claude`, `grok` (host login), `codex` (throwaway home, linked auth), test vault for
  `autobyteus` and `deepseek`.
- Evidence: suite JSON (`SEARCH_MEMORY_E2E_EVIDENCE_DIR`), probe JSON and logs, tool-call lists.
- Cleanup: terminate runs, stop servers and the sharing node I start, remove `/private/tmp/api512r2`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| macOS x64, Linux and Windows desktop builds, signing | need the release runners | none specific to this change | No | release pipeline |
| The user's own nodes and their real semantic folders | the user's data is never used by a test | which of their lessons match is not judged | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one new E2E file)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: a new durable test goes back to `/code_reviewer` for the proportional test-code review.
