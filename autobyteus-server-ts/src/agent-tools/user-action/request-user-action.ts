import fs from "node:fs/promises";
import { parseUserActionRequest } from "@autobyteus/agent-presentation-contracts";
import { validateExplicitAbsoluteLocalReferenceFile } from "../../services/reference-files/absolute-local-reference-files.js";
import { requireRequestUserAction } from "./request-user-action-binding.js";

export const requestUserAction = async (args: unknown, agentRunId: string | null) => {
  const request = parseUserActionRequest(args);
  if (!agentRunId) throw new Error("Only an agent run can ask the user.");
  const { requests, computers } = requireRequestUserAction();
  if (request.action === "review_files") {
    for (const [index, path] of request.reference_files.entries()) {
      const invalid = validateExplicitAbsoluteLocalReferenceFile(path);
      if (invalid) throw new Error(`reference_files[${index}]: ${invalid}`);
      const file = await fs.stat(path).catch(() => null);
      if (!file?.isFile()) throw new Error(`reference_files[${index}]: no file at ${path}`);
    }
  }
  if (request.action === "other" && request.computer_id) {
    const usable = await computers.listUsable({ kind: "run", runId: agentRunId });
    if (!usable.computers.some(item => item.computerId === request.computer_id)) {
      throw new Error("computer_id must name a computer you can use.");
    }
  }
  const id = await requests.ask(agentRunId, request);
  return { request_id: id, message: "The user is asked. The answer comes as their next message. Finish your turn." };
};

export const requestUserActionError = (error: unknown) => ({
  error: { code: "USER_ACTION_REQUEST_REFUSED", message: error instanceof Error ? error.message : String(error) },
});
