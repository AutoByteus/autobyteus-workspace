# Handoff — autobyteus-729, SR-005: revised after ARCH-REV-001 (re-review)

- From: Solution Designer, 2026-12-15
- To: Architecture Reviewer
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop` (base `origin/personal` f16a53a1cc; nothing pushed)
- Classification: `Large` / `High` (unchanged)
- Prior round: `design-review-report.md` (ARCH-REV-001, Fail, 9.3/10)

## Each finding and where it is answered

| Finding | Verified | Change | Where |
| --- | --- | --- | --- |
| AR-001 (High) | Yes: `root-team-run-materialization-gate.ts:9-24` counts and does not serialize. The fence (`configured-agent-execution-support.ts:9-31`) is not re-entrant, and the stops and the swap do not take it. Root-lock work never waits on a fence (`team-run-persistence-coordinator.ts:34-70`) | The live Save holds the changed members' activation fences in address order, taken before the root lock. Inside them: stops, stopped re-check, one commit, `replaceSelection`. A delivery waits, then starts the member on the new launch; it is never refused | design-spec: Current-State Read; Intended Change; "Inside `TeamLaunchSave.run`"; DS-003 narrative; Concrete Examples; Change Sequence step 4 (race, deadlock and refusal units); Design Walk SR-005 rows. Investigation: A-39 corrected; A-48, A-49, A-50 |
| AR-002 | Yes (`team-run-backend.ts:15-18, 34`) | `TeamMemberControl = TeamMemberSwitchControl & Pick<RetainedAgentExecutionControl, "isStopped" \| "withActivationFence" \| "releaseRuntimeForUserStop">`, returned by `directAgentControl`. The switch keeps its subset type. The Save calls the user stop on the control itself | Dependency Rules (with the paragraph under them); file mapping: `team-run-backend.ts`, `flat-team-run-backend.ts`, `team-run.ts`, `flat-team-execution-manager.ts` |
| AR-003 | Yes | `teamScopeEditable` takes `directlyEdited`, the member's own edit and not a followed value. Save-off is owned by the stores' `canSave`, for a Save with no Team-level change. In a Team-level Save, a started member that was edited directly is listed under "Working now", with its own edit kept | DS-005 steps 5–6; DS-007; Change Sequence step 7 |
| AR-004 | Yes (`components/workspace/config/ExistingRunConfigEditor.vue:410-421`) | One Team at a time, in row order, each before its own save. The orchestrator is `ExistingRunConfigEditor.save`, with `{index,total}` passed to the stores' Save callers and `saved/cancelled/refused` returned. The title "Change all members of {{team}}? ({{index}} of {{total}})" is the Product Team's, at design repo e068727a. Cancel stops the rest, and a refusal reopens only that Team. REQ-011 is extended and AC-026 is added | DS-005 step 7; requirements REQ-011, AC-026; file mapping rows for the editor and the copy store |
| AR-005 | Yes (`git grep`: only the definition) | Removed with its tests | Removal plan; A-52 |
| AR-006 | Yes | The editor's path is corrected. Docs added: `run_history.md` :72/:192/:264, `agent_communication.md` :670, web `docs/settings.md` :1234/:1369. The one client is `agentTeamRunStore.stopTeamRunMember`. `DelegatedStopButton.vue:31` keeps a copy reference, with unchanged behaviour | File mapping; A-55 |
| AR-007 | Yes (`team-run-history-service.ts:124-128, 136-138`) | `applicationOwned` comes from `applicationRuns.ownerOfRun` | File mapping row for `team-run-history-service.ts`; A-54 |

## Residual risks from your report

- **The runtime switch's window.** Recorded as follow-up FU-729-08; this ticket does not change it.
- **"Working" includes an idle member with background work.** Stated in `agent_team_execution.md`.
- **`reloadCanonical` after a member stop.** A store unit test checks that the edits of other scopes are kept.
- **V-1.** Still verified first.

## Documents

- `requirements-doc.md` (SR-005)
- `design-spec.md` (SR-005, Ready for architecture re-review)
- `investigation-notes.md` (A-39 corrected; A-48…A-56)
- `solution-revision-record.md` (SR-005)
- `follow-ups.md` (FU-729-08)
- Product spec: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md` (e068727a)
