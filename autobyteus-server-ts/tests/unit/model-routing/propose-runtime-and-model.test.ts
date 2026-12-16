import { afterEach, describe, expect, it, vi } from "vitest";
import { proposeRuntimeAndModel, PROPOSE_RUNTIME_AND_MODEL_NOT_ROUTER } from "../../../src/agent-tools/model-routing/propose-runtime-and-model-contract.js";
import type { ModelRouting } from "../../../src/model-routing/services/model-routing-binding.js";
import { ModelRoutingSessions } from "../../../src/model-routing/services/model-routing-sessions.js";
import { peerRefusalText } from "../../../src/remote-collaboration/domain/remote-refusals.js";
import { nodeFacts, testSessions, startRequest, validChoices } from "./model-routing-fixtures.js";

const routingWith = (sessions: ModelRoutingSessions) =>
  ({ sessions, agent: { storedRunId: async () => "router_run_1" } }) as unknown as ModelRouting;

describe("propose_runtime_and_model (DS-004)", () => {
  it("V53: explains a reader block, then accepts a correction for the same request", async () => {
    const sessions = testSessions();
    const session = sessions.openSession("req_1", startRequest(), nodeFacts());
    const routing = routingWith(sessions);
    const submit = (choices: unknown) => proposeRuntimeAndModel("router_run_1", { requestId: session.requestId, choices }, routing);
    const blocked = validChoices();
    blocked[0]!.model = "gpt-mini";
    await expect(submit(blocked)).resolves.toMatchObject({
      isError: true, text: expect.stringContaining("codex_app_server / gpt-mini is blocked until 2026-10-27 04:00 UTC (5-hour)"),
    });
    expect(sessions.isOpen(session.requestId)).toBe(true);
    await expect(submit(validChoices())).resolves.toMatchObject({ isError: false });
    await expect(session.outcome).resolves.toMatchObject({ kind: "chosen" });
  });

  it("accepts only the node's Model Router agent's run; validates and settles through the sessions", async () => {
    const sessions = testSessions();
    const session = sessions.openSession("req_1", startRequest(), nodeFacts());
    const routing = routingWith(sessions);
    await expect(proposeRuntimeAndModel("another_run", { requestId: "req_1", choices: validChoices() }, routing))
      .resolves.toEqual({ text: PROPOSE_RUNTIME_AND_MODEL_NOT_ROUTER, isError: true });
    await expect(proposeRuntimeAndModel("router_run_1", { requestId: "req_1", choices: "none" }, routing)).resolves.toMatchObject({ isError: true });
    await expect(proposeRuntimeAndModel("router_run_1", { requestId: "req_1", choices: validChoices() }, routing))
      .resolves.toEqual({ text: "Accepted: 2 choices for runtime request req_1.", isError: false });
    await expect(session.outcome).resolves.toMatchObject({ kind: "chosen" });
    await expect(proposeRuntimeAndModel("router_run_1", { requestId: "req_1", choices: validChoices() }, null)).resolves.toMatchObject({ isError: true });
  });
});

describe("peer refusals", () => {
  it("A words a peer's refusals with the peer's Model Routing state (supplement § 6) and a router failure (§ 5)", () => {
    expect(peerRefusalText("docker-1", "NO_DEFAULT_RUNTIME", "There is no default runtime configured for the target agent team SET", undefined, { modelRouting: { state: "off" } }))
      .toBe('There is no default runtime configured for the target agent team SET on node "docker-1", and Model Routing is off on node "docker-1".');
    expect(peerRefusalText("docker-1", "AGENT_CANNOT_RUN", "gpt-sol is blocked until 2026-10-30 20:57 UTC (weekly).", { kind: "agent", name: "Coder" },
      { modelRouting: { state: "not_active", reason: "the router has no runtime/model" } }))
      .toBe('The Agent Coder on node "docker-1" cannot run there: gpt-sol is blocked until 2026-10-30 20:57 UTC (weekly), and the Model Router on node "docker-1" is not usable (the router has no runtime/model).');
    expect(peerRefusalText("docker-1", "MODEL_ROUTER_FAILED", "no valid answer within 40 seconds", { kind: "agent_team", name: "SET" }, { agentName: "implementation_engineer" }))
      .toBe('The Model Router on node "docker-1" could not choose a runtime for implementation_engineer: no valid answer within 40 seconds.');
  });
});
