/**
 * What one extension gives the agents that have it ticked (contract 8): the tools it declares and the folders of the
 * skills in its package. A skill folder is named, never opened: `skills` reads every `SKILL.md`. A run a person started
 * gets them from every ticked extension, an application's run only from one whose role serves applications.
 */
import { createDeclaredAgentToolSnapshot, type DeclaredAgentTool, type DeclaredAgentToolSnapshot } from "../../declared-agent-tools/declared-agent-tool.js";
import type { ExtensionRole } from "./extension-description.js";

/** The roles whose extension gives an application's agents its tools and skills too (autobyteus-961). */
const ROLES_SERVING_APPLICATIONS: readonly ExtensionRole[] = ["computer-engine"];

/** Which run asks: a person's (`general`) or an application's. The words are those of `profileKindOf`. */
export type AgentKitRunKind = "general" | "application";

/** A skill folder of a package; its name is the skill's name. */
export type PackagedSkillFolder = Readonly<{ name: string; path: string }>;

export type ExtensionAgentKit = Readonly<{
  extensionId: string;
  tools: readonly DeclaredAgentToolSnapshot[];
  skillFolders: readonly PackagedSkillFolder[];
  /** Whether an application's run gets them too. */
  servesApplications: boolean;
}>;

export const extensionAgentKit = (
  extensionId: string, tools: readonly DeclaredAgentTool[], skillFolders: readonly PackagedSkillFolder[],
  provides: ExtensionRole | null,
): ExtensionAgentKit => Object.freeze({
  extensionId,
  tools: Object.freeze(tools.map(createDeclaredAgentToolSnapshot)),
  skillFolders: Object.freeze(skillFolders.map((folder) => Object.freeze({ name: folder.name, path: folder.path }))),
  servesApplications: provides !== null && ROLES_SERVING_APPLICATIONS.includes(provides),
});
