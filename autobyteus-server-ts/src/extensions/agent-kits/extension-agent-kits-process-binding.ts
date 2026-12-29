import { EXTENSION_AGENT_KITS_NOT_SET, type ExtensionAgentKitSource } from "./extension-agent-kits.js";
import type { ExtensionToolGateway } from "./extension-tool-gateway.js";

let processKits: ExtensionAgentKitSource | null = null;
let processGateway: ExtensionToolGateway | null = null;

/**
 * The host's Agent Kits, for those who resolve a run's tools and skills (the tool catalog, the native composer, every
 * `SkillService`), which are built apart from the host's composition. Set by that composition before a run can start;
 * a standalone application host sets `NO_EXTENSION_AGENT_KITS`.
 */
export const setProcessExtensionAgentKits = (kits: ExtensionAgentKitSource | null): void => {
  processKits = kits;
};

export const getProcessExtensionAgentKits = (): ExtensionAgentKitSource => {
  if (!processKits) throw new Error(EXTENSION_AGENT_KITS_NOT_SET);
  return processKits;
};

/** The studio's gateway, for the calls of extensions' tools. A host without extensions sets none: no run has such a tool. */
export const setProcessExtensionToolGateway = (gateway: ExtensionToolGateway | null): void => {
  processGateway = gateway;
};

export const getProcessExtensionToolGateway = (): ExtensionToolGateway => {
  if (!processGateway) throw new Error("Extensions' tools are not available on this server.");
  return processGateway;
};
