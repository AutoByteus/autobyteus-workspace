# IMP-B1-00 — Round B trace notes: the five Org-root journeys (677 FU-003) against the Collaboration Model

The authority is `autobyteus-server-ts/docs/design/collaboration_model.md`, and its key rule is CM-3:
- an Org is a container of independent units;
- each unit is a run of its own, bound by `containedIn`;
- "a delegation's delegating run is the unit run".

§ 3 Run Storage Shape adds that the Org file lists `rootOrg.units`/`formerUnits` by `runId`, and that unit runs live at `agents/<id>/` and `agent_teams/<id>/`. Every journey below was written while the Org was still one run.

All five failed on the branch before Round B, with the same messages as on 677's base build (`IMP-B1-01-trace-run.log`).

## Each journey

| Journey | First divergence (traced) | Judged by | Result |
| --- | --- | --- | --- |
| `project-change-feed` "Org root" | The Task root's `delegatingRun` expected `{ kind: "agent_org", runId: <org> }`; the product answers `{ kind: "agent", runId: <the /manager unit run> }` | CM-3: "a delegation's delegating run is the unit run" | The product is right: expectation changed, citing CM-3 |
| `owner-scoped-member-file-changes` "Org root" | The run-id file list of the direct agent `/manager` was expected to be `[]`; the product lists `org-manager.png` | CM-3 and § 3: an Org's direct agent is an agent run of its own (`agents/<id>/`) | The product is right. For the direct agents `/manager` and `/sibling`, the run-id surfaces answer as the Org's route does. A Team member (`/squad/lead`, a part of the Team unit run, § 2.1) still gets nothing by run id |
| `task-existing-copy-assignment` EXC-E2E-003 | Traced: `/helper` asks to give the Team copy a new Task. In a Team, a teammate is in the same run ("Only the agent that gave…"). In an Org, `/helper` is another unit run, so the product answers "`<team run>` is not one of your task agents…". Then two `delegatingRun` checks expected the Org | CM-3; § 1 "Assigner" (the delegating run of the Task's assigned entry) | The product is right: the Org's expected refusal and delegating run changed; the Team keeps its own |
| `ad-hoc-task-delegation` "Agent Org root" | Traced: "Timed out waiting for own ad-hoc Tasks deleted" after `deleteStoredAgentOrgRun`. The Org delete removes its unit runs (`result.unitRuns`) but called `deleteAdHocTasksDelegatedFrom` only for the Org run. The Tasks name the `/manager` unit run, and `adHocTaskIdsDelegatedFrom` matches exactly | CM-3 together with `docs/modules/projects.md` "Retention" (a permanently deleted run's ad-hoc Tasks go) | **A product defect**, reported to the Solution Designer and fixed as B-3 (SR-005). The journey passes unchanged |
| `collaboration-contract-stories` §5.3 | Traced: (1) `bindRun` read members from the Org file, where there are none since CM-3; (2) O0 read `rootOrg.members`; (3) then every state comparison differs, because the fixture comes from the 461 executable model, which predates CM-3 (members, an Org log and member memory inside the Org's folder) | CM-3; § 3 | (1) and (2) fixed: agents come from the composed `executionTree`, and the mounted Team from its unit `runId`. (3) Decided by the Solution Designer as B-4 (SR-005): §5.3 leaves the model; each step asserts its behavior against the product, mapped below |

## §5.3 coverage map (B-4)

The steps are still driven as the contract names them. Nothing is compared with `contract-states.json`. The S (§5.1) and U (§5.2) stories keep their model comparison.

The existing Org journeys cited below:
- **OC-01:** an Org started from a package is a container of an agent run and a Team run (`org-container-package`).
- **OC-02:** a hand-off between units is in both logs and shown once in the Org view (`org-container-package`).
- **OC-07:** a closed delegation of a Team unit member (`org-container-package`).
- **OF-01:** the Org is a container whose direct agent and Team are runs of their own (`org-follows-definition`).
- **OF-02:** a direct agent messages a Team member by Org address, and the message is in both units' logs (`org-follows-definition`).
- **OF-06:** a run a unit delegated reaches another unit's member by its Org address (`org-follows-definition`).

| Step (cases) | Behavior | Already proven by | Asserted in §5.3 (citing) |
| --- | --- | --- | --- |
| O0 (RUN-3) | The user starts the Org: a container of unit runs | OC-01, OF-01 | Units `/Teacher`, `/ceo_agent`, `/cto` (agent) and `/dev_team` (agent_team); `/ceo_agent`'s unit `runId` is its agent run (CM-3, § 3) |
| O1 (IN-5, A-2) | A unit messages another unit's standing instance by Org address; the message is logged in both units | OF-02, OC-02 (both logs, CM-9) | Delivered to `/cto` (that run's ID); the receiver sees "sender address "/ceo_agent" and sender run id …" (CM-3, CM-4) |
| O2 (IN-5, A-2) | A message to a mounted Team's address enters through its coordinator | none | Delivered to `/dev_team`, target the dev lead's run ID; the receiver header (§ 1 Entry agent, CM-4) |
| O3 (IN-6, A-3) | Inside a mounted Team, members message each other | none | Delivered to `/dev_team/qa`; the receiver sees sender address `/dev_team/dev_lead` (CM-3 "Inside one mounted Team, CM-1 applies"; CM-4) |
| O4 (IN-6, C-4) | An address that is no standing instance is not found | none | `COLLABORATION_TARGET_NOT_FOUND` with the exact guidance text (CM-4) |
| O5 (DL-3) | A unit delegates to the Org's own mounted Team: a new Team run | none | `delegated: true`, `target_kind: "team"`, a new Team run (not the unit), coordinator = the copy's lead; the Task's delegating run is the CEO's unit run `{ kind: "agent" }` (CM-2, CM-3) |
| O6 (B-5) | The copy carries the Org's handoff to an external target and reaches it | none | `get_handoff_rules` lists `/ceo_agent`; delivered to `/ceo_agent`; the receiver sees only the sender's run ID (SR-054; CM-5: a run an Org unit delegated is related to every unit) |
| O7 (B-4) | The copy reaches another Org agent by its address | OF-06 | Delivered to `/Teacher`; the receiver sees the sender's run ID (CM-5) |
| O8 (DL-4) | A Team unit member delegates a Project Task | OC-07 (in part) | `delegated: true`, `target_kind: "agent"`; the Task's delegating run is the Team unit run `{ kind: "agent_team" }` (CM-3; § 2.1, members are parts of one run) |
| O9 (A-5, A-6) | The copy's lead uses its team's old name: corrected, never the Org's member | none | `COLLABORATION_TARGET_NOT_FOUND`: "/dev_team/qa is no longer an address: your team is addressed from its own root. Use /qa." (CM-5: a delegated Team is rooted at `/`) |

**Proof that the direct assertions run.** A negative control set O8's expected kind to `agent`; §5.3 failed with "the Task's delegating run: expected { kind: 'agent_team' } to deeply equal { kind: 'agent' }". The edit was reverted and `cmp`-checked (`IMP-B4-02-negative-control.log`).
