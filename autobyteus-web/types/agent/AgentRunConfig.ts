import type { BuilderPageId } from '~/utils/builder/builderPages';
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata';

export type AgentRuntimeKind = string;
export const DEFAULT_AGENT_RUNTIME_KIND: AgentRuntimeKind = 'autobyteus';


/** A run started in a builder page; `title` names who it is about and is the run's title, null for nobody. */
export interface BuilderStart {
  page: BuilderPageId;
  title: string | null;
}

/**
 * Configuration for a running agent run.
 * 
 * Each agent run has its own config that is:
 * - Editable before the first message is sent
 * - Locked (isLocked=true) after the first message
 */
export interface AgentRunConfig {
  /** ID of the agent definition this run is based on */
  agentDefinitionId: string;
  
  /** Display name of the agent (from definition) */
  agentDefinitionName: string;

  /** Optional avatar URL for the selected agent definition */
  agentAvatarUrl?: string | null;
  
  /** LLM model identifier (e.g., 'gpt-4-turbo', 'claude-3-sonnet') */
  llmModelIdentifier: string;

  /** Runtime backend used for this run (e.g. local runtime or codex app server). */
  runtimeKind: AgentRuntimeKind;
  
  /** Deterministic workspace metadata ID if a filesystem workspace is attached. */
  workspaceId: string | null;

  /** Workspace root/display metadata associated with workspaceId; does not imply file-explorer acquisition. */
  workspaceMetadata: WorkspaceMetadata | null;
  
  /** Whether to auto-execute tool calls without user confirmation */
  autoExecuteTools: boolean;

  /** projects-left-navigation: the Project a run started from New chat is started under (REQ-004); its local placement. */
  projectId?: string | null;

  /** autobyteus-927: set for a run started in a builder page, and sent with its creation like `projectId`. */
  builderStart?: BuilderStart | null;

  /** 
   * Whether this config is locked (read-only).
   * Set to true after the first message is sent to the backend.
   */
  isLocked: boolean;
  
  /**
   * Model-specific runtime configuration (e.g., thinking_level for Gemini).
   * Schema is defined by the model's configSchema.
   */
  llmConfig?: Record<string, unknown> | null;

}
