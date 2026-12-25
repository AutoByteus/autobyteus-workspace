# AgentOrg

## Scope

AgentOrg is the coordinator-free persistent composition root for multiple
independent Agents and reusable flat AgentTeams. The configured topology has one
fixed shape:

```text
AgentOrg
├── Agent
└── AgentTeam
    └── Agent
```

AGY is a supported Agent runtime at direct and Team-nested member addresses;
the Org's native execution tree and public member projection keep the exact
root/address/member identities. See [Antigravity CLI Runtime](./antigravity_cli_runtime.md)
for its provider binding, run capsule, and permission/trace semantics.
For AGY Org creation, all root, Team, and Agent placements are validated in
one ordered request-local model-selection batch. Equivalent runtime/workspace
contexts share fresh catalog evidence for that launch only; failures retain
the first affected placement address and a safe discovery reason when the CLI
catalog probe fails. A valid catalog missing the selected model remains a
distinct model-unavailable error. The bounded asynchronous AGY probe does not
block unrelated backend health requests while it is pending. Creating the
Org persists its configured tree without eagerly opening every member's
provider conversation.

An AgentTeam contains Agents only. AgentOrg cannot contain another AgentOrg, and
configured Team-within-Team nesting is rejected. Delegation to a flat Team
starts a team run of its own; it is not configured membership.

## Org Container (since org-teams-follow-definition)

An Org run is a **container of runs**. Each mounted Team is a Team run of its own
(`agent_teams/<teamRunId>/`) and each direct agent an agent run of its own
(`agents/<agentRunId>/`); each carries the fixed back-link
`containedIn: { orgRunId, address }` (its Org address). The container hosts no
agent: `agent_orgs/<orgRunId>/agent_org_run_execution_tree.json` keeps the Org's
definition reference, its own launch, `rootOrg.units` (address, kind, run ID,
definition), `rootOrg.formerUnits` and the Org-level handoff rules (the Org
definition's rules not wholly inside one mounted Team, in Org addresses). It has
no message log and no member folders. The normative shape is the storage
contract of the ticket (`org-container-storage-contract.md`).

- **Start** (`AgentOrgRunService.create` → `AgentOrgContainers.create`): each unit
  is created by its own run service (members Offline until first work), then the
  container file lists them. An application's Org gives each unit the same
  ownership (a Team unit's `applicationBinding`, an agent unit's
  `applicationExecutionContext`).
- **Messages**: a unit's agent reaches another unit's agent by its Org address
  (`/concierge`, `/software_engineering_team/solution_designer`). The container
  directory (`OrgContainerDirectory`, the one `OrgContainerPort`) answers the
  unit's step 2; `CrossRunMessageDelivery` admits the pair as `same_container`
  (a receiver that is not running is restored) and stores the message in both
  units' logs, each line naming the other side's Org address (`counterpart`).
- **Rules**: a unit agent's `get_handoff_rules` is its own run's rules plus the
  Org rules from its Org address. An Org rule to a member that is not currently
  in its Team is left out until it returns (derived at each read); the sender
  hears the autobyteus-22 notice line, merged into one net notice with any Team
  change (`TeamChangeNoticeSource`). A Team unit's member that left its Team
  (idle, or still finishing) is refused by name at its Org address `P/x` to
  every other unit, with the text its teammates get; the container asks the
  Team's own tree (live, else stored; a stopped unit is not restored to answer).
- **Following**: every Team unit follows its Team definition (team-run-follows-
  definition). The Org follows its Org definition on every definition change and
  when it reopens (`OrgDefinitionChangeListener`, `OrgMembershipPlanner`,
  `planOrgMembershipChange`): a new unit is created Offline; a removed unit
  becomes a former unit (a running one is marked `leaving`, finishes, then its run
  stops and the marker is cleared; its rows show it leaving); its address is then
  refused by name, as a Team's former member is; the Org rules become the
  definition's. An application's Org does not follow.
- **View, rows, history**: `OrgViewComposition` composes the live units' views
  and the others' stored files into today's Org view in the container's stream
  (one order; a snapshot reads the live units at its base); commands go to the
  owning unit's root. Rows and history read the container and its unit files;
  unit runs are not top-level runs.
- **Stop / reopen**: Stop stops every unit run; reopening reads the container
  file and restores a unit when it is first needed.
- **Delegation**: a delegation by a unit's agent names the unit run as its
  delegating run.
- **Upgrade**: startup migration `20261122_agent_org_units_own_runs_v1` converts
  each stored Org run (folders renamed, not copied; the Org log split into the
  units' logs; delegations rewritten to the unit run; one follow-up per earlier
  writer or reader migration). One pass over the node's files then moves stored
  absolute paths into a renamed folder (message logs' and ad-hoc Tasks'
  `referenceFiles`, traces' `media` and `file_attachments`; never prose, journals
  or provider sessions), so a file received from another node still opens. The
  container file is written last, as the one sign an Org is converted: an
  interrupted start repeats the steps and the pass. An older build cannot read a
  container: rolling back is not possible.

Sections below that describe member hosting inside the Org root, the Org's own
message log or the Org as delegating run describe the released shape that the
migration converts.

## Definition Contract

A normal AgentOrg definition uses
`agent-orgs/<org-definition-id>/org-config.json` with one strict current shape
and **no authored `schemaVersion` field**:

```json
{
  "members": [
    {
      "memberName": "software_engineering_team",
      "ref": "software-engineering-team",
      "refType": "agent_team",
      "refScope": "shared"
    }
  ],
  "handoffs": [],
  "avatarUrl": null,
  "defaultLaunchConfig": null
}
```

The adjacent `org.md` owns authored name, description, category, and
instructions.

The example is canonical output. Normal Org reads permit omitted `avatarUrl`,
normalizing it to null without source writes; explicit null means the same thing.
A null `avatarUrl` is no configured image, not no picture: an `avatar.*` file in the
org's folder, or the user's own picture, still shows (see [Agent Packages](./agent_packages.md#package-pictures)).
A supplied string is preserved and malformed non-null values remain rejected.
The same input reader serves the provider, admission and owned-source index, so
an omitted parent image does not hide otherwise valid owned Agents or Teams.
Only this optional field is defaulted: unknown Org keys and missing required
`defaultLaunchConfig` remain invalid. Builders/transaction validation stay strict.
Agent inputs already normalize omitted/null avatars, including their supported
owned placements; their existing non-string-to-null policy is unchanged rather
than tightened to match Team/Org validation.


- `refType` is exactly `agent` or `agent_team`.
- Authored `refScope` is `shared`, `org_local`, or `application_owned` when
  valid for the source owner. Internal source tags remain `agent_org_owned`,
  and GraphQL retains `AGENT_ORG_OWNED`; these are not authored values. Unknown
  values are rejected rather than falling through to another source family.
- An Org has no `coordinatorMemberName`, initial recipient, focus, or fallback
  field.
- Referenced Teams must be admitted current field-free flat Team definitions.
- Any authored `schemaVersion`, unknown/missing keys, unresolved references, deeper configured composition, and
  unavailable external dependencies fail target admission without mutation or
  legacy fallback.

## Exact Org-Owned Team And Team-Local Agent Reads

A self-contained Org can keep its Team definition beneath the Org package and
that Team's local Agents beneath its own `agents/` directory. Exact reads use
`findTeamSourcePaths` with the registered Org read roots as well as Team and
application source context. An Org-owned Team ID is only a family discriminator;
the exact owned-source index, not a decoded name or guessed path, establishes
its owner and physical directory. Missing indexed owners return no definition
rather than borrowing a same-named shared Team. The Agent provider supplies the
same Org-root context when reading a Team-local Agent.

For agent packages, the [agent package definitions](./agent_package_definitions.md) hold
each Org as one **definition folder**: the Org, its Org-owned Agents, and its
Org-owned Teams with their Team-local Agents. Org-owned exact IDs are answered
from that folder's definitions, which keep their last working version when a
later edit is invalid. They
are never added to the public Team or Agent lists. Exact readability and shared
catalog visibility are separate facts: valid self-contained packages need no
extraction, publication, copying or migration. Reads leave authored files intact.
An Org from a registered agent package is saved and deleted in its package
folder like the package's Agents and Teams (source class `registered_package`);
only implementation-repository sources are refused. Saves stay one atomic Org
package write with a revision check.

`AgentOrgDefinition.loadIssues` lists every load issue in the definition folder
(the Org first, then nested definitions in path order) with `kind`, `definitionId`, `name`, `code`,
`reason`, `definitionPath`, `packageRoot` and `usingLastGood`. The web shows them
on the owning Org card. An Org ID present in more than one registered agent
package is unusable (`DEFINITION_IDENTITY_DUPLICATED`) and is unavailable to
every reader. `definitionProblems(kind: AGENT_ORG)` lists Orgs that
cannot be used.

Frontend catalog getters likewise describe only the current public inventory.
Org detail/editor, owned Team detail and enclosing Org launch use the selected
Org's exact reference reader, including Team-local Agents. Launch must resolve
that graph independently; visiting detail first is not a prerequisite. The
selected-key loading/ready/unavailable snapshot blocks Create until complete and
rejects stale completions without replacing another selection's draft. Runtime,
model, Workspace and override validation still apply afterward. See the
[frontend read contract](../../../autobyteus-web/docs/agent_orgs.md#catalog-lookups-versus-exact-org-references).

This does not grant independent Run/Edit permissions for owned Teams, add a
global recursive inventory, or change configured topology, runtime identity,
provider behavior or schema. Ordinary enclosing Org execution retains the exact
Agent and enclosing Team instruction sources.

### Correlation core and skills

The correlation from `org_local` members to local folders is one pure function,
`correlateAgentOrgOwnedMembers` in
`agent-org-definition/providers/agent-org-owned-definition-correlation.ts`. It
does no I/O. Two thin readers in `agent-org-owned-definition-source-index.ts`
use it: the async `listAgentOrgOwnedDefinitionSources` /
`findAgentOrgOwnedDefinitionSource` for the definition providers and admission,
and the sync `listAgentOrgOwnedDefinitionSourcesSync` for the skill catalog.
The skill catalog lists org-owned agents' and teams' `skills/*` folders
(see [Skills](./skills.md)), so org agents run with their own skills on every
runtime.

## Addresses And Handoffs

Configured placement addresses are root-relative and exact:

- direct Org Agent: `/concierge`
- Team placement: `/software_engineering_team`
- Agent inside a mounted Team: `/software_engineering_team/code_reviewer`

AgentOrg handoff sources are Agent addresses. Destinations may be Agent or Team
addresses. A Team destination resolves to that mounted Team's direct coordinator
ingress. Handoff rules remain ordered natural-language guidance. The compiler
rejects invalid/self-resolving endpoints and duplicate effective pairs.

Runtime collaboration tools operate only inside the active root scope.
`get_handoff_rules` exposes the current Agent's eligible rules,
`send_message_to` reaches the one instance at an address in the run (it never
creates one; an outside address is not found), and `delegate_task` always starts
a new run of its own (an agent run or a team run) and returns its run ID. It refuses the
sender's own team at any depth (CM-1); a mounted Team the sender does not belong
to and Org-level agents are valid targets. Logical addresses never discover
unrelated roots.

**A Team instance is one unit (REQ-007).** A message from inside a Team instance
to an address inside that Team resolves within that same instance. A delegated
team run is rooted at `/` and its members reach each other by their own
addresses. Since org-teams-follow-definition the run that assigned its Task is an
Org member's unit run (design R-8): a unit run as assigner contributes its
container's placements at Org addresses (every unit's agents, a Team unit's
members as `P/x`, a Team unit's `P` answered by its coordinator), never its own
team-space standing; so a run an Org member delegated reaches the Org's agents and
mounted Teams by their Org addresses, as when the Org was its assigner (contract
§2.3 step 2). An older delegation that named no delegator stays with the
container, which contributes the same placements. Its messages to the container's
units are related runs' messages (design SR-014: the Task relation extended along
its delegation chain): a stopped unit is restored, neither line records
`counterpart`, and the message shows as a related line (in the two runs' views
and the Org view; the delegating unit's view only when it is a party), while its
Task is open. A unit's message to such a run, by run ID, is related the same way
while its Task is open; once it is closed, only its assigner continues it (after
the Task's reopen), as any delegated run. Reaching another run is
possible only by run ID.

## Launch Configuration And Admission

AgentOrg Run opens one configuration surface for the complete mounted scope.
The root configuration supplies required runtime/model/tool/skill/workspace
values, while sparse Team and Agent placement overrides add only local intent:

```text
direct Org Agent: exact Agent override -> Org root
mounted Team Agent: exact Agent override -> Team placement override -> Org root
```

The server never reads a referenced definition's default into an Org launch.
The web Org launch page seeds the form instead: the root from the Org default,
each placed Team row from its Team default, and each Agent row from its agent
default, when that default is usable. The user sees and can change or reset
every seeded row. The launch payload then carries them as ordinary placement
overrides. Runs started by Org agents' delegations resolve their
own launch per agent; see
[Launch configuration of a delegated run](./agent_communication.md#launch-configuration-of-a-delegated-run).

All exact root, Team, and Agent scopes must have resolved valid runtime/model
schema state before launch. Pending, invalid, or unavailable catalog/schema
state blocks Run with an exact diagnostic. A failed Agent runtime choice remains
visible and retryable but is not committed; returning to the actual current or
global-default choice abandons the failed operation, restores readiness, and
cannot leave a stale override in the launch payload.

Server-side projection and validation remain authoritative. The browser does not
allocate run IDs, infer missing settings, mutate referenced definitions, or
supply a recipient.

## Runtime And Focus

`AgentOrgRunService` plans and validates the fixed-depth definition,
`AgentOrgRunManager` owns the container lifecycle (`AgentOrgContainers`), and
each live container is a `LiveAgentOrgContainer` (see Org Container above). Direct
Agents are standalone agent runs and mounted Teams are Team runs, each with
`containedIn`; the container hosts no execution.

Launching makes the full Org scope available with no focused recipient. Unused
configured Agents, both direct and inside mounted Teams, remain genuinely
unstarted and provider-unbound with Offline status. Fresh creation publishes
their exact handles and placements without calling configured activation
preparation; root availability does not imply that every worker has started.
Restore likewise reconstructs the full direct-Agent and mounted-Team scope
without preparing any configured runtime. Retained history and bindings remain
intact; only supported first work readies the addressed execution, preserving
restore mode and exact conversation identity. Later human or peer work can ready
another member while unrelated members remain Offline. Binding adoption or
verified no-conversation replacement commits through
`AgentOrgRun.commitAgentPlatformBindingChange` against its current durable tree
before cache update, runtime publication or accepted input. Expected-old
replacement checks and indeterminate/nonretryable failure semantics are retained.
Task-execution preparation still stages its assigned execution before the
single durable tree write, publication, and work release. Scope restore never
relaunches delegated children; they come back shut down and are woken on
demand.

Org message receiver admission checks exact published membership, allowing an
unused configured recipient to receive its first work. Sender and task-origin
authentication still require the active/current exact Agent identity; published
membership is not a replacement for origin authorization.

The user must
select an exact Agent or Team before a recipient-requiring interaction. Selecting
a Team focuses its direct coordinator; there is no first-member or Org
coordinator fallback.

The shared collaboration stream uses `root_subject_kind: "agent_org"` and
`root_run_id`. Commands carry one exact member execution identity. Supported
client commands are `SEND_MESSAGE`, `INTERRUPT_GENERATION`,
`APPROVE_TOOL`, and `DENY_TOOL`. Unknown roots, stale run IDs, incomplete
task lineage, and cross-root targets fail closed.

Since org-teams-follow-definition the Org has no communication sidecar: each
message is stored in its units' logs (CM-9) and the container's view composes
them. The released behavior was: the AgentOrg communication sidecar was the single root message authority.
After an inter-Agent append is durable, the root stream publishes that message.
For every admitted ordinary endpoint pair, the same commit also presents exactly
one `MEMBER_INPUT_MESSAGE` to the receiving Agent before releasing its reserved
input. Configured direct and mounted Agents use this path. Presentation correlates retained exact identities; it does not
re-admit a committed message against later liveness or a configured-only gate.
The presentation preserves canonical sender address, content, reference context,
parent message id, origin, and committed time.
Rejected, failed, self-targeted, cross-root, or uncommitted sends publish no
receiver input event.

The delegation work packet is the only task-system input. It is a SYSTEM input
the agent reads, presented to the person as a "New task" notice (autobyteus-677):
`buildTaskAssigneeWorkPacket` tags it `present_as_notice` from
`system.task_delegation` with its own `message_id` and the backend-response
suppression key, and `postAsNotice` posts it through the receiving root's own
input path (Team and Org members through the `post_message` command with its
post options), so the run publishes its notice once it is forwarded and memory
records it as a notice (`system_task_notification`). It is never a member input
row. Stored as a notice, it is still the run's request to the run's own readers:
the restore guard counts it as saved conversation, so a delegated run that
stopped before its first reply continues instead of being refused
([Agent Memory](./agent_memory.md)), and the Work Journal writes it as
`New task:`, a request ([Agent Work Journal](./agent_work_journal.md);
`runtime-switch-delegated-restore`). There are no later task
notifications (submission, review, interruption); older conversations that
contain them still render as history. There is no notification ledger or retry
queue.

## Delegated Children, Status, And Lifecycle

The rules are defined in the [Collaboration Model](../design/collaboration_model.md) (CM-1, CM-3); this document describes the mechanics.

- Direct Org Agents and mounted-Team Agents can message and delegate through
  canonical addresses.
- A run an Org agent delegated to is a run of its own (autobyteus-461): an agent run
  or a team run rooted at `/`, with its own root, idle shutdown, Stop and restart
  resume. The Org records nothing of it: the delegation is its Task entry
  (`delegatedFrom` naming the org run and the delegating agent, `recipientAddress`),
  see the [Task agent run resources contract](projects.md#saved-id-delegation-and-agent-run-resources).
  It is a row of the Org's tree (from its Task entry; see [Run trees](../design/agent_websocket_streaming_protocol.md#run-trees-autobyteus-461)). A delegated team run
  starts only its coordinator; its other members stay Offline until work reaches
  them (see [Root And Agent Lifecycle](./agent_team_execution.md#root-and-agent-lifecycle)).
- Delegation (see [Agent Communication](./agent_communication.md#delegated-catalog-runs)):
  an Org agent reaches a shared Agent or Agent Team that is not in the run only with
  `delegate_task(address)`. The Org, its members and its mounted Teams are never
  offered with `@`. Member contexts follow the shared member-scope owner (see
  [Agent Team Execution](./agent_team_execution.md)): a mounted Team member keeps the
  Org handoffs its TeamRun carries and its Team instruction; a configured direct Agent
  gets the Org's.
- Own team (CM-1, REQ-012): `AgentOrgExecutionIndex.isOwnTeamAddress` (DEC-008)
  answers the own-team test: the sender's address, or any address inside a mounted
  Team containing the sender at any depth. A configured member of a mounted Team may
  delegate to an Org-level agent (`/director`) or to a sibling mounted Team; it may not
  delegate to its own Team's members.
- `AgentOrgRecipientResolver` resolves `send_message_to(address)` with the shared
  `MessageRecipientResolution` (sender instance, then run-wide placements; see
  [Agent Communication](./agent_communication.md#address-resolution-order-messagerecipientresolution))
  and `delegate_task(address)` with the shared `resolveDelegationPlacement` (CM-1
  refusal, configured placement, then catalog), then `TaskDelegation`. A delegation to
  a configured placement starts the run from the placement's launch as it is now.
  `AgentOrgRun.listAvailableAgents(sender)` serves `list_available_agents`.
- The lifecycle of a delegated run is its own (see
  [Delegated Run Lifecycle](./agent_team_execution.md#delegated-run-lifecycle)).
  Explicit DONE stops the Task's runs that have no other open Task, each through its
  own Stop; history is retained. See
  [Task-linked message scope](agent_communication.md#task-linked-message-scope).
- Each Agent owns its exact five-state runtime status.
- Status snapshots start only from structural Org execution roots: direct Org
  Agent handles and directly mounted configured TeamRuns. Each TeamRun projects its
  own members.
- The web shows a presentation-only universal Team status on every Team row
  (mounted Teams). It is derived on the client from these Agent
  statuses: busy (running or initializing) > error > idle > offline, and offline
  when the Org is not live. The server sends no Team status, and the Team status
  is not a persisted Team status or lifecycle authority.
- Root lifecycle, WebSocket connection, Agent status, delegated-child liveness,
  and command overlays are separate facts.
- Stop Org fences new work, drains or interrupts admitted work according to the
  root shutdown contract, terminates the entire materialized scope, and retains
  durable history. Restore uses stored run identities and provider bindings,
  not mutable current definitions.
- Stop succeeds even when a member's runtime already died, because a member the
  AgentRunManager no longer publishes counts as already terminated. A failed or
  unaccepted termination attempt is not cached, so a retry re-runs it. A retry
  of a fail-stop termination keeps the fail-stop settlement. Restore of an Org
  that is still registered but no longer active completes its termination first
  and then restores it. If termination still fails, restore reports
  `AGENT_ORG_STOP_INCOMPLETE`, never "already active".
- A message to a member whose runtime died while the Org stays active
  re-activates that member in `restore` mode. The member continues its persisted
  provider conversation, and other members are unaffected.

## Persistence And History

AgentOrg has its own durable family (since org-teams-follow-definition):

```text
memory/agent_org_run_history_index.json
memory/agent_orgs/<org-run-id>/
  agent_org_run_execution_tree.json   # the container: units, former units, Org rules; no log, no member folders
memory/agents/<unit-agent-run-id>/       # a direct agent: its own run (run_metadata.json with containedIn), memory and log
memory/agent_teams/<unit-team-run-id>/   # a mounted Team: its own run (team tree with containedIn), members and log
memory/agents/<run-id>/                  # a run the org delegated to: a run of its own (run_metadata.json with delegatedFrom, own log)
memory/agent_teams/<team-run-id>/        # a team run the org delegated to: its own tree rooted at / (with delegatedFrom), log and members
```

The runs the org delegated to are not part of the org's folder, and the org tree
stores nothing of them, local or on a peer (autobyteus-461, CM-8): they are read from
their Task entries. An older file's `taskExecutions` lists are read as unknown fields
and never written. A message between the org and another run is stored in both runs'
logs.

`AgentOrgRunExecutionTreeFile` has `subjectKind: "agent_org"` and a
coordinator-free `rootOrg`. It stores direct Agent placements, direct
mounted-Team placements with their Agent members, compiled handoffs, effective
launch configurations, concrete local and provider identities, application
binding and timestamps. Like the Team tree it is
read tolerantly (known required fields and invariants checked, `schemaVersion`,
`settledAt`, and unknown keys ignored) and written exactly with no
`schemaVersion`. Older packages may still hold an
`agent_org_task_delegation_records.json`; it is neither required nor read and
stays untouched.

Native standalone Teams remain byte/path native Team packages under
`memory/agent_teams/<team-run-id>/team_run_execution_tree.json`. Generic
history uses an explicit `agent_team | agent_org` root union; it does not force
both families into one persisted generic root. `listCollaborationRootHistory`
exposes the two root kinds while family-specific loaders retain strict package
validation.

`getAgentOrgRootHistory(orgRunId)` exposes the same authoritative projection
for one admitted Org. Creation and subsequent context/tree publication use this
scoped read; initial/full history resynchronization remains available. Projection
does not traverse every Org tree to publish one changed row, but global
structural readiness/admission is still required. Scoped null/error and
concurrent-publication handling are documented in [Run History](./run_history.md#scoped-org-publication-and-full-resynchronization).

Fresh member identity allocation uses the current definition plus a new UUID,
without saved-tree collision membership scans. Required owned-definition,
workspace, model/schema and structural-admission checks are separate and remain
mandatory. No stored identity or package format is rewritten. See
[Runtime Identity Allocation](./agent_execution.md#runtime-identity-allocation).

An AgentOrg history row starts with an empty `summary`, displayed by clients as
`New - <AgentOrg name>`. The first successfully accepted external
`SEND_MESSAGE` whose compacted content is non-empty and whose exact target is a
configured direct Org Agent or an Agent inside a directly mounted Team becomes
the durable summary. Whitespace sequences collapse to one space; values longer
than 100 characters use the first 97 characters plus `...`. Rejected or failed sends, later user messages, inter-Agent traffic,
task/system input, and approval or interrupt commands never set or replace the
summary.

The command boundary identifies the configured execution from the strict
execution tree. After configured Agent admission succeeds, the
AgentOrg history catalog serializes summary attempts, commits the first
non-empty value through the shared atomic JSON writer, strictly rereads the
index, and only then returns the truthful accepted command acknowledgement.
History-write failure is derived-metadata failure: it is logged without
replaying or relabelling the accepted Agent input. The per-path writer retains
a handled settlement tail, so one caller-visible write rejection cannot escape
as an unhandled rejection, poison later same-path writes, or retain stale queue
ownership.

### Retained Execution Inspection

`getAgentOrgRunInspection` returns the existing execution-view DTO through the
run service and manager's existing per-root transition lane. For an active root,
the manager captures and closes a coherent package snapshot connection. For an
inactive root, it reads and jointly validates the execution tree and
communication sidecar. Missing or unreadable families fail instead
of becoming empty history. Inactive views have no live statuses; retained client
contexts initialize offline.

Inspection does not activate providers, Restore, rewrite packages, migrate, or
repair data. Member projections use the
actual retained physical execution/provider binding, not the configured source's
memory directory or an Org-root fallback. Configuration derives from captured
launch data rather than current mutable definitions. The existing tree and
communication families are sufficient; this inspection query adds no persisted
family or migration. Idle shutdown keeps delegated rows in the view with
`offline` status; it does not retire them.

### Stopped History Archive And Delete

Stopped top-level AgentOrg history roots support two subject-explicit commands:

- `archiveStoredAgentOrgRun(orgRunId)` records one canonical archive timestamp
  in the execution tree and projects it into the AgentOrg history index. The
  complete package remains on disk and the inactive row leaves the default
  history view.
- `deleteStoredAgentOrgRun(orgRunId)` permanently removes only the confirmed
  exact AgentOrg package and its index row, and its unit runs with it. After the
  committed delete it also removes the ad-hoc Tasks that the Org run and each
  unit run delegated, as for every permanently deleted run
  ([Projects, Retention](projects.md#tasks-with-no-project-ad-hoc)): best effort, never failing the
  delete (autobyteus-685).

Both commands execute inside the manager's exact-root lifecycle transition and
reject an active or otherwise managed root without restoring it or starting any
provider. The catalog remains the only tree/index/package mutation and
compensation owner. Delete does not remove the AgentOrg definition, referenced
Agent/Team definitions, workspace registration, sibling roots, or external
state. There is no unarchive/trash UI or data migration in this capability.

## Migration And External Publication

Required startup migration
`20260901_agent_org_flat_team_families_v1` performs the fixed-depth cutover for
software-owned memory run packages, history and token ownership. This remains
one unreleased migration identity, not a follow-up repair migration. The existing
token source-shaping chain and `20260819_token_usage_run_records_v1` run before
it; both current token materialization and Team execution-tree V2 are declared
prerequisites. Authored definitions are not migration inputs.

One metadata-only plan selects nested-Team sources, partial Org targets retaining
retired Team authorities, and exact pending history-index transfers. Root directory
enumeration, execution trees, index metadata and source-marker existence checks
are allowed. Standalone histories are not inventoried. Once a Team is classified
as flat, its member traces, archives, attachments and sidecars are not traversed.
A flat configured Team with delegated task Teams remains a non-candidate.

That plan governs locator conversion, runtime package conversion, selected index
updates and cleanup. Index files are atomic whole-file stores: unselected rows
remain semantically unchanged, unchanged indexes are not rewritten, and no
candidate means no history-content work or global Org-index rebuild. Invalid
metadata is diagnosed rather than guessed into a conversion candidate.

The migration preflights selected references, uses atomic replacement or same-root
family rename, and rereads target packages. It retains source authorities through
token correction, paired index publication/reread and candidate-dependency
validation, retiring the Team execution tree last. Per-root SQL transactions and
staged filesystem/index commits are distinct recovery boundaries, not one
cross-store transaction. Failures remain truthful and ordinary retries finish
remaining source work without duplicating accounting.

Token candidates are discovered independently from history candidates using
bounded SQL root selection and exact Org execution-tree membership. An ordinary
invocation with no history source can still correct stale token ownership without
history traversal. Only the three ownership fields change; counts, costs,
checkpoints, identities and analytics facets are preserved. See
[Token usage — Org family ownership](token_usage.md#org-family-ownership).
Successful migration ledger records retain ordinary skip semantics: no version
marker, successful-record detection/reopening hook or automatic ledger reset was
added. Normal readers remain current-only, with no repair on access.

Two root-local conditions are terminal warning items. First, a legacy Team root
that lacks its required `team_run_execution_tree.json` before a candidate plan
exists produces no target, token or index effect and its source directory remains
unchanged. Second, explicitly classified malformed or conflicting legacy token
attribution data rolls back that root's SQL transaction; the root is not reported
as token-migrated and remains locally unavailable through
`AGENT_ORG_TOKEN_OWNERSHIP_NOT_READY`. Both remain failed item details and
contribute to `failedCount`. If these are the only failures, the migration returns
`SUCCEEDED_WITH_WARNINGS` and the shared startup runner skips the terminal record
on later launches. Unrelated roots remain usable.

All root/family/tree structural failures, SQL query/update failures, changed
update preconditions, strict reread failures, dependency failures, and other
locator, writer, commit, index, cleanup, concurrency, postcondition or unknown
failures remain `FAILED` and retryable. Global token discovery remains
attempt-fatal, and any fatal failure dominates root-local warnings. Warning
classification comes from the migration repository's typed data check, never
from a root key or error-message string.

Before restoring an Org runtime, `TokenUsageRunStore.assertAgentOrgRecordsReady`
checks existing records for the exact tree Agent IDs, in batches, before scope
construction/provider startup. Incompatible ownership is rejected with
`AGENT_ORG_TOKEN_OWNERSHIP_NOT_READY`; absent usage records are not fabricated.
Normal root-package readiness checks the current family, manifest, the
tolerantly read tree, and message authorities, but does not repeat the migration's
whole-history attachment-locator audit or read raw-trace payloads. Candidate-only
migration I/O remains owned by the one-time transition.

The later required startup migration
`20260905_agent_org_history_first_message_summary_v1` reconciles only empty
AgentOrg summary metadata. It preserves every existing non-empty summary and
backfills an empty row only when strict current Org packages, configured-member
trace corpora, and root sidecar exclusion evidence establish one uniquely
earliest qualifying external user message. Missing, invalid, contradictory, or
ambiguous evidence leaves the valid empty summary unchanged and reports a
bounded `SUCCEEDED_WITH_WARNINGS`; required current-structure or selected
write/reread failure is `FAILED`. Normal runtime never infers titles from trace
files or performs backfill on read.

Authored definition packages are maintainer-owned inputs, including definitions
stored under server-data paths. The family migration no longer converts, moves,
or cleans Team/Org definitions. The former definition-only authoring migration
is unregistered and removed; existing ledger rows remain inert, without reset,
replay, reversal, or automatic repair of partial authored conversions. The
runtime family ID remains unchanged; token prerequisite ordering and
candidate-scoped history behavior are described above.

Team readers accept unused metadata and omitted package launch defaults while
preserving required-field and real scoped Agent admission. Org input validation
and strict canonical writes remain unchanged. An incompatible definition becomes
individually unavailable; it does not require startup to rewrite authoring data.
Stored Org root restore uses persisted execution state rather than fresh enclosing
Org instructions; individual Agent restoration still needs the appropriate Agent
definition. Ordinary explicit authoring saves and transaction recovery remain
separate supported operations.

## Exact Context Files And Saved References

Org draft and final attachment owners include both `orgRunId` and the exact
`agentRunId`. The strict stored execution tree proves membership and resolves
the physical directory; logical address alone cannot distinguish repeated task
executions. Draft/final owner equality is checked before file movement. The
current context-file routes include:

```text
/drafts/agent-org-runs/:orgRunId/agent-runs/:agentRunId/context-files/:storedFilename
/agent-org-runs/:orgRunId/agent-runs/:agentRunId/context-files/:storedFilename
```

These are context-file paths, distinct from message/task-owned reference routes.
Ordinary readers do not accept retired address-only Org locators, activate a
runtime, guess a configured source at the same address, or migrate on access.
Missing/invalid ownership and internal failures retain distinct error outcomes.
Native Team attachment ownership and physical layout remain native Team paths.

The existing initial family migration owns the bounded saved-reference
transition within selected candidates. Its typed JSON/JSONL visitor covers
recognized attachment fields in selected traces and complete archived segments,
preserving unrelated values, lines and file bytes. An exact current-Org owner
referenced from a candidate permits owner-tree metadata and attachment stat
checks, not enumeration or rewriting of that owner's history. No global
cross-cohort reference repair is promised. Strict source/target package and unique physical-file
proof precede writes. Committed atomic writes, strict reread, root move and
cleanup must succeed; current packages are zero-write. Normal readiness checks
structural authorities without opening saved traces or checking every referenced
file. Exact current attachment access instead resolves the requested root and
AgentRun, validates the safe stored filename/path, and checks that one file.
Missing bytes return a request-scoped `404` and do not hide the otherwise valid
Org root. No second cache, legacy parser, repair path or backfill of absent
associations is introduced.

**Before actual installation cutover:** Architecture must adjudicate the real
installation inventory and any already-completed/intermediate migration state
(IR049). Local branch/test exposure is not proof of public deployment or global
absence of saved locators. Preserve originals and existing completion status;
do not reset/replay a migration or invent another migration to bypass this gate.
This operational decision does not block source-branch finalization.

## API Surface

Definition GraphQL operations:

- `agentOrgDefinitions`, `agentOrgDefinition`,
  `agentOrgEndpointCatalog`
- `createAgentOrgDefinition`, `updateAgentOrgDefinition`,
  `deleteAgentOrgDefinition`

Run GraphQL operations:

- `createAgentOrgRun`, `terminateAgentOrgRun` (a stopped Org is restored by a message to one of its own agents on its view's stream, not by a mutation; autobyteus-461 SR-045/046)
- `archiveStoredAgentOrgRun`, `deleteStoredAgentOrgRun` (stopped exact root)
- `getAgentOrgRunInspection` (read-only retained package; it never restores the run)
- an agent's stored history: `agentRunHistoryPage(agentRunId, root: { kind: "agent_org", runId })` (autobyteus-688
  C-4); its live view is its own stream, `/ws/agent/:agentRunId` with its Org as root (C-6)
- `getAgentOrgExecutionCheckpoint`
- `getAgentOrgRunTokenUsage` (the Org's usage and that of each of its own agents, each with what it delegated)
- `listCollaborationRootHistory`

A message's reference file opens through the one route
`/rest/collaboration-messages/agent_org/:orgRunId/messages/:messageId/references/:referenceId/content`
(autobyteus-615), which reads the Org root's view like its message list does, so a message stored in a delegated
run's log opens too. The former `/agent-org-runs/:orgRunId/communication/...` and
`/agent-org-runs/:orgRunId/task-delegations/...` routes are removed.

## Key Source

- `src/agent-org-definition`
- `src/agent-org-execution`
- `src/agent-collaboration`
- `src/api/graphql/types/agent-org-definition.ts`
- `src/api/graphql/types/agent-org-run.ts`
- `src/api/graphql/types/collaboration-root-history.ts`
- `src/api/rest/agent-org-references.ts`
- `src/run-history/store/agent-org-*`
- `src/run-history/services/agent-org-*`
- `src/app-data-migrations/migrations/agent-org-flat-team-families-v1`
- `src/app-data-migrations/migrations/agent-org-history-first-message-summary-v1`
- `@autobyteus/collaboration-stream-contracts`

## Stopped AgentOrg Run Configuration

`AgentOrgRunService.getRunConfig`, `runModelOptions`, and
`updateStoppedRunConfig` use one exact `orgRunId` subject. The GraphQL mutation
`updateStoppedAgentOrgRunConfig` carries independent `selectionPatches` (each with its `runtimeKind`) and
`teamWorkspacePatches` in one command. The manager owns the same root transition
lane as restore and resolves explicit Org, mounted-Team, and configured-Agent
scope addresses before validating any selection. Managed roots (including
fail-stopped), archived/unadmitted roots and application bindings cannot be
edited. A direct Agent's, a mounted Team's or a mounted-Team Agent's agent runtime follows the same rule as a Team member's
(model-only edit, **agent runtime switch** with a pending switch on every affected member, undo; see
[Agent Team Execution](./agent_team_execution.md#agent-runtime-switch-of-a-member)); the Org's own default launch has no run and
holds no pending switch. Topology, handoffs, delegated children, application/archive metadata and
identities are not patched.

A workspace patch may target only an exact configured mounted-Team address. Its
path is canonicalized and admitted through the workspace service, then applied
to the Team default and every directly configured child, including a child with
a previously distinct path or model/runtime override. The Org root, direct Org
Agents, sibling Teams, delegated child records and project files remain
unchanged. Workspace registration is a non-destructive registry side effect
outside the execution-tree commit: a descriptor admitted before a later failed
tree write may remain registered, but that does not represent partial run
configuration success and never moves or deletes files.

The injected `RunModelSelectionService` enforces same-runtime catalog membership
and schema-valid settings. An AutoByteus replacement with verified positive,
non-decreasing context capacity keeps the member's session; a smaller or unknown one
is a model hand-over (the next message starts a fresh session from the Work Journal),
and an Org's default launch row (nothing to continue) takes any offered model.
Claude Agent SDK, Codex App Server, and Antigravity CLI replacements have no platform
capacity gate. For Claude,
a proven redundant `default` is omitted from new offers, while a scope already
saved as exact `default` retains a separately resolved current descriptor for
same-model settings and unaffected-scope continuity. Model options
and Save validation use each scope's effective workspace after the submitted
Team workspace patches, so workspace-contextual catalogs cannot be validated
against the old path. Same-model settings need no native replacement-capacity
comparison. No Agent/provider activation occurs during read/save. Every requested model scope
is validated through one request-local `validateMany` operation before the
workspace and model changes are composed into one immutable tree and written
once.

The strict execution-tree writer is unchanged: no-op writes are skipped,
not-renamed failure remains failed, and post-rename/unreadable/mismatched
readback remains indeterminate. `UPDATED` requires strict readback equal to the
expected whole tree; unknown canonical values are null, never echoed request
values. No persisted-schema migration, repair, mutation replay, provider-session
reset or separate standalone Agent/Team writer is introduced. Ordinary restore
reads the updated canonical root under the same lane and retains the existing
run and provider identities while using the saved child workspace.
