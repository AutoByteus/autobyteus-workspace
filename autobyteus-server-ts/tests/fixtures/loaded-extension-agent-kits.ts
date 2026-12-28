/**
 * The real Agent Kits over extensions that are installed only in name: which run gets which kit is the product's rule,
 * so a test of a caller does not restate it in a stub.
 */
import path from "node:path";
import { readDeclaredAgentTools } from "../../src/declared-agent-tools/declared-agent-tool.js";
import { ExtensionAgentKits } from "../../src/extensions/agent-kits/extension-agent-kits.js";
import { extensionAgentKit } from "../../src/extensions/domain/extension-agent-kit.js";
import type { ExtensionRole } from "../../src/extensions/domain/extension-description.js";

/** A tool by its name, without arguments, or with the arguments a test declares. */
export type TestKitTool = string | Readonly<{ name: string; inputSchema: Record<string, unknown> }>;
/** `skills`: the folders of its skills; a skill has its folder's name. */
export type TestKitExtension = Readonly<{
  id: string; tools: readonly TestKitTool[]; skills?: readonly string[]; provides?: ExtensionRole;
}>;

export const loadedExtensionAgentKits = async (installed: readonly TestKitExtension[]): Promise<ExtensionAgentKits> => {
  const kits = new ExtensionAgentKits();
  await kits.load({
    installedIds: async () => installed.map((extension) => extension.id),
    agentKitOf: async (id) => {
      const extension = installed.find((candidate) => candidate.id === id)!;
      const tools = readDeclaredAgentTools(extension.tools.map((tool) => {
        const { name, inputSchema } = typeof tool === "string" ? { name: tool, inputSchema: { type: "object", properties: {} } } : tool;
        return { name, description: `Says ${name}.`, inputSchema };
      }));
      const skillFolders = (extension.skills ?? []).map((folder) => ({ name: path.basename(folder), path: folder }));
      return extensionAgentKit(id, tools, skillFolders, extension.provides ?? null);
    },
    onAgentKitMayHaveChanged: () => () => undefined,
  });
  return kits;
};
