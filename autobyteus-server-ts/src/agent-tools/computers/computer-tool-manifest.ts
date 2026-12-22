import { getProcessComputerManager } from "../../computers/computer-process-binding.js";
import { ComputerRefusal } from "../../computers/computer-refusal.js";
import {
  buildCreateComputerSchema,
  buildDestroyComputerSchema,
  buildListComputersSchema,
  buildRunInComputerSchema,
  buildStopComputerSchema,
  ComputerToolArgumentError,
  CREATE_COMPUTER_TOOL_DESCRIPTION,
  CREATE_COMPUTER_TOOL_NAME,
  DESTROY_COMPUTER_TOOL_DESCRIPTION,
  DESTROY_COMPUTER_TOOL_NAME,
  LIST_COMPUTERS_TOOL_DESCRIPTION,
  LIST_COMPUTERS_TOOL_NAME,
  parseCreateComputerInput,
  parseDestroyComputerInput,
  parseListComputersInput,
  parseRunInComputerInput,
  parseStopComputerInput,
  RUN_IN_COMPUTER_TOOL_DESCRIPTION,
  RUN_IN_COMPUTER_TOOL_NAME,
  STOP_COMPUTER_TOOL_DESCRIPTION,
  STOP_COMPUTER_TOOL_NAME,
} from "./computer-tool-contract.js";

/** The asking run is the agent that calls the tool: it uses its own temporary computers and, unless an application runs it, the user's. */
const callerOf = (runId: string | null) => {
  if (!runId) throw new ComputerToolArgumentError("The computer tools need the calling run.");
  return { kind: "run" as const, runId };
};

/** A refusal as the tool result's error: its code (data-contract §1.4) and message. */
export const computerToolError = (error: unknown) => ({
  error: {
    code: error instanceof ComputerRefusal || error instanceof ComputerToolArgumentError ? error.code : "COMPUTER_TOOL_FAILED",
    message: error instanceof Error ? error.message : String(error),
  },
});

/** The one contract of each computer tool's two entry forms (native tool and MCP adapter). */
export const COMPUTER_TOOL_MANIFESTS = [
  {
    name: CREATE_COMPUTER_TOOL_NAME,
    description: CREATE_COMPUTER_TOOL_DESCRIPTION,
    parameterSchema: buildCreateComputerSchema(),
    parse: parseCreateComputerInput,
    execute: async (raw: unknown, runId: string | null) =>
      getProcessComputerManager().create(callerOf(runId), parseCreateComputerInput(raw)),
  },
  {
    name: RUN_IN_COMPUTER_TOOL_NAME,
    description: RUN_IN_COMPUTER_TOOL_DESCRIPTION,
    parameterSchema: buildRunInComputerSchema(),
    parse: parseRunInComputerInput,
    execute: async (raw: unknown, runId: string | null) => {
      const input = parseRunInComputerInput(raw);
      return getProcessComputerManager().runIn(callerOf(runId), input.selector, input.argv, input.timeoutSeconds);
    },
  },
  {
    name: STOP_COMPUTER_TOOL_NAME,
    description: STOP_COMPUTER_TOOL_DESCRIPTION,
    parameterSchema: buildStopComputerSchema(),
    parse: parseStopComputerInput,
    execute: async (raw: unknown, runId: string | null) =>
      getProcessComputerManager().stopIn(callerOf(runId), parseStopComputerInput(raw).selector),
  },
  {
    name: DESTROY_COMPUTER_TOOL_NAME,
    description: DESTROY_COMPUTER_TOOL_DESCRIPTION,
    parameterSchema: buildDestroyComputerSchema(),
    parse: parseDestroyComputerInput,
    execute: async (raw: unknown, runId: string | null) =>
      getProcessComputerManager().destroy(callerOf(runId), parseDestroyComputerInput(raw).computerId),
  },
  {
    name: LIST_COMPUTERS_TOOL_NAME,
    description: LIST_COMPUTERS_TOOL_DESCRIPTION,
    parameterSchema: buildListComputersSchema(),
    parse: parseListComputersInput,
    execute: async (raw: unknown, runId: string | null) => {
      parseListComputersInput(raw);
      return getProcessComputerManager().listUsable(callerOf(runId));
    },
  },
] as const;
