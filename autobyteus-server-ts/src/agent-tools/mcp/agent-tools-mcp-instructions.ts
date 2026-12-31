import type { RuntimeAgentToolExposure } from "../../agent-execution/shared/runtime-agent-tool-exposure.js";

// Codex shows only the first 250 characters with the tools' namespace.
const instructions = "When you need the user (an answer, a decision, a sign-in, a look at a file), call request_user_action instead of asking in your reply; only then do they see that you wait. Other tools: search memory, message agents, delegate tasks.";

export const serverInstructions = (exposure: RuntimeAgentToolExposure) =>
  exposure.requestUserActionEnabled ? { instructions } : {};
