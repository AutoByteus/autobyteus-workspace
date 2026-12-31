import fs from "node:fs/promises";
import { parseUserActionRequest } from "@autobyteus/agent-presentation-contracts";
import { validateExplicitAbsoluteLocalReferenceFile } from "../../services/reference-files/absolute-local-reference-files.js";
import { requireRequestUserAction } from "./request-user-action-binding.js";

export const requestUserAction = async (args: unknown, agentRunId: string | null) => {
  const request = parseUserActionRequest(args);
  if (!agentRunId) throw new Error("The user can't be asked from here. Say in your reply what you need.");
  const { requests, computers } = requireRequestUserAction();
  if (request.action === "review" && request.reference_files) {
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
  const { requestId, replaced } = await requests.ask(agentRunId, request);
  const message = "The user is asked. Their answer is their next message. End your turn now.";
  return { request_id: requestId, message: replaced
    ? message + " This replaced your earlier request, which the user has not answered. If you still need it, ask it again after this answer."
    : message };
};

export const requestUserActionError = (error: unknown) => ({
  error: { code: "USER_ACTION_REQUEST_REFUSED", message: error instanceof Error ? error.message : String(error) },
});
