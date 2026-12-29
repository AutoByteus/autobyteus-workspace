export type AgentPackageImportSourceKind = "LOCAL_PATH" | "GITHUB_REPOSITORY";

type AgentPackageSourceKind = "BUILT_IN" | AgentPackageImportSourceKind;

export type AgentPackageImportInput = {
  sourceKind: AgentPackageImportSourceKind;
  source: string;
};

export type AgentPackageSummary = {
  sharedAgentCount: number;
  teamLocalAgentCount: number;
  agentTeamCount: number;
  applicationCount: number;
};

type AgentPackageUpdateStatus =
  | "NOT_APPLICABLE"
  | "RELOAD_AVAILABLE"
  | "NOT_CHECKED"
  | "UNKNOWN"
  | "UP_TO_DATE"
  | "UPDATE_AVAILABLE"
  | "CHECK_FAILED"
  | "UPDATE_FAILED";

export type AgentPackageGitHubSourceMetadata = {
  defaultBranch: string | null;
  installedRevision: string | null;
  latestRevision: string | null;
  latestCheckedAt: string | null;
  updateStatus: AgentPackageUpdateStatus;
  lastError: string | null;
};

export type AgentPackageSourceMetadata = {
  github: AgentPackageGitHubSourceMetadata | null;
};

export type AgentPackageUpdateInfo = {
  status: AgentPackageUpdateStatus;
  canCheck: boolean;
  canUpdate: boolean;
  canReload: boolean;
  message: string;
  installedRevision: string | null;
  latestRevision: string | null;
  checkedAt: string | null;
  lastError: string | null;
};

/** Whether the server is watching this package's definition folders (null when no folder watcher runs). */
export type AgentPackageAutoRefresh = {
  state: "WATCHING" | "FOLDER_MISSING" | "UNAVAILABLE";
  message: string | null;
};

export type AgentPackage = AgentPackageSummary & {
  packageId: string;
  displayName: string;
  path: string;
  sourceKind: AgentPackageSourceKind;
  source: string;
  isDefault: boolean;
  isRemovable: boolean;
  managedInstallPath: string | null;
  updateInfo: AgentPackageUpdateInfo;
  autoRefresh: AgentPackageAutoRefresh | null;
};

export type AgentPackageRecord = {
  packageId: string;
  rootPath: string;
  sourceKind: AgentPackageImportSourceKind;
  source: string;
  normalizedSource: string;
  managedInstallPath: string | null;
  sourceMetadata: AgentPackageSourceMetadata | null;
  createdAt: string;
  updatedAt: string;
};

export type ManagedGitHubInstallResult = {
  rootPath: string;
  managedInstallPath: string;
  canonicalSourceUrl: string;
  defaultBranch: string;
  installedRevision: string;
};
