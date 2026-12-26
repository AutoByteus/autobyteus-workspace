import type { ApplicationExecutionContext } from "@autobyteus/application-sdk-contracts";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { MemberExecutionContext } from "../../agent-collaboration/execution/domain/member-execution-context.js";
import type { RunProjectContext } from "./run-project-context.js";

export class AgentRunConfig {
  readonly agentDefinitionId: string;
  readonly llmModelIdentifier: string;
  readonly autoExecuteTools: boolean;
  readonly workspaceId: string | null;
  readonly memoryDir: string | null;
  readonly llmConfig: Record<string, unknown> | null;
  readonly runtimeKind: RuntimeKind;
  readonly memberExecutionContext: MemberExecutionContext | null;
  readonly applicationExecutionContext: ApplicationExecutionContext | null;
  /** The Project the run (or its root Team run) was started under, told to the run in its instructions (REQ-006). */
  readonly project: RunProjectContext | null;

  constructor(input: {
    agentDefinitionId: string;
    llmModelIdentifier: string;
    autoExecuteTools: boolean;
    workspaceId?: string | null;
    memoryDir?: string | null;
    llmConfig?: Record<string, unknown> | null;
    runtimeKind: RuntimeKind;
    memberExecutionContext?: MemberExecutionContext | null;
    applicationExecutionContext?: ApplicationExecutionContext | null;
    project?: RunProjectContext | null;
  }) {
    this.agentDefinitionId = input.agentDefinitionId;
    this.llmModelIdentifier = input.llmModelIdentifier;
    this.autoExecuteTools = input.autoExecuteTools;
    this.workspaceId = input.workspaceId ?? null;
    this.memoryDir = input.memoryDir ?? null;
    this.llmConfig = input.llmConfig ?? null;
    this.runtimeKind = input.runtimeKind;
    this.memberExecutionContext = input.memberExecutionContext ?? null;
    this.applicationExecutionContext = input.applicationExecutionContext ?? null;
    this.project = input.project ?? null;
  }

  /** The same run configuration with another memory directory. */
  withMemoryDir(memoryDir: string): AgentRunConfig {
    return new AgentRunConfig({ ...this, memoryDir });
  }
}

/**
 * Which rules a run runs with (autobyteus-80, DEC-007): `general` for the runs a person starts, `application` for the
 * runs an application started (and the members of its teams). Fixed for the run's whole life.
 */
export type AgentRunExecutionProfileKind = "general" | "application";

/**
 * The one rule (autobyteus-80): a run started for an application's binding (its config, persisted in its metadata,
 * carries `applicationExecutionContext`) runs with the Application profile; every other run with the General profile.
 * The run's own record decides, never the caller, so a restore can never pick the other profile. It decides the run's
 * profile and which extensions' tools and skills the run gets (autobyteus-961).
 */
export const profileKindOf = (
  config: Pick<AgentRunConfig, "applicationExecutionContext">,
): AgentRunExecutionProfileKind => config.applicationExecutionContext ? "application" : "general";
