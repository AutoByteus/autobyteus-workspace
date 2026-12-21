import { registerToolClass } from "autobyteus-ts/tools/tool-meta.js";
import { delegatedAgentTools } from "./agent-runtime-model-contract.js";
import { delegatedAgentToolClass } from "./delegated-agents-tools.js";

export const isDelegatedAgentTool = (name: string) => delegatedAgentTools.some(tool => tool.name === name);

export function registerDelegatedAgentsTools(): void {
  for (const entry of delegatedAgentTools) registerToolClass(delegatedAgentToolClass(entry));
}
