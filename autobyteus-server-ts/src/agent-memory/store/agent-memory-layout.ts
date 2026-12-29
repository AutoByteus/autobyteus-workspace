import path from "node:path";
import type { AgentMemoryScope } from "../domain/agent-memory-location.js";
import type { AgentRunMemoryPlacement } from "../domain/agent-run-memory-placement.js";
import {
  createRootExecutionPhysicalScope,
  type RootExecutionPhysicalScope,
  type RootSubjectKind,
} from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { memoryHomesOf, type MemoryHomes } from "./memory-homes.js";

const normalizeRequiredString = (value: string, fieldName: string): string => {
  const normalized = value.trim();
  if (!normalized) {
    throw new Error(`${fieldName} is required.`);
  }
  return normalized;
};

const normalizePathSegment = (value: string, fieldName: string): string => {
  const normalized = normalizeRequiredString(value, fieldName);
  if (normalized.includes("/") || normalized.includes("\\") || normalized === "." || normalized === "..") {
    throw new Error(`${fieldName} is invalid.`);
  }
  return normalized;
};

const resolveSafePath = (rootDir: string, ...segments: string[]): string => {
  const root = path.resolve(rootDir);
  const candidate = path.resolve(root, ...segments);
  if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
    throw new Error("Invalid memory directory path.");
  }
  return candidate;
};

/** The only composer of run folder paths: each in the memory home the run lies in (`MemoryHomes`). */
export class AgentMemoryLayout {
  private readonly homes: MemoryHomes;

  constructor(memoryDir: string) {
    this.homes = memoryHomesOf(memoryDir);
  }

  /** The folders that hold the root runs of this kind: one in each memory home, the platform's first. */
  runRootDirPaths(kind: RootSubjectKind): string[] {
    return this.homes.list().map((home) => home.runRootDir(kind));
  }

  getStandaloneRunDirPath(agentRunId: string): string {
    return this.rootRunDirPath("agent", normalizePathSegment(agentRunId, "agentRunId"));
  }

  getTeamDirPath(scope: AgentMemoryScope): string {
    const rootTeamRunId = normalizePathSegment(scope.rootTeamRunId, "rootTeamRunId");
    const ancestors = scope.ancestorTeamRunIds.map((segment, index) => normalizePathSegment(segment, `ancestorTeamRunIds[${index}]`));
    return this.rootRunDirPath("agent_team", rootTeamRunId, ...ancestors);
  }

  getTeamAgentRunDirPath(scope: AgentMemoryScope, agentRunId: string): string {
    return resolveSafePath(
      this.getTeamDirPath(scope),
      normalizePathSegment(agentRunId, "agentRunId"),
    );
  }

  getOrgDirPath(orgRunId: string): string {
    return this.rootRunDirPath("agent_org", normalizePathSegment(orgRunId, "orgRunId"));
  }

  getRootExecutionDirPath(scopeInput: RootExecutionPhysicalScope): string {
    const scope = createRootExecutionPhysicalScope(scopeInput);
    const ancestors = scope.ancestorTeamRunIds.map((id, index) => normalizePathSegment(id, `ancestorTeamRunIds[${index}]`));
    switch (scope.root.rootSubjectKind) {
      case "agent_team":
      case "agent_org":
        return this.rootRunDirPath(scope.root.rootSubjectKind, normalizePathSegment(scope.root.rootRunId, "rootRunId"), ...ancestors);
      case "agent":
        // A run's memory is never inside another run (autobyteus-461, autobyteus-500 N6): an agent run has no members.
        throw new Error(`Agent run '${scope.root.rootRunId}' has no member memory; its own memory is its run folder.`);
    }
  }

  getRootedAgentRunDirPath(scope: RootExecutionPhysicalScope, agentRunId: string): string {
    return resolveSafePath(
      this.getRootExecutionDirPath(scope),
      normalizePathSegment(agentRunId, "agentRunId"),
    );
  }

  /** The memory directory of one agent at its placement (contract L1); the only composer of agent memory paths. */
  getAgentRunMemoryDirPath(placement: AgentRunMemoryPlacement, agentRunId: string): string {
    return this.getRootedAgentRunDirPath(placement.scope, agentRunId);
  }

  private rootRunDirPath(kind: RootSubjectKind, runId: string, ...below: string[]): string {
    return resolveSafePath(this.homes.ofRun(kind, runId).runRootDir(kind), runId, ...below);
  }
}
