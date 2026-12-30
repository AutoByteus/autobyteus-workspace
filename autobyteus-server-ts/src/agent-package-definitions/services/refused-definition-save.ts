import type { DefinitionLoadIssue } from "../domain/agent-package-definition-types.js";
import type { AgentPackageDefinitions } from "./agent-package-definitions.js";

/** A save refused because the definition's own files on disk cannot be read; it has the load issue's code. */
class UnreadableDefinitionSaveError extends Error {
  readonly code: DefinitionLoadIssue["code"];

  constructor(issue: DefinitionLoadIssue) {
    super(`The definition's files cannot be read, so nothing was saved. ${issue.definitionPath}: ${issue.reason}`);
    this.name = "UnreadableDefinitionSaveError";
    this.code = issue.code;
  }
}

/**
 * Reports a refused file write of a Team or AgentOrg folder. Its files are read again now: when they are broken, the
 * error names the broken file and why, because no refresh helps until that file is fixed; otherwise it is the write's
 * own error. A definition without a folder of its own (org-owned, application-owned) keeps the write's error.
 */
export const refuseDefinitionSave = async (
  definitions: AgentPackageDefinitions,
  kind: "agent_team" | "agent_org",
  id: string,
  writeError: unknown,
): Promise<never> => {
  if (!definitions.store.folderLocation(kind, id)) throw writeError;
  await definitions.reloader.reloadFoldersNow(kind, [id]);
  const issue = definitions.store.getEntry(kind, id)?.issue;
  throw issue ? new UnreadableDefinitionSaveError(issue) : writeError;
};
