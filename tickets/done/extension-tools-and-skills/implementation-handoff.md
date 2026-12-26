# Implementation Handoff

Paths are relative to this repository; `X/` is the branch of `autobyteus-extensions`, `A/` the branch of
`autobyteus-agents`. `T/` is this ticket folder, `tickets/in-progress/extension-tools-and-skills/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Large, High); `Pass` in
  ARCH-REV-002; sent to implementation by the Architecture Reviewer.
- Requirements doc: `T/requirements-doc.md` (approved; DEC-007 closed, see below)
- Investigation notes: `T/investigation-notes.md`
- Solution revision record: `T/solution-revision-record.md` (SR-001 to SR-003)
- Design spec (required on every route): `T/design-spec.md`
- Supplemental task artifacts: `T/screens/agent-extensions.html` and `.png` (the agreed picture), `T/solution-handoff.md`,
  `T/evidence/architecture-review/`, `docs/design-cases.md` (Cases 78 and 79; numbered 70 and 71 before the IR-004 merge)
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `T/code-review-report.md`,
  `T/code-review-revision-record.md` (CRR-001, round 1: `Fail`, Local Fix); for IR-004
  `T/release-deployment-report.md` and `T/delivery-revision-record.md` (DR-001: blocked, two merge conflicts)

**DEC-007 is closed** (SR-003, the user, 2026-12-25): this ticket releases both a beta of AutoByteus and the extension
Desktop Control in the public catalog, with the updated Computer Use Operator, in the order of REQ-010. Merge and
releases follow once all validation has passed, **without asking him again**.

## Current Implementation Summary

An extension's package declares agent tools and holds skills (extension contract 8). An agent's definition names
extensions, and only that agent gets their tools and skills, on every runtime, live. The six desktop tools and all
desktop code left AutoByteus; Desktop Control 2.0.0 brings the tools and the skill; the operator ticks the extension.

- Implementation cycle: `Rework`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: SR-001, SR-002, SR-003, SR-004
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001 to CRR-003. API/E2E: API-REV-001. Delivery: DR-001
- Triggering finding IDs: CR-001, CR-002 (AR-005 and AR-006, both Low, were done in IR-001)

**IR-004** (DR-001): `origin/personal` merged, at `86c21f019a` (beta.11, `ce3703047b`) and, when it moved during the
checks, at `6a9444ac13` (beta.12: version and another ticket's documents, `928e1d75bd`). Two conflicts, both as
delivery reported: both imports kept in `skill-update-notice-service.integration.test.ts`; `docs/design-cases.md` keeps
the base's Cases 70 to 77 and **this ticket's Cases 70 and 71 are now 78 and 79**. The requirements, design, solution,
review and delivery documents of this ticket still say 70 and 71 as they were written; read them so. No code of ours
changed. The base's new rule in both notice services (a notice whose turn is stopped before delivery counts as not
heard) applies to extension tool and skill notices too.

**IR-003** (SR-004, DEC-009): one sentence in the operator's Wayland section, `A` commit `d9fab51`: when the agent's page
has no Extensions section, update AutoByteus first. Text only; no check rerun beyond a secret scan of that commit
(`no leaks found`), and no new review (Solution Designer). IR-002 passed source review (CRR-002).

**IR-002, what changed since the reviewed tree** (`git diff 84cda10966 09f35c8ddf`; server `src`, `X` and `A`
unchanged):

- CR-001: `extensionUnusableText` takes the list, not the item, and says nothing while there is none
  (`autobyteus-web/utils/extensionKit.ts`; both callers). One test per page with `store.list = null`.
- CR-002: an application run with a ticked agent on the MCP catalog and on the native composer; the gateway's refusal
  through `composeExtensionAgentKits` with the real run lookup store
  (`tests/integration/extensions/extension-agent-kits-composition.integration.test.ts`, a new folder line in
  `TEST-CATALOG.md`); a declared tool without a handler. Each fails with its guard removed (IMP-19).
- `autobyteus-web/docs/agent_management.md`: the search also finds an agent by its extensions' and skills' names; when
  "not installed" is said.

Commits, none pushed:

| Repository | Branch | From | Commits |
| --- | --- | --- | --- |
| `autobyteus-workspace` | `codex/extension-tools-and-skills` | `5e77d09f71` | `29bfc458ae` shared tool format, `56cd49cbc0` feature, `a36934389e` built-server journey, `bbe0e6bd2e` docs, `731a49dfc2` and `fc793d3edb` test fakes, `09f35c8ddf` CRR-001 fix, merges `ce3703047b` and `928e1d75bd`, and ticket documents between and after |
| `autobyteus-extensions` | `codex/extension-tools-and-skills` | `3fead52` | `899aae1` |
| `autobyteus-agents` | `codex/extension-tools-and-skills` | `48ab026` | `da1411d`, `d9fab51` (DEC-009) |

`autobyteus-application-*-sdk/dist/` and `applications/brief-studio/dist/` in the worktree are untracked build products.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): Large
- Architecture risk (`Low`/`High`): High
- Design classification section / evidence reference: `T/design-spec.md`, Task Size And Architectural Risk; ARCH-REV-002
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: about 190 files changed here plus two repositories; the frozen extension contract grows, a new tool
  route reaches every runtime, stored agent settings grow, released desktop code moves to another owner.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` (no runtime connection and no application tool contract changed)

## Reviewed Behavior Implementation Trace

`S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The card says what an extension gives agents and who uses it | `extensions` query (`agentTools`, `agentSkills` from the installed package: `S/extensions/domain/extension-item.ts`, `storage/packaged-skill-folders.ts`) → `W/components/settings/extensions/ExtensionKitUse.vue` | Implemented; shown for an off extension too |
| UC-002 | Tick on the agent; live | `W/components/agents/AgentExtensionsField.vue` → `updateAgentDefinition(extensionIds)` → definition file or personal setting → `compositions/platform-notice-sources.ts` → tool-list updates and skill notices | Implemented |
| UC-003 | The extension does the work | MCP: `agent-tool-mcp-catalog.ts` → `extension-agent-tool-mcp-adapter.ts`; native: `backends/autobyteus/extension-agent-tool.ts`; both → `S/extensions/agent-kits/extension-tool-gateway.ts` → `ExtensionManager` → `server-part-host.ts` handler | Implemented; every failure is a message for the model |
| UC-004 | No tick, no tool and no skill | `extensionIds` in `runtime-agent-tool-exposure.ts`; `SkillService.loadExtensionSkills` reads ticked ones only | Implemented; extension skills enter no installed-skill list |
| UC-005 | Off, update, remove, restart | `extension-manager.ts` → `extension-agent-kits.ts` (reload per id) → listeners; kits load before runs are restored | Implemented |
| UC-006 | Personal setting with reset | `S/personal-settings/` (`EXTENSIONS`), `agent-packages/services/package-edit-capture.ts` | Implemented |
| UC-007 | The operator works as before, through the extension | `X/desktop-control/{extension.json,server/index.mjs,skills/desktop-control/SKILL.md}`; `A/agents/computer-use-operator/agent-config.json` | Implemented; one wording difference, see below |
| UC-008 | An application's run never gets them | MCP catalog and native composer add none for an application run; the gateway refuses by name | Implemented |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New neutral home of the declared tool form and its checks: `S/declared-agent-tools/` (moved from
  `application-agent-tools`).
- New in the server: `extensions/domain/extension-agent-kit.ts`, `extensions/agent-kits/`,
  `extensions/services/extension-agent-kit-listeners.ts`, `compositions/extension-agent-kits-composition.ts`.
- Contract 8: `extensions/domain/extension-description.ts`; frozen fixtures `autobyteus-server-ts/tests/fixtures/extensions/contract-8/`;
  text in `autobyteus-server-ts/docs/modules/extensions.md`.
- Removed: `S/agent-tools/desktop-control/`, `S/desktop-control/`, its composition, MCP provider and journal converters,
  `docs/modules/desktop-control.md`, their tests.
- `X/`: `scripts/lib/agent-kit.mjs` (package checks for tools and skills).

## What To Look At (choices made while implementing)

1. **Argument refusals are worded differently for types, ranges and choices.** AutoByteus checks a call against the
   declaration before the extension is asked, so `x = -1` is now `Invalid arguments for tool 'click_on_desktop': data/x
   must be >= 0 …` where it was `x must be a whole number of at least 0.`. REQ-008 says "the same … refusal messages";
   the design (DS-002, Ownership Map) puts these checks in the node and leaves the extension the two the declaration
   cannot say. Unknown-argument, text-length and blank-keys messages are unchanged, and so are all of the desktop's own
   refusals.
2. **`X/desktop-control/server/index.mjs` grew while above 500 lines** (601 → 643). Deviation from the size guardrail:
   the design places the handlers there, and that repository keeps a server part in one module because the node reloads
   only `index.mjs` after an Update; a second module would stay at the old version. FU-001.
3. A tool's taken names are the names the run has actually resolved, so REQ-006 holds against built-in, MCP and
   collaboration tools alike.
4. `ExtensionManager.installedIds()` is new, for the kits' first load.
5. `agent-config.json` always writes `extensionIds` (empty when none).
6. Extension skills are loaded read-only.
7. The extension MCP adapter is on the `structuredContent` allow-list of the architecture test, as the application one is.
8. The catalog script still accepts role `desktop-control` for contract 7 only, because `catalog.json` still lists
   Desktop Control 1.0.0. `catalog.json` itself changes at release.
9. Web beyond the file mapping: `AgentAvatarField.vue` (taken out to keep the form under 500 lines),
   `ExtensionKitChips.vue`, `ExtensionKitUse.vue`, `useExtensionSkillOptions.ts`, `utils/extensionKit.ts`.
10. Ticked rows of the Extensions section start open; the agent's detail page shows the card only when something is ticked.
11. **Seen in IR-002's rendered check, not changed:** the editor's rows can change places when the list arrives (listed
    ones first, then the unlisted), and a checkbox that moves loses keyboard focus. It needs all of: a ticked extension
    the node does not list, ticked before one it does list, and the focus already on that checkbox before the first read
    answered. In the usual order focus stays (IMP-20). The order is IR-001's, not the fix's; keeping focus would take
    code of its own for that case only.

## Important Assumptions

- AR-005: the kits tell their subscribers after every reload, without an equality check.
- AR-006: the outermost `inputSchema` takes only `type`, `properties`, `required`; in the contract text, the fixture's
  refused descriptions and the package script.
- The reviewer's suggestion is followed: the Studio releases the kits after the runs have ended.
- Contract 8 is still free at merge: `origin/personal` supports 1 to 7 (checked at `6a9444ac13`).

## Known Risks

- One platform notice per message: an idle run whose tools and skills both change hears the second with its next message.
- A native run keeps the tool instance for a name that stays: after an update it shows the earlier description; after a
  tick switch between two extensions with one tool name it keeps the earlier extension's tool until restart.
- Codex does not reopen a thread when only a tool's content changes under the same name.
- While an update swaps the package, a skill may be announced gone and then back.
- A shared agent run by an application may list an extension's skill without its tools (design).
- Release order matters (REQ-010): a node older than the new AutoByteus that updates the agents package gets an operator
  without desktop tools; Desktop Control 1.0.0 on the new AutoByteus gives nothing until it is updated (DEC-006).
- The base is merged up to `6a9444ac13`. API/E2E's results, the real Claude and Codex run (AC-002) and the desktop cases
  among them, ran before the merge; the base changed the Claude session, the run input path and the ACP, Antigravity and
  Grok backends.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: feature, with the removal of a wrong design.
- Reviewed root-cause classification: Boundary Or Ownership Issue (AutoByteus owned one extension's tools).
- Reviewed refactor decision: `Refactor Needed Now` (neutral home for the declaration; removal of the desktop code).
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: both refactors are done; `check:module-cycles --ticket` finds no new reciprocal folder pair. One
  review finding, accepted: the server's cyclic file group grows from 433 to 434 with
  `backends/autobyteus/extension-agent-tool.ts`, which sits and imports exactly as `application-agent-tool.ts` beside it
  (a value import from the composer, a type-only import of the tool resolver).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` in AutoByteus. The catalog script's contract-7 role (item 8) checks
  an already published package.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: the size guardrail for one file (item 2, reason there).
- Changed source files within size guardrails: `Yes`, except item 2. `build-studio-server.ts` and `extension-manager.ts`
  are at 495 non-empty lines.

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: Persisted Data / State Transition Decision
- Implementation follows it: `Yes`. `extensionIds` and the personal setting's two lists are optional; absent reads as
  none. The six old names left in an agent's `toolNames` are ignored as any unknown name.
- Direct-use evidence: IMP-03 (definition and personal-setting cases).

## Environment Or Dependency Notes

- No new dependency. Checks ran with Node 22.23.2 in a clean environment with test-owned `HOME` and `XDG_DATA_HOME`.
- Nothing ran on the user's desktop. Desktop Control's live tests ran in the repository's GNOME test desktop in Docker.

## Test Impact Plan

Written before the first code change from `TEST-CATALOG.md`; updated after the integration run, which showed one missed
consumer (`node-access`), and after CRR-001 (CR-002: one rule I had wrongly counted as covered by `X/tests`, and handlers
I had planned for but not tested).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | Contract 8, agent kits, tool gateway, manager, server parts, item fields, settings card | 3 (role `desktop-control` removed) |
| `desktop-control` | Its code and tests are removed; the group goes | 3 |
| `agent-tools` | Desktop tools leave the registry; extension tools join a run | 2 |
| `mcp-and-tool-lists` | New MCP route kind and adapter; running agents' tool lists hear about kits | 2 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Which tools and skills a run gets | 2 |
| `collaboration` | Exposure sits beside the collaboration tools | 2 |
| `app-runtime` | Declaration and payload code moves; application runs get no extension tools | 1, 2, 9 |
| `agent-runs` | Definition to exposure; notice sources get a required input | 1 |
| `skills` | A ticked extension's skills join an agent's; notices; new query; the `/` menu's spec | — |
| `node-access` (added) | Integration access follows an agent's effective skills, which a ticked extension now adds to | 1 |
| `agent-definitions` | New field `extensionIds`; editor, detail, card and list | 5 |
| `agent-packages`, `settings` | Third list in personal edits; personal setting `EXTENSIONS` | 5 |
| `composer` | `/` menu offers a ticked extension's skills | — |
| `work-journal` | Desktop converters removed | 3 |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration` | Server composition changes | 9 |
| `computers`, `app-pages`, `app-config` | Search hits: extension fakes, contract version tests | 5 |
| `web-shell` | New en and zh-CN messages | — |
| `build-release` | Demo operation coverage for the new query | 5 |
| `others` | Always run; architecture tests name the desktop tools and the result adapters | — |

Unaffected areas:

- No change to run status, conversation rendering, storage places or run history: `streaming`, `conversation-view`,
  `run-history`, `restart-resume`, `run-settings`, `run-files`, `terminal`, `background-tasks`, `compaction`, `token-usage`.
- Teams and orgs hand each member's definition to the same exposure path: `teams`, `orgs`.
- Not reached: `runtime-management`, `runtime-switch`, `memory`, `memory-sync`, `app-catalog`, `app-sdks`,
  `remote-access`, `llm-providers`, `updates`, `phone`, `ios-app`, `android-app`, `desktop-shell`, `message-gateway`,
  `ts-*`, `stream-contracts`.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| The six tool names, `DesktopControl`, `desktop-control` | `grep -rlnE "_on_desktop\|view_desktop\|DesktopControl\|desktop-control"` | The four desktop test folders, `platform-tool-converters.test.ts`, `application-framework-boundaries.test.ts`, `agent-tool-loader.test.ts`, `extension-availability.test.ts` |
| Moved declaration parts; `onConfiguredToolsChanged`; the two notice factories | `grep -rln <name> autobyteus-server-ts/tests` | Application agent tool tests, tool-list and skill-notice integration tests |
| `RuntimeAgentToolExposure` | `grep -rln enabledBrowserToolNames` | `runtime-agent-tool-exposure.test.ts`, `autobyteus-runtime-tool-exposure.test.ts` |
| `contractVersion` | `grep -rn contractVersion` | Self-adjusting tests; a literal 7 only in the desktop e2e |
| Extension item and server part fakes | `grep -rln "enabledProvider\|ServerPartHost\|ExtensionItem"` | `computer-engine-role`, `extension-parts`, `voice-input-availability` |
| Personal setting lists | `grep -rln "toolsAdded\|skillsAdded\|settingsOfKind"` | `unit/personal-settings/*`, `package-edit-capture`, `e2e/personal-settings/*` |
| Partial `AgentDefinition` fakes (added) | `grep -rnE "as (unknown as )?AgentDefinition" tests` | `integration-catalog.integration.test.ts`, `github-credential-proxy-live.e2e.test.ts` |

| Test Path Or Case (server `tests/`, web) | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `{e2e,integration,unit}/desktop-control/`, `unit/agent-tools/desktop-control/` | `desktop-control`, `agent-tools` | Stale / Remove | AC-009 | Desktop code removed; its desktop behavior is in `X/tests`. One rule stays in the node, an application run can neither list nor call these tools; `desktop-control-composition` proved the call side and the three rows below prove both now |
| `integration/extensions/extension-agent-kits-composition.integration.test.ts` | `extensions` (new integration folder) | Add (IR-002) | AC-008, "nor can call" | The real composition and run lookup store; a user's run passes |
| `unit/agent-tools/mcp/agent-tool-mcp-catalog.test.ts` | `mcp-and-tool-lists` | Add one case (IR-002) | AC-008, "neither lists" | MCP listing of an application run |
| `unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts` | `app-runtime` | Add one case (IR-002) | AC-008, "neither lists" | Native composer for an application run |
| `platform-tool-converters`, `application-framework-boundaries`, `agent-tool-result-boundaries`, `agent-tool-loader` | `work-journal`, `others`, `server-lifecycle` | Needs Update | AC-009, DEC-005 | Removed names; new adapter |
| `extension-availability`, `voice-input-availability`, `computer-engine-role` | `extensions`, `computers` | Needs Update | AC-009 | Role removed, `needsThisComputer`, `agentTools` in their fakes |
| `extension-parts` | `extensions` | Needs Update; Add one case (IR-002) | AC-001 | `agentTools` in its descriptions; a declared tool without a handler keeps the part from loading, and is named |
| `extension-manager.test.ts` | `extensions` | Still Valid | — | Unchanged behavior |
| `unit/extensions/{extension-agent-kits,extension-tool-gateway,extension-contract-8}.test.ts` | `extensions` | Add | AC-004 to AC-008, AR-006 | Kits, gate, frozen form |
| `e2e/extensions/extension-agent-kit-built-server.e2e.test.ts` | `extensions` | Add (replaces the desktop journey) | AC-002 to AC-006, AC-013 | Both tool routes, skills, live updates |
| Application tool, tool-list and skill-notice tests | `app-runtime`, `mcp-and-tool-lists`, `skills` | Needs Update | — | Imports, renamed method, new input |
| `runtime-agent-tool-exposure`, `autobyteus-runtime-tool-exposure` | `agent-runs`, `autobyteus-runtime` | Needs Update | AC-004 | `extensionIds` |
| `unit/personal-settings/*`, `package-edit-capture` | `settings`, `agent-packages` | Needs Update | AC-006 | Setting `EXTENSIONS` |
| `skill-service-extension-skills` (new), `agent-definition-service-skills` | `skills`, `agent-definitions` | Add / Needs Update | AC-005, AC-007 | Extension skills; stored field |
| `integration-catalog.integration.test.ts`, `github-credential-proxy-live.e2e.test.ts` | `node-access` | Needs Update; Add one case | UC-004 | Fakes name extensions; an extension's skill grants no integration |
| Web `components/agents/__tests__/`, `ExtensionCard.spec.ts`, `ExtensionsManager.spec.ts`, `extensionsStore.spec.ts` | `agent-definitions`, `extensions` | Needs Update / Add | AC-011 | Section, avatar field, card lines; IR-002: a case each for the editor and the detail page while no list was read |
| Web `composables/chat/__tests__/skills/useChatComposerOptions.extensionSkills.spec.ts` | `skills` | Add | AC-013 | `/` menu |
| Web store and utility specs with agent fixtures | several | Needs Update | — | New field |

- Selected to run: IMP-03 to IMP-06, IMP-08, IMP-12, IMP-14; for IR-002: IMP-18 to IMP-21.

## Checks Run

Evidence files are in `T/evidence/`. All `Pass` unless the row says otherwise.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | tree of `ce3703047b` | Linux, Node 22 | server src and tests | — | Pass | `IMP-01-server-typecheck.log` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` |
| IMP-02 | `pnpm -C autobyteus-server-ts build` | tree of `ce3703047b` | same | built server | — | Pass | `IMP-02-server-build.log` | `bootstrap smoke passed` |
| IMP-03 | server `vitest run tests/unit` | tree of `56cd49cbc0` | same | server src | AC-004 to AC-009 | Pass, apart from the named failures | `IMP-03-server-unit.log` | `11960 passed`, 7 failed: 4 need node-pty (not compiled here), 2 pass once staged, 1 load timeout passes alone |
| IMP-04 | server `vitest run tests/integration .integration.test.ts` | `bbe0e6bd2e` | same | server src | — | **Fail**, 1 file (test fakes), fixed and rerun in IMP-06 | `IMP-04-server-integration.log` | `106 passed`, `1 failed` |
| IMP-05 | server e2e files of the picked groups (82) | `bbe0e6bd2e` | same, built server | server | AC-001 to AC-009, AC-013 | Pass | `IMP-05-server-e2e.log` | `37 passed \| 45 skipped`; `extension-agent-kit-built-server.e2e.test.ts (6 tests)` |
| IMP-06 | `node-access` integration and e2e folders | `731a49dfc2` | same | credential proxy, secrets, node access | UC-004 | Pass | `IMP-06-node-access.log` | `18 passed \| 5 skipped`; `integration-catalog.integration.test.ts (14 tests)` |
| IMP-07 | `pnpm -C autobyteus-web typecheck` | tree of `ce3703047b` | same | web | — | Pass | `IMP-07-web-typecheck.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline …)` |
| IMP-08 | web `test:nuxt --run` | tree of `56cd49cbc0` | same | web | AC-011, AC-013 | Pass, apart from the named failures | `IMP-08-web-unit.log` | `7639 passed`, 6 failed: 5 fixture cases fixed and rerun (`14 passed`), 1 red on the base |
| IMP-09 | web `test:electron --run` | tree of `56cd49cbc0` | same | Electron main | — | Pass | `IMP-09-web-electron.log` | `78 passed` |
| IMP-10 | web guards, localization audit, icons, codegen check | tree of `09f35c8ddf` | same | web | AC-009 | Pass | `IMP-10-web-guards.log` | `graphql.ts is current` |
| IMP-11 | Rendered pages, see below | tree of `56cd49cbc0` | test node, Nuxt dev, headless Chrome | web pages | AC-011, AC-013 | Pass | `IMP-11-rendered-report.json`, `IMP-11-*.png` | `"pageErrors": []` |
| IMP-12 | `X`: `npm test`, clean checkout | `899aae1` | Linux, Node 22 | extension, package scripts | REQ-008, AR-006 | Pass | `IMP-12-extensions-tests.log` | `# pass 249`, `# fail 0` |
| IMP-13 | `X`: pack 2.0.0, check the catalog | `899aae1` | same | package | REQ-010 (package) | Pass | `IMP-13-extensions-pack.log` | `skills/desktop-control/SKILL.md`; `catalog ok` |
| IMP-14 | `X`: `tests/desktop-control-live/live.test.mjs` | tree of `899aae1` | GNOME test desktop in Docker | handlers and session program on a real desktop | AC-010 | Pass | `IMP-14-extensions-live-desktop.log` | `# pass 22`, `# fail 0` |
| IMP-15 | Built server, packed 2.0.0 through a test-signed catalog, the operator from `A/`; a temporary test, not committed | `56cd49cbc0`, `899aae1`, `da1411d` | built server | all three repositories together | UC-001, UC-007 | Pass | `IMP-15-built-server-try.log` | after install `"desktop-control"` under `"agentSkills"` (lines 94-96) |
| IMP-16 | `check:test-catalog`, `check_licensing`, `check_repository_artifact_hygiene`, `check_secrets`, `check:contract-dist`, `check:module-cycles` (full), `codegen:check` | `ce3703047b`, then `928e1d75bd` | same | repository | — | Pass | `IMP-16-core-gates.log` | `secret gate: PASS` |
| IMP-17 | gitleaks over the two other branches | `899aae1`, `da1411d` | same | `X`, `A` | — | Pass | `IMP-17-external-gitleaks.log` | `no leaks found` twice |
| IMP-18 | CR-001: the two new web cases on the old source, then the specs of the changed views, their users, the helper's area and the web `others` group | red on `84cda10966` plus the cases; green on the tree of `09f35c8ddf` | same | web | AC-011 | Pass (red first, as expected) | `IMP-18-cr001-red.log`, `IMP-18-web-affected.log` | `2 failed \| 8 passed`; then `27 passed (27)`, `207 passed (207)` |
| IMP-19 | CR-002: the four server test files; then each guard removed in turn | tree of `09f35c8ddf`; mutations on `84cda10966` plus the cases | same | the two tool lists, the Studio composition, part loading | AC-001, AC-008 | Pass | `IMP-19-cr002-cases.log`, `IMP-19-cr002-mutations.log` | `59 passed`; four times `vitest exit 1` |
| IMP-20 | Rendered editor and detail page with the list read held, failing (500) and refused; focus printed before and after | tree of `09f35c8ddf` (server built at `56cd49cbc0`, its `src` unchanged) | test node, Nuxt dev, headless Chrome | web pages | AC-011 | Pass; see item 11 | `IMP-20-rendered-report.json`, `IMP-20-*.png` | no `Not installed` before an answer or after a failed one; `"pageErrors": []` |
| IMP-21 | server `others` group (catalog: every ticket) | tree of `09f35c8ddf` | same | architecture rules, boundary guards | — | Pass | `IMP-21-server-always-run.log` | `38 passed (38)`, `186 passed (186)` |
| IMP-22 | Merge: the two notice service integration files; the built-server journey and signed catalog; the incoming test files that import a file this ticket changed | tree of `ce3703047b` | same, built server | notice services, extension tool and skill routes, runtime backends | AC-001 to AC-009, AC-013 | Pass | `IMP-22-merge-server-cases.log` | `13 passed (13)`, `142 passed (142)` |
| IMP-23 | Merge: the incoming web tests that import a changed file, and the demo operation checks (its list changed on both sides); the two-server pair record test with its gate on | tree of `ce3703047b` | same; two built servers on loopback | web stores, extension description, demo operation list | — | Pass | `IMP-23-merge-web-cases.log`, `IMP-23-merge-private-network.log` | `61 passed \| 5 skipped`; then `5 passed (5)` |
| IMP-24 | Merge: all server architecture tests (they read source files of both sides by path) | tree of `ce3703047b` | same | server src layout and boundaries | — | Pass | `IMP-24-merge-architecture.log` | `20 passed (20)`, `91 passed (91)` |

- Base merged this round: `Yes`. Rerun plan (TESTING.md, after a base refresh), validated before at `931ea6665a`, ticket
  head before the merge `4359e7dfd4`; own 165 files, incoming 247, both 11:
  1. Cheap gates: IMP-01, IMP-02, IMP-07, IMP-16. All pass. `check:module-cycles` in full mode: no new reciprocal folder
     pair; one review finding, the accepted one (`extension-agent-tool.ts`, 436 to 437). Its first run exited 2 because
     `origin/personal` had moved, hence the second merge; after it only the gates it could reach ran again.
  2. Changed on both sides: the two notice service files (IMP-22), the demo operation list (IMP-23); the generated
     GraphQL by `codegen:check` (IMP-16).
  3. This ticket's tests that exercise incoming code: IMP-22.
  4. Incoming tests that import this ticket's files: IMP-22 and IMP-23 (delivery's list, plus
     `configured-skill-on-demand-loading.e2e`; `controlled-node-pair-record` is gated and was run with its gate).
  5. Execution environment: the server test setup's outside-request guard gained two scripted gates only; no rerun.
  6. Lists both sides add to: the architecture tests (IMP-24); no probe case ID or migration list is ours.
  - Stands, not rerun: IMP-03 to IMP-06, IMP-08 to IMP-15, IMP-17 to IMP-21, at the commits in their rows.
  - Not run: the LM Studio file in the import match (live model), and API/E2E's gated real Claude and Codex file.
  - No merged code ran on the user's desktop; no session program or test-desktop helper was run.
- What stands for IR-002, not rerun: IMP-02 to IMP-06 and IMP-09 (server `src` and Electron unchanged; the changed
  server test files are IMP-19), IMP-08 for the web specs outside IMP-18 (the change is one helper's signature, which
  the typecheck covers, its two callers and their specs), IMP-11 apart from the unlisted-row status (IMP-20), IMP-12 to
  IMP-15 and IMP-17 (`X` and `A` unchanged). I started both whole suites again and stopped them after a few minutes:
  nothing about this change calls for them.
- A red web case on the base (`server-setting-descriptions-catalog`) is already filed: FU-003 of
  `tickets/done/application-run-offline-in-workspace-69/follow-ups.md`.
- `X`'s `shared-file-system` case "a disk macOS refuses is said at the form" fails about one run in three under parallel
  load, also on `3fead52`; it passed in IMP-12.
- Not run, and why:
  - AC-002, the real Claude and Codex programs calling an extension's tool and reading its skill: live gate, costs quota.
  - All other live-gated server tests (the skipped files of IMP-05 and IMP-06), among them
    `github-credential-proxy-live.e2e.test.ts`, whose fake I changed: it is type-checked only.
  - AC-012, the published beta against the public catalog: delivery.
  - macOS, Windows and the packaged desktop app.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Settings → Extensions card; the agent editor's Extensions section; agent detail, list
  card and search; the chat's `/` menu.
- References: requirements AC-011 and AC-013; `T/screens/agent-extensions.html`; design spec, Pages that show an
  agent's tools and skills.
- Reused: the tool and skill pickers' layout and chips, the settings card, shared localization.
- Rendered surface: a test node from the built server, the Nuxt dev server, headless Chrome, `en` and `zh-CN`, with
  Desktop Control 2.0.0 installed and a second example extension turned off.
- Inspected: card lines; ticked, unticked and turned-off rows; open and close; keyboard with 150 ms delayed answers and
  where focus lands; save and reload; Back discarding an unsaved tick; detail, list card and search by tool name; `/`
  menu of the ticked agent and of another.
- Issues found and corrected: none in the final run.
- IR-002 (CR-001): editor and detail page with the list read held (`en`, `zh-CN`), failing and refused (`en`): the rows
  show the id alone, the text appears only once a list was read, and an unlisted tick can be removed and saved after a
  failed read. Keyboard focus: item 11. Round 1's check missed this because every read in it was answered.
- Limits: the two red toasts in the screenshots are the update check of a browser preview without Electron. No narrow
  window and no screen reader were tried. The demo web build was not opened.

## Downstream Coverage Hints / Suggested Scenarios

- A running agent through tick → call → Off → On → Update → Remove, told each time; an idle and a busy run (AC-003).
- The same with the real Claude and Codex (AC-002): their tool lists and skill folders are what no scripted model shows.
- Restart of the node with a ticked extension that is off, then On: no false "removed" notice (AC-004).
- Upgrade from beta.10 with Desktop Control 1.0.0 installed: it gives nothing until updated to 2.0.0 (DEC-006); the
  operator's six old names do no harm before its package update.
- Item 1 above: decide whether the new wording of type and range refusals is acceptable.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API-REV-001 passed before the merge. Which of its cases the merged base reached is API/E2E's decision: its real Claude
and Codex case (AC-002) and its busy-run and in-flight cases drive code the base changed; the built-server file among
them passed in IMP-22 (11 tests). AC-012 is delivery's.
