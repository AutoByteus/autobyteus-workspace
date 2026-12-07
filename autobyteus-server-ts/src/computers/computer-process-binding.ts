import type { ComputerManager } from "./computer-manager.js";

let processManager: ComputerManager | null = null;

/**
 * The studio's computer manager, for the computer tools (registered statically in the tool registry and the Agent
 * Tools MCP, before the studio is composed). Bound by the studio composition before the server serves; released at
 * close. A tool call with none refuses loudly (`getProcessComputerManager`).
 */
export const bindProcessComputerManager = (manager: ComputerManager | null): void => {
  processManager = manager;
};

export const getProcessComputerManager = (): ComputerManager => {
  if (!processManager) throw new Error("Computers are not available on this server.");
  return processManager;
};
