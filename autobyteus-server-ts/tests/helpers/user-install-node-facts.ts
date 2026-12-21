import { isDesktopEmbeddedNode } from "../../src/config/desktop-embedded-node.js";
import type * as NodePolicy from "../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";

/**
 * The agent-runtime node policy with this process's node facts pinned to user installs on a node that is not a
 * temporary computer: a desktop or standalone node, not an AutoByteus image. The policy's rules stay its own; only the
 * facts it reads from the host (`/opt/autobyteus/system-level`, `AUTOBYTEUS_TEMPORARY_COMPUTER`) are fixed. A suite
 * about such a node uses it, so the host it runs on decides nothing: on an image host the real facts turned the runtime
 * switch on by default and made every update pass check the agent runtimes against the real npm registry
 * (autobyteus-149). The image node's own defaults are covered by
 * `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts`,
 * `tests/unit/update-notifications/update-automation-settings-service.test.ts` ("autobyteus-344 C-8") and
 * `tests/unit/compositions/update-notifications-composition.test.ts`.
 *
 *   vi.mock("../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js", async (original) =>
 *     (await import("../../helpers/user-install-node-facts.js")).withUserInstallNodeFacts(await original()));
 */
export const withUserInstallNodeFacts = (policy: typeof NodePolicy): typeof NodePolicy => {
  const facts: NodePolicy.AgentRuntimeNodeFacts = { mode: "user", temporary: false };
  return {
    ...policy,
    agentRuntimeInstallMode: () => facts.mode,
    isTemporaryComputer: () => facts.temporary,
    installsAgentRuntimesByDefault: () => policy.installsAgentRuntimesByDefaultOf(facts),
    checksAgentRuntimes: () => policy.checksAgentRuntimesOf(facts, isDesktopEmbeddedNode()),
  };
};
