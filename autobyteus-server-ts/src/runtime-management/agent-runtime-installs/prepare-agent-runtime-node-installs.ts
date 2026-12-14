import path from "node:path";
import { AgentRuntimeNodeInstalls } from "./agent-runtime-node-installs.js";
import { isTemporaryComputer, type AgentRuntimeInstallMode } from "./agent-runtime-node-policy.js";
import { nodePlatformKey } from "./private-node.js";

/**
 * DS-001, the first step of the studio server on an image node: opens the store (the five shims), puts its `bin`
 * first on this process's `PATH` (set once, never undone), and starts DS-002 in the background. Returns the node
 * installs, or null on user installs, or when the store cannot be opened (the node then runs as before).
 */
export const prepareAgentRuntimeNodeInstalls = (input: Readonly<{
  dataDir: string;
  /** The node policy's install mode (the composition root reads it). */
  installMode: AgentRuntimeInstallMode;
  isAutomatic: () => boolean;
}>): AgentRuntimeNodeInstalls | null => {
  if (input.installMode !== "node") return null;
  const startPath = process.env.PATH ?? "";
  const installs = new AgentRuntimeNodeInstalls({
    storeDir: path.join(input.dataDir, "agent-runtimes"),
    startPath,
    isAutomatic: input.isAutomatic,
    isTemporaryComputer,
    nodePlatformKey: nodePlatformKey(process.platform, process.arch),
  });
  try {
    installs.open();
  } catch (error) {
    console.warn("AGENT_RUNTIME_NODE_INSTALLS_UNAVAILABLE", error);
    return null;
  }
  process.env.PATH = [installs.layout.binDir, startPath].filter(Boolean).join(path.delimiter);
  void installs.reconcile();
  return installs;
};
