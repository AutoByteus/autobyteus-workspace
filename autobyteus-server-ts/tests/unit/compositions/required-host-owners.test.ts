import { describe, expect, it, vi } from "vitest";
import { studioConversationSwitchSources } from "../../../src/compositions/conversation-switch-sources-composition.js";
import { ConversationSwitchOptions } from "../../../src/model-routing/services/conversation-switch-options.js";
import { requireProcessRunSupervisorInput } from "../../../src/agent-execution/runtime/process-run-supervisor-input.js";
import { createAgentToolsMcpHost } from "../../../src/agent-tools/mcp/agent-tools-mcp-host.js";
import { AgentToolMcpCatalog } from "../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import { AgentRunService } from "../../../src/agent-execution/services/agent-run-service.js";
import { getProjectTaskService } from "../../../src/projects/services/project-task-service.js";
import { REMOTE_COLLABORATION_OFF_DISCOVERY } from "../../../src/agent-tools/agent-discovery/agent-discovery-refusal.js";
import { TeamRunService } from "../../../src/agent-team-execution/services/team-run-service.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL, OFF_DISCOVERY } from "../../helpers/explicit-host-collaborators.js";
import { NO_ELIGIBLE_STANDALONE_RUNS, NO_ROUTED_RUNS } from "../../helpers/run-routing-fakes.js";

/**
 * autobyteus-500 FU-011, FU-018 (REQ-004, REQ-005, AC-002): a host's owners are passed in, and a composition with one
 * missing fails at start with the owner named. "Off" and "not eligible" are explicit values a host passes.
 */
describe("required host owners", () => {
  it("reports missing Studio runtime composition for both the picker and a usage-limit reset", async () => {
    const sources = studioConversationSwitchSources();
    const missing = "the runtime report is not composed on this server";
    await expect(sources.runtimes.readWithSettings()).rejects.toThrow(missing);
    await expect(sources.runtimes.readRuntime("codex_app_server")).rejects.toThrow(missing);

    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const options = new ConversationSwitchOptions(sources);
      await expect(options.resetsAtOf("codex_app_server", "gpt-a")).resolves.toBeNull();
      expect(warning).toHaveBeenCalledWith(expect.stringContaining(missing));
    } finally {
      warning.mockRestore();
    }
  });

  it("the run supervisor names a missing remoteChannel or peerDiscovery", () => {
    const present = {} as never;
    const complete = {
      memoryDir: "/tmp/memory", memoryRecorder: present, turnFailureClaims: present, contextFilePathEnvironment: { appDataDir: "/tmp/app", baseUrl: "http://localhost:8000" },
      agentDefinitionService: present, agentTeamDefinitionService: present, agentOrgDefinitionService: present, definitionAdmissionService: present,
      workspaceManager: present, agentProviderFactoryBuilder: present, agentToolMcpSessionAuthorities: present,
      integrationRunAccess: null, providerRelayAccess: null, runPasses: null,
      modelSelectionValidator: { validate: () => undefined, listOptions: () => undefined }, taskRecords: present, delegationIndex: present, viewStreams: present,
      episodicCatalog: present, definitionChanges: present, teamChangeNotices: present,
      platformInputNotices: present, runtimeSwitching: present,
      // autobyteus-80 AR-013: the host's one late application host (run ownership and the run list's visibility).
      applicationHost: { applicationRunOf: async () => null, runVisibility: present },
      remoteChannel: NO_PEER_CHANNEL, peerDiscovery: OFF_DISCOVERY,
      // autobyteus-587: the node's received files, placed by the roots and swept after a history delete (one owner).
      receivedFiles: NO_FILES_RECEIVED, runsPutAway: async () => {},
    };
    expect(requireProcessRunSupervisorInput(complete as never)).toBe(complete);
    expect(() => requireProcessRunSupervisorInput({ ...complete, remoteChannel: undefined } as never)).toThrow("remoteChannel");
    expect(() => requireProcessRunSupervisorInput({ ...complete, peerDiscovery: undefined } as never)).toThrow("peerDiscovery");
    // autobyteus-587: the host's file transfer and its received files.
    expect(() => requireProcessRunSupervisorInput({ ...complete, receivedFiles: undefined } as never)).toThrow("receivedFiles");
    expect(() => requireProcessRunSupervisorInput({ ...complete, runsPutAway: undefined } as never)).toThrow("runsPutAway");
    // autobyteus-80 SR-006: the platform's input notices, runtime switching and the late application host are required.
    for (const missing of ["platformInputNotices", "runtimeSwitching", "applicationHost", "turnFailureClaims"]) {
      expect(() => requireProcessRunSupervisorInput({ ...complete, [missing]: undefined } as never)).toThrow("Complete ProcessRunSupervisor input");
    }
  });

  it("the Agent Tools MCP host and its catalog need the host's discovery and adapters", () => {
    expect(() => createAgentToolsMcpHost({ loggingConfig: {} as never } as never)).toThrow("peer discovery");
    expect(() => new AgentToolMcpCatalog({})).toThrow("adapters or providers");
  });

  it("AgentRunService needs its standalone runs and its routing ports", () => {
    expect(() => new AgentRunService("/tmp/none", { lifecycleService: {} as never, agentRunManager: {} as never } as never)).toThrow("standaloneRuns");
    // autobyteus-80 SR-006: one run service per process; a run's peer and application owners are always asked.
    expect(() => new AgentRunService("/tmp/none", { lifecycleService: {} as never, agentRunManager: {} as never,
      standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS } as never)).toThrow("peerRunOf and applicationRunOf");
    expect(() => new AgentRunService("/tmp/none", { lifecycleService: {} as never, agentRunManager: {} as never,
      standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS, ...NO_ROUTED_RUNS } as never)).not.toThrow();
  });

  it("TeamRunService needs its routing ports (autobyteus-80 SR-006)", () => {
    expect(() => new TeamRunService({} as never)).toThrow("peerRunOf and applicationRunOf");
  });

  it("the Task service is the composition's: asked before it, it fails instead of answering unbound", () => {
    expect(() => getProjectTaskService()).toThrow("created by the composition");
  });

  it("a host without remote collaboration answers the discovery tools with the 'turned off' refusal", async () => {
    await expect(REMOTE_COLLABORATION_OFF_DISCOVERY.listPeerNodes()).resolves.toMatchObject({ accepted: false, code: "REMOTE_COLLABORATION_OFF" });
    await expect(REMOTE_COLLABORATION_OFF_DISCOVERY.listAvailableAgents("beta")).resolves.toMatchObject({ code: "REMOTE_COLLABORATION_OFF" });
  });
});
