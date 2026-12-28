import path from "node:path";
import type { AgentDefinition } from "../../agent-definition/domain/models.js";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentSemanticMemory } from "../../agent-memory/services/agent-semantic-memory.js";
import { definitionFolderName } from "../../agent-memory/store/definition-folder-name.js";
import type { MemoryHome } from "../../agent-memory/store/memory-homes.js";

const EVERYONE = "Everyone (shared by all agents)";

/** An agent's name, with the team or org it belongs to: two agents of the same name stay apart. */
const nameOf = ({ name, ownerTeamName, ownerOrgName }: AgentDefinition): string => {
  const group = ownerTeamName ?? ownerOrgName;
  return group ? `${name} (${group})` : name;
};

/**
 * Whose a semantic memory folder is, in words (`owner`). Looked up at each search and never stored, so a rename shows
 * at once.
 */
export class MemoryOwners {
  constructor(
    private readonly folders: Pick<AgentSemanticMemory, "globalFolder" | "definitionIdOf">,
    private readonly definitions: () => Pick<AgentDefinitionService, "getAgentDefinitionById" | "getAgentDefinitionsWithTeamLocal">,
  ) {}

  /**
   * Whose a semantic memory folder of a home is. Never an error. A folder whose definition is gone or cannot be read
   * is named by its definition ID, as the folder says it, and by its own name when it says none.
   */
  async ownerOf(home: MemoryHome, folder: string): Promise<string> {
    if (folder === this.folders.globalFolder(home)) return EVERYONE;
    const definitionId = this.folders.definitionIdOf(folder);
    try {
      const definition = await this.definitionOf(folder, definitionId);
      if (definition) return nameOf(definition);
    } catch (error) {
      console.warn("MEMORY_OWNER_DEFINITION_UNREADABLE", {
        definitionId: definitionId ?? path.basename(folder), reason: error instanceof Error ? error.message : String(error),
      });
    }
    return definitionId ?? path.basename(folder);
  }

  /**
   * By its ID, which finds every kind of agent. A folder name that says no ID (application-bundled team agents have
   * long ones) is found among the listed definitions, team-local ones included.
   */
  private async definitionOf(folder: string, definitionId: string | null): Promise<AgentDefinition | null> {
    if (definitionId !== null) return this.definitions().getAgentDefinitionById(definitionId);
    const listed = await this.definitions().getAgentDefinitionsWithTeamLocal();
    return listed.find(({ id }) => id && definitionFolderName(id) === path.basename(folder)) ?? null;
  }
}
