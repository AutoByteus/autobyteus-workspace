# API/E2E Coverage Investigation — autobyteus-926

## Independent Group Pick

Recorded before opening the Test Impact Plan. TESTING.md + TEST-CATALOG.md.

| Group | Reason | Cross-cutting kind |
|---|---|---|
| agent-runs | required composer input and run start | 1,8 |
| autobyteus-runtime, claude-runtime, codex-runtime, antigravity-runtime, acp-runtime, grok-runtime, deepseek-runtime | every composing backend, including both ACP users | 8 |
| app-runtime | application-owned prompt and catalog | 1,8 |
| memory | episodic path and adjacent semantic sections | — |
| collaboration, teams, orgs | member prompts including parity tests | 1 |
| running-agent-updates, skills, projects | skill, project section adjacency; thread construction | 1,8 |
| restart-resume, runtime-switch, run-history | re-composition / retained instructions | 1,8 |
| agent-tools, mcp-and-tool-lists, compaction, streaming | Claude harness clients and system instruction consumers | 7,8 |
| others | mandatory repository-wide checks | always |

Both picks include all rows except orgs, restart-resume, runtime-switch, agent-tools, mcp-and-tool-lists and compaction (API only; inspected for constructors and readers: no independent composed prompt check, Org roots covered by CPW, manual fixtures or unchanged helper imports only; no live compaction per TESTING). Implementation only: app-config, migrations, agent-definitions, agent-packages, runtime-accounts; include all for actual prompt readers below. All other groups unaffected as in implementation-handoff.md Test Impact Plan: no UI, tool, provider, API or transport behavior, no core, mobile, desktop, schema, build or storage change. Cross-check: pnpm --silent test-catalog:files with all catalog IDs, rg over tests and helpers for composer names, removed getter, semantic/episodic headings, promptOf, baseInstructions, systemPrompt variants, rules, READ_AGENT_PROMPT and harness references. Hand-set prompt strings, CLI argument fixtures and source labels do not read composed prompts.

## Investigation Meta / Current Requirement And Design Basis

Round 1; handoff-implementation.md, requirements-doc.md, investigation-notes.md, solution-revision-record.md SR-002, design-spec.md DS-001, implementation-handoff.md and implementation-revision-record.md IR-001. Direct Medium / Low; both reviews and histories, prior execution, supplements and delivery re-entry N/A. API-REV-001 in api-e2e-revision-record.md on completion. No prior results except implementation. No design, compatibility or data-transition mismatch.

## Supported Scenarios And Real Usage / Changed Behavior Summary

| UC | Status | Requirement and evidence | Consequence |
|---|---|---|---|
| UC-001 | New | REQ-001,003; DS-001 | Resolve own existing file at composition, exact words before semantic sections across runtimes and homes; observe later launch and open what it names |
| UC-002 | Passing through | REQ-002,003; DS-001 | No file, no insertion or whitespace. First runs unchanged |

No rejected or unclassified scenarios. No new permission or retroactive change to retained instructions.

## Changed Surface And Boundary Classification

Domain: metadata lookup, absolute validation, optional insertion; lifecycle: backend start/restore; external boundary: instructions delivered to runtime. Units exercise exact rendering and selection but cannot prove materialized catalog → subsequent run. Need actual server and instructions. HTTP, WS, MCP and provider transport are drivers, not changed interfaces. No renderer, shell, auth, persistence, distributed/worker or schema change.

## Project Execution Discovery / Live Environment And Fixture Plan

Worktree as in investigation-notes.md; base 9ed7d842ee...b816bcf229, no TESTING.md build inputs or new workspace imports. No closer testing guide. No instruction conflict.
- AGENTS.md, autobyteus-{server-ts,web}/AGENTS.md, TESTING.md, TEST-CATALOG.md, root and package READMEs: pnpm frozen install present; Node 22, serial, load check before heavy work. No new CLI offer/launch method, only instruction text. Check actual instruction readers, not every unrelated runtime version.
- Package manifests, autobyteus-server-ts/vitest.config.ts, scripts/integration-test-prerequisites.mjs: isolated Vitest Prisma and launch credential; integration preparation builds server and Brief. Both package typechecks. Web Nuxt prepare, maxWorkers=2.
- E2E and probes env -i, resolved disposable HOME/TMPDIR, PATH, only gates from files. Test-owned Studio GraphQL/WS and AGY fixture, normal definition creation, capsule read, wait for catalog, second launch. No edits to user data. Built node/Chrome only for probes that need it. Harness readiness and teardown; remove owned scratch. Live only where required, test vault installer and suite gates; no keys from shell/files. Access file present, availability to verify.

## Existing Durable Coverage Inventory

| Cases / stems | AC | Decision and reason |
|---|---|---|
| IMP-03 through 07,11,12 | all | Still Valid: fixed snapshots, direct compose calls, five real-file factories, app home, naming, store, isolation and parity checked on same code |
| agent-semantic-memory SM-04/05; collaboration-prompt-wording | 001–003 | Needs Update: Project→Semantic adjacency only true on first run; cut collaboration at earliest memory heading |
| agent-run-prompt-fallback, brief-package-team-prompt, claude-moved-application-run-resume, native factory integration | 003,004 | Still Valid: real integrated bootstrap/restore |
| API-08–13 listed below | 001–004 | Still Valid: heading order on fresh agents, semantic paths, prompt capture and readiness, Claude explicit null |
| others | gates | Still Valid, whole group except native-video-node (mobile media interactive server, no standalone assertions; no mobile journey) |
| manual runtime/SDK instructions, session configuration doubles, unused getter | — | Out Of Scope: not composed instruction readers |

## Planned Cases

| ID | UC / AC | Reality | Boundary / kind | Steps and reason |
|---|---|---|---|---|
| API-01 | both / all | No user sequence | Reused | IMP-01–12 on e7b3b1df72, ticket-only delta, final scripts and counts verified. Recheck gates affected by test changes |
| API-02 | both / all | No user sequence | Existing build | server test:integration:prepare |
| API-03 | both / 001–003 | Passed | Durable E2E | SM-04/05, see below |
| API-04 | both / 003 | No user sequence | Durable E2E | CPW whole file |
| API-05 | both / all | No user sequence | Existing gates | server and web typecheck. If compiler heap exhausted, inspect Nuxt input size, rerun with adjusted young generation (old-space cap unchanged) |
| API-06 | both / 003,004 | No user sequence | Existing integrations | four named integrations + others |
| API-07 | both / gates | No user sequence | Existing | others: node, core, server, web, native-input-history and conversation-order |
| API-08 | both / 003 | No user sequence | Existing scripted AGY | agent-package-definitions-live-refresh, daily-assistant-collaborator, project-run-history, search-memory-member-runs |
| API-09 | both / 003 | No user sequence | Existing AGY readiness | delegator-view-follows-child, team-tab-subtree-messages, own-stream-turns-read-once, background-step-stop-own-view, history-list-read-timing |
| API-10 | both / 002–004 | No user sequence | Existing runtime | configured-skill-on-demand-loading, grok-build-runtime-replay, application-import-codex-launch, runtime-accounts-graphql |
| API-11 | UC-001 / 004 | No user sequence | Existing migrations | application-memory-folders-startup and two-nodes if released fixture available |
| API-12 | both / 003 | No user sequence | Existing gated readers | agent-semantic-memory-live, Claude interrupt-resume, createClaudeLiveAgentHarness auth marker/background/monitor/streaming/self-started |
| API-13 | both / 003 | No user sequence | Browser | projects-left-navigation-probe PLN-01–03 through prompt checks |
| API-14 | both / gates | No user sequence | Existing | licensing, hygiene, catalog, ticket cycles, diff, secrets |
| API-15 | both / all | Passed | Temporary probe | Adapt historical 978 real program probes to inspect later application model requests (all six); CLI dependencies make permanent coverage inappropriate, API-03 is durable |

Progress log: yes.

### Reality Checks

| ID | Sequence | Who and why | Coincidences | Timing/scripts | Result |
|---|---|---|---|---|---|
| API-03 | Scout works on A, later on B, as teammate and delegate | Same agent reused for related work in different projects and roles | 0 | Existing scripted AGY reply, no forced races. Wait for actual journal listing, normally present between jobs; no fixed delay | Passed |
| API-15 | Start application agent, complete a task, use it for another task after catalog appears | User reuses own app agent for further work | 0 | Loopback model requests a configured MCP catalog read, then replies immediately. No artificial race, real program, turn completion and catalog wait, repeat per runtime | Passed |

## Durable Coverage To Add / Update / Remove

Update autobyteus-server-ts/tests/e2e/agent-definitions/agent-definitions/agent-semantic-memory.e2e.test.ts with durable later-run checks, projects/collaboration/collaboration-prompt-wording.e2e.test.ts with new cut. No new files or removals. No pre-execution ambiguity or reroute. Proceed. Deferred checks subject to TESTING load gate and live prerequisites.

## Evidence decision and sequencing

SR-003 DEC-006 (handoff-evidence-decision.md): user standing rule clarifies load above 20 is not a stop. Read and record uptime before remaining heavy runs and serialize on this Mac. No accepted gaps. git diff 6ef7491a61 ddcfeab638 only ticket docs. Earlier implementation results stand after my two E2E changes: neither is imported by any reused check; recheck compilation, catalog and gates. API-03 initially could not collect due to missing application SDK contracts dist; restored with pnpm -C autobyteus-application-sdk-contracts exec tsc -p tsconfig.build.json. Heavy preparation follows narrow scripted runs.

API-11 fixture: use v1.5.21 from git archive as in application-memory-978. API-12: prioritize Codex actual CLI read on A→B and restore; observe the test-owned recorder’s approved assertions; path opening via API-15. Existing suite, no new sequence. Gated Claude helpers that only construct explicit null are distinct from consumers of production instructions. Do not spend credits on unrelated compaction. Test sharing node and quota preflight first.

SR-004 DEC-007 (handoff-evidence-decision-2.md) supersedes paid API-12 variants: test vault unavailable; do not touch it or Claude sign-in. Accepted unverified risk only actual Anthropic inference. Use signed-out CLI, interrupt/WS suite, signed-in Codex semantic-memory-live with scratch config, and API-15 after repository checks. API-15 uses test-owned model endpoint, a fixture MCP reader restricted to the scratch application catalog instead of echo, and requires the tool result to include the first run's ID and Work Journal before the reply. Opening happens via a configured tool, not a permission claim or a change to runtime policy. ddcfeab638 → e02b9f2ffa documents only.

## Group Evaluation

Reviewed each group listing from pnpm --silent test-catalog:files (all IDs), including affected E2E and backend coverage; no relocations. No separate episodic module in the catalog: these tests exercise the definition’s memory, not new independent functionality.

| Group | Files | Answer and basis | Compared with IR-001 |
|---|---:|---|---|
| agent-definitions | 55 | Still one feature: identity, configuration, per-definition settings and paths; SM proves continuity of the same identity across roles, including the folder API. Dual fit with memory; retain. | Newly edited here |
| collaboration | 159 | Still one feature: addressing and reaching collaborators; exact role-specific instructions, messages and delegation go together. Exclude memory from role snapshots. | Agree |
| agent-runs | 128 | Still one feature: lifecycle from start to stop/refusal, including startup prompt fallback. | Agree |
| teams | 84 | Still one feature: Team launch and execution, including member parity, routing and lazy start. | Agree |
| memory | 83 | Still one feature: per-home memory and its discovery, including the catalog and its prompt view; the units are under the same ownership as search and folder readers. | Agree |
| autobyteus-runtime | 27 | Still one feature: native agent execution, factory path reaching the native prompt. | Agree |
| acp-runtime | 17 | Still one feature: ACP session protocol including prepared instructions. | Agree |
| antigravity-runtime | 63 | Still one feature: AGY launch capsule, CLI and turns; capsule is how the agent is told. | Agree |
| codex-runtime | 58 | Still one feature: Codex client and thread lifecycle including initial/resumed instructions. | Agree |
| claude-runtime | 62 | Still one feature: Claude SDK session behavior including configuration and WS interruption; changed fixture supplies null at its existing seam. | Agree |

## Post-repository confidence (before broader execution)
Requirements 90%, changed boundaries 90%, cross-boundary realism 75%, environment fidelity 90%, failure/lifecycle 95%, user surface N/A (no UI behavior changed), durable coverage 95%. Mean 89.2%. Broader required: prove the delivered request and usable catalog through installed programs, then signed-in Codex and browser prompt readers; repository capture alone cannot prove these. Apply DEC-006 and DEC-007.

## API-12 validity update (DEC-007 run)

The signed-in test's product assertions stand. Its client **Needs Update** under TESTING rule 9 before rerun, as a separate baseline test fix. No permission policy change. The installed Codex CLI 0.180.0 selected auto_review and approved the control write itself before the test could deny it, despite the intended roots. Configure only its disposable home for user review so the test actually decides. The Team command goes to the root, but turns now arrive only on the member's stream (memberStreamPath contract, autobyteus-688 C-6; compare agy-context-files-live). Codex finished while the assertion waited on a status channel. Use the existing member reader; preserve all assertions. Same cases and real use: keeper writes under Project A, later reads under B and as Team member; no timing coincidence or delay needed. The command denying an outside write is a test control, not a new product scenario. Group memory: still one feature, continuity of definition-owned memory. Recheck signed-in suite, server typecheck and catalog. Only a test file changes; other case evidence remains applicable.
