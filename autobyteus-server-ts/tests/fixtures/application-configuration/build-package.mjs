// Builds an importable package from the application-configuration fixture (autobyteus-37, API/E2E).
//
// The fixture (`application.json`, `configuration-probe-backend.mjs`) is the subject: this builder only dresses it as a
// package a server can import and run: `applications/<id>/{application.json, ui/, backend/, agent-teams/}`.
// Its backend is the fixture's own file, wrapped once to add the one query that starts an agent-team run of the
// application (the model-facing path of the secret). Used by the built-server E2E, the standalone-host test, the web
// probe and the devkit `config` command test, so each of them imports the very same package.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const fixtureDirectory = path.dirname(fileURLToPath(import.meta.url));

export const CONFIGURATION_PROBE_APPLICATION_ID = "configuration-probe";
export const CONFIGURATION_PROBE_TOOL = "search_with_key";
export const CONFIGURATION_PROBE_TEAM_SLOT = "probeTeam";
export const CONFIGURATION_PROBE_AGENT_SLOT = "probeAgent";

const BACKEND_WRAPPER = `import base from "./configuration-probe-backend.mjs";

const effectiveTeamLaunch = (configuration) => ({
  kind: "AGENT_TEAM",
  mode: "memberConfigs",
  teamConfigs: configuration.teamScopes.map((scope) => ({
    teamAddress: scope.teamAddress,
    workspaceRootPath: scope.workspaceRootPath,
    llmModelIdentifier: scope.llmModelIdentifier,
    autoExecuteTools: true,
    runtimeKind: scope.runtimeKind,
    ...(scope.llmConfig === null ? {} : { llmConfig: structuredClone(scope.llmConfig) }),
  })),
  memberConfigs: configuration.leaves.map((leaf) => ({
    memberAddress: leaf.memberAddress,
    displayName: leaf.displayName,
    agentDefinitionId: leaf.agentDefinitionId,
    workspaceRootPath: leaf.workspaceRootPath,
    llmModelIdentifier: leaf.llmModelIdentifier,
    autoExecuteTools: true,
    runtimeKind: leaf.runtimeKind,
    ...(leaf.llmConfig === null ? {} : { llmConfig: structuredClone(leaf.llmConfig) }),
  })),
});

export default {
  ...base,
  queries: {
    ...base.queries,
    launchProbeRun: async (input, context) => {
      const team = await context.agentResources.requireRunnable("${CONFIGURATION_PROBE_TEAM_SLOT}");
      const binding = await context.agentExecution.startAgentTeam({
        launchRequestId: input.launchRequestId,
        executionResourceRef: team.executionResourceRef,
        launch: effectiveTeamLaunch(team),
        initialInput: input.deferInput ? null : { text: input.text },
      });
      return { bindingId: binding.bindingId, teamRunId: binding.runtime.teamRunId };
    },
    // With \`agent: true\` only (autobyteus-732, SR-010): starts the package's single agent with the text as its first input.
    // A \`definitionId\` starts that shared agent of the node instead, with the same launch (autobyteus-978).
    launchProbeAgentRun: async (input, context) => {
      const agent = await context.agentResources.requireRunnable("${CONFIGURATION_PROBE_AGENT_SLOT}");
      const leaf = agent.leaves[0];
      const binding = await context.agentExecution.startAgent({
        launchRequestId: input.launchRequestId,
        executionResourceRef: input.definitionId
          ? { source: "shared", kind: "AGENT", definitionId: input.definitionId }
          : agent.executionResourceRef,
        launch: {
          kind: "AGENT",
          workspaceRootPath: leaf.workspaceRootPath,
          llmModelIdentifier: leaf.llmModelIdentifier,
          autoExecuteTools: true,
          runtimeKind: leaf.runtimeKind,
          ...(leaf.llmConfig === null ? {} : { llmConfig: structuredClone(leaf.llmConfig) }),
        },
        initialInput: input.deferInput ? null : { text: input.text },
      });
      return { bindingId: binding.bindingId, agentRunId: binding.runtime.agentRunId };
    },
    // A later input to a run the probe started (autobyteus-732, SR-010): the run keeps its first input as its title.
    sendProbeInput: async (input, context) => {
      await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: null }, input: { text: input.text } });
      return { sent: true };
    },
    // The application ends one of its runs and keeps the binding (autobyteus-69): an open view learns it from the run.
    stopProbeBinding: async (input, context) => {
      await context.agentExecution.terminate(input.bindingId);
      return { stopped: true };
    },
    // Deletes one of its bindings with its runs (autobyteus-80 UC-002); a refusal comes back as its message.
    deleteProbeBinding: async (input, context) => {
      try {
        await context.agentExecution.delete(input.bindingId);
        return { deleted: true, message: null };
      } catch (error) {
        return { deleted: false, message: error instanceof Error ? error.message : String(error) };
      }
    },
  },
};
`;

// With `job: true` (autobyteus-732, API/E2E) the backend also runs a job: a counter that a timer advances from the moment the
// worker loads, and a `jobStatus` query that reports it with the worker's process id. A test reads it to see whether the
// same worker kept running (leave, Reload page) or a new one started (Stop, then Enter).
const JOB_WRAPPER = `import base from "./probe-entry.mjs";

const startedAt = new Date().toISOString();
let ticks = 0;
setInterval(() => { ticks += 1; }, 250);

export default {
  ...base,
  queries: {
    ...base.queries,
    jobStatus: async () => ({ pid: process.pid, startedAt, ticks }),
  },
};
`;

// With `agent: true` (autobyteus-732, SR-010) the package also declares a single-agent slot with its own bundled agent,
// which the `launchProbeAgentRun` query starts. No other fixture starts a single agent.
const AGENT_SLOT = {
  slotKey: CONFIGURATION_PROBE_AGENT_SLOT,
  defaultExecutionResourceRef: { source: "bundle", kind: "AGENT", localId: "probe-solo" },
};

// The team slot keys v1.5.15-beta.11 required of a package, with its frontend SDK contract "6". Today's server ignores
// the keys and refuses that contract, so one package cannot serve both builds (autobyteus-204).
const BETA11_TEAM_SLOT_KEYS = {
  name: "Probe Team",
  description: "Team the probe application starts to call its app tool.",
  allowedExecutionResourceKinds: ["AGENT_TEAM"],
  allowedExecutionResourceSources: ["bundle"],
  required: false,
  supportedLaunchConfig: {
    AGENT_TEAM: {
      runtimeKind: true, llmModelIdentifier: true, llmConfig: true, workspaceRootPath: true,
      memberOverrides: { runtimeKind: true, llmModelIdentifier: true, llmConfig: true },
    },
  },
};

/**
 * @param {{ destination: string, applicationId?: string, fields?: unknown[], runtimeKind?: string, model?: string, job?: boolean, agent?: boolean, releasedFormat?: "v1.5.15-beta.11" }} options
 * @returns {{ packageRoot: string, applicationRoot: string, manifestPath: string }}
 */
export const buildConfigurationProbePackage = (options) => {
  const applicationId = options.applicationId ?? CONFIGURATION_PROBE_APPLICATION_ID;
  const packageRoot = path.resolve(options.destination);
  const applicationRoot = path.join(packageRoot, "applications", applicationId);
  const fixtureManifest = JSON.parse(fs.readFileSync(path.join(fixtureDirectory, "application.json"), "utf8"));
  const beta11 = options.releasedFormat === "v1.5.15-beta.11";
  const frontendSdkContractVersion = beta11 ? "6" : "7";
  const manifest = {
    ...fixtureManifest,
    id: applicationId,
    ui: { ...fixtureManifest.ui, frontendSdkContractVersion },
    agentTools: [{
      name: CONFIGURATION_PROBE_TOOL,
      description: "Searches with the configured key.",
      inputSchema: { type: "object", properties: {}, required: [] },
    }],
    executionResourceSlots: [{
      slotKey: CONFIGURATION_PROBE_TEAM_SLOT,
      ...(beta11 ? BETA11_TEAM_SLOT_KEYS : {}),
      defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "probe-team" },
    }, ...(options.agent ? [AGENT_SLOT] : [])],
    ...(options.fields ? { configurationFields: options.fields } : {}),
  };
  fs.mkdirSync(path.join(applicationRoot, "ui"), { recursive: true });
  fs.mkdirSync(path.join(applicationRoot, "backend", "dist"), { recursive: true });
  fs.writeFileSync(path.join(applicationRoot, "application.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  fs.writeFileSync(path.join(applicationRoot, "ui", "index.html"),
    "<!doctype html><html><head><meta charset=\"utf-8\"><title>Configuration Probe</title></head><body><main id=\"app\">Configuration Probe</main></body></html>\n");
  fs.writeFileSync(path.join(applicationRoot, "backend", "bundle.json"), `${JSON.stringify({
    contractVersion: "1",
    entryModule: "backend/dist/entry.mjs",
    moduleFormat: "esm",
    distribution: "self-contained",
    targetRuntime: { engine: "node", semver: ">=22 <23" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion },
    supportedExposures: {
      queries: true, commands: false, routes: false, graphql: false,
      notifications: true, eventHandlers: false, webSockets: true,
    },
  }, null, 2)}\n`);
  fs.copyFileSync(path.join(fixtureDirectory, "configuration-probe-backend.mjs"),
    path.join(applicationRoot, "backend", "dist", "configuration-probe-backend.mjs"));
  if (options.job) {
    fs.writeFileSync(path.join(applicationRoot, "backend", "dist", "probe-entry.mjs"), BACKEND_WRAPPER);
    fs.writeFileSync(path.join(applicationRoot, "backend", "dist", "entry.mjs"), JOB_WRAPPER);
  } else {
    fs.writeFileSync(path.join(applicationRoot, "backend", "dist", "entry.mjs"), BACKEND_WRAPPER);
  }

  const teamRoot = path.join(applicationRoot, "agent-teams", "probe-team");
  const agentRoot = path.join(teamRoot, "agents", "probe");
  fs.mkdirSync(agentRoot, { recursive: true });
  const defaults = {
    runtimeKind: options.runtimeKind ?? "antigravity_cli",
    llmModelIdentifier: options.model ?? "gemini-3.8-flash-low",
  };
  fs.writeFileSync(path.join(teamRoot, "team.md"),
    "---\nname: Probe Team\ndescription: One agent that calls the probe application's tool.\ncategory: Testing\n---\nThe probe agent calls `search_with_key` when told to.\n");
  fs.writeFileSync(path.join(teamRoot, "team-config.json"), `${JSON.stringify({
    coordinatorMemberName: "probe",
    members: [{ memberName: "probe", ref: "probe", refScope: "team_local" }],
    handoffs: [],
    avatarUrl: null,
    defaultLaunchConfig: { ...defaults, llmConfig: null },
  }, null, 2)}\n`);
  fs.writeFileSync(path.join(agentRoot, "agent.md"),
    "---\nname: Probe Agent\ndescription: Calls the probe application's tool.\ncategory: Testing\nrole: Probe\n---\nYou call the `search_with_key` tool when asked and report what it returned.\n");
  fs.writeFileSync(path.join(agentRoot, "agent-config.json"), `${JSON.stringify({
    toolNames: [CONFIGURATION_PROBE_TOOL],
    skillNames: [],
    defaultLaunchConfig: defaults,
  }, null, 2)}\n`);
  if (options.agent) {
    const soloRoot = path.join(applicationRoot, "agents", "probe-solo");
    fs.mkdirSync(soloRoot, { recursive: true });
    fs.writeFileSync(path.join(soloRoot, "agent.md"),
      "---\nname: Probe Solo\ndescription: Answers what it is asked.\ncategory: Testing\nrole: Probe\n---\nYou answer what you are asked.\n");
    fs.writeFileSync(path.join(soloRoot, "agent-config.json"), `${JSON.stringify({
      toolNames: [],
      skillNames: [],
      defaultLaunchConfig: defaults,
    }, null, 2)}\n`);
  }
  return { packageRoot, applicationRoot, manifestPath: path.join(applicationRoot, "application.json") };
};
