/**
 * The real Agent Kits over extensions that are installed only in name: which run gets which kit is the product's rule,
 * so a test of a caller does not restate it in a stub.
 */
import { readDeclaredAgentTools } from "../../src/declared-agent-tools/declared-agent-tool.js";
import { ExtensionAgentKits } from "../../src/extensions/agent-kits/extension-agent-kits.js";
import { extensionAgentKit } from "../../src/extensions/domain/extension-agent-kit.js";
import type { ExtensionRole } from "../../src/extensions/domain/extension-description.js";

export type TestKitExtension = Readonly<{ id: string; tools: readonly string[]; provides?: ExtensionRole }>;

export const loadedExtensionAgentKits = async (installed: readonly TestKitExtension[]): Promise<ExtensionAgentKits> => {
  const kits = new ExtensionAgentKits();
  await kits.load({
    installedIds: async () => installed.map((extension) => extension.id),
    agentKitOf: async (id) => {
      const extension = installed.find((candidate) => candidate.id === id)!;
      const tools = readDeclaredAgentTools(extension.tools.map((name) => (
        { name, description: `Says ${name}.`, inputSchema: { type: "object", properties: {} } })));
      return extensionAgentKit(id, tools, [], extension.provides ?? null);
    },
    onAgentKitMayHaveChanged: () => () => undefined,
  });
  return kits;
};
