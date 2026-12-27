import { ensureListAvailableAgentRuntimesToolRegistered } from "./list-available-agent-runtimes-tool.js";
import { ensureProposeRuntimeAndModelToolRegistered } from "../model-routing/propose-runtime-and-model-tool.js";
import { ensureSwitchAgentRuntimeAccountToolRegistered } from "./switch-agent-runtime-account-tool.js";

/**
 * The opt-in agent runtimes tools (the list, and the switch of a runtime's account, autobyteus-979) and the Model
 * Router's one answer tool (autobyteus-32; one tool for every runtime request since autobyteus-771) in the tool registry
 * (so they appear in the tool picker; an agent gets one only when its definition lists it).
 */
export function registerAgentRuntimesTools(): void {
  ensureListAvailableAgentRuntimesToolRegistered();
  ensureSwitchAgentRuntimeAccountToolRegistered();
  ensureProposeRuntimeAndModelToolRegistered();
}
