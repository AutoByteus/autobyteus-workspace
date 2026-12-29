// Builds an importable test application for computers for applications (autobyteus-752, API/E2E), also used for what an
// application's agents get from their ticked extensions (autobyteus-961).
//
// The package: `applications/<id>/{application.json, ui/, backend/, agents/, agent-teams/}` with
// - one agent (`computer-agent`, slot `deskAgent`) and a one-member team (`computer-team`, member `operator`, slot
//   `deskTeam`), both with the Computer Engine ticked (or the extensions a test names) and the scripted AGY runtime by
//   default, so a test makes them call `create_computer`, `run_in_computer` or `destroy_computer` exactly (`CALL_TOOL:`);
// - a backend whose queries start them (`launchAgent`, `launchTeam`), start a user's own agent by its definition ID
//   (`launchShared`), send input (`sendInput`), list and remove the
//   application's computers (`context.computers.list/remove`, `listComputers`, `removeComputer`), delete a binding
//   with its runs (`context.agentExecution.delete`, `deleteBinding`, autobyteus-80; AC-012), and read back every
//   delivery of `COMPUTER_READY` / `COMPUTER_REMOVED` that its `computerReady` / `computerRemoved` handlers received
//   (`computerEvents`; one line per delivery in its storage folder, so at-least-once repeats stay visible).
import fs from "node:fs";
import path from "node:path";

export const COMPUTER_PROBE_APPLICATION_ID = "computer-probe";

const BACKEND = `import fs from "node:fs";
import path from "node:path";

const eventsFile = (context) => path.join(context.storage.rootPath, "computer-events.jsonl");
const record = async ({ event }, context) => {
  fs.mkdirSync(context.storage.rootPath, { recursive: true });
  fs.appendFileSync(eventsFile(context), JSON.stringify({
    eventId: event.eventId, family: event.family, applicationId: event.applicationId,
    bindingId: event.binding?.bindingId ?? null, producer: event.producer ?? null, payload: event.payload,
    publishedAt: event.publishedAt, deliveredAt: new Date().toISOString(),
  }) + "\\n");
};
const errorOf = (error) => ({ name: error?.name ?? null, code: error?.code ?? null, message: String(error?.message ?? error) });

const agentLaunch = (configuration) => {
  const leaf = configuration.leaves[0];
  return {
    kind: "AGENT", workspaceRootPath: leaf.workspaceRootPath, llmModelIdentifier: leaf.llmModelIdentifier, autoExecuteTools: true,
    runtimeKind: leaf.runtimeKind, ...(leaf.llmConfig === null ? {} : { llmConfig: structuredClone(leaf.llmConfig) }),
  };
};
const teamLaunch = (configuration) => ({
  kind: "AGENT_TEAM",
  mode: "memberConfigs",
  teamConfigs: configuration.teamScopes.map((scope) => ({
    teamAddress: scope.teamAddress, workspaceRootPath: scope.workspaceRootPath, llmModelIdentifier: scope.llmModelIdentifier,
    autoExecuteTools: true, runtimeKind: scope.runtimeKind, ...(scope.llmConfig === null ? {} : { llmConfig: structuredClone(scope.llmConfig) }),
  })),
  memberConfigs: configuration.leaves.map((leaf) => ({
    memberAddress: leaf.memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId,
    workspaceRootPath: leaf.workspaceRootPath, llmModelIdentifier: leaf.llmModelIdentifier, autoExecuteTools: true,
    runtimeKind: leaf.runtimeKind, ...(leaf.llmConfig === null ? {} : { llmConfig: structuredClone(leaf.llmConfig) }),
  })),
});

export default {
  definitionContractVersion: "7",
  queries: {
    launchAgent: async (input, context) => {
      const agent = await context.agentResources.requireRunnable("deskAgent");
      const binding = await context.agentExecution.startAgent({
        launchRequestId: input.launchRequestId, executionResourceRef: agent.executionResourceRef,
        launch: agentLaunch(agent), initialInput: { text: input.text },
      });
      return { bindingId: binding.bindingId, agentRunId: binding.runtime.agentRunId };
    },
    // A user's own agent, which the application starts by its definition ID (a shared resource).
    launchShared: async (input, context) => {
      const desk = await context.agentResources.requireRunnable("deskAgent");
      const binding = await context.agentExecution.startAgent({
        launchRequestId: input.launchRequestId, executionResourceRef: { source: "shared", kind: "AGENT", definitionId: input.definitionId },
        launch: agentLaunch(desk), initialInput: { text: input.text },
      });
      return { bindingId: binding.bindingId, agentRunId: binding.runtime.agentRunId };
    },
    launchTeam: async (input, context) => {
      const team = await context.agentResources.requireRunnable("deskTeam");
      const binding = await context.agentExecution.startAgentTeam({
        launchRequestId: input.launchRequestId, executionResourceRef: team.executionResourceRef,
        launch: teamLaunch(team), initialInput: { text: input.text },
      });
      return { bindingId: binding.bindingId, teamRunId: binding.runtime.teamRunId, members: binding.runtime.members ?? null };
    },
    sendInput: async (input, context) => {
      await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress ?? null }, input: { text: input.text } });
      return { sent: true };
    },
    listComputers: async (_input, context) => {
      try { return { computers: await context.computers.list() }; } catch (error) { return { error: errorOf(error) }; }
    },
    removeComputer: async (input, context) => {
      try { await context.computers.remove(input.computerId); return { removed: true }; } catch (error) { return { error: errorOf(error) }; }
    },
    deleteBinding: async (input, context) => {
      try {
        await context.agentExecution.delete(input.bindingId);
        return { deleted: true, binding: await context.agentExecution.get(input.bindingId) };
      } catch (error) { return { error: errorOf(error) }; }
    },
    computerEvents: async (_input, context) => {
      const file = eventsFile(context);
      return { events: fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\\n").filter(Boolean).map((line) => JSON.parse(line)) : [] };
    },
  },
  eventHandlers: {
    computerReady: record,
    computerRemoved: record,
  },
};
`;

const AGENT_CONFIG = (extensionIds, defaults) => `${JSON.stringify({
  toolNames: [],
  extensionIds,
  skillNames: [],
  defaultLaunchConfig: defaults,
}, null, 2)}\n`;

/**
 * @param {{ destination: string, applicationId?: string, name?: string, runtimeKind?: string, model?: string, extensionIds?: string[] }} options
 * @returns {{ packageRoot: string, applicationRoot: string }}
 */
export const buildComputerProbePackage = (options) => {
  const applicationId = options.applicationId ?? COMPUTER_PROBE_APPLICATION_ID;
  const packageRoot = path.resolve(options.destination);
  const applicationRoot = path.join(packageRoot, "applications", applicationId);
  const extensionIds = options.extensionIds ?? ["computer-engine"];
  const defaults = { runtimeKind: options.runtimeKind ?? "antigravity_cli", llmModelIdentifier: options.model ?? "gemini-3.8-flash-low" };
  const manifest = {
    manifestVersion: "5",
    id: applicationId,
    name: options.name ?? "Computer Probe",
    description: "Test fixture (autobyteus-752): its agent and team create computers; its backend lists, removes and records them.",
    ui: { entryHtml: "ui/index.html", frontendSdkContractVersion: "7" },
    backend: { bundleManifest: "backend/bundle.json" },
    executionResourceSlots: [
      {
        slotKey: "deskAgent",
        defaultExecutionResourceRef: { source: "bundle", kind: "AGENT", localId: "computer-agent" },
      },
      {
        slotKey: "deskTeam",
        defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "computer-team" },
      },
    ],
    agentTools: [],
  };
  fs.mkdirSync(path.join(applicationRoot, "ui"), { recursive: true });
  fs.mkdirSync(path.join(applicationRoot, "backend", "dist"), { recursive: true });
  fs.writeFileSync(path.join(applicationRoot, "application.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  fs.writeFileSync(path.join(applicationRoot, "ui", "index.html"),
    "<!doctype html><html><head><meta charset=\"utf-8\"><title>Computer Probe</title></head><body><main id=\"app\">Computer Probe</main></body></html>\n");
  fs.writeFileSync(path.join(applicationRoot, "backend", "bundle.json"), `${JSON.stringify({
    contractVersion: "1",
    entryModule: "backend/dist/entry.mjs",
    moduleFormat: "esm",
    distribution: "self-contained",
    targetRuntime: { engine: "node", semver: ">=22 <23" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion: "7" },
    supportedExposures: { queries: true, commands: false, routes: false, graphql: false, notifications: true, eventHandlers: true, webSockets: false },
  }, null, 2)}\n`);
  fs.writeFileSync(path.join(applicationRoot, "backend", "dist", "entry.mjs"), BACKEND);

  const agentRoot = path.join(applicationRoot, "agents", "computer-agent");
  fs.mkdirSync(agentRoot, { recursive: true });
  fs.writeFileSync(path.join(agentRoot, "agent.md"),
    "---\nname: Computer Agent\ndescription: Uses computers.\ncategory: Testing\nrole: Operator\n---\nYou use the computer tools when asked.\n");
  fs.writeFileSync(path.join(agentRoot, "agent-config.json"), AGENT_CONFIG(extensionIds, defaults));

  const teamRoot = path.join(applicationRoot, "agent-teams", "computer-team");
  const memberRoot = path.join(teamRoot, "agents", "operator");
  fs.mkdirSync(memberRoot, { recursive: true });
  fs.writeFileSync(path.join(teamRoot, "team.md"),
    "---\nname: Computer Team\ndescription: One operator that uses computers.\ncategory: Testing\n---\nThe operator uses the computer tools when asked.\n");
  fs.writeFileSync(path.join(teamRoot, "team-config.json"), `${JSON.stringify({
    coordinatorMemberName: "operator",
    members: [{ memberName: "operator", ref: "operator", refScope: "team_local" }],
    handoffs: [],
    avatarUrl: null,
    defaultLaunchConfig: { ...defaults, llmConfig: null },
  }, null, 2)}\n`);
  fs.writeFileSync(path.join(memberRoot, "agent.md"),
    "---\nname: Operator\ndescription: Uses computers.\ncategory: Testing\nrole: Operator\n---\nYou use the computer tools when asked.\n");
  fs.writeFileSync(path.join(memberRoot, "agent-config.json"), AGENT_CONFIG(extensionIds, defaults));
  return { packageRoot, applicationRoot };
};
