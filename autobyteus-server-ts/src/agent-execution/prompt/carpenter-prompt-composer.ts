import path from "node:path";
import type { AgentDefinition } from "../../agent-definition/domain/models.js";
import type { MemberExecutionContext } from "../../agent-collaboration/execution/domain/member-execution-context.js";
import type { RunSemanticMemoryFolders } from "../../agent-memory/services/agent-semantic-memory.js";
import { renderCollaborationSections } from "./collaboration-prompt-sections.js";
import type { RunProjectContext } from "../domain/run-project-context.js";
import {
  BASH_OPERATING_PRACTICE_SECTION,
  FILE_AND_DIRECTORY_PRACTICE_SECTION,
  renderAgentIdentitySection,
  renderEpisodicMemorySection,
  renderGlobalSemanticMemorySection,
  renderProjectSection,
  renderSemanticMemorySection,
  renderTeamInstructionSection,
  renderWorkingEnvironmentSection,
} from "./carpenter-prompt-sections.js";

export type SharedCarpenterPromptComposerInput = {
  agentDefinition: AgentDefinition;
  memberExecutionContext?: MemberExecutionContext | null;
  /** The Project the run was started under; its section is omitted when there is none. */
  project?: RunProjectContext | null;
  /** Absolute path to this agent's catalog in the run's memory home, or null to omit the section. */
  episodicCatalog: string | null;
  /**
   * The run's semantic memory folders (absolute). The agent's section precedes the global one. Every
   * agent has one; a folder is null only when it could not be prepared for this run (logged, DEC-015), and then this
   * run has no section for it.
   */
  semanticMemory: RunSemanticMemoryFolders;
};

const absolutePathOrNull = (value: string | null, label: string): string | null => {
  if (value !== null && !path.isAbsolute(value)) throw new Error(`${label} must be an absolute path.`);
  return value;
};

export type NativeCarpenterPromptComposerInput = SharedCarpenterPromptComposerInput & {
  workspaceRootPath: string;
};

const assertNoUnresolvedPlaceholders = (prompt: string): void => {
  if (/\{\{[^}]+\}\}/.test(prompt)) {
    throw new Error("Carpenter prompt contains an unresolved documentation placeholder.");
  }
};

const buildSharedCarpenterPromptSections = (
  input: SharedCarpenterPromptComposerInput,
): string[] => {
  if (!input.agentDefinition) {
    throw new Error("Agent definition is required to compose the carpenter prompt.");
  }

  const sections: string[] = [renderAgentIdentitySection(input.agentDefinition)];
  const member = input.memberExecutionContext;
  if (member) {
    // The agent's role (what it is), not whether it sits in a team run, picks its collaboration text.
    const teamInstruction = renderTeamInstructionSection(member.authoredEnclosingScopeInstruction);
    if (teamInstruction) sections.push(teamInstruction);
    sections.push(renderCollaborationSections(member));
  }
  if (input.project) sections.push(renderProjectSection(input.project));
  const catalog = absolutePathOrNull(input.episodicCatalog, "Episodic catalog");
  if (catalog !== null) sections.push(renderEpisodicMemorySection(catalog));
  const { sharedIn } = input.semanticMemory;
  const agentFolder = absolutePathOrNull(input.semanticMemory.agentFolder, "Semantic memory folder");
  const globalFolder = absolutePathOrNull(input.semanticMemory.globalFolder, "Semantic memory folder");
  if (agentFolder !== null) sections.push(renderSemanticMemorySection(agentFolder, sharedIn));
  if (globalFolder !== null) sections.push(renderGlobalSemanticMemorySection(globalFolder, sharedIn));
  return sections;
};

const finalizeCarpenterPrompt = (sections: string[]): string => {
  const prompt = sections.join("\n\n");
  assertNoUnresolvedPlaceholders(prompt);
  return prompt;
};

export const composeSharedCarpenterPrompt = (
  input: SharedCarpenterPromptComposerInput,
): string => finalizeCarpenterPrompt(buildSharedCarpenterPromptSections(input));

export const composeNativeAutoByteusPrompt = (
  input: NativeCarpenterPromptComposerInput,
): string => {
  const workspaceRootPath = input.workspaceRootPath?.trim() ?? "";
  if (!workspaceRootPath || !path.isAbsolute(workspaceRootPath)) {
    throw new Error("Agent workspace must be a non-blank absolute path.");
  }

  return finalizeCarpenterPrompt([
    ...buildSharedCarpenterPromptSections(input),
    renderWorkingEnvironmentSection(workspaceRootPath),
    BASH_OPERATING_PRACTICE_SECTION,
    FILE_AND_DIRECTORY_PRACTICE_SECTION,
  ]);
};
