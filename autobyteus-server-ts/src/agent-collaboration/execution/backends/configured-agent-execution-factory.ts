import { type AccountMove } from "../../../agent-execution/services/runtime-account-run-mover.js";
import { ConfiguredAgentExecutionHandle } from "./configured-agent-execution-handle.js";
import type { StoredModelStartChecks } from "../../../llm-management/services/run-model-selection-refusal.js";

export type ConfiguredAgentExecutionHandleInput = Omit<ConstructorParameters<typeof ConfiguredAgentExecutionHandle>[0], "storedModelChecks" | "accountMover">;

/** Creates a root's member agents, each with the host's stored-model checks (G-5), from the composition. */
export class ConfiguredAgentExecutionFactory {
  constructor(private readonly dependencies: Readonly<{ accountMover: AccountMove; storedModelChecks: StoredModelStartChecks }>) {
    if (!dependencies?.storedModelChecks) throw new Error("ConfiguredAgentExecutionFactory needs the stored-model checks.");
  }

  create(input: ConfiguredAgentExecutionHandleInput): ConfiguredAgentExecutionHandle {
    return new ConfiguredAgentExecutionHandle({ ...input, ...this.dependencies });
  }
}
