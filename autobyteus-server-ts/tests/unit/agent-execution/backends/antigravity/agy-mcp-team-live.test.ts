import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeAll, expect, it, onTestFinished } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { AgyAgentRunBackendFactory } from "../../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.js";
import { createAgentToolsMcpHost } from "../../../../../src/agent-tools/mcp/agent-tools-mcp-host.js";
import { PublishedArtifactPublicationService } from "../../../../../src/services/published-artifacts/published-artifact-publication-service.js";
import { testMemberExecutionContext } from "../../../../fixtures/current-team-run-fixtures.js";
import { AgentRunEventType } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { MemberCollaborationContext, MemberExecutionContext } from "../../../../../src/agent-collaboration/execution/domain/member-execution-context.js";
import { createAgentOrgRootExecutionIdentity, createCollaborationMemberExecutionIdentity } from "../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { OFF_DISCOVERY } from "../../../../helpers/explicit-host-collaborators.js";
import { AGY_LIVE_MODEL, requireOfferedAgyModel } from "../../../../e2e/helpers/agy-live-model.js";
import { SendMessageToDispatcher } from "../../../../../src/agent-communication/services/send-message-to-dispatcher.js";

// Model: the shared live AGY model (`tests/e2e/helpers/agy-live-model.ts`: AGY_E2E_MODEL, default gemini-4-hydrogen-medium),
// given to the run directly (no fallback is possible); with AGY_LIVE=1 the file fails before any run when the installed agy
// does not offer it (autobyteus-706).
beforeAll(async () => { if (process.env.AGY_LIVE === "1") await requireOfferedAgyModel(); }, 60_000);

const runScopedMcpMessage = async (kind: "team" | "org") => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "agy-team-mcp-live-"));
  const workspace = path.join(base, "workspace");
  await fs.mkdir(workspace);
  const deliveries: unknown[] = [];
  const deliver = async (message: unknown) => { deliveries.push(message); return { accepted: true, agentRunId: `${kind}-recipient-run` }; };
  const member = kind === "team"
    ? testMemberExecutionContext({ rootTeamRunId: "team-live-root", memberAddress: "/coordinator",
      agentRunId: "team-live-member", teamInstruction: "You coordinate this team.", deliverInterAgentMessage: deliver })
    : (() => {
      const root = createAgentOrgRootExecutionIdentity("org-live-root");
      return new MemberExecutionContext({ teamScoped: true, collaborationRole: "team_member", inOrganization: false, identity: createCollaborationMemberExecutionIdentity({ root,
        memberAddress: "/coordinator", agentRunId: "org-live-member" }),
      authoredEnclosingScopeInstruction: "You coordinate this organization.",
      collaboration: new MemberCollaborationContext({ deliverLogicalMessage: deliver }),
      tasks: { root, delegationSource: async () => { throw new Error("unused"); }, ownedTaskOf: () => null,
        submitTaskResult: async () => { throw new Error("unused"); },
        reviewTaskResult: async () => { throw new Error("unused"); } } });
    })();
  // The composition root creates the process send_message_to dispatcher (SR-047 step 8); this test builds its Agent Tools host
  // by hand, so it creates one with no Task relations: a recipient address is delivered through the member's own context
  // (`deliver` above), as in the product (autobyteus-717).
  onTestFinished(SendMessageToDispatcher.setProcessInstance(new SendMessageToDispatcher({ globalRouter: {} as never,
    tree: { collaborationTreeOf: () => ({ resolve: async () => null }) } as never })));
  const host = createAgentToolsMcpHost({ peerDiscovery: OFF_DISCOVERY, loggingConfig: {
    pinoLogLevel: "silent", httpAccessLogMode: "off", includeNoisyHttpAccessRoutes: false, scopedLogLevelOverrides: [],
  } });
  const authority = host.sessionAuthorities.begin({ scopeIdentity: "agy-team-live" }).complete({
    executionCapabilities: { publishedArtifactPublisher: new PublishedArtifactPublicationService(), applicationAgentTools: null },
    assertExecutionCapabilitiesReady: () => undefined,
  });
  await host.listen();
  const runId = `${kind}-live-member`;
  const marker = `MCP-MARKER-${kind.toUpperCase()}-5127`;
  const config = new AgentRunConfig({ agentDefinitionId: "agy-member-definition", llmModelIdentifier: AGY_LIVE_MODEL,
    autoExecuteTools: true, workspaceId: "workspace", memoryDir: path.join(base, "memory"),
    runtimeKind: RuntimeKind.ANTIGRAVITY_CLI,
    memberExecutionContext: member });
  const factory = new AgyAgentRunBackendFactory(
    { getAgentDefinitionById: async () => ({ name: "MCP team member", description: "Team messenger.",
      instructions: "When asked, call the AutoByteus send_message_to tool exactly once.", toolNames: ["send_message_to"], skillNames: [] }) } as never,
    { resolveSkillScope: () => "CONFIGURED", resolveConfiguredSkillBindingsForAgent: () => [] } as never,
    { resolveWorkingDirectory: async () => workspace } as never,
    authority.runSessions,
  );
  const backend = await factory.beginPreparation({ kind: "new", config: config, runId: runId }).prepare();
  const events: { eventType: AgentRunEventType; payload: Record<string, unknown> }[] = [];
  backend.subscribeToSourceEventBatches((batch) => { events.push(...batch); });
  try {
    const dispatch = await backend.dispatchUserInput({ kind: "start_turn", message: new AgentInputUserMessage(
      `Use the AutoByteus agent tools MCP send_message_to tool to send '${marker}' to recipient_address /recipient. Report the tool's result.`) });
    expect(dispatch.forwarded).toBe(true);
    for (let attempt = 0; attempt < 180 && !events.some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED); attempt++)
      await new Promise((resolve) => setTimeout(resolve, 500));
    const report = { base, deliveries, dispatch, events };
    // The evidence folder: AGY_LIVE_EVIDENCE_DIR, else a temp folder (the ticket folder it named was archived; autobyteus-717).
    const evidenceDir = path.resolve(process.env["AGY_LIVE_EVIDENCE_DIR"] ?? path.join(os.tmpdir(), "agy-mcp-team-live-evidence"));
    await fs.mkdir(evidenceDir, { recursive: true });
    await fs.writeFile(path.join(evidenceDir, `agy-mcp-${kind}-live.json`), JSON.stringify(report, null, 2));
    expect(events.some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED)).toBe(true);
    expect(deliveries).toHaveLength(1);
    expect(JSON.stringify(deliveries[0])).toContain(marker);
  } finally {
    await backend.terminate();
    authority.close();
    await host.close();
  }
};

it.skipIf(process.env.AGY_LIVE !== "1")("calls real scoped AutoByteus MCP send_message_to from an AGY team member", () => runScopedMcpMessage("team"), 240_000);
it.skipIf(process.env.AGY_LIVE !== "1")("calls real scoped AutoByteus MCP send_message_to from an AGY org member", () => runScopedMcpMessage("org"), 240_000);
