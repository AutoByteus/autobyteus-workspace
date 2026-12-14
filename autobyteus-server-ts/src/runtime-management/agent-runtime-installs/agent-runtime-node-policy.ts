import fs from "node:fs";
import { isDesktopEmbeddedNode } from "../../config/desktop-embedded-node.js";

/** Written by every AutoByteus image (Docker, WSL, computers) into its system part. */
const IMAGE_MARKER = "/opt/autobyteus/system-level";
/** Set to `1` by the host for a temporary computer's node only (C-8). */
export const TEMPORARY_COMPUTER_ENV = "AUTOBYTEUS_TEMPORARY_COMPUTER";

/** `user`: the user installs the agent runtimes (a desktop); `node`: the node installs them (an image node). */
export type AgentRuntimeInstallMode = "user" | "node";

type NodeFacts = Readonly<{ mode: AgentRuntimeInstallMode; temporary: boolean }>;

let facts: NodeFacts | null = null;

/** The one reader of the image marker and the temporary-computer flag; read once per process. */
const nodeFacts = (): NodeFacts => facts ??= {
  mode: fs.existsSync(IMAGE_MARKER) ? "node" : "user",
  temporary: process.env[TEMPORARY_COMPUTER_ENV] === "1",
};

export const agentRuntimeInstallMode = (): AgentRuntimeInstallMode => nodeFacts().mode;

/** A temporary computer's node: it uses its image's copies and installs nothing. */
export const isTemporaryComputer = (): boolean => nodeFacts().temporary;

/** Whether node installs install missing agent runtimes and update them automatically unless the owner turned it off. */
export const installsAgentRuntimesByDefault = (): boolean => nodeFacts().mode === "node" && !nodeFacts().temporary;

/** Whether this node checks and updates its agent runtimes: the desktop's own node, or a node with node installs that is not temporary. */
export const checksAgentRuntimes = (): boolean => isDesktopEmbeddedNode() || installsAgentRuntimesByDefault();

/** Tests: fixes the facts (null: read them again from this process). */
export const setAgentRuntimeNodeFactsForTests = (value: NodeFacts | null): void => { facts = value; };
