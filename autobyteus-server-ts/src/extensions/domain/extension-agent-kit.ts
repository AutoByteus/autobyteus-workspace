/**
 * What one extension gives the agents that have it ticked (contract 8): the tools it declares and the folders of the
 * skills in its package. A skill folder is named, never opened: `skills` reads every `SKILL.md`.
 */
import { createDeclaredAgentToolSnapshot, type DeclaredAgentTool, type DeclaredAgentToolSnapshot } from "../../declared-agent-tools/declared-agent-tool.js";

/** A skill folder of a package; its name is the skill's name. */
export type PackagedSkillFolder = Readonly<{ name: string; path: string }>;

export type ExtensionAgentKit = Readonly<{
  extensionId: string;
  tools: readonly DeclaredAgentToolSnapshot[];
  skillFolders: readonly PackagedSkillFolder[];
}>;

export const extensionAgentKit = (
  extensionId: string, tools: readonly DeclaredAgentTool[], skillFolders: readonly PackagedSkillFolder[],
): ExtensionAgentKit => Object.freeze({
  extensionId,
  tools: Object.freeze(tools.map(createDeclaredAgentToolSnapshot)),
  skillFolders: Object.freeze(skillFolders.map((folder) => Object.freeze({ name: folder.name, path: folder.path }))),
});
