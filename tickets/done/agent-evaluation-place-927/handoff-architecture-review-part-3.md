# Handoff: Architecture Review, part 3 of autobyteus-927, round 2

- **Result:** `Architecture Design Complete`. Task size `Large`, architectural risk `High` (a new stored file, new API fields, and a refactor of the path on which every New chat starts)
- **Package:** `agent-evaluation-place-927`, SR-086, 2026-12-31. Answers ARCH-REV-007
- **From:** Solution Designer. **Route:** `/architecture_reviewer` (Large, High)
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, not pushed, with `origin/personal` merged on 2026-12-31. Base and finalization target: `origin/personal`
- **Ticket folder:** `tickets/in-progress/agent-evaluation-place-927/` in that worktree

## What Changed Since Round 1

All five findings are accepted. The decisions, the data contract and the requirements are unchanged.

| Finding | Answer | Where in `design-spec-part-3.md` |
| --- | --- | --- |
| AR-019 | `fetchRunHistoryTree` and `fetchWorkspaceHistoryForStore` call `agentBuilderRunsStore.noteListed(rows)` before the lists are rebuilt; both queries ask for the flag; the store imports no other store | Narratives "Listing", DS-103, Ownership Map, dependencies, File Mapping, walk |
| AR-020 | `agentBuilderPageStore`: one value, one writer (the page), no imports of other stores | "Right side", Ownership Map, dependencies |
| AR-021 | Every editing rule takes its draft; `createRunDraftEditing({ isKept })`; `chatLaunchService` sets the marks through `markDraftStarting` and `clearDraftStarting`; `chatDraftProjectChoice.ts` and the other importers are mapped; the missing test comes first | "Start", "Editing a draft", Interfaces, File Mapping, Guidance 2 |
| AR-022 | Both hosts compose it; row and reason corrected | walk, last row; Interfaces |
| AR-023 | Limit 2 and the wrong use of E-66 are gone | Limits, E-66 |

One point differs from your wording: the two marks leave `chatDraftStore`, since only the launch sets them. The tests at `chatDraftStore.spec.ts:474` and `:486`, and those in `ChatDraftRows.spec.ts`, therefore call the functions instead of the store; what they expect stays.
Also new: an empty list of Org runs for the page, the Team node's "title is stored", the demo server's rows, design case 102.

## What It Is

The user asked for a place in the app where people create, evaluate and improve agents by talking to one ready-made agent. Parts 1 (the two test tools) and 2 (the builder's skill) are delivered. Part 3 is the page **Agent Builder**:
New chat's page with another title, all agents and teams at the right to drag into the field, and its conversations below its menu item.

The page adds one stored fact: which conversations were started on it. The rest is the app's own code, used by a second page.

## Read

1. `design-spec-part-3.md`: the design under review
2. `requirements-doc.md`: UC-001 to UC-016, the requirements and AC of part 3, DEC-048 to DEC-064
3. The approved UI spec: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/evaluations-927/ui-ux-spec.md`, with 59 pictures beside it. The reference runs from that repository (`ui-reference-runbook.md`)
4. `investigation-notes.md`: E-59 to E-70. `evidence/part-3/contract-probe.test.ts.txt`: the probe, to be put under the server's tests to run. `evidence/part-3/planned-imports-2.sh`: your import check, with the corrected plan

`design-spec.md` is part 1: built, delivered, not under review.

## Approval

Requirements and UI spec: the user, 2026-12-31, DEC-064: "if it's consistent then I think we can start to work on it right? … after implementing it so we can release a new beta version". The consistency was checked in SR-084. The user did not ask to approve the technical design; he is told about the data contract.

## Look Closely At

- Is every reader of the run lists in "Who Reads The Lists", with the right verdict?
- Two projections instead of one with filters
- What comes out of `chatDraftStore`, `ChatNewSurface` and `chatLaunchService`, and whether New chat stays as it is
- The ways back: a failed start, an undelivered first message, a refused stop or delete
- The unbound port: reading says "no", recording throws

## Not Tried

No code of the design exists. Tried: the data contract against the real history services (3 of 3), and the corrected imports with stub files (no new folder pair, no web file joins a circle). The cost of the second projection is not measured. No other test was run.

## Open Risks

The builder's own skill is written for Git repositories (DEC-048, FU-011); AC-002, AC-005 and AC-018 show with the finished page whether that holds for a person without Git. No Task blocks this one.

## Expected Next

Review. After a pass: implementation, source review, API/E2E, delivery, and a **new beta release** (the user, DEC-064; not stable). Findings come back to the Solution Designer.
