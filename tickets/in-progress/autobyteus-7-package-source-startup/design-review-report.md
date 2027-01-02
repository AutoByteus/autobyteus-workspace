# Design Review Report — autobyteus-7

**ARCH-REV-002: Pass, 9.9/10.** AR-001 and AR-002 are resolved and checked against the code. Two `Low` wording points go along (AR-003, AR-006).

## Review Round Meta

- Reviewed: `design-spec.md` (SR-010), `requirements-doc.md` (R3, cases spelled out in SR-010), `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/` at 93e5487629; base 6db0e7a26c, still the head of `origin/personal`.
- Supplements: `reproduction.test.ts`, `trial.patch` (12 tests), `old-skill-links-probe.mjs` with its output, `architecture-review-probe.test.ts` (round 1; it asserts the first trial's wrong result, so it fails on the corrected one: never add it to the suite).
- Revision record: `architecture-review-revision-record.md`. Round 2; trigger: SR-010. Prior round: ARCH-REV-001 (Fail).
- Evidence of this round: the trial applied to the base in a scratch copy and run with `tests/unit/agent-execution/backends/shared` and `tests/unit/skills`: 181 tests pass, 169 without it. Both probe cases now end right. An extra probe in a shared folder: a relative link gives `found: null`, an absolute one its target. Eight test files could not load there, with and without the trial (`@autobyteus/application-sdk-contracts` was not built), so they say nothing; `tests/unit/skills/github/runtime-generation.test.ts` is one of them (see Residual Risks).
- Not run: a provider agent and the built app. Checks not touched by SR-010 are carried from ARCH-REV-001.
- Paths are under `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.

## Routing Classification Review

Medium / High, confirmed: a new mutation and a new removal step delete links in the user's folders beside running agents. Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. The approval, guardrail and preserved behavior are clear; no ambiguity remains. Every blocking finding cites an approved requirement: `Yes`.
- Use cases missing from the design: none. UC-003 and UC-004 now include a project's relative link and an `ALL_INSTALLED` agent; both follow from REQ-004 to REQ-006, so the approval stands.
- Cited statements opened: all hold, except half a sentence about `held` (AR-003).

| UC | Status | Alignment | Evidence | Spines and outcome | Review | Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass (DS-002 to DS-004) | Confirmed | - |
| UC-004 | Changed | Pass | Pass | Pass (DS-002, DS-003) | Confirmed | - |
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
| Saved workspaces | Pass | Reuses `listRegisteredWorkspaceRootPaths` and `getTempWorkspaceDir`; no new method |

## Ownership Overlap

| Item | Design's verdict | Holds? | Reason |
| --- | --- | --- | --- |
| Registry `holders` and `uses` | Separate owners | Pass | `reconcileResolved` returns `absent` for a discovered copy, so the registry cannot know that user; counting it there would remove the link at release. A new release rule touches only the registry, a new cleanup rule only `uses` |
| What `uses` holds | Asked for until `settle`, then whatever link stands there | Pass | It is what the agent's program reads. The materializer cannot say it: it returns no descriptor both for a discovered copy and for a skipped one |
| "A relative link is the project's own" | Separate owners | Pass | `publish` leaves a relative link to the same skill in a share; `found` keeps one to another skill out of an offer. Each rule can change alone |
| Collision text; folder name; link folders; "is a collision" | as written | Pass | The mapping follows each verdict |
| Ownership by exact form (DEC-005) | One rule, `removeUnused` | Pass | `Skill.rootPath` is `path.resolve(...)` (`skills/loader.ts:21`), the materializer writes the same text, and the scan reads the same folders as the catalog. Removal compares that text only |

## Dependency Graph

Parser over `src/**/*.ts`, type-only and dynamic imports included, at 6db0e7a26c: 82 top-level modules already form one cyclic group, `agent-packages`, `agent-execution`, `skills` and `workspaces` among them. With the planned edges, `config/app-config-provider.ts` included, the group has the same 82 members. No file-level cycle is new: `package-skill-links.ts` reaches nothing in `agent-packages`.

The planned graph is explicit: `Pass`, with two edges missing in its table (AR-006, `Low`). Required `oldLinks`, and the cleanup as a constructor dependency with the real default like its neighbours: `Pass`.

| Common break | Added or extended? | Evidence | Verdict |
| --- | --- | --- | --- |
| Cycle between modules | No | The one new module edge, `agent-packages` to `agent-execution`, lies inside the existing group and follows DS-001 | Pass |
| Edge back against a spine | No | | Pass |
| Lower module depending on a feature | No | | Pass |
| Boundary bypass | No | | Pass |
| Hidden dependency: `getOldWorkspaceSkillLinks()` | Yes, recorded | Made on first use with no inputs, so it can't be early or missing. The package service, the four runtimes and the API must share it, as with the materializers' getters | Pass — deviation recorded, reason holds |
| Unused or missing edge | No | | Pass |

Claims about imports: `Pass`; the cycle statement is now right for files and for modules.

## Interfaces, Shared Structures, Files, Removal

- Interfaces: `begin`/`settle`/`end`, `explain`, `replace`, `removeUnused`, `linkPath`, the mutation: one subject and an explicit identity each. Empty indirection: none. `Pass`.
- Shared structures: `WorkspaceSkillCollisionError` has one meaning per field. Derived consumers listed. Vocabulary: `Pass`.
- Allocation, file responsibility, placement: `Pass`. The split between `shared/old-workspace-skill-links.ts` (rules) and `package-skill-links.ts` (where to look) is right.
- Removal and legacy: `Pass`. The message comparison and the false source path go; no compatibility path.
- Change sequence and examples: `Pass`.

## Order In `acquire` And `removePackage` (asked for)

- `acquire`: `begin`, materializer, `settle`; on failure `end` and `explain`. Right: a removal never takes a link being made, and refused starts of one team ask for the new source and are never settled, so they do not name each other.
- `addOne`: `begin`, then `settle` in every outcome. Right: what stands there is what the running agent reads.
- `release`: links first, then `end`. Right, a failed release keeps the run listed.
- `removePackage`: cleanup after the reload and before the GitHub files go. Right: no new start can ask for the package, and its skills are still readable. A start already under way keeps its link through `begin`.

## Design Walk

`Pass`. Walked again after SR-010: a relative link (ordinary and shared folder); an `ALL_INSTALLED` agent named, kept by the button and by a package removal, and gone from the list after it stops; an agent that began to use an offered link; three members refused at once; a mid-run add linked, skipped, refused and with nothing there; a release during an add. Carried from ARCH-REV-001: both ways of the move, restart, pressed twice, changed link, managed source, Continue.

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

- `Not Reachable` in ordinary use: two addresses of one folder, and the move in between. It drives no machinery: the edit built on it is gone, and the design names it as a limit.

## Unresolved Gaps

None.

## Findings

Resolved: AR-001, AR-002, AR-004, AR-005 (evidence in the revision record).

### AR-003 — One half sentence about `held` is still not right

- Design Impact, `Low`, category 1; wording only. Scope: Within Approved Scope; changes approved behavior: No.
- The inventory says for `workspace-skill-links.ts` that `held` is true only for the registry's refusals. `point` stays as it is and uses `sourceCollisionError` too, so its two refusals also carry `held: true`. That result is right for the second one (another entry holds the link) and the first needs a broken links folder, so nothing is built differently.
- Update: in passing, "the registry's and `point`'s refusals".

### AR-006 — Two edges are missing in the dependency table

- Design Impact, `Low`, category 6; wording only. Scope: Within Approved Scope; changes approved behavior: No.
- `package-skill-links.ts` also imports `config/app-config-provider.ts` (the temporary workspace's folder, named under Off-Spine Concerns) and `workspace-skill-links.ts` (`workspaceSkillFolderName`, named in the inventory). Both are fine and close no cycle.
- Update: in passing, add them to the row, so that the code review finds them allowed.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-003 |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 9.5 | AR-006 |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 10 | |

Categories 2, 3, 4, 7, 8, 9 and 10 are carried from ARCH-REV-001; what SR-010 changed in them was read again.

## Classification And Recipient

None. Implementation Engineer; the Solution Designer is informed.

## Residual Risks

- A configured skill that the new package no longer has, with its old link still alive, is refused with today's text (no known source). It follows the design and UC-003, which needs a new location; UC-001 removes its usual cause.
- A package that moved a skill to another folder gives a shorter common ending, so he is asked more than once. Accepted by DEC-004's wording.
- The eight test files that did not load here, above all `runtime-generation.test.ts` (managed sources, `replaceOwnedLinkSync`), and the live `workspace-skill-links-live.e2e.test.ts` belong to AC-009. The trial's 119 tests do not include them.
- An `ALL_INSTALLED` agent keeps its old copy until it is stopped; then the next start asks. Two steps for the user, as approved.
- Not run: a real provider and the built app. AC-002, AC-004 and AC-007 ask API/E2E for them.

## Latest Authoritative Result

- Decision: `Pass` (ARCH-REV-002). Material-premise gate: `Pass`.
- Score: 9.9/10. Below 10: category 1 = 9.5 (AR-003), 6 = 9.5 (AR-006).
