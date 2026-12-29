# Investigation Notes: extensions bring their own tools and skills

## Meta
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/extension-tools-and-skills`, branch
  `codex/extension-tools-and-skills`, base and finalization target `origin/personal` at `5e77d09f71` (v1.5.21-beta.9).
- Other repositories: `autobyteus-extensions` (main, `3fead52`), `autobyteus-agents` (main, `48ab026`).
- Authorities read: `requirements-engineering.md`, `design-principles.md`, project `DESIGN.md` (2026-12-25).
- `S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`.

## Request
The user found the six desktop tools in AutoByteus after its release and rejected it as a design mistake. He asked that
extensions carry their own tools and skills and that an agent is configured with an extension. He proposed one address
per extension, asked how applications scope their tools, and chose the applications' pattern after the explanation.

## Evidence
| ID | What | Finding | Established |
| --- | --- | --- | --- |
| E-01 | Trial on a built server, test data only (`evidence/trial/trial.patch`, `result.txt`): a dummy extension with one tool | A running agent got the tool after Install and called it over the run's MCP address; an unticked agent got "Unknown MCP tool"; AutoByteus's own runtime called it; the extension received the right run and arguments; after Off both running agents had lost it and nothing reached the extension | Reproduced. The MCP client was the scripted AGY program; the real Claude and Codex were not run. Skills were not tried |
| E-02 | How runtimes get tools | Claude, Codex, Antigravity, Grok and DeepSeek all take `enabledTools` of the run's one MCP session (`S/agent-tools/mcp/agent-tool-mcp-session-service.ts:72,104`). AutoByteus's own runtime builds `BaseTool`s (`…/autobyteus/application-agent-tools/application-agent-tool-composer.ts`) | Read; both routes ran in E-01 |
| E-03 | How applications do it | `agentTools[]` in `application.json`, parsed strictly by `parseApplicationAgentToolDeclarations`; the session's route table has the kind `application_agent_tool`; a gateway checks arguments (AJV) and the result | Read |
| E-04 | Tool and skill lists are resolved synchronously; extension state is read from disk asynchronously | What the extensions offer must be in memory before the first run | Read; trial did it |
| E-05 | Running agents | `ToolListUpdateService.onConfiguredToolsChanged` re-resolves every run and tells it. `SkillUpdateNoticeService.onDefinitionsChanged` does it for names of skills, `onSkillFoldersChanged(dirs)` for content; it compares with what the agent saw, so an unchanged skill yields nothing | Read; tools ran in E-01 |
| E-06 | Skills | Every runtime resolves through `SkillService.resolveConfiguredSkillBindingsForAgent` (plus `hasEffectiveSkills`); "all installed skills" lists the catalog | Read |
| E-07 | A catalog entry whose description cannot be read is skipped (`S/distribution/signed-list.ts`), so it would vanish instead of saying "Needs a newer AutoByteus" | The tools may be parsed only for a contract version this AutoByteus supports | Read |
| E-08 | Text-format models send numbers as text | `BaseTool.prepareExecution` converts them by the tool's schema; `ApplicationAgentTool` skips that on purpose | Read; the current desktop tools rely on it |
| E-09 | The page of an extension can call every one of its `actions` | Tool handlers need their own export | Read (`extension-calls.ts`) |
| E-10 | Contract version | 7 is the highest on any local or remote branch (checked 2026-12-25) | Read; check again before the merge |
| E-11 | A node in a container | "container" comes from the role list or `needsHostNetwork`; without the role Desktop Control needs another way to say it | Read (`extension-availability.ts`) |
| E-12 | Update of an extension replaces its whole `package/` folder by rename; a watch on a skill folder in it may stay on the old folder | The extension's change itself must trigger the skill check | Read |
| E-13 | Personal settings | Lists are kept as added and removed names per list (`personal-setting-record.ts`, `LISTS` in the service, `package-edit-capture.ts:51,60`) | Read |
| E-14 | Application runs | `applicationExecutionContext` marks them when tools are resolved; `DesktopControl` also checks the run lookup at each call | Read |
| E-15 | What names the desktop today | 9 source files under `S/`, one web type, three docs, the glossary, the catalog of tests (design: Removal Plan) | Searched |
| E-16 | Skills of an extension on a running agent, server's own classes (`evidence/architecture-review/skills-probe.txt`) | Tick, install, update, off, on, remove, install again: one notice each, the link works, no false "removed". A skill that moves to another folder in an update keeps a broken link until the run restarts | Measured by the architecture reviewer |
| E-17 | Imports between modules (`evidence/module-graph-sr002.{mjs,txt}`) | `extensions` imports only `distribution` and is in no cycle. With `extensions` → `skills` it joins the large one (80 modules); with `skills` → `extensions` nothing changes: 79 and 2, 62 two-way pairs | Measured, by the reviewer and again for SR-002 |
| E-18 | An unknown field on a tool in `extension.json` (`entry-probe.txt`) | The applications' parser refuses it and the catalog drops the whole extension | Measured by the reviewer |
| E-19 | Order in the Studio's start (`build-studio-server.ts:247,312`) | The notice sources are created before the extensions are composed; both before the node listens and before restart resume | Read |
| E-20 | Who asks for an agent's effective skills | Runtimes, notices, integration access and the application platform's validator (`application-runtime-definition-validator.ts:118`, its own `SkillService` instance) all use `resolveConfiguredSkillBindingsForAgent` | Searched |
| E-21 | The chat's `/` menu | `useChatComposerOptions.ts` builds it in the page from `skillNames` and the installed catalog; used by the new chat and the open chat. Queries on skills are for the owner only; phones do not ask them | Read |

## Persisted Data
`agent-config.json` (tolerant reader), `personal-settings.json` (tolerant reader: unknown fields are skipped).
`state.json` of the extensions does not change.

## Supplements
| Path | Purpose | Status |
| --- | --- | --- |
| `screens/agent-extensions.html`, `.png` | The two pages as shown to the user | Shown 2026-12-25, no objection |
| `evidence/trial/` | The throwaway trial and its result; not a starting point for the implementation | Evidence |

## Unknowns And Risks
| ID | Description | Resolution |
| --- | --- | --- |
| U-01 | Real Claude and Codex with an extension's tool and skill | AC-002 |
| U-02 | Skill links of running agents when the package folder is replaced or removed | Answered for the server's classes (E-16); on the built server AC-003 |
