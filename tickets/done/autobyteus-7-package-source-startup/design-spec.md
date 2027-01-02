# Design Spec — autobyteus-7

## Solution And Approval Basis

- Solution revision: `SR-010` (answers ARCH-REV-001). Requirements: R3 / `SR-008`, approved by the user 2027-01-02 (`requirements-doc.md`, Document Status).
- User approval of the design: Not required (the three behaviors are approved; DEC-004 to DEC-007 told to the user).
- Status: **Ready**. Evidence: `investigation-notes.md` (E1 to E11). Paths are under `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.
- Authorities read 2027-01-02: `references/design-principles.md`; root `DESIGN.md` at 6db0e7a26c. Conflicts: none.

## Current-State Read

`AgentPackageService.removePackage` unregisters a package and, for GitHub, deletes its files. It knows nothing of links (E1).
`WorkspaceSkillMaterializer` (one per runtime) makes and removes links and remembers its holders in memory only. `RunWorkspaceSkills`
is the one holder of a run's links. A link nobody in this process holds and that leads elsewhere is treated as the workspace's own and
refuses the start, with a plain `Error`. That error reaches the chat's error card on every path with a text; for a team or org
member also with the error's own `code` (E4), for a single agent always with `ACTIVATION_FAILED` (E5).

## Task Size And Architectural Risk

- Size: **Medium**: one new server owner, one cleanup function, one GraphQL mutation, one web component, small edits in about 15 files, four runtimes.
- Risk: **High**: a new API operation and a new step in package removal both delete links in the user's workspaces, next to running agents, for
  every linked runtime. What is uncertain is small: the central class was tried against the real materializer (E10, E11) and its rules
  against real leftovers (E3). No saved data, migration, security or deployment change.
- Escalate to the Solution Designer if: a start path loses the error's `code` or the run the card names; the cleanup needs another sign of ownership than the exact form; a runtime
  uses a link without `RunWorkspaceSkills`.

## Intended Change

1. Removing a package removes the unused links to its skills in the saved workspaces.
2. A start that an old link blocks says which old and new location, and one button settles it.
3. A start that a running agent blocks names that agent.

## Change Scope

- In scope: UC-001 to UC-005; the files in the mapping below.
- Derived consumers: none stored. `code` `OLD_SKILL_LINKS` is read by the web's error card only; the iOS and Android apps show the web chat, and nothing else branches on it.
- Left alone: the materializer's registry, its phases and `ALL_INSTALLED` policy; shared-folder links; managed skill sources (they profit from the clearer refusal, nothing else); skill-source removal; Antigravity; the import's name-conflict check; `keyProblem`.
- Follow-ups: FU-001.

## Terminology

**Old skill link**: a link in a workspace's skills folder whose target is an absolute path (the only kind AutoByteus makes), which leads to another existing folder than the skill the agent now needs, and that no agent uses. A relative link is the project's own and never an old one. **Old / new location**: what is left of the two paths without their common ending. No new glossary word is needed: these are plain descriptions.

## Use Cases And Production Paths

| UC | Current path | Target path | Spines |
| --- | --- | --- | --- |
| UC-001 | `AgentPackagesManager.vue` → `removeAgentPackage` → `AgentPackageService.removePackage` → settings, record, reload, files | Same, plus the link cleanup after the reload and before the files go | DS-001 |
| UC-002 | message → runtime bootstrap → `RunWorkspaceSkills.acquire` → materializer → refused | Same path; nothing is in the way after UC-001 | DS-002 |
| UC-003 | as UC-002, text only | The refusal is explained and offered; the card's button settles it | DS-002, DS-003, DS-004 |
| UC-004 | as UC-002, text only | The refusal names the agent | DS-002, DS-003 |
| UC-005 | as UC-002 | The same explained text through the same result | DS-003 |
| UC-006 | the materializer | Same as current | DS-002 |

## Relevant Supplemental Task Artifacts

`evidence/reproduction.test.ts` (today's failure), `evidence/trial.patch` (shape proof with 12 tests; not production code: optional parameters, one wording), `evidence/old-skill-links-probe.mjs` with output (real leftovers). Evidence only.

## Task Design Health Assessment

- Posture: Bug Fix. Design issue found: Yes. Root cause: **Missing Invariant**: nobody owns what becomes of a link whose process or package is gone.
- Triggers:
  - *Data contract*: one error code and one mutation, below.
  - *Ownership overlap*: "which agent uses this link" beside the registry's holders; decided below.
  - *Hidden dependency*: `getOldWorkspaceSkillLinks()`, a process singleton; see Dependency Rules.
  - *Responsibility overload*: the materializer has 529 lines, over the limit. It gets no new duty, and loses lines (the folder-name function moves out).
- Refactor needed now: No, beyond the typed error that replaces a comparison of message texts.
- Residual risk: after an `ALL_INSTALLED` agent leaves an old link in place it uses the old copy without a word (today's behavior, UC-006); UC-001 removes the usual cause.

## Data Contract

Nothing is stored. Exchanged:

| Record / message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| Start refusal (existing error event / send answer) | server → web | `code = "OLD_SKILL_LINKS"` | The start was refused by old skill links that this run may replace | `OldSkillLinksError.code` | `ErrorSegment.vue` |
| | | `message` | The text for the user, lines separated by `\n` | `OldWorkspaceSkillLinks.explain` | the card; callers without a card |
| `replaceOldSkillLinks(agentRunId: String!): Int!` | web → server (GraphQL mutation) | `agentRunId` | The run whose refusal the user confirms | the card | `OldWorkspaceSkillLinks.replace` |
| | | result | How many links were removed; `0`: nothing was left to replace | the same | the card: any number gives the same line |
| | | GraphQL error | An agent uses one of the links now; its text names the agent | the same | the card |

- The client never sends paths: it can only confirm what the server itself offered for that run. The offer lives in memory, is replaced by the run's next start and is gone after a restart; the card then says to send the message again, and the next start offers anew.
- Example refusal: `{ code: "OLD_SKILL_LINKS", message: "This workspace still gets 51 skills from an old location, so the agent could not start.\nOld location: <…>/autobyteus-agents\nNew location: <…>/github/autobyteus__autobyteus-agents\nSkills: agent-package-creation, api-e2e-engineer, architecture-reviewer, … and 48 more\nChoose Use new location on this message in AutoByteus, or delete the old links, and send the message again." }` (the card shows all lines; the last one serves UC-005).
- Example in use: `{ code: as today, message: "The skill 'solution-designer' is still used from its old location by Solution Designer. Stop that agent, then send your message again.\nOld location: …\nNew location: …" }`.

### Data Contract Validation

| UC | Step | Served? |
| --- | --- | --- |
| UC-003 | refusal → card → mutation → send again | Yes (E4, E5; trial tests 3) |
| UC-003 | changed link, in use meanwhile, pressed twice, restarted | Yes: left alone; error text; `0`; `0` |
| UC-004, UC-005 | text only | Yes: no field needed |
| UC-001 | no message changes | Yes |

Checks run: E3 on real links, E10 on the real materializer. Contract change they caused: the offer covers one old location, not one link; a saved record of links was dropped.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| ID | Scope | UC | Attached at | Start → end | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | - | Settings → links removed, list returned | `AgentPackageService` | The cleanup |
| DS-002 | Primary | UC-002, 003, 004, 006 | - | message → agent runs or is refused | `RunWorkspaceSkills` for links | The start |
| DS-003 | Return-Event | UC-003, 004, 005 | DS-002 at `RunWorkspaceSkills.acquire` | refusal → card or caller | the start's existing owners | What the user sees |
| DS-004 | Primary | UC-003 | - | button → links removed → line on the card | `OldWorkspaceSkillLinks` | The confirmation |

- DS-001: `AgentPackagesManager.vue → agentPackagesStore → removeAgentPackage → AgentPackageService.removePackage → removePackageSkillLinks → OldWorkspaceSkillLinks.removeUnused → file system`
- DS-002: `send → run or member activation → runtime bootstrapper → RunWorkspaceSkills.acquire → WorkspaceSkillMaterializer → link`
- DS-003: `collision error → OldWorkspaceSkillLinks.explain → activation failure → (member: readiness_failure event; single agent: send answer) → web error segment → ErrorSegment.vue`
- DS-004: `OldSkillLinksAction.vue → replaceOldSkillLinks → OldWorkspaceSkillLinks.replace → file system → the card's line`

### Spine Narratives

- **DS-001.** After the definitions are reloaded no new start can ask for the package. Then `removePackageSkillLinks(packageRoot)` lists the package's skills, the saved workspaces that are in no shared folder, and the four link folders, and hands each `{entry, source}` to `removeUnused`, which removes those whose text is exactly `source` and that no run uses. It runs before the GitHub files are deleted, because the skills are read from them. It catches and logs its own failures.
- **DS-002.** `acquire` reports to `OldWorkspaceSkillLinks` in three steps:
  1. `begin`, before the materializer: the entries and sources this run asks for, and its agent's name. Until step 2 the run counts as a user of an entry only when it leads to the source it asked for. So a removal never takes a link being made, and refused starts of one team, which ask for the new source, do not name each other.
  2. `settle`, once the acquisition is done: from now on the run counts as a user of **whatever link stands** at an entry it asked for, because that is what its agent reads: its own link, one Codex found, or an old one an `ALL_INSTALLED` start was left with. An entry with no link there is dropped.
  3. `end`, when `release` has released the links, or at once when `acquire` failed.

  A mid-run add (`addOne`) does `begin` for its one entry and `settle` whatever the outcome: linked, skipped or refused, what stands there is what the running agent reads; nothing there means no use.
- **DS-003.** The materializer's collision is now a typed error. `explain` turns it into one of: *in use* (held in this process, or another listed run counts as a user of that entry), *old links* (an absolute link nobody uses, leading to another existing folder: it finds the two locations and every sibling link from the old one that exists in the new one, and keeps them as this run's offer), or returns it unchanged (a file or folder, a relative link, no known source, the same source): today's refusal, and no offer.
- **DS-004.** `replace` checks all offered links for use first and removes none when one is used, then removes each whose text is still the offered one. It only removes: the next start makes the new link by the ordinary way, so shared folders, Codex's own discovery and every runtime need no second way of making links.

## Ownership Map

```text
OldWorkspaceSkillLinks (agent-execution/backends/shared/old-workspace-skill-links.ts; planned)
- Decides: whether a collision is an old link or a copy in use; which links one offer covers; whether a link is unused and exactly AutoByteus's; the text of both refusals
- Holds: uses: runId -> agent name + per entry {source asked for, settled or not} (from acquire to release); offers: runId -> [{entry, text}] (until replaced or the run's next start)
- Creates / Starts: none. Publishes to: none (returns an error, a count)
- Used by: RunWorkspaceSkills (DS-002, 003), removePackageSkillLinks (DS-001), OldSkillLinksResolver (DS-004)
- Does not own: making links, holds and their release (WorkspaceSkillMaterializer); which skills a run gets (SkillService)

RunWorkspaceSkills (run-workspace-skills.ts; existing, modified)
- Now: single holder of one run's links.   After: also reports what the run asks for, when its acquisition or mid-run add is done, and its end, and passes a failed acquisition through `explain`

WorkspaceSkillLinks (workspace-skill-links.ts; existing, modified)
- Now: link-level operations, collision texts.   After: its two collision errors are `WorkspaceSkillCollisionError { skillName, entry, found, requested, held }`, where `found` is where a link AutoByteus can have made leads (absolute target), and null for a file, a folder or a relative link; it also names a skill's link folder (`workspaceSkillFolderName`, moved here)

removePackageSkillLinks (agent-execution/backends/package-skill-links.ts; planned)
- Decides: where AutoByteus may have linked a package's skills (saved workspaces outside shares x the four runtimes' folders x the package's skills)
- Holds, creates, starts: none. Used by: AgentPackageService.removePackage

AgentPackageService (existing, modified): one more step in its removal sequence. It keeps the sequence.
```

## Off-Spine Concerns

Reading the package's skills: `SkillService.listPackageSkills(root)` (a scan it already does for the name check). Listing workspaces: `WorkspaceManager.listRegisteredWorkspaceRootPaths()` (existing) and the temporary workspace's folder, `config.getTempWorkspaceDir()` (existing); both are asked by `removePackageSkillLinks`. Whether a folder is shared: `FileShares.shareOf` (existing, from saved data). Showing the card: existing segment.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Who uses a link | `holders`, `registry`, `runId` in `backends/shared` | `registry`: numbers only, per runtime; no entry for a Codex-discovered copy (E6) | New, in `OldWorkspaceSkillLinks` |
| Structured start failure | `keyProblem`, `code`, `ErrorSegment` | `code` already goes all the way (E4) | Reuse `code`; no payload field like `keyProblem` (about 40 files) |
| Places with links | `workspaces.json`, run history indexes, `listRegistered…` | `WorkspaceManager.listRegisteredWorkspaceRootPaths` (`workspace-manager.ts:236`) and `AppConfig.getTempWorkspaceDir` (`app-config.ts:318`) name them all (E3) | Reuse both, no new method |
| May this view act on the run | `canContinueFailedTurn` | exactly the rule (E9) | Reuse |
| Mark of ownership | `SharedWorkspaceSkillEntry` links folder | proves ownership only in shares | Exact form (DEC-005) |

## Naming Check

`OldWorkspaceSkillLinks`, `removeUnused`, `replace`, `explain`, `OLD_SKILL_LINKS`, `replaceOldSkillLinks`, "Use new location": all say what the user was told ("old leftover link", "old and new location"). "Hold" stays the registry's word; a run "uses" a link in the new class because Codex may use one without a hold.

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | Reason | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | "A run has this link" | registry `holders` (materializer:93); `uses` | Separate owners | The registry decides when a link is *removed at release* and must not count a Codex-discovered copy (`reconcileResolved` returns `absent`; an existing test keeps such a link). `uses` decides what may not be *taken away*, so it says what a settled run really reads: that copy, and an old link an `ALL_INSTALLED` start was left with (`descriptorForOutcome`, `skipped-workspace-owned`). A change to release rules touches only the first, a change to the cleanup only the second | SR-010: `settle`; before, `uses` held only what was asked for |
| 1 | Collision text | `WorkspaceSkillLinks`, `explain` | Separate owners | The first is the diagnosis for logs and for cases nobody can settle; the second the user's sentence for the two he can | none |
| 1 | Folder name of a skill | materializer `sanitizeDirectorySegment`; the cleanup needs it | One owner | Same rule | Moved to `workspace-skill-links.ts` |
| 1 | Link folder per runtime | the four profiles; the cleanup | One owner each | The cleanup imports the profiles; DeepSeek's becomes an exported constant | no second list of names |
| 1 | "Is a collision" | message-prefix comparison (materializer:251) | One owner | | `instanceof WorkspaceSkillCollisionError` |
| 2 | "A relative link is the project's own" | `SharedWorkspaceSkillEntry.publish` (`:89`); `found` of the collision error | Separate owners | The first decides to leave such a link to the *same* skill in place in a share; the second that a link to *another* skill is never offered | none |
| 2 | Re-check | | Nothing new | | |

## Boundaries And Dependency Rules

| From | To | Used by | |
| --- | --- | --- | --- |
| `run-workspace-skills.ts` | `old-workspace-skill-links.ts` | DS-002, 003 | Allowed |
| `old-workspace-skill-links.ts` | `workspace-skill-links.ts` (error type) | DS-003 | Allowed |
| `package-skill-links.ts` | the four runtimes' profiles, `old-workspace-skill-links.ts`, `SkillService`, `WorkspaceManager`, `file-shares` | DS-001 | Allowed |
| `agent-packages/services/agent-package-service.ts` | `agent-execution/backends/package-skill-links.ts` | DS-001 | Allowed. Between files it makes no cycle. Between modules it lies inside the existing cyclic group of 82, which already holds both (`agent-execution` reaches `agent-packages` through `agent-tools` and `evaluation-instances`), and does not grow it |
| `api/graphql/types/old-skill-links.ts` | `old-workspace-skill-links.ts` | DS-004 | Allowed |
| `old-workspace-skill-links.ts` | materializer, `agent-packages`, GraphQL | - | Forbidden |
| `AgentPackageService` | `OldWorkspaceSkillLinks`, a profile or a workspace folder directly | - | Forbidden: through `removePackageSkillLinks` |
| materializer | `OldWorkspaceSkillLinks` | - | Forbidden: it stays the only maker and releaser |

- `RunWorkspaceSkills` gets `oldLinks` as a **required** constructor value; its three creators (Claude and Codex bootstrappers, ACP factory) pass it on. `AgentPackageService` gets the cleanup as a constructor dependency with the real one as default, like its others.
- Process singleton: `getOldWorkspaceSkillLinks()`, beside the materializers' own getters. It must be one per process, because the four runtimes, the package service and the API share it. It is made on first use, needs nothing, so it can't be missing or used too early, and hides no cycle.
- Shared contract: the code `OLD_SKILL_LINKS`, owned by `OldSkillLinksError`, listed in `AgentRunCommandErrorCode` and, as the wire's other side, in the web's `agentCommandTypes.ts`.

## Interface Boundary Mapping

| Interface | Subject | Identity |
| --- | --- | --- |
| `begin(run: {runId, agentName}, links)`, `settle(runId)`, `end(runId)` | a run's uses; `begin` adds to what the run already has (one record per entry) and drops its old offer | run id |
| `explain(runId, error): unknown` | one failed acquisition | run id |
| `replace(runId): number` | one offer | run id |
| `removeUnused(links: {entry, source}[]): number` | links by exact form | entry path + source path |
| `materializer.linkPath(workingDirectory, skillName)` | today's private `buildMaterializedRootPath`, made public under this name | folder + skill name |

All singular, identities explicit, ambiguity risk low. None only forwards.

## Final File Responsibility And Change Inventory

| Path | Change | Content |
| --- | --- | --- |
| `agent-execution/backends/shared/old-workspace-skill-links.ts` | Add | The owner above, `OldSkillLinksError`, `SkillLinkInUseError`, `getOldWorkspaceSkillLinks()` (about 170 lines) |
| `agent-execution/backends/package-skill-links.ts` | Add | `removePackageSkillLinks(packageRoot)` |
| `agent-execution/backends/shared/workspace-skill-links.ts` | Modify | Typed collision error. `replaceOwnedLinkSync`'s two "workspace-owned" refusals use `pathStateCollisionError` with the real state, so a file is not reported as a source and `held` is true only for the registry's refusals. `workspaceSkillFolderName` |
| `agent-execution/backends/shared/workspace-skill-materializer.ts` | Modify | `linkPath` public, `instanceof` instead of the text, folder-name function moved out. Net fewer lines |
| `agent-execution/backends/shared/shared-workspace-skill-entry.ts` | Modify | `publish`'s collision passes on the link's own text (`found.text`) with its target, so a relative link is known as one there too. `point` stays as it is |
| `agent-execution/backends/shared/run-workspace-skills.ts` | Modify | `acquire({…, agentName})`: `begin`; then `settle`, or on failure `end` and `explain`; `addOne`: `begin`, and `settle` in every outcome; `release`: `end` after the links are released |
| `agent-execution/backends/claude/backend/claude-session-bootstrapper.ts`, `codex/backend/codex-thread-bootstrapper.ts`, `acp/backend/acp-agent-run-backend-factory.ts` | Modify | Pass `oldLinks` and `agentName: definition.name` |
| `agent-execution/backends/deepseek-harness/deepseek-harness-agent-run-backend-factory.ts` | Modify | Its profile becomes an exported constant |
| `agent-packages/services/agent-package-service.ts` | Modify | The step in `removePackage` |
| `skills/services/skill-service.ts` | Modify | `listPackageSkills(root)` |
| `agent-execution/services/agent-run-command-types.ts`, `agent-run-command-coordinator.ts` | Modify | The new code; `OldSkillLinksError` answers it instead of `ACTIVATION_FAILED` |
| `api/graphql/types/old-skill-links.ts`, `api/graphql/schema.ts` | Add / Modify | The mutation |
| `autobyteus-web/components/conversation/segments/OldSkillLinksAction.vue` | Add | Button, in progress, done line, error line |
| `autobyteus-web/components/conversation/segments/ErrorSegment.vue`, `AIMessage.vue` | Modify | For `OLD_SKILL_LINKS`: its title, the text with its line breaks and long paths wrapped, the action when `canContinueFailedTurn(runId)`. `AIMessage` passes `runId`. Other errors look as today |
| `autobyteus-web/graphql/mutations/agentMutations.ts`, `generated/graphql.ts`, `services/agentStreaming/protocol/agentCommandTypes.ts`, `localization/messages/{en,zh-CN}/chat.ts` | Modify | Mutation, generated types, code, texts |
| `docs/modules/skills.md` (Codex and Claude; collision policy), `docs/modules/agent_packages.md` (removal), `autobyteus-web/docs/settings.md` or the chat's doc (the card) | Modify | The three behaviors |
| `agent-execution/providers/agent-provider-factory-builder.ts`, `grok/…`, `codex/codex-workspace-skill-request-planner.ts`, `agent-collaboration/…/configured-agent-execution-*.ts` | Keep | On the spines, unchanged |
| Tests | Add / Modify | In the groups `skills` and agent packages of `TEST-CATALOG.md`. Start from `evidence/`; `tests/fixtures/run-workspace-skills-fixtures.ts` gets the new required members |

Folders follow the existing layout. Applied patterns: none.

## Removal / Decommission Plan

| Item | Why | Replaced by |
| --- | --- | --- |
| `startsWith("Workspace skill path collision")` in the materializer | A decision by text | the error's type |
| `"workspace-owned entry"` passed as a source path | Not a source | the real path state |

Legacy or compatibility mechanisms kept: `None`. Backward-compatibility log: a saved link record with a reader for older links was considered and rejected (DEC-005); N/A otherwise.

## Concrete Example: old and new location

`found = <home>/work/autobyteus-agents/agents/x/skills/a`, `requested = <data>/github/owner__autobyteus-agents/agents/x/skills/a`: common ending `agents/x/skills/a`; old `<home>/work/autobyteus-agents`, new `<data>/github/owner__autobyteus-agents`. A sibling `<home>/work/autobyteus-agents/agents/y/skills/b` joins when `<data>/github/owner__autobyteus-agents/agents/y/skills/b/SKILL.md` exists. Compare whole path parts, and leave at least one named folder in each location (the trial's `- 2`).

## Change / Refactor Sequence

1. Typed collision error, folder-name function, `linkPath`; existing tests green. 2. `OldWorkspaceSkillLinks` and `RunWorkspaceSkills`. 3. Cleanup on removal. 4. Code, mutation, card, texts, generated types. 5. Docs.

## Key Tradeoffs And Risks

- Exact form instead of a record: reaches every old link, costs the theoretical hand-made twin (DEC-005).
- Body of the card in English, like every start error today; title, button and result lines are translated.
- An offer for a run that is never started again stays in memory until AutoByteus ends: a few paths per refused run. Accepted.
- An agent that used a leftover link without a hold when its package was removed (Codex found it itself, or `ALL_INSTALLED`) leaves it behind when it stops (E6). The next start asks (UC-003). Accepted.
- In a folder open under both its real and its shared path, an agent using the old copy through the other path is not named; the text says "a running agent". Not reachable in ordinary use (review, MP-003).
- Link checks use synchronous calls on purpose: nothing of this process comes between check and removal.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001, and its refusals | Pass: `removeUnused` per link; used links by `uses`; shares skipped; failure logged, removal goes on. If deleting GitHub files then fails and the package comes back, its links are made again at the next start |
| UC-002, both ways | Pass: nothing in the way; GitHub's own removal leaves dead links only where the cleanup did not reach, replaced as today |
| UC-003: single agent, member, started by a user, a teammate or a restart | Pass: the card belongs to the run's conversation (E4, E5). Fixed during the walk: the single agent's answer needed the code |
| UC-003 refusals | Pass (contract validation). Fixed (AR-001): the blocked link itself must be absolute too; a project's own relative link gets today's refusal |
| UC-004: held, found by Codex itself, or left to an `ALL_INSTALLED` agent; several agents; released meanwhile | Pass: names from `uses`. Fixed (AR-002): a settled run counts with the link that stands there, not with the one it asked for. Two starts refused by the same old link are not settled and ask for the new source, so they don't name each other |
| Mid-run add: linked, skipped, refused, nothing there | Pass: `settle` after each |
| UC-005 | Pass: the text's last line |
| The start behind Continue or Switch model on a failed turn's card (`continueFailedTurnOf`) | Pass as text: the card's refusal line shows the reason, which says what to do; the next message's own refusal brings the button. Implementation checks that the reason is not cut |
| UC-006: shared folder, managed source, `ALL_INSTALLED` | Pass: `prefer_workspace` raises nothing, so its own start is never refused or offered anything; once it runs it is a user like any other (UC-004), and neither the button nor a removal takes its link. A share's relative link is known as relative |
| Graph, inventory, removals | Pass |

## Guidance For Implementation

- Reproduction to start from: `evidence/reproduction.test.ts` (command in its first lines). `git apply evidence/trial.patch` shows the shape and brings 12 target tests (also the two cases of `evidence/architecture-review-probe.test.ts`, turned around); make `oldLinks` and `agentName` required, and write the texts from the contract above.
- Order inside `acquire`: `begin`, the materializer, `settle`, with nothing awaited between the last two.
- `end` also on a failed acquisition; a failed `release` keeps the run listed until the retry succeeds.
- Never test on the user's packages, links or server. This repository is public: no home paths in committed files, logs and screenshots included.
