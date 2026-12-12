import test from "node:test";
import assert from "node:assert/strict";
import {
  CollaborationStreamClientMessageSchema,
  CollaborationStreamServerMessageSchema,
  RootExecutionEventDtoSchema,
  RootExecutionViewDtoSchema,
} from "../dist/index.js";

const orgSnapshot = (orgRunId = "org-run-1") => ({
  root_subject_kind: "agent_org",
  root_run_id: "org-run-1",
  root_org: {
    base_change_sequence: 0,
    live_sequence_id: "live-1", last_message_change_sequence: 0,
    is_active: true,
    execution_tree: {
      subjectKind: "agent_org",
      createdAt: "2026-09-01T00:00:00.000Z",
      archivedAt: null,
      applicationBinding: null,
      handoffs: [],
      rootOrg: {
        address: "/",
        orgDefinitionId: "org-definition-1",
        orgDefinitionName: "Org",
        orgRunId,
        defaultLaunchConfiguration: {
          runtimeKind: "codex_app_server",
          llmModelIdentifier: "gpt-5.6-sol",
          llmConfig: null,
          autoExecuteTools: false,
          workspaceRootPath: null,
        },
        members: [],
      },
    },
    agent_statuses: [],
    agent_input_states: [],
  },
});

const launchConfiguration = {
  runtimeKind: "codex_app_server",
  llmModelIdentifier: "gpt-5.6-sol",
  llmConfig: null,
  autoExecuteTools: false,
  workspaceRootPath: null,
};

const configuredAgent = (address, agentRunId) => ({
  address,
  agentDefinitionId: `definition-${agentRunId}`,
  role: null,
  description: null,
  agentRunId,
  platformAgentRunId: null,
  launchConfiguration,
});

const configuredTeam = (address, teamRunId, coordinatorAddress, members) => ({
  address,
  teamDefinitionId: `definition-${teamRunId}`,
  role: null,
  description: null,
  teamRunId,
  coordinatorAddress,
  defaultLaunchConfiguration: launchConfiguration,
  members,
});

const status = (member_address, agent_run_id) => ({
  member_address,
  agent_run_id,
  status: "idle",
  background_tasks_running: 0,
  last_turn_failed: false,
  trigger: null,
  tool_name: null,
  error_message: null,
  error_details: null,
  recoverableBlock: null,
});

test("requires explicit family and exact matching branch", () => {
  assert.equal(RootExecutionViewDtoSchema.parse({ root_subject_kind: "agent_team", root_run_id: "t", root_team: {} }).root_subject_kind, "agent_team");
  assert.equal(RootExecutionViewDtoSchema.parse(orgSnapshot()).root_subject_kind, "agent_org");
  assert.throws(() => RootExecutionViewDtoSchema.parse({ root_subject_kind: "agent_org", root_run_id: "o", root_team: {} }));
  assert.throws(() => RootExecutionViewDtoSchema.parse(orgSnapshot("another-org-run")), /root correlation mismatch/);
});

test("parses a native AGY Org snapshot at root, direct Agent, nested Team and nested Agent scopes", () => {
  const snapshot = orgSnapshot();
  const agyLaunch = () => ({ ...launchConfiguration, runtimeKind: "antigravity_cli" });
  const root = snapshot.root_org.execution_tree.rootOrg;
  root.defaultLaunchConfiguration = agyLaunch();
  const direct = configuredAgent("/director", "agent-run-director");
  direct.launchConfiguration = agyLaunch();
  const nested = configuredAgent("/team/worker", "agent-run-worker");
  nested.launchConfiguration = agyLaunch();
  const team = configuredTeam("/team", "team-run", "/team/worker", [nested]);
  team.defaultLaunchConfiguration = agyLaunch();
  root.members.push(direct, team);
  snapshot.root_org.agent_statuses.push(
    status("/director", "agent-run-director"),
    status("/team/worker", "agent-run-worker"),
  );

  const parsed = CollaborationStreamServerMessageSchema.parse({
    type: "ROOT_EXECUTION_VIEW_SNAPSHOT", payload: snapshot,
  });
  assert.equal(parsed.type, "ROOT_EXECUTION_VIEW_SNAPSHOT");
  assert.equal(parsed.payload.root_org.execution_tree.rootOrg.defaultLaunchConfiguration.runtimeKind, "antigravity_cli");
  assert.equal(parsed.payload.root_org.execution_tree.rootOrg.members[0].launchConfiguration.runtimeKind, "antigravity_cli");
  assert.equal(parsed.payload.root_org.execution_tree.rootOrg.members[1].defaultLaunchConfiguration.runtimeKind, "antigravity_cli");
  assert.equal(parsed.payload.root_org.execution_tree.rootOrg.members[1].members[0].launchConfiguration.runtimeKind, "antigravity_cli");

  for (const change of [
    (value) => value.root_org.execution_tree.rootOrg.defaultLaunchConfiguration.runtimeKind = "unknown_runtime",
    (value) => value.root_org.execution_tree.rootOrg.members[0].launchConfiguration.runtimeKind = "unknown_runtime",
    (value) => value.root_org.execution_tree.rootOrg.members[1].defaultLaunchConfiguration.runtimeKind = "unknown_runtime",
    (value) => value.root_org.execution_tree.rootOrg.members[1].members[0].launchConfiguration.runtimeKind = "unknown_runtime",
  ]) {
    const invalid = structuredClone(snapshot);
    change(invalid);
    assert.throws(() => CollaborationStreamServerMessageSchema.parse({ type: "ROOT_EXECUTION_VIEW_SNAPSHOT", payload: invalid }));
  }
});

test("keeps all pre-existing Org snapshot runtime kinds valid", () => {
  for (const runtimeKind of ["autobyteus", "claude_agent_sdk", "codex_app_server"]) {
    const snapshot = orgSnapshot();
    snapshot.root_org.execution_tree.rootOrg.defaultLaunchConfiguration.runtimeKind = runtimeKind;
    assert.equal(RootExecutionViewDtoSchema.parse(snapshot).root_org.execution_tree.rootOrg.defaultLaunchConfiguration.runtimeKind, runtimeKind);
  }
});

test("requires sequenced events and an exact Org-root client command", () => {
  const event = {
    kind: "communication",
    message: {
      messageId: "message-1",
      senderAgentRunId: "agent-1",
      receiverAgentRunId: "agent-2",
      content: "hello",
      messageType: "agent_message",
      referenceFiles: [],
      createdAt: "2026-09-01T00:00:00.000Z",
    },
  };
  assert.equal(RootExecutionEventDtoSchema.parse({ root_subject_kind: "agent_org", root_run_id: "org-run-1", change_sequence: 1, event }).change_sequence, 1);
  assert.throws(() => RootExecutionEventDtoSchema.parse({ root_subject_kind: "agent_org", root_run_id: "org-run-1", event: {} }));
  assert.equal(CollaborationStreamClientMessageSchema.parse({
    type: "SEND_MESSAGE",
    payload: {
      root_subject_kind: "agent_org",
      root_run_id: "org-run-1",
      target_agent_run_id: "agent-run-1",
      command_id: "command-1",
      content: "hello",
      context_file_paths: [],
      image_urls: [],
      message_id: "message-1",
      dedupe_key: "dedupe-1",
    },
  }).payload.root_run_id, "org-run-1");
});

test("requires one correlated status for every live own Agent; the runs it delegated are its tree's rows (SR-083, SR-084)", () => {
  const snapshot = orgSnapshot();
  snapshot.root_org.execution_tree.rootOrg.members.push(configuredAgent("/lead", "agent-run-lead"));
  snapshot.root_org.agent_statuses.push(status("/lead", "agent-run-lead"));
  assert.equal(RootExecutionViewDtoSchema.parse(snapshot).root_org.agent_statuses.length, 1);

  // A delegated run is not in the view, nor its status (it is read by run ID).
  const relayed = structuredClone(snapshot);
  relayed.root_org.agent_statuses.push(status("/task-active", "agent-run-task-active"));
  assert.throws(() => RootExecutionViewDtoSchema.parse(relayed), /status identity mismatch/);
  for (const field of ["taskExecutions"]) {
    const withRows = structuredClone(snapshot);
    withRows.root_org.execution_tree.rootOrg[field] = [];
    assert.throws(() => RootExecutionViewDtoSchema.parse(withRows));
  }
  for (const field of ["closed_task_executions", "remote_task_executions"]) {
    const withRows = structuredClone(snapshot);
    withRows.root_org[field] = [];
    assert.throws(() => RootExecutionViewDtoSchema.parse(withRows));
  }

  const missing = structuredClone(snapshot);
  missing.root_org.agent_statuses.pop();
  assert.throws(() => RootExecutionViewDtoSchema.parse(missing), /has no status record/);

  const duplicate = structuredClone(snapshot);
  duplicate.root_org.agent_statuses.push(status("/lead", "agent-run-lead"));
  assert.throws(() => RootExecutionViewDtoSchema.parse(duplicate), /is duplicated/);
});

test("rejects duplicate and sidecar AgentOrg member identities", () => {
  const duplicate = orgSnapshot();
  duplicate.root_org.execution_tree.rootOrg.members.push(
    configuredAgent("/lead", "agent-run-lead"),
    configuredAgent("/other", "agent-run-lead"),
  );
  duplicate.root_org.agent_statuses.push(status("/lead", "agent-run-lead"));
  assert.throws(() => RootExecutionViewDtoSchema.parse(duplicate), /AgentRun identity.*duplicated/);

  const sidecars = orgSnapshot();
  sidecars.root_org.execution_tree.rootOrg.members.push(
    configuredAgent("/lead", "agent-run-lead"),
    configuredAgent("/reviewer", "agent-run-reviewer"),
  );
  sidecars.root_org.agent_statuses.push(
    status("/lead", "agent-run-lead"),
    status("/reviewer", "agent-run-reviewer"),
  );
  // autobyteus-358: an AgentOrg view carries no message log; the messages are read per participant.
  sidecars.root_org.communication_messages = { schemaVersion: 1, subjectKind: "agent_org", orgRunId: "org-run-1", messages: [] };
  assert.throws(() => RootExecutionViewDtoSchema.parse(sidecars), /communication_messages|Unrecognized key/);
});

test("requires each configured Team coordinator to be one of that Team's direct Agents", () => {
  const valid = orgSnapshot();
  valid.root_org.execution_tree.rootOrg.members.push(
    configuredAgent("/direct", "agent-run-direct"),
    configuredTeam("/team", "team-run", "/team/lead", [
      configuredAgent("/team/lead", "agent-run-lead"),
      configuredAgent("/team/worker", "agent-run-worker"),
    ]),
  );
  valid.root_org.agent_statuses.push(
    status("/direct", "agent-run-direct"),
    status("/team/lead", "agent-run-lead"),
    status("/team/worker", "agent-run-worker"),
  );
  assert.equal(RootExecutionViewDtoSchema.parse(valid).root_subject_kind, "agent_org");

  const miscorrelated = structuredClone(valid);
  miscorrelated.root_org.execution_tree.rootOrg.members[1].coordinatorAddress = "/direct";
  assert.throws(
    () => RootExecutionViewDtoSchema.parse(miscorrelated),
    /coordinator is not one of its direct Agent members/,
  );
});

test("an Org's own agents are correlated by run identity and address", () => {
  const snapshot = orgSnapshot();
  snapshot.root_org.execution_tree.rootOrg.members.push(
    configuredAgent("/director", "agent-run-director"),
    configuredTeam("/team", "team-run-configured", "/team/lead", [configuredAgent("/team/lead", "agent-run-lead-configured")]),
  );
  snapshot.root_org.agent_statuses.push(status("/director", "agent-run-director"), status("/team/lead", "agent-run-lead-configured"));
  assert.equal(RootExecutionViewDtoSchema.parse(snapshot).root_org.agent_statuses.length, 2);

  const duplicateConfiguredAddress = structuredClone(snapshot);
  duplicateConfiguredAddress.root_org.execution_tree.rootOrg.members.push(configuredAgent("/director", "agent-run-duplicate-configured"));
  assert.throws(() => RootExecutionViewDtoSchema.parse(duplicateConfiguredAddress), /configured address '\/director'.*duplicated/);
});

test("autobyteus-448: an Org's own agent status carries the required running background task count", () => {
  const snapshot = orgSnapshot();
  snapshot.root_org.execution_tree.rootOrg.members.push(configuredAgent("/direct", "agent-run-direct"));
  snapshot.root_org.agent_statuses.push({ ...status("/direct", "agent-run-direct"), background_tasks_running: 2 });
  assert.equal(RootExecutionViewDtoSchema.parse(snapshot).root_org.agent_statuses[0].background_tasks_running, 2);
  const { background_tasks_running: _count, ...withoutCount } = snapshot.root_org.agent_statuses[0];
  snapshot.root_org.agent_statuses[0] = withoutCount;
  assert.throws(() => RootExecutionViewDtoSchema.parse(snapshot));
  snapshot.root_org.agent_statuses[0] = { ...withoutCount, background_tasks_running: -1 };
  assert.throws(() => RootExecutionViewDtoSchema.parse(snapshot));
});
