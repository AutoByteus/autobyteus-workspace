# Design Review Report — autobyteus-7

**ARCH-REV-001: Fail (Design Impact), 9.4/10.** The shape holds. Two rules of the new owner `OldWorkspaceSkillLinks` take away
links the approved requirements protect (AR-001, AR-002). Both are small changes to that one class. Three `Low` points of wording.

## Review Round Meta

- Reviewed: `design-spec.md` (SR-009), `requirements-doc.md` (R3, SR-008), `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/` at 50f6ad668d; base 6db0e7a26c.
- Supplements: `reproduction.test.ts`, `trial.patch`, `old-skill-links-probe.mjs` with its output.
- Revision record: `architecture-review-revision-record.md`. Round 1; trigger: Architecture Design Complete. Prior round: none.
- Current-state evidence: cited code read at the base; the import graph built with the TypeScript parser; the trial's 7 tests and 2 new ones run in a scratch copy (`evidence/architecture-review-probe.test.ts`). No provider agent and no built app were run.
- Paths are under `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.

## Routing Classification Review

Medium / High, confirmed: a new mutation and a new removal step delete links in the user's folders beside running agents. Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. The approval, guardrail and preserved behavior are clear; no ambiguity remains. Every blocking finding cites an approved requirement: `Yes`.
- Use cases missing from the design: none as a row. One meeting of two listed ones is missing: UC-003/UC-004 beside an `ALL_INSTALLED` agent of UC-006 (AR-002).
- Cited statements opened: all hold, except the one about `point` (AR-003) and the reach of "no cycle" (AR-005).

| UC | Status | Alignment | Evidence | Spines and outcome | Review | Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-003 | Changed | Fail | Pass | Fail: offers a link REQ-006 protects; misses a user | Needs Correction | AR-001, AR-002 |
| UC-004 | Changed | Fail | Pass | Fail for an `ALL_INSTALLED` agent | Needs Correction | AR-002 |
| UC-005 | Changed | Pass | Pass | Pass (DS-003) | Confirmed | - |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | - |

**Supplements:** all `Pass`: purpose, link, status and agreement are clear. The trial says what it is not.

**Task Design Health:** `Pass`. Bug fix, Missing Invariant, no larger refactor: supported by E1 and by the materializer losing lines.

## Data Contract And Persisted Data

| Message | Fields | Identity, lifecycle | Walked, with example | Checked | Layers follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Refusal with `code` `OLD_SKILL_LINKS` | Pass | Pass | Pass | Pass: a member's own `code` reaches the card (`configured-agent-execution-handle.ts:409`, adapter `:86`); the single agent's answer needs the planned change (`agent-run-command-coordinator.ts:117`) | Pass | Pass |
| `replaceOldSkillLinks(agentRunId)` | Pass | Pass: the client sends no path; an offer lives until the run's next start | Pass | Pass | Pass | Pass |

Persisted data: `Not Affected`, `Pass`.

## Spine Inventory

DS-001 to DS-004: `Pass` in every column. Each is in call order with one owner per node; DS-003 is attached at `RunWorkspaceSkills.acquire`.

## Boundary Encapsulation

`Pass` for `OldWorkspaceSkillLinks`, `RunWorkspaceSkills`, `removePackageSkillLinks` and `AgentPackageService`. The package service sees one function and no link, profile or folder.

## Existing Capability / Subsystem Reuse

| Need | Verdict | Notes |
| --- | --- | --- |
| Who uses a link; structured failure; may this view act; mark of ownership | Pass | Own search for holders found only the registry and `SharedWorkspaceSkillEntry.held` |
| Saved workspaces | Pass, `Low` | `WorkspaceManager.listRegisteredWorkspaceRootPaths` (`:236`) already lists them; the design does not name it (AR-004) |

## Ownership Overlap

| Item | Design's verdict | Holds? | Reason |
| --- | --- | --- | --- |
| Registry `holders` and `uses` | Separate owners | Pass | `reconcileResolved` returns `absent` for a discovered copy, so the registry cannot know that user; counting it there would remove the link at release. A new release rule touches only the registry, a new cleanup rule only `uses` |
| What `uses` holds | "which entries and sources this run uses" | **Fail** | It holds what the run asked for. For a start that left an old link in place the two differ (AR-002) |
| Collision text; folder name; link folders; "is a collision" | as written | Pass | The mapping follows each verdict |
| Ownership by exact form (DEC-005) | One rule, `removeUnused` | Pass | `Skill.rootPath` is `path.resolve(...)` (`skills/loader.ts:21`), the materializer writes the same text, and the scan reads the same folders as the catalog. Removal compares that text only |

## Dependency Graph

Parser over `src/**/*.ts`, type-only and dynamic imports included, at 6db0e7a26c: 82 top-level modules already form one cyclic group, `agent-packages`, `agent-execution`, `skills` and `workspaces` among them. With the planned edges the group has the same 82 members. No file-level cycle is new: `package-skill-links.ts` reaches nothing in `agent-packages`.

The planned graph is explicit: `Pass`. Required `oldLinks`, and the cleanup as a constructor dependency with the real default like its neighbours: `Pass`.

| Common break | Added or extended? | Evidence | Verdict |
| --- | --- | --- | --- |
| Cycle between modules | No | The one new module edge, `agent-packages` to `agent-execution`, lies inside the existing group and follows DS-001 | Pass |
| Edge back against a spine | No | | Pass |
| Lower module depending on a feature | No | | Pass |
| Boundary bypass | No | | Pass |
| Hidden dependency: `getOldWorkspaceSkillLinks()` | Yes, recorded | Made on first use with no inputs, so it can't be early or missing. The package service, the four runtimes and the API must share it, as with the materializers' getters | Pass — deviation recorded, reason holds |
| Unused or missing edge | No | | Pass |

Claims about imports: "nothing under … imports `agent-packages`" is true for direct imports; "so no cycle" is true for files only (AR-005, `Low`).

## Interfaces, Shared Structures, Files, Removal

- Interfaces: `begin`/`end`, `explain`, `replace`, `removeUnused`, `linkPath`, the mutation: one subject and an explicit identity each. Empty indirection: none. `Pass`.
- Shared structures: `WorkspaceSkillCollisionError` has one meaning per field. Derived consumers listed. Vocabulary: `Pass`.
- Allocation, file responsibility, placement: `Pass`. The split between `shared/old-workspace-skill-links.ts` (rules) and `package-skill-links.ts` (where to look) is right.
- Removal and legacy: `Pass`. The message comparison and the false source path go; no compatibility path.
- Change sequence and examples: `Pass`.

## Order In `acquire` And `removePackage` (asked for)

- `acquire`: `begin`, materializer, then `explain` and `end` on failure. Right: a removal never takes a link being made, and two refused starts do not name each other, because their source is the new one. Keep this when fixing AR-002.
- `release`: links first, then `end`. Right, a failed release keeps the run listed.
- `removePackage`: cleanup after the reload and before the GitHub files go. Right: no new start can ask for the package, and its skills are still readable. A start already under way keeps its link through `begin`.

## Design Walk

`Fail`: AR-001 and AR-002. Every other walk passes: both ways of the move, several members refused at once (one click settles them, the others answer 0), restart, pressed twice, changed link, shared folder, managed source, Continue.

## Material Premise Validation

### MP-001 — a project's own relative skill link stands where a package skill goes

- Requirement: REQ-006; UC-003. Basis: `User`.
- Trigger: a project keeps its skills in the repository and links them into the tool's folder by a relative link, so that it works in every clone. The user starts a package agent there that has a skill of the same name.
- Support: the product already names and protects this link: `shared-workspace-skill-entry.ts:89` ("A relative link is the project's own") and its test "leaves the project's own relative one". REQ-006 lists it.
- Path: `acquire` → `reconcileResolved` → `live-different-symlink` → collision → `explain`. Consequence: below. `Reachable`.

### MP-002 — an `ALL_INSTALLED` agent works through a leftover link while another agent is started

- Requirement: REQ-004, REQ-005; UC-003, UC-004. Basis: `User`.
- Trigger: the leftovers of E3 and a package already replaced. The user has a Daily Assistant open in the workspace (built in, `skillScope: ALL_INSTALLED`) and starts a team there. He moved the package for the team; the assistant is his daily one. No coincidence.
- Path: assistant's `acquire` with `prefer_workspace` → the old link stays (`skipped-workspace-owned`) → the run works → the team member is refused → `explain` → the button. `Reachable`.

### MP-003 — one shared folder open under its real and its shared path, with the old and the new copy at once

- `Not Reachable` in ordinary use: two addresses of one folder, and the move in between. It drives no machinery; see AR-003 for the edit built on it.

## Unresolved Gaps

None.

## Findings

### AR-001 — A project's own relative link is offered as an old link, and the button deletes it

- Design Impact, `High`, category 11. Protects REQ-006 ("relative links … are never changed by this work") and UC-003. Within Approved Scope; changes approved behavior: No.
- Problem: DS-003 makes *old links* of every unused link that leads to another existing folder. Only a file or folder, an unknown source and the same source come back unchanged. The sibling rule needs the old location's absolute text, but the blocked link itself is always in the offer. So the card calls the project's own skill folder "an old location", and **Use new location** deletes a link that may be committed in the user's repository.
- Evidence: MP-001; the first test of `evidence/architecture-review-probe.test.ts`: code `OLD_SKILL_LINKS`, `replace` removes 1, the link is gone.
- Required update: say that only a link with an absolute target, the only kind AutoByteus makes, can be an old link. For a relative one `explain` returns today's refusal and makes no offer. The collision error must then carry what this rule needs, since `found` is the resolved path. Add the case to the tests of AC-006.
- Proportionate: one condition in the owner that already decides this.
- Recipient: Solution Designer.

### AR-002 — `uses` does not know an agent that works through the old link it was left with

- Design Impact, `High`, category 5. Protects REQ-004 ("if an agent uses one of them, nothing is removed and that agent is named") and REQ-005, approval 2. Within Approved Scope; changes approved behavior: No.
- Problem: `begin` records what a run asked for. An `ALL_INSTALLED` start leaves an old link in place and works with the old copy, but is listed with the new source, so "another listed run uses that entry from that source" does not match. The user gets the question instead of the agent's name, and the button takes the skills away from the running agent. They stay missing until the next start makes the links again, and then it has other content under the same path.
- That the agent uses the old copy silently is out of scope and stays. That this ticket's new button removes the link under it is not.
- Evidence: MP-002; the second test of the probe file: the running agent reads the old copy, the refusal names nobody, `replace` removes its link.
- Required update: `uses` states what a started run really works with. `RunWorkspaceSkills` reports it, in this order: what it asked for before the materializer, as now; once the acquisition is done, where the entries it was left with really lead; `end` at release. The materializer stays unaware of `uses`. Say what stays listed after a mid-run add that failed or was skipped: the same rule answers it. Correct the overlap row and the UC-006 walk, and add the case to AC-006 and AC-007.
- Keep: a start that is still being made must not count as a user of the old link, or two members of one team would name each other.
- Proportionate: the same list with true content; no new owner or state.
- Recipient: Solution Designer.

### AR-003 — The change to `point` does not do what the design says

- Design Impact, `Low`, category 1. Design wording for `shared-workspace-skill-entry.ts`.
- `point` refuses only for a hold of **another** entry (`other !== entry`, `:161`). Naming "the workspace's entry" names the refused one, so the agent using the link is not found and the text says "a running agent". Its first refusal also keeps passing "an entry that is not a link" as a source path, although `held` is said to be true only for the registry's refusals.
- Required update: drop this file from the inventory (MP-003), or name the other entry. Either is fine; correct the sentence and the UC-006 walk.

### AR-004 — The reuse check does not name the existing workspace list

- Design Impact, `Low`, category 5. `listSavedRootPaths()` is planned beside `listRegisteredWorkspaceRootPaths()` (`workspace-manager.ts:236`), which already reads the saved list.
- Required update: name it, and say that the new method is that list plus the temporary workspace, or that the cleanup asks for both.

### AR-005 — "So no cycle" is true for files, not for modules

- Design Impact, `Low`, category 6. `agent-execution` reaches `agent-packages` through `agent-tools` and `evaluation-instances`. The new edge joins an existing group and makes it no larger, so nothing has to be built differently.
- Required update: state it that way.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-003 |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 7 | AR-002, AR-004 |
| 6 | Dependency Graph | 9.5 | AR-005 |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 7 | AR-001 |

## Classification And Recipient

`Design Impact` → Solution Designer. No requirement changes, so no new approval is needed.

## Residual Risks

- A configured skill that the new package no longer has, with its old link still alive, is refused with today's text (no known source). It follows the design and UC-003, which needs a new location; UC-001 removes its usual cause.
- A package that moved a skill to another folder gives a shorter common ending, so he is asked more than once. Accepted by DEC-004's wording.
- Not run: a real provider and the built app. AC-002, AC-004 and AC-007 ask API/E2E for them.

## Latest Authoritative Result

- Decision: `Fail` (ARCH-REV-001). Material-premise gate: `Pass`; AR-003 is the one edit resting on an unreachable case, and it is `Low`.
- Score: 9.4/10. Below 10: category 5 = 7 (AR-002, AR-004), 11 = 7 (AR-001), 1 = 9.5 (AR-003), 6 = 9.5 (AR-005).
