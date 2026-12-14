import fs from "node:fs";
import { isDesktopEmbeddedNode } from "../../config/desktop-embedded-node.js";

/** Written by every AutoByteus image (Docker, WSL, computers) into its system part. */
const IMAGE_MARKER = "/opt/autobyteus/system-level";
/** Set to `1` by the host for a temporary computer's node only (C-8). */
export const TEMPORARY_COMPUTER_ENV = "AUTOBYTEUS_TEMPORARY_COMPUTER";

/** `user`: the user installs the agent runtimes (a desktop); `node`: the node installs them (an image node). */
export type AgentRuntimeInstallMode = "user" | "node";

/** What the node policy decides from: the install mode and whether this node is a temporary computer's. */
export type AgentRuntimeNodeFacts = Readonly<{ mode: AgentRuntimeInstallMode; temporary: boolean }>;

/** The rule: node installs where the image marker exists; temporary where the host set the flag to `1`. */
export const agentRuntimeNodeFactsOf = (input: Readonly<{
  markerExists: boolean;
  environment: Readonly<Record<string, string | undefined>>;
}>): AgentRuntimeNodeFacts => ({
  mode: input.markerExists ? "node" : "user",
  temporary: input.environment[TEMPORARY_COMPUTER_ENV] === "1",
});

/** Node installs on a node that is not temporary install and update automatically unless the owner turned it off. */
export const installsAgentRuntimesByDefaultOf = (facts: AgentRuntimeNodeFacts): boolean =>
  facts.mode === "node" && !facts.temporary;

/** The desktop's own node, or a node with node installs that is not temporary, checks its agent runtimes. */
export const checksAgentRuntimesOf = (facts: AgentRuntimeNodeFacts, desktopEmbeddedNode: boolean): boolean =>
  desktopEmbeddedNode || installsAgentRuntimesByDefaultOf(facts);

let facts: AgentRuntimeNodeFacts | null = null;

/** The one reader of the image marker and the temporary-computer flag; read once per process. */
const nodeFacts = (): AgentRuntimeNodeFacts =>
  facts ??= agentRuntimeNodeFactsOf({ markerExists: fs.existsSync(IMAGE_MARKER), environment: process.env });

export const agentRuntimeInstallMode = (): AgentRuntimeInstallMode => nodeFacts().mode;

/** A temporary computer's node: it uses its image's copies and installs nothing. */
export const isTemporaryComputer = (): boolean => nodeFacts().temporary;

/** Whether node installs install missing agent runtimes and update them automatically unless the owner turned it off. */
export const installsAgentRuntimesByDefault = (): boolean => installsAgentRuntimesByDefaultOf(nodeFacts());

/** Whether this node checks and updates its agent runtimes. */
export const checksAgentRuntimes = (): boolean => checksAgentRuntimesOf(nodeFacts(), isDesktopEmbeddedNode());
