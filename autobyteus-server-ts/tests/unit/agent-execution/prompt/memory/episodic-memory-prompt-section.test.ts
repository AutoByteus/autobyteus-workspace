import { describe, expect, it } from "vitest";
import { AgentDefinition } from "../../../../../src/agent-definition/domain/models.js";
import {
  composeNativeAutoByteusPrompt,
  composeSharedCarpenterPrompt,
} from "../../../../../src/agent-execution/prompt/carpenter-prompt-composer.js";

const catalog = "/memory/episodic/agent/catalog.md";
const section = "## Episodic Memory\n\nYour episodic memory is what happened in your earlier runs. The system lists them in `/memory/episodic/agent/catalog.md`, newest last, each with the path of its Work Journal.";
const input = {
  agentDefinition: new AgentDefinition({ name: "Agent", description: "Writes.", instructions: "Write." }),
  project: { projectId: "project_abc", name: "Marketing" },
  semanticMemory: { agentFolder: "/memory/semantic/agent", globalFolder: "/memory/semantic-global", sharedIn: "node" },
  workspaceRootPath: "/work",
} as const;

describe.each([
  ["shared", composeSharedCarpenterPrompt],
  ["native", composeNativeAutoByteusPrompt],
] as const)("%s episodic memory section", (_, compose) => {
  it("inserts only the approved text between Project and Semantic Memory when there is a catalog", () => {
    const first = compose({ ...input, episodicCatalog: null });
    const later = compose({ ...input, episodicCatalog: catalog });
    expect(first).not.toContain("## Episodic Memory");
    expect(first).toContain("ask the user before working on another Project.\n\n## Semantic Memory\n");
    expect(later).toBe(first.replace("## Semantic Memory\n", `${section}\n\n## Semantic Memory\n`));
  });

  it("rejects a relative catalog path", () => {
    expect(() => compose({ ...input, episodicCatalog: "episodic/agent/catalog.md" }))
      .toThrow("Episodic catalog must be an absolute path.");
  });
});
