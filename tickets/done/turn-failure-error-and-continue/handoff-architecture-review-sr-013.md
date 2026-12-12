# Handoff: Architecture Design Complete (SR-013, answers to CRR-003 CR-007)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`; then implementation, a targeted code review of CR-006 and CR-007, and an API/E2E rerun.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`. Product source tested: `ab42c4f080`. API/E2E tests: `7b60c7b3c4` (they must pass unedited). Code review documents: `6093377cbf`.
- Reviewed basis: ARCH-REV-009 Pass on SR-012. The failure-origin review CRR-003 of API-REV-001 found CR-007 (High, Design Impact, this round) and CR-006 (High, Local Fix, carried in the same implementation round).
- Where: design-spec.md, section "SR-013 revision"; solution-revision-record.md SR-013; `docs/design-cases.md` Case 47.

## CR-007

- Verified. The run tree holds only the Org run in the run-status feed. A live Org's feed reports its units' agents; a stopped Org's feed lists none, because `partsOf` returns none for `agent_org`. The design's carrier row named where the flag is computed (`org-view-composition.ts`), not where the rows read it.
- Decision: the feed's offline enumeration of an Org comes from the Org's own tree. The new `RunOwnAgentsReader.orgUnitAgentsOf` lists the same ids the rows show and the live feed reports, with each unit's memory directories.
- The delegation census (`partsOf`, "an Org container hosts no agent") is unchanged, so each unit agent keeps one owner for delegation. The web does not change.

## CR-006

The Org handler restores the target's unit root through the container before `continueTurn`, as a typed message does. An Org handler test with real `LiveAgentRoots` is added.
