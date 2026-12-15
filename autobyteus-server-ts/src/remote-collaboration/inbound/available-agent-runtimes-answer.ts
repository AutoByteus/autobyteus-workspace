import type { AvailableAgentRuntimesReport } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { AvailableAgentRuntimesHandler, PeerHandlerRefusal } from "../channel/peer-gateway.js";
import { REMOTE_REFUSAL } from "../domain/remote-refusals.js";
import type { AvailableAgentRuntimesRequest } from "../domain/remote-requests.js";

/**
 * A peer asks what this node can run now (autobyteus-771 DEC-017): this node's own `list_available_agent_runtimes` answer,
 * read live (read-only; nothing is created or written). With `runtime`, that runtime's models with their settings. A
 * runtime this node cannot read is refused with this node's words.
 */
export class AvailableAgentRuntimesAnswer implements AvailableAgentRuntimesHandler {
  constructor(private readonly dependencies: Readonly<{
    /** This node's report (the tool's read): the report, this node's words for a runtime it cannot read, or null when not composed. */
    read(runtime: string | undefined): Promise<AvailableAgentRuntimesReport | string | null>;
  }>) {}

  async list(request: AvailableAgentRuntimesRequest): Promise<Readonly<{ accepted: true; report: AvailableAgentRuntimesReport }> | PeerHandlerRefusal> {
    const report = await this.dependencies.read(request.runtime);
    if (report === null) return { accepted: false, code: REMOTE_REFUSAL.BAD_REQUEST, message: "This node does not report its agent runtimes." };
    if (typeof report === "string") return { accepted: false, code: REMOTE_REFUSAL.BAD_REQUEST, message: report };
    return Object.freeze({ accepted: true as const, report });
  }
}
