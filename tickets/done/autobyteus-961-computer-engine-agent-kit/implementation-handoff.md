# Implementation Handoff

## Upstream Artifact Package

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-961-computer-engine-agent-kit/tickets/in-progress/autobyteus-961-computer-engine-agent-kit/` (below `<T>`).

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); ARCH-REV-003, round 3, Pass on SR-006. One Low finding (AR-006, a stale SR number in the requirements doc's Readiness Check) is the Solution Designer's.
- Requirements doc: `<T>/requirements-doc.md` (Approved, SR-006)
- Investigation notes: `<T>/investigation-notes.md`
- Solution revision record: `<T>/solution-revision-record.md`
- Design spec (required on every route): `<T>/design-spec.md`
- Supplemental task artifacts: `<T>/contract-prototype/`, `<T>/follow-ups.md`, `<T>/solution-handoff.md`
- Design review report: `<T>/design-review-report.md`
- Architecture review revision record: `<T>/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: IR-002, delivery's `Local Fix` (DR-001): `<T>/release-deployment-report.md`, `<T>/api-e2e-test-review-report.md` "Notes For Delivery"

## Current Implementation Summary

The five computer tools and the skill `autobyteus-computers` now come with the Computer Engine extension (2.0.0, extension contract 10) and no longer with AutoByteus. Managing computers stays in AutoByteus; the extension reaches it through `ctx.computers`, given to the role `computer-engine` only. An application's run gets this extension's tools and skill, and no other extension's.

**IR-002 (delivery's Local Fix):** `origin/personal` is merged into the server branch in two merges: `611f31392b` (`474f4fbf20`), then `3fb004b0a4` (autobyteus-97, `bef6cb0365`), which the Solution Designer asked for because `personal` moved during the first. The first had six conflicts, resolved as delivery listed them: the Claude and Codex bootstrappers pass the run's kind to the skill lookup and await the tool exposure; `process-run-supervisor.ts` takes `personal`'s imports; one comment in `extensions-composition.ts` names both inputs; the composer test keeps the ticket's case and awaits it; both design cases are kept. The second had one, `docs/design-cases.md`; the ticket's case is now Case 84. No behavior of the ticket changed. Checks and plan: "Base merge (IR-002)" below.

| Repository (branch `codex/autobyteus-961-computer-engine-agent-kit`, not pushed) | Base | Commits |
| --- | --- | --- |
| Server: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-961-computer-engine-agent-kit` | `origin/personal` `3fb004b0a4` (IR-001: `a7fef927d4`) | `6bb342e1e9` (upstream documents as found), `c70f28e880` (contract 10, `ctx.computers`, kits, gateway, application reader), `d3ad6cc557` (tools removed, sample app, tests, documents, SR-007), `a59c485884` (type-only edit that keeps a file at 500 lines), then ticket records, `474f4fbf20` and `bef6cb0365` (IR-002 merges) |
| Extensions: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-961-computer-engine-agent-kit` | `origin/main` `5395d69` (IR-001: `ae4dba9`) | `f02a8fa` (tools, skill, tests), `fa44233` (results leave out empty fields), merges by API/E2E and delivery up to `27a54b9`; `computer-engine/` unchanged |
| Agents: `/Users/normy/autobyteus_org/autobyteus-agents-worktrees/autobyteus-961-computer-engine-agent-kit` | `origin/main` `c083f6b` (IR-001: `021fc75`) | `650d4a4` (Agent Package Creator's tick), delivery's merge `211cbe3` |

Two places where the move itself would have changed what an agent sees, both fixed:

- The removed tools left `null`, `""`, `[]` and `{}` fields out of every result; the engine's handlers now do the same (`fa44233`).
- The native runtime would have handed an extension's answer to the model as the whole result object, holding the same JSON twice. SR-007 (Solution Designer's decision (b)): a successful answer whose one text block holds the same value as its `structuredContent` goes to the model as that text alone, for every extension. So Desktop Control's answers of that form also reach the native model once, which SR-007 intends.

- Implementation cycle: `Local Fix` (delivery)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-006`, `SR-007` (reviewed and validated; `SR-008`, `SR-009` are evidence and release only)
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `DR-001`
- Triggering finding IDs: `N/A` (the six merge conflicts of `DR-001`)

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): Large
- Architecture risk (`Low`/`High`): High
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: Confirmed
- Evidence and rationale for confirmation or change: three repositories, a contract version, a removed tool family, ownership moved between repositories, applications' access changed, and a release order. No escalation trigger of the design occurred: no computer record, engine stamp or machine change; no other role or extension needs `ctx.computers`.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): Code Review
- Lightweight implementation self-review completed for the direct route: Not Applicable (Large / High)
- New design impact or escalation trigger: None

## Reviewed Behavior Implementation Trace

Paths start at `autobyteus-server-ts/src/`; "engine" is `computer-engine/server/index.mjs` in the extensions repository.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Tools and skill come with the tick | `extensions/agent-kits/extension-agent-kits.ts` → MCP: `agent-tools/mcp/agent-tool-mcp-catalog.ts`; native: `agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool-composer.ts` + `extension-agent-tool.ts`; skill: `skills/services/skill-service.ts` | Changed as designed |
| UC-002 | The same calls, texts and results | `extensions/agent-kits/extension-tool-gateway.ts` (reads a top-level list or object written as JSON text) → engine's Tools section → `ctx.computers` (`extensions/server-parts/server-part-host.ts`, `compositions/computer-composition.ts` `computersContextOf`) → `computers/computer-manager.ts` | Changed as designed; refusals no longer name a tool |
| UC-003 | An application's agent works with computers as before | As UC-002; `extensions/domain/extension-agent-kit.ts` (`servesApplications`), required `run` argument on `SkillService` lookups and `RunWorkspaceSkills`, `agent-definition/providers/application-owned-agent-source.ts` reads `extensionIds` | Changed as designed |
| UC-004 | No other extension's tool or skill in an application's run | Same kit rule; the gateway refuses a direct call | Preserved |
| UC-005 | Engine 1.0.0: everything works, agents have no computer tools | A contract 4 package declares no `agentTools`, so it has no kit | Run on this branch's node with engine 1.0.0 (IMP-20); the screens are not looked at |
| UC-006 | An older app keeps the old engine | Version check unchanged; 10 added to the supported list | By unit tests; the released app is not run (AC-009) |
| UC-007, UC-008 | Update keeps computers; the user's routes unchanged | No change to records, routes or machine code | Update while running and while a create is in flight: CEL (IMP-13); a kept computer through the update from 1.0.0 (IMP-20) |
| UC-009 | Studio and the work journal still recognize the calls | Names unchanged; `autobyteus-web/utils/computerToolResult.ts` and the journal converters changed in comments only | Preserved |
| UC-010 | The old names give nothing until the tick | Registry no longer holds them: a run skips them with a warning. An application's agent that lists one does not pass `application-runtime-definition-validator.ts`, as the design says; that check is unchanged (965 moved it into `validateToolNames`), and the ticket's one edit there passes the run kind to the skill lookup | A still-listed name does not block the extension's tool of that name (EAK-12) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Server: the paths above; removed `agent-tools/computers/` (3 files), `agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts`, `computers/computer-process-binding.ts`; `profileKindOf` and `AgentRunExecutionProfileKind` moved to `agent-execution/domain/agent-run-config.ts`, no second export.
- Extensions: `computer-engine/extension.json` (2.0.0, contract 10, the prototype's tool texts), `server/index.mjs` (Tools section), `skills/autobyteus-computers/SKILL.md`, `tests/computer-engine.test.mjs`, `README.md`.
- Agents: `agents/agent-package-creator/agent-config.json`.
- Sample app and documents: `applications/computer-desk`, `docs/custom-application-development.md`, `GLOSSARY.md`, server module docs (`extensions.md`, `computers.md`, `agent_tools.md`, `skills.md`, `agent_definition.md`), `autobyteus-web/docs/settings.md`, `docs/design-cases.md`. `autobyteus-web/docs/workspace_layout.md`, listed by the design, needed no change: what it says about the calls stays true.

## Important Assumptions

- DEC-005: the released AutoByteus gets nothing from the tick and keeps its built-in tools by name, so Agent Package Creator lists both until FU-961-01.
- The five tool names belong to the role `computer-engine`: Studio and the journal recognize them by name (DEC-006).

## Known Risks

- Linux is not run (R-01). The investigation notes arrange it through the Project Task Manager (AC-007).
- Between the app's update and the engine's update, agents have no computer tools (accepted, UC-005; the release notes must say both steps, REQ-008).
- Seen, not changed by this ticket: a restored Antigravity run keeps the skills it was created with, and a run an application started does not take definition changes while it runs. The design walk's sentence "The runtime and the notices ask again for the same run" is therefore imprecise for application runs; its outcome (no tool, no skill, no notice) holds.
- A standalone application host loads no extensions, so its agents have no computer tools (documented).
- The extensions release job can turn red by chance: `a stop during a start cancels it` (`tests/computer-engine.test.mjs`) looks for a process the fake `limactl` may not have started yet. It predates this ticket and is already filed (autobyteus-945 `FU-004`, sent to the Project Task Manager 2026-12-24), so I added no row.
- `computer-engine/server/index.mjs` was above 500 non-empty lines before (783) and is 856 now. That repository's `DESIGN.md` requires one server module per package, because the node reloads only `index.mjs` after an Update.
- Module cycles (`--ticket`, exit 0, no new reciprocal folder pair, four removed). Disposition of the three review items: all are imports of `agent-execution/domain/agent-run-config.ts` caused by the design's move of `profileKindOf` there; `run-workspace-skills.ts` joins the existing cyclic group by a type-only import. Accepted: the design chose that owner.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Refactor`, with a small feature (applications)
- Reviewed root-cause classification: `Boundary Or Ownership Issue` (AutoByteus held names, texts and limits that only one extension gives meaning)
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): Refactor Needed Now
- Implementation matched the reviewed assessment (`Yes`/`No`): Yes
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): N/A
- Evidence / notes: one question came up during implementation (the native runtime reading an answer twice); the Solution Designer decided it as SR-007.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: the size guardrail for `computer-engine/server/index.mjs` (see Known Risks)
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` for the server (none taken above 500; `process-run-supervisor.ts` was at 500 before the merge and is 494 on `bef6cb0365`, `build-studio-server.ts` 497); the engine module as above
- Notes: Agent Package Creator's old names are a published-version matter (DEC-005, FU-961-01), not a compatibility path in AutoByteus.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected` (computers, Shared folders, engine stamp and machine); `Directly Usable — No Migration` (agent definitions and personal settings)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: a definition that still lists an unregistered tool name runs and gets the tick's tools (EAK-12)
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- The engine needs a data root of at most 65 bytes on a Mac, and this worktree's path is longer. The live engine suites therefore ran from an APFS clone of the worktree at a short path (its `.git` pointer removed).
- The pinned engine files were fetched once into a new folder and checked against the package's SHA-256 pins.
- The test vault's Anthropic key is used up until 2027-01-01, so checks that need a real Claude turn through the vault cannot run.
- The vault sharing node was started for the live checks with its own start script and stopped afterwards. The test engine is stopped too; no computer or volume was left in it.
- The temporary changes (Claude turns and models in the two live computer suites, the two temporary case files) were made only in the clone. The branch holds none of them; their diffs and sources are in `evidence/`.
- IMP-09 ran on a downloaded Node 22.24.0; everything else on Node 22.23.1.
- The untracked `dist/` folders in the server worktree (four SDK packages and `applications/brief-studio`) are build outputs of my runs.

## Test Impact Plan

Written before the first code change. Server paths below start at `autobyteus-server-ts/`, web paths at `autobyteus-web/`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | Contract 10, `ctx.computers`, kits and gateway: what an extension gives agents | 2 |
| `computers` | The computer tools leave AutoByteus; refusal texts; every live suite gave agents the tools | 3 |
| `agent-tools` | Computer tool modules and their Agent Tools MCP provider are removed | 2, 3 |
| `mcp-and-tool-lists` | The MCP catalog asks the kits for an application's run too | 2 |
| `skills` | `SkillService` lookups and `RunWorkspaceSkills` get a required run kind | 1 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Each backend passes the run kind to skill lookups; an application's run now gets the engine's tools and skill | 1, 2 |
| `agent-runs` | `profileKindOf` moves; the manager's tests import it | 1 |
| `teams` | A teammate test builds a changed owner | 1 |
| `collaboration` | The JSON-text E2E used `run_in_computer`; `running-agents` imports the moved type | 2, 3 |
| `app-runtime` | An application's agent gets this extension's tools and skill (AC-006); definition validator | 2, 9 |
| `app-catalog` | The application-owned agent reader starts reading `extensionIds` | — |
| `app-sdks` | The Computer Desk sample uses the tick | 3 |
| `app-pages` | Required-extension E2E reads the contract versions | — |
| `agent-definitions` | Application-owned agent definitions gain `extensionIds` | — |
| `agent-packages` | A private-skills E2E calls a changed lookup | 1 |
| `memory` | A live Codex memory test fakes a changed lookup (it ignores the arguments: no change) | 1 |
| `work-journal` | The journal keeps converters for names the registry no longer has | 3 |
| `conversation-view` | Web comments about the names; its specs name the tools | — |
| `server-lifecycle` | Composition passes `ctx.computers`; the tool loader loses a unit | 9 |
| `remote-collaboration`, `migrations`, `projects` | Named by the catalog for a server composition change | 9 |
| `node-access` | The integration access rule asks for the agent's own skills only | 1 |
| `user-files` | Published artifacts import the moved function | — |
| `others` | Always | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No changed code, owner or name is read there (checked by the searches below): `runtime-management`, `runtime-switch`, `streaming`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `orgs`, `run-history`, `restart-resume`, `context-files`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `remote-access`, `llm-providers`, `settings`, `updates`, `memory-sync`, `stream-contracts`
- Other clients and packages that do not change: `phone`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `message-gateway`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `build-release`

Search: every name the change removes or renames, and every owner it changes. Commands are `git grep -lP "<pattern>"` over `**/*.test.*`, `**/*.spec.*`, `**/tests/**`, `**/test-support/**`, `tickets/` excluded.

| Name Or Owner | Command (pattern) | Tests Found |
| --- | --- | --- |
| Removed tool modules | `agent-tools/computers\|COMPUTER_TOOL_\|ComputerTool\|registerComputerTools\|computer-tools-mcp` | 4 files |
| Removed process binding | `computer-process-binding\|ProcessComputerManager` | none |
| The five tool names | `create_computer\|run_in_computer\|stop_computer\|destroy_computer\|list_computers` | 23 files, helpers and fixtures |
| Agent kits | `ExtensionAgentKits\|extensionAgentKit\b\|skillFoldersFor\|toolsFor\(\|NO_EXTENSION_AGENT_KITS\|ProcessExtensionAgentKits\|agentKitOf` | 8 files |
| Gateway | `ExtensionToolGateway` | 2 files |
| Host and composition | `ServerPartHost\|composeComputers\|composeExtensions\|composeNodeExtensions` | 12 files |
| Contract versions | `SUPPORTED_CONTRACT_VERSIONS\|isSupportedContractVersion` | 6 files |
| Skill lookups | `resolveConfiguredSkillsForAgent\|resolveConfiguredSkillBindingsForAgent\|resolveExtensionSkillsForAgent\|hasEffectiveSkills` and `skillService\b` for fakes | 33 files and 1 fixture; 24 name the owner |
| Run workspace skills | `RunWorkspaceSkills\b\|createRunWorkspaceSkills\|RunSkillTracker\|resolveSkills\b` | 34 files and fixtures |
| Moved `profileKindOf` | `profileKindOf\|AgentRunExecutionProfileKind` | 3 files |
| MCP catalog, native composer | `AgentToolMcpCatalog\|resolveApplicationAwareAgentTools\|withExtensionAgentTools` | 18 files |
| Application rule | `isApplicationRun\|not available to an application\|never gets an extension` | 6 files |
| Registry providers | `default-agent-tool-mcp-adapter-providers\|agent-tool-loader\|loadAllAgentTools` | 13 files (one of them `platform-completeness`, which no name search finds) |
| Refusal wording | `destroy_computer when\|list_computers lists` | `computer-agent-kept` |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/agent-execution/backends/autobyteus/extension-agent-tool.test.ts` | `autobyteus-runtime` | Add | REQ-002, SR-007 | Which answers the native model reads as text alone, and which whole |
| EAK-12 in `tests/e2e/extensions/extension-agent-kit-built-server.e2e.test.ts`, answer forms in `tests/fixtures/extension-packages.ts` | `extensions` | Add | AC-012, SR-007 | Real native loop: a repeated answer once, others whole; a still-listed old name does not block the tick's tool (native and MCP) |
| `tests/unit/agent-tools/computers/computer-tool-contract.test.ts` | `agent-tools` | Stale / Remove | REQ-002, AC-003, AC-004 | Its modules go; argument cases move to the extension's tests, JSON-text cases to the gateway test |
| `tests/unit/startup/server-lifecycle/agent-tool-loader.test.ts` | `server-lifecycle` | Needs Update | REQ-007 | Loader loses the `computers` unit |
| `tests/architecture/others/application-framework-boundaries.test.ts` | `others` | Needs Update | REQ-007 | Its loader list names the unit |
| `tests/agent-work-journal/rendering/work-journal/platform-completeness.test.ts` | `work-journal` | Needs Update | REQ-007, AC-011 | It refuses a converter whose tool the registry no longer offers; the five names are now the role contract's. The design does not list this file |
| `tests/agent-work-journal/rendering/work-journal/platform-tool-converters.test.ts` | `work-journal` | Still Valid | AC-011 | Lines by name, unchanged |
| `tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts` | `collaboration` | Needs Update | AC-004 | The `run_in_computer` part moves to an extension's tool |
| `tests/unit/computers/computer-agent-kept.test.ts` | `computers` | Needs Update | REQ-002 | Refusals word the action without a tool name |
| `tests/unit/computers/computer-manager.test.ts` | `computers` | Still Valid | REQ-002 | Manager behavior is unchanged |
| `tests/e2e/computers/{computer-desktop-live, computer-engine-live, computer-engine-shared-kept-live, computer-live}.e2e.test.ts`, `helpers/{test-engine,engine-test-node}.ts` | `computers` | Needs Update | AC-001, AC-005 | Agents get the tools by the tick; the test engine extension brings the tools |
| `tests/e2e/computers/{computer-engine-linux-folders-live, computer-engine-relay-keyless-live, plain-computer-live}.e2e.test.ts` | `computers` | Still Valid | — | Not edited: the first two get their agents from the changed `EngineTestNode` helper; the third drives the manager and calls no tool |
| `tests/e2e/applications/computers/application-computers-live.e2e.test.ts`, `tests/fixtures/application-computers/build-package.mjs` | `computers` | Needs Update | AC-005 | Application agents use `extensionIds` |
| `tests/unit/extensions/extension-agent-kits.test.ts` | `extensions` | Needs Update | AC-006 | `toolsFor`/`skillFoldersFor` take the run kind; add `servesApplications` cases |
| `tests/unit/extensions/extension-tool-gateway.test.ts` | `extensions` | Needs Update | AC-004, AC-006 | Application rule per extension; JSON text |
| `tests/unit/extensions/extension-parts.test.ts` | `extensions` | Needs Update | AC-003 | Add `ctx.computers` for the role only |
| `tests/unit/extensions/{extension-availability, extension-manager}.test.ts` | `extensions` | Needs Update where they assert the version list | AC-009 | Version 10 is supported |
| `tests/integration/extensions/extension-agent-kits-composition.integration.test.ts` | `extensions` | Needs Update | AC-006 | Builds a kit and reads the application rule |
| `tests/unit/extensions/extension-contract-10.test.ts`, `tests/fixtures/extensions/contract-10/` | `extensions` | Add | REQ-002 | Fixed files of contract 10, like contract 8's |
| `tests/unit/computers/computer-context.test.ts`: the `ctx.computers` context over a real `ComputerManager` | `computers` | Add | AC-003 | Refusal code kept, other errors `COMPUTER_TOOL_FAILED`, answers as the released tools |
| `tests/unit/skills/services/skill-service-extension-skills.test.ts` | `skills` | Needs Update | AC-006 | Both run kinds |
| `tests/unit/skills/services/{skill-service, skill-service-all-installed-scope, skill-catalog-agent-orgs, skill-catalog-one-per-name}.test.ts` | `skills` | Needs Update | REQ-005 | Required `run` argument |
| `tests/unit/agent-execution/backends/shared/skills/run-workspace-skills.test.ts`, `backends/skills/mid-run-workspace-skills.test.ts`, `tests/fixtures/run-workspace-skills-fixtures.ts` | `skills` | Needs Update | AC-006 | New `runKind`; lookups take `run` |
| `tests/integration/credential-proxy/integration-catalog.integration.test.ts` | `node-access` | Needs Update | REQ-005 | Calls a changed lookup |
| `tests/e2e/agent-definitions/agent-packages/agent-package-private-skills.e2e.test.ts` | `agent-packages` | Needs Update | REQ-005 | Calls a changed lookup |
| `tests/integration/{skill-update-notices, tool-list-updates}` service tests | `skills`, `mcp-and-tool-lists` | Needs Update where the type gate says so | REQ-005 | Fakes of the changed lookups and kits |
| `tests/unit/agent-collaboration/running/running-agents.test.ts`, `tests/unit/agent-execution/agent-runs/agent-run-manager.test.ts`, `tests/fixtures/agent-run-execution-profile-fixtures.ts` | `collaboration`, `agent-runs` | Needs Update | — | Import from the new place |
| `tests/unit/agent-tools/mcp/agent-tool-mcp-catalog.test.ts`, `tests/unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts` | `agent-tools`, `autobyteus-runtime` | Needs Update | AC-006 | An application's run gets the engine's tools and no other extension's |
| `tests/unit/application-bundles/file-application-bundle-provider.test.ts` | `app-catalog` | Needs Update | AC-006 | Reads `extensionIds` of an application's agent |
| `tests/e2e/extensions/extension-agent-kit-application-runs.e2e.test.ts`: applications' agents | `extensions` | Add | AC-006, AC-002 | An application's own agent, its team's member and a user's agent, each with another extension ticked |
| `tests/e2e/tool-management/tool-catalog-cleanup.e2e.test.ts` | `mcp-and-tool-lists` | Needs Update | AC-002 | A new case: the tool lists offer none of the five |
| `tests/fixtures/loaded-extension-agent-kits.ts` | `extensions` | Add | AC-006 | The real kits over named extensions, for the tests of their callers |
| `tests/e2e/extensions/extension-agent-kit-live.e2e.test.ts` | `extensions` | Still Valid, run on Codex | AC-001, REQ-005 | An extension's tool and skill on real external runtimes |
| `tests/e2e/extensions/{extension-agent-kit-built-server, extension-signed-catalog}.e2e.test.ts`, `tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts` | `extensions`, `app-pages` | Still Valid, run | AC-009 | User runs and versions |
| Runtime factory, bootstrapper, session and thread tests that the run-kind search found (`acp-runtime` 3, `antigravity-runtime` 3, `autobyteus-runtime` 5, `claude-runtime` 11, `codex-runtime` 18 server + 1 web, `deepseek-runtime` 1, `agent-runs` 3, `teams` 1, `app-runtime` 3, `projects` 1, `memory` 1) | as listed | Still Valid; Needs Update only where the type gate or a run says so | REQ-005 | Their fakes name the owners, not the new argument |
| Web specs and probe naming the tools (`ToolCallIndicator`, `ComputersPanel`, `computerToolResult`, `toolCardPresentation`, `computers-panel-probe.mjs`) | `computers`, `conversation-view` | Still Valid | AC-011 | The web reads the same names; only comments change |
| autobyteus-extensions `tests/computer-engine.test.mjs` | (other repository) | Add | AC-003, AC-004 | The five tools against a scripted `ctx.computers`; texts equal the released ones |

- Selected to run: every check in the Checks Run table below (there is no IMP-08). Changes to the plan while implementing: SR-007 added the adapter test, EAK-12 and the fixture's answer forms.

### Proof list, from the acceptance criteria

| AC | What I prove at implementation scope | Left to API/E2E |
| --- | --- | --- |
| AC-001 | A built node of this branch installs the real package built from the extension branch; tick gives five tools and the skill, a computer is created (IMP-13, IMP-16); untick gives none (IMP-20) | The isolated desktop app |
| AC-002 | E2E: without the tick the agent editor's tool list holds none of the five | — |
| AC-003 | Contract test of texts and parameters (IMP-09); live on the native and one external runtime (IMP-17); named computers (IMP-18); With AutoByteus and a shared folder (IMP-22) | Independent live run |
| AC-004 | Gateway unit; E2E over MCP | — |
| AC-005 | Computer Desk with `extensionIds` builds and validates (not run live); an application's agents work with computers (probe application, IMP-19); `COMPUTER_NOT_YOURS` for a name and a user's computer (unit: manager and `ctx.computers` context) | Computer Desk live |
| AC-006 | Unit on kits, skills, MCP, native (IMP-03); E2E with the three application forms, also after a definition change during the run (IMP-05); an application's agents on real computers (IMP-19) | — |
| AC-007 | Mac, the engine's half: a kept computer with a file and a browser login, made on engine 1.0.0, is listed with the same name and used after the Update to 2.0.0 (IMP-20) | The same from the released app; Linux (R-01) |
| AC-008 | This branch's node with engine 1.0.0 packed from the released source: the Computers and Shared folders routes answer, the ticked agent has no computer tool, 2.0.0 is offered (IMP-20) | The screens; an application's page with 1.0.0 |
| AC-009 | Unit: a version the node does not support is "Needs a newer AutoByteus" | The released stable application with the new catalog |
| AC-010 | An agent with only the tick opens a page, takes a screenshot, keeps a named computer and finishes; every skill command run | Independent live run |
| AC-011 | Web unit, journal unit | One live look |
| AC-012 | Agent Package Creator's file; EAK-12 (a still-listed name beside the tick) | Both versions with the real package loaded |
| AC-013 | — | Delivery (release notes) |

## Checks Run

All on macOS arm64, Node 22.23.1 unless a row says otherwise. Evidence files are in `evidence/`, committed with this handoff and the revision record in server `655f11df2b` (documents only; `scripts/check_secrets.sh` passes on `origin/personal..HEAD`). "S" is the server commit, "E" the extensions commit. `a59c485884` differs from `d3ad6cc557` by one type-only edit in `process-run-supervisor.ts`, so results on `d3ad6cc557` stand for it.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | S content of `d3ad6cc557`; rerun on `a59c485884` | macOS arm64, Node 22.23.1 | Server sources and tests | — | Pass | `IMP-01-typecheck-*.txt` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` |
| IMP-02 | `pnpm check:test-catalog` | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | Test catalog | — | Pass | `IMP-02-test-catalog-*.txt` | `3800 test files in 66 groups, 722 folder lines; OK` |
| IMP-03 | `test:unit` (whole server unit, data-migration, architecture and work-journal suite), clean environment | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | Server | REQ-002, REQ-005, REQ-007 | Pass | `IMP-03-server-unit-*.txt` | `12152 passed | 9 skipped` |
| IMP-04 | Built-server extension kit suite (test extension, real node, scripted models), EAK-01 to EAK-12 | S content of `d3ad6cc557`, built | macOS arm64, Node 22.23.1 | Kits, gateway, both tool paths, SR-007 | AC-006, AC-012, SR-007 | Pass | `IMP-04-*.txt` (two files) | `12 passed (12)`; EAK-12's three results as the native model received them |
| IMP-05 | Applications' agents suite: own agent, own team member, user's agent | S `d3ad6cc557`, built | macOS arm64, Node 22.23.1 | Application runs | AC-006, AC-002 | Pass | `IMP-05-application-runs-e2e-*.txt` | `4 passed (4)` |
| IMP-06 | JSON-text lists over Agent Tools MCP | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | `extension-tool-gateway.ts` | AC-004 | Pass | `IMP-06-json-text-e2e-*.txt` | `2 passed (2)` |
| IMP-07 | Tool catalog e2e | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | Tool registry | AC-002, AC-007 | Pass | `IMP-07-tool-catalog-e2e-*.txt` | `2 passed (2)` |
| IMP-09 | Extensions repository from a clean checkout: `npm test`, `node scripts/pack.mjs computer-engine --expect-version 2.0.0`; the failing test compared with the base | E `fa44233` | macOS arm64, Node 22.24.0 | Engine package and the other extensions' server parts | AC-003, AC-004 | `Fail`: one intermittent test that predates the ticket; pack `Pass` | `IMP-09-*.txt` | `# pass 263`, `# fail 1` (`a stop during a start cancels it`: 2 failures in 5 runs on `ae4dba9` and 2 in 5 on `fa44233`); `computer-engine-2.0.0.tar.gz: OK` |
| IMP-10 | Devkit build, then computer-desk `typecheck`, `test`, `build`, `validate` | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | Sample app | AC-005 | Pass | `IMP-10-computer-desk-*.txt` | `Package is valid` |
| IMP-11 | `pnpm check:module-cycles --ticket` | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | Folder dependencies | — | Pass | `IMP-11-module-cycles-*.txt` | `no new reciprocal folder pair (exit 0)`; `review: 3 finding(s)` (disposition under Known Risks) |
| IMP-12 | Web specs that read the tool names | S `d3ad6cc557` | macOS arm64, Node 22.23.1 | `computerToolResult.ts`, cards, Computers tab | AC-011 | Pass | `IMP-12-web-specs-*.txt` | `53 passed (53)` |
| IMP-13 | Computer Engine live suite CEL-01 to CEL-13 and QR-001: built node, the package packed from the extensions branch, real VM | S `d3ad6cc557`, E `fa44233` | macOS arm64, Node 22.23.1, real engine | Provider, tools through `ctx.computers`, refusals, Off, Update and Remove | AC-001 (on a test node), AC-003 (create, run, destroy), AC-007 | Pass | `IMP-13-*` | `14 passed (14)`; CEL-10, 11, 13: a create in flight answers `COMPUTER_REMOVED_WHILE_STARTING` |
| IMP-14 | Integration files of the changed owners | S `a59c485884` | macOS arm64, Node 22.23.1 | Kits composition, integration catalog, skill notices, tool list updates | AC-006 | Pass | `IMP-14-integration-*.txt` | `75 passed (75)` |
| IMP-15 | Agent package private skills e2e | S `a59c485884` | macOS arm64, Node 22.23.1 | Skill lookup | REQ-005 | Pass | `IMP-15-private-skills-e2e-*.txt` | `6 passed (6)` |
| IMP-16 | Temporary joined case J-01: the shipped skill's commands (shell, `page.mjs`, `browser-automation` launcher) in a real computer, by an agent with only the tick | S `d3ad6cc557`, E `fa44233` | macOS arm64, Node 22.23.1, real engine | Package, skill, tools | AC-001, AC-010, R-02 | Pass | `IMP-16-J01-skill-commands-*.txt` | `"stdout": "Example Domain\n"`, `"shot": "PNG"`, the launcher's `open-tab` output reports ok |
| IMP-17 | Temporary joined cases J-02 (native `gpt-5.5`) and J-03 (Codex `gpt-6.1-terra`), real models with only the tick | S `d3ad6cc557`, E `fa44233` | macOS arm64, Node 22.23.1, real engine; vault key and this computer's Codex login | Tools and skill on a native and an external runtime | AC-003, AC-010, SR-007 | Pass | `IMP-17-*` | J-02: kept computer `"state": "stopped"`; J-03: `sleep 585` with `timeoutSeconds` 600 gave `exitCode 0`, `long-done`, turn 613 s |
| IMP-18 | Agent-created kept computers, MKC-01 to MKC-06: built node, the package from the extensions branch, real VM | S `d3ad6cc557`, E `fa44233` | macOS arm64, Node 22.23.1, real engine | Named and kept computers through the extension's tools and `ctx.computers` | AC-003, UC-002 | Pass | `IMP-18-*.txt` | `6 passed | 13 skipped` (the `SKL` group was not selected; `MKC-07` needs a release image) |
| IMP-19 | Application computers live suite CFA-01 to CFA-11: built node, the real package's tools through a stand-in provider, computers in a test engine | S `d3ad6cc557` (built), E `fa44233` | macOS arm64, Node 22.23.1, test engine | An application's agent, team member and a user's run with the tick; the app's page, backend and events | AC-005 (with the computer probe app), AC-006 | Pass | `IMP-19-*` | `11 passed (11)`; `CFA-05`: the user's computer is in no application's list, stream or removal |
| IMP-20 | Temporary case UPD-01 to UPD-03: engine 1.0.0 (tag `computer-engine-v1.0.0`) installed on this branch's node, a kept computer made and signed in, Update to 2.0.0, then untick | S `d3ad6cc557` (built), E `fa44233` | macOS arm64, Node 22.23.1, real engine | Engine update with a kept computer; an old engine on the new app; tick and untick with the real package | AC-001 (untick), AC-007 (engine half), AC-008 (node side), UC-005, UC-007 | Pass | `IMP-20-*` | `UPD-02`: `"sameContainer": true`, `"loggedIn": true`; `UPD-03`: five "Unknown MCP tool" after untick |
| IMP-21 | Plain computer live suite PLC-01 to PLC-04: the manager in-process, pinned desktop image | S `d3ad6cc557` | macOS arm64, Node 22.23.1, test engine | `computer-manager.ts` (refusal wording changed) on real computers | UC-007 | Pass | `IMP-21-*.txt` | `4 passed (4)` |
| IMP-22 | `computer-live` CMP-01 to CMP-09: built host node, computers that run this branch's server image, model turns through the relay. Temporary copy: no Claude turns, OpenAI `gpt-5.5` as the native model, and in the passing `CMP-01` rerun no Antigravity turn | host `d3ad6cc557`, computer image `a59c485884`, E `fa44233` | macOS arm64, Node 22.23.1, test engine, vault keys | A computer With AutoByteus created through the extension's tool with agent packages and a shared folder; delegation, refusals, restart | AC-003 (with AutoByteus, shared folder, run, destroy), UC-002 | 8 `Pass`; `CMP-05` `Fail` on the expected code string (see below) | `IMP-22-*` | `7 passed (9)` then `1 passed` for `CMP-01`. `CMP-01` first failed twice on a Gemini `429` per-minute quota. `CMP-05`: the call was refused "is not a paired peer" with no relay line and cleanup held (`IMP-22-CMP-05-*.json`); OpenAI's error text omits the `code` that Anthropic's carries |
| IMP-23 | `computer-desktop-live` DSK-01 to DSK-06: the node's screen and lifetime routes with computers made by the tools. Temporary copy: `DSK-06` uses OpenAI `gpt-5.5` | S `d3ad6cc557` (in-process), computer image `a59c485884`, E `fa44233` | macOS arm64, Node 22.23.1, test engine, vault keys | The tick's tools and skill (stand-in engine placed from the real package); idle removal, the limit of four, delegated work | AC-001, AC-003, UC-007, UC-008 | Pass | `IMP-23-*` | `6 passed | 1 skipped` (`DSK-07` is a Claude agent) |
| IMP-24 | `test:integration:prepare`, then `test:integration` (whole server integration suite), clean environment | S `a59c485884` | macOS arm64, Node 22.23.1 | Server integration tests | REQ-005, REQ-007 | Pass | `IMP-24-integration-*.txt` | `108 passed | 21 skipped` files; `625 passed | 72 skipped` tests |
| IMP-25 | `extension-signed-catalog` and `application-required-extensions` e2e | S `a59c485884` | macOS arm64, Node 22.23.1 | Catalog install and update; required extensions of an application | AC-009 | Pass | `IMP-25-*` | `7 passed (7)`, `8 passed (8)` |
| IMP-26 | `test:conversation-order`, and the same on a clone with the branch's changed files set back to base | S `a59c485884`; base `a7fef927d4` | macOS arm64, Node 22.23.1 | Run history and live rows of each runtime | — | `Fail`: the same 8 cases as on the base | `IMP-26-*` | Both runs: `8 failed | 77 passed (85)`, the same names, `run_id` and `run_summary_after_event` missing in `tokenUsageUpdateOf`. Already filed (autobyteus-953 `FU-004`) |
| IMP-27 | Server build, then the server E2E files of the groups `agent-definitions`, `agent-packages`, `app-catalog`, `app-pages`, `agent-tools`, `extensions`, `mcp-and-tool-lists` and `skills`, live suites skipping themselves | S `a59c485884` (built) | macOS arm64, Node 22.23.1 | Definitions, packages, applications, extensions, tool lists, skills over the real boundaries | AC-002, AC-006, AC-009 | Pass | `IMP-27-*` | `42 passed | 16 skipped` files; `218 passed | 55 skipped` tests |
| IMP-28 | `extension-agent-kit-live` on the real Codex (`KIT-LIVE-codex-A`, `-B`): built server, a test extension with one tool and one skill | S `a59c485884` (built) | macOS arm64, Node 22.23.1, this computer's Codex login in a throwaway `CODEX_HOME` | Kits and gateway on a real external runtime: tool and skill after a tick, after a node restart, gone after untick | AC-001 (tick, untick, on a test extension), REQ-005 | Pass | `IMP-28-*` | `2 passed | 3 skipped` (the three are the Claude cases and the skip note) |

- Base merged this round: `Yes` (IR-002, below). The rows above are IR-001's results.
- Not run, and why (left to API/E2E, gated, needs a live system):
  - Linux (R-01): no Linux machine here; the investigation notes arrange it through the Project Task Manager.
  - `computer-engine-shared-kept-live` `SKL-01` to `SKL-12`: about an hour, with older engine files and two node images made from this worktree over a release image. The change reaches it (its agent steps call the tools). My one edit there removes the helper option `toolNames`, which the file's `MKC` cases exercise (IMP-18), and by reading, none of the messages it asserts is among the four reworded refusals. Worth a run.
  - `MKC-07`: needs a released server image.
  - `computer-engine-relay-keyless-live` (needs a node image archive) and `computer-engine-linux-folders-live` (Linux): neither file is edited.
  - Real Claude: the test vault's Anthropic key is used up, so no `DSK-07`, no Claude turns in `computer-live` and no Claude half of `extension-agent-kit-live`. That last suite can also use this computer's signed-in `claude`; I did not take that route, because `TESTING.md` keeps tests out of the user's `~/.claude`.
  - Antigravity, ACP, Grok and DeepSeek: no live run with the engine's tools or skill; their factory and bootstrapper tests ran in IMP-03.
  - The whole server E2E suite (about 30 minutes): only the picked groups' files that read the changed code (IMP-27 and the targeted runs above).
  - The released application, the isolated desktop app and its screens, Computer Desk live and a live Desktop Control call (see the last table).

### Base merge (IR-002, delivery's Local Fix)

Two merges, one round of reruns on the result. At 19:47 on 2026-12-26 `origin/personal` was `5712e96675`, two commits past the second merge, both autobyteus-97's ticket records; a trial merge is clean, and I did not merge them.

- `origin/personal` `611f31392b` (74 commits: autobyteus-965, 959, 935, 94) into `91b9a35a57`. Sets: own 108 files (without `tickets/`), incoming 251, both 23.
- Then `3fb004b0a4` (autobyteus-97), which landed while I worked; the Solution Designer asked for it before the reruns. Incoming 29 more, both 2 documents. It changes how an application's run keeps its tools after an error, and `autobyteus-ts`; the computer tools' path (computers, extensions, their composition, the MCP catalog, the native composer) reads none of the run ownership it changes.

The server source validated before them is `a59c485884`; the merged commit tested is `bef6cb0365` (evidence IMP-29 to IMP-37, committed with these records in server `47e775456c`; `scripts/check_secrets.sh` passes on `origin/personal..HEAD`). No conflict resolution decided new product behavior: each kept what both sides had. Plan (`TESTING.md` "After a merge"):

| Step | What runs | Result |
| --- | --- | --- |
| 1. Cheap gates | `codegen:check` (incoming GraphQL operations), both typechecks, licensing, artifact hygiene, test catalog, module cycles (`--ticket` and against `origin/personal`), server build | Pass (IMP-29, IMP-30; `codegen:check` ran on `474f4fbf20`, 97 changes no GraphQL). Server typecheck: 0 production errors, test-file errors at the baseline 760; web typecheck passes; catalog 3820 files OK; no new reciprocal folder pair, four removed, the same three review findings (nine new edges) as IMP-11 |
| 2. Files changed on both sides | Claude and Codex bootstrapper, run-backend factory (ACP, Antigravity, AutoByteus), process-run supervisor, extensions composition, application definition validator, extension manager, description, kits and parts, and `application-agent-tool` unit tests; the gated Codex bootstrapper integration file | Pass (IMP-31). The gated file (IMP-37, real `codex app-server`, no model turn): 3 pass, 1 fails as it does on `personal` (below) |
| 3. Ticket's tests that exercise incoming files | Unit: runtime backends, `agent-tools/mcp`, `skills`, `extensions`, `computers`. Integration: kits composition, integration catalog, tool list updates, skill notices. E2E: the two extension agent-kit suites, signed catalog, required extensions, JSON-text lists, tool catalog, private skills; the live kit suite on the real Codex | Pass (IMP-31, IMP-32, IMP-33, IMP-36). Unit 4858 passed, 6 skipped (the Antigravity live files); integration 84 passed, 4 skipped (the gated file of step 2); E2E 101 passed, 2 skipped (the signed catalog's Linux-only cases); live Codex kit 2 passed, 3 skipped (the Claude cases and the skip note) |
| 4. Incoming tests that exercise ticket files | autobyteus-965's E2E (team tools, scripted and real programs), 959's runtime-account and restart-resume tests, 94's extension tests; autobyteus-97's `application-tools-after-error.e2e`, its application run ownership and observed run lifecycle unit tests, and `agent-turn-runner.test.ts` in `autobyteus-ts` | Pass. Team tools 14 (IMP-34); real Claude, Codex, Grok, DeepSeek and native programs on a scripted model 15 (IMP-35, Antigravity left out as in 965's release round); 959 and 94 in IMP-31 and IMP-33; 97's E2E 8 (IMP-33), units and turn runner 9 (IMP-31) |
| 5. Changed test environment | No lockfile, dependency, `tsconfig`, Vitest or setup change (the web's version number is the one manifest change). Changed helpers and fixtures that the ticket's tests import: `extension-packages.ts` (both sides; the incoming part adds an optional `requires`), `agent-package-definitions-test-support.ts`, `agent-tool-mcp-run-sessions-stub.ts`. Also 97's `codex-thread-event-harness.ts`, whose other users are rerun too | Their users ran in steps 2 to 4, except the gated live computer suites, which import `extension-packages.ts` (directly or through their helpers) and set no `requires`: their results stand |
| 6. Lists both sides add to | The description's fields (incoming `requires` against the contract 10 fixed files), `docs/design-cases.md` numbering | Pass: `extension-contract-10.test.ts` (28) passes (IMP-31); it compares picked fields, so `requires` does not reach it. Design cases run to 84, each number once |

**The one red (IMP-37):** `codex-thread-bootstrapper.integration.test.ts`, case D-19, expects a Codex app-server config without `tool_timeout_sec` and the semantic-memory `writable_roots`. It fails the same way on a clone of the merged worktree with every server source file set to `3fb004b0a4`, so it predates this ticket. It is already filed and sent (autobyteus-834 `FU-834-05`, urgent, to the Project Task Manager 2026-12-24), so I added no row.

**What stands without a rerun:** the live computer suites on a real engine (IMP-13, IMP-18 to IMP-23): neither merge changes a computer source (one computer unit test is incoming and ran in IMP-31). What the merges did change on the way an agent gets the tools (bootstrappers, the now-awaited tool exposure, 94's extension requirements in the extension manager) ran on the merged commit in steps 2 to 4, not on a real engine. Also standing: the sample app (IMP-10) and the web specs (IMP-12), whose sources the merges do not touch; the conversation-order run (IMP-26, red on the base before); the extensions repository (IMP-09; delivery reports `npm test` 267 passing on `27a54b9`). The integration and first E2E runs started under a 1-minute load of 50 to 70; all passed.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable. No rendered surface changed: the web change is a comment and a documentation sentence, and the sample app changed its agent's configuration only. The web specs that read the tool names pass (IMP-12).

## Downstream Coverage Hints / Suggested Scenarios

- Worth a review's eye: `extension-agent-tool.ts` `readOnce` (when an answer is handed on as text alone), `extension-tool-gateway.ts` (JSON written as text, and the application rule), `extension-agent-kits.ts` (`servesApplications`), and the required `run` argument on the `SkillService` lookups.
- Desktop Control: its answers of the repeated form now reach the native model once (SR-007). I ran no live Desktop Control call; one on the native runtime is worth it.
- A definition that still lists the five names with the tick: covered with a test extension (EAK-12), not with the real package.
- A first computer in a fresh engine downloads about 1.2 GB. A scripted client with a short tool timeout fails that first call; pull the pinned image first (my first run of the application suite failed this way).
- The engine live suites need a data root of at most 65 bytes on a Mac: run them from a short path.
- `computer-live` and `computer-desktop-live` pick Anthropic models by default, and the test vault's Gemini key hit its per-minute quota twice on the Antigravity turn.

## API / E2E / Executable Coverage Investigation And Execution Still Required

| Criterion | Still to do |
| --- | --- |
| AC-001 | The isolated desktop app: tick, five tools and the skill shown, a computer created, untick |
| AC-003 | An independent live run; a Claude runtime turn (the test vault's Anthropic key is used up until 2027-01-01) |
| AC-005 | Computer Desk live: its agent creates a temporary computer, the page shows it, and a `computerName` or a user's computer is refused |
| AC-007 | From the released app with a computer made there (I used this branch's node with engine 1.0.0), and on Linux (R-01, arranged through the Project Task Manager) |
| AC-008 | The same on screen: Settings, the Computers tab, the card offering the update |
| AC-009 | The released stable app on a test catalog with the new engine |
| AC-010 | An independent live run with its transcript |
| AC-011 | One live look at a conversation from before the update |
| AC-012 | Agent Package Creator's definition loaded on both versions, with the real package |
| AC-013 | Delivery: the release notes' two steps |

When the catalog lists the new engine (DEC-007) is the user's decision at release.
