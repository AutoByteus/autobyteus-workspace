import gql from 'graphql-tag';
import * as VueApolloComposable from '@vue/apollo-composable';
import * as VueCompositionApi from 'vue';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type ReactiveFunction<TParam> = () => TParam;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** DateTime scalar supporting ISO strings and date-only YYYY-MM-DD values */
  DateTime: { input: any; output: any; }
  /** The `JSON` scalar type represents JSON values as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSON: { input: any; output: any; }
  /** The `SafeInt` scalar type represents non-fractional signed whole numeric values that are considered safe as defined by the ECMAScript specification. */
  SafeInt: { input: number; output: number; }
};

export type AddProjectTaskCommentInput = {
  projectId: Scalars['String']['input'];
  taskId: Scalars['String']['input'];
  text: Scalars['String']['input'];
};

export type AddProjectWorkspaceInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  projectId: Scalars['String']['input'];
  workspaceRootPath: Scalars['String']['input'];
};

export type AgentBackgroundTask = {
  __typename?: 'AgentBackgroundTask';
  command?: Maybe<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  endReason?: Maybe<AgentBackgroundTaskEndReason>;
  exitCode?: Maybe<Scalars['Int']['output']>;
  kind: AgentBackgroundTaskKind;
  startedAt: Scalars['String']['output'];
  status: AgentBackgroundTaskStatus;
  summary?: Maybe<Scalars['String']['output']>;
  taskId: Scalars['String']['output'];
};

export enum AgentBackgroundTaskEndReason {
  LowMemory = 'low_memory',
  RunEnded = 'run_ended',
  TimeLimit = 'time_limit'
}

export type AgentBackgroundTaskEventStream = {
  __typename?: 'AgentBackgroundTaskEventStream';
  agentRunId: Scalars['String']['output'];
  tasks: Array<AgentBackgroundTask>;
};

export enum AgentBackgroundTaskKind {
  Monitor = 'monitor',
  Other = 'other',
  Shell = 'shell',
  Subagent = 'subagent',
  Workflow = 'workflow'
}

export type AgentBackgroundTaskSnapshot = {
  __typename?: 'AgentBackgroundTaskSnapshot';
  agentRunId: Scalars['String']['output'];
  observedAt: Scalars['String']['output'];
  runInstanceId: Scalars['String']['output'];
  tasks: Array<AgentBackgroundTaskViewRow>;
};

export enum AgentBackgroundTaskStatus {
  Completed = 'completed',
  Failed = 'failed',
  Running = 'running',
  Stopped = 'stopped'
}

export type AgentBackgroundTaskUnavailable = {
  __typename?: 'AgentBackgroundTaskUnavailable';
  agentRunId: Scalars['String']['output'];
  reason: BackgroundTaskViewReason;
};

export type AgentBackgroundTaskUnsupported = {
  __typename?: 'AgentBackgroundTaskUnsupported';
  agentRunId: Scalars['String']['output'];
  reason: BackgroundTaskViewReason;
};

export type AgentBackgroundTaskView = AgentBackgroundTaskEventStream | AgentBackgroundTaskSnapshot | AgentBackgroundTaskUnavailable | AgentBackgroundTaskUnsupported;

export type AgentBackgroundTaskViewRow = {
  __typename?: 'AgentBackgroundTaskViewRow';
  command?: Maybe<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  exitCode?: Maybe<Scalars['Int']['output']>;
  kind: Scalars['String']['output'];
  startedAt: Scalars['String']['output'];
  status: BackgroundTaskViewStatus;
  taskId: Scalars['String']['output'];
};

export type AgentDefinition = {
  __typename?: 'AgentDefinition';
  avatarUrl?: Maybe<Scalars['String']['output']>;
  category?: Maybe<Scalars['String']['output']>;
  defaultLaunchConfig?: Maybe<DefaultLaunchConfig>;
  description: Scalars['String']['output'];
  id: Scalars['String']['output'];
  inputProcessorNames: Array<Scalars['String']['output']>;
  instructions: Scalars['String']['output'];
  internal: Scalars['Boolean']['output'];
  lifecycleProcessorNames: Array<Scalars['String']['output']>;
  llmResponseProcessorNames: Array<Scalars['String']['output']>;
  loadIssue?: Maybe<DefinitionLoadIssue>;
  name: Scalars['String']['output'];
  ownerApplicationId?: Maybe<Scalars['String']['output']>;
  ownerApplicationName?: Maybe<Scalars['String']['output']>;
  ownerLocalApplicationId?: Maybe<Scalars['String']['output']>;
  ownerOrgId?: Maybe<Scalars['String']['output']>;
  ownerOrgName?: Maybe<Scalars['String']['output']>;
  ownerPackageId?: Maybe<Scalars['String']['output']>;
  ownerTeamId?: Maybe<Scalars['String']['output']>;
  ownerTeamName?: Maybe<Scalars['String']['output']>;
  ownershipScope: AgentDefinitionOwnershipScope;
  personalSettings: Array<PersonalSetting>;
  personalSettingsBase?: Maybe<PersonalSettingsBase>;
  role?: Maybe<Scalars['String']['output']>;
  semanticMemoryPath: Scalars['String']['output'];
  skillNames: Array<Scalars['String']['output']>;
  skillScope: AgentSkillScope;
  toolExecutionResultProcessorNames: Array<Scalars['String']['output']>;
  toolInvocationPreprocessorNames: Array<Scalars['String']['output']>;
  toolNames: Array<Scalars['String']['output']>;
  userAvatarUrl?: Maybe<Scalars['String']['output']>;
};

export enum AgentDefinitionOwnershipScope {
  AgentOrgOwned = 'AGENT_ORG_OWNED',
  ApplicationOwned = 'APPLICATION_OWNED',
  Shared = 'SHARED',
  TeamLocal = 'TEAM_LOCAL'
}

export type AgentEpisode = {
  __typename?: 'AgentEpisode';
  lastActivityAt?: Maybe<Scalars['String']['output']>;
  memory: MemoryAvailabilitySummary;
  place?: Maybe<AgentEpisodePlace>;
  runId: Scalars['String']['output'];
  subject: MemoryRunSubject;
  summary?: Maybe<Scalars['String']['output']>;
  taskTitle?: Maybe<Scalars['String']['output']>;
  workspaceRootPath?: Maybe<Scalars['String']['output']>;
};

export type AgentEpisodePage = {
  __typename?: 'AgentEpisodePage';
  entries: Array<AgentEpisode>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type AgentEpisodePlace = {
  __typename?: 'AgentEpisodePlace';
  kind: Scalars['String']['output'];
  name?: Maybe<Scalars['String']['output']>;
};

export enum AgentMemberRefScope {
  ApplicationOwned = 'APPLICATION_OWNED',
  Shared = 'SHARED',
  TeamLocal = 'TEAM_LOCAL'
}

export enum AgentMemoryAttribution {
  Definition = 'DEFINITION',
  Unattributed = 'UNATTRIBUTED'
}

export type AgentMemoryView = {
  __typename?: 'AgentMemoryView';
  rawTraceFiles?: Maybe<Array<RawTraceFileSummary>>;
  rawTraces?: Maybe<Array<MemoryTraceEvent>>;
  runId: Scalars['String']['output'];
  selectedRawTraceFileName?: Maybe<Scalars['String']['output']>;
  workJournal?: Maybe<WorkJournalView>;
};

export type AgentOrgDefinition = {
  __typename?: 'AgentOrgDefinition';
  avatarUrl?: Maybe<Scalars['String']['output']>;
  category?: Maybe<Scalars['String']['output']>;
  defaultLaunchConfig?: Maybe<DefaultLaunchConfig>;
  description: Scalars['String']['output'];
  handoffs: Array<AgentOrgHandoff>;
  id: Scalars['String']['output'];
  instructions: Scalars['String']['output'];
  loadIssues: Array<DefinitionLoadIssueEntry>;
  members: Array<AgentOrgMember>;
  name: Scalars['String']['output'];
  personalSettings: Array<PersonalSetting>;
  personalSettingsBase?: Maybe<PersonalSettingsBase>;
  revision?: Maybe<Scalars['String']['output']>;
  userAvatarUrl?: Maybe<Scalars['String']['output']>;
};

export type AgentOrgExecutionCheckpointPayload = {
  __typename?: 'AgentOrgExecutionCheckpointPayload';
  changeSequence: Scalars['Int']['output'];
  hasOpenExecutionWork: Scalars['Boolean']['output'];
  orgRunId: Scalars['String']['output'];
};

export type AgentOrgHandoff = {
  __typename?: 'AgentOrgHandoff';
  from: Scalars['String']['output'];
  rules: Array<Scalars['String']['output']>;
  to: Scalars['String']['output'];
};

export type AgentOrgHandoffInput = {
  from: Scalars['String']['input'];
  rules: Array<Scalars['String']['input']>;
  to: Scalars['String']['input'];
};

export type AgentOrgMember = {
  __typename?: 'AgentOrgMember';
  memberName: Scalars['String']['output'];
  ref: Scalars['String']['output'];
  refScope: AgentOrgMemberScope;
  refType: AgentOrgMemberType;
};

export type AgentOrgMemberInput = {
  memberName: Scalars['String']['input'];
  ref: Scalars['String']['input'];
  refScope: AgentOrgMemberScope;
  refType: AgentOrgMemberType;
};

export enum AgentOrgMemberScope {
  AgentOrgOwned = 'AGENT_ORG_OWNED',
  ApplicationOwned = 'APPLICATION_OWNED',
  Shared = 'SHARED'
}

export enum AgentOrgMemberType {
  Agent = 'AGENT',
  AgentTeam = 'AGENT_TEAM'
}

export type AgentOrgPlacementLaunchConfigurationInput = {
  autoExecuteTools?: InputMaybe<Scalars['Boolean']['input']>;
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier?: InputMaybe<Scalars['String']['input']>;
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
  workspaceRootPath?: InputMaybe<Scalars['String']['input']>;
};

export type AgentOrgPlacementLaunchOverrideInput = {
  address: Scalars['String']['input'];
  configuration: AgentOrgPlacementLaunchConfigurationInput;
};

export type AgentOrgRootHistoryObject = {
  __typename?: 'AgentOrgRootHistoryObject';
  archived_at?: Maybe<Scalars['String']['output']>;
  created_at: Scalars['String']['output'];
  is_active: Scalars['Boolean']['output'];
  last_activity_at: Scalars['String']['output'];
  org: Scalars['JSON']['output'];
  root_run_id: Scalars['String']['output'];
  root_subject_kind: Scalars['String']['output'];
  summary: Scalars['String']['output'];
};

export type AgentOrgRootLaunchConfigurationInput = {
  autoExecuteTools: Scalars['Boolean']['input'];
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
  workspaceRootPath?: InputMaybe<Scalars['String']['input']>;
};

export type AgentOrgRunConfigObject = {
  __typename?: 'AgentOrgRunConfigObject';
  editability: RunModelConfigEditabilityObject;
  executionTree: Scalars['JSON']['output'];
  isActive: Scalars['Boolean']['output'];
  orgRunId: Scalars['String']['output'];
};

export type AgentOrgRunConfigUpdateResult = {
  __typename?: 'AgentOrgRunConfigUpdateResult';
  canonical?: Maybe<Scalars['JSON']['output']>;
  editability: RunModelConfigEditabilityObject;
  fieldErrors: Array<RunModelConfigFieldErrorObject>;
  isActive: Scalars['Boolean']['output'];
  message: Scalars['String']['output'];
  outcome: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type AgentOrgRunMemoryPage = {
  __typename?: 'AgentOrgRunMemoryPage';
  entries: Array<AgentOrgRunMemorySummary>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type AgentOrgRunMemorySummary = {
  __typename?: 'AgentOrgRunMemorySummary';
  createdAt?: Maybe<Scalars['String']['output']>;
  lastUpdatedAt?: Maybe<Scalars['String']['output']>;
  memberTargets: Array<CollaborationMemberMemoryTargetSummary>;
  memory: MemoryAvailabilitySummary;
  orgDefinitionId: Scalars['String']['output'];
  orgDefinitionName: Scalars['String']['output'];
  orgRunId: Scalars['String']['output'];
  summary?: Maybe<Scalars['String']['output']>;
  workspaceRootPath?: Maybe<Scalars['String']['output']>;
};

export type AgentOrgRunModelOptionObject = {
  __typename?: 'AgentOrgRunModelOptionObject';
  currentModel?: Maybe<RunModelOptionObject>;
  currentModelIdentifier: Scalars['String']['output'];
  modelListReadable: Scalars['Boolean']['output'];
  replacements: Array<RunModelOptionObject>;
  scopeAddress: Scalars['String']['output'];
  scopeKind: Scalars['String']['output'];
  unavailableReason?: Maybe<Scalars['String']['output']>;
};

export type AgentOrgRunMutationResult = {
  __typename?: 'AgentOrgRunMutationResult';
  agentOrgRunId?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type AgentOrgRunSelectionPatchInput = {
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
  scopeAddress: Scalars['String']['input'];
  scopeKind: Scalars['String']['input'];
};

export type AgentOrgStoredRunMutationResult = {
  __typename?: 'AgentOrgStoredRunMutationResult';
  message: Scalars['String']['output'];
  orgRunId?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type AgentOrgTeamWorkspacePatchInput = {
  teamAddress: Scalars['String']['input'];
  workspaceRootPath: Scalars['String']['input'];
};

export type AgentOrgWithMemoryPage = {
  __typename?: 'AgentOrgWithMemoryPage';
  entries: Array<AgentOrgWithMemorySummary>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type AgentOrgWithMemorySummary = {
  __typename?: 'AgentOrgWithMemorySummary';
  latestMemoryAt?: Maybe<Scalars['String']['output']>;
  memberCount?: Maybe<Scalars['Int']['output']>;
  memberMemoryCount: Scalars['Int']['output'];
  memory: MemoryAvailabilitySummary;
  orgDefinitionId: Scalars['String']['output'];
  orgDefinitionName: Scalars['String']['output'];
  orgRunCount: Scalars['Int']['output'];
};

export type AgentPackage = {
  __typename?: 'AgentPackage';
  agentTeamCount: Scalars['Int']['output'];
  applicationCount: Scalars['Int']['output'];
  autoRefresh?: Maybe<AgentPackageAutoRefresh>;
  displayName: Scalars['String']['output'];
  isDefault: Scalars['Boolean']['output'];
  isRemovable: Scalars['Boolean']['output'];
  packageId: Scalars['String']['output'];
  path: Scalars['String']['output'];
  sharedAgentCount: Scalars['Int']['output'];
  source: Scalars['String']['output'];
  sourceKind: AgentPackageSourceKind;
  teamLocalAgentCount: Scalars['Int']['output'];
  updateInfo: AgentPackageUpdateInfo;
};

export type AgentPackageAutoRefresh = {
  __typename?: 'AgentPackageAutoRefresh';
  message?: Maybe<Scalars['String']['output']>;
  state: AgentPackageAutoRefreshState;
};

export enum AgentPackageAutoRefreshState {
  FolderMissing = 'FOLDER_MISSING',
  Unavailable = 'UNAVAILABLE',
  Watching = 'WATCHING'
}

export enum AgentPackageImportSourceKind {
  GithubRepository = 'GITHUB_REPOSITORY',
  LocalPath = 'LOCAL_PATH'
}

export enum AgentPackageSourceKind {
  BuiltIn = 'BUILT_IN',
  GithubRepository = 'GITHUB_REPOSITORY',
  LocalPath = 'LOCAL_PATH'
}

export type AgentPackageUpdateInfo = {
  __typename?: 'AgentPackageUpdateInfo';
  canCheck: Scalars['Boolean']['output'];
  canReload: Scalars['Boolean']['output'];
  canUpdate: Scalars['Boolean']['output'];
  checkedAt?: Maybe<Scalars['String']['output']>;
  installedRevision?: Maybe<Scalars['String']['output']>;
  lastError?: Maybe<Scalars['String']['output']>;
  latestRevision?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  status: AgentPackageUpdateStatus;
};

export enum AgentPackageUpdateStatus {
  CheckFailed = 'CHECK_FAILED',
  NotApplicable = 'NOT_APPLICABLE',
  NotChecked = 'NOT_CHECKED',
  ReloadAvailable = 'RELOAD_AVAILABLE',
  Unknown = 'UNKNOWN',
  UpdateAvailable = 'UPDATE_AVAILABLE',
  UpdateFailed = 'UPDATE_FAILED',
  UpToDate = 'UP_TO_DATE'
}

export type AgentRunHistoryPage = {
  __typename?: 'AgentRunHistoryPage';
  earlier?: Maybe<Scalars['String']['output']>;
  frames: Array<Scalars['JSON']['output']>;
};

export type AgentRunHistoryRoot = {
  kind: Scalars['String']['input'];
  runId: Scalars['String']['input'];
};

export type AgentRuntime = {
  __typename?: 'AgentRuntime';
  accountChangeInProgress: Scalars['Boolean']['output'];
  accounts: Array<AgentRuntimeAccountEntry>;
  accountsMode: Scalars['String']['output'];
  checkInProgress: Scalars['Boolean']['output'];
  checkedAt?: Maybe<Scalars['DateTime']['output']>;
  installInstructionsUrl: Scalars['String']['output'];
  installed: Scalars['Boolean']['output'];
  installedVersion?: Maybe<Scalars['String']['output']>;
  key?: Maybe<AgentRuntimeKey>;
  operation?: Maybe<AgentRuntimeOperationInfo>;
  runningAgentCount: Scalars['Int']['output'];
  runtimeKind: Scalars['String']['output'];
  signInRoute: AgentRuntimeSignInRoute;
  skippedVersion?: Maybe<AgentRuntimeSkippedVersion>;
  updates: AgentRuntimeUpdates;
};

export type AgentRuntimeAccountEntry = {
  __typename?: 'AgentRuntimeAccountEntry';
  active: Scalars['Boolean']['output'];
  email?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  organization?: Maybe<Scalars['String']['output']>;
  own: Scalars['Boolean']['output'];
  state: AgentRuntimeAccountState;
};

export type AgentRuntimeAccountIdentity = {
  __typename?: 'AgentRuntimeAccountIdentity';
  active: Scalars['Boolean']['output'];
  email?: Maybe<Scalars['String']['output']>;
  identityId?: Maybe<Scalars['String']['output']>;
  organization?: Maybe<Scalars['String']['output']>;
  signedOut: Scalars['Boolean']['output'];
};

export type AgentRuntimeAccountResult = {
  __typename?: 'AgentRuntimeAccountResult';
  accountId?: Maybe<Scalars['String']['output']>;
  agentsNotStopped?: Maybe<Scalars['Int']['output']>;
  code?: Maybe<Scalars['String']['output']>;
  workingAgentsStopped?: Maybe<Scalars['Int']['output']>;
};

export enum AgentRuntimeAccountState {
  Checking = 'CHECKING',
  NotApplicable = 'NOT_APPLICABLE',
  SignedIn = 'SIGNED_IN',
  SignedOut = 'SIGNED_OUT',
  Unknown = 'UNKNOWN'
}

export enum AgentRuntimeInstallMode {
  Node = 'NODE',
  User = 'USER'
}

export type AgentRuntimeKey = {
  __typename?: 'AgentRuntimeKey';
  label?: Maybe<Scalars['String']['output']>;
  problem?: Maybe<AgentRuntimeKeyProblem>;
};

export type AgentRuntimeKeyProblem = {
  __typename?: 'AgentRuntimeKeyProblem';
  keyring: Scalars['String']['output'];
  label?: Maybe<Scalars['String']['output']>;
  problem: Scalars['String']['output'];
  vaultAddress?: Maybe<Scalars['String']['output']>;
  vaultName?: Maybe<Scalars['String']['output']>;
};

export type AgentRuntimeNewerChannel = {
  __typename?: 'AgentRuntimeNewerChannel';
  channel: Scalars['String']['output'];
  switchCommand?: Maybe<Scalars['String']['output']>;
  version: Scalars['String']['output'];
};

export type AgentRuntimeOperationInfo = {
  __typename?: 'AgentRuntimeOperationInfo';
  accountId?: Maybe<Scalars['String']['output']>;
  command?: Maybe<Scalars['String']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  fromVersion?: Maybe<Scalars['String']['output']>;
  kind: AgentRuntimeOperationKind;
  outcome?: Maybe<Scalars['String']['output']>;
  outcomeAccountId?: Maybe<Scalars['String']['output']>;
  state: AgentRuntimeOperationState;
  step?: Maybe<Scalars['String']['output']>;
  toVersion?: Maybe<Scalars['String']['output']>;
};

export enum AgentRuntimeOperationKind {
  Install = 'INSTALL',
  SignIn = 'SIGN_IN',
  SwitchChannel = 'SWITCH_CHANNEL',
  Update = 'UPDATE'
}

export enum AgentRuntimeOperationState {
  DidNotFinish = 'DID_NOT_FINISH',
  Failed = 'FAILED',
  Finished = 'FINISHED',
  Running = 'RUNNING',
  Succeeded = 'SUCCEEDED'
}

export enum AgentRuntimeSignInRoute {
  ApiKeySetting = 'API_KEY_SETTING',
  Browser = 'BROWSER',
  CommandLine = 'COMMAND_LINE'
}

export type AgentRuntimeSkippedVersion = {
  __typename?: 'AgentRuntimeSkippedVersion';
  version: Scalars['String']['output'];
};

export enum AgentRuntimeUpdateState {
  Checking = 'CHECKING',
  CheckFailed = 'CHECK_FAILED',
  NotChecked = 'NOT_CHECKED',
  UpdateAvailable = 'UPDATE_AVAILABLE',
  UpToDate = 'UP_TO_DATE'
}

export type AgentRuntimeUpdates = {
  __typename?: 'AgentRuntimeUpdates';
  channel?: Maybe<Scalars['String']['output']>;
  latestVersion?: Maybe<Scalars['String']['output']>;
  newerChannel?: Maybe<AgentRuntimeNewerChannel>;
  state: AgentRuntimeUpdateState;
};

export enum AgentSkillScope {
  AllInstalled = 'ALL_INSTALLED',
  Configured = 'CONFIGURED'
}

export type AgentTeamDefinition = {
  __typename?: 'AgentTeamDefinition';
  avatarUrl?: Maybe<Scalars['String']['output']>;
  category?: Maybe<Scalars['String']['output']>;
  coordinatorMemberName: Scalars['String']['output'];
  defaultLaunchConfig?: Maybe<DefaultLaunchConfig>;
  description: Scalars['String']['output'];
  handoffs: Array<AgentTeamHandoff>;
  id: Scalars['String']['output'];
  instructions: Scalars['String']['output'];
  loadIssues: Array<DefinitionLoadIssueEntry>;
  name: Scalars['String']['output'];
  nodes: Array<TeamMember>;
  ownerApplicationId?: Maybe<Scalars['String']['output']>;
  ownerApplicationName?: Maybe<Scalars['String']['output']>;
  ownerLocalApplicationId?: Maybe<Scalars['String']['output']>;
  ownerOrgId?: Maybe<Scalars['String']['output']>;
  ownerOrgName?: Maybe<Scalars['String']['output']>;
  ownerPackageId?: Maybe<Scalars['String']['output']>;
  ownerTeamId?: Maybe<Scalars['String']['output']>;
  ownerTeamName?: Maybe<Scalars['String']['output']>;
  ownershipScope: AgentTeamDefinitionOwnershipScope;
  personalSettings: Array<PersonalSetting>;
  personalSettingsBase?: Maybe<PersonalSettingsBase>;
  revision?: Maybe<Scalars['String']['output']>;
  userAvatarUrl?: Maybe<Scalars['String']['output']>;
};

export type AgentTeamDefinitionEndpoint = {
  __typename?: 'AgentTeamDefinitionEndpoint';
  address: Scalars['String']['output'];
  coordinatorAddress?: Maybe<Scalars['String']['output']>;
  coordinatorMemberName?: Maybe<Scalars['String']['output']>;
  definitionId: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  memberName: Scalars['String']['output'];
};

export type AgentTeamDefinitionEndpointCatalog = {
  __typename?: 'AgentTeamDefinitionEndpointCatalog';
  from: Array<AgentTeamDefinitionEndpoint>;
  to: Array<AgentTeamDefinitionEndpoint>;
};

export enum AgentTeamDefinitionOwnershipScope {
  AgentOrgOwned = 'AGENT_ORG_OWNED',
  ApplicationOwned = 'APPLICATION_OWNED',
  Shared = 'SHARED',
  TeamLocal = 'TEAM_LOCAL'
}

export type AgentTeamHandoff = {
  __typename?: 'AgentTeamHandoff';
  from: Scalars['String']['output'];
  rules: Array<Scalars['String']['output']>;
  to: Scalars['String']['output'];
};

export type AgentTeamHandoffInput = {
  from: Scalars['String']['input'];
  rules: Array<Scalars['String']['input']>;
  to: Scalars['String']['input'];
};

export type AgentTeamRootHistoryObject = {
  __typename?: 'AgentTeamRootHistoryObject';
  archived_at?: Maybe<Scalars['String']['output']>;
  created_at: Scalars['String']['output'];
  is_active: Scalars['Boolean']['output'];
  last_activity_at: Scalars['String']['output'];
  root_run_id: Scalars['String']['output'];
  root_subject_kind: Scalars['String']['output'];
  summary: Scalars['String']['output'];
  team: Scalars['JSON']['output'];
};

export type AgentTeamRunMemoryPage = {
  __typename?: 'AgentTeamRunMemoryPage';
  entries: Array<AgentTeamRunMemorySummary>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type AgentTeamRunMemorySummary = {
  __typename?: 'AgentTeamRunMemorySummary';
  createdAt?: Maybe<Scalars['String']['output']>;
  lastUpdatedAt?: Maybe<Scalars['String']['output']>;
  memberTargets: Array<CollaborationMemberMemoryTargetSummary>;
  memory: MemoryAvailabilitySummary;
  summary?: Maybe<Scalars['String']['output']>;
  teamDefinitionId: Scalars['String']['output'];
  teamDefinitionName: Scalars['String']['output'];
  teamRunId: Scalars['String']['output'];
  workspaceRootPath?: Maybe<Scalars['String']['output']>;
};

export type AgentTeamWithMemoryPage = {
  __typename?: 'AgentTeamWithMemoryPage';
  entries: Array<AgentTeamWithMemorySummary>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type AgentTeamWithMemorySummary = {
  __typename?: 'AgentTeamWithMemorySummary';
  latestMemoryAt?: Maybe<Scalars['String']['output']>;
  memberCount?: Maybe<Scalars['Int']['output']>;
  memberMemoryCount: Scalars['Int']['output'];
  memory: MemoryAvailabilitySummary;
  teamDefinitionId: Scalars['String']['output'];
  teamDefinitionName: Scalars['String']['output'];
  teamRunCount: Scalars['Int']['output'];
};

export type AgentWithMemoryPage = {
  __typename?: 'AgentWithMemoryPage';
  entries: Array<AgentWithMemorySummary>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type AgentWithMemorySelectorInput = {
  agentDefinitionId?: InputMaybe<Scalars['String']['input']>;
  attribution: AgentMemoryAttribution;
};

export type AgentWithMemorySummary = {
  __typename?: 'AgentWithMemorySummary';
  agentDefinitionId?: Maybe<Scalars['String']['output']>;
  attribution: AgentMemoryAttribution;
  displayName: Scalars['String']['output'];
  latestMemoryAt?: Maybe<Scalars['String']['output']>;
  runCount: Scalars['Int']['output'];
  stableId: Scalars['String']['output'];
};

export type AppDataMigrationMutationResult = {
  __typename?: 'AppDataMigrationMutationResult';
  message: Scalars['String']['output'];
  migration?: Maybe<AppDataMigrationRecordObject>;
  success: Scalars['Boolean']['output'];
};

export type AppDataMigrationRecordObject = {
  __typename?: 'AppDataMigrationRecordObject';
  attempts: Scalars['Float']['output'];
  canRetry: Scalars['Boolean']['output'];
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  description: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  errorMessage?: Maybe<Scalars['String']['output']>;
  logPath?: Maybe<Scalars['String']['output']>;
  migrationId: Scalars['String']['output'];
  recoveryAction: AppDataMigrationRecoveryAction;
  requiredOnStartup: Scalars['Boolean']['output'];
  startedAt?: Maybe<Scalars['DateTime']['output']>;
  status: AppDataMigrationStatus;
  summary?: Maybe<Scalars['String']['output']>;
};

export enum AppDataMigrationRecoveryAction {
  ManualRetry = 'MANUAL_RETRY',
  None = 'NONE',
  RestartToRetry = 'RESTART_TO_RETRY'
}

export enum AppDataMigrationStatus {
  Failed = 'FAILED',
  NotRun = 'NOT_RUN',
  Running = 'RUNNING',
  Succeeded = 'SUCCEEDED',
  SucceededWithWarnings = 'SUCCEEDED_WITH_WARNINGS'
}

export type Application = {
  __typename?: 'Application';
  bundleResources: Array<ApplicationExecutionResource>;
  description?: Maybe<Scalars['String']['output']>;
  iconAssetPath?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  localApplicationId: Scalars['String']['output'];
  name: Scalars['String']['output'];
  packageId: Scalars['String']['output'];
  writable: Scalars['Boolean']['output'];
};

export type ApplicationAgentActivityRow = {
  __typename?: 'ApplicationAgentActivityRow';
  lastActivityAt: Scalars['String']['output'];
  name: Scalars['String']['output'];
  request: Scalars['String']['output'];
  runId: Scalars['String']['output'];
  runKind: ApplicationAgentActivityRunKind;
  status: ApplicationAgentActivityStatus;
};

export enum ApplicationAgentActivityRunKind {
  Agent = 'AGENT',
  AgentTeam = 'AGENT_TEAM'
}

export enum ApplicationAgentActivityStatus {
  Done = 'DONE',
  Failed = 'FAILED',
  Stopped = 'STOPPED',
  Working = 'WORKING'
}

export type ApplicationExecutionResource = {
  __typename?: 'ApplicationExecutionResource';
  definitionId: Scalars['String']['output'];
  kind: ApplicationExecutionResourceKind;
  localId: Scalars['String']['output'];
};

export enum ApplicationExecutionResourceKind {
  Agent = 'AGENT',
  AgentTeam = 'AGENT_TEAM'
}

export type ApplicationListing = {
  __typename?: 'ApplicationListing';
  items: Array<ApplicationListingItem>;
  status: ApplicationListingStatus;
};

export type ApplicationListingItem = {
  __typename?: 'ApplicationListingItem';
  busy: Scalars['Boolean']['output'];
  description?: Maybe<Scalars['String']['output']>;
  icon?: Maybe<Scalars['String']['output']>;
  installedPackageId?: Maybe<Scalars['String']['output']>;
  installedVersion?: Maybe<Scalars['String']['output']>;
  listingId: Scalars['String']['output'];
  madeForOlderAutoByteus: Scalars['Boolean']['output'];
  minimumAutoByteus?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  needsNewerAutoByteus: Scalars['Boolean']['output'];
  publisher?: Maybe<Scalars['String']['output']>;
  translations?: Maybe<Scalars['JSON']['output']>;
  updateAvailable: Scalars['Boolean']['output'];
  version?: Maybe<Scalars['String']['output']>;
};

export enum ApplicationListingStatus {
  Unreachable = 'UNREACHABLE',
  Unverified = 'UNVERIFIED',
  Verified = 'VERIFIED'
}

export type ApplicationPackage = {
  __typename?: 'ApplicationPackage';
  applicationCount: Scalars['Int']['output'];
  displayName: Scalars['String']['output'];
  fileName?: Maybe<Scalars['String']['output']>;
  isPlatformOwned: Scalars['Boolean']['output'];
  isRemovable: Scalars['Boolean']['output'];
  packageId: Scalars['String']['output'];
  sourceKind: ApplicationPackageSourceKind;
  sourceSummary?: Maybe<Scalars['String']['output']>;
};

export type ApplicationPackageDetails = {
  __typename?: 'ApplicationPackageDetails';
  applicationCount: Scalars['Int']['output'];
  bundledSourceRootPath?: Maybe<Scalars['String']['output']>;
  displayName: Scalars['String']['output'];
  isPlatformOwned: Scalars['Boolean']['output'];
  isRemovable: Scalars['Boolean']['output'];
  managedInstallPath?: Maybe<Scalars['String']['output']>;
  packageId: Scalars['String']['output'];
  rootPath: Scalars['String']['output'];
  source: Scalars['String']['output'];
  sourceKind: ApplicationPackageSourceKind;
  sourceSummary?: Maybe<Scalars['String']['output']>;
};

export enum ApplicationPackageImportSourceKind {
  LocalPath = 'LOCAL_PATH'
}

export enum ApplicationPackageSourceKind {
  BuiltIn = 'BUILT_IN',
  File = 'FILE',
  Listing = 'LISTING',
  LocalPath = 'LOCAL_PATH'
}

export enum ApplicationRefusal {
  Invalid = 'INVALID',
  MadeForOlderAutobyteus = 'MADE_FOR_OLDER_AUTOBYTEUS',
  NeedsNewerAutobyteus = 'NEEDS_NEWER_AUTOBYTEUS'
}

export type ArchiveStoredAgentRunGroupMutationResult = {
  __typename?: 'ArchiveStoredAgentRunGroupMutationResult';
  /** Non-empty means the group had running runs and nothing was archived. */
  activeRunIds: Array<Scalars['String']['output']>;
  archivedRunIds: Array<Scalars['String']['output']>;
  failedRunIds: Array<Scalars['String']['output']>;
};

export type ArchiveStoredRunMutationResult = {
  __typename?: 'ArchiveStoredRunMutationResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type ArchiveStoredTeamRunMutationResult = {
  __typename?: 'ArchiveStoredTeamRunMutationResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type AutomaticUpdates = {
  __typename?: 'AutomaticUpdates';
  agentPackages: Scalars['Boolean']['output'];
  agentRuntimes: Scalars['Boolean']['output'];
  skillSources: Scalars['Boolean']['output'];
};

export enum BackgroundTaskViewReason {
  Inactive = 'inactive',
  Incomplete = 'incomplete',
  InspectionFailed = 'inspection_failed',
  Unsupported = 'unsupported'
}

export enum BackgroundTaskViewStatus {
  Completed = 'completed',
  Failed = 'failed',
  Running = 'running',
  Stopped = 'stopped',
  Unknown = 'unknown'
}

export type CancelPreparedAgentRunResult = {
  __typename?: 'CancelPreparedAgentRunResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type CatalogProviderObject = {
  __typename?: 'CatalogProviderObject';
  baseUrl?: Maybe<Scalars['String']['output']>;
  catalogMode: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isCustom: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  providerType: Scalars['String']['output'];
};

export enum CollaborationMemberExecutionKind {
  Configured = 'CONFIGURED'
}

export type CollaborationMemberMemoryTargetSummary = {
  __typename?: 'CollaborationMemberMemoryTargetSummary';
  agentDefinitionId?: Maybe<Scalars['String']['output']>;
  agentRunId: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  executionKind: CollaborationMemberExecutionKind;
  groupPath: Array<CollaborationMemoryGroup>;
  lastUpdatedAt?: Maybe<Scalars['String']['output']>;
  memberAddress: Scalars['String']['output'];
  memory: MemoryAvailabilitySummary;
  startedAt?: Maybe<Scalars['String']['output']>;
};

export type CollaborationMemoryGroup = {
  __typename?: 'CollaborationMemoryGroup';
  address: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  kind: CollaborationMemoryGroupKind;
  startedAt?: Maybe<Scalars['String']['output']>;
  teamRunId: Scalars['String']['output'];
};

export enum CollaborationMemoryGroupKind {
  ConfiguredTeam = 'CONFIGURED_TEAM',
  TaskTeam = 'TASK_TEAM'
}

export type CollaborationRootHistoryItem = AgentOrgRootHistoryObject | AgentTeamRootHistoryObject;

export type CollaboratorMentionCandidateObject = {
  __typename?: 'CollaboratorMentionCandidateObject';
  coordinatorName?: Maybe<Scalars['String']['output']>;
  definitionId: Scalars['String']['output'];
  description: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  memberCount?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
};

export type CollaboratorMentionCandidatesPayload = {
  __typename?: 'CollaboratorMentionCandidatesPayload';
  availability: Scalars['String']['output'];
  candidates: Array<CollaboratorMentionCandidateObject>;
};

export type ConfigureMcpServerResult = {
  __typename?: 'ConfigureMcpServerResult';
  savedConfig: McpServerConfigUnion;
};

export type CreateAgentDefinitionInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  defaultLaunchConfig?: InputMaybe<DefaultLaunchConfigInput>;
  description: Scalars['String']['input'];
  inputProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  instructions: Scalars['String']['input'];
  lifecycleProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  llmResponseProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  name: Scalars['String']['input'];
  role?: InputMaybe<Scalars['String']['input']>;
  skillNames?: InputMaybe<Array<Scalars['String']['input']>>;
  skillScope?: InputMaybe<AgentSkillScope>;
  toolExecutionResultProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  toolInvocationPreprocessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  toolNames?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateAgentOrgDefinitionInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  defaultLaunchConfig?: InputMaybe<DefaultLaunchConfigInput>;
  description: Scalars['String']['input'];
  handoffs?: InputMaybe<Array<AgentOrgHandoffInput>>;
  instructions: Scalars['String']['input'];
  members: Array<AgentOrgMemberInput>;
  name: Scalars['String']['input'];
};

export type CreateAgentOrgRunInput = {
  agentOrgDefinitionId: Scalars['String']['input'];
  agentOverrides?: InputMaybe<Array<AgentOrgPlacementLaunchOverrideInput>>;
  rootConfiguration: AgentOrgRootLaunchConfigurationInput;
  teamOverrides?: InputMaybe<Array<AgentOrgPlacementLaunchOverrideInput>>;
};

export type CreateAgentRunInput = {
  agentDefinitionId: Scalars['String']['input'];
  autoExecuteTools: Scalars['Boolean']['input'];
  initialSummary?: InputMaybe<Scalars['String']['input']>;
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  /** The Project the run is started under; omitted for a plain run. */
  projectId?: InputMaybe<Scalars['String']['input']>;
  runtimeKind: Scalars['String']['input'];
  workspaceId?: InputMaybe<Scalars['String']['input']>;
  workspaceRootPath: Scalars['String']['input'];
};

export type CreateAgentRunResult = {
  __typename?: 'CreateAgentRunResult';
  message: Scalars['String']['output'];
  runId?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type CreateAgentTeamDefinitionInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  coordinatorMemberName: Scalars['String']['input'];
  defaultLaunchConfig?: InputMaybe<DefaultLaunchConfigInput>;
  description: Scalars['String']['input'];
  handoffs?: InputMaybe<Array<AgentTeamHandoffInput>>;
  instructions: Scalars['String']['input'];
  name: Scalars['String']['input'];
  nodes: Array<TeamMemberInput>;
};

export type CreateAgentTeamRunInput = {
  memberConfigs: Array<TeamMemberConfigInput>;
  /** The Project the Team run is started under; omitted for a plain run. */
  projectId?: InputMaybe<Scalars['String']['input']>;
  teamConfigs: Array<TeamScopeLaunchConfigInput>;
  teamDefinitionId: Scalars['String']['input'];
};

export type CreateAgentTeamRunResult = {
  __typename?: 'CreateAgentTeamRunResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
  teamRunId?: Maybe<Scalars['String']['output']>;
};

export type CreateMemoryHubCredentialInput = {
  boundMemorySyncSourceId?: InputMaybe<Scalars['String']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
};

export type CreateProjectInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  workspaces?: InputMaybe<Array<ProjectWorkspaceFormInput>>;
};

export type CreateProjectTaskInput = {
  contextDraft?: InputMaybe<ProjectTaskContextDraftInput>;
  dependsOnTaskIds?: InputMaybe<Array<Scalars['String']['input']>>;
  description: Scalars['String']['input'];
  partOfTaskId?: InputMaybe<Scalars['String']['input']>;
  projectId: Scalars['String']['input'];
  title: Scalars['String']['input'];
};

export type CreateSkillInput = {
  content: Scalars['String']['input'];
  description: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type CreateWorkspaceInput = {
  rootPath: Scalars['String']['input'];
};

export type CustomProviderInputObject = {
  apiKey: Scalars['String']['input'];
  baseUrl: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type CustomProviderProbeModelObject = {
  __typename?: 'CustomProviderProbeModelObject';
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type CustomProviderProbeResultObject = {
  __typename?: 'CustomProviderProbeResultObject';
  discoveredModels: Array<CustomProviderProbeModelObject>;
};

export type DefaultLaunchConfig = {
  __typename?: 'DefaultLaunchConfig';
  llmConfig?: Maybe<Scalars['JSON']['output']>;
  llmModelIdentifier?: Maybe<Scalars['String']['output']>;
  runtimeKind?: Maybe<Scalars['String']['output']>;
};

export type DefaultLaunchConfigInput = {
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier?: InputMaybe<Scalars['String']['input']>;
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
};

export type DefinitionEndpoint = {
  __typename?: 'DefinitionEndpoint';
  address: Scalars['String']['output'];
  coordinatorAddress?: Maybe<Scalars['String']['output']>;
  coordinatorMemberName?: Maybe<Scalars['String']['output']>;
  definitionId: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  memberName: Scalars['String']['output'];
};

export type DefinitionEndpointCatalog = {
  __typename?: 'DefinitionEndpointCatalog';
  from: Array<DefinitionEndpoint>;
  to: Array<DefinitionEndpoint>;
};

export enum DefinitionKind {
  Agent = 'AGENT',
  AgentOrg = 'AGENT_ORG',
  AgentTeam = 'AGENT_TEAM'
}

export type DefinitionLoadIssue = {
  __typename?: 'DefinitionLoadIssue';
  code: Scalars['String']['output'];
  definitionPath: Scalars['String']['output'];
  packageRoot: Scalars['String']['output'];
  reason: Scalars['String']['output'];
};

export type DefinitionLoadIssueEntry = {
  __typename?: 'DefinitionLoadIssueEntry';
  code: Scalars['String']['output'];
  definitionId: Scalars['String']['output'];
  definitionPath: Scalars['String']['output'];
  kind: DefinitionKind;
  name?: Maybe<Scalars['String']['output']>;
  packageRoot: Scalars['String']['output'];
  reason: Scalars['String']['output'];
  usingLastGood: Scalars['Boolean']['output'];
};

export type DefinitionProblem = {
  __typename?: 'DefinitionProblem';
  code: Scalars['String']['output'];
  definitionId: Scalars['String']['output'];
  definitionPath: Scalars['String']['output'];
  dependencyChain: Array<Scalars['String']['output']>;
  kind: DefinitionKind;
  packageRoot: Scalars['String']['output'];
  reason: Scalars['String']['output'];
  usingLastGood: Scalars['Boolean']['output'];
};

export type DeleteAgentDefinitionResult = {
  __typename?: 'DeleteAgentDefinitionResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type DeleteAgentTeamDefinitionResult = {
  __typename?: 'DeleteAgentTeamDefinitionResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type DeleteCustomProviderResult = {
  __typename?: 'DeleteCustomProviderResult';
  deleted: Scalars['Boolean']['output'];
  providerId: Scalars['String']['output'];
};

export type DeleteMcpServerResult = {
  __typename?: 'DeleteMcpServerResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type DeleteProjectTaskInput = {
  projectId: Scalars['String']['input'];
  taskId: Scalars['String']['input'];
};

export type DeleteSkillResult = {
  __typename?: 'DeleteSkillResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type DeleteStoredRunMutationResult = {
  __typename?: 'DeleteStoredRunMutationResult';
  code?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type DeleteStoredTeamRunMutationResult = {
  __typename?: 'DeleteStoredTeamRunMutationResult';
  code?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type DiscoverAndRegisterMcpServerToolsResult = {
  __typename?: 'DiscoverAndRegisterMcpServerToolsResult';
  discoveredTools: Array<ToolDefinitionDetail>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export enum EmbeddingActiveDisplayState {
  NotDownloaded = 'NOT_DOWNLOADED',
  Preparing = 'PREPARING',
  Ready = 'READY',
  Unavailable = 'UNAVAILABLE'
}

export type EmbeddingActiveModelDisplay = {
  __typename?: 'EmbeddingActiveModelDisplay';
  done?: Maybe<Scalars['SafeInt']['output']>;
  phase?: Maybe<EmbeddingPreparingPhase>;
  reason?: Maybe<Scalars['String']['output']>;
  state: EmbeddingActiveDisplayState;
  total?: Maybe<Scalars['SafeInt']['output']>;
};

export type EmbeddingModelFile = {
  __typename?: 'EmbeddingModelFile';
  done?: Maybe<Scalars['SafeInt']['output']>;
  reason?: Maybe<Scalars['String']['output']>;
  state: EmbeddingModelFileStateKind;
  total?: Maybe<Scalars['SafeInt']['output']>;
};

export enum EmbeddingModelFileStateKind {
  Downloaded = 'DOWNLOADED',
  Downloading = 'DOWNLOADING',
  Failed = 'FAILED',
  NotDownloaded = 'NOT_DOWNLOADED'
}

export type EmbeddingModelInfo = {
  __typename?: 'EmbeddingModelInfo';
  activeDisplay?: Maybe<EmbeddingActiveModelDisplay>;
  displayName: Scalars['String']['output'];
  downloadBytes: Scalars['SafeInt']['output'];
  file: EmbeddingModelFile;
  id: Scalars['String']['output'];
  languages: Array<Scalars['String']['output']>;
};

export type EmbeddingModelsStatus = {
  __typename?: 'EmbeddingModelsStatus';
  activeModelId: Scalars['String']['output'];
  defaultModelId: Scalars['String']['output'];
  models: Array<EmbeddingModelInfo>;
  onDiskBytes: Scalars['SafeInt']['output'];
};

export enum EmbeddingPreparingPhase {
  Downloading = 'DOWNLOADING',
  Loading = 'LOADING'
}

export type ExtensionItemGql = {
  __typename?: 'ExtensionItemGql';
  catalogVersion?: Maybe<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  enabled?: Maybe<Scalars['Boolean']['output']>;
  failureMessage?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  installedVersion?: Maybe<Scalars['String']['output']>;
  message?: Maybe<Scalars['String']['output']>;
  messageTranslations?: Maybe<Scalars['JSON']['output']>;
  name: Scalars['String']['output'];
  needsSetup: Scalars['Boolean']['output'];
  networkKind?: Maybe<Scalars['String']['output']>;
  notAvailableReason?: Maybe<Scalars['String']['output']>;
  ownerRun: Scalars['Boolean']['output'];
  platforms: Array<Scalars['String']['output']>;
  progress?: Maybe<ExtensionProgressGql>;
  provides?: Maybe<Scalars['String']['output']>;
  ready?: Maybe<Scalars['Boolean']['output']>;
  removeWarning?: Maybe<Scalars['JSON']['output']>;
  starting: Scalars['Boolean']['output'];
  state: Scalars['String']['output'];
  translations?: Maybe<Scalars['JSON']['output']>;
  turnOffWarning?: Maybe<Scalars['JSON']['output']>;
  update?: Maybe<Scalars['String']['output']>;
  updateFailure?: Maybe<ExtensionUpdateFailureGql>;
};

export type ExtensionListGql = {
  __typename?: 'ExtensionListGql';
  catalog: Scalars['String']['output'];
  extensions: Array<ExtensionItemGql>;
  platform: Scalars['String']['output'];
};

export type ExtensionProgressGql = {
  __typename?: 'ExtensionProgressGql';
  message: Scalars['String']['output'];
  percent?: Maybe<Scalars['Float']['output']>;
};

export type ExtensionUpdateFailureGql = {
  __typename?: 'ExtensionUpdateFailureGql';
  message: Scalars['String']['output'];
  version: Scalars['String']['output'];
};

export type FileShare = {
  __typename?: 'FileShare';
  computer?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  path: Scalars['String']['output'];
  state: Scalars['String']['output'];
};

export type FoundMachineGql = {
  __typename?: 'FoundMachineGql';
  account?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  sharedBy?: Maybe<Scalars['String']['output']>;
};

export type FoundOnLocalNetworkGql = {
  __typename?: 'FoundOnLocalNetworkGql';
  address: Scalars['String']['output'];
  name: Scalars['String']['output'];
  nodeId: Scalars['String']['output'];
};

export type FoundOnPrivateNetworkGql = {
  __typename?: 'FoundOnPrivateNetworkGql';
  address: Scalars['String']['output'];
  machine?: Maybe<FoundMachineGql>;
  mine: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  nodeId: Scalars['String']['output'];
  provider: Scalars['String']['output'];
};

export type FoundOnPrivateNetworkListGql = {
  __typename?: 'FoundOnPrivateNetworkListGql';
  message: Scalars['String']['output'];
  nodes: Array<FoundOnPrivateNetworkGql>;
  state: Scalars['String']['output'];
};

export type GeminiConfigurationCommandResult = {
  __typename?: 'GeminiConfigurationCommandResult';
  credentialSetting: ProviderCredentialSettingObject;
  setup: GeminiSetupStateObject;
};

export enum GeminiSetupMode {
  AiStudio = 'AI_STUDIO',
  VertexExpress = 'VERTEX_EXPRESS',
  VertexProject = 'VERTEX_PROJECT'
}

export type GeminiSetupStateObject = {
  __typename?: 'GeminiSetupStateObject';
  activeMode?: Maybe<GeminiSetupMode>;
  aiStudioConfigured?: Maybe<Scalars['Boolean']['output']>;
  vertexExpressConfigured?: Maybe<Scalars['Boolean']['output']>;
  vertexProject?: Maybe<GeminiVertexProjectObject>;
};

export type GeminiVertexProjectObject = {
  __typename?: 'GeminiVertexProjectObject';
  location: Scalars['String']['output'];
  project: Scalars['String']['output'];
};

export type GitHubConnection = {
  __typename?: 'GitHubConnection';
  connected: Scalars['Boolean']['output'];
  login?: Maybe<Scalars['String']['output']>;
};

export type GitHubSkillSource = {
  __typename?: 'GitHubSkillSource';
  defaultBranch: Scalars['String']['output'];
  installedRevision: Scalars['String']['output'];
  lastError?: Maybe<Scalars['String']['output']>;
  latestCheckedAt?: Maybe<Scalars['String']['output']>;
  latestRevision?: Maybe<Scalars['String']['output']>;
  repositoryUrl: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type HealthStatus = {
  __typename?: 'HealthStatus';
  message: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type HostVpnGql = {
  __typename?: 'HostVpnGql';
  address: Scalars['String']['output'];
  interface: Scalars['String']['output'];
  range?: Maybe<Scalars['String']['output']>;
};

export type ImportAgentPackageInput = {
  source: Scalars['String']['input'];
  sourceKind: AgentPackageImportSourceKind;
};

export type ImportApplicationPackageInput = {
  acceptUncheckedFile?: InputMaybe<Scalars['Boolean']['input']>;
  replace?: InputMaybe<Scalars['Boolean']['input']>;
  source: Scalars['String']['input'];
  sourceKind: ApplicationPackageImportSourceKind;
};

export type ImportMcpServerConfigFailure = {
  __typename?: 'ImportMcpServerConfigFailure';
  reason: Scalars['String']['output'];
  serverId: Scalars['String']['output'];
};

export type ImportMcpServerConfigsResult = {
  __typename?: 'ImportMcpServerConfigsResult';
  failedCount: Scalars['Int']['output'];
  failures: Array<ImportMcpServerConfigFailure>;
  importedCount: Scalars['Int']['output'];
  message: Scalars['String']['output'];
  needsSecret: Array<McpServerField>;
  storedSecrets: Array<McpServerField>;
  success: Scalars['Boolean']['output'];
};

export type IntegrationSourceGitHub = {
  __typename?: 'IntegrationSourceGitHub';
  defaultBranch: Scalars['String']['output'];
  installedRevision: Scalars['String']['output'];
  latestRevision?: Maybe<Scalars['String']['output']>;
  repositoryUrl: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export enum IntegrationSourceKind {
  GithubRepository = 'GITHUB_REPOSITORY',
  LocalPath = 'LOCAL_PATH'
}

export type IntegrationSourceRef = {
  __typename?: 'IntegrationSourceRef';
  kind: IntegrationSourceKind;
  label: Scalars['String']['output'];
  sourceId: Scalars['String']['output'];
};

export type IntegrationSourceRemoval = {
  __typename?: 'IntegrationSourceRemoval';
  removedConnectionNames: Array<Scalars['String']['output']>;
};

export type IntegrationSourceView = {
  __typename?: 'IntegrationSourceView';
  github?: Maybe<IntegrationSourceGitHub>;
  integrationIds: Array<Scalars['String']['output']>;
  integrationNames: Array<Scalars['String']['output']>;
  kind: IntegrationSourceKind;
  label: Scalars['String']['output'];
  location: Scalars['String']['output'];
  skillCount: Scalars['Int']['output'];
  sourceId: Scalars['String']['output'];
};

export enum IntegrationState {
  Connected = 'CONNECTED',
  NeedsNewerApp = 'NEEDS_NEWER_APP',
  NeedsToken = 'NEEDS_TOKEN'
}

export type IntegrationTool = {
  __typename?: 'IntegrationTool';
  found: Scalars['Boolean']['output'];
  tool: Scalars['String']['output'];
};

export type IntegrationView = {
  __typename?: 'IntegrationView';
  connectedAt?: Maybe<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  iconDataUrl?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  login?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  skillName: Scalars['String']['output'];
  source: IntegrationSourceRef;
  state: IntegrationState;
  tokenHelp?: Maybe<Scalars['String']['output']>;
  tools: Array<IntegrationTool>;
};

export type McpConfigEntry = {
  __typename?: 'McpConfigEntry';
  name: Scalars['String']['output'];
  state: McpSecretState;
  value?: Maybe<Scalars['String']['output']>;
};

export type McpConfigEntryInput = {
  name: Scalars['String']['input'];
  secret: Scalars['Boolean']['input'];
  value?: InputMaybe<Scalars['String']['input']>;
};

export enum McpSecretMatch {
  AlwaysSecret = 'ALWAYS_SECRET',
  Name = 'NAME',
  ValuePrefix = 'VALUE_PREFIX'
}

export type McpSecretMoveCandidate = {
  __typename?: 'McpSecretMoveCandidate';
  field: Scalars['String']['output'];
  matchedBy: McpSecretMatch;
  serverId: Scalars['String']['output'];
};

export enum McpSecretState {
  Configured = 'CONFIGURED',
  Missing = 'MISSING',
  Plain = 'PLAIN',
  VaultUnavailable = 'VAULT_UNAVAILABLE'
}

export type McpSecretSuggestionRule = {
  __typename?: 'McpSecretSuggestionRule';
  alwaysSecretFields: Array<Scalars['String']['output']>;
  nameKeywords: Array<Scalars['String']['output']>;
  valuePrefixes: Array<Scalars['String']['output']>;
};

export type McpServerConfigUnion = StdioMcpServerConfig | StreamableHttpMcpServerConfig;

export type McpServerFailure = {
  __typename?: 'McpServerFailure';
  reason: Scalars['String']['output'];
  serverId: Scalars['String']['output'];
};

export type McpServerField = {
  __typename?: 'McpServerField';
  field: Scalars['String']['output'];
  serverId: Scalars['String']['output'];
};

export type McpServerFieldInput = {
  field: Scalars['String']['input'];
  serverId: Scalars['String']['input'];
};

export type McpServerInput = {
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  serverId: Scalars['String']['input'];
  stdioConfig?: InputMaybe<StdioMcpServerConfigInput>;
  streamableHttpConfig?: InputMaybe<StreamableHttpMcpServerConfigInput>;
  toolNamePrefix?: InputMaybe<Scalars['String']['input']>;
  transportType: McpTransportTypeEnum;
};

export type McpTokenInput = {
  keep?: InputMaybe<Scalars['Boolean']['input']>;
  value?: InputMaybe<Scalars['String']['input']>;
};

export enum McpTransportTypeEnum {
  Stdio = 'STDIO',
  StreamableHttp = 'STREAMABLE_HTTP'
}

export enum MeaningSearchPhase {
  Downloading = 'DOWNLOADING',
  Indexing = 'INDEXING',
  Loading = 'LOADING'
}

export enum MeaningSearchState {
  Preparing = 'PREPARING',
  Ready = 'READY',
  Unavailable = 'UNAVAILABLE'
}

export type MeaningSearchStatus = {
  __typename?: 'MeaningSearchStatus';
  done?: Maybe<Scalars['Int']['output']>;
  phase?: Maybe<MeaningSearchPhase>;
  reason?: Maybe<Scalars['String']['output']>;
  state: MeaningSearchState;
  total?: Maybe<Scalars['Int']['output']>;
};

export type MemoryAvailabilitySummary = {
  __typename?: 'MemoryAvailabilitySummary';
  hasRawArchive: Scalars['Boolean']['output'];
  hasRawTraces: Scalars['Boolean']['output'];
  hasWorkJournal: Scalars['Boolean']['output'];
  latestMemoryAt?: Maybe<Scalars['String']['output']>;
};

export type MemoryExplorerSourceInput = {
  memorySyncSourceId?: InputMaybe<Scalars['String']['input']>;
  type: MemoryExplorerSourceType;
};

export type MemoryExplorerSourceOption = {
  __typename?: 'MemoryExplorerSourceOption';
  displayName?: Maybe<Scalars['String']['output']>;
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
  lastImportedAt?: Maybe<Scalars['String']['output']>;
  lastSyncStatus?: Maybe<Scalars['String']['output']>;
  memorySyncSourceId?: Maybe<Scalars['String']['output']>;
  readOnly: Scalars['Boolean']['output'];
  type: MemoryExplorerSourceType;
};

export enum MemoryExplorerSourceType {
  Imported = 'IMPORTED',
  Local = 'LOCAL'
}

export type MemoryFileAttachment = {
  __typename?: 'MemoryFileAttachment';
  fileName?: Maybe<Scalars['String']['output']>;
  fileType: Scalars['String']['output'];
  uri: Scalars['String']['output'];
};

export enum MemoryGroupKind {
  Org = 'ORG',
  Team = 'TEAM'
}

export type MemoryGroupMember = {
  __typename?: 'MemoryGroupMember';
  id: Scalars['String']['output'];
  kind: MemoryGroupMemberKind;
  memberCount?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  shared: Scalars['Boolean']['output'];
};

export enum MemoryGroupMemberKind {
  Agent = 'AGENT',
  Team = 'TEAM'
}

export type MemoryHubConnectionInfoGql = {
  __typename?: 'MemoryHubConnectionInfoGql';
  advertisedHubBaseUrl?: Maybe<Scalars['String']['output']>;
  credentials: Array<MemoryHubCredentialSummaryGql>;
  healthEndpointUrl?: Maybe<Scalars['String']['output']>;
  hubEnabled: Scalars['Boolean']['output'];
  ingestEndpointUrl?: Maybe<Scalars['String']['output']>;
  secureTransportWarning?: Maybe<Scalars['String']['output']>;
};

export enum MemoryHubConnectionTestMode {
  Draft = 'DRAFT',
  Saved = 'SAVED'
}

export type MemoryHubConnectionTestResultGql = {
  __typename?: 'MemoryHubConnectionTestResultGql';
  authenticated: Scalars['Boolean']['output'];
  hubEnabled: Scalars['Boolean']['output'];
  memorySyncSourceId: Scalars['String']['output'];
  message?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
};

export type MemoryHubCredentialMutationResultGql = {
  __typename?: 'MemoryHubCredentialMutationResultGql';
  credential: MemoryHubCredentialSummaryGql;
  plaintextToken?: Maybe<Scalars['String']['output']>;
};

export type MemoryHubCredentialSummaryGql = {
  __typename?: 'MemoryHubCredentialSummaryGql';
  boundMemorySyncSourceId?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  credentialId: Scalars['String']['output'];
  label?: Maybe<Scalars['String']['output']>;
  lastUsedAt?: Maybe<Scalars['String']['output']>;
  revokedAt?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
};

export type MemoryImportSummaryGql = {
  __typename?: 'MemoryImportSummaryGql';
  displayName?: Maybe<Scalars['String']['output']>;
  fileCount: Scalars['Int']['output'];
  firstImportedAt?: Maybe<Scalars['String']['output']>;
  lastCommittedAt?: Maybe<Scalars['String']['output']>;
  lastCommittedBatchId?: Maybe<Scalars['String']['output']>;
  lastError?: Maybe<Scalars['String']['output']>;
  lastImportedAt?: Maybe<Scalars['String']['output']>;
  lastKnownEndpoint?: Maybe<Scalars['String']['output']>;
  lastSyncStatus?: Maybe<Scalars['String']['output']>;
  memorySyncSourceId: Scalars['String']['output'];
  totalBytes: Scalars['Float']['output'];
};

export type MemoryIndexStatus = {
  __typename?: 'MemoryIndexStatus';
  activeModelId: Scalars['String']['output'];
  journalFileCount: Scalars['Int']['output'];
  meaningIndexModelId?: Maybe<Scalars['String']['output']>;
  meaningNote?: Maybe<Scalars['String']['output']>;
  runCount: Scalars['Int']['output'];
  state: Scalars['String']['output'];
  steps: Array<MemoryIndexStep>;
  textIndexHasContent: Scalars['Boolean']['output'];
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type MemoryIndexStep = {
  __typename?: 'MemoryIndexStep';
  done: Scalars['Int']['output'];
  failureMessage?: Maybe<Scalars['String']['output']>;
  state: Scalars['String']['output'];
  step: Scalars['String']['output'];
  total: Scalars['Int']['output'];
  unit: Scalars['String']['output'];
};

export type MemoryRunSubject = {
  __typename?: 'MemoryRunSubject';
  agentDefinitionId?: Maybe<Scalars['String']['output']>;
  agentRunId?: Maybe<Scalars['String']['output']>;
  kind: Scalars['String']['output'];
  orgRunId?: Maybe<Scalars['String']['output']>;
  runId?: Maybe<Scalars['String']['output']>;
  runKey?: Maybe<Scalars['String']['output']>;
  teamRunId?: Maybe<Scalars['String']['output']>;
};

export type MemorySearchMatch = {
  __typename?: 'MemorySearchMatch';
  day?: Maybe<Scalars['String']['output']>;
  journalFile: Scalars['String']['output'];
  journalFileName: Scalars['String']['output'];
  lineEnd: Scalars['Int']['output'];
  lineStart: Scalars['Int']['output'];
  matchedBy: Scalars['String']['output'];
  matchedWords: Array<Scalars['String']['output']>;
  snippet: Scalars['String']['output'];
};

export type MemorySearchResult = {
  __typename?: 'MemorySearchResult';
  coverage?: Maybe<Scalars['String']['output']>;
  note?: Maybe<Scalars['String']['output']>;
  results: Array<MemorySearchRunResult>;
  wordsNotFound: Array<Scalars['String']['output']>;
};

export type MemorySearchRunResult = {
  __typename?: 'MemorySearchRunResult';
  agent: Scalars['String']['output'];
  firstDay?: Maybe<Scalars['String']['output']>;
  latestDay?: Maybe<Scalars['String']['output']>;
  matches: Array<MemorySearchMatch>;
  member?: Maybe<Scalars['String']['output']>;
  org?: Maybe<Scalars['String']['output']>;
  runId: Scalars['String']['output'];
  source: Scalars['String']['output'];
  subject: MemoryRunSubject;
  team?: Maybe<Scalars['String']['output']>;
  workspace?: Maybe<Scalars['String']['output']>;
};

export type MemorySyncFileFailureGql = {
  __typename?: 'MemorySyncFileFailureGql';
  attempts: Scalars['Int']['output'];
  kind: Scalars['String']['output'];
  lastFailedAt: Scalars['String']['output'];
  nextAttemptAt: Scalars['String']['output'];
  reason: Scalars['String']['output'];
  relativePath: Scalars['String']['output'];
  size: Scalars['Float']['output'];
};

export type MemorySyncHubConfigGql = {
  __typename?: 'MemorySyncHubConfigGql';
  advertisedHubBaseUrl?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type MemorySyncRunResultGql = {
  __typename?: 'MemorySyncRunResultGql';
  changedFiles: Scalars['Int']['output'];
  committedBatches: Scalars['Int']['output'];
  deferredFiles: Scalars['Int']['output'];
  duplicateBatches: Scalars['Int']['output'];
  failedFiles: Scalars['Int']['output'];
  finishedAt: Scalars['String']['output'];
  scannedFiles: Scalars['Int']['output'];
  startedAt: Scalars['String']['output'];
  unchangedFiles: Scalars['Int']['output'];
};

export type MemorySyncSourceConfigGql = {
  __typename?: 'MemorySyncSourceConfigGql';
  backgroundEnabled: Scalars['Boolean']['output'];
  batchSize: Scalars['Int']['output'];
  displayName?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  hubBaseUrl?: Maybe<Scalars['String']['output']>;
  hubTokenConfigured: Scalars['Boolean']['output'];
  hubTokenPreview?: Maybe<Scalars['String']['output']>;
  intervalMs: Scalars['Int']['output'];
  memorySyncSourceId?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type MemorySyncSourceStateGql = {
  __typename?: 'MemorySyncSourceStateGql';
  fileFailureCount: Scalars['Int']['output'];
  fileFailures: Array<MemorySyncFileFailureGql>;
  jobState: Scalars['String']['output'];
  lastError?: Maybe<Scalars['String']['output']>;
  lastSuccessfulSyncAt?: Maybe<Scalars['String']['output']>;
  trackedFileCount: Scalars['Int']['output'];
};

export type MemorySyncStatusGql = {
  __typename?: 'MemorySyncStatusGql';
  connectionInfo: MemoryHubConnectionInfoGql;
  hub: MemorySyncHubConfigGql;
  imports: Array<MemoryImportSummaryGql>;
  oneTimePlaintextToken?: Maybe<Scalars['String']['output']>;
  source: MemorySyncSourceConfigGql;
  sourceState?: Maybe<MemorySyncSourceStateGql>;
};

export type MemoryTraceEvent = {
  __typename?: 'MemoryTraceEvent';
  content?: Maybe<Scalars['String']['output']>;
  fileAttachments?: Maybe<Array<MemoryFileAttachment>>;
  id?: Maybe<Scalars['String']['output']>;
  media?: Maybe<Scalars['JSON']['output']>;
  scope: Scalars['String']['output'];
  seq?: Maybe<Scalars['Int']['output']>;
  sourceEvent?: Maybe<Scalars['String']['output']>;
  toolArgs?: Maybe<Scalars['JSON']['output']>;
  toolCallId?: Maybe<Scalars['String']['output']>;
  toolError?: Maybe<Scalars['String']['output']>;
  toolName?: Maybe<Scalars['String']['output']>;
  toolResult?: Maybe<Scalars['JSON']['output']>;
  traceType: Scalars['String']['output'];
  ts: Scalars['Float']['output'];
  turnId?: Maybe<Scalars['String']['output']>;
};

export type ModelDetail = {
  __typename?: 'ModelDetail';
  activeContextTokens?: Maybe<Scalars['Int']['output']>;
  canonicalName: Scalars['String']['output'];
  configSchema?: Maybe<Scalars['JSON']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  hostUrl?: Maybe<Scalars['String']['output']>;
  maxContextTokens?: Maybe<Scalars['Int']['output']>;
  maxInputTokens?: Maybe<Scalars['Int']['output']>;
  maxOutputTokens?: Maybe<Scalars['Int']['output']>;
  metadataProvenance?: Maybe<ModelMetadataProvenance>;
  modelIdentifier: Scalars['String']['output'];
  name: Scalars['String']['output'];
  providerId: Scalars['String']['output'];
  providerName: Scalars['String']['output'];
  providerType: Scalars['String']['output'];
  runtime: Scalars['String']['output'];
  selectionPresentation?: Maybe<ModelSelectionPresentation>;
  value: Scalars['String']['output'];
};

export enum ModelMetadataProvenance {
  CuratedFallback = 'CURATED_FALLBACK',
  CuratedOnly = 'CURATED_ONLY',
  Live = 'LIVE'
}

export type ModelSelectionPresentation = {
  __typename?: 'ModelSelectionPresentation';
  recommended: Scalars['Boolean']['output'];
};

export type ModelSourceStatusObject = {
  __typename?: 'ModelSourceStatusObject';
  failedUnitCount: Scalars['Int']['output'];
  modelCount: Scalars['Int']['output'];
  safeMessage?: Maybe<Scalars['String']['output']>;
  state: Scalars['String']['output'];
  successfulUnitCount: Scalars['Int']['output'];
};

export type MoveMcpSecretsToVaultResult = {
  __typename?: 'MoveMcpSecretsToVaultResult';
  backupPath?: Maybe<Scalars['String']['output']>;
  moved: Array<McpServerField>;
  serversFailingAfterMove: Array<McpServerFailure>;
  skipped: Array<McpServerField>;
};

export type Mutation = {
  __typename?: 'Mutation';
  acceptPairRequest: PeerNodeGql;
  addAgentRuntimeAccount: AgentRuntimeAccountResult;
  addProjectTaskComment: ProjectTask;
  addProjectWorkspace: Project;
  addSkillSource: Array<SkillSource>;
  archiveStoredAgentOrgRun: AgentOrgStoredRunMutationResult;
  archiveStoredAgentRunGroup: ArchiveStoredAgentRunGroupMutationResult;
  archiveStoredRun: ArchiveStoredRunMutationResult;
  archiveStoredTeamRun: ArchiveStoredTeamRunMutationResult;
  cancelEmbeddingModelDownload: Scalars['Boolean']['output'];
  cancelPairRequest: Scalars['Boolean']['output'];
  cancelPendingRemoteStart: PendingRemoteStartActionResult;
  cancelPreparedAgentRun: CancelPreparedAgentRunResult;
  changePeerAddress: PeerNodeGql;
  checkAgentPackageUpdates: Array<AgentPackage>;
  checkAgentRuntimes: Scalars['Boolean']['output'];
  checkGitHubSkillSourceUpdates: SkillSourceOperationResult;
  clearUpdateNotification: Array<UpdateNotification>;
  configureMcpServer: ConfigureMcpServerResult;
  connectGitHub: GitHubConnection;
  connectIntegration: IntegrationView;
  createAgentDefinition: AgentDefinition;
  createAgentOrgDefinition: AgentOrgDefinition;
  createAgentOrgRun: AgentOrgRunMutationResult;
  createAgentRun: CreateAgentRunResult;
  createAgentTeamDefinition: AgentTeamDefinition;
  createAgentTeamRun: CreateAgentTeamRunResult;
  createCustomProvider: ProviderCredentialSettingObject;
  createFileOrFolder: Scalars['String']['output'];
  createMemoryHubSourceCredential: MemoryHubCredentialMutationResultGql;
  createPairingGrant: PairingGrantGql;
  createProject: Project;
  createProjectTask: ProjectTask;
  createSkill: Skill;
  createWorkspace: WorkspaceMetadata;
  deleteAgentDefinition: DeleteAgentDefinitionResult;
  deleteAgentOrgDefinition: Scalars['Boolean']['output'];
  deleteAgentTeamDefinition: DeleteAgentTeamDefinitionResult;
  deleteCustomProvider: DeleteCustomProviderResult;
  deleteFileOrFolder: Scalars['String']['output'];
  deleteMcpServer: DeleteMcpServerResult;
  deleteProject: Scalars['Boolean']['output'];
  deleteProjectTask: Scalars['Boolean']['output'];
  deleteServerSetting: Scalars['String']['output'];
  deleteSkill: DeleteSkillResult;
  deleteSkillFile: Scalars['Boolean']['output'];
  deleteStoredAgentOrgRun: AgentOrgStoredRunMutationResult;
  deleteStoredRun: DeleteStoredRunMutationResult;
  deleteStoredTeamRun: DeleteStoredTeamRunMutationResult;
  disableSkill: Skill;
  disconnectGitHub: GitHubConnection;
  disconnectIntegration: IntegrationView;
  discoverAndRegisterMcpServerTools: DiscoverAndRegisterMcpServerToolsResult;
  downloadEmbeddingModel: Scalars['Boolean']['output'];
  enableSkill: Skill;
  endAgentRuntimeSignIn: AgentRuntimeAccountResult;
  ensureProviderModelCatalog: ProviderModelCatalogSnapshotObject;
  importAgentPackage: Array<AgentPackage>;
  importApplicationPackage: Array<ApplicationPackage>;
  importGitHubSkillSource: SkillSourceOperationResult;
  importIntegrations: Array<IntegrationView>;
  importMcpServerConfigs: ImportMcpServerConfigsResult;
  indexAllProjectTasks: Scalars['Int']['output'];
  indexProjectTasks: Scalars['Boolean']['output'];
  installExtension?: Maybe<ExtensionItemGql>;
  installListedApplication: ApplicationListing;
  markUpdateNotificationsRead: Array<UpdateNotification>;
  moveFileOrFolder: Scalars['String']['output'];
  moveMcpSecretsToVault: MoveMcpSecretsToVaultResult;
  openModelRouterAgent: Scalars['String']['output'];
  pairWithNode: PairOutcomeGql;
  prepareAgentRun: PrepareAgentRunResult;
  probeCustomProvider: CustomProviderProbeResultObject;
  rebuildMemoryIndex: Scalars['Boolean']['output'];
  rebuildProjectTaskIndex: Scalars['Boolean']['output'];
  regenerateMemoryHubSourceCredential: MemoryHubCredentialMutationResultGql;
  reinstallListedApplication: ApplicationListing;
  rejectPairRequest: Scalars['Boolean']['output'];
  reloadAgentPackage: Array<AgentPackage>;
  reloadAgentPackageDefinitions: Scalars['Boolean']['output'];
  reloadApplicationPackage: Array<ApplicationPackage>;
  reloadProviderModelCatalog: ProviderModelCatalogSnapshotObject;
  reloadSkillCatalog: SkillCatalogReloadResult;
  reloadToolSchema: ReloadToolSchemaResult;
  removeAgentPackage: Array<AgentPackage>;
  removeAgentRuntimeAccount: AgentRuntimeAccountResult;
  removeApplicationPackage: Array<ApplicationPackage>;
  removeEmbeddingModel: Scalars['Boolean']['output'];
  removeExtension?: Maybe<ExtensionItemGql>;
  removeGitHubSkillSource: SkillSourceOperationResult;
  removeIntegrationSource: IntegrationSourceRemoval;
  removeProjectWorkspace: Project;
  removeSkillSource: Array<SkillSource>;
  removeWorkspace: RemoveWorkspaceResultInfo;
  renameFileOrFolder: Scalars['String']['output'];
  renamePeerNode: PeerNodeGql;
  replaceCustomProviderKey: ProviderCredentialSettingObject;
  resetAgentOrgPersonalSetting: AgentOrgDefinition;
  resetAgentPersonalSetting: AgentDefinition;
  resetAgentTeamPersonalSetting: AgentTeamDefinition;
  retryEmbeddingModel: Scalars['Boolean']['output'];
  revokeMemoryHubSourceCredential: MemoryHubCredentialSummaryGql;
  runAppDataMigration: AppDataMigrationMutationResult;
  saveGeminiVertexProject: GeminiConfigurationCommandResult;
  setAutomaticUpdates: UpdateAutomationSettings;
  setExtensionEnabled?: Maybe<ExtensionItemGql>;
  setModelRouterLaunch: Scalars['JSON']['output'];
  setModelRoutingAutoApprove: Scalars['JSON']['output'];
  setModelRoutingEnabled: Scalars['JSON']['output'];
  setModelRoutingTimeLimit: Scalars['JSON']['output'];
  setNodeVisibility: NodeVisibilityGql;
  setPersonAvatar: PersonProfile;
  setUpdateCheckInterval: UpdateAutomationSettings;
  setUpdateChecksEnabled: UpdateChecksCapability;
  startAgentRuntimeSignIn: AgentRuntimeAccountResult;
  startMemoryIndexing: Scalars['Boolean']['output'];
  startMemorySync: MemorySyncRunResultGql;
  startPendingRemoteStart: PendingRemoteStartActionResult;
  stopTeamRunMember: StopTeamRunMemberResult;
  stopUsingVpnNetwork: PrivateNetworkVpnGql;
  switchAgentRuntimeChannel: Scalars['Boolean']['output'];
  terminateAgentOrgRun: AgentOrgRunMutationResult;
  terminateAgentRun: TerminateAgentRunResult;
  terminateAgentTeamRun: TerminateAgentTeamRunResult;
  testIntegration: IntegrationView;
  testMemoryHubConnection: MemoryHubConnectionTestResultGql;
  unpairPeerNode: Scalars['Boolean']['output'];
  updateAgentDefinition: AgentDefinition;
  updateAgentOrgDefinition: AgentOrgDefinition;
  updateAgentPackage: Array<AgentPackage>;
  updateAgentRuntime: Scalars['Boolean']['output'];
  updateAgentTeamDefinition: AgentTeamDefinition;
  updateExtension?: Maybe<ExtensionItemGql>;
  updateGitHubSkillSource: SkillSourceOperationResult;
  updateIntegrationSource: Array<IntegrationSourceView>;
  updateListedApplication: ApplicationListing;
  updateMemoryHubConfig: MemorySyncStatusGql;
  updateMemorySyncSourceConfig: MemorySyncStatusGql;
  updateProject: Project;
  updateProjectTask: ProjectTask;
  updateProjectWorkspace: Project;
  updateServerSetting: Scalars['String']['output'];
  updateSkill: Skill;
  updateStoppedAgentOrgRunConfig: AgentOrgRunConfigUpdateResult;
  updateStoppedAgentRunSelection: UpdateStoppedAgentRunSelectionResult;
  updateTeamRunSelections: UpdateTeamRunSelectionsResult;
  uploadSkillFile: Scalars['Boolean']['output'];
  useAgentRuntimeAccount: AgentRuntimeAccountResult;
  useEmbeddingModel: Scalars['Boolean']['output'];
  useGeminiMode: GeminiConfigurationCommandResult;
  useSearchProvider: Scalars['String']['output'];
  useVpnNetwork: PrivateNetworkVpnGql;
  writeFileContent: Scalars['String']['output'];
};


export type MutationAcceptPairRequestArgs = {
  id: Scalars['String']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
};


export type MutationAddAgentRuntimeAccountArgs = {
  runtimeKind: Scalars['String']['input'];
};


export type MutationAddProjectTaskCommentArgs = {
  input: AddProjectTaskCommentInput;
};


export type MutationAddProjectWorkspaceArgs = {
  input: AddProjectWorkspaceInput;
};


export type MutationAddSkillSourceArgs = {
  path: Scalars['String']['input'];
};


export type MutationArchiveStoredAgentOrgRunArgs = {
  orgRunId: Scalars['String']['input'];
};


export type MutationArchiveStoredAgentRunGroupArgs = {
  agentDefinitionId: Scalars['String']['input'];
  workspaceRootPath: Scalars['String']['input'];
};


export type MutationArchiveStoredRunArgs = {
  runId: Scalars['String']['input'];
};


export type MutationArchiveStoredTeamRunArgs = {
  teamRunId: Scalars['String']['input'];
};


export type MutationCancelEmbeddingModelDownloadArgs = {
  modelId: Scalars['String']['input'];
};


export type MutationCancelPairRequestArgs = {
  requestId: Scalars['String']['input'];
};


export type MutationCancelPendingRemoteStartArgs = {
  pendingId: Scalars['String']['input'];
};


export type MutationCancelPreparedAgentRunArgs = {
  agentRunId: Scalars['String']['input'];
};


export type MutationChangePeerAddressArgs = {
  address: Scalars['String']['input'];
  nodeId: Scalars['String']['input'];
};


export type MutationCheckAgentPackageUpdatesArgs = {
  packageIds?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type MutationCheckGitHubSkillSourceUpdatesArgs = {
  sourceIds?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type MutationClearUpdateNotificationArgs = {
  kind: UpdateNotificationKind;
  sourceId: Scalars['String']['input'];
};


export type MutationConfigureMcpServerArgs = {
  input: McpServerInput;
};


export type MutationConnectGitHubArgs = {
  token: Scalars['String']['input'];
};


export type MutationConnectIntegrationArgs = {
  id: Scalars['String']['input'];
  token: Scalars['String']['input'];
};


export type MutationCreateAgentDefinitionArgs = {
  input: CreateAgentDefinitionInput;
};


export type MutationCreateAgentOrgDefinitionArgs = {
  input: CreateAgentOrgDefinitionInput;
};


export type MutationCreateAgentOrgRunArgs = {
  input: CreateAgentOrgRunInput;
};


export type MutationCreateAgentRunArgs = {
  input: CreateAgentRunInput;
};


export type MutationCreateAgentTeamDefinitionArgs = {
  input: CreateAgentTeamDefinitionInput;
};


export type MutationCreateAgentTeamRunArgs = {
  input: CreateAgentTeamRunInput;
};


export type MutationCreateCustomProviderArgs = {
  input: CustomProviderInputObject;
};


export type MutationCreateFileOrFolderArgs = {
  isFile: Scalars['Boolean']['input'];
  path: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type MutationCreateMemoryHubSourceCredentialArgs = {
  input?: InputMaybe<CreateMemoryHubCredentialInput>;
};


export type MutationCreatePairingGrantArgs = {
  forMachine?: InputMaybe<Scalars['String']['input']>;
  forNodeId: Scalars['String']['input'];
  nameForAsker?: InputMaybe<Scalars['String']['input']>;
  relation: Scalars['String']['input'];
};


export type MutationCreateProjectArgs = {
  input: CreateProjectInput;
};


export type MutationCreateProjectTaskArgs = {
  input: CreateProjectTaskInput;
};


export type MutationCreateSkillArgs = {
  input: CreateSkillInput;
};


export type MutationCreateWorkspaceArgs = {
  input: CreateWorkspaceInput;
};


export type MutationDeleteAgentDefinitionArgs = {
  id: Scalars['String']['input'];
};


export type MutationDeleteAgentOrgDefinitionArgs = {
  id: Scalars['String']['input'];
};


export type MutationDeleteAgentTeamDefinitionArgs = {
  id: Scalars['String']['input'];
};


export type MutationDeleteCustomProviderArgs = {
  providerId: Scalars['String']['input'];
};


export type MutationDeleteFileOrFolderArgs = {
  path: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type MutationDeleteMcpServerArgs = {
  serverId: Scalars['String']['input'];
};


export type MutationDeleteProjectArgs = {
  projectId: Scalars['String']['input'];
};


export type MutationDeleteProjectTaskArgs = {
  input: DeleteProjectTaskInput;
};


export type MutationDeleteServerSettingArgs = {
  key: Scalars['String']['input'];
};


export type MutationDeleteSkillArgs = {
  name: Scalars['String']['input'];
};


export type MutationDeleteSkillFileArgs = {
  path: Scalars['String']['input'];
  skillName: Scalars['String']['input'];
};


export type MutationDeleteStoredAgentOrgRunArgs = {
  orgRunId: Scalars['String']['input'];
};


export type MutationDeleteStoredRunArgs = {
  runId: Scalars['String']['input'];
};


export type MutationDeleteStoredTeamRunArgs = {
  teamRunId: Scalars['String']['input'];
};


export type MutationDisableSkillArgs = {
  name: Scalars['String']['input'];
};


export type MutationDisconnectIntegrationArgs = {
  id: Scalars['String']['input'];
};


export type MutationDiscoverAndRegisterMcpServerToolsArgs = {
  serverId: Scalars['String']['input'];
};


export type MutationDownloadEmbeddingModelArgs = {
  modelId: Scalars['String']['input'];
};


export type MutationEnableSkillArgs = {
  name: Scalars['String']['input'];
};


export type MutationEndAgentRuntimeSignInArgs = {
  runtimeKind: Scalars['String']['input'];
};


export type MutationEnsureProviderModelCatalogArgs = {
  providerId: Scalars['String']['input'];
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
};


export type MutationImportAgentPackageArgs = {
  input: ImportAgentPackageInput;
};


export type MutationImportApplicationPackageArgs = {
  input: ImportApplicationPackageInput;
};


export type MutationImportGitHubSkillSourceArgs = {
  repositoryUrl: Scalars['String']['input'];
};


export type MutationImportIntegrationsArgs = {
  location: Scalars['String']['input'];
};


export type MutationImportMcpServerConfigsArgs = {
  jsonString: Scalars['String']['input'];
};


export type MutationIndexProjectTasksArgs = {
  projectId: Scalars['String']['input'];
};


export type MutationInstallExtensionArgs = {
  id: Scalars['String']['input'];
};


export type MutationInstallListedApplicationArgs = {
  listingId: Scalars['String']['input'];
};


export type MutationMoveFileOrFolderArgs = {
  destinationPath: Scalars['String']['input'];
  sourcePath: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type MutationMoveMcpSecretsToVaultArgs = {
  selection: Array<McpServerFieldInput>;
};


export type MutationPairWithNodeArgs = {
  address: Scalars['String']['input'];
  addresses?: InputMaybe<Array<Scalars['String']['input']>>;
  grant?: InputMaybe<Scalars['String']['input']>;
  machine?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nodeId?: InputMaybe<Scalars['String']['input']>;
};


export type MutationPrepareAgentRunArgs = {
  input: CreateAgentRunInput;
};


export type MutationProbeCustomProviderArgs = {
  input: CustomProviderInputObject;
};


export type MutationRebuildProjectTaskIndexArgs = {
  projectId: Scalars['String']['input'];
};


export type MutationRegenerateMemoryHubSourceCredentialArgs = {
  credentialId: Scalars['String']['input'];
};


export type MutationReinstallListedApplicationArgs = {
  listingId: Scalars['String']['input'];
};


export type MutationRejectPairRequestArgs = {
  id: Scalars['String']['input'];
};


export type MutationReloadAgentPackageArgs = {
  packageId: Scalars['String']['input'];
};


export type MutationReloadApplicationPackageArgs = {
  packageId: Scalars['String']['input'];
};


export type MutationReloadProviderModelCatalogArgs = {
  providerId: Scalars['String']['input'];
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
};


export type MutationReloadToolSchemaArgs = {
  name: Scalars['String']['input'];
};


export type MutationRemoveAgentPackageArgs = {
  packageId: Scalars['String']['input'];
};


export type MutationRemoveAgentRuntimeAccountArgs = {
  accountId: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
};


export type MutationRemoveApplicationPackageArgs = {
  packageId: Scalars['String']['input'];
};


export type MutationRemoveEmbeddingModelArgs = {
  modelId: Scalars['String']['input'];
};


export type MutationRemoveExtensionArgs = {
  id: Scalars['String']['input'];
};


export type MutationRemoveGitHubSkillSourceArgs = {
  sourceId: Scalars['String']['input'];
};


export type MutationRemoveIntegrationSourceArgs = {
  sourceId: Scalars['String']['input'];
};


export type MutationRemoveProjectWorkspaceArgs = {
  input: RemoveProjectWorkspaceInput;
};


export type MutationRemoveSkillSourceArgs = {
  path: Scalars['String']['input'];
};


export type MutationRemoveWorkspaceArgs = {
  input: RemoveWorkspaceInput;
};


export type MutationRenameFileOrFolderArgs = {
  newName: Scalars['String']['input'];
  targetPath: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type MutationRenamePeerNodeArgs = {
  name: Scalars['String']['input'];
  nodeId: Scalars['String']['input'];
};


export type MutationReplaceCustomProviderKeyArgs = {
  apiKey: Scalars['String']['input'];
  providerId: Scalars['String']['input'];
};


export type MutationResetAgentOrgPersonalSettingArgs = {
  definitionId: Scalars['String']['input'];
  setting: PersonalSetting;
};


export type MutationResetAgentPersonalSettingArgs = {
  definitionId: Scalars['String']['input'];
  setting: PersonalSetting;
};


export type MutationResetAgentTeamPersonalSettingArgs = {
  definitionId: Scalars['String']['input'];
  setting: PersonalSetting;
};


export type MutationRevokeMemoryHubSourceCredentialArgs = {
  credentialId: Scalars['String']['input'];
};


export type MutationRunAppDataMigrationArgs = {
  migrationId: Scalars['String']['input'];
};


export type MutationSaveGeminiVertexProjectArgs = {
  activateAfterSave: Scalars['Boolean']['input'];
  location: Scalars['String']['input'];
  project: Scalars['String']['input'];
};


export type MutationSetAutomaticUpdatesArgs = {
  enabled: Scalars['Boolean']['input'];
  kind: UpdateNotificationKind;
};


export type MutationSetExtensionEnabledArgs = {
  enabled: Scalars['Boolean']['input'];
  id: Scalars['String']['input'];
};


export type MutationSetModelRouterLaunchArgs = {
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
};


export type MutationSetModelRoutingAutoApproveArgs = {
  enabled: Scalars['Boolean']['input'];
};


export type MutationSetModelRoutingEnabledArgs = {
  enabled: Scalars['Boolean']['input'];
};


export type MutationSetModelRoutingTimeLimitArgs = {
  minutes: Scalars['Int']['input'];
};


export type MutationSetNodeVisibilityArgs = {
  localNetwork?: InputMaybe<Scalars['Boolean']['input']>;
  privateNetwork?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationSetPersonAvatarArgs = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
};


export type MutationSetUpdateCheckIntervalArgs = {
  kind: UpdateNotificationKind;
  minutes: Scalars['Int']['input'];
};


export type MutationSetUpdateChecksEnabledArgs = {
  enabled: Scalars['Boolean']['input'];
};


export type MutationStartAgentRuntimeSignInArgs = {
  accountId: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
};


export type MutationStartPendingRemoteStartArgs = {
  launches: Array<RemoteLaunchInput>;
  pendingId: Scalars['String']['input'];
};


export type MutationStopTeamRunMemberArgs = {
  memberRunId: Scalars['String']['input'];
  teamRunId: Scalars['String']['input'];
};


export type MutationSwitchAgentRuntimeChannelArgs = {
  runtimeKind: Scalars['String']['input'];
};


export type MutationTerminateAgentOrgRunArgs = {
  agentOrgRunId: Scalars['String']['input'];
};


export type MutationTerminateAgentRunArgs = {
  agentRunId: Scalars['String']['input'];
};


export type MutationTerminateAgentTeamRunArgs = {
  teamRunId: Scalars['String']['input'];
};


export type MutationTestIntegrationArgs = {
  id: Scalars['String']['input'];
};


export type MutationTestMemoryHubConnectionArgs = {
  input: TestMemoryHubConnectionInput;
};


export type MutationUnpairPeerNodeArgs = {
  nodeId: Scalars['String']['input'];
};


export type MutationUpdateAgentDefinitionArgs = {
  input: UpdateAgentDefinitionInput;
};


export type MutationUpdateAgentOrgDefinitionArgs = {
  input: UpdateAgentOrgDefinitionInput;
};


export type MutationUpdateAgentPackageArgs = {
  packageId: Scalars['String']['input'];
};


export type MutationUpdateAgentRuntimeArgs = {
  runtimeKind: Scalars['String']['input'];
};


export type MutationUpdateAgentTeamDefinitionArgs = {
  input: UpdateAgentTeamDefinitionInput;
};


export type MutationUpdateExtensionArgs = {
  id: Scalars['String']['input'];
};


export type MutationUpdateGitHubSkillSourceArgs = {
  sourceId: Scalars['String']['input'];
};


export type MutationUpdateIntegrationSourceArgs = {
  sourceId: Scalars['String']['input'];
};


export type MutationUpdateListedApplicationArgs = {
  listingId: Scalars['String']['input'];
};


export type MutationUpdateMemoryHubConfigArgs = {
  input: UpdateMemoryHubConfigInput;
};


export type MutationUpdateMemorySyncSourceConfigArgs = {
  input: UpdateMemorySyncSourceConfigInput;
};


export type MutationUpdateProjectArgs = {
  input: UpdateProjectInput;
};


export type MutationUpdateProjectTaskArgs = {
  input: UpdateProjectTaskInput;
};


export type MutationUpdateProjectWorkspaceArgs = {
  input: UpdateProjectWorkspaceInput;
};


export type MutationUpdateServerSettingArgs = {
  key: Scalars['String']['input'];
  value: Scalars['String']['input'];
};


export type MutationUpdateSkillArgs = {
  input: UpdateSkillInput;
};


export type MutationUpdateStoppedAgentOrgRunConfigArgs = {
  input: UpdateStoppedAgentOrgRunConfigInput;
};


export type MutationUpdateStoppedAgentRunSelectionArgs = {
  input: UpdateStoppedAgentRunSelectionInput;
};


export type MutationUpdateTeamRunSelectionsArgs = {
  input: UpdateTeamRunSelectionsInput;
};


export type MutationUploadSkillFileArgs = {
  content: Scalars['String']['input'];
  path: Scalars['String']['input'];
  skillName: Scalars['String']['input'];
};


export type MutationUseAgentRuntimeAccountArgs = {
  accountId: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
};


export type MutationUseEmbeddingModelArgs = {
  modelId: Scalars['String']['input'];
};


export type MutationUseGeminiModeArgs = {
  mode: GeminiSetupMode;
};


export type MutationUseSearchProviderArgs = {
  provider: Scalars['String']['input'];
};


export type MutationUseVpnNetworkArgs = {
  address: Scalars['String']['input'];
};


export type MutationWriteFileContentArgs = {
  content: Scalars['String']['input'];
  filePath: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};

export type NodeVisibilityGql = {
  __typename?: 'NodeVisibilityGql';
  localNetwork: Scalars['Boolean']['output'];
  privateNetwork: Scalars['Boolean']['output'];
};

export type OutstandingPairRequestGql = {
  __typename?: 'OutstandingPairRequestGql';
  address: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  requestId: Scalars['String']['output'];
  state: Scalars['String']['output'];
};

export type PairOutcomeGql = {
  __typename?: 'PairOutcomeGql';
  peer?: Maybe<PeerNodeGql>;
  requestId?: Maybe<Scalars['String']['output']>;
  state: Scalars['String']['output'];
};

export type PairingGrantGql = {
  __typename?: 'PairingGrantGql';
  addresses: Array<Scalars['String']['output']>;
  expiresAt: Scalars['String']['output'];
  grant: Scalars['String']['output'];
};

export type PeerNodeAvailabilityGql = {
  __typename?: 'PeerNodeAvailabilityGql';
  available: Scalars['Boolean']['output'];
  refusalCode?: Maybe<Scalars['String']['output']>;
  unreachableReason?: Maybe<Scalars['String']['output']>;
};

export type PeerNodeGql = {
  __typename?: 'PeerNodeGql';
  account?: Maybe<Scalars['String']['output']>;
  addedAt: Scalars['String']['output'];
  address: Scalars['String']['output'];
  computer: Scalars['Boolean']['output'];
  machine?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  nodeId: Scalars['String']['output'];
  paired: Scalars['Boolean']['output'];
  provider?: Maybe<Scalars['String']['output']>;
  relation?: Maybe<Scalars['String']['output']>;
};

export type PeerNodeOfferEntryGql = {
  __typename?: 'PeerNodeOfferEntryGql';
  description?: Maybe<Scalars['String']['output']>;
  kind: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type PeerNodeOfferGql = {
  __typename?: 'PeerNodeOfferGql';
  entries?: Maybe<Array<PeerNodeOfferEntryGql>>;
  refusalCode?: Maybe<Scalars['String']['output']>;
  unreachableReason?: Maybe<Scalars['String']['output']>;
};

export type PendingPairRequestGql = {
  __typename?: 'PendingPairRequestGql';
  account?: Maybe<Scalars['String']['output']>;
  address: Scalars['String']['output'];
  id: Scalars['String']['output'];
  machine?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  nodeId: Scalars['String']['output'];
  receivedAt: Scalars['String']['output'];
};

export type PendingRemoteStart = {
  __typename?: 'PendingRemoteStart';
  address: Scalars['String']['output'];
  at: Scalars['String']['output'];
  id: Scalars['String']['output'];
  lastError?: Maybe<Scalars['String']['output']>;
  needsLaunch: Array<RemoteLaunchNeed>;
  node: Scalars['String']['output'];
  noticeUndelivered?: Maybe<Scalars['String']['output']>;
  startedRunId?: Maybe<Scalars['String']['output']>;
  status: PendingRemoteStartStatus;
  target: Scalars['String']['output'];
};

export type PendingRemoteStartActionResult = {
  __typename?: 'PendingRemoteStartActionResult';
  pendingStart?: Maybe<PendingRemoteStart>;
  refusal?: Maybe<Scalars['String']['output']>;
};

export enum PendingRemoteStartStatus {
  Cancelled = 'CANCELLED',
  Started = 'STARTED',
  Starting = 'STARTING',
  Waiting = 'WAITING'
}

export type PersonProfile = {
  __typename?: 'PersonProfile';
  avatarUrl?: Maybe<Scalars['String']['output']>;
};

export enum PersonalSetting {
  Avatar = 'AVATAR',
  DefaultLaunchConfig = 'DEFAULT_LAUNCH_CONFIG',
  Skills = 'SKILLS',
  Tools = 'TOOLS'
}

export enum PersonalSettingsBase {
  BuiltIn = 'BUILT_IN',
  Package = 'PACKAGE'
}

export type PossiblyBlockedNodeGql = {
  __typename?: 'PossiblyBlockedNodeGql';
  name: Scalars['String']['output'];
  nodeId: Scalars['String']['output'];
};

export type PrepareAgentRunResult = {
  __typename?: 'PrepareAgentRunResult';
  activationState?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  preparedExpiresAt?: Maybe<Scalars['String']['output']>;
  runId?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type PrivateNetworkGql = {
  __typename?: 'PrivateNetworkGql';
  machine?: Maybe<PrivateNetworkThisMachineGql>;
  machines: Array<PrivateNetworkMachineGql>;
  message: Scalars['String']['output'];
  possiblyBlocked: Array<PossiblyBlockedNodeGql>;
  range?: Maybe<Scalars['String']['output']>;
  server?: Maybe<PrivateNetworkServerGql>;
  state: Scalars['String']['output'];
  vpn: PrivateNetworkVpnGql;
};

export type PrivateNetworkMachineGql = {
  __typename?: 'PrivateNetworkMachineGql';
  account?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  ip: Scalars['String']['output'];
  name: Scalars['String']['output'];
  online: Scalars['Boolean']['output'];
  sharedBy?: Maybe<Scalars['String']['output']>;
};

export type PrivateNetworkServerGql = {
  __typename?: 'PrivateNetworkServerGql';
  devices: Array<Scalars['String']['output']>;
  here: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  port: Scalars['Int']['output'];
};

export type PrivateNetworkThisMachineGql = {
  __typename?: 'PrivateNetworkThisMachineGql';
  account?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  ip: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type PrivateNetworkVpnGql = {
  __typename?: 'PrivateNetworkVpnGql';
  inUse?: Maybe<VpnInUseGql>;
  previous?: Maybe<VpnChoiceGql>;
  state: Scalars['String']['output'];
  vpns: Array<HostVpnGql>;
};

export type Project = {
  __typename?: 'Project';
  createdAt: Scalars['String']['output'];
  description: Scalars['String']['output'];
  name: Scalars['String']['output'];
  openTaskCount: Scalars['Int']['output'];
  projectId: Scalars['String']['output'];
  taskCount: Scalars['Int']['output'];
  updatedAt: Scalars['String']['output'];
  workspaces: Array<ProjectWorkspace>;
};

/** The runs started under one Project, grouped as a workspace's are. */
export type ProjectRunHistoryObject = {
  __typename?: 'ProjectRunHistoryObject';
  agentDefinitions: Array<RunHistoryAgentGroupObject>;
  projectId: Scalars['String']['output'];
  teamDefinitions: Array<WorkspaceHistoryTeamDefinitionObject>;
};

export type ProjectTask = {
  __typename?: 'ProjectTask';
  comments: Array<ProjectTaskComment>;
  contextFiles: Array<ProjectTaskContextFile>;
  createdAt: Scalars['String']['output'];
  dependsOnTaskIds: Array<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  partOfTaskId?: Maybe<Scalars['String']['output']>;
  projectId: Scalars['String']['output'];
  root?: Maybe<TaskRoot>;
  status: ProjectTaskStatus;
  taskId: Scalars['String']['output'];
  taskKey: Scalars['String']['output'];
  title: Scalars['String']['output'];
  updatedAt: Scalars['String']['output'];
};

export type ProjectTaskComment = {
  __typename?: 'ProjectTaskComment';
  createdAt: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  text: Scalars['String']['output'];
};

export type ProjectTaskContextChangesInput = {
  addStoredFilenames?: InputMaybe<Array<Scalars['String']['input']>>;
  draftId?: InputMaybe<Scalars['String']['input']>;
  removeStoredFilenames?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type ProjectTaskContextDraftInput = {
  draftId: Scalars['String']['input'];
  storedFilenames: Array<Scalars['String']['input']>;
};

export type ProjectTaskContextFile = {
  __typename?: 'ProjectTaskContextFile';
  displayName: Scalars['String']['output'];
  locator: Scalars['String']['output'];
  mimeType: Scalars['String']['output'];
  sizeBytes: Scalars['Int']['output'];
  storedFilename: Scalars['String']['output'];
};

export type ProjectTaskIndex = {
  __typename?: 'ProjectTaskIndex';
  changed?: Maybe<Scalars['Int']['output']>;
  done?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  projectId: Scalars['String']['output'];
  state: ProjectTaskIndexState;
  total?: Maybe<Scalars['Int']['output']>;
};

export enum ProjectTaskIndexState {
  Indexing = 'INDEXING',
  NeedsUpdate = 'NEEDS_UPDATE',
  NotIndexed = 'NOT_INDEXED',
  Ready = 'READY',
  Unavailable = 'UNAVAILABLE',
  Waiting = 'WAITING'
}

export enum ProjectTaskMatchKind {
  Exact = 'EXACT',
  Meaning = 'MEANING'
}

export type ProjectTaskSearchMatch = {
  __typename?: 'ProjectTaskSearchMatch';
  match: ProjectTaskMatchKind;
  taskId: Scalars['String']['output'];
};

export type ProjectTaskSearchResult = {
  __typename?: 'ProjectTaskSearchResult';
  matches: Array<ProjectTaskSearchMatch>;
  meaningSearch: MeaningSearchStatus;
};

export enum ProjectTaskStatus {
  Cancelled = 'CANCELLED',
  Done = 'DONE',
  InProgress = 'IN_PROGRESS',
  Todo = 'TODO'
}

export type ProjectWorkspace = {
  __typename?: 'ProjectWorkspace';
  availability: ProjectWorkspaceAvailability;
  description: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  workspaceRootPath: Scalars['String']['output'];
};

export enum ProjectWorkspaceAvailability {
  Available = 'AVAILABLE',
  Unregistered = 'UNREGISTERED'
}

export type ProjectWorkspaceFormInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  workspaceRootPath: Scalars['String']['input'];
};

export type ProposedLaunch = {
  __typename?: 'ProposedLaunch';
  llmConfig: Scalars['JSON']['output'];
  llmModelIdentifier: Scalars['String']['output'];
  runtimeKind: Scalars['String']['output'];
};

export type ProviderCredentialSettingObject = {
  __typename?: 'ProviderCredentialSettingObject';
  apiKeyConfigured: Scalars['Boolean']['output'];
  provider: CatalogProviderObject;
};

export type ProviderModelCatalogSnapshotObject = {
  __typename?: 'ProviderModelCatalogSnapshotObject';
  audioModels: Array<ModelDetail>;
  imageModels: Array<ModelDetail>;
  llmModels: Array<ModelDetail>;
  ownerProvider: CatalogProviderObject;
  runtimeKind: Scalars['String']['output'];
  sources: Array<ModelSourceStatusObject>;
  videoModels: Array<ModelDetail>;
};

export type Query = {
  __typename?: 'Query';
  activeSearchProvider?: Maybe<Scalars['String']['output']>;
  agentBackgroundTaskView: AgentBackgroundTaskView;
  agentDefinition?: Maybe<AgentDefinition>;
  agentDefinitions: Array<AgentDefinition>;
  agentOrgDefinition?: Maybe<AgentOrgDefinition>;
  agentOrgDefinitions: Array<AgentOrgDefinition>;
  agentOrgEndpointCatalog: DefinitionEndpointCatalog;
  agentOrgRunModelOptions: Array<AgentOrgRunModelOptionObject>;
  agentPackages: Array<AgentPackage>;
  agentRunCollaboration?: Maybe<Scalars['JSON']['output']>;
  agentRunHistoryPage: AgentRunHistoryPage;
  agentRunModelOptions: RunModelOptionsObject;
  agentRuntimeAccountIdentities: Array<AgentRuntimeAccountIdentity>;
  agentRuntimeInstallMode: AgentRuntimeInstallMode;
  agentRuntimeSignInBrowserAvailable: Scalars['Boolean']['output'];
  agentRuntimes: Array<AgentRuntime>;
  agentSemanticMemoryFolder: SemanticMemoryFolderState;
  agentTeamDefinition?: Maybe<AgentTeamDefinition>;
  agentTeamDefinitions: Array<AgentTeamDefinition>;
  agentTeamEndpointCatalog: AgentTeamDefinitionEndpointCatalog;
  agentTeamTemplates: Array<AgentTeamDefinition>;
  agentTemplates: Array<AgentDefinition>;
  application?: Maybe<Application>;
  applicationAgentActivity: Array<ApplicationAgentActivityRow>;
  applicationListing: ApplicationListing;
  applicationPackageDetails?: Maybe<ApplicationPackageDetails>;
  applicationPackages: Array<ApplicationPackage>;
  availableAgentRuntimes: Scalars['JSON']['output'];
  availableOptionalInputProcessorNames: Array<Scalars['String']['output']>;
  availableOptionalLifecycleProcessorNames: Array<Scalars['String']['output']>;
  availableOptionalLlmResponseProcessorNames: Array<Scalars['String']['output']>;
  availableOptionalToolExecutionResultProcessorNames: Array<Scalars['String']['output']>;
  availableOptionalToolInvocationPreprocessorNames: Array<Scalars['String']['output']>;
  availableToolNames: Array<Scalars['String']['output']>;
  collaborationParticipantMessages: Scalars['JSON']['output'];
  collaboratorMentionCandidates: CollaboratorMentionCandidatesPayload;
  definitionProblems: Array<DefinitionProblem>;
  embeddingModelsStatus: EmbeddingModelsStatus;
  extensionLog: Array<Scalars['String']['output']>;
  extensions: ExtensionListGql;
  fileContent: Scalars['String']['output'];
  fileShares: Array<FileShare>;
  folderChildren: Scalars['String']['output'];
  foundOnLocalNetwork: Array<FoundOnLocalNetworkGql>;
  foundOnPrivateNetwork: FoundOnPrivateNetworkListGql;
  getAgentOrgExecutionCheckpoint: AgentOrgExecutionCheckpointPayload;
  getAgentOrgMemberFileChanges: Array<RunFileChangeEntryObject>;
  getAgentOrgMemberRunMemoryView: AgentMemoryView;
  getAgentOrgMemberTokenUsageSummary: TokenUsageRunSummaryGraphql;
  getAgentOrgRootHistory?: Maybe<AgentOrgRootHistoryObject>;
  getAgentOrgRunConfig: AgentOrgRunConfigObject;
  getAgentOrgRunInspection: Scalars['JSON']['output'];
  getAgentRunMemoryView: AgentMemoryView;
  getAgentRunResumeConfig: RunResumeConfigPayload;
  getAgentRunTokenUsageSummary: TokenUsageRunSummaryGraphql;
  getAppDataMigrations: Array<AppDataMigrationRecordObject>;
  getEffectiveStreamingContentFlushIntervalMs: Scalars['Int']['output'];
  getGeminiSetupConfig: GeminiSetupStateObject;
  getMemoryHubConnectionInfo: MemoryHubConnectionInfoGql;
  getMemorySyncStatus: MemorySyncStatusGql;
  getRunFileChanges: Array<RunFileChangeEntryObject>;
  getSecretVaultStatus: SecretVaultStatus;
  getServerSettings: Array<ServerSetting>;
  getStandaloneRunTokenUsageSummary: TokenUsageRunSummaryGraphql;
  getTeamMemberFileChanges: Array<RunFileChangeEntryObject>;
  getTeamMemberRunMemoryView: AgentMemoryView;
  getTeamMemberTokenUsageSummary: TokenUsageRunSummaryGraphql;
  getTeamRunExecutionCheckpoint: TeamRunExecutionCheckpointPayload;
  getTeamRunResumeConfig: TeamRunResumeConfigPayload;
  getTeamRunTokenUsageSummary: TokenUsageRunSummaryGraphql;
  githubConnection: GitHubConnection;
  globalSemanticMemoryFolder: SemanticMemoryFolderState;
  health: HealthStatus;
  integrationSources: Array<IntegrationSourceView>;
  integrations: Array<IntegrationView>;
  listAgentEpisodes: AgentEpisodePage;
  listAgentOrgRunsWithMemory: AgentOrgRunMemoryPage;
  listAgentOrgsWithMemory: AgentOrgWithMemoryPage;
  listAgentTeamRunsWithMemory: AgentTeamRunMemoryPage;
  listAgentTeamsWithMemory: AgentTeamWithMemoryPage;
  listAgentsWithMemory: AgentWithMemoryPage;
  listApplications: Array<Application>;
  listCollaborationRootHistory: Array<CollaborationRootHistoryItem>;
  listMemoryExplorerSources: Array<MemoryExplorerSourceOption>;
  listMemoryGroupMembers: Array<MemoryGroupMember>;
  listMemoryHubUrlCandidates: Array<ServerAddressCandidateGql>;
  listMemoryImports: Array<MemoryImportSummaryGql>;
  listUnavailableApplications: Array<UnavailableApplication>;
  listWorkspaceRunHistory: Array<WorkspaceRunHistoryGroupObject>;
  mcpSecretMoveCandidates: Array<McpSecretMoveCandidate>;
  mcpSecretSuggestionRule: McpSecretSuggestionRule;
  mcpServers: Array<McpServerConfigUnion>;
  memoryIndexStatus: MemoryIndexStatus;
  memorySearch: MemorySearchResult;
  modelRoutingRequests: Scalars['JSON']['output'];
  modelRoutingStatus: Scalars['JSON']['output'];
  nodeVisibility: NodeVisibilityGql;
  outstandingPairRequests: Array<OutstandingPairRequestGql>;
  peerNodeAvailability: PeerNodeAvailabilityGql;
  peerNodeOffer: PeerNodeOfferGql;
  peerNodes: Array<PeerNodeGql>;
  pendingPairRequests: Array<PendingPairRequestGql>;
  pendingRemoteStarts: Array<PendingRemoteStart>;
  personProfile: PersonProfile;
  previewMcpServerTools: Array<ToolDefinitionDetail>;
  privateNetwork: PrivateNetworkGql;
  project?: Maybe<Project>;
  projectRunHistory: ProjectRunHistoryObject;
  projectTaskIndexes: Array<ProjectTaskIndex>;
  projectTasks: Array<ProjectTask>;
  projects: Array<Project>;
  providerCredentialSettings: Array<ProviderCredentialSettingObject>;
  providerModelCatalogSnapshots: Array<ProviderModelCatalogSnapshotObject>;
  remoteLaunchOptions: RemoteLaunchOptions;
  runFolderWorkJournal?: Maybe<WorkJournalView>;
  runTree: Scalars['JSON']['output'];
  runtimeAvailability: RuntimeAvailabilityObject;
  runtimeAvailabilityKinds: Array<Scalars['String']['output']>;
  runtimeCurrentModelDescriptors: Array<RuntimeCurrentModelDescriptorObject>;
  searchFiles: Array<Scalars['String']['output']>;
  searchProjectTasks: ProjectTaskSearchResult;
  skill?: Maybe<Skill>;
  skillFileContent?: Maybe<Scalars['String']['output']>;
  skillFileTree?: Maybe<Scalars['String']['output']>;
  skillNameIssues: Array<SkillNameIssue>;
  skillSourceRegistryError?: Maybe<Scalars['String']['output']>;
  skillSources: Array<SkillSource>;
  skills: Array<Skill>;
  switchProposal: SwitchProposal;
  taskWorkerTasks: Array<TaskWorkerTask>;
  tasksWithoutProject: Array<TaskWithoutProject>;
  teamRunModelOptions: Array<TeamScopeModelOptionsObject>;
  tokenUsageAnalytics: TokenUsageAnalyticsResultGraphql;
  tokenUsageTaskStatisticsInPeriod: TokenUsageTaskStatisticsResultGraphql;
  tools: Array<ToolDefinitionDetail>;
  toolsGroupedByCategory: Array<ToolCategoryGroup>;
  totalCostInPeriod?: Maybe<Scalars['Float']['output']>;
  updateAutomationSettings: UpdateAutomationSettings;
  updateChecksCapability: UpdateChecksCapability;
  updateNotifications: Array<UpdateNotification>;
  usageStatisticsInPeriod: Array<UsageStatistics>;
  workspaceMetadata: WorkspaceMetadata;
  workspaceRunHistory: WorkspaceRunHistoryGroupObject;
  workspaces: Array<WorkspaceMetadata>;
};


export type QueryAgentBackgroundTaskViewArgs = {
  agentRunId: Scalars['String']['input'];
};


export type QueryAgentDefinitionArgs = {
  id: Scalars['String']['input'];
};


export type QueryAgentOrgDefinitionArgs = {
  id: Scalars['String']['input'];
};


export type QueryAgentOrgEndpointCatalogArgs = {
  id: Scalars['String']['input'];
};


export type QueryAgentOrgRunModelOptionsArgs = {
  orgRunId: Scalars['String']['input'];
  teamWorkspacePatches?: Array<AgentOrgTeamWorkspacePatchInput>;
};


export type QueryAgentRunCollaborationArgs = {
  runId: Scalars['String']['input'];
};


export type QueryAgentRunHistoryPageArgs = {
  agentRunId: Scalars['String']['input'];
  before?: InputMaybe<Scalars['String']['input']>;
  beforeTurnId?: InputMaybe<Scalars['String']['input']>;
  root?: InputMaybe<AgentRunHistoryRoot>;
};


export type QueryAgentRunModelOptionsArgs = {
  agentRunId: Scalars['String']['input'];
};


export type QueryAgentRuntimeAccountIdentitiesArgs = {
  runtimeKind: Scalars['String']['input'];
};


export type QueryAgentSemanticMemoryFolderArgs = {
  agentDefinitionId: Scalars['String']['input'];
};


export type QueryAgentTeamDefinitionArgs = {
  id: Scalars['String']['input'];
};


export type QueryAgentTeamEndpointCatalogArgs = {
  id: Scalars['String']['input'];
};


export type QueryApplicationArgs = {
  id: Scalars['String']['input'];
};


export type QueryApplicationAgentActivityArgs = {
  applicationId: Scalars['String']['input'];
};


export type QueryApplicationListingArgs = {
  refresh: Scalars['Boolean']['input'];
};


export type QueryApplicationPackageDetailsArgs = {
  packageId: Scalars['String']['input'];
};


export type QueryCollaborationParticipantMessagesArgs = {
  agentRunId: Scalars['String']['input'];
  before?: InputMaybe<Scalars['JSON']['input']>;
  rootKind: Scalars['String']['input'];
  rootRunId: Scalars['String']['input'];
};


export type QueryCollaboratorMentionCandidatesArgs = {
  focusedAgentRunId?: InputMaybe<Scalars['String']['input']>;
  rootRunId: Scalars['String']['input'];
  rootSubjectKind: Scalars['String']['input'];
};


export type QueryDefinitionProblemsArgs = {
  kind: DefinitionKind;
};


export type QueryExtensionLogArgs = {
  id: Scalars['String']['input'];
};


export type QueryExtensionsArgs = {
  refreshCatalog?: Scalars['Boolean']['input'];
};


export type QueryFileContentArgs = {
  filePath: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type QueryFolderChildrenArgs = {
  folderPath: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type QueryGetAgentOrgExecutionCheckpointArgs = {
  orgRunId: Scalars['String']['input'];
};


export type QueryGetAgentOrgMemberFileChangesArgs = {
  agentRunId: Scalars['String']['input'];
  memberAddress: Scalars['String']['input'];
  orgRunId: Scalars['String']['input'];
};


export type QueryGetAgentOrgMemberRunMemoryViewArgs = {
  agentRunId: Scalars['String']['input'];
  includeArchive?: Scalars['Boolean']['input'];
  includeRawTraceFiles?: Scalars['Boolean']['input'];
  includeRawTraces?: Scalars['Boolean']['input'];
  orgRunId: Scalars['String']['input'];
  rawTraceFileName?: InputMaybe<Scalars['String']['input']>;
  rawTraceLimit?: InputMaybe<Scalars['Int']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
  workJournal?: InputMaybe<WorkJournalWindowInput>;
};


export type QueryGetAgentOrgMemberTokenUsageSummaryArgs = {
  agentRunId: Scalars['String']['input'];
  memberAddress: Scalars['String']['input'];
  orgRunId: Scalars['String']['input'];
};


export type QueryGetAgentOrgRootHistoryArgs = {
  orgRunId: Scalars['String']['input'];
};


export type QueryGetAgentOrgRunConfigArgs = {
  orgRunId: Scalars['String']['input'];
};


export type QueryGetAgentOrgRunInspectionArgs = {
  orgRunId: Scalars['String']['input'];
};


export type QueryGetAgentRunMemoryViewArgs = {
  includeArchive?: Scalars['Boolean']['input'];
  includeRawTraceFiles?: Scalars['Boolean']['input'];
  includeRawTraces?: Scalars['Boolean']['input'];
  rawTraceFileName?: InputMaybe<Scalars['String']['input']>;
  rawTraceLimit?: InputMaybe<Scalars['Int']['input']>;
  runId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
  workJournal?: InputMaybe<WorkJournalWindowInput>;
};


export type QueryGetAgentRunResumeConfigArgs = {
  runId: Scalars['String']['input'];
};


export type QueryGetAgentRunTokenUsageSummaryArgs = {
  runId: Scalars['String']['input'];
};


export type QueryGetRunFileChangesArgs = {
  runId: Scalars['String']['input'];
};


export type QueryGetStandaloneRunTokenUsageSummaryArgs = {
  runId: Scalars['String']['input'];
};


export type QueryGetTeamMemberFileChangesArgs = {
  agentRunId: Scalars['String']['input'];
  teamRunId: Scalars['String']['input'];
};


export type QueryGetTeamMemberRunMemoryViewArgs = {
  agentRunId: Scalars['String']['input'];
  includeArchive?: Scalars['Boolean']['input'];
  includeRawTraceFiles?: Scalars['Boolean']['input'];
  includeRawTraces?: Scalars['Boolean']['input'];
  rawTraceFileName?: InputMaybe<Scalars['String']['input']>;
  rawTraceLimit?: InputMaybe<Scalars['Int']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
  teamRunId: Scalars['String']['input'];
  workJournal?: InputMaybe<WorkJournalWindowInput>;
};


export type QueryGetTeamMemberTokenUsageSummaryArgs = {
  agentRunId: Scalars['String']['input'];
  teamRunId: Scalars['String']['input'];
};


export type QueryGetTeamRunExecutionCheckpointArgs = {
  teamRunId: Scalars['String']['input'];
};


export type QueryGetTeamRunResumeConfigArgs = {
  teamRunId: Scalars['String']['input'];
};


export type QueryGetTeamRunTokenUsageSummaryArgs = {
  teamRunId: Scalars['String']['input'];
};


export type QueryListAgentEpisodesArgs = {
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  selector: AgentWithMemorySelectorInput;
  source?: InputMaybe<MemoryExplorerSourceInput>;
};


export type QueryListAgentOrgRunsWithMemoryArgs = {
  orgDefinitionId: Scalars['String']['input'];
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
};


export type QueryListAgentOrgsWithMemoryArgs = {
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
};


export type QueryListAgentTeamRunsWithMemoryArgs = {
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
  teamDefinitionId: Scalars['String']['input'];
};


export type QueryListAgentTeamsWithMemoryArgs = {
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
};


export type QueryListAgentsWithMemoryArgs = {
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<MemoryExplorerSourceInput>;
};


export type QueryListMemoryGroupMembersArgs = {
  definitionId: Scalars['String']['input'];
  kind: MemoryGroupKind;
  source?: InputMaybe<MemoryExplorerSourceInput>;
};


export type QueryListMemoryHubUrlCandidatesArgs = {
  currentNodeBaseUrl?: InputMaybe<Scalars['String']['input']>;
  manualBaseUrl?: InputMaybe<Scalars['String']['input']>;
};


export type QueryListWorkspaceRunHistoryArgs = {
  limitPerAgent?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryMemorySearchArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  query: Scalars['String']['input'];
};


export type QueryModelRoutingRequestsArgs = {
  before?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Scalars['String']['input']>;
  limit: Scalars['Int']['input'];
  outcome?: InputMaybe<Scalars['String']['input']>;
};


export type QueryPeerNodeAvailabilityArgs = {
  nodeId: Scalars['String']['input'];
};


export type QueryPeerNodeOfferArgs = {
  nodeId: Scalars['String']['input'];
};


export type QueryPendingRemoteStartsArgs = {
  agentRunId: Scalars['String']['input'];
};


export type QueryPreviewMcpServerToolsArgs = {
  input: McpServerInput;
};


export type QueryProjectArgs = {
  projectId: Scalars['String']['input'];
};


export type QueryProjectRunHistoryArgs = {
  limitPerAgent?: Scalars['Int']['input'];
  projectId: Scalars['String']['input'];
};


export type QueryProjectTasksArgs = {
  projectId: Scalars['String']['input'];
};


export type QueryProviderCredentialSettingsArgs = {
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
};


export type QueryProviderModelCatalogSnapshotsArgs = {
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRemoteLaunchOptionsArgs = {
  pendingId: Scalars['String']['input'];
  runtime?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRunFolderWorkJournalArgs = {
  runKey: Scalars['String']['input'];
  workJournal?: InputMaybe<WorkJournalWindowInput>;
};


export type QueryRunTreeArgs = {
  kind: Scalars['String']['input'];
  runId: Scalars['String']['input'];
};


export type QueryRuntimeAvailabilityArgs = {
  runtimeKind: Scalars['String']['input'];
};


export type QueryRuntimeCurrentModelDescriptorsArgs = {
  identifiers: Array<Scalars['String']['input']>;
  runtimeKind: Scalars['String']['input'];
};


export type QuerySearchFilesArgs = {
  query: Scalars['String']['input'];
  workspaceId: Scalars['String']['input'];
};


export type QuerySearchProjectTasksArgs = {
  projectId: Scalars['String']['input'];
  query: Scalars['String']['input'];
};


export type QuerySkillArgs = {
  name: Scalars['String']['input'];
};


export type QuerySkillFileContentArgs = {
  path: Scalars['String']['input'];
  skillName: Scalars['String']['input'];
};


export type QuerySkillFileTreeArgs = {
  name: Scalars['String']['input'];
};


export type QuerySwitchProposalArgs = {
  agentRunId: Scalars['String']['input'];
  root: RunRootInput;
  turnId: Scalars['String']['input'];
};


export type QueryTaskWorkerTasksArgs = {
  agentRunIds: Array<Scalars['String']['input']>;
  teamRunIds: Array<Scalars['String']['input']>;
};


export type QueryTeamRunModelOptionsArgs = {
  teamRunId: Scalars['String']['input'];
};


export type QueryTokenUsageAnalyticsArgs = {
  input: TokenUsageAnalyticsInputGraphql;
};


export type QueryTokenUsageTaskStatisticsInPeriodArgs = {
  endTime: Scalars['DateTime']['input'];
  startTime: Scalars['DateTime']['input'];
};


export type QueryToolsArgs = {
  origin?: InputMaybe<ToolOriginEnum>;
  sourceServerId?: InputMaybe<Scalars['String']['input']>;
};


export type QueryToolsGroupedByCategoryArgs = {
  origin: ToolOriginEnum;
};


export type QueryTotalCostInPeriodArgs = {
  endTime: Scalars['DateTime']['input'];
  startTime: Scalars['DateTime']['input'];
};


export type QueryUsageStatisticsInPeriodArgs = {
  endTime: Scalars['DateTime']['input'];
  startTime: Scalars['DateTime']['input'];
};


export type QueryWorkspaceMetadataArgs = {
  rootPath: Scalars['String']['input'];
};


export type QueryWorkspaceRunHistoryArgs = {
  limitPerAgent?: InputMaybe<Scalars['Int']['input']>;
  workspaceId: Scalars['String']['input'];
};

export type RawTraceFileSummary = {
  __typename?: 'RawTraceFileSummary';
  fileName: Scalars['String']['output'];
  firstTimestamp?: Maybe<Scalars['Float']['output']>;
  kind: Scalars['String']['output'];
  lastTimestamp?: Maybe<Scalars['Float']['output']>;
  recordCount: Scalars['Int']['output'];
  segmentIndex?: Maybe<Scalars['Int']['output']>;
};

export type ReloadToolSchemaResult = {
  __typename?: 'ReloadToolSchemaResult';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
  tool?: Maybe<ToolDefinitionDetail>;
};

export type RemoteLaunchInput = {
  address: Scalars['String']['input'];
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
};

export type RemoteLaunchNeed = {
  __typename?: 'RemoteLaunchNeed';
  address: Scalars['String']['output'];
  detail: Scalars['String']['output'];
  name: Scalars['String']['output'];
  suggestion?: Maybe<RemoteLaunchSuggestion>;
  why: Scalars['String']['output'];
};

export type RemoteLaunchOptions = {
  __typename?: 'RemoteLaunchOptions';
  error?: Maybe<Scalars['String']['output']>;
  report?: Maybe<Scalars['JSON']['output']>;
};

export type RemoteLaunchSuggestion = {
  __typename?: 'RemoteLaunchSuggestion';
  llmConfig?: Maybe<Scalars['JSON']['output']>;
  llmModelIdentifier: Scalars['String']['output'];
  proposedBy: Scalars['String']['output'];
  reason?: Maybe<Scalars['String']['output']>;
  runtimeKind: Scalars['String']['output'];
};

export type RemoveProjectWorkspaceInput = {
  projectId: Scalars['String']['input'];
  workspaceRootPath: Scalars['String']['input'];
};

export type RemoveWorkspaceInput = {
  workspaceId: Scalars['String']['input'];
};

export type RemoveWorkspaceResultInfo = {
  __typename?: 'RemoveWorkspaceResultInfo';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
  workspaceId: Scalars['String']['output'];
  workspaceRootPath?: Maybe<Scalars['String']['output']>;
};

export type RunFileChangeEntryObject = {
  __typename?: 'RunFileChangeEntryObject';
  content?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  id: Scalars['String']['output'];
  path: Scalars['String']['output'];
  runId: Scalars['String']['output'];
  sourceInvocationId?: Maybe<Scalars['String']['output']>;
  sourceTool: Scalars['String']['output'];
  status: Scalars['String']['output'];
  type: Scalars['String']['output'];
  updatedAt: Scalars['String']['output'];
};

export type RunHistoryAgentGroupObject = {
  __typename?: 'RunHistoryAgentGroupObject';
  agentDefinitionId: Scalars['String']['output'];
  agentName: Scalars['String']['output'];
  runs: Array<RunHistoryItemObject>;
};

export type RunHistoryItemObject = {
  __typename?: 'RunHistoryItemObject';
  application?: Maybe<RunOwnerApplication>;
  archivedAt?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  displayName?: Maybe<Scalars['String']['output']>;
  hasCollaboration: Scalars['Boolean']['output'];
  isActive: Scalars['Boolean']['output'];
  lastActivityAt: Scalars['String']['output'];
  lastTurnFailed: Scalars['Boolean']['output'];
  runId: Scalars['String']['output'];
  shouldConnectStream: Scalars['Boolean']['output'];
  status: Scalars['String']['output'];
  statusSource: Scalars['String']['output'];
  summary: Scalars['String']['output'];
  terminatedAt?: Maybe<Scalars['String']['output']>;
};

export type RunMetadataConfigObject = {
  __typename?: 'RunMetadataConfigObject';
  agentDefinitionId: Scalars['String']['output'];
  autoExecuteTools: Scalars['Boolean']['output'];
  llmConfig?: Maybe<Scalars['JSON']['output']>;
  llmModelIdentifier: Scalars['String']['output'];
  runtimeKind: Scalars['String']['output'];
  runtimeReference: RunRuntimeReferenceObject;
  workspaceRootPath: Scalars['String']['output'];
};

export type RunModelConfigEditabilityObject = {
  __typename?: 'RunModelConfigEditabilityObject';
  editable: Scalars['Boolean']['output'];
  reason?: Maybe<Scalars['String']['output']>;
};

export type RunModelConfigFieldErrorObject = {
  __typename?: 'RunModelConfigFieldErrorObject';
  message: Scalars['String']['output'];
  path: Scalars['String']['output'];
};

export type RunModelOptionObject = {
  __typename?: 'RunModelOptionObject';
  canonicalName: Scalars['String']['output'];
  configSchema?: Maybe<Scalars['JSON']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  displayName: Scalars['String']['output'];
  llmModelIdentifier: Scalars['String']['output'];
  providerName: Scalars['String']['output'];
  recommended: Scalars['Boolean']['output'];
};

export type RunModelOptionsObject = {
  __typename?: 'RunModelOptionsObject';
  currentModel?: Maybe<RunModelOptionObject>;
  currentModelIdentifier: Scalars['String']['output'];
  modelListReadable: Scalars['Boolean']['output'];
  replacements: Array<RunModelOptionObject>;
  unavailableReason?: Maybe<Scalars['String']['output']>;
};

export type RunModelSelectionObject = {
  __typename?: 'RunModelSelectionObject';
  llmConfig?: Maybe<Scalars['JSON']['output']>;
  llmModelIdentifier: Scalars['String']['output'];
  runtimeKind: Scalars['String']['output'];
};

export type RunOwnerApplication = {
  __typename?: 'RunOwnerApplication';
  applicationId: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type RunResumeConfigPayload = {
  __typename?: 'RunResumeConfigPayload';
  application?: Maybe<RunOwnerApplication>;
  displayName?: Maybe<Scalars['String']['output']>;
  isActive: Scalars['Boolean']['output'];
  metadataConfig: RunMetadataConfigObject;
  modelConfigEditability: RunModelConfigEditabilityObject;
  runId: Scalars['String']['output'];
};

export type RunRootInput = {
  kind: Scalars['String']['input'];
  runId: Scalars['String']['input'];
};

export type RunRuntimeReferenceObject = {
  __typename?: 'RunRuntimeReferenceObject';
  metadata?: Maybe<Scalars['JSON']['output']>;
  runtimeKind: Scalars['String']['output'];
  sessionId?: Maybe<Scalars['String']['output']>;
  threadId?: Maybe<Scalars['String']['output']>;
};

export type RuntimeAvailabilityObject = {
  __typename?: 'RuntimeAvailabilityObject';
  enabled: Scalars['Boolean']['output'];
  reason?: Maybe<Scalars['String']['output']>;
  runtimeKind: Scalars['String']['output'];
};

export type RuntimeCurrentModelDescriptorObject = {
  __typename?: 'RuntimeCurrentModelDescriptorObject';
  identifier: Scalars['String']['output'];
  model?: Maybe<ModelDetail>;
};

export type SecretVaultStatus = {
  __typename?: 'SecretVaultStatus';
  assurance: Scalars['String']['output'];
  health: Scalars['String']['output'];
  instructionCode?: Maybe<Scalars['String']['output']>;
};

export type SemanticMemoryFolderState = {
  __typename?: 'SemanticMemoryFolderState';
  exists: Scalars['Boolean']['output'];
  folderPath: Scalars['String']['output'];
  isEmpty: Scalars['Boolean']['output'];
};

export type ServerAddressCandidateGql = {
  __typename?: 'ServerAddressCandidateGql';
  baseUrl: Scalars['String']['output'];
  id: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  label: Scalars['String']['output'];
  source: Scalars['String']['output'];
};

export type ServerSetting = {
  __typename?: 'ServerSetting';
  description: Scalars['String']['output'];
  isDeletable: Scalars['Boolean']['output'];
  isEditable: Scalars['Boolean']['output'];
  key: Scalars['String']['output'];
  value: Scalars['String']['output'];
};

export type Skill = {
  __typename?: 'Skill';
  content: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  fileCount: Scalars['Int']['output'];
  integrationId?: Maybe<Scalars['String']['output']>;
  isDisabled: Scalars['Boolean']['output'];
  isReadonly: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  rootPath: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type SkillCatalogReloadResult = {
  __typename?: 'SkillCatalogReloadResult';
  skillSourceRegistryError?: Maybe<Scalars['String']['output']>;
  skillSources: Array<SkillSource>;
  skills: Array<Skill>;
};

export type SkillNameIssue = {
  __typename?: 'SkillNameIssue';
  ignoredPaths: Array<Scalars['String']['output']>;
  kind: Scalars['String']['output'];
  name: Scalars['String']['output'];
  usedPath: Scalars['String']['output'];
};

export type SkillSource = {
  __typename?: 'SkillSource';
  github?: Maybe<GitHubSkillSource>;
  isDefault: Scalars['Boolean']['output'];
  path: Scalars['String']['output'];
  skillCount: Scalars['Int']['output'];
  sourceId: Scalars['String']['output'];
  sourceKind: Scalars['String']['output'];
};

export type SkillSourceOperationResult = {
  __typename?: 'SkillSourceOperationResult';
  sources: Array<SkillSource>;
  warnings: Array<Scalars['String']['output']>;
};

export type StdioMcpServerConfig = {
  __typename?: 'StdioMcpServerConfig';
  args?: Maybe<Array<Scalars['String']['output']>>;
  command: Scalars['String']['output'];
  cwd?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  env: Array<McpConfigEntry>;
  serverId: Scalars['String']['output'];
  toolNamePrefix?: Maybe<Scalars['String']['output']>;
  transportType: McpTransportTypeEnum;
};

export type StdioMcpServerConfigInput = {
  args?: InputMaybe<Array<Scalars['String']['input']>>;
  command: Scalars['String']['input'];
  cwd?: InputMaybe<Scalars['String']['input']>;
  env?: InputMaybe<Array<McpConfigEntryInput>>;
};

export type StopTeamRunMemberResult = {
  __typename?: 'StopTeamRunMemberResult';
  code?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type StreamableHttpMcpServerConfig = {
  __typename?: 'StreamableHttpMcpServerConfig';
  enabled: Scalars['Boolean']['output'];
  headers: Array<McpConfigEntry>;
  serverId: Scalars['String']['output'];
  tokenState?: Maybe<McpSecretState>;
  toolNamePrefix?: Maybe<Scalars['String']['output']>;
  transportType: McpTransportTypeEnum;
  url: Scalars['String']['output'];
};

export type StreamableHttpMcpServerConfigInput = {
  headers?: InputMaybe<Array<McpConfigEntryInput>>;
  token?: InputMaybe<McpTokenInput>;
  url: Scalars['String']['input'];
};

export type SwitchProposal = {
  __typename?: 'SwitchProposal';
  askMsLeft?: Maybe<Scalars['Int']['output']>;
  proposal?: Maybe<ProposedLaunch>;
  proposedBy?: Maybe<Scalars['String']['output']>;
  reason?: Maybe<Scalars['String']['output']>;
  revision: Scalars['Float']['output'];
  routerFailure?: Maybe<SwitchRouterFailure>;
  status: SwitchProposalStatus;
};

export enum SwitchProposalStatus {
  Asking = 'ASKING',
  Ready = 'READY'
}

export type SwitchRouterFailure = {
  __typename?: 'SwitchRouterFailure';
  code: Scalars['String']['output'];
  detail?: Maybe<Scalars['String']['output']>;
};

export type TaskRoot = {
  __typename?: 'TaskRoot';
  closed: Scalars['Boolean']['output'];
  delegatingRun: TaskRootDelegatingRun;
  displayName?: Maybe<Scalars['String']['output']>;
  ingressAgentRunId: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  lastTurnFailed: Scalars['Boolean']['output'];
  openTarget?: Maybe<TaskRootOpenTarget>;
  recipientAddress?: Maybe<Scalars['String']['output']>;
  start: Scalars['String']['output'];
  startError?: Maybe<TaskRootStartError>;
  status: Scalars['String']['output'];
  teamRunId?: Maybe<Scalars['String']['output']>;
  topRun?: Maybe<TaskRootDelegatingRun>;
};

export type TaskRootDelegatingRun = {
  __typename?: 'TaskRootDelegatingRun';
  kind: Scalars['String']['output'];
  runId: Scalars['String']['output'];
};

export type TaskRootOpenTarget = {
  __typename?: 'TaskRootOpenTarget';
  agentRunId: Scalars['String']['output'];
  nodeId?: Maybe<Scalars['String']['output']>;
  runId: Scalars['String']['output'];
  runKind: Scalars['String']['output'];
};

export type TaskRootStartError = {
  __typename?: 'TaskRootStartError';
  code: Scalars['String']['output'];
  message: Scalars['String']['output'];
};

export type TaskWithoutProject = {
  __typename?: 'TaskWithoutProject';
  createdAt: Scalars['String']['output'];
  description: Scalars['String']['output'];
  referenceFiles: Array<Scalars['String']['output']>;
  root?: Maybe<TaskRoot>;
  status: ProjectTaskStatus;
  taskId: Scalars['String']['output'];
  updatedAt: Scalars['String']['output'];
};

export type TaskWorkerTask = {
  __typename?: 'TaskWorkerTask';
  task?: Maybe<TaskWorkerTaskView>;
  workerKind: Scalars['String']['output'];
  workerRunId: Scalars['String']['output'];
};

export type TaskWorkerTaskView = {
  __typename?: 'TaskWorkerTaskView';
  description: Scalars['String']['output'];
  projectId?: Maybe<Scalars['String']['output']>;
  status: ProjectTaskStatus;
  taskId: Scalars['String']['output'];
  title?: Maybe<Scalars['String']['output']>;
};

export type TeamMember = {
  __typename?: 'TeamMember';
  memberName: Scalars['String']['output'];
  ref: Scalars['String']['output'];
  refScope: AgentMemberRefScope;
};

export type TeamMemberConfigInput = {
  agentDefinitionId: Scalars['String']['input'];
  autoExecuteTools: Scalars['Boolean']['input'];
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  memberAddress: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
  workspaceRootPath?: InputMaybe<Scalars['String']['input']>;
};

export type TeamMemberInput = {
  memberName: Scalars['String']['input'];
  ref: Scalars['String']['input'];
  refScope: AgentMemberRefScope;
};

export type TeamRunExecutionCheckpointPayload = {
  __typename?: 'TeamRunExecutionCheckpointPayload';
  changeSequence: Scalars['Int']['output'];
  hasOpenExecutionWork: Scalars['Boolean']['output'];
  rootTeamRunId: Scalars['String']['output'];
};

export type TeamRunResumeConfigPayload = {
  __typename?: 'TeamRunResumeConfigPayload';
  application?: Maybe<RunOwnerApplication>;
  baseChangeSequence: Scalars['Int']['output'];
  displayName?: Maybe<Scalars['String']['output']>;
  executionTree: Scalars['JSON']['output'];
  isActive: Scalars['Boolean']['output'];
  lastMessageChangeSequence?: Maybe<Scalars['Int']['output']>;
  liveSequenceId?: Maybe<Scalars['String']['output']>;
  modelConfigEditability: RunModelConfigEditabilityObject;
  teamRunId: Scalars['String']['output'];
};

export type TeamRunSelectionPatchInput = {
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
  scopeAddress: Scalars['String']['input'];
  scopeKind: Scalars['String']['input'];
};

export type TeamScopeLaunchConfigInput = {
  autoExecuteTools: Scalars['Boolean']['input'];
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
  teamAddress: Scalars['String']['input'];
  workspaceRootPath?: InputMaybe<Scalars['String']['input']>;
};

export type TeamScopeModelOptionsObject = {
  __typename?: 'TeamScopeModelOptionsObject';
  currentModel?: Maybe<RunModelOptionObject>;
  currentModelIdentifier: Scalars['String']['output'];
  modelListReadable: Scalars['Boolean']['output'];
  replacements: Array<RunModelOptionObject>;
  scopeAddress: Scalars['String']['output'];
  scopeKind: Scalars['String']['output'];
  unavailableReason?: Maybe<Scalars['String']['output']>;
};

export type TerminateAgentRunResult = {
  __typename?: 'TerminateAgentRunResult';
  code?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type TerminateAgentTeamRunResult = {
  __typename?: 'TerminateAgentTeamRunResult';
  code?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type TestMemoryHubConnectionInput = {
  hubBaseUrl?: InputMaybe<Scalars['String']['input']>;
  memorySyncSourceId?: InputMaybe<Scalars['String']['input']>;
  mode: MemoryHubConnectionTestMode;
  token?: InputMaybe<Scalars['String']['input']>;
};

export type TokenUsageAnalyticsAppliedFiltersGraphql = {
  __typename?: 'TokenUsageAnalyticsAppliedFiltersGraphql';
  modelKey?: Maybe<Scalars['String']['output']>;
  providerKey?: Maybe<Scalars['String']['output']>;
  runtimeKind?: Maybe<Scalars['String']['output']>;
};

export type TokenUsageAnalyticsAppliedRangeGraphql = {
  __typename?: 'TokenUsageAnalyticsAppliedRangeGraphql';
  endTimeExclusive: Scalars['String']['output'];
  granularity: Scalars['String']['output'];
  preset: Scalars['String']['output'];
  startTime: Scalars['String']['output'];
};

export type TokenUsageAnalyticsBreakdownRowGraphql = {
  __typename?: 'TokenUsageAnalyticsBreakdownRowGraphql';
  aggregate: TokenUsageCostSummaryAggregateGraphql;
  costQuality: TokenUsageAnalyticsCostQualityGraphql;
  identityKey: Scalars['String']['output'];
  modelDisplayName: Scalars['String']['output'];
  modelIdentifier?: Maybe<Scalars['String']['output']>;
  modelKey: Scalars['String']['output'];
  modelProvider?: Maybe<Scalars['String']['output']>;
  modelValue?: Maybe<Scalars['String']['output']>;
  providerDisplayName: Scalars['String']['output'];
  providerKey: Scalars['String']['output'];
  providerName?: Maybe<Scalars['String']['output']>;
  rowKey: Scalars['String']['output'];
  runtimeKind: Scalars['String']['output'];
};

export type TokenUsageAnalyticsBucketGraphql = {
  __typename?: 'TokenUsageAnalyticsBucketGraphql';
  aggregate: TokenUsageCostSummaryAggregateGraphql;
  bucketEndExclusive: Scalars['String']['output'];
  bucketStart: Scalars['String']['output'];
  costQuality: TokenUsageAnalyticsCostQualityGraphql;
};

export type TokenUsageAnalyticsCostQualityGraphql = {
  __typename?: 'TokenUsageAnalyticsCostQualityGraphql';
  currency?: Maybe<Scalars['String']['output']>;
  kind: Scalars['String']['output'];
  missingPriceDimensions: Array<Scalars['String']['output']>;
};

export type TokenUsageAnalyticsCoverageGraphql = {
  __typename?: 'TokenUsageAnalyticsCoverageGraphql';
  coverageStart: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type TokenUsageAnalyticsFilterOptionsGraphql = {
  __typename?: 'TokenUsageAnalyticsFilterOptionsGraphql';
  models: Array<TokenUsageAnalyticsModelOptionGraphql>;
  providers: Array<TokenUsageAnalyticsProviderOptionGraphql>;
  runtimeKinds: Array<Scalars['String']['output']>;
};

export type TokenUsageAnalyticsInputGraphql = {
  endTimeExclusive: Scalars['DateTime']['input'];
  modelKey?: InputMaybe<Scalars['String']['input']>;
  providerKey?: InputMaybe<Scalars['String']['input']>;
  rangePreset: Scalars['String']['input'];
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
  startTime: Scalars['DateTime']['input'];
};

export type TokenUsageAnalyticsModelOptionGraphql = {
  __typename?: 'TokenUsageAnalyticsModelOptionGraphql';
  displayName: Scalars['String']['output'];
  key: Scalars['String']['output'];
  modelIdentifier?: Maybe<Scalars['String']['output']>;
  modelValue?: Maybe<Scalars['String']['output']>;
};

export type TokenUsageAnalyticsProviderOptionGraphql = {
  __typename?: 'TokenUsageAnalyticsProviderOptionGraphql';
  displayName: Scalars['String']['output'];
  key: Scalars['String']['output'];
  modelProvider?: Maybe<Scalars['String']['output']>;
  providerName?: Maybe<Scalars['String']['output']>;
};

export type TokenUsageAnalyticsRangeGraphql = {
  __typename?: 'TokenUsageAnalyticsRangeGraphql';
  endTimeExclusive: Scalars['String']['output'];
  startTime: Scalars['String']['output'];
};

export type TokenUsageAnalyticsResultGraphql = {
  __typename?: 'TokenUsageAnalyticsResultGraphql';
  activeDayCount: Scalars['Int']['output'];
  appliedFilters: TokenUsageAnalyticsAppliedFiltersGraphql;
  appliedRange: TokenUsageAnalyticsAppliedRangeGraphql;
  breakdownRows: Array<TokenUsageAnalyticsBreakdownRowGraphql>;
  comparisonAggregate?: Maybe<TokenUsageCostSummaryAggregateGraphql>;
  comparisonBuckets: Array<TokenUsageAnalyticsBucketGraphql>;
  comparisonCostQuality?: Maybe<TokenUsageAnalyticsCostQualityGraphql>;
  comparisonCoverage?: Maybe<TokenUsageAnalyticsCoverageGraphql>;
  comparisonRange?: Maybe<TokenUsageAnalyticsRangeGraphql>;
  coverage: TokenUsageAnalyticsCoverageGraphql;
  filterOptions: TokenUsageAnalyticsFilterOptionsGraphql;
  selectedAggregate: TokenUsageCostSummaryAggregateGraphql;
  selectedCostQuality: TokenUsageAnalyticsCostQualityGraphql;
  trendBuckets: Array<TokenUsageAnalyticsBucketGraphql>;
};

export type TokenUsageCostSummaryAggregateGraphql = {
  __typename?: 'TokenUsageCostSummaryAggregateGraphql';
  apiCostStatus: Scalars['String']['output'];
  billableOutputTokens: Scalars['SafeInt']['output'];
  cacheCreation1hInputTokens: Scalars['SafeInt']['output'];
  cacheCreation5mInputTokens: Scalars['SafeInt']['output'];
  cacheCreationInputTokenRate?: Maybe<Scalars['Float']['output']>;
  cacheCreationInputTokens: Scalars['SafeInt']['output'];
  cacheMissInputTokens: Scalars['SafeInt']['output'];
  cacheReadInputTokenRate?: Maybe<Scalars['Float']['output']>;
  cacheReadInputTokens: Scalars['SafeInt']['output'];
  cacheState: Scalars['String']['output'];
  currency?: Maybe<Scalars['String']['output']>;
  estimatedApiCacheCreation1hInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiCacheCreation5mInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiCacheCreationInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiCacheReadInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiOutputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiReasoningOutputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiStandardInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiTotalCost?: Maybe<Scalars['Float']['output']>;
  grossInputTokens: Scalars['SafeInt']['output'];
  missingPriceDimensions: Array<Scalars['String']['output']>;
  observedModelIdentifiers: Array<Scalars['String']['output']>;
  observedModelProviders: Array<Scalars['String']['output']>;
  observedRuntimeKinds: Array<Scalars['String']['output']>;
  outputTokens: Scalars['SafeInt']['output'];
  pricingPolicyKey?: Maybe<Scalars['String']['output']>;
  reasoningOutputTokens: Scalars['SafeInt']['output'];
  selectedPricingTierId?: Maybe<Scalars['String']['output']>;
  standardInputTokenRate?: Maybe<Scalars['Float']['output']>;
  standardInputTokens: Scalars['SafeInt']['output'];
  totalTokens: Scalars['SafeInt']['output'];
  unitPrices: TokenUsageUnitPricesGraphql;
  updatedAt?: Maybe<Scalars['String']['output']>;
  usageReportCount: Scalars['Int']['output'];
};

export type TokenUsageRunSummaryGraphql = {
  __typename?: 'TokenUsageRunSummaryGraphql';
  agentDefinitionId?: Maybe<Scalars['String']['output']>;
  apiCostStatus: Scalars['String']['output'];
  billableOutputTokens: Scalars['SafeInt']['output'];
  cacheCreation1hInputTokens: Scalars['SafeInt']['output'];
  cacheCreation5mInputTokens: Scalars['SafeInt']['output'];
  cacheCreationInputTokenRate?: Maybe<Scalars['Float']['output']>;
  cacheCreationInputTokens: Scalars['SafeInt']['output'];
  cacheMissInputTokens: Scalars['SafeInt']['output'];
  cacheReadInputTokenRate?: Maybe<Scalars['Float']['output']>;
  cacheReadInputTokens: Scalars['SafeInt']['output'];
  cacheState: Scalars['String']['output'];
  contextCompactionThresholdTokens?: Maybe<Scalars['SafeInt']['output']>;
  contextWindowUsagePercent?: Maybe<Scalars['Float']['output']>;
  currency?: Maybe<Scalars['String']['output']>;
  effectiveContextWindowTokens?: Maybe<Scalars['SafeInt']['output']>;
  estimatedApiCacheCreation1hInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiCacheCreation5mInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiCacheCreationInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiCacheReadInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiOutputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiReasoningOutputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiStandardInputCost?: Maybe<Scalars['Float']['output']>;
  estimatedApiTotalCost?: Maybe<Scalars['Float']['output']>;
  grossInputTokens: Scalars['SafeInt']['output'];
  hasCacheWriteRateAssumption: Scalars['Boolean']['output'];
  latestModelIdentifier?: Maybe<Scalars['String']['output']>;
  latestModelProvider?: Maybe<Scalars['String']['output']>;
  latestPromptTokens?: Maybe<Scalars['SafeInt']['output']>;
  latestRuntimeKind?: Maybe<Scalars['String']['output']>;
  latestSelectedRawModelId?: Maybe<Scalars['String']['output']>;
  missingPriceDimensions: Array<Scalars['String']['output']>;
  observedModelIdentifiers: Array<Scalars['String']['output']>;
  observedModelProviders: Array<Scalars['String']['output']>;
  observedRuntimeKinds: Array<Scalars['String']['output']>;
  outputTokens: Scalars['SafeInt']['output'];
  pricingPolicyKey?: Maybe<Scalars['String']['output']>;
  reasoningOutputTokens: Scalars['SafeInt']['output'];
  revision: Scalars['SafeInt']['output'];
  rootTeamRunId?: Maybe<Scalars['String']['output']>;
  runId: Scalars['String']['output'];
  selectedPricingTierId?: Maybe<Scalars['String']['output']>;
  standardInputTokenRate?: Maybe<Scalars['Float']['output']>;
  standardInputTokens: Scalars['SafeInt']['output'];
  totalTokens: Scalars['SafeInt']['output'];
  unitPrices: TokenUsageUnitPricesGraphql;
  updatedAt?: Maybe<Scalars['String']['output']>;
  usageReportCount: Scalars['Int']['output'];
  workspaceId?: Maybe<Scalars['String']['output']>;
};

export type TokenUsageTaskStatisticsResultGraphql = {
  __typename?: 'TokenUsageTaskStatisticsResultGraphql';
  rows: Array<TokenUsageTaskStatisticsRowGraphql>;
};

export type TokenUsageTaskStatisticsRowGraphql = {
  __typename?: 'TokenUsageTaskStatisticsRowGraphql';
  aggregate: TokenUsageCostSummaryAggregateGraphql;
  children: Array<TokenUsageTaskStatisticsRowGraphql>;
  createdAt: Scalars['String']['output'];
  createdTimeSource: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  modelDisplayNames: Array<Scalars['String']['output']>;
  models: Array<Scalars['String']['output']>;
  rootTeamRunId?: Maybe<Scalars['String']['output']>;
  rowId: Scalars['String']['output'];
  rowKind: Scalars['String']['output'];
  runId?: Maybe<Scalars['String']['output']>;
  runtimeKinds: Array<Scalars['String']['output']>;
  summary?: Maybe<Scalars['String']['output']>;
  taskId?: Maybe<Scalars['String']['output']>;
};

export type TokenUsageUnitPriceSummaryGraphql = {
  __typename?: 'TokenUsageUnitPriceSummaryGraphql';
  pricePerMillion?: Maybe<Scalars['Float']['output']>;
  status: Scalars['String']['output'];
};

export type TokenUsageUnitPricesGraphql = {
  __typename?: 'TokenUsageUnitPricesGraphql';
  cacheCreation1hInput: TokenUsageUnitPriceSummaryGraphql;
  cacheCreation5mInput: TokenUsageUnitPriceSummaryGraphql;
  cacheCreationInput: TokenUsageUnitPriceSummaryGraphql;
  cacheReadInput: TokenUsageUnitPriceSummaryGraphql;
  output: TokenUsageUnitPriceSummaryGraphql;
  reasoningOutput: TokenUsageUnitPriceSummaryGraphql;
  standardInput: TokenUsageUnitPriceSummaryGraphql;
};

export type ToolArgumentSchema = {
  __typename?: 'ToolArgumentSchema';
  parameters: Array<ToolParameterDefinition>;
};

export type ToolCategoryGroup = {
  __typename?: 'ToolCategoryGroup';
  categoryName: Scalars['String']['output'];
  tools: Array<ToolDefinitionDetail>;
};

export type ToolDefinitionDetail = {
  __typename?: 'ToolDefinitionDetail';
  argumentSchema?: Maybe<ToolArgumentSchema>;
  category: Scalars['String']['output'];
  description: Scalars['String']['output'];
  name: Scalars['String']['output'];
  origin: ToolOriginEnum;
};

export enum ToolOriginEnum {
  Local = 'LOCAL',
  Mcp = 'MCP'
}

export type ToolParameterDefinition = {
  __typename?: 'ToolParameterDefinition';
  defaultValue?: Maybe<Scalars['String']['output']>;
  description: Scalars['String']['output'];
  enumValues?: Maybe<Array<Scalars['String']['output']>>;
  jsonSchema?: Maybe<Scalars['JSON']['output']>;
  name: Scalars['String']['output'];
  paramType: ToolParameterTypeEnum;
  required: Scalars['Boolean']['output'];
};

export enum ToolParameterTypeEnum {
  Array = 'ARRAY',
  Boolean = 'BOOLEAN',
  Enum = 'ENUM',
  Float = 'FLOAT',
  Integer = 'INTEGER',
  Object = 'OBJECT',
  String = 'STRING'
}

export type UnavailableApplication = {
  __typename?: 'UnavailableApplication';
  applicationId: Scalars['String']['output'];
  detail?: Maybe<Scalars['String']['output']>;
  fileName?: Maybe<Scalars['String']['output']>;
  installedVersion?: Maybe<Scalars['String']['output']>;
  listingId?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  packageId: Scalars['String']['output'];
  refusal: ApplicationRefusal;
  removable: Scalars['Boolean']['output'];
  sourceKind: ApplicationPackageSourceKind;
};

export type UpdateAgentDefinitionInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  defaultLaunchConfig?: InputMaybe<DefaultLaunchConfigInput>;
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
  inputProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  instructions?: InputMaybe<Scalars['String']['input']>;
  lifecycleProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  llmResponseProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  name?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<Scalars['String']['input']>;
  skillNames?: InputMaybe<Array<Scalars['String']['input']>>;
  skillScope?: InputMaybe<AgentSkillScope>;
  toolExecutionResultProcessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  toolInvocationPreprocessorNames?: InputMaybe<Array<Scalars['String']['input']>>;
  toolNames?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateAgentOrgDefinitionInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  defaultLaunchConfig?: InputMaybe<DefaultLaunchConfigInput>;
  description?: InputMaybe<Scalars['String']['input']>;
  expectedRevision: Scalars['String']['input'];
  handoffs?: InputMaybe<Array<AgentOrgHandoffInput>>;
  id: Scalars['String']['input'];
  instructions?: InputMaybe<Scalars['String']['input']>;
  members?: InputMaybe<Array<AgentOrgMemberInput>>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateAgentTeamDefinitionInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  coordinatorMemberName?: InputMaybe<Scalars['String']['input']>;
  defaultLaunchConfig?: InputMaybe<DefaultLaunchConfigInput>;
  description?: InputMaybe<Scalars['String']['input']>;
  expectedRevision: Scalars['String']['input'];
  handoffs?: InputMaybe<Array<AgentTeamHandoffInput>>;
  id: Scalars['String']['input'];
  instructions?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nodes?: InputMaybe<Array<TeamMemberInput>>;
};

export type UpdateAutomationSettings = {
  __typename?: 'UpdateAutomationSettings';
  automaticUpdates: AutomaticUpdates;
  checksAgentRuntimes: Scalars['Boolean']['output'];
  githubWaitUntil?: Maybe<Scalars['String']['output']>;
  intervals: UpdateCheckIntervals;
};

export type UpdateCheckIntervals = {
  __typename?: 'UpdateCheckIntervals';
  agentPackages: Scalars['Int']['output'];
  agentRuntimes: Scalars['Int']['output'];
  skillSources: Scalars['Int']['output'];
};

export type UpdateChecksCapability = {
  __typename?: 'UpdateChecksCapability';
  enabled: Scalars['Boolean']['output'];
  settingKey: Scalars['String']['output'];
  source: UpdateChecksCapabilitySource;
};

export enum UpdateChecksCapabilitySource {
  DefaultEnabled = 'DEFAULT_ENABLED',
  ServerSetting = 'SERVER_SETTING'
}

export type UpdateMemoryHubConfigInput = {
  advertisedHubBaseUrl?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateMemorySyncSourceConfigInput = {
  backgroundEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  batchSize?: InputMaybe<Scalars['Int']['input']>;
  displayName?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  hubBaseUrl?: InputMaybe<Scalars['String']['input']>;
  hubToken?: InputMaybe<Scalars['String']['input']>;
  intervalMs?: InputMaybe<Scalars['Int']['input']>;
  memorySyncSourceId?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateNotification = {
  __typename?: 'UpdateNotification';
  defaultBranch?: Maybe<Scalars['String']['output']>;
  foundAt: Scalars['String']['output'];
  handledAt?: Maybe<Scalars['String']['output']>;
  handledRevision?: Maybe<Scalars['String']['output']>;
  installedRevision: Scalars['String']['output'];
  kind: UpdateNotificationKind;
  latestRevision: Scalars['String']['output'];
  name: Scalars['String']['output'];
  outcome?: Maybe<UpdateOutcome>;
  outcomeAt?: Maybe<Scalars['String']['output']>;
  outcomeReason?: Maybe<Scalars['String']['output']>;
  read: Scalars['Boolean']['output'];
  repositoryUrl?: Maybe<Scalars['String']['output']>;
  sourceId: Scalars['String']['output'];
  state: UpdateNotificationState;
};

export enum UpdateNotificationKind {
  AgentPackage = 'AGENT_PACKAGE',
  AgentRuntime = 'AGENT_RUNTIME',
  SkillSource = 'SKILL_SOURCE'
}

export enum UpdateNotificationState {
  Handled = 'HANDLED',
  Waiting = 'WAITING'
}

export enum UpdateOutcome {
  AutoFailed = 'AUTO_FAILED',
  AutoUpdated = 'AUTO_UPDATED',
  AutoWaiting = 'AUTO_WAITING'
}

export type UpdateProjectInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  projectId: Scalars['String']['input'];
  workspaces?: InputMaybe<Array<ProjectWorkspaceFormInput>>;
};

export type UpdateProjectTaskInput = {
  contextChanges?: InputMaybe<ProjectTaskContextChangesInput>;
  dependsOnTaskIds?: InputMaybe<Array<Scalars['String']['input']>>;
  description: Scalars['String']['input'];
  partOfTaskId?: InputMaybe<Scalars['String']['input']>;
  projectId: Scalars['String']['input'];
  taskId: Scalars['String']['input'];
  title: Scalars['String']['input'];
};

export type UpdateProjectWorkspaceInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  projectId: Scalars['String']['input'];
  workspaceRootPath: Scalars['String']['input'];
};

export type UpdateSkillInput = {
  content?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};

export type UpdateStoppedAgentOrgRunConfigInput = {
  orgRunId: Scalars['String']['input'];
  selectionPatches: Array<AgentOrgRunSelectionPatchInput>;
  teamWorkspacePatches: Array<AgentOrgTeamWorkspacePatchInput>;
};

export type UpdateStoppedAgentRunSelectionInput = {
  agentRunId: Scalars['String']['input'];
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
  llmModelIdentifier: Scalars['String']['input'];
  runtimeKind: Scalars['String']['input'];
};

export type UpdateStoppedAgentRunSelectionResult = {
  __typename?: 'UpdateStoppedAgentRunSelectionResult';
  canonicalSelection?: Maybe<RunModelSelectionObject>;
  editability: RunModelConfigEditabilityObject;
  fieldErrors: Array<RunModelConfigFieldErrorObject>;
  isActive: Scalars['Boolean']['output'];
  message: Scalars['String']['output'];
  outcome: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type UpdateTeamRunSelectionsInput = {
  selectionPatches: Array<TeamRunSelectionPatchInput>;
  teamRunId: Scalars['String']['input'];
};

export type UpdateTeamRunSelectionsResult = {
  __typename?: 'UpdateTeamRunSelectionsResult';
  canonicalExecutionTree?: Maybe<Scalars['JSON']['output']>;
  editability: RunModelConfigEditabilityObject;
  fieldErrors: Array<RunModelConfigFieldErrorObject>;
  isActive: Scalars['Boolean']['output'];
  message: Scalars['String']['output'];
  outcome: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type UsageStatistics = {
  __typename?: 'UsageStatistics';
  aggregate: TokenUsageCostSummaryAggregateGraphql;
  apiCostStatus: Scalars['String']['output'];
  assistantCost?: Maybe<Scalars['Float']['output']>;
  assistantTokens: Scalars['SafeInt']['output'];
  cacheCreationInputTokens: Scalars['SafeInt']['output'];
  cacheReadInputTokenRate?: Maybe<Scalars['Float']['output']>;
  cacheReadInputTokens: Scalars['SafeInt']['output'];
  cacheState: Scalars['String']['output'];
  currency?: Maybe<Scalars['String']['output']>;
  inputCost?: Maybe<Scalars['Float']['output']>;
  inputTokens: Scalars['SafeInt']['output'];
  llmModel: Scalars['String']['output'];
  modelDisplayName: Scalars['String']['output'];
  outputCost?: Maybe<Scalars['Float']['output']>;
  outputTokens: Scalars['SafeInt']['output'];
  promptCost?: Maybe<Scalars['Float']['output']>;
  promptTokens: Scalars['SafeInt']['output'];
  reasoningCost?: Maybe<Scalars['Float']['output']>;
  reasoningTokens: Scalars['SafeInt']['output'];
  runtimeKind: Scalars['String']['output'];
  thinkingCost?: Maybe<Scalars['Float']['output']>;
  thinkingTokens: Scalars['SafeInt']['output'];
  totalCost?: Maybe<Scalars['Float']['output']>;
};

export type VpnChoiceGql = {
  __typename?: 'VpnChoiceGql';
  address?: Maybe<Scalars['String']['output']>;
  range?: Maybe<Scalars['String']['output']>;
};

export type VpnInUseGql = {
  __typename?: 'VpnInUseGql';
  address: Scalars['String']['output'];
  range?: Maybe<Scalars['String']['output']>;
};

export type WorkJournalDay = {
  __typename?: 'WorkJournalDay';
  day: Scalars['String']['output'];
  line: Scalars['Int']['output'];
};

export type WorkJournalFile = {
  __typename?: 'WorkJournalFile';
  days: Array<WorkJournalDay>;
  journalFile: Scalars['String']['output'];
  lineCount: Scalars['Int']['output'];
  sizeBytes: Scalars['Int']['output'];
  state: Scalars['String']['output'];
};

export type WorkJournalView = {
  __typename?: 'WorkJournalView';
  end: Scalars['Int']['output'];
  files: Array<WorkJournalFile>;
  lineCount: Scalars['Int']['output'];
  lines: Array<Scalars['String']['output']>;
  selectedFile?: Maybe<Scalars['String']['output']>;
  start: Scalars['Int']['output'];
};

export type WorkJournalWindowInput = {
  end?: InputMaybe<Scalars['Int']['input']>;
  journalFile?: InputMaybe<Scalars['String']['input']>;
  start?: InputMaybe<Scalars['Int']['input']>;
};

export type WorkspaceHistoryTeamDefinitionObject = {
  __typename?: 'WorkspaceHistoryTeamDefinitionObject';
  runs: Array<WorkspaceHistoryTeamRunItemObject>;
  teamDefinitionId: Scalars['String']['output'];
  teamDefinitionName: Scalars['String']['output'];
};

export type WorkspaceHistoryTeamRunItemObject = {
  __typename?: 'WorkspaceHistoryTeamRunItemObject';
  application?: Maybe<RunOwnerApplication>;
  archivedAt?: Maybe<Scalars['String']['output']>;
  coordinatorAddress: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  displayName?: Maybe<Scalars['String']['output']>;
  isActive: Scalars['Boolean']['output'];
  lastActivityAt: Scalars['String']['output'];
  members: Array<WorkspaceHistoryTeamRunMemberObject>;
  rootTeam: Scalars['JSON']['output'];
  summary: Scalars['String']['output'];
  teamDefinitionId: Scalars['String']['output'];
  teamDefinitionName: Scalars['String']['output'];
  teamRunId: Scalars['String']['output'];
  terminatedAt?: Maybe<Scalars['String']['output']>;
  workspaceRootPath?: Maybe<Scalars['String']['output']>;
};

export type WorkspaceHistoryTeamRunMemberObject = {
  __typename?: 'WorkspaceHistoryTeamRunMemberObject';
  agentRunId: Scalars['String']['output'];
  displayName: Scalars['String']['output'];
  lastTurnFailed: Scalars['Boolean']['output'];
  memberAddress: Scalars['String']['output'];
  runtimeKind: Scalars['String']['output'];
  status: Scalars['String']['output'];
  workspaceRootPath?: Maybe<Scalars['String']['output']>;
};

export type WorkspaceMetadata = {
  __typename?: 'WorkspaceMetadata';
  absolutePath?: Maybe<Scalars['String']['output']>;
  config: Scalars['JSON']['output'];
  displayName: Scalars['String']['output'];
  isTemp: Scalars['Boolean']['output'];
  kind: Scalars['String']['output'];
  name: Scalars['String']['output'];
  workspaceId: Scalars['String']['output'];
  workspaceRootPath: Scalars['String']['output'];
};

export type WorkspaceRunHistoryGroupObject = {
  __typename?: 'WorkspaceRunHistoryGroupObject';
  agentDefinitions: Array<RunHistoryAgentGroupObject>;
  application?: Maybe<RunOwnerApplication>;
  teamDefinitions: Array<WorkspaceHistoryTeamDefinitionObject>;
  workspaceName: Scalars['String']['output'];
  workspaceRootPath: Scalars['String']['output'];
};

export type AgentPackageFieldsFragment = { __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null };

export type GetAgentPackagesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentPackagesQuery = { __typename?: 'Query', agentPackages: Array<{ __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null }> };

export type ImportAgentPackageMutationVariables = Exact<{
  input: ImportAgentPackageInput;
}>;


export type ImportAgentPackageMutation = { __typename?: 'Mutation', importAgentPackage: Array<{ __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null }> };

export type RemoveAgentPackageMutationVariables = Exact<{
  packageId: Scalars['String']['input'];
}>;


export type RemoveAgentPackageMutation = { __typename?: 'Mutation', removeAgentPackage: Array<{ __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null }> };

export type ReloadAgentPackageMutationVariables = Exact<{
  packageId: Scalars['String']['input'];
}>;


export type ReloadAgentPackageMutation = { __typename?: 'Mutation', reloadAgentPackage: Array<{ __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null }> };

export type CheckAgentPackageUpdatesMutationVariables = Exact<{
  packageIds?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
}>;


export type CheckAgentPackageUpdatesMutation = { __typename?: 'Mutation', checkAgentPackageUpdates: Array<{ __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null }> };

export type UpdateAgentPackageMutationVariables = Exact<{
  packageId: Scalars['String']['input'];
}>;


export type UpdateAgentPackageMutation = { __typename?: 'Mutation', updateAgentPackage: Array<{ __typename?: 'AgentPackage', packageId: string, displayName: string, path: string, sourceKind: AgentPackageSourceKind, source: string, sharedAgentCount: number, teamLocalAgentCount: number, agentTeamCount: number, applicationCount: number, isDefault: boolean, isRemovable: boolean, updateInfo: { __typename?: 'AgentPackageUpdateInfo', status: AgentPackageUpdateStatus, canCheck: boolean, canUpdate: boolean, canReload: boolean, message: string, installedRevision?: string | null, latestRevision?: string | null, checkedAt?: string | null, lastError?: string | null }, autoRefresh?: { __typename?: 'AgentPackageAutoRefresh', state: AgentPackageAutoRefreshState, message?: string | null } | null }> };

export type ApplicationListingFieldsFragment = { __typename?: 'ApplicationListing', status: ApplicationListingStatus, items: Array<{ __typename?: 'ApplicationListingItem', listingId: string, name: string, description?: string | null, publisher?: string | null, version?: string | null, icon?: string | null, translations?: any | null, minimumAutoByteus?: string | null, madeForOlderAutoByteus: boolean, needsNewerAutoByteus: boolean, installedPackageId?: string | null, installedVersion?: string | null, updateAvailable: boolean, busy: boolean }> };

export type GetApplicationListingQueryVariables = Exact<{
  refresh: Scalars['Boolean']['input'];
}>;


export type GetApplicationListingQuery = { __typename?: 'Query', applicationListing: { __typename?: 'ApplicationListing', status: ApplicationListingStatus, items: Array<{ __typename?: 'ApplicationListingItem', listingId: string, name: string, description?: string | null, publisher?: string | null, version?: string | null, icon?: string | null, translations?: any | null, minimumAutoByteus?: string | null, madeForOlderAutoByteus: boolean, needsNewerAutoByteus: boolean, installedPackageId?: string | null, installedVersion?: string | null, updateAvailable: boolean, busy: boolean }> } };

export type InstallListedApplicationMutationVariables = Exact<{
  listingId: Scalars['String']['input'];
}>;


export type InstallListedApplicationMutation = { __typename?: 'Mutation', installListedApplication: { __typename?: 'ApplicationListing', status: ApplicationListingStatus, items: Array<{ __typename?: 'ApplicationListingItem', listingId: string, name: string, description?: string | null, publisher?: string | null, version?: string | null, icon?: string | null, translations?: any | null, minimumAutoByteus?: string | null, madeForOlderAutoByteus: boolean, needsNewerAutoByteus: boolean, installedPackageId?: string | null, installedVersion?: string | null, updateAvailable: boolean, busy: boolean }> } };

export type UpdateListedApplicationMutationVariables = Exact<{
  listingId: Scalars['String']['input'];
}>;


export type UpdateListedApplicationMutation = { __typename?: 'Mutation', updateListedApplication: { __typename?: 'ApplicationListing', status: ApplicationListingStatus, items: Array<{ __typename?: 'ApplicationListingItem', listingId: string, name: string, description?: string | null, publisher?: string | null, version?: string | null, icon?: string | null, translations?: any | null, minimumAutoByteus?: string | null, madeForOlderAutoByteus: boolean, needsNewerAutoByteus: boolean, installedPackageId?: string | null, installedVersion?: string | null, updateAvailable: boolean, busy: boolean }> } };

export type ReinstallListedApplicationMutationVariables = Exact<{
  listingId: Scalars['String']['input'];
}>;


export type ReinstallListedApplicationMutation = { __typename?: 'Mutation', reinstallListedApplication: { __typename?: 'ApplicationListing', status: ApplicationListingStatus, items: Array<{ __typename?: 'ApplicationListingItem', listingId: string, name: string, description?: string | null, publisher?: string | null, version?: string | null, icon?: string | null, translations?: any | null, minimumAutoByteus?: string | null, madeForOlderAutoByteus: boolean, needsNewerAutoByteus: boolean, installedPackageId?: string | null, installedVersion?: string | null, updateAvailable: boolean, busy: boolean }> } };

export type ApplicationPackageListFieldsFragment = { __typename?: 'ApplicationPackage', packageId: string, displayName: string, sourceKind: ApplicationPackageSourceKind, sourceSummary?: string | null, fileName?: string | null, applicationCount: number, isPlatformOwned: boolean, isRemovable: boolean };

export type GetApplicationPackagesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetApplicationPackagesQuery = { __typename?: 'Query', applicationPackages: Array<{ __typename?: 'ApplicationPackage', packageId: string, displayName: string, sourceKind: ApplicationPackageSourceKind, sourceSummary?: string | null, fileName?: string | null, applicationCount: number, isPlatformOwned: boolean, isRemovable: boolean }> };

export type ImportApplicationPackageMutationVariables = Exact<{
  input: ImportApplicationPackageInput;
}>;


export type ImportApplicationPackageMutation = { __typename?: 'Mutation', importApplicationPackage: Array<{ __typename?: 'ApplicationPackage', packageId: string, displayName: string, sourceKind: ApplicationPackageSourceKind, sourceSummary?: string | null, fileName?: string | null, applicationCount: number, isPlatformOwned: boolean, isRemovable: boolean }> };

export type ReloadApplicationPackageMutationVariables = Exact<{
  packageId: Scalars['String']['input'];
}>;


export type ReloadApplicationPackageMutation = { __typename?: 'Mutation', reloadApplicationPackage: Array<{ __typename?: 'ApplicationPackage', packageId: string, displayName: string, sourceKind: ApplicationPackageSourceKind, sourceSummary?: string | null, fileName?: string | null, applicationCount: number, isPlatformOwned: boolean, isRemovable: boolean }> };

export type RemoveApplicationPackageMutationVariables = Exact<{
  packageId: Scalars['String']['input'];
}>;


export type RemoveApplicationPackageMutation = { __typename?: 'Mutation', removeApplicationPackage: Array<{ __typename?: 'ApplicationPackage', packageId: string, displayName: string, sourceKind: ApplicationPackageSourceKind, sourceSummary?: string | null, fileName?: string | null, applicationCount: number, isPlatformOwned: boolean, isRemovable: boolean }> };

export type GetGitHubConnectionQueryVariables = Exact<{ [key: string]: never; }>;


export type GetGitHubConnectionQuery = { __typename?: 'Query', githubConnection: { __typename?: 'GitHubConnection', connected: boolean, login?: string | null } };

export type ConnectGitHubMutationVariables = Exact<{
  token: Scalars['String']['input'];
}>;


export type ConnectGitHubMutation = { __typename?: 'Mutation', connectGitHub: { __typename?: 'GitHubConnection', connected: boolean, login?: string | null } };

export type DisconnectGitHubMutationVariables = Exact<{ [key: string]: never; }>;


export type DisconnectGitHubMutation = { __typename?: 'Mutation', disconnectGitHub: { __typename?: 'GitHubConnection', connected: boolean, login?: string | null } };

export type AgentDefinitionMutationFieldsFragment = { __typename: 'AgentDefinition', id: string, name: string, role?: string | null, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, toolNames: Array<string>, inputProcessorNames: Array<string>, llmResponseProcessorNames: Array<string>, toolExecutionResultProcessorNames: Array<string>, toolInvocationPreprocessorNames: Array<string>, lifecycleProcessorNames: Array<string>, skillNames: Array<string>, skillScope: AgentSkillScope, ownershipScope: AgentDefinitionOwnershipScope, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, internal: boolean, semanticMemoryPath: string, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssue?: { __typename?: 'DefinitionLoadIssue', code: string, reason: string, definitionPath: string, packageRoot: string } | null };

export type CreateAgentDefinitionMutationVariables = Exact<{
  input: CreateAgentDefinitionInput;
}>;


export type CreateAgentDefinitionMutation = { __typename?: 'Mutation', createAgentDefinition: { __typename: 'AgentDefinition', id: string, name: string, role?: string | null, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, toolNames: Array<string>, inputProcessorNames: Array<string>, llmResponseProcessorNames: Array<string>, toolExecutionResultProcessorNames: Array<string>, toolInvocationPreprocessorNames: Array<string>, lifecycleProcessorNames: Array<string>, skillNames: Array<string>, skillScope: AgentSkillScope, ownershipScope: AgentDefinitionOwnershipScope, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, internal: boolean, semanticMemoryPath: string, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssue?: { __typename?: 'DefinitionLoadIssue', code: string, reason: string, definitionPath: string, packageRoot: string } | null } };

export type UpdateAgentDefinitionMutationVariables = Exact<{
  input: UpdateAgentDefinitionInput;
}>;


export type UpdateAgentDefinitionMutation = { __typename?: 'Mutation', updateAgentDefinition: { __typename: 'AgentDefinition', id: string, name: string, role?: string | null, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, toolNames: Array<string>, inputProcessorNames: Array<string>, llmResponseProcessorNames: Array<string>, toolExecutionResultProcessorNames: Array<string>, toolInvocationPreprocessorNames: Array<string>, lifecycleProcessorNames: Array<string>, skillNames: Array<string>, skillScope: AgentSkillScope, ownershipScope: AgentDefinitionOwnershipScope, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, internal: boolean, semanticMemoryPath: string, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssue?: { __typename?: 'DefinitionLoadIssue', code: string, reason: string, definitionPath: string, packageRoot: string } | null } };

export type ResetAgentPersonalSettingMutationVariables = Exact<{
  definitionId: Scalars['String']['input'];
  setting: PersonalSetting;
}>;


export type ResetAgentPersonalSettingMutation = { __typename?: 'Mutation', resetAgentPersonalSetting: { __typename: 'AgentDefinition', id: string, name: string, role?: string | null, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, toolNames: Array<string>, inputProcessorNames: Array<string>, llmResponseProcessorNames: Array<string>, toolExecutionResultProcessorNames: Array<string>, toolInvocationPreprocessorNames: Array<string>, lifecycleProcessorNames: Array<string>, skillNames: Array<string>, skillScope: AgentSkillScope, ownershipScope: AgentDefinitionOwnershipScope, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, internal: boolean, semanticMemoryPath: string, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssue?: { __typename?: 'DefinitionLoadIssue', code: string, reason: string, definitionPath: string, packageRoot: string } | null } };

export type DeleteAgentDefinitionMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DeleteAgentDefinitionMutation = { __typename?: 'Mutation', deleteAgentDefinition: { __typename: 'DeleteAgentDefinitionResult', success: boolean, message: string } };

export type TerminateAgentRunMutationVariables = Exact<{
  agentRunId: Scalars['String']['input'];
}>;


export type TerminateAgentRunMutation = { __typename?: 'Mutation', terminateAgentRun: { __typename: 'TerminateAgentRunResult', success: boolean, message: string } };

export type PrepareAgentRunMutationVariables = Exact<{
  input: CreateAgentRunInput;
}>;


export type PrepareAgentRunMutation = { __typename?: 'Mutation', prepareAgentRun: { __typename?: 'PrepareAgentRunResult', success: boolean, message: string, runId?: string | null, activationState?: string | null, preparedExpiresAt?: string | null } };

export type CancelPreparedAgentRunMutationVariables = Exact<{
  agentRunId: Scalars['String']['input'];
}>;


export type CancelPreparedAgentRunMutation = { __typename?: 'Mutation', cancelPreparedAgentRun: { __typename?: 'CancelPreparedAgentRunResult', success: boolean, message: string } };

export type AgentOrgDefinitionFieldsFragment = { __typename?: 'AgentOrgDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, revision?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentOrgHandoff', from: string, to: string, rules: Array<string> }>, members: Array<{ __typename?: 'AgentOrgMember', memberName: string, ref: string, refType: AgentOrgMemberType, refScope: AgentOrgMemberScope }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssues: Array<{ __typename?: 'DefinitionLoadIssueEntry', kind: DefinitionKind, definitionId: string, name?: string | null, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean }> };

export type CreateAgentOrgDefinitionMutationVariables = Exact<{
  input: CreateAgentOrgDefinitionInput;
}>;


export type CreateAgentOrgDefinitionMutation = { __typename?: 'Mutation', createAgentOrgDefinition: { __typename?: 'AgentOrgDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, revision?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentOrgHandoff', from: string, to: string, rules: Array<string> }>, members: Array<{ __typename?: 'AgentOrgMember', memberName: string, ref: string, refType: AgentOrgMemberType, refScope: AgentOrgMemberScope }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssues: Array<{ __typename?: 'DefinitionLoadIssueEntry', kind: DefinitionKind, definitionId: string, name?: string | null, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean }> } };

export type UpdateAgentOrgDefinitionMutationVariables = Exact<{
  input: UpdateAgentOrgDefinitionInput;
}>;


export type UpdateAgentOrgDefinitionMutation = { __typename?: 'Mutation', updateAgentOrgDefinition: { __typename?: 'AgentOrgDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, revision?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentOrgHandoff', from: string, to: string, rules: Array<string> }>, members: Array<{ __typename?: 'AgentOrgMember', memberName: string, ref: string, refType: AgentOrgMemberType, refScope: AgentOrgMemberScope }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssues: Array<{ __typename?: 'DefinitionLoadIssueEntry', kind: DefinitionKind, definitionId: string, name?: string | null, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean }> } };

export type ResetAgentOrgPersonalSettingMutationVariables = Exact<{
  definitionId: Scalars['String']['input'];
  setting: PersonalSetting;
}>;


export type ResetAgentOrgPersonalSettingMutation = { __typename?: 'Mutation', resetAgentOrgPersonalSetting: { __typename?: 'AgentOrgDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, revision?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentOrgHandoff', from: string, to: string, rules: Array<string> }>, members: Array<{ __typename?: 'AgentOrgMember', memberName: string, ref: string, refType: AgentOrgMemberType, refScope: AgentOrgMemberScope }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssues: Array<{ __typename?: 'DefinitionLoadIssueEntry', kind: DefinitionKind, definitionId: string, name?: string | null, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean }> } };

export type DeleteAgentOrgDefinitionMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DeleteAgentOrgDefinitionMutation = { __typename?: 'Mutation', deleteAgentOrgDefinition: boolean };

export type CreateAgentOrgRunMutationVariables = Exact<{
  input: CreateAgentOrgRunInput;
}>;


export type CreateAgentOrgRunMutation = { __typename?: 'Mutation', createAgentOrgRun: { __typename?: 'AgentOrgRunMutationResult', success: boolean, message: string, agentOrgRunId?: string | null } };

export type TerminateAgentOrgRunMutationVariables = Exact<{
  agentOrgRunId: Scalars['String']['input'];
}>;


export type TerminateAgentOrgRunMutation = { __typename?: 'Mutation', terminateAgentOrgRun: { __typename?: 'AgentOrgRunMutationResult', success: boolean, message: string, agentOrgRunId?: string | null } };

export type UpdateStoppedAgentOrgRunConfigMutationVariables = Exact<{
  input: UpdateStoppedAgentOrgRunConfigInput;
}>;


export type UpdateStoppedAgentOrgRunConfigMutation = { __typename?: 'Mutation', updateStoppedAgentOrgRunConfig: { __typename?: 'AgentOrgRunConfigUpdateResult', success: boolean, outcome: string, message: string, isActive: boolean, canonical?: any | null, editability: { __typename?: 'RunModelConfigEditabilityObject', editable: boolean, reason?: string | null }, fieldErrors: Array<{ __typename?: 'RunModelConfigFieldErrorObject', path: string, message: string }> } };

export type ArchiveStoredAgentOrgRunMutationVariables = Exact<{
  orgRunId: Scalars['String']['input'];
}>;


export type ArchiveStoredAgentOrgRunMutation = { __typename?: 'Mutation', archiveStoredAgentOrgRun: { __typename?: 'AgentOrgStoredRunMutationResult', success: boolean, message: string, orgRunId?: string | null } };

export type DeleteStoredAgentOrgRunMutationVariables = Exact<{
  orgRunId: Scalars['String']['input'];
}>;


export type DeleteStoredAgentOrgRunMutation = { __typename?: 'Mutation', deleteStoredAgentOrgRun: { __typename?: 'AgentOrgStoredRunMutationResult', success: boolean, message: string, orgRunId?: string | null } };

export type ReloadAgentPackageDefinitionsMutationVariables = Exact<{ [key: string]: never; }>;


export type ReloadAgentPackageDefinitionsMutation = { __typename?: 'Mutation', reloadAgentPackageDefinitions: boolean };

export type CheckAgentRuntimesMutationVariables = Exact<{ [key: string]: never; }>;


export type CheckAgentRuntimesMutation = { __typename?: 'Mutation', checkAgentRuntimes: boolean };

export type UpdateAgentRuntimeMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
}>;


export type UpdateAgentRuntimeMutation = { __typename?: 'Mutation', updateAgentRuntime: boolean };

export type SwitchAgentRuntimeChannelMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
}>;


export type SwitchAgentRuntimeChannelMutation = { __typename?: 'Mutation', switchAgentRuntimeChannel: boolean };

export type AddAgentRuntimeAccountMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
}>;


export type AddAgentRuntimeAccountMutation = { __typename?: 'Mutation', addAgentRuntimeAccount: { __typename?: 'AgentRuntimeAccountResult', code?: string | null, accountId?: string | null } };

export type UseAgentRuntimeAccountMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
  accountId: Scalars['String']['input'];
}>;


export type UseAgentRuntimeAccountMutation = { __typename?: 'Mutation', useAgentRuntimeAccount: { __typename?: 'AgentRuntimeAccountResult', code?: string | null, workingAgentsStopped?: number | null, agentsNotStopped?: number | null } };

export type RemoveAgentRuntimeAccountMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
  accountId: Scalars['String']['input'];
}>;


export type RemoveAgentRuntimeAccountMutation = { __typename?: 'Mutation', removeAgentRuntimeAccount: { __typename?: 'AgentRuntimeAccountResult', code?: string | null, accountId?: string | null } };

export type StartAgentRuntimeSignInMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
  accountId: Scalars['String']['input'];
}>;


export type StartAgentRuntimeSignInMutation = { __typename?: 'Mutation', startAgentRuntimeSignIn: { __typename?: 'AgentRuntimeAccountResult', code?: string | null, accountId?: string | null } };

export type EndAgentRuntimeSignInMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
}>;


export type EndAgentRuntimeSignInMutation = { __typename?: 'Mutation', endAgentRuntimeSignIn: { __typename?: 'AgentRuntimeAccountResult', code?: string | null, accountId?: string | null } };

export type AgentTeamDefinitionMutationFieldsFragment = { __typename: 'AgentTeamDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, coordinatorMemberName: string, revision?: string | null, ownershipScope: AgentTeamDefinitionOwnershipScope, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentTeamHandoff', from: string, to: string, rules: Array<string> }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, nodes: Array<{ __typename: 'TeamMember', memberName: string, ref: string, refScope: AgentMemberRefScope }> };

export type CreateAgentTeamDefinitionMutationVariables = Exact<{
  input: CreateAgentTeamDefinitionInput;
}>;


export type CreateAgentTeamDefinitionMutation = { __typename?: 'Mutation', createAgentTeamDefinition: { __typename: 'AgentTeamDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, coordinatorMemberName: string, revision?: string | null, ownershipScope: AgentTeamDefinitionOwnershipScope, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentTeamHandoff', from: string, to: string, rules: Array<string> }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, nodes: Array<{ __typename: 'TeamMember', memberName: string, ref: string, refScope: AgentMemberRefScope }> } };

export type UpdateAgentTeamDefinitionMutationVariables = Exact<{
  input: UpdateAgentTeamDefinitionInput;
}>;


export type UpdateAgentTeamDefinitionMutation = { __typename?: 'Mutation', updateAgentTeamDefinition: { __typename: 'AgentTeamDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, coordinatorMemberName: string, revision?: string | null, ownershipScope: AgentTeamDefinitionOwnershipScope, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentTeamHandoff', from: string, to: string, rules: Array<string> }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, nodes: Array<{ __typename: 'TeamMember', memberName: string, ref: string, refScope: AgentMemberRefScope }> } };

export type ResetAgentTeamPersonalSettingMutationVariables = Exact<{
  definitionId: Scalars['String']['input'];
  setting: PersonalSetting;
}>;


export type ResetAgentTeamPersonalSettingMutation = { __typename?: 'Mutation', resetAgentTeamPersonalSetting: { __typename: 'AgentTeamDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, coordinatorMemberName: string, revision?: string | null, ownershipScope: AgentTeamDefinitionOwnershipScope, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentTeamHandoff', from: string, to: string, rules: Array<string> }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, nodes: Array<{ __typename: 'TeamMember', memberName: string, ref: string, refScope: AgentMemberRefScope }> } };

export type DeleteAgentTeamDefinitionMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DeleteAgentTeamDefinitionMutation = { __typename?: 'Mutation', deleteAgentTeamDefinition: { __typename: 'DeleteAgentTeamDefinitionResult', success: boolean, message: string } };

export type CreateAgentTeamRunMutationVariables = Exact<{
  input: CreateAgentTeamRunInput;
}>;


export type CreateAgentTeamRunMutation = { __typename?: 'Mutation', createAgentTeamRun: { __typename: 'CreateAgentTeamRunResult', success: boolean, message: string, teamRunId?: string | null } };

export type TerminateAgentTeamRunMutationVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type TerminateAgentTeamRunMutation = { __typename?: 'Mutation', terminateAgentTeamRun: { __typename: 'TerminateAgentTeamRunResult', success: boolean, message: string } };

export type UpdateTeamRunSelectionsMutationVariables = Exact<{
  input: UpdateTeamRunSelectionsInput;
}>;


export type UpdateTeamRunSelectionsMutation = { __typename?: 'Mutation', updateTeamRunSelections: { __typename?: 'UpdateTeamRunSelectionsResult', success: boolean, outcome: string, message: string, isActive: boolean, canonicalExecutionTree?: any | null, editability: { __typename?: 'RunModelConfigEditabilityObject', editable: boolean, reason?: string | null }, fieldErrors: Array<{ __typename?: 'RunModelConfigFieldErrorObject', path: string, message: string }> } };

export type StopTeamRunMemberMutationVariables = Exact<{
  teamRunId: Scalars['String']['input'];
  memberRunId: Scalars['String']['input'];
}>;


export type StopTeamRunMemberMutation = { __typename?: 'Mutation', stopTeamRunMember: { __typename?: 'StopTeamRunMemberResult', success: boolean, message: string, code?: string | null } };

export type RunAppDataMigrationMutationVariables = Exact<{
  migrationId: Scalars['String']['input'];
}>;


export type RunAppDataMigrationMutation = { __typename?: 'Mutation', runAppDataMigration: { __typename?: 'AppDataMigrationMutationResult', success: boolean, message: string, migration?: { __typename?: 'AppDataMigrationRecordObject', migrationId: string, displayName: string, description: string, status: AppDataMigrationStatus, requiredOnStartup: boolean, recoveryAction: AppDataMigrationRecoveryAction, canRetry: boolean, attempts: number, startedAt?: any | null, completedAt?: any | null, summary?: string | null, errorMessage?: string | null, logPath?: string | null } | null } };

export type RetryEmbeddingModelMutationVariables = Exact<{ [key: string]: never; }>;


export type RetryEmbeddingModelMutation = { __typename?: 'Mutation', retryEmbeddingModel: boolean };

export type DownloadEmbeddingModelMutationVariables = Exact<{
  modelId: Scalars['String']['input'];
}>;


export type DownloadEmbeddingModelMutation = { __typename?: 'Mutation', downloadEmbeddingModel: boolean };

export type CancelEmbeddingModelDownloadMutationVariables = Exact<{
  modelId: Scalars['String']['input'];
}>;


export type CancelEmbeddingModelDownloadMutation = { __typename?: 'Mutation', cancelEmbeddingModelDownload: boolean };

export type RemoveEmbeddingModelMutationVariables = Exact<{
  modelId: Scalars['String']['input'];
}>;


export type RemoveEmbeddingModelMutation = { __typename?: 'Mutation', removeEmbeddingModel: boolean };

export type UseEmbeddingModelMutationVariables = Exact<{
  modelId: Scalars['String']['input'];
}>;


export type UseEmbeddingModelMutation = { __typename?: 'Mutation', useEmbeddingModel: boolean };

export type IndexProjectTasksMutationVariables = Exact<{
  projectId: Scalars['String']['input'];
}>;


export type IndexProjectTasksMutation = { __typename?: 'Mutation', indexProjectTasks: boolean };

export type RebuildProjectTaskIndexMutationVariables = Exact<{
  projectId: Scalars['String']['input'];
}>;


export type RebuildProjectTaskIndexMutation = { __typename?: 'Mutation', rebuildProjectTaskIndex: boolean };

export type IndexAllProjectTasksMutationVariables = Exact<{ [key: string]: never; }>;


export type IndexAllProjectTasksMutation = { __typename?: 'Mutation', indexAllProjectTasks: number };

export type InstallExtensionMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type InstallExtensionMutation = { __typename?: 'Mutation', installExtension?: { __typename?: 'ExtensionItemGql', id: string, name: string, description: string, translations?: any | null, platforms: Array<string>, provides?: string | null, networkKind?: string | null, state: string, catalogVersion?: string | null, notAvailableReason?: string | null, installedVersion?: string | null, enabled?: boolean | null, ready?: boolean | null, message?: string | null, messageTranslations?: any | null, turnOffWarning?: any | null, ownerRun: boolean, needsSetup: boolean, removeWarning?: any | null, starting: boolean, update?: string | null, failureMessage?: string | null, progress?: { __typename?: 'ExtensionProgressGql', message: string, percent?: number | null } | null, updateFailure?: { __typename?: 'ExtensionUpdateFailureGql', version: string, message: string } | null } | null };

export type UpdateExtensionMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type UpdateExtensionMutation = { __typename?: 'Mutation', updateExtension?: { __typename?: 'ExtensionItemGql', id: string, name: string, description: string, translations?: any | null, platforms: Array<string>, provides?: string | null, networkKind?: string | null, state: string, catalogVersion?: string | null, notAvailableReason?: string | null, installedVersion?: string | null, enabled?: boolean | null, ready?: boolean | null, message?: string | null, messageTranslations?: any | null, turnOffWarning?: any | null, ownerRun: boolean, needsSetup: boolean, removeWarning?: any | null, starting: boolean, update?: string | null, failureMessage?: string | null, progress?: { __typename?: 'ExtensionProgressGql', message: string, percent?: number | null } | null, updateFailure?: { __typename?: 'ExtensionUpdateFailureGql', version: string, message: string } | null } | null };

export type RemoveExtensionMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type RemoveExtensionMutation = { __typename?: 'Mutation', removeExtension?: { __typename?: 'ExtensionItemGql', id: string, name: string, description: string, translations?: any | null, platforms: Array<string>, provides?: string | null, networkKind?: string | null, state: string, catalogVersion?: string | null, notAvailableReason?: string | null, installedVersion?: string | null, enabled?: boolean | null, ready?: boolean | null, message?: string | null, messageTranslations?: any | null, turnOffWarning?: any | null, ownerRun: boolean, needsSetup: boolean, removeWarning?: any | null, starting: boolean, update?: string | null, failureMessage?: string | null, progress?: { __typename?: 'ExtensionProgressGql', message: string, percent?: number | null } | null, updateFailure?: { __typename?: 'ExtensionUpdateFailureGql', version: string, message: string } | null } | null };

export type SetExtensionEnabledMutationVariables = Exact<{
  id: Scalars['String']['input'];
  enabled: Scalars['Boolean']['input'];
}>;


export type SetExtensionEnabledMutation = { __typename?: 'Mutation', setExtensionEnabled?: { __typename?: 'ExtensionItemGql', id: string, name: string, description: string, translations?: any | null, platforms: Array<string>, provides?: string | null, networkKind?: string | null, state: string, catalogVersion?: string | null, notAvailableReason?: string | null, installedVersion?: string | null, enabled?: boolean | null, ready?: boolean | null, message?: string | null, messageTranslations?: any | null, turnOffWarning?: any | null, ownerRun: boolean, needsSetup: boolean, removeWarning?: any | null, starting: boolean, update?: string | null, failureMessage?: string | null, progress?: { __typename?: 'ExtensionProgressGql', message: string, percent?: number | null } | null, updateFailure?: { __typename?: 'ExtensionUpdateFailureGql', version: string, message: string } | null } | null };

export type WriteFileContentMutationVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  filePath: Scalars['String']['input'];
  content: Scalars['String']['input'];
}>;


export type WriteFileContentMutation = { __typename?: 'Mutation', writeFileContent: string };

export type DeleteFileOrFolderMutationVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  path: Scalars['String']['input'];
}>;


export type DeleteFileOrFolderMutation = { __typename?: 'Mutation', deleteFileOrFolder: string };

export type MoveFileOrFolderMutationVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  sourcePath: Scalars['String']['input'];
  destinationPath: Scalars['String']['input'];
}>;


export type MoveFileOrFolderMutation = { __typename?: 'Mutation', moveFileOrFolder: string };

export type RenameFileOrFolderMutationVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  targetPath: Scalars['String']['input'];
  newName: Scalars['String']['input'];
}>;


export type RenameFileOrFolderMutation = { __typename?: 'Mutation', renameFileOrFolder: string };

export type CreateFileOrFolderMutationVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  path: Scalars['String']['input'];
  isFile: Scalars['Boolean']['input'];
}>;


export type CreateFileOrFolderMutation = { __typename?: 'Mutation', createFileOrFolder: string };

export type ImportIntegrationsMutationVariables = Exact<{
  location: Scalars['String']['input'];
}>;


export type ImportIntegrationsMutation = { __typename?: 'Mutation', importIntegrations: Array<{ __typename?: 'IntegrationView', id: string, name: string, description: string, iconDataUrl?: string | null, state: IntegrationState, login?: string | null, connectedAt?: string | null, tokenHelp?: string | null, skillName: string, source: { __typename?: 'IntegrationSourceRef', sourceId: string, kind: IntegrationSourceKind, label: string }, tools: Array<{ __typename?: 'IntegrationTool', tool: string, found: boolean }> }> };

export type UpdateIntegrationSourceMutationVariables = Exact<{
  sourceId: Scalars['String']['input'];
}>;


export type UpdateIntegrationSourceMutation = { __typename?: 'Mutation', updateIntegrationSource: Array<{ __typename?: 'IntegrationSourceView', sourceId: string, kind: IntegrationSourceKind, label: string, location: string, skillCount: number, integrationIds: Array<string>, integrationNames: Array<string>, github?: { __typename?: 'IntegrationSourceGitHub', status: string, repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null } | null }> };

export type RemoveIntegrationSourceMutationVariables = Exact<{
  sourceId: Scalars['String']['input'];
}>;


export type RemoveIntegrationSourceMutation = { __typename?: 'Mutation', removeIntegrationSource: { __typename?: 'IntegrationSourceRemoval', removedConnectionNames: Array<string> } };

export type ConnectIntegrationMutationVariables = Exact<{
  id: Scalars['String']['input'];
  token: Scalars['String']['input'];
}>;


export type ConnectIntegrationMutation = { __typename?: 'Mutation', connectIntegration: { __typename?: 'IntegrationView', id: string, name: string, description: string, iconDataUrl?: string | null, state: IntegrationState, login?: string | null, connectedAt?: string | null, tokenHelp?: string | null, skillName: string, source: { __typename?: 'IntegrationSourceRef', sourceId: string, kind: IntegrationSourceKind, label: string }, tools: Array<{ __typename?: 'IntegrationTool', tool: string, found: boolean }> } };

export type TestIntegrationMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type TestIntegrationMutation = { __typename?: 'Mutation', testIntegration: { __typename?: 'IntegrationView', id: string, name: string, description: string, iconDataUrl?: string | null, state: IntegrationState, login?: string | null, connectedAt?: string | null, tokenHelp?: string | null, skillName: string, source: { __typename?: 'IntegrationSourceRef', sourceId: string, kind: IntegrationSourceKind, label: string }, tools: Array<{ __typename?: 'IntegrationTool', tool: string, found: boolean }> } };

export type DisconnectIntegrationMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DisconnectIntegrationMutation = { __typename?: 'Mutation', disconnectIntegration: { __typename?: 'IntegrationView', id: string, name: string, description: string, iconDataUrl?: string | null, state: IntegrationState, login?: string | null, connectedAt?: string | null, tokenHelp?: string | null, skillName: string, source: { __typename?: 'IntegrationSourceRef', sourceId: string, kind: IntegrationSourceKind, label: string }, tools: Array<{ __typename?: 'IntegrationTool', tool: string, found: boolean }> } };

export type CredentialSettingFieldsFragment = { __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } };

export type GeminiCommandFieldsFragment = { __typename?: 'GeminiConfigurationCommandResult', setup: { __typename?: 'GeminiSetupStateObject', activeMode?: GeminiSetupMode | null, aiStudioConfigured?: boolean | null, vertexExpressConfigured?: boolean | null, vertexProject?: { __typename?: 'GeminiVertexProjectObject', project: string, location: string } | null }, credentialSetting: { __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } } };

export type ReplaceCustomProviderKeyMutationVariables = Exact<{
  providerId: Scalars['String']['input'];
  apiKey: Scalars['String']['input'];
}>;


export type ReplaceCustomProviderKeyMutation = { __typename?: 'Mutation', replaceCustomProviderKey: { __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } } };

export type EnsureProviderModelCatalogMutationVariables = Exact<{
  providerId: Scalars['String']['input'];
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
}>;


export type EnsureProviderModelCatalogMutation = { __typename?: 'Mutation', ensureProviderModelCatalog: { __typename?: 'ProviderModelCatalogSnapshotObject', runtimeKind: string, ownerProvider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string }, sources: Array<{ __typename?: 'ModelSourceStatusObject', state: string, modelCount: number, successfulUnitCount: number, failedUnitCount: number, safeMessage?: string | null }>, llmModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null, configSchema?: any | null, maxContextTokens?: number | null, activeContextTokens?: number | null, maxInputTokens?: number | null, maxOutputTokens?: number | null, metadataProvenance?: ModelMetadataProvenance | null, selectionPresentation?: { __typename?: 'ModelSelectionPresentation', recommended: boolean } | null }>, audioModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, imageModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, videoModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }> } };

export type ReloadProviderModelCatalogMutationVariables = Exact<{
  providerId: Scalars['String']['input'];
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
}>;


export type ReloadProviderModelCatalogMutation = { __typename?: 'Mutation', reloadProviderModelCatalog: { __typename?: 'ProviderModelCatalogSnapshotObject', runtimeKind: string, ownerProvider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string }, sources: Array<{ __typename?: 'ModelSourceStatusObject', state: string, modelCount: number, successfulUnitCount: number, failedUnitCount: number, safeMessage?: string | null }>, llmModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null, configSchema?: any | null, maxContextTokens?: number | null, activeContextTokens?: number | null, maxInputTokens?: number | null, maxOutputTokens?: number | null, metadataProvenance?: ModelMetadataProvenance | null, selectionPresentation?: { __typename?: 'ModelSelectionPresentation', recommended: boolean } | null }>, audioModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, imageModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, videoModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }> } };

export type ProbeCustomProviderMutationVariables = Exact<{
  input: CustomProviderInputObject;
}>;


export type ProbeCustomProviderMutation = { __typename?: 'Mutation', probeCustomProvider: { __typename?: 'CustomProviderProbeResultObject', discoveredModels: Array<{ __typename?: 'CustomProviderProbeModelObject', id: string, name: string }> } };

export type CreateCustomProviderMutationVariables = Exact<{
  input: CustomProviderInputObject;
}>;


export type CreateCustomProviderMutation = { __typename?: 'Mutation', createCustomProvider: { __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } } };

export type DeleteCustomProviderMutationVariables = Exact<{
  providerId: Scalars['String']['input'];
}>;


export type DeleteCustomProviderMutation = { __typename?: 'Mutation', deleteCustomProvider: { __typename?: 'DeleteCustomProviderResult', providerId: string, deleted: boolean } };

export type SaveGeminiVertexProjectMutationVariables = Exact<{
  project: Scalars['String']['input'];
  location: Scalars['String']['input'];
  activateAfterSave: Scalars['Boolean']['input'];
}>;


export type SaveGeminiVertexProjectMutation = { __typename?: 'Mutation', saveGeminiVertexProject: { __typename?: 'GeminiConfigurationCommandResult', setup: { __typename?: 'GeminiSetupStateObject', activeMode?: GeminiSetupMode | null, aiStudioConfigured?: boolean | null, vertexExpressConfigured?: boolean | null, vertexProject?: { __typename?: 'GeminiVertexProjectObject', project: string, location: string } | null }, credentialSetting: { __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } } } };

export type UseGeminiModeMutationVariables = Exact<{
  mode: GeminiSetupMode;
}>;


export type UseGeminiModeMutation = { __typename?: 'Mutation', useGeminiMode: { __typename?: 'GeminiConfigurationCommandResult', setup: { __typename?: 'GeminiSetupStateObject', activeMode?: GeminiSetupMode | null, aiStudioConfigured?: boolean | null, vertexExpressConfigured?: boolean | null, vertexProject?: { __typename?: 'GeminiVertexProjectObject', project: string, location: string } | null }, credentialSetting: { __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } } } };

export type ConfigureMcpServerMutationVariables = Exact<{
  input: McpServerInput;
}>;


export type ConfigureMcpServerMutation = { __typename?: 'Mutation', configureMcpServer: { __typename?: 'ConfigureMcpServerResult', savedConfig: { __typename: 'StdioMcpServerConfig', serverId: string, transportType: McpTransportTypeEnum, enabled: boolean, toolNamePrefix?: string | null, command: string, args?: Array<string> | null, cwd?: string | null, env: Array<{ __typename?: 'McpConfigEntry', name: string, value?: string | null, state: McpSecretState }> } | { __typename: 'StreamableHttpMcpServerConfig', serverId: string, transportType: McpTransportTypeEnum, enabled: boolean, toolNamePrefix?: string | null, url: string, tokenState?: McpSecretState | null, headers: Array<{ __typename?: 'McpConfigEntry', name: string, value?: string | null, state: McpSecretState }> } } };

export type DeleteMcpServerMutationVariables = Exact<{
  serverId: Scalars['String']['input'];
}>;


export type DeleteMcpServerMutation = { __typename?: 'Mutation', deleteMcpServer: { __typename: 'DeleteMcpServerResult', success: boolean, message: string } };

export type DiscoverAndRegisterMcpServerToolsMutationVariables = Exact<{
  serverId: Scalars['String']['input'];
}>;


export type DiscoverAndRegisterMcpServerToolsMutation = { __typename?: 'Mutation', discoverAndRegisterMcpServerTools: { __typename: 'DiscoverAndRegisterMcpServerToolsResult', success: boolean, message: string, discoveredTools: Array<{ __typename: 'ToolDefinitionDetail', name: string, description: string, origin: ToolOriginEnum, category: string, argumentSchema?: { __typename: 'ToolArgumentSchema', parameters: Array<{ __typename: 'ToolParameterDefinition', name: string, paramType: ToolParameterTypeEnum, description: string, required: boolean, defaultValue?: string | null, enumValues?: Array<string> | null, jsonSchema?: any | null }> } | null }> } };

export type ImportMcpServerConfigsMutationVariables = Exact<{
  jsonString: Scalars['String']['input'];
}>;


export type ImportMcpServerConfigsMutation = { __typename?: 'Mutation', importMcpServerConfigs: { __typename: 'ImportMcpServerConfigsResult', success: boolean, message: string, importedCount: number, failedCount: number, failures: Array<{ __typename: 'ImportMcpServerConfigFailure', serverId: string, reason: string }>, storedSecrets: Array<{ __typename: 'McpServerField', serverId: string, field: string }>, needsSecret: Array<{ __typename: 'McpServerField', serverId: string, field: string }> } };

export type MoveMcpSecretsToVaultMutationVariables = Exact<{
  selection: Array<McpServerFieldInput> | McpServerFieldInput;
}>;


export type MoveMcpSecretsToVaultMutation = { __typename?: 'Mutation', moveMcpSecretsToVault: { __typename: 'MoveMcpSecretsToVaultResult', backupPath?: string | null, moved: Array<{ __typename: 'McpServerField', serverId: string, field: string }>, skipped: Array<{ __typename: 'McpServerField', serverId: string, field: string }>, serversFailingAfterMove: Array<{ __typename: 'McpServerFailure', serverId: string, reason: string }> } };

export type StartMemoryIndexingMutationVariables = Exact<{ [key: string]: never; }>;


export type StartMemoryIndexingMutation = { __typename?: 'Mutation', startMemoryIndexing: boolean };

export type RebuildMemoryIndexMutationVariables = Exact<{ [key: string]: never; }>;


export type RebuildMemoryIndexMutation = { __typename?: 'Mutation', rebuildMemoryIndex: boolean };

export type MemorySyncStatusFieldsFragment = { __typename?: 'MemorySyncStatusGql', oneTimePlaintextToken?: string | null, hub: { __typename?: 'MemorySyncHubConfigGql', enabled: boolean, advertisedHubBaseUrl?: string | null, updatedAt?: string | null }, source: { __typename?: 'MemorySyncSourceConfigGql', enabled: boolean, memorySyncSourceId?: string | null, displayName?: string | null, hubBaseUrl?: string | null, hubTokenConfigured: boolean, hubTokenPreview?: string | null, backgroundEnabled: boolean, intervalMs: number, batchSize: number, updatedAt?: string | null }, connectionInfo: { __typename?: 'MemoryHubConnectionInfoGql', hubEnabled: boolean, advertisedHubBaseUrl?: string | null, ingestEndpointUrl?: string | null, healthEndpointUrl?: string | null, secureTransportWarning?: string | null, credentials: Array<{ __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string }> }, sourceState?: { __typename?: 'MemorySyncSourceStateGql', jobState: string, lastSuccessfulSyncAt?: string | null, lastError?: string | null, trackedFileCount: number, fileFailureCount: number, fileFailures: Array<{ __typename?: 'MemorySyncFileFailureGql', kind: string, relativePath: string, size: number, reason: string, attempts: number, lastFailedAt: string, nextAttemptAt: string }> } | null, imports: Array<{ __typename?: 'MemoryImportSummaryGql', memorySyncSourceId: string, displayName?: string | null, lastKnownEndpoint?: string | null, firstImportedAt?: string | null, lastImportedAt?: string | null, lastSyncStatus?: string | null, lastError?: string | null, fileCount: number, totalBytes: number, lastCommittedBatchId?: string | null, lastCommittedAt?: string | null }> };

export type UpdateMemoryHubConfigMutationVariables = Exact<{
  input: UpdateMemoryHubConfigInput;
}>;


export type UpdateMemoryHubConfigMutation = { __typename?: 'Mutation', updateMemoryHubConfig: { __typename?: 'MemorySyncStatusGql', oneTimePlaintextToken?: string | null, hub: { __typename?: 'MemorySyncHubConfigGql', enabled: boolean, advertisedHubBaseUrl?: string | null, updatedAt?: string | null }, source: { __typename?: 'MemorySyncSourceConfigGql', enabled: boolean, memorySyncSourceId?: string | null, displayName?: string | null, hubBaseUrl?: string | null, hubTokenConfigured: boolean, hubTokenPreview?: string | null, backgroundEnabled: boolean, intervalMs: number, batchSize: number, updatedAt?: string | null }, connectionInfo: { __typename?: 'MemoryHubConnectionInfoGql', hubEnabled: boolean, advertisedHubBaseUrl?: string | null, ingestEndpointUrl?: string | null, healthEndpointUrl?: string | null, secureTransportWarning?: string | null, credentials: Array<{ __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string }> }, sourceState?: { __typename?: 'MemorySyncSourceStateGql', jobState: string, lastSuccessfulSyncAt?: string | null, lastError?: string | null, trackedFileCount: number, fileFailureCount: number, fileFailures: Array<{ __typename?: 'MemorySyncFileFailureGql', kind: string, relativePath: string, size: number, reason: string, attempts: number, lastFailedAt: string, nextAttemptAt: string }> } | null, imports: Array<{ __typename?: 'MemoryImportSummaryGql', memorySyncSourceId: string, displayName?: string | null, lastKnownEndpoint?: string | null, firstImportedAt?: string | null, lastImportedAt?: string | null, lastSyncStatus?: string | null, lastError?: string | null, fileCount: number, totalBytes: number, lastCommittedBatchId?: string | null, lastCommittedAt?: string | null }> } };

export type UpdateMemorySyncSourceConfigMutationVariables = Exact<{
  input: UpdateMemorySyncSourceConfigInput;
}>;


export type UpdateMemorySyncSourceConfigMutation = { __typename?: 'Mutation', updateMemorySyncSourceConfig: { __typename?: 'MemorySyncStatusGql', oneTimePlaintextToken?: string | null, hub: { __typename?: 'MemorySyncHubConfigGql', enabled: boolean, advertisedHubBaseUrl?: string | null, updatedAt?: string | null }, source: { __typename?: 'MemorySyncSourceConfigGql', enabled: boolean, memorySyncSourceId?: string | null, displayName?: string | null, hubBaseUrl?: string | null, hubTokenConfigured: boolean, hubTokenPreview?: string | null, backgroundEnabled: boolean, intervalMs: number, batchSize: number, updatedAt?: string | null }, connectionInfo: { __typename?: 'MemoryHubConnectionInfoGql', hubEnabled: boolean, advertisedHubBaseUrl?: string | null, ingestEndpointUrl?: string | null, healthEndpointUrl?: string | null, secureTransportWarning?: string | null, credentials: Array<{ __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string }> }, sourceState?: { __typename?: 'MemorySyncSourceStateGql', jobState: string, lastSuccessfulSyncAt?: string | null, lastError?: string | null, trackedFileCount: number, fileFailureCount: number, fileFailures: Array<{ __typename?: 'MemorySyncFileFailureGql', kind: string, relativePath: string, size: number, reason: string, attempts: number, lastFailedAt: string, nextAttemptAt: string }> } | null, imports: Array<{ __typename?: 'MemoryImportSummaryGql', memorySyncSourceId: string, displayName?: string | null, lastKnownEndpoint?: string | null, firstImportedAt?: string | null, lastImportedAt?: string | null, lastSyncStatus?: string | null, lastError?: string | null, fileCount: number, totalBytes: number, lastCommittedBatchId?: string | null, lastCommittedAt?: string | null }> } };

export type CreateMemoryHubSourceCredentialMutationVariables = Exact<{
  input?: InputMaybe<CreateMemoryHubCredentialInput>;
}>;


export type CreateMemoryHubSourceCredentialMutation = { __typename?: 'Mutation', createMemoryHubSourceCredential: { __typename?: 'MemoryHubCredentialMutationResultGql', plaintextToken?: string | null, credential: { __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string } } };

export type RegenerateMemoryHubSourceCredentialMutationVariables = Exact<{
  credentialId: Scalars['String']['input'];
}>;


export type RegenerateMemoryHubSourceCredentialMutation = { __typename?: 'Mutation', regenerateMemoryHubSourceCredential: { __typename?: 'MemoryHubCredentialMutationResultGql', plaintextToken?: string | null, credential: { __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string } } };

export type RevokeMemoryHubSourceCredentialMutationVariables = Exact<{
  credentialId: Scalars['String']['input'];
}>;


export type RevokeMemoryHubSourceCredentialMutation = { __typename?: 'Mutation', revokeMemoryHubSourceCredential: { __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string } };

export type TestMemoryHubConnectionMutationVariables = Exact<{
  input: TestMemoryHubConnectionInput;
}>;


export type TestMemoryHubConnectionMutation = { __typename?: 'Mutation', testMemoryHubConnection: { __typename?: 'MemoryHubConnectionTestResultGql', ok: boolean, hubEnabled: boolean, memorySyncSourceId: string, authenticated: boolean, message?: string | null } };

export type StartMemorySyncMutationVariables = Exact<{ [key: string]: never; }>;


export type StartMemorySyncMutation = { __typename?: 'Mutation', startMemorySync: { __typename?: 'MemorySyncRunResultGql', startedAt: string, finishedAt: string, scannedFiles: number, changedFiles: number, unchangedFiles: number, deferredFiles: number, failedFiles: number, committedBatches: number, duplicateBatches: number } };

export type SetModelRoutingEnabledMutationVariables = Exact<{
  enabled: Scalars['Boolean']['input'];
}>;


export type SetModelRoutingEnabledMutation = { __typename?: 'Mutation', setModelRoutingEnabled: any };

export type SetModelRoutingTimeLimitMutationVariables = Exact<{
  minutes: Scalars['Int']['input'];
}>;


export type SetModelRoutingTimeLimitMutation = { __typename?: 'Mutation', setModelRoutingTimeLimit: any };

export type SetModelRoutingAutoApproveMutationVariables = Exact<{
  enabled: Scalars['Boolean']['input'];
}>;


export type SetModelRoutingAutoApproveMutation = { __typename?: 'Mutation', setModelRoutingAutoApprove: any };

export type SetModelRouterLaunchMutationVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
  llmModelIdentifier: Scalars['String']['input'];
  llmConfig?: InputMaybe<Scalars['JSON']['input']>;
}>;


export type SetModelRouterLaunchMutation = { __typename?: 'Mutation', setModelRouterLaunch: any };

export type OpenModelRouterAgentMutationVariables = Exact<{ [key: string]: never; }>;


export type OpenModelRouterAgentMutation = { __typename?: 'Mutation', openModelRouterAgent: string };

export type SetPersonAvatarMutationVariables = Exact<{
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
}>;


export type SetPersonAvatarMutation = { __typename?: 'Mutation', setPersonAvatar: { __typename?: 'PersonProfile', avatarUrl?: string | null } };

export type SetNodeVisibilityMutationVariables = Exact<{
  privateNetwork?: InputMaybe<Scalars['Boolean']['input']>;
  localNetwork?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type SetNodeVisibilityMutation = { __typename?: 'Mutation', setNodeVisibility: { __typename?: 'NodeVisibilityGql', privateNetwork: boolean, localNetwork: boolean } };

export type AcceptPairRequestMutationVariables = Exact<{
  id: Scalars['String']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
}>;


export type AcceptPairRequestMutation = { __typename?: 'Mutation', acceptPairRequest: { __typename?: 'PeerNodeGql', nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, provider?: string | null, relation?: string | null, computer: boolean, addedAt: string, paired: boolean } };

export type RejectPairRequestMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type RejectPairRequestMutation = { __typename?: 'Mutation', rejectPairRequest: boolean };

export type CancelPairRequestMutationVariables = Exact<{
  requestId: Scalars['String']['input'];
}>;


export type CancelPairRequestMutation = { __typename?: 'Mutation', cancelPairRequest: boolean };

export type UseVpnNetworkMutationVariables = Exact<{
  address: Scalars['String']['input'];
}>;


export type UseVpnNetworkMutation = { __typename?: 'Mutation', useVpnNetwork: { __typename?: 'PrivateNetworkVpnGql', state: string, vpns: Array<{ __typename?: 'HostVpnGql', address: string, range?: string | null, interface: string }>, inUse?: { __typename?: 'VpnInUseGql', address: string, range?: string | null } | null, previous?: { __typename?: 'VpnChoiceGql', range?: string | null, address?: string | null } | null } };

export type StopUsingVpnNetworkMutationVariables = Exact<{ [key: string]: never; }>;


export type StopUsingVpnNetworkMutation = { __typename?: 'Mutation', stopUsingVpnNetwork: { __typename?: 'PrivateNetworkVpnGql', state: string, vpns: Array<{ __typename?: 'HostVpnGql', address: string, range?: string | null, interface: string }>, inUse?: { __typename?: 'VpnInUseGql', address: string, range?: string | null } | null, previous?: { __typename?: 'VpnChoiceGql', range?: string | null, address?: string | null } | null } };

export type CreateProjectMutationVariables = Exact<{
  input: CreateProjectInput;
}>;


export type CreateProjectMutation = { __typename?: 'Mutation', createProject: { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> } };

export type UpdateProjectMutationVariables = Exact<{
  input: UpdateProjectInput;
}>;


export type UpdateProjectMutation = { __typename?: 'Mutation', updateProject: { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> } };

export type DeleteProjectMutationVariables = Exact<{
  projectId: Scalars['String']['input'];
}>;


export type DeleteProjectMutation = { __typename?: 'Mutation', deleteProject: boolean };

export type AddProjectWorkspaceMutationVariables = Exact<{
  input: AddProjectWorkspaceInput;
}>;


export type AddProjectWorkspaceMutation = { __typename?: 'Mutation', addProjectWorkspace: { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> } };

export type UpdateProjectWorkspaceMutationVariables = Exact<{
  input: UpdateProjectWorkspaceInput;
}>;


export type UpdateProjectWorkspaceMutation = { __typename?: 'Mutation', updateProjectWorkspace: { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> } };

export type RemoveProjectWorkspaceMutationVariables = Exact<{
  input: RemoveProjectWorkspaceInput;
}>;


export type RemoveProjectWorkspaceMutation = { __typename?: 'Mutation', removeProjectWorkspace: { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> } };

export type CreateProjectTaskMutationVariables = Exact<{
  input: CreateProjectTaskInput;
}>;


export type CreateProjectTaskMutation = { __typename?: 'Mutation', createProjectTask: { __typename?: 'ProjectTask', taskId: string, projectId: string, title: string, description: string, status: ProjectTaskStatus, createdAt: string, updatedAt: string, taskKey: string, dependsOnTaskIds: Array<string>, partOfTaskId?: string | null, contextFiles: Array<{ __typename?: 'ProjectTaskContextFile', storedFilename: string, displayName: string, mimeType: string, sizeBytes: number, locator: string }>, root?: { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null } | null, comments: Array<{ __typename?: 'ProjectTaskComment', id: number, createdAt: string, text: string }> } };

export type UpdateProjectTaskMutationVariables = Exact<{
  input: UpdateProjectTaskInput;
}>;


export type UpdateProjectTaskMutation = { __typename?: 'Mutation', updateProjectTask: { __typename?: 'ProjectTask', taskId: string, projectId: string, title: string, description: string, status: ProjectTaskStatus, createdAt: string, updatedAt: string, taskKey: string, dependsOnTaskIds: Array<string>, partOfTaskId?: string | null, contextFiles: Array<{ __typename?: 'ProjectTaskContextFile', storedFilename: string, displayName: string, mimeType: string, sizeBytes: number, locator: string }>, root?: { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null } | null, comments: Array<{ __typename?: 'ProjectTaskComment', id: number, createdAt: string, text: string }> } };

export type AddProjectTaskCommentMutationVariables = Exact<{
  input: AddProjectTaskCommentInput;
}>;


export type AddProjectTaskCommentMutation = { __typename?: 'Mutation', addProjectTaskComment: { __typename?: 'ProjectTask', taskId: string, projectId: string, title: string, description: string, status: ProjectTaskStatus, createdAt: string, updatedAt: string, taskKey: string, dependsOnTaskIds: Array<string>, partOfTaskId?: string | null, contextFiles: Array<{ __typename?: 'ProjectTaskContextFile', storedFilename: string, displayName: string, mimeType: string, sizeBytes: number, locator: string }>, root?: { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null } | null, comments: Array<{ __typename?: 'ProjectTaskComment', id: number, createdAt: string, text: string }> } };

export type DeleteProjectTaskMutationVariables = Exact<{
  input: DeleteProjectTaskInput;
}>;


export type DeleteProjectTaskMutation = { __typename?: 'Mutation', deleteProjectTask: boolean };

export type CreatePairingGrantMutationVariables = Exact<{
  relation: Scalars['String']['input'];
  forNodeId: Scalars['String']['input'];
  forMachine?: InputMaybe<Scalars['String']['input']>;
  nameForAsker?: InputMaybe<Scalars['String']['input']>;
}>;


export type CreatePairingGrantMutation = { __typename?: 'Mutation', createPairingGrant: { __typename?: 'PairingGrantGql', grant: string, expiresAt: string, addresses: Array<string> } };

export type PairWithNodeMutationVariables = Exact<{
  address: Scalars['String']['input'];
  addresses?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
  grant?: InputMaybe<Scalars['String']['input']>;
  nodeId?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  machine?: InputMaybe<Scalars['String']['input']>;
}>;


export type PairWithNodeMutation = { __typename?: 'Mutation', pairWithNode: { __typename?: 'PairOutcomeGql', state: string, requestId?: string | null, peer?: { __typename?: 'PeerNodeGql', nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, provider?: string | null, relation?: string | null, computer: boolean, addedAt: string, paired: boolean } | null } };

export type RenamePeerNodeMutationVariables = Exact<{
  nodeId: Scalars['String']['input'];
  name: Scalars['String']['input'];
}>;


export type RenamePeerNodeMutation = { __typename?: 'Mutation', renamePeerNode: { __typename?: 'PeerNodeGql', nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, provider?: string | null, relation?: string | null, computer: boolean, addedAt: string, paired: boolean } };

export type ChangePeerAddressMutationVariables = Exact<{
  nodeId: Scalars['String']['input'];
  address: Scalars['String']['input'];
}>;


export type ChangePeerAddressMutation = { __typename?: 'Mutation', changePeerAddress: { __typename?: 'PeerNodeGql', nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, provider?: string | null, relation?: string | null, computer: boolean, addedAt: string, paired: boolean } };

export type UnpairPeerNodeMutationVariables = Exact<{
  nodeId: Scalars['String']['input'];
}>;


export type UnpairPeerNodeMutation = { __typename?: 'Mutation', unpairPeerNode: boolean };

export type DeleteStoredRunMutationVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type DeleteStoredRunMutation = { __typename?: 'Mutation', deleteStoredRun: { __typename?: 'DeleteStoredRunMutationResult', success: boolean, message: string } };

export type ArchiveStoredRunMutationVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type ArchiveStoredRunMutation = { __typename?: 'Mutation', archiveStoredRun: { __typename?: 'ArchiveStoredRunMutationResult', success: boolean, message: string } };

export type ArchiveStoredAgentRunGroupMutationVariables = Exact<{
  workspaceRootPath: Scalars['String']['input'];
  agentDefinitionId: Scalars['String']['input'];
}>;


export type ArchiveStoredAgentRunGroupMutation = { __typename?: 'Mutation', archiveStoredAgentRunGroup: { __typename?: 'ArchiveStoredAgentRunGroupMutationResult', archivedRunIds: Array<string>, activeRunIds: Array<string>, failedRunIds: Array<string> } };

export type DeleteStoredTeamRunMutationVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type DeleteStoredTeamRunMutation = { __typename?: 'Mutation', deleteStoredTeamRun: { __typename?: 'DeleteStoredTeamRunMutationResult', success: boolean, message: string } };

export type ArchiveStoredTeamRunMutationVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type ArchiveStoredTeamRunMutation = { __typename?: 'Mutation', archiveStoredTeamRun: { __typename?: 'ArchiveStoredTeamRunMutationResult', success: boolean, message: string } };

export type UpdateStoppedAgentRunSelectionMutationVariables = Exact<{
  input: UpdateStoppedAgentRunSelectionInput;
}>;


export type UpdateStoppedAgentRunSelectionMutation = { __typename?: 'Mutation', updateStoppedAgentRunSelection: { __typename?: 'UpdateStoppedAgentRunSelectionResult', success: boolean, outcome: string, message: string, isActive: boolean, editability: { __typename?: 'RunModelConfigEditabilityObject', editable: boolean, reason?: string | null }, canonicalSelection?: { __typename?: 'RunModelSelectionObject', runtimeKind: string, llmModelIdentifier: string, llmConfig?: any | null } | null, fieldErrors: Array<{ __typename?: 'RunModelConfigFieldErrorObject', path: string, message: string }> } };

export type UpdateServerSettingMutationVariables = Exact<{
  key: Scalars['String']['input'];
  value: Scalars['String']['input'];
}>;


export type UpdateServerSettingMutation = { __typename?: 'Mutation', updateServerSetting: string };

export type DeleteServerSettingMutationVariables = Exact<{
  key: Scalars['String']['input'];
}>;


export type DeleteServerSettingMutation = { __typename?: 'Mutation', deleteServerSetting: string };

export type UseSearchProviderMutationVariables = Exact<{
  provider: Scalars['String']['input'];
}>;


export type UseSearchProviderMutation = { __typename?: 'Mutation', useSearchProvider: string };

export type ReloadToolSchemaMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type ReloadToolSchemaMutation = { __typename?: 'Mutation', reloadToolSchema: { __typename?: 'ReloadToolSchemaResult', success: boolean, message: string, tool?: { __typename: 'ToolDefinitionDetail', name: string, description: string, origin: ToolOriginEnum, category: string, argumentSchema?: { __typename: 'ToolArgumentSchema', parameters: Array<{ __typename: 'ToolParameterDefinition', name: string, paramType: ToolParameterTypeEnum, description: string, required: boolean, defaultValue?: string | null, enumValues?: Array<string> | null, jsonSchema?: any | null }> } | null } | null } };

export type CreateWorkspaceMutationVariables = Exact<{
  input: CreateWorkspaceInput;
}>;


export type CreateWorkspaceMutation = { __typename?: 'Mutation', createWorkspace: { __typename: 'WorkspaceMetadata', workspaceId: string, name: string, displayName: string, config: any, workspaceRootPath: string, absolutePath?: string | null, kind: string, isTemp: boolean } };

export type RemoveWorkspaceMutationVariables = Exact<{
  input: RemoveWorkspaceInput;
}>;


export type RemoveWorkspaceMutation = { __typename?: 'Mutation', removeWorkspace: { __typename?: 'RemoveWorkspaceResultInfo', success: boolean, message: string, workspaceId: string, workspaceRootPath?: string | null } };

export type AgentBackgroundTaskViewQueryVariables = Exact<{
  agentRunId: Scalars['String']['input'];
}>;


export type AgentBackgroundTaskViewQuery = { __typename?: 'Query', agentBackgroundTaskView: { __typename: 'AgentBackgroundTaskEventStream', agentRunId: string, currentTasks: Array<{ __typename?: 'AgentBackgroundTask', taskId: string, kind: AgentBackgroundTaskKind, description: string, command?: string | null, status: AgentBackgroundTaskStatus, summary?: string | null, endReason?: AgentBackgroundTaskEndReason | null, exitCode?: number | null, startedAt: string }> } | { __typename: 'AgentBackgroundTaskSnapshot', agentRunId: string, runInstanceId: string, observedAt: string, tasks: Array<{ __typename?: 'AgentBackgroundTaskViewRow', taskId: string, kind: string, description: string, command?: string | null, status: BackgroundTaskViewStatus, exitCode?: number | null, startedAt: string }> } | { __typename: 'AgentBackgroundTaskUnavailable', agentRunId: string, reason: BackgroundTaskViewReason } | { __typename: 'AgentBackgroundTaskUnsupported', agentRunId: string, reason: BackgroundTaskViewReason } };

export type GetAgentCustomizationOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentCustomizationOptionsQuery = { __typename?: 'Query', availableToolNames: Array<string>, availableOptionalInputProcessorNames: Array<string>, availableOptionalLlmResponseProcessorNames: Array<string>, availableOptionalToolExecutionResultProcessorNames: Array<string>, availableOptionalToolInvocationPreprocessorNames: Array<string>, availableOptionalLifecycleProcessorNames: Array<string> };

export type GetAgentDefinitionsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentDefinitionsQuery = { __typename?: 'Query', agentDefinitions: Array<{ __typename: 'AgentDefinition', id: string, name: string, role?: string | null, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, toolNames: Array<string>, inputProcessorNames: Array<string>, llmResponseProcessorNames: Array<string>, toolExecutionResultProcessorNames: Array<string>, toolInvocationPreprocessorNames: Array<string>, lifecycleProcessorNames: Array<string>, skillNames: Array<string>, skillScope: AgentSkillScope, ownershipScope: AgentDefinitionOwnershipScope, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, internal: boolean, semanticMemoryPath: string, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssue?: { __typename?: 'DefinitionLoadIssue', code: string, reason: string, definitionPath: string, packageRoot: string } | null }> };

export type GetAgentOrgDefinitionsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentOrgDefinitionsQuery = { __typename?: 'Query', agentOrgDefinitions: Array<{ __typename?: 'AgentOrgDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, revision?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentOrgHandoff', from: string, to: string, rules: Array<string> }>, members: Array<{ __typename?: 'AgentOrgMember', memberName: string, ref: string, refType: AgentOrgMemberType, refScope: AgentOrgMemberScope }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, loadIssues: Array<{ __typename?: 'DefinitionLoadIssueEntry', kind: DefinitionKind, definitionId: string, name?: string | null, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean }> }> };

export type GetAgentOrgEndpointCatalogQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type GetAgentOrgEndpointCatalogQuery = { __typename?: 'Query', agentOrgEndpointCatalog: { __typename?: 'DefinitionEndpointCatalog', from: Array<{ __typename?: 'DefinitionEndpoint', kind: string, address: string, memberName: string, definitionId: string, coordinatorAddress?: string | null, coordinatorMemberName?: string | null }>, to: Array<{ __typename?: 'DefinitionEndpoint', kind: string, address: string, memberName: string, definitionId: string, coordinatorAddress?: string | null, coordinatorMemberName?: string | null }> } };

export type GetAgentOrgReferencedAgentQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type GetAgentOrgReferencedAgentQuery = { __typename?: 'Query', agentDefinition?: { __typename?: 'AgentDefinition', id: string, name: string, description: string, ownershipScope: AgentDefinitionOwnershipScope, ownerOrgId?: string | null, ownerTeamId?: string | null, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null } | null };

export type GetAgentOrgReferencedTeamQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type GetAgentOrgReferencedTeamQuery = { __typename?: 'Query', agentTeamDefinition?: { __typename?: 'AgentTeamDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, revision?: string | null, ownershipScope: AgentTeamDefinitionOwnershipScope, ownerOrgId?: string | null, ownerOrgName?: string | null, coordinatorMemberName: string, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, handoffs: Array<{ __typename?: 'AgentTeamHandoff', from: string, to: string, rules: Array<string> }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, nodes: Array<{ __typename?: 'TeamMember', memberName: string, ref: string, refScope: AgentMemberRefScope }> } | null };

export type AgentRuntimesQueryVariables = Exact<{ [key: string]: never; }>;


export type AgentRuntimesQuery = { __typename?: 'Query', agentRuntimeSignInBrowserAvailable: boolean, agentRuntimeInstallMode: AgentRuntimeInstallMode, agentRuntimes: Array<{ __typename?: 'AgentRuntime', runtimeKind: string, installed: boolean, installedVersion?: string | null, accountsMode: string, signInRoute: AgentRuntimeSignInRoute, installInstructionsUrl: string, runningAgentCount: number, checkInProgress: boolean, checkedAt?: any | null, updates: { __typename?: 'AgentRuntimeUpdates', state: AgentRuntimeUpdateState, latestVersion?: string | null, channel?: string | null, newerChannel?: { __typename?: 'AgentRuntimeNewerChannel', channel: string, version: string, switchCommand?: string | null } | null }, skippedVersion?: { __typename?: 'AgentRuntimeSkippedVersion', version: string } | null, accounts: Array<{ __typename?: 'AgentRuntimeAccountEntry', id: string, own: boolean, active: boolean, state: AgentRuntimeAccountState, email?: string | null, organization?: string | null }>, key?: { __typename?: 'AgentRuntimeKey', label?: string | null, problem?: { __typename?: 'AgentRuntimeKeyProblem', problem: string, keyring: string, label?: string | null, vaultName?: string | null, vaultAddress?: string | null } | null } | null, operation?: { __typename?: 'AgentRuntimeOperationInfo', kind: AgentRuntimeOperationKind, accountId?: string | null, state: AgentRuntimeOperationState, outcome?: string | null, outcomeAccountId?: string | null, command?: string | null, step?: string | null, fromVersion?: string | null, toVersion?: string | null, error?: string | null } | null }> };

export type AgentRuntimeAccountsQueryVariables = Exact<{ [key: string]: never; }>;


export type AgentRuntimeAccountsQuery = { __typename?: 'Query', agentRuntimes: Array<{ __typename?: 'AgentRuntime', runtimeKind: string, installed: boolean, accountsMode: string, runningAgentCount: number, checkInProgress: boolean, checkedAt?: any | null, accountChangeInProgress: boolean, accounts: Array<{ __typename?: 'AgentRuntimeAccountEntry', id: string, active: boolean, state: AgentRuntimeAccountState, email?: string | null, organization?: string | null }>, operation?: { __typename?: 'AgentRuntimeOperationInfo', kind: AgentRuntimeOperationKind, state: AgentRuntimeOperationState, accountId?: string | null } | null }> };

export type AgentRuntimeAccountIdentitiesQueryVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
}>;


export type AgentRuntimeAccountIdentitiesQuery = { __typename?: 'Query', agentRuntimeAccountIdentities: Array<{ __typename?: 'AgentRuntimeAccountIdentity', identityId?: string | null, email?: string | null, organization?: string | null, active: boolean, signedOut: boolean }> };

export type GetAgentTeamDefinitionsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentTeamDefinitionsQuery = { __typename?: 'Query', agentTeamDefinitions: Array<{ __typename: 'AgentTeamDefinition', id: string, name: string, description: string, instructions: string, category?: string | null, avatarUrl?: string | null, userAvatarUrl?: string | null, coordinatorMemberName: string, revision?: string | null, ownershipScope: AgentTeamDefinitionOwnershipScope, ownerTeamId?: string | null, ownerTeamName?: string | null, ownerApplicationId?: string | null, ownerApplicationName?: string | null, ownerPackageId?: string | null, ownerLocalApplicationId?: string | null, personalSettings: Array<PersonalSetting>, personalSettingsBase?: PersonalSettingsBase | null, handoffs: Array<{ __typename?: 'AgentTeamHandoff', from: string, to: string, rules: Array<string> }>, defaultLaunchConfig?: { __typename?: 'DefaultLaunchConfig', llmModelIdentifier?: string | null, runtimeKind?: string | null, llmConfig?: any | null } | null, nodes: Array<{ __typename: 'TeamMember', memberName: string, ref: string, refScope: AgentMemberRefScope }>, loadIssues: Array<{ __typename?: 'DefinitionLoadIssueEntry', kind: DefinitionKind, definitionId: string, name?: string | null, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean }> }> };

export type GetAppDataMigrationsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAppDataMigrationsQuery = { __typename?: 'Query', getAppDataMigrations: Array<{ __typename?: 'AppDataMigrationRecordObject', migrationId: string, displayName: string, description: string, status: AppDataMigrationStatus, requiredOnStartup: boolean, recoveryAction: AppDataMigrationRecoveryAction, canRetry: boolean, attempts: number, startedAt?: any | null, completedAt?: any | null, summary?: string | null, errorMessage?: string | null, logPath?: string | null }> };

export type GetApplicationAgentActivityQueryVariables = Exact<{
  applicationId: Scalars['String']['input'];
}>;


export type GetApplicationAgentActivityQuery = { __typename?: 'Query', applicationAgentActivity: Array<{ __typename?: 'ApplicationAgentActivityRow', runId: string, runKind: ApplicationAgentActivityRunKind, name: string, request: string, status: ApplicationAgentActivityStatus, lastActivityAt: string }> };

export type ApplicationCatalogFieldsFragment = { __typename: 'Application', id: string, packageId: string, name: string, description?: string | null, iconAssetPath?: string | null };

export type ApplicationTechnicalDetailsFieldsFragment = { __typename: 'Application', localApplicationId: string, writable: boolean, bundleResources: Array<{ __typename?: 'ApplicationExecutionResource', kind: ApplicationExecutionResourceKind, localId: string, definitionId: string }> };

export type ApplicationDetailFieldsFragment = { __typename: 'Application', id: string, packageId: string, name: string, description?: string | null, iconAssetPath?: string | null, localApplicationId: string, writable: boolean, bundleResources: Array<{ __typename?: 'ApplicationExecutionResource', kind: ApplicationExecutionResourceKind, localId: string, definitionId: string }> };

export type UnavailableApplicationFieldsFragment = { __typename: 'UnavailableApplication', applicationId: string, packageId: string, name: string, installedVersion?: string | null, sourceKind: ApplicationPackageSourceKind, removable: boolean, listingId?: string | null, fileName?: string | null, refusal: ApplicationRefusal, detail?: string | null };

export type ListApplicationsQueryVariables = Exact<{ [key: string]: never; }>;


export type ListApplicationsQuery = { __typename?: 'Query', listApplications: Array<{ __typename: 'Application', id: string, packageId: string, name: string, description?: string | null, iconAssetPath?: string | null }>, listUnavailableApplications: Array<{ __typename: 'UnavailableApplication', applicationId: string, packageId: string, name: string, installedVersion?: string | null, sourceKind: ApplicationPackageSourceKind, removable: boolean, listingId?: string | null, fileName?: string | null, refusal: ApplicationRefusal, detail?: string | null }> };

export type GetApplicationByIdQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type GetApplicationByIdQuery = { __typename?: 'Query', application?: { __typename: 'Application', id: string, packageId: string, name: string, description?: string | null, iconAssetPath?: string | null, localApplicationId: string, writable: boolean, bundleResources: Array<{ __typename?: 'ApplicationExecutionResource', kind: ApplicationExecutionResourceKind, localId: string, definitionId: string }> } | null };

export type AvailableAgentRuntimesQueryVariables = Exact<{ [key: string]: never; }>;


export type AvailableAgentRuntimesQuery = { __typename?: 'Query', availableAgentRuntimes: any };

export type ListCollaborationRootHistoryQueryVariables = Exact<{ [key: string]: never; }>;


export type ListCollaborationRootHistoryQuery = { __typename?: 'Query', listCollaborationRootHistory: Array<{ __typename: 'AgentOrgRootHistoryObject', root_subject_kind: string, root_run_id: string, created_at: string, last_activity_at: string, archived_at?: string | null, is_active: boolean, summary: string, org: any } | { __typename: 'AgentTeamRootHistoryObject', root_subject_kind: string, root_run_id: string }> };

export type GetAgentOrgRootHistoryQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
}>;


export type GetAgentOrgRootHistoryQuery = { __typename?: 'Query', getAgentOrgRootHistory?: { __typename?: 'AgentOrgRootHistoryObject', root_subject_kind: string, root_run_id: string, created_at: string, last_activity_at: string, archived_at?: string | null, is_active: boolean, summary: string, org: any } | null };

export type GetCollaboratorMentionCandidatesQueryVariables = Exact<{
  rootSubjectKind: Scalars['String']['input'];
  rootRunId: Scalars['String']['input'];
  focusedAgentRunId?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetCollaboratorMentionCandidatesQuery = { __typename?: 'Query', collaboratorMentionCandidates: { __typename?: 'CollaboratorMentionCandidatesPayload', availability: string, candidates: Array<{ __typename?: 'CollaboratorMentionCandidateObject', kind: string, definitionId: string, name: string, description: string, memberCount?: number | null, coordinatorName?: string | null }> } };

export type GetAgentRunCollaborationQueryVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type GetAgentRunCollaborationQuery = { __typename?: 'Query', agentRunCollaboration?: any | null };

export type GetAgentDefinitionAvatarsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentDefinitionAvatarsQuery = { __typename?: 'Query', agentDefinitions: Array<{ __typename?: 'AgentDefinition', id: string, avatarUrl?: string | null }> };

export type GetAgentTeamDefinitionAvatarsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentTeamDefinitionAvatarsQuery = { __typename?: 'Query', agentTeamDefinitions: Array<{ __typename?: 'AgentTeamDefinition', id: string, avatarUrl?: string | null }> };

export type GetAgentOrgDefinitionAvatarsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAgentOrgDefinitionAvatarsQuery = { __typename?: 'Query', agentOrgDefinitions: Array<{ __typename?: 'AgentOrgDefinition', id: string, avatarUrl?: string | null }> };

export type GetDefinitionProblemsQueryVariables = Exact<{
  kind: DefinitionKind;
}>;


export type GetDefinitionProblemsQuery = { __typename?: 'Query', definitionProblems: Array<{ __typename?: 'DefinitionProblem', kind: DefinitionKind, definitionId: string, code: string, reason: string, definitionPath: string, packageRoot: string, usingLastGood: boolean, dependencyChain: Array<string> }> };

export type EmbeddingSettingsStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type EmbeddingSettingsStatusQuery = { __typename?: 'Query', embeddingModelsStatus: { __typename?: 'EmbeddingModelsStatus', activeModelId: string, defaultModelId: string, onDiskBytes: number, models: Array<{ __typename?: 'EmbeddingModelInfo', id: string, displayName: string, languages: Array<string>, downloadBytes: number, file: { __typename?: 'EmbeddingModelFile', state: EmbeddingModelFileStateKind, done?: number | null, total?: number | null, reason?: string | null }, activeDisplay?: { __typename?: 'EmbeddingActiveModelDisplay', state: EmbeddingActiveDisplayState, phase?: EmbeddingPreparingPhase | null, done?: number | null, total?: number | null, reason?: string | null } | null }> }, projectTaskIndexes: Array<{ __typename?: 'ProjectTaskIndex', projectId: string, name: string, state: ProjectTaskIndexState, done?: number | null, total?: number | null, changed?: number | null }> };

export type ExtensionItemFieldsFragment = { __typename?: 'ExtensionItemGql', id: string, name: string, description: string, translations?: any | null, platforms: Array<string>, provides?: string | null, networkKind?: string | null, state: string, catalogVersion?: string | null, notAvailableReason?: string | null, installedVersion?: string | null, enabled?: boolean | null, ready?: boolean | null, message?: string | null, messageTranslations?: any | null, turnOffWarning?: any | null, ownerRun: boolean, needsSetup: boolean, removeWarning?: any | null, starting: boolean, update?: string | null, failureMessage?: string | null, progress?: { __typename?: 'ExtensionProgressGql', message: string, percent?: number | null } | null, updateFailure?: { __typename?: 'ExtensionUpdateFailureGql', version: string, message: string } | null };

export type GetExtensionsQueryVariables = Exact<{
  refreshCatalog?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type GetExtensionsQuery = { __typename?: 'Query', extensions: { __typename?: 'ExtensionListGql', catalog: string, platform: string, extensions: Array<{ __typename?: 'ExtensionItemGql', id: string, name: string, description: string, translations?: any | null, platforms: Array<string>, provides?: string | null, networkKind?: string | null, state: string, catalogVersion?: string | null, notAvailableReason?: string | null, installedVersion?: string | null, enabled?: boolean | null, ready?: boolean | null, message?: string | null, messageTranslations?: any | null, turnOffWarning?: any | null, ownerRun: boolean, needsSetup: boolean, removeWarning?: any | null, starting: boolean, update?: string | null, failureMessage?: string | null, progress?: { __typename?: 'ExtensionProgressGql', message: string, percent?: number | null } | null, updateFailure?: { __typename?: 'ExtensionUpdateFailureGql', version: string, message: string } | null }> } };

export type GetExtensionLogQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type GetExtensionLogQuery = { __typename?: 'Query', extensionLog: Array<string> };

export type GetFileSharesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetFileSharesQuery = { __typename?: 'Query', fileShares: Array<{ __typename?: 'FileShare', computer?: string | null, name: string, path: string, state: string }> };

export type GetFileContentQueryVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  filePath: Scalars['String']['input'];
}>;


export type GetFileContentQuery = { __typename?: 'Query', fileContent: string };

export type SearchFilesQueryVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  query: Scalars['String']['input'];
}>;


export type SearchFilesQuery = { __typename?: 'Query', searchFiles: Array<string> };

export type GetFolderChildrenQueryVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  folderPath: Scalars['String']['input'];
}>;


export type GetFolderChildrenQuery = { __typename?: 'Query', folderChildren: string };

export type IntegrationFieldsFragment = { __typename?: 'IntegrationView', id: string, name: string, description: string, iconDataUrl?: string | null, state: IntegrationState, login?: string | null, connectedAt?: string | null, tokenHelp?: string | null, skillName: string, source: { __typename?: 'IntegrationSourceRef', sourceId: string, kind: IntegrationSourceKind, label: string }, tools: Array<{ __typename?: 'IntegrationTool', tool: string, found: boolean }> };

export type IntegrationSourceFieldsFragment = { __typename?: 'IntegrationSourceView', sourceId: string, kind: IntegrationSourceKind, label: string, location: string, skillCount: number, integrationIds: Array<string>, integrationNames: Array<string>, github?: { __typename?: 'IntegrationSourceGitHub', status: string, repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null } | null };

export type GetIntegrationsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetIntegrationsQuery = { __typename?: 'Query', integrations: Array<{ __typename?: 'IntegrationView', id: string, name: string, description: string, iconDataUrl?: string | null, state: IntegrationState, login?: string | null, connectedAt?: string | null, tokenHelp?: string | null, skillName: string, source: { __typename?: 'IntegrationSourceRef', sourceId: string, kind: IntegrationSourceKind, label: string }, tools: Array<{ __typename?: 'IntegrationTool', tool: string, found: boolean }> }> };

export type GetIntegrationSourcesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetIntegrationSourcesQuery = { __typename?: 'Query', integrationSources: Array<{ __typename?: 'IntegrationSourceView', sourceId: string, kind: IntegrationSourceKind, label: string, location: string, skillCount: number, integrationIds: Array<string>, integrationNames: Array<string>, github?: { __typename?: 'IntegrationSourceGitHub', status: string, repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null } | null }> };

export type GetProviderCredentialSettingsQueryVariables = Exact<{
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetProviderCredentialSettingsQuery = { __typename?: 'Query', providerCredentialSettings: Array<{ __typename?: 'ProviderCredentialSettingObject', apiKeyConfigured: boolean, provider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string } }> };

export type ProviderModelCatalogSnapshotFieldsFragment = { __typename?: 'ProviderModelCatalogSnapshotObject', runtimeKind: string, ownerProvider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string }, sources: Array<{ __typename?: 'ModelSourceStatusObject', state: string, modelCount: number, successfulUnitCount: number, failedUnitCount: number, safeMessage?: string | null }>, llmModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null, configSchema?: any | null, maxContextTokens?: number | null, activeContextTokens?: number | null, maxInputTokens?: number | null, maxOutputTokens?: number | null, metadataProvenance?: ModelMetadataProvenance | null, selectionPresentation?: { __typename?: 'ModelSelectionPresentation', recommended: boolean } | null }>, audioModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, imageModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, videoModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }> };

export type GetProviderModelCatalogSnapshotsQueryVariables = Exact<{
  runtimeKind?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetProviderModelCatalogSnapshotsQuery = { __typename?: 'Query', providerModelCatalogSnapshots: Array<{ __typename?: 'ProviderModelCatalogSnapshotObject', runtimeKind: string, ownerProvider: { __typename?: 'CatalogProviderObject', id: string, name: string, providerType: string, isCustom: boolean, baseUrl?: string | null, catalogMode: string }, sources: Array<{ __typename?: 'ModelSourceStatusObject', state: string, modelCount: number, successfulUnitCount: number, failedUnitCount: number, safeMessage?: string | null }>, llmModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null, configSchema?: any | null, maxContextTokens?: number | null, activeContextTokens?: number | null, maxInputTokens?: number | null, maxOutputTokens?: number | null, metadataProvenance?: ModelMetadataProvenance | null, selectionPresentation?: { __typename?: 'ModelSelectionPresentation', recommended: boolean } | null }>, audioModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, imageModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, description?: string | null, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }>, videoModels: Array<{ __typename?: 'ModelDetail', modelIdentifier: string, name: string, value: string, canonicalName: string, providerId: string, providerName: string, providerType: string, runtime: string, hostUrl?: string | null }> }> };

export type GetGeminiSetupConfigQueryVariables = Exact<{ [key: string]: never; }>;


export type GetGeminiSetupConfigQuery = { __typename?: 'Query', getGeminiSetupConfig: { __typename?: 'GeminiSetupStateObject', activeMode?: GeminiSetupMode | null, aiStudioConfigured?: boolean | null, vertexExpressConfigured?: boolean | null, vertexProject?: { __typename?: 'GeminiVertexProjectObject', project: string, location: string } | null } };

export type GetMcpServersQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMcpServersQuery = { __typename?: 'Query', mcpServers: Array<{ __typename: 'StdioMcpServerConfig', serverId: string, transportType: McpTransportTypeEnum, enabled: boolean, toolNamePrefix?: string | null, command: string, args?: Array<string> | null, cwd?: string | null, env: Array<{ __typename?: 'McpConfigEntry', name: string, value?: string | null, state: McpSecretState }> } | { __typename: 'StreamableHttpMcpServerConfig', serverId: string, transportType: McpTransportTypeEnum, enabled: boolean, toolNamePrefix?: string | null, url: string, tokenState?: McpSecretState | null, headers: Array<{ __typename?: 'McpConfigEntry', name: string, value?: string | null, state: McpSecretState }> }> };

export type PreviewMcpServerToolsQueryVariables = Exact<{
  input: McpServerInput;
}>;


export type PreviewMcpServerToolsQuery = { __typename?: 'Query', previewMcpServerTools: Array<{ __typename: 'ToolDefinitionDetail', name: string, description: string }> };

export type GetMcpSecretSuggestionRuleQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMcpSecretSuggestionRuleQuery = { __typename?: 'Query', mcpSecretSuggestionRule: { __typename: 'McpSecretSuggestionRule', nameKeywords: Array<string>, valuePrefixes: Array<string>, alwaysSecretFields: Array<string> } };

export type GetMcpSecretMoveCandidatesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMcpSecretMoveCandidatesQuery = { __typename?: 'Query', mcpSecretMoveCandidates: Array<{ __typename: 'McpSecretMoveCandidate', serverId: string, field: string, matchedBy: McpSecretMatch }> };

export type ListMemoryExplorerSourcesQueryVariables = Exact<{ [key: string]: never; }>;


export type ListMemoryExplorerSourcesQuery = { __typename?: 'Query', listMemoryExplorerSources: Array<{ __typename?: 'MemoryExplorerSourceOption', key: string, type: MemoryExplorerSourceType, label: string, memorySyncSourceId?: string | null, displayName?: string | null, readOnly: boolean, lastImportedAt?: string | null, lastSyncStatus?: string | null }> };

export type ListAgentsWithMemoryQueryVariables = Exact<{
  source?: InputMaybe<MemoryExplorerSourceInput>;
  search?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListAgentsWithMemoryQuery = { __typename?: 'Query', listAgentsWithMemory: { __typename?: 'AgentWithMemoryPage', total: number, page: number, pageSize: number, totalPages: number, entries: Array<{ __typename?: 'AgentWithMemorySummary', attribution: AgentMemoryAttribution, agentDefinitionId?: string | null, displayName: string, stableId: string, runCount: number, latestMemoryAt?: string | null }> } };

export type ListAgentEpisodesQueryVariables = Exact<{
  selector: AgentWithMemorySelectorInput;
  source?: InputMaybe<MemoryExplorerSourceInput>;
  search?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListAgentEpisodesQuery = { __typename?: 'Query', listAgentEpisodes: { __typename?: 'AgentEpisodePage', total: number, page: number, pageSize: number, totalPages: number, entries: Array<{ __typename?: 'AgentEpisode', runId: string, summary?: string | null, taskTitle?: string | null, workspaceRootPath?: string | null, lastActivityAt?: string | null, subject: { __typename?: 'MemoryRunSubject', kind: string, runId?: string | null, agentDefinitionId?: string | null, teamRunId?: string | null, orgRunId?: string | null, agentRunId?: string | null, runKey?: string | null }, place?: { __typename?: 'AgentEpisodePlace', kind: string, name?: string | null } | null, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean } }> } };

export type ListMemoryGroupMembersQueryVariables = Exact<{
  kind: MemoryGroupKind;
  definitionId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
}>;


export type ListMemoryGroupMembersQuery = { __typename?: 'Query', listMemoryGroupMembers: Array<{ __typename?: 'MemoryGroupMember', kind: MemoryGroupMemberKind, id: string, name: string, shared: boolean, memberCount?: number | null }> };

export type ListAgentTeamsWithMemoryQueryVariables = Exact<{
  source?: InputMaybe<MemoryExplorerSourceInput>;
  search?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListAgentTeamsWithMemoryQuery = { __typename?: 'Query', listAgentTeamsWithMemory: { __typename?: 'AgentTeamWithMemoryPage', total: number, page: number, pageSize: number, totalPages: number, entries: Array<{ __typename?: 'AgentTeamWithMemorySummary', teamDefinitionId: string, teamDefinitionName: string, teamRunCount: number, memberMemoryCount: number, memberCount?: number | null, latestMemoryAt?: string | null, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean } }> } };

export type ListAgentTeamRunsWithMemoryQueryVariables = Exact<{
  teamDefinitionId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
  search?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListAgentTeamRunsWithMemoryQuery = { __typename?: 'Query', listAgentTeamRunsWithMemory: { __typename?: 'AgentTeamRunMemoryPage', total: number, page: number, pageSize: number, totalPages: number, entries: Array<{ __typename?: 'AgentTeamRunMemorySummary', teamRunId: string, teamDefinitionId: string, teamDefinitionName: string, summary?: string | null, workspaceRootPath?: string | null, createdAt?: string | null, lastUpdatedAt?: string | null, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean }, memberTargets: Array<{ __typename?: 'CollaborationMemberMemoryTargetSummary', memberAddress: string, displayName: string, agentRunId: string, agentDefinitionId?: string | null, executionKind: CollaborationMemberExecutionKind, startedAt?: string | null, lastUpdatedAt?: string | null, groupPath: Array<{ __typename?: 'CollaborationMemoryGroup', teamRunId: string, address: string, displayName: string, kind: CollaborationMemoryGroupKind, startedAt?: string | null }>, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean } }> }> } };

export type ListAgentOrgsWithMemoryQueryVariables = Exact<{
  source?: InputMaybe<MemoryExplorerSourceInput>;
  search?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListAgentOrgsWithMemoryQuery = { __typename?: 'Query', listAgentOrgsWithMemory: { __typename?: 'AgentOrgWithMemoryPage', total: number, page: number, pageSize: number, totalPages: number, entries: Array<{ __typename?: 'AgentOrgWithMemorySummary', orgDefinitionId: string, orgDefinitionName: string, orgRunCount: number, memberMemoryCount: number, memberCount?: number | null, latestMemoryAt?: string | null, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean } }> } };

export type ListAgentOrgRunsWithMemoryQueryVariables = Exact<{
  orgDefinitionId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
  search?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListAgentOrgRunsWithMemoryQuery = { __typename?: 'Query', listAgentOrgRunsWithMemory: { __typename?: 'AgentOrgRunMemoryPage', total: number, page: number, pageSize: number, totalPages: number, entries: Array<{ __typename?: 'AgentOrgRunMemorySummary', orgRunId: string, orgDefinitionId: string, orgDefinitionName: string, summary?: string | null, workspaceRootPath?: string | null, createdAt?: string | null, lastUpdatedAt?: string | null, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean }, memberTargets: Array<{ __typename?: 'CollaborationMemberMemoryTargetSummary', memberAddress: string, displayName: string, agentRunId: string, agentDefinitionId?: string | null, executionKind: CollaborationMemberExecutionKind, startedAt?: string | null, lastUpdatedAt?: string | null, groupPath: Array<{ __typename?: 'CollaborationMemoryGroup', teamRunId: string, address: string, displayName: string, kind: CollaborationMemoryGroupKind, startedAt?: string | null }>, memory: { __typename?: 'MemoryAvailabilitySummary', latestMemoryAt?: string | null, hasWorkJournal: boolean, hasRawTraces: boolean, hasRawArchive: boolean } }> }> } };

export type GetMemorySyncStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMemorySyncStatusQuery = { __typename?: 'Query', getMemorySyncStatus: { __typename?: 'MemorySyncStatusGql', oneTimePlaintextToken?: string | null, hub: { __typename?: 'MemorySyncHubConfigGql', enabled: boolean, advertisedHubBaseUrl?: string | null, updatedAt?: string | null }, source: { __typename?: 'MemorySyncSourceConfigGql', enabled: boolean, memorySyncSourceId?: string | null, displayName?: string | null, hubBaseUrl?: string | null, hubTokenConfigured: boolean, hubTokenPreview?: string | null, backgroundEnabled: boolean, intervalMs: number, batchSize: number, updatedAt?: string | null }, connectionInfo: { __typename?: 'MemoryHubConnectionInfoGql', hubEnabled: boolean, advertisedHubBaseUrl?: string | null, ingestEndpointUrl?: string | null, healthEndpointUrl?: string | null, secureTransportWarning?: string | null, credentials: Array<{ __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string }> }, sourceState?: { __typename?: 'MemorySyncSourceStateGql', jobState: string, lastSuccessfulSyncAt?: string | null, lastError?: string | null, trackedFileCount: number, fileFailureCount: number, fileFailures: Array<{ __typename?: 'MemorySyncFileFailureGql', kind: string, relativePath: string, size: number, reason: string, attempts: number, lastFailedAt: string, nextAttemptAt: string }> } | null, imports: Array<{ __typename?: 'MemoryImportSummaryGql', memorySyncSourceId: string, displayName?: string | null, lastKnownEndpoint?: string | null, firstImportedAt?: string | null, lastImportedAt?: string | null, lastSyncStatus?: string | null, lastError?: string | null, fileCount: number, totalBytes: number, lastCommittedBatchId?: string | null, lastCommittedAt?: string | null }> } };

export type ListMemoryHubUrlCandidatesQueryVariables = Exact<{
  currentNodeBaseUrl?: InputMaybe<Scalars['String']['input']>;
  manualBaseUrl?: InputMaybe<Scalars['String']['input']>;
}>;


export type ListMemoryHubUrlCandidatesQuery = { __typename?: 'Query', listMemoryHubUrlCandidates: Array<{ __typename?: 'ServerAddressCandidateGql', id: string, kind: string, label: string, baseUrl: string, source: string }> };

export type GetMemoryHubConnectionInfoQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMemoryHubConnectionInfoQuery = { __typename?: 'Query', getMemoryHubConnectionInfo: { __typename?: 'MemoryHubConnectionInfoGql', hubEnabled: boolean, advertisedHubBaseUrl?: string | null, ingestEndpointUrl?: string | null, healthEndpointUrl?: string | null, secureTransportWarning?: string | null, credentials: Array<{ __typename?: 'MemoryHubCredentialSummaryGql', credentialId: string, label?: string | null, boundMemorySyncSourceId?: string | null, createdAt: string, lastUsedAt?: string | null, revokedAt?: string | null, status: string }> } };

export type GetAgentRunMemoryViewQueryVariables = Exact<{
  runId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
  includeRawTraces?: InputMaybe<Scalars['Boolean']['input']>;
  includeRawTraceFiles?: InputMaybe<Scalars['Boolean']['input']>;
  includeArchive?: InputMaybe<Scalars['Boolean']['input']>;
  rawTraceLimit?: InputMaybe<Scalars['Int']['input']>;
  rawTraceFileName?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetAgentRunMemoryViewQuery = { __typename?: 'Query', getAgentRunMemoryView: { __typename?: 'AgentMemoryView', runId: string, selectedRawTraceFileName?: string | null, rawTraceFiles?: Array<{ __typename?: 'RawTraceFileSummary', fileName: string, kind: string, recordCount: number, segmentIndex?: number | null, firstTimestamp?: number | null, lastTimestamp?: number | null }> | null, rawTraces?: Array<{ __typename?: 'MemoryTraceEvent', scope: string, id?: string | null, traceType: string, sourceEvent?: string | null, content?: string | null, toolName?: string | null, toolCallId?: string | null, toolArgs?: any | null, toolResult?: any | null, toolError?: string | null, media?: any | null, turnId?: string | null, seq?: number | null, ts: number, fileAttachments?: Array<{ __typename?: 'MemoryFileAttachment', uri: string, fileType: string, fileName?: string | null }> | null }> | null } };

export type GetTeamMemberRunMemoryViewQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
  agentRunId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
  includeRawTraces?: InputMaybe<Scalars['Boolean']['input']>;
  includeRawTraceFiles?: InputMaybe<Scalars['Boolean']['input']>;
  includeArchive?: InputMaybe<Scalars['Boolean']['input']>;
  rawTraceLimit?: InputMaybe<Scalars['Int']['input']>;
  rawTraceFileName?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetTeamMemberRunMemoryViewQuery = { __typename?: 'Query', getTeamMemberRunMemoryView: { __typename?: 'AgentMemoryView', runId: string, selectedRawTraceFileName?: string | null, rawTraceFiles?: Array<{ __typename?: 'RawTraceFileSummary', fileName: string, kind: string, recordCount: number, segmentIndex?: number | null, firstTimestamp?: number | null, lastTimestamp?: number | null }> | null, rawTraces?: Array<{ __typename?: 'MemoryTraceEvent', scope: string, id?: string | null, traceType: string, sourceEvent?: string | null, content?: string | null, toolName?: string | null, toolCallId?: string | null, toolArgs?: any | null, toolResult?: any | null, toolError?: string | null, media?: any | null, turnId?: string | null, seq?: number | null, ts: number, fileAttachments?: Array<{ __typename?: 'MemoryFileAttachment', uri: string, fileType: string, fileName?: string | null }> | null }> | null } };

export type GetAgentOrgMemberRunMemoryViewQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
  agentRunId: Scalars['String']['input'];
  source?: InputMaybe<MemoryExplorerSourceInput>;
  includeRawTraces?: InputMaybe<Scalars['Boolean']['input']>;
  includeRawTraceFiles?: InputMaybe<Scalars['Boolean']['input']>;
  includeArchive?: InputMaybe<Scalars['Boolean']['input']>;
  rawTraceLimit?: InputMaybe<Scalars['Int']['input']>;
  rawTraceFileName?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetAgentOrgMemberRunMemoryViewQuery = { __typename?: 'Query', getAgentOrgMemberRunMemoryView: { __typename?: 'AgentMemoryView', runId: string, selectedRawTraceFileName?: string | null, rawTraceFiles?: Array<{ __typename?: 'RawTraceFileSummary', fileName: string, kind: string, recordCount: number, segmentIndex?: number | null, firstTimestamp?: number | null, lastTimestamp?: number | null }> | null, rawTraces?: Array<{ __typename?: 'MemoryTraceEvent', scope: string, id?: string | null, traceType: string, sourceEvent?: string | null, content?: string | null, toolName?: string | null, toolCallId?: string | null, toolArgs?: any | null, toolResult?: any | null, toolError?: string | null, media?: any | null, turnId?: string | null, seq?: number | null, ts: number, fileAttachments?: Array<{ __typename?: 'MemoryFileAttachment', uri: string, fileType: string, fileName?: string | null }> | null }> | null } };

export type ModelRoutingStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type ModelRoutingStatusQuery = { __typename?: 'Query', modelRoutingStatus: any };

export type ModelRoutingRequestsQueryVariables = Exact<{
  limit: Scalars['Int']['input'];
  before?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Scalars['String']['input']>;
  outcome?: InputMaybe<Scalars['String']['input']>;
}>;


export type ModelRoutingRequestsQuery = { __typename?: 'Query', modelRoutingRequests: any };

export type PendingRemoteStartsQueryVariables = Exact<{
  agentRunId: Scalars['String']['input'];
}>;


export type PendingRemoteStartsQuery = { __typename?: 'Query', pendingRemoteStarts: Array<{ __typename?: 'PendingRemoteStart', id: string, at: string, node: string, address: string, target: string, status: PendingRemoteStartStatus, startedRunId?: string | null, lastError?: string | null, noticeUndelivered?: string | null, needsLaunch: Array<{ __typename?: 'RemoteLaunchNeed', address: string, name: string, why: string, detail: string, suggestion?: { __typename?: 'RemoteLaunchSuggestion', runtimeKind: string, llmModelIdentifier: string, llmConfig?: any | null, proposedBy: string, reason?: string | null } | null }> }> };

export type RemoteLaunchOptionsQueryVariables = Exact<{
  pendingId: Scalars['String']['input'];
  runtime?: InputMaybe<Scalars['String']['input']>;
}>;


export type RemoteLaunchOptionsQuery = { __typename?: 'Query', remoteLaunchOptions: { __typename?: 'RemoteLaunchOptions', report?: any | null, error?: string | null } };

export type GetPersonProfileQueryVariables = Exact<{ [key: string]: never; }>;


export type GetPersonProfileQuery = { __typename?: 'Query', personProfile: { __typename?: 'PersonProfile', avatarUrl?: string | null } };

export type GetPrivateNetworkOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type GetPrivateNetworkOverviewQuery = { __typename?: 'Query', privateNetwork: { __typename?: 'PrivateNetworkGql', state: string, message: string, range?: string | null, server?: { __typename?: 'PrivateNetworkServerGql', name: string, here: boolean, port: number, devices: Array<string> } | null, machine?: { __typename?: 'PrivateNetworkThisMachineGql', name: string, ip: string, id: string, account?: string | null } | null, machines: Array<{ __typename?: 'PrivateNetworkMachineGql', name: string, ip: string, id: string, account?: string | null, sharedBy?: string | null, online: boolean }>, possiblyBlocked: Array<{ __typename?: 'PossiblyBlockedNodeGql', nodeId: string, name: string }> } };

export type GetPrivateNetworkMachinesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetPrivateNetworkMachinesQuery = { __typename?: 'Query', privateNetwork: { __typename?: 'PrivateNetworkGql', state: string, machine?: { __typename?: 'PrivateNetworkThisMachineGql', id: string } | null, machines: Array<{ __typename?: 'PrivateNetworkMachineGql', id: string }> } };

export type GetNodeVisibilityQueryVariables = Exact<{ [key: string]: never; }>;


export type GetNodeVisibilityQuery = { __typename?: 'Query', nodeVisibility: { __typename?: 'NodeVisibilityGql', privateNetwork: boolean, localNetwork: boolean } };

export type GetFoundOnPrivateNetworkQueryVariables = Exact<{ [key: string]: never; }>;


export type GetFoundOnPrivateNetworkQuery = { __typename?: 'Query', foundOnPrivateNetwork: { __typename?: 'FoundOnPrivateNetworkListGql', state: string, message: string, nodes: Array<{ __typename?: 'FoundOnPrivateNetworkGql', nodeId: string, name: string, address: string, mine: boolean, provider: string, machine?: { __typename?: 'FoundMachineGql', id: string, name: string, account?: string | null, sharedBy?: string | null } | null }> } };

export type GetFoundOnLocalNetworkQueryVariables = Exact<{ [key: string]: never; }>;


export type GetFoundOnLocalNetworkQuery = { __typename?: 'Query', foundOnLocalNetwork: Array<{ __typename?: 'FoundOnLocalNetworkGql', nodeId: string, name: string, address: string }> };

export type GetPairRequestsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetPairRequestsQuery = { __typename?: 'Query', pendingPairRequests: Array<{ __typename?: 'PendingPairRequestGql', id: string, nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, receivedAt: string }>, outstandingPairRequests: Array<{ __typename?: 'OutstandingPairRequestGql', requestId: string, address: string, state: string, createdAt: string }> };

export type PrivateNetworkVpnFieldsFragment = { __typename?: 'PrivateNetworkVpnGql', state: string, vpns: Array<{ __typename?: 'HostVpnGql', address: string, range?: string | null, interface: string }>, inUse?: { __typename?: 'VpnInUseGql', address: string, range?: string | null } | null, previous?: { __typename?: 'VpnChoiceGql', range?: string | null, address?: string | null } | null };

export type GetPrivateNetworkVpnQueryVariables = Exact<{ [key: string]: never; }>;


export type GetPrivateNetworkVpnQuery = { __typename?: 'Query', privateNetwork: { __typename?: 'PrivateNetworkGql', vpn: { __typename?: 'PrivateNetworkVpnGql', state: string, vpns: Array<{ __typename?: 'HostVpnGql', address: string, range?: string | null, interface: string }>, inUse?: { __typename?: 'VpnInUseGql', address: string, range?: string | null } | null, previous?: { __typename?: 'VpnChoiceGql', range?: string | null, address?: string | null } | null } } };

export type GetVpnFoundNodesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetVpnFoundNodesQuery = { __typename?: 'Query', foundOnPrivateNetwork: { __typename?: 'FoundOnPrivateNetworkListGql', state: string, message: string, nodes: Array<{ __typename?: 'FoundOnPrivateNetworkGql', nodeId: string, name: string, address: string, provider: string }> } };

export type ProjectFieldsFragment = { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> };

export type GetProjectsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetProjectsQuery = { __typename?: 'Query', projects: Array<{ __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> }> };

export type GetProjectQueryVariables = Exact<{
  projectId: Scalars['String']['input'];
}>;


export type GetProjectQuery = { __typename?: 'Query', project?: { __typename?: 'Project', projectId: string, name: string, description: string, createdAt: string, updatedAt: string, taskCount: number, openTaskCount: number, workspaces: Array<{ __typename?: 'ProjectWorkspace', workspaceRootPath: string, displayName: string, description: string, availability: ProjectWorkspaceAvailability }> } | null };

export type GetProjectRunHistoryQueryVariables = Exact<{
  projectId: Scalars['String']['input'];
  limitPerAgent?: InputMaybe<Scalars['Int']['input']>;
}>;


export type GetProjectRunHistoryQuery = { __typename?: 'Query', projectRunHistory: { __typename?: 'ProjectRunHistoryObject', projectId: string, agentDefinitions: Array<{ __typename?: 'RunHistoryAgentGroupObject', agentDefinitionId: string, agentName: string, runs: Array<{ __typename?: 'RunHistoryItemObject', runId: string, summary: string, createdAt: string, archivedAt?: string | null, terminatedAt?: string | null, status: string, lastTurnFailed: boolean, isActive: boolean, shouldConnectStream: boolean, statusSource: string, hasCollaboration: boolean }> }>, teamDefinitions: Array<{ __typename?: 'WorkspaceHistoryTeamDefinitionObject', teamDefinitionId: string, teamDefinitionName: string, runs: Array<{ __typename?: 'WorkspaceHistoryTeamRunItemObject', teamRunId: string, teamDefinitionId: string, teamDefinitionName: string, coordinatorAddress: string, workspaceRootPath?: string | null, summary: string, createdAt: string, archivedAt?: string | null, terminatedAt?: string | null, isActive: boolean, rootTeam: any, members: Array<{ __typename?: 'WorkspaceHistoryTeamRunMemberObject', memberAddress: string, displayName: string, agentRunId: string, status: string, lastTurnFailed: boolean, runtimeKind: string, workspaceRootPath?: string | null }> }> }> } };

export type TaskRootFieldsFragment = { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null };

export type ProjectTaskFieldsFragment = { __typename?: 'ProjectTask', taskId: string, projectId: string, title: string, description: string, status: ProjectTaskStatus, createdAt: string, updatedAt: string, taskKey: string, dependsOnTaskIds: Array<string>, partOfTaskId?: string | null, contextFiles: Array<{ __typename?: 'ProjectTaskContextFile', storedFilename: string, displayName: string, mimeType: string, sizeBytes: number, locator: string }>, root?: { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null } | null, comments: Array<{ __typename?: 'ProjectTaskComment', id: number, createdAt: string, text: string }> };

export type GetProjectTasksQueryVariables = Exact<{
  projectId: Scalars['String']['input'];
}>;


export type GetProjectTasksQuery = { __typename?: 'Query', projectTasks: Array<{ __typename?: 'ProjectTask', taskId: string, projectId: string, title: string, description: string, status: ProjectTaskStatus, createdAt: string, updatedAt: string, taskKey: string, dependsOnTaskIds: Array<string>, partOfTaskId?: string | null, contextFiles: Array<{ __typename?: 'ProjectTaskContextFile', storedFilename: string, displayName: string, mimeType: string, sizeBytes: number, locator: string }>, root?: { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null } | null, comments: Array<{ __typename?: 'ProjectTaskComment', id: number, createdAt: string, text: string }> }> };

export type GetTaskWorkerTasksQueryVariables = Exact<{
  agentRunIds: Array<Scalars['String']['input']> | Scalars['String']['input'];
  teamRunIds: Array<Scalars['String']['input']> | Scalars['String']['input'];
}>;


export type GetTaskWorkerTasksQuery = { __typename?: 'Query', taskWorkerTasks: Array<{ __typename?: 'TaskWorkerTask', workerKind: string, workerRunId: string, task?: { __typename?: 'TaskWorkerTaskView', taskId: string, projectId?: string | null, title?: string | null, description: string, status: ProjectTaskStatus } | null }> };

export type GetTasksWithoutProjectQueryVariables = Exact<{ [key: string]: never; }>;


export type GetTasksWithoutProjectQuery = { __typename?: 'Query', tasksWithoutProject: Array<{ __typename?: 'TaskWithoutProject', taskId: string, description: string, status: ProjectTaskStatus, referenceFiles: Array<string>, createdAt: string, updatedAt: string, root?: { __typename?: 'TaskRoot', kind: string, recipientAddress?: string | null, displayName?: string | null, ingressAgentRunId: string, teamRunId?: string | null, start: string, closed: boolean, status: string, lastTurnFailed: boolean, delegatingRun: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string }, topRun?: { __typename?: 'TaskRootDelegatingRun', kind: string, runId: string } | null, openTarget?: { __typename?: 'TaskRootOpenTarget', runKind: string, runId: string, agentRunId: string, nodeId?: string | null } | null, startError?: { __typename?: 'TaskRootStartError', code: string, message: string } | null } | null }> };

export type SearchProjectTasksQueryVariables = Exact<{
  projectId: Scalars['String']['input'];
  query: Scalars['String']['input'];
}>;


export type SearchProjectTasksQuery = { __typename?: 'Query', searchProjectTasks: { __typename?: 'ProjectTaskSearchResult', matches: Array<{ __typename?: 'ProjectTaskSearchMatch', taskId: string, match: ProjectTaskMatchKind }>, meaningSearch: { __typename?: 'MeaningSearchStatus', state: MeaningSearchState, phase?: MeaningSearchPhase | null, done?: number | null, total?: number | null, reason?: string | null } } };

export type PeerNodeFieldsFragment = { __typename?: 'PeerNodeGql', nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, provider?: string | null, relation?: string | null, computer: boolean, addedAt: string, paired: boolean };

export type GetRemoteCollaborationSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetRemoteCollaborationSettingsQuery = { __typename?: 'Query', peerNodes: Array<{ __typename?: 'PeerNodeGql', nodeId: string, name: string, address: string, machine?: string | null, account?: string | null, provider?: string | null, relation?: string | null, computer: boolean, addedAt: string, paired: boolean }> };

export type GetPeerNodeOfferQueryVariables = Exact<{
  nodeId: Scalars['String']['input'];
}>;


export type GetPeerNodeOfferQuery = { __typename?: 'Query', peerNodeOffer: { __typename?: 'PeerNodeOfferGql', refusalCode?: string | null, unreachableReason?: string | null, entries?: Array<{ __typename?: 'PeerNodeOfferEntryGql', name: string, kind: string, description?: string | null }> | null } };

export type GetPeerNodeAvailabilityQueryVariables = Exact<{
  nodeId: Scalars['String']['input'];
}>;


export type GetPeerNodeAvailabilityQuery = { __typename?: 'Query', peerNodeAvailability: { __typename?: 'PeerNodeAvailabilityGql', available: boolean, refusalCode?: string | null, unreachableReason?: string | null } };

export type ListWorkspaceRunHistoryQueryVariables = Exact<{
  limitPerAgent?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ListWorkspaceRunHistoryQuery = { __typename?: 'Query', listWorkspaceRunHistory: Array<{ __typename?: 'WorkspaceRunHistoryGroupObject', workspaceRootPath: string, workspaceName: string, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null, agentDefinitions: Array<{ __typename?: 'RunHistoryAgentGroupObject', agentDefinitionId: string, agentName: string, runs: Array<{ __typename?: 'RunHistoryItemObject', runId: string, displayName?: string | null, summary: string, createdAt: string, lastActivityAt: string, archivedAt?: string | null, terminatedAt?: string | null, status: string, lastTurnFailed: boolean, isActive: boolean, shouldConnectStream: boolean, statusSource: string, hasCollaboration: boolean, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null }> }>, teamDefinitions: Array<{ __typename?: 'WorkspaceHistoryTeamDefinitionObject', teamDefinitionId: string, teamDefinitionName: string, runs: Array<{ __typename?: 'WorkspaceHistoryTeamRunItemObject', teamRunId: string, displayName?: string | null, teamDefinitionId: string, teamDefinitionName: string, coordinatorAddress: string, workspaceRootPath?: string | null, summary: string, createdAt: string, lastActivityAt: string, archivedAt?: string | null, terminatedAt?: string | null, isActive: boolean, rootTeam: any, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null, members: Array<{ __typename?: 'WorkspaceHistoryTeamRunMemberObject', memberAddress: string, displayName: string, agentRunId: string, status: string, lastTurnFailed: boolean, runtimeKind: string, workspaceRootPath?: string | null }> }> }> }> };

export type GetWorkspaceRunHistoryQueryVariables = Exact<{
  workspaceId: Scalars['String']['input'];
  limitPerAgent?: InputMaybe<Scalars['Int']['input']>;
}>;


export type GetWorkspaceRunHistoryQuery = { __typename?: 'Query', workspaceRunHistory: { __typename?: 'WorkspaceRunHistoryGroupObject', workspaceRootPath: string, workspaceName: string, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null, agentDefinitions: Array<{ __typename?: 'RunHistoryAgentGroupObject', agentDefinitionId: string, agentName: string, runs: Array<{ __typename?: 'RunHistoryItemObject', runId: string, displayName?: string | null, summary: string, createdAt: string, lastActivityAt: string, archivedAt?: string | null, terminatedAt?: string | null, status: string, lastTurnFailed: boolean, isActive: boolean, shouldConnectStream: boolean, statusSource: string, hasCollaboration: boolean, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null }> }>, teamDefinitions: Array<{ __typename?: 'WorkspaceHistoryTeamDefinitionObject', teamDefinitionId: string, teamDefinitionName: string, runs: Array<{ __typename?: 'WorkspaceHistoryTeamRunItemObject', teamRunId: string, displayName?: string | null, teamDefinitionId: string, teamDefinitionName: string, coordinatorAddress: string, workspaceRootPath?: string | null, summary: string, createdAt: string, lastActivityAt: string, archivedAt?: string | null, terminatedAt?: string | null, isActive: boolean, rootTeam: any, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null, members: Array<{ __typename?: 'WorkspaceHistoryTeamRunMemberObject', memberAddress: string, displayName: string, agentRunId: string, status: string, lastTurnFailed: boolean, runtimeKind: string, workspaceRootPath?: string | null }> }> }> } };

export type GetRunFileChangesQueryVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type GetRunFileChangesQuery = { __typename?: 'Query', getRunFileChanges: Array<{ __typename?: 'RunFileChangeEntryObject', id: string, runId: string, path: string, type: string, status: string, sourceTool: string, sourceInvocationId?: string | null, content?: string | null, createdAt: string, updatedAt: string }> };

export type GetTeamMemberFileChangesQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
  agentRunId: Scalars['String']['input'];
}>;


export type GetTeamMemberFileChangesQuery = { __typename?: 'Query', getTeamMemberFileChanges: Array<{ __typename?: 'RunFileChangeEntryObject', id: string, runId: string, path: string, type: string, status: string, sourceTool: string, sourceInvocationId?: string | null, content?: string | null, createdAt: string, updatedAt: string }> };

export type GetAgentOrgMemberFileChangesQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
  memberAddress: Scalars['String']['input'];
  agentRunId: Scalars['String']['input'];
}>;


export type GetAgentOrgMemberFileChangesQuery = { __typename?: 'Query', getAgentOrgMemberFileChanges: Array<{ __typename?: 'RunFileChangeEntryObject', id: string, runId: string, path: string, type: string, status: string, sourceTool: string, sourceInvocationId?: string | null, content?: string | null, createdAt: string, updatedAt: string }> };

export type GetTeamRunResumeConfigQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type GetTeamRunResumeConfigQuery = { __typename?: 'Query', getTeamRunResumeConfig: { __typename?: 'TeamRunResumeConfigPayload', teamRunId: string, displayName?: string | null, isActive: boolean, executionTree: any, liveSequenceId?: string | null, baseChangeSequence: number, lastMessageChangeSequence?: number | null, modelConfigEditability: { __typename?: 'RunModelConfigEditabilityObject', editable: boolean, reason?: string | null }, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null } };

export type GetTeamRunExecutionCheckpointQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type GetTeamRunExecutionCheckpointQuery = { __typename?: 'Query', getTeamRunExecutionCheckpoint: { __typename?: 'TeamRunExecutionCheckpointPayload', rootTeamRunId: string, changeSequence: number, hasOpenExecutionWork: boolean } };

export type GetAgentOrgExecutionCheckpointQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
}>;


export type GetAgentOrgExecutionCheckpointQuery = { __typename?: 'Query', getAgentOrgExecutionCheckpoint: { __typename?: 'AgentOrgExecutionCheckpointPayload', orgRunId: string, changeSequence: number, hasOpenExecutionWork: boolean } };

export type GetAgentRunResumeConfigQueryVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type GetAgentRunResumeConfigQuery = { __typename?: 'Query', getAgentRunResumeConfig: { __typename?: 'RunResumeConfigPayload', runId: string, displayName?: string | null, isActive: boolean, metadataConfig: { __typename?: 'RunMetadataConfigObject', agentDefinitionId: string, workspaceRootPath: string, llmModelIdentifier: string, llmConfig?: any | null, autoExecuteTools: boolean, runtimeKind: string, runtimeReference: { __typename?: 'RunRuntimeReferenceObject', runtimeKind: string, sessionId?: string | null, threadId?: string | null, metadata?: any | null } }, modelConfigEditability: { __typename?: 'RunModelConfigEditabilityObject', editable: boolean, reason?: string | null }, application?: { __typename?: 'RunOwnerApplication', applicationId: string, name: string } | null } };

export type GetAgentOrgRunInspectionQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
}>;


export type GetAgentOrgRunInspectionQuery = { __typename?: 'Query', getAgentOrgRunInspection: any };

export type AgentRunHistoryPageQueryVariables = Exact<{
  agentRunId: Scalars['String']['input'];
  root?: InputMaybe<AgentRunHistoryRoot>;
  before?: InputMaybe<Scalars['String']['input']>;
  beforeTurnId?: InputMaybe<Scalars['String']['input']>;
}>;


export type AgentRunHistoryPageQuery = { __typename?: 'Query', agentRunHistoryPage: { __typename?: 'AgentRunHistoryPage', frames: Array<any>, earlier?: string | null } };

export type RunModelOptionsFieldsFragment = { __typename?: 'RunModelOptionsObject', currentModelIdentifier: string, modelListReadable: boolean, unavailableReason?: string | null, currentModel?: { __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean } | null, replacements: Array<{ __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean }> };

export type AgentRunModelOptionsQueryVariables = Exact<{
  agentRunId: Scalars['String']['input'];
}>;


export type AgentRunModelOptionsQuery = { __typename?: 'Query', agentRunModelOptions: { __typename?: 'RunModelOptionsObject', currentModelIdentifier: string, modelListReadable: boolean, unavailableReason?: string | null, currentModel?: { __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean } | null, replacements: Array<{ __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean }> } };

export type TeamRunModelOptionsQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type TeamRunModelOptionsQuery = { __typename?: 'Query', teamRunModelOptions: Array<{ __typename?: 'TeamScopeModelOptionsObject', scopeKind: string, scopeAddress: string, currentModelIdentifier: string, modelListReadable: boolean, unavailableReason?: string | null, currentModel?: { __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean } | null, replacements: Array<{ __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean }> }> };

export type AgentOrgRunConfigQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
}>;


export type AgentOrgRunConfigQuery = { __typename?: 'Query', getAgentOrgRunConfig: { __typename?: 'AgentOrgRunConfigObject', orgRunId: string, executionTree: any, isActive: boolean, editability: { __typename?: 'RunModelConfigEditabilityObject', editable: boolean, reason?: string | null } } };

export type AgentOrgRunModelOptionsQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
  teamWorkspacePatches: Array<AgentOrgTeamWorkspacePatchInput> | AgentOrgTeamWorkspacePatchInput;
}>;


export type AgentOrgRunModelOptionsQuery = { __typename?: 'Query', agentOrgRunModelOptions: Array<{ __typename?: 'AgentOrgRunModelOptionObject', scopeKind: string, scopeAddress: string, currentModelIdentifier: string, modelListReadable: boolean, unavailableReason?: string | null, currentModel?: { __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean } | null, replacements: Array<{ __typename?: 'RunModelOptionObject', llmModelIdentifier: string, providerName: string, displayName: string, canonicalName: string, description?: string | null, configSchema?: any | null, recommended: boolean }> }> };

export type GetRunTreeQueryVariables = Exact<{
  kind: Scalars['String']['input'];
  runId: Scalars['String']['input'];
}>;


export type GetRunTreeQuery = { __typename?: 'Query', runTree: any };

export type RuntimeCurrentModelDescriptorsQueryVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
  identifiers: Array<Scalars['String']['input']> | Scalars['String']['input'];
}>;


export type RuntimeCurrentModelDescriptorsQuery = { __typename?: 'Query', runtimeCurrentModelDescriptors: Array<{ __typename?: 'RuntimeCurrentModelDescriptorObject', identifier: string, model?: { __typename?: 'ModelDetail', modelIdentifier: string, name: string, canonicalName: string, providerName: string, providerType: string, description?: string | null, configSchema?: any | null } | null }> };

export type GetRuntimeAvailabilityKindsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetRuntimeAvailabilityKindsQuery = { __typename?: 'Query', runtimeAvailabilityKinds: Array<string> };

export type GetRuntimeAvailabilityQueryVariables = Exact<{
  runtimeKind: Scalars['String']['input'];
}>;


export type GetRuntimeAvailabilityQuery = { __typename?: 'Query', runtimeAvailability: { __typename?: 'RuntimeAvailabilityObject', runtimeKind: string, enabled: boolean, reason?: string | null } };

export type AgentSemanticMemoryFolderQueryVariables = Exact<{
  agentDefinitionId: Scalars['String']['input'];
}>;


export type AgentSemanticMemoryFolderQuery = { __typename?: 'Query', agentSemanticMemoryFolder: { __typename?: 'SemanticMemoryFolderState', folderPath: string, exists: boolean, isEmpty: boolean } };

export type GlobalSemanticMemoryFolderQueryVariables = Exact<{ [key: string]: never; }>;


export type GlobalSemanticMemoryFolderQuery = { __typename?: 'Query', globalSemanticMemoryFolder: { __typename?: 'SemanticMemoryFolderState', folderPath: string, exists: boolean, isEmpty: boolean } };

export type GetServerSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetServerSettingsQuery = { __typename?: 'Query', getEffectiveStreamingContentFlushIntervalMs: number, getServerSettings: Array<{ __typename: 'ServerSetting', key: string, value: string, description: string, isEditable: boolean, isDeletable: boolean }> };

export type ActiveSearchProviderQueryVariables = Exact<{ [key: string]: never; }>;


export type ActiveSearchProviderQuery = { __typename?: 'Query', activeSearchProvider?: string | null };

export type SwitchProposalQueryVariables = Exact<{
  root: RunRootInput;
  agentRunId: Scalars['String']['input'];
  turnId: Scalars['String']['input'];
}>;


export type SwitchProposalQuery = { __typename?: 'Query', switchProposal: { __typename?: 'SwitchProposal', status: SwitchProposalStatus, askMsLeft?: number | null, proposedBy?: string | null, reason?: string | null, revision: number, proposal?: { __typename?: 'ProposedLaunch', runtimeKind: string, llmModelIdentifier: string, llmConfig: any } | null, routerFailure?: { __typename?: 'SwitchRouterFailure', code: string, detail?: string | null } | null } };

export type GetTokenUsageAnalyticsQueryVariables = Exact<{
  input: TokenUsageAnalyticsInputGraphql;
}>;


export type GetTokenUsageAnalyticsQuery = { __typename?: 'Query', tokenUsageAnalytics: { __typename?: 'TokenUsageAnalyticsResultGraphql', activeDayCount: number, appliedRange: { __typename?: 'TokenUsageAnalyticsAppliedRangeGraphql', preset: string, startTime: string, endTimeExclusive: string, granularity: string }, comparisonRange?: { __typename?: 'TokenUsageAnalyticsRangeGraphql', startTime: string, endTimeExclusive: string } | null, coverage: { __typename?: 'TokenUsageAnalyticsCoverageGraphql', status: string, coverageStart: string }, comparisonCoverage?: { __typename?: 'TokenUsageAnalyticsCoverageGraphql', status: string, coverageStart: string } | null, appliedFilters: { __typename?: 'TokenUsageAnalyticsAppliedFiltersGraphql', runtimeKind?: string | null, providerKey?: string | null, modelKey?: string | null }, selectedAggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> }, selectedCostQuality: { __typename?: 'TokenUsageAnalyticsCostQualityGraphql', kind: string, currency?: string | null, missingPriceDimensions: Array<string> }, comparisonAggregate?: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } | null, comparisonCostQuality?: { __typename?: 'TokenUsageAnalyticsCostQualityGraphql', kind: string, currency?: string | null, missingPriceDimensions: Array<string> } | null, trendBuckets: Array<{ __typename?: 'TokenUsageAnalyticsBucketGraphql', bucketStart: string, bucketEndExclusive: string, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> }, costQuality: { __typename?: 'TokenUsageAnalyticsCostQualityGraphql', kind: string, currency?: string | null, missingPriceDimensions: Array<string> } }>, comparisonBuckets: Array<{ __typename?: 'TokenUsageAnalyticsBucketGraphql', bucketStart: string, bucketEndExclusive: string, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> }, costQuality: { __typename?: 'TokenUsageAnalyticsCostQualityGraphql', kind: string, currency?: string | null, missingPriceDimensions: Array<string> } }>, breakdownRows: Array<{ __typename?: 'TokenUsageAnalyticsBreakdownRowGraphql', rowKey: string, identityKey: string, providerKey: string, modelKey: string, runtimeKind: string, modelProvider?: string | null, providerName?: string | null, providerDisplayName: string, modelIdentifier?: string | null, modelValue?: string | null, modelDisplayName: string, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> }, costQuality: { __typename?: 'TokenUsageAnalyticsCostQualityGraphql', kind: string, currency?: string | null, missingPriceDimensions: Array<string> } }>, filterOptions: { __typename?: 'TokenUsageAnalyticsFilterOptionsGraphql', runtimeKinds: Array<string>, providers: Array<{ __typename?: 'TokenUsageAnalyticsProviderOptionGraphql', key: string, modelProvider?: string | null, providerName?: string | null, displayName: string }>, models: Array<{ __typename?: 'TokenUsageAnalyticsModelOptionGraphql', key: string, modelIdentifier?: string | null, modelValue?: string | null, displayName: string }> } } };

export type TokenUsageCostSummaryAggregateFieldsFragment = { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> };

export type TokenUsageRunSummaryFieldsFragment = { __typename?: 'TokenUsageRunSummaryGraphql', runId: string, rootTeamRunId?: string | null, agentDefinitionId?: string | null, workspaceId?: string | null, grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, latestPromptTokens?: number | null, effectiveContextWindowTokens?: number | null, contextWindowUsagePercent?: number | null, contextCompactionThresholdTokens?: number | null, latestModelProvider?: string | null, latestModelIdentifier?: string | null, latestRuntimeKind?: string | null, latestSelectedRawModelId?: string | null, hasCacheWriteRateAssumption: boolean, usageReportCount: number, revision: number, updatedAt?: string | null, unitPrices: { __typename?: 'TokenUsageUnitPricesGraphql', standardInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheReadInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreationInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation5mInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation1hInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, output: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, reasoningOutput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null } } };

export type GetAgentRunTokenUsageSummaryQueryVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type GetAgentRunTokenUsageSummaryQuery = { __typename?: 'Query', getAgentRunTokenUsageSummary: { __typename?: 'TokenUsageRunSummaryGraphql', runId: string, rootTeamRunId?: string | null, agentDefinitionId?: string | null, workspaceId?: string | null, grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, latestPromptTokens?: number | null, effectiveContextWindowTokens?: number | null, contextWindowUsagePercent?: number | null, contextCompactionThresholdTokens?: number | null, latestModelProvider?: string | null, latestModelIdentifier?: string | null, latestRuntimeKind?: string | null, latestSelectedRawModelId?: string | null, hasCacheWriteRateAssumption: boolean, usageReportCount: number, revision: number, updatedAt?: string | null, unitPrices: { __typename?: 'TokenUsageUnitPricesGraphql', standardInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheReadInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreationInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation5mInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation1hInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, output: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, reasoningOutput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null } } } };

export type GetStandaloneRunTokenUsageSummaryQueryVariables = Exact<{
  runId: Scalars['String']['input'];
}>;


export type GetStandaloneRunTokenUsageSummaryQuery = { __typename?: 'Query', getStandaloneRunTokenUsageSummary: { __typename?: 'TokenUsageRunSummaryGraphql', runId: string, rootTeamRunId?: string | null, agentDefinitionId?: string | null, workspaceId?: string | null, grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, latestPromptTokens?: number | null, effectiveContextWindowTokens?: number | null, contextWindowUsagePercent?: number | null, contextCompactionThresholdTokens?: number | null, latestModelProvider?: string | null, latestModelIdentifier?: string | null, latestRuntimeKind?: string | null, latestSelectedRawModelId?: string | null, hasCacheWriteRateAssumption: boolean, usageReportCount: number, revision: number, updatedAt?: string | null, unitPrices: { __typename?: 'TokenUsageUnitPricesGraphql', standardInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheReadInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreationInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation5mInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation1hInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, output: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, reasoningOutput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null } } } };

export type GetTeamRunTokenUsageSummaryQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
}>;


export type GetTeamRunTokenUsageSummaryQuery = { __typename?: 'Query', getTeamRunTokenUsageSummary: { __typename?: 'TokenUsageRunSummaryGraphql', runId: string, rootTeamRunId?: string | null, agentDefinitionId?: string | null, workspaceId?: string | null, grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, latestPromptTokens?: number | null, effectiveContextWindowTokens?: number | null, contextWindowUsagePercent?: number | null, contextCompactionThresholdTokens?: number | null, latestModelProvider?: string | null, latestModelIdentifier?: string | null, latestRuntimeKind?: string | null, latestSelectedRawModelId?: string | null, hasCacheWriteRateAssumption: boolean, usageReportCount: number, revision: number, updatedAt?: string | null, unitPrices: { __typename?: 'TokenUsageUnitPricesGraphql', standardInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheReadInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreationInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation5mInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation1hInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, output: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, reasoningOutput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null } } } };

export type GetTeamMemberTokenUsageSummaryQueryVariables = Exact<{
  teamRunId: Scalars['String']['input'];
  agentRunId: Scalars['String']['input'];
}>;


export type GetTeamMemberTokenUsageSummaryQuery = { __typename?: 'Query', getTeamMemberTokenUsageSummary: { __typename?: 'TokenUsageRunSummaryGraphql', runId: string, rootTeamRunId?: string | null, agentDefinitionId?: string | null, workspaceId?: string | null, grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, latestPromptTokens?: number | null, effectiveContextWindowTokens?: number | null, contextWindowUsagePercent?: number | null, contextCompactionThresholdTokens?: number | null, latestModelProvider?: string | null, latestModelIdentifier?: string | null, latestRuntimeKind?: string | null, latestSelectedRawModelId?: string | null, hasCacheWriteRateAssumption: boolean, usageReportCount: number, revision: number, updatedAt?: string | null, unitPrices: { __typename?: 'TokenUsageUnitPricesGraphql', standardInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheReadInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreationInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation5mInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation1hInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, output: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, reasoningOutput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null } } } };

export type GetAgentOrgMemberTokenUsageSummaryQueryVariables = Exact<{
  orgRunId: Scalars['String']['input'];
  memberAddress: Scalars['String']['input'];
  agentRunId: Scalars['String']['input'];
}>;


export type GetAgentOrgMemberTokenUsageSummaryQuery = { __typename?: 'Query', getAgentOrgMemberTokenUsageSummary: { __typename?: 'TokenUsageRunSummaryGraphql', runId: string, rootTeamRunId?: string | null, agentDefinitionId?: string | null, workspaceId?: string | null, grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, latestPromptTokens?: number | null, effectiveContextWindowTokens?: number | null, contextWindowUsagePercent?: number | null, contextCompactionThresholdTokens?: number | null, latestModelProvider?: string | null, latestModelIdentifier?: string | null, latestRuntimeKind?: string | null, latestSelectedRawModelId?: string | null, hasCacheWriteRateAssumption: boolean, usageReportCount: number, revision: number, updatedAt?: string | null, unitPrices: { __typename?: 'TokenUsageUnitPricesGraphql', standardInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheReadInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreationInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation5mInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, cacheCreation1hInput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, output: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null }, reasoningOutput: { __typename?: 'TokenUsageUnitPriceSummaryGraphql', status: string, pricePerMillion?: number | null } } } };

export type TokenUsageTaskStatisticsRowFieldsFragment = { __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } };

export type GetTokenUsageTaskStatisticsInPeriodQueryVariables = Exact<{
  startTime: Scalars['DateTime']['input'];
  endTime: Scalars['DateTime']['input'];
}>;


export type GetTokenUsageTaskStatisticsInPeriodQuery = { __typename?: 'Query', tokenUsageTaskStatisticsInPeriod: { __typename?: 'TokenUsageTaskStatisticsResultGraphql', rows: Array<{ __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, children: Array<{ __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, children: Array<{ __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, children: Array<{ __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, children: Array<{ __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, children: Array<{ __typename?: 'TokenUsageTaskStatisticsRowGraphql', rowId: string, rowKind: string, runId?: string | null, taskId?: string | null, rootTeamRunId?: string | null, displayName: string, summary?: string | null, createdAt: string, createdTimeSource: string, models: Array<string>, modelDisplayNames: Array<string>, runtimeKinds: Array<string>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }>, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }> } };

export type GetUsageStatisticsInPeriodQueryVariables = Exact<{
  startTime: Scalars['DateTime']['input'];
  endTime: Scalars['DateTime']['input'];
}>;


export type GetUsageStatisticsInPeriodQuery = { __typename?: 'Query', usageStatisticsInPeriod: Array<{ __typename?: 'UsageStatistics', runtimeKind: string, llmModel: string, modelDisplayName: string, inputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheReadInputTokenRate?: number | null, cacheState: string, outputTokens: number, thinkingTokens: number, inputCost?: number | null, outputCost?: number | null, thinkingCost?: number | null, totalCost?: number | null, currency?: string | null, apiCostStatus: string, aggregate: { __typename?: 'TokenUsageCostSummaryAggregateGraphql', grossInputTokens: number, standardInputTokens: number, cacheMissInputTokens: number, cacheReadInputTokens: number, cacheCreationInputTokens: number, cacheCreation5mInputTokens: number, cacheCreation1hInputTokens: number, outputTokens: number, reasoningOutputTokens: number, billableOutputTokens: number, totalTokens: number, cacheReadInputTokenRate?: number | null, standardInputTokenRate?: number | null, cacheCreationInputTokenRate?: number | null, cacheState: string, estimatedApiInputCost?: number | null, estimatedApiStandardInputCost?: number | null, estimatedApiCacheReadInputCost?: number | null, estimatedApiCacheCreationInputCost?: number | null, estimatedApiCacheCreation5mInputCost?: number | null, estimatedApiCacheCreation1hInputCost?: number | null, estimatedApiOutputCost?: number | null, estimatedApiReasoningOutputCost?: number | null, estimatedApiTotalCost?: number | null, currency?: string | null, apiCostStatus: string, missingPriceDimensions: Array<string>, pricingPolicyKey?: string | null, selectedPricingTierId?: string | null, usageReportCount: number, updatedAt?: string | null, observedRuntimeKinds: Array<string>, observedModelIdentifiers: Array<string>, observedModelProviders: Array<string> } }> };

export type GetToolsQueryVariables = Exact<{
  origin?: InputMaybe<ToolOriginEnum>;
  sourceServerId?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetToolsQuery = { __typename?: 'Query', tools: Array<{ __typename: 'ToolDefinitionDetail', name: string, description: string, origin: ToolOriginEnum, category: string, argumentSchema?: { __typename: 'ToolArgumentSchema', parameters: Array<{ __typename: 'ToolParameterDefinition', name: string, paramType: ToolParameterTypeEnum, description: string, required: boolean, defaultValue?: string | null, enumValues?: Array<string> | null, jsonSchema?: any | null }> } | null }> };

export type GetToolsGroupedByCategoryQueryVariables = Exact<{
  origin: ToolOriginEnum;
}>;


export type GetToolsGroupedByCategoryQuery = { __typename?: 'Query', toolsGroupedByCategory: Array<{ __typename: 'ToolCategoryGroup', categoryName: string, tools: Array<{ __typename: 'ToolDefinitionDetail', name: string, description: string, origin: ToolOriginEnum, category: string, argumentSchema?: { __typename: 'ToolArgumentSchema', parameters: Array<{ __typename: 'ToolParameterDefinition', name: string, paramType: ToolParameterTypeEnum, description: string, required: boolean, defaultValue?: string | null, enumValues?: Array<string> | null, jsonSchema?: any | null }> } | null }> }> };

export type GetAllWorkspacesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAllWorkspacesQuery = { __typename?: 'Query', workspaces: Array<{ __typename: 'WorkspaceMetadata', workspaceId: string, name: string, displayName: string, config: any, workspaceRootPath: string, absolutePath?: string | null, kind: string, isTemp: boolean }> };

export type GetWorkspaceMetadataQueryVariables = Exact<{
  rootPath: Scalars['String']['input'];
}>;


export type GetWorkspaceMetadataQuery = { __typename?: 'Query', workspaceMetadata: { __typename: 'WorkspaceMetadata', workspaceId: string, workspaceRootPath: string, displayName: string, kind: string } };

export type SkillSourceFieldsFragment = { __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null };

export type GetSkillSourcesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSkillSourcesQuery = { __typename?: 'Query', skillSourceRegistryError?: string | null, skillSources: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> };

export type AddSkillSourceMutationVariables = Exact<{
  path: Scalars['String']['input'];
}>;


export type AddSkillSourceMutation = { __typename?: 'Mutation', addSkillSource: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> };

export type RemoveSkillSourceMutationVariables = Exact<{
  path: Scalars['String']['input'];
}>;


export type RemoveSkillSourceMutation = { __typename?: 'Mutation', removeSkillSource: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> };

export type ReloadSkillCatalogMutationVariables = Exact<{ [key: string]: never; }>;


export type ReloadSkillCatalogMutation = { __typename?: 'Mutation', reloadSkillCatalog: { __typename?: 'SkillCatalogReloadResult', skillSourceRegistryError?: string | null, skills: Array<{ __typename?: 'Skill', name: string, description: string, content: string, rootPath: string, fileCount: number, isReadonly: boolean, isDisabled: boolean }>, skillSources: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> } };

export type ImportGitHubSkillSourceMutationVariables = Exact<{
  repositoryUrl: Scalars['String']['input'];
}>;


export type ImportGitHubSkillSourceMutation = { __typename?: 'Mutation', importGitHubSkillSource: { __typename?: 'SkillSourceOperationResult', warnings: Array<string>, sources: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> } };

export type CheckGitHubSkillSourceUpdatesMutationVariables = Exact<{
  sourceIds?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
}>;


export type CheckGitHubSkillSourceUpdatesMutation = { __typename?: 'Mutation', checkGitHubSkillSourceUpdates: { __typename?: 'SkillSourceOperationResult', warnings: Array<string>, sources: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> } };

export type UpdateGitHubSkillSourceMutationVariables = Exact<{
  sourceId: Scalars['String']['input'];
}>;


export type UpdateGitHubSkillSourceMutation = { __typename?: 'Mutation', updateGitHubSkillSource: { __typename?: 'SkillSourceOperationResult', warnings: Array<string>, sources: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> } };

export type RemoveGitHubSkillSourceMutationVariables = Exact<{
  sourceId: Scalars['String']['input'];
}>;


export type RemoveGitHubSkillSourceMutation = { __typename?: 'Mutation', removeGitHubSkillSource: { __typename?: 'SkillSourceOperationResult', warnings: Array<string>, sources: Array<{ __typename?: 'SkillSource', sourceId: string, sourceKind: string, path: string, skillCount: number, isDefault: boolean, github?: { __typename?: 'GitHubSkillSource', repositoryUrl: string, defaultBranch: string, installedRevision: string, latestRevision?: string | null, latestCheckedAt?: string | null, status: string, lastError?: string | null } | null }> } };

export type GetSkillsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSkillsQuery = { __typename?: 'Query', skills: Array<{ __typename?: 'Skill', name: string, description: string, content: string, rootPath: string, fileCount: number, isReadonly: boolean, isDisabled: boolean, integrationId?: string | null }> };

export type GetSkillQueryVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type GetSkillQuery = { __typename?: 'Query', skill?: { __typename?: 'Skill', name: string, description: string, content: string, rootPath: string, fileCount: number, isReadonly: boolean, isDisabled: boolean, integrationId?: string | null } | null };

export type GetSkillFileTreeQueryVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type GetSkillFileTreeQuery = { __typename?: 'Query', skillFileTree?: string | null };

export type GetSkillFileContentQueryVariables = Exact<{
  skillName: Scalars['String']['input'];
  path: Scalars['String']['input'];
}>;


export type GetSkillFileContentQuery = { __typename?: 'Query', skillFileContent?: string | null };

export type CreateSkillMutationVariables = Exact<{
  input: CreateSkillInput;
}>;


export type CreateSkillMutation = { __typename?: 'Mutation', createSkill: { __typename?: 'Skill', name: string, description: string, content: string, rootPath: string, fileCount: number } };

export type UpdateSkillMutationVariables = Exact<{
  input: UpdateSkillInput;
}>;


export type UpdateSkillMutation = { __typename?: 'Mutation', updateSkill: { __typename?: 'Skill', name: string, description: string, content: string, rootPath: string, fileCount: number } };

export type DeleteSkillMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type DeleteSkillMutation = { __typename?: 'Mutation', deleteSkill: { __typename?: 'DeleteSkillResult', success: boolean, message: string } };

export type UploadSkillFileMutationVariables = Exact<{
  skillName: Scalars['String']['input'];
  path: Scalars['String']['input'];
  content: Scalars['String']['input'];
}>;


export type UploadSkillFileMutation = { __typename?: 'Mutation', uploadSkillFile: boolean };

export type DeleteSkillFileMutationVariables = Exact<{
  skillName: Scalars['String']['input'];
  path: Scalars['String']['input'];
}>;


export type DeleteSkillFileMutation = { __typename?: 'Mutation', deleteSkillFile: boolean };

export type DisableSkillMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type DisableSkillMutation = { __typename?: 'Mutation', disableSkill: { __typename?: 'Skill', name: string, isDisabled: boolean } };

export type EnableSkillMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type EnableSkillMutation = { __typename?: 'Mutation', enableSkill: { __typename?: 'Skill', name: string, isDisabled: boolean } };

export type GetSkillNameIssuesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSkillNameIssuesQuery = { __typename?: 'Query', skillNameIssues: Array<{ __typename?: 'SkillNameIssue', name: string, usedPath: string, ignoredPaths: Array<string>, kind: string }> };

export type UpdateNotificationFieldsFragment = { __typename?: 'UpdateNotification', kind: UpdateNotificationKind, sourceId: string, name: string, repositoryUrl?: string | null, defaultBranch?: string | null, installedRevision: string, latestRevision: string, foundAt: string, read: boolean, state: UpdateNotificationState, handledRevision?: string | null, handledAt?: string | null, outcome?: UpdateOutcome | null, outcomeReason?: string | null, outcomeAt?: string | null };

export type GetUpdateNotificationsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetUpdateNotificationsQuery = { __typename?: 'Query', updateNotifications: Array<{ __typename?: 'UpdateNotification', kind: UpdateNotificationKind, sourceId: string, name: string, repositoryUrl?: string | null, defaultBranch?: string | null, installedRevision: string, latestRevision: string, foundAt: string, read: boolean, state: UpdateNotificationState, handledRevision?: string | null, handledAt?: string | null, outcome?: UpdateOutcome | null, outcomeReason?: string | null, outcomeAt?: string | null }> };

export type MarkUpdateNotificationsReadMutationVariables = Exact<{ [key: string]: never; }>;


export type MarkUpdateNotificationsReadMutation = { __typename?: 'Mutation', markUpdateNotificationsRead: Array<{ __typename?: 'UpdateNotification', kind: UpdateNotificationKind, sourceId: string, name: string, repositoryUrl?: string | null, defaultBranch?: string | null, installedRevision: string, latestRevision: string, foundAt: string, read: boolean, state: UpdateNotificationState, handledRevision?: string | null, handledAt?: string | null, outcome?: UpdateOutcome | null, outcomeReason?: string | null, outcomeAt?: string | null }> };

export type ClearUpdateNotificationMutationVariables = Exact<{
  kind: UpdateNotificationKind;
  sourceId: Scalars['String']['input'];
}>;


export type ClearUpdateNotificationMutation = { __typename?: 'Mutation', clearUpdateNotification: Array<{ __typename?: 'UpdateNotification', kind: UpdateNotificationKind, sourceId: string, name: string, repositoryUrl?: string | null, defaultBranch?: string | null, installedRevision: string, latestRevision: string, foundAt: string, read: boolean, state: UpdateNotificationState, handledRevision?: string | null, handledAt?: string | null, outcome?: UpdateOutcome | null, outcomeReason?: string | null, outcomeAt?: string | null }> };

export type GetUpdateChecksCapabilityQueryVariables = Exact<{ [key: string]: never; }>;


export type GetUpdateChecksCapabilityQuery = { __typename?: 'Query', updateChecksCapability: { __typename?: 'UpdateChecksCapability', enabled: boolean, settingKey: string, source: UpdateChecksCapabilitySource } };

export type SetUpdateChecksEnabledMutationVariables = Exact<{
  enabled: Scalars['Boolean']['input'];
}>;


export type SetUpdateChecksEnabledMutation = { __typename?: 'Mutation', setUpdateChecksEnabled: { __typename?: 'UpdateChecksCapability', enabled: boolean, settingKey: string, source: UpdateChecksCapabilitySource } };

export type UpdateAutomationSettingsFieldsFragment = { __typename?: 'UpdateAutomationSettings', githubWaitUntil?: string | null, checksAgentRuntimes: boolean, intervals: { __typename?: 'UpdateCheckIntervals', agentPackages: number, skillSources: number, agentRuntimes: number }, automaticUpdates: { __typename?: 'AutomaticUpdates', agentPackages: boolean, skillSources: boolean, agentRuntimes: boolean } };

export type GetUpdateAutomationSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetUpdateAutomationSettingsQuery = { __typename?: 'Query', agentRuntimeInstallMode: AgentRuntimeInstallMode, updateAutomationSettings: { __typename?: 'UpdateAutomationSettings', githubWaitUntil?: string | null, checksAgentRuntimes: boolean, intervals: { __typename?: 'UpdateCheckIntervals', agentPackages: number, skillSources: number, agentRuntimes: number }, automaticUpdates: { __typename?: 'AutomaticUpdates', agentPackages: boolean, skillSources: boolean, agentRuntimes: boolean } } };

export type SetUpdateCheckIntervalMutationVariables = Exact<{
  kind: UpdateNotificationKind;
  minutes: Scalars['Int']['input'];
}>;


export type SetUpdateCheckIntervalMutation = { __typename?: 'Mutation', setUpdateCheckInterval: { __typename?: 'UpdateAutomationSettings', githubWaitUntil?: string | null, checksAgentRuntimes: boolean, intervals: { __typename?: 'UpdateCheckIntervals', agentPackages: number, skillSources: number, agentRuntimes: number }, automaticUpdates: { __typename?: 'AutomaticUpdates', agentPackages: boolean, skillSources: boolean, agentRuntimes: boolean } } };

export type SetAutomaticUpdatesMutationVariables = Exact<{
  kind: UpdateNotificationKind;
  enabled: Scalars['Boolean']['input'];
}>;


export type SetAutomaticUpdatesMutation = { __typename?: 'Mutation', setAutomaticUpdates: { __typename?: 'UpdateAutomationSettings', githubWaitUntil?: string | null, checksAgentRuntimes: boolean, intervals: { __typename?: 'UpdateCheckIntervals', agentPackages: number, skillSources: number, agentRuntimes: number }, automaticUpdates: { __typename?: 'AutomaticUpdates', agentPackages: boolean, skillSources: boolean, agentRuntimes: boolean } } };

export const AgentPackageFieldsFragmentDoc = gql`
    fragment AgentPackageFields on AgentPackage {
  packageId
  displayName
  path
  sourceKind
  source
  sharedAgentCount
  teamLocalAgentCount
  agentTeamCount
  applicationCount
  isDefault
  isRemovable
  updateInfo {
    status
    canCheck
    canUpdate
    canReload
    message
    installedRevision
    latestRevision
    checkedAt
    lastError
  }
  autoRefresh {
    state
    message
  }
}
    `;
export const ApplicationListingFieldsFragmentDoc = gql`
    fragment ApplicationListingFields on ApplicationListing {
  status
  items {
    listingId
    name
    description
    publisher
    version
    icon
    translations
    minimumAutoByteus
    madeForOlderAutoByteus
    needsNewerAutoByteus
    installedPackageId
    installedVersion
    updateAvailable
    busy
  }
}
    `;
export const ApplicationPackageListFieldsFragmentDoc = gql`
    fragment ApplicationPackageListFields on ApplicationPackage {
  packageId
  displayName
  sourceKind
  sourceSummary
  fileName
  applicationCount
  isPlatformOwned
  isRemovable
}
    `;
export const AgentDefinitionMutationFieldsFragmentDoc = gql`
    fragment AgentDefinitionMutationFields on AgentDefinition {
  __typename
  id
  name
  role
  description
  instructions
  category
  avatarUrl
  userAvatarUrl
  toolNames
  inputProcessorNames
  llmResponseProcessorNames
  toolExecutionResultProcessorNames
  toolInvocationPreprocessorNames
  lifecycleProcessorNames
  skillNames
  skillScope
  ownershipScope
  ownerTeamId
  ownerTeamName
  ownerApplicationId
  ownerApplicationName
  ownerPackageId
  ownerLocalApplicationId
  internal
  semanticMemoryPath
  personalSettings
  personalSettingsBase
  defaultLaunchConfig {
    llmModelIdentifier
    runtimeKind
    llmConfig
  }
  loadIssue {
    code
    reason
    definitionPath
    packageRoot
  }
}
    `;
export const AgentOrgDefinitionFieldsFragmentDoc = gql`
    fragment AgentOrgDefinitionFields on AgentOrgDefinition {
  id
  name
  description
  instructions
  category
  avatarUrl
  userAvatarUrl
  revision
  personalSettings
  personalSettingsBase
  handoffs {
    from
    to
    rules
  }
  members {
    memberName
    ref
    refType
    refScope
  }
  defaultLaunchConfig {
    llmModelIdentifier
    runtimeKind
    llmConfig
  }
  loadIssues {
    kind
    definitionId
    name
    code
    reason
    definitionPath
    packageRoot
    usingLastGood
  }
}
    `;
export const AgentTeamDefinitionMutationFieldsFragmentDoc = gql`
    fragment AgentTeamDefinitionMutationFields on AgentTeamDefinition {
  __typename
  id
  name
  description
  instructions
  category
  avatarUrl
  userAvatarUrl
  coordinatorMemberName
  revision
  handoffs {
    from
    to
    rules
  }
  ownershipScope
  ownerApplicationId
  ownerApplicationName
  ownerPackageId
  ownerLocalApplicationId
  personalSettings
  personalSettingsBase
  defaultLaunchConfig {
    llmModelIdentifier
    runtimeKind
    llmConfig
  }
  nodes {
    __typename
    memberName
    ref
    refScope
  }
}
    `;
export const CredentialSettingFieldsFragmentDoc = gql`
    fragment CredentialSettingFields on ProviderCredentialSettingObject {
  provider {
    id
    name
    providerType
    isCustom
    baseUrl
    catalogMode
  }
  apiKeyConfigured
}
    `;
export const GeminiCommandFieldsFragmentDoc = gql`
    fragment GeminiCommandFields on GeminiConfigurationCommandResult {
  setup {
    activeMode
    aiStudioConfigured
    vertexExpressConfigured
    vertexProject {
      project
      location
    }
  }
  credentialSetting {
    ...CredentialSettingFields
  }
}
    ${CredentialSettingFieldsFragmentDoc}`;
export const MemorySyncStatusFieldsFragmentDoc = gql`
    fragment MemorySyncStatusFields on MemorySyncStatusGql {
  hub {
    enabled
    advertisedHubBaseUrl
    updatedAt
  }
  source {
    enabled
    memorySyncSourceId
    displayName
    hubBaseUrl
    hubTokenConfigured
    hubTokenPreview
    backgroundEnabled
    intervalMs
    batchSize
    updatedAt
  }
  connectionInfo {
    hubEnabled
    advertisedHubBaseUrl
    ingestEndpointUrl
    healthEndpointUrl
    secureTransportWarning
    credentials {
      credentialId
      label
      boundMemorySyncSourceId
      createdAt
      lastUsedAt
      revokedAt
      status
    }
  }
  sourceState {
    jobState
    lastSuccessfulSyncAt
    lastError
    trackedFileCount
    fileFailureCount
    fileFailures {
      kind
      relativePath
      size
      reason
      attempts
      lastFailedAt
      nextAttemptAt
    }
  }
  imports {
    memorySyncSourceId
    displayName
    lastKnownEndpoint
    firstImportedAt
    lastImportedAt
    lastSyncStatus
    lastError
    fileCount
    totalBytes
    lastCommittedBatchId
    lastCommittedAt
  }
  oneTimePlaintextToken
}
    `;
export const ApplicationCatalogFieldsFragmentDoc = gql`
    fragment ApplicationCatalogFields on Application {
  __typename
  id
  packageId
  name
  description
  iconAssetPath
}
    `;
export const ApplicationTechnicalDetailsFieldsFragmentDoc = gql`
    fragment ApplicationTechnicalDetailsFields on Application {
  __typename
  localApplicationId
  writable
  bundleResources {
    kind
    localId
    definitionId
  }
}
    `;
export const ApplicationDetailFieldsFragmentDoc = gql`
    fragment ApplicationDetailFields on Application {
  ...ApplicationCatalogFields
  ...ApplicationTechnicalDetailsFields
}
    ${ApplicationCatalogFieldsFragmentDoc}
${ApplicationTechnicalDetailsFieldsFragmentDoc}`;
export const UnavailableApplicationFieldsFragmentDoc = gql`
    fragment UnavailableApplicationFields on UnavailableApplication {
  __typename
  applicationId
  packageId
  name
  installedVersion
  sourceKind
  removable
  listingId
  fileName
  refusal
  detail
}
    `;
export const ExtensionItemFieldsFragmentDoc = gql`
    fragment ExtensionItemFields on ExtensionItemGql {
  id
  name
  description
  translations
  platforms
  provides
  networkKind
  state
  catalogVersion
  notAvailableReason
  progress {
    message
    percent
  }
  installedVersion
  enabled
  ready
  message
  messageTranslations
  turnOffWarning
  ownerRun
  needsSetup
  removeWarning
  starting
  update
  failureMessage
  updateFailure {
    version
    message
  }
}
    `;
export const IntegrationFieldsFragmentDoc = gql`
    fragment IntegrationFields on IntegrationView {
  id
  name
  description
  iconDataUrl
  state
  login
  connectedAt
  tokenHelp
  skillName
  source {
    sourceId
    kind
    label
  }
  tools {
    tool
    found
  }
}
    `;
export const IntegrationSourceFieldsFragmentDoc = gql`
    fragment IntegrationSourceFields on IntegrationSourceView {
  sourceId
  kind
  label
  location
  skillCount
  integrationIds
  integrationNames
  github {
    status
    repositoryUrl
    defaultBranch
    installedRevision
    latestRevision
  }
}
    `;
export const ProviderModelCatalogSnapshotFieldsFragmentDoc = gql`
    fragment ProviderModelCatalogSnapshotFields on ProviderModelCatalogSnapshotObject {
  runtimeKind
  ownerProvider {
    id
    name
    providerType
    isCustom
    baseUrl
    catalogMode
  }
  sources {
    state
    modelCount
    successfulUnitCount
    failedUnitCount
    safeMessage
  }
  llmModels {
    modelIdentifier
    name
    description
    value
    canonicalName
    providerId
    providerName
    providerType
    runtime
    hostUrl
    configSchema
    maxContextTokens
    activeContextTokens
    maxInputTokens
    maxOutputTokens
    metadataProvenance
    selectionPresentation {
      recommended
    }
  }
  audioModels {
    modelIdentifier
    name
    value
    canonicalName
    providerId
    providerName
    providerType
    runtime
    hostUrl
  }
  imageModels {
    modelIdentifier
    name
    description
    value
    canonicalName
    providerId
    providerName
    providerType
    runtime
    hostUrl
  }
  videoModels {
    modelIdentifier
    name
    value
    canonicalName
    providerId
    providerName
    providerType
    runtime
    hostUrl
  }
}
    `;
export const PrivateNetworkVpnFieldsFragmentDoc = gql`
    fragment PrivateNetworkVpnFields on PrivateNetworkVpnGql {
  state
  vpns {
    address
    range
    interface
  }
  inUse {
    address
    range
  }
  previous {
    range
    address
  }
}
    `;
export const ProjectFieldsFragmentDoc = gql`
    fragment ProjectFields on Project {
  projectId
  name
  description
  createdAt
  updatedAt
  workspaces {
    workspaceRootPath
    displayName
    description
    availability
  }
  taskCount
  openTaskCount
}
    `;
export const TaskRootFieldsFragmentDoc = gql`
    fragment TaskRootFields on TaskRoot {
  kind
  recipientAddress
  displayName
  ingressAgentRunId
  teamRunId
  delegatingRun {
    kind
    runId
  }
  topRun {
    kind
    runId
  }
  openTarget {
    runKind
    runId
    agentRunId
    nodeId
  }
  start
  startError {
    code
    message
  }
  closed
  status
  lastTurnFailed
}
    `;
export const ProjectTaskFieldsFragmentDoc = gql`
    fragment ProjectTaskFields on ProjectTask {
  taskId
  projectId
  title
  description
  status
  createdAt
  contextFiles {
    storedFilename
    displayName
    mimeType
    sizeBytes
    locator
  }
  updatedAt
  root {
    ...TaskRootFields
  }
  taskKey
  dependsOnTaskIds
  partOfTaskId
  comments {
    id
    createdAt
    text
  }
}
    ${TaskRootFieldsFragmentDoc}`;
export const PeerNodeFieldsFragmentDoc = gql`
    fragment PeerNodeFields on PeerNodeGql {
  nodeId
  name
  address
  machine
  account
  provider
  relation
  computer
  addedAt
  paired
}
    `;
export const RunModelOptionsFieldsFragmentDoc = gql`
    fragment RunModelOptionsFields on RunModelOptionsObject {
  currentModelIdentifier
  modelListReadable
  unavailableReason
  currentModel {
    llmModelIdentifier
    providerName
    displayName
    canonicalName
    description
    configSchema
    recommended
  }
  replacements {
    llmModelIdentifier
    providerName
    displayName
    canonicalName
    description
    configSchema
    recommended
  }
}
    `;
export const TokenUsageRunSummaryFieldsFragmentDoc = gql`
    fragment TokenUsageRunSummaryFields on TokenUsageRunSummaryGraphql {
  runId
  rootTeamRunId
  agentDefinitionId
  workspaceId
  grossInputTokens
  standardInputTokens
  cacheMissInputTokens
  cacheReadInputTokens
  cacheCreationInputTokens
  cacheCreation5mInputTokens
  cacheCreation1hInputTokens
  outputTokens
  reasoningOutputTokens
  billableOutputTokens
  totalTokens
  cacheReadInputTokenRate
  standardInputTokenRate
  cacheCreationInputTokenRate
  cacheState
  estimatedApiInputCost
  estimatedApiStandardInputCost
  estimatedApiCacheReadInputCost
  estimatedApiCacheCreationInputCost
  estimatedApiCacheCreation5mInputCost
  estimatedApiCacheCreation1hInputCost
  estimatedApiOutputCost
  estimatedApiReasoningOutputCost
  estimatedApiTotalCost
  currency
  apiCostStatus
  missingPriceDimensions
  pricingPolicyKey
  selectedPricingTierId
  unitPrices {
    standardInput {
      status
      pricePerMillion
    }
    cacheReadInput {
      status
      pricePerMillion
    }
    cacheCreationInput {
      status
      pricePerMillion
    }
    cacheCreation5mInput {
      status
      pricePerMillion
    }
    cacheCreation1hInput {
      status
      pricePerMillion
    }
    output {
      status
      pricePerMillion
    }
    reasoningOutput {
      status
      pricePerMillion
    }
  }
  latestPromptTokens
  effectiveContextWindowTokens
  contextWindowUsagePercent
  contextCompactionThresholdTokens
  latestModelProvider
  latestModelIdentifier
  latestRuntimeKind
  latestSelectedRawModelId
  hasCacheWriteRateAssumption
  usageReportCount
  revision
  updatedAt
}
    `;
export const TokenUsageCostSummaryAggregateFieldsFragmentDoc = gql`
    fragment TokenUsageCostSummaryAggregateFields on TokenUsageCostSummaryAggregateGraphql {
  grossInputTokens
  standardInputTokens
  cacheMissInputTokens
  cacheReadInputTokens
  cacheCreationInputTokens
  cacheCreation5mInputTokens
  cacheCreation1hInputTokens
  outputTokens
  reasoningOutputTokens
  billableOutputTokens
  totalTokens
  cacheReadInputTokenRate
  standardInputTokenRate
  cacheCreationInputTokenRate
  cacheState
  estimatedApiInputCost
  estimatedApiStandardInputCost
  estimatedApiCacheReadInputCost
  estimatedApiCacheCreationInputCost
  estimatedApiCacheCreation5mInputCost
  estimatedApiCacheCreation1hInputCost
  estimatedApiOutputCost
  estimatedApiReasoningOutputCost
  estimatedApiTotalCost
  currency
  apiCostStatus
  missingPriceDimensions
  pricingPolicyKey
  selectedPricingTierId
  usageReportCount
  updatedAt
  observedRuntimeKinds
  observedModelIdentifiers
  observedModelProviders
}
    `;
export const TokenUsageTaskStatisticsRowFieldsFragmentDoc = gql`
    fragment TokenUsageTaskStatisticsRowFields on TokenUsageTaskStatisticsRowGraphql {
  rowId
  rowKind
  runId
  taskId
  rootTeamRunId
  displayName
  summary
  createdAt
  createdTimeSource
  models
  modelDisplayNames
  runtimeKinds
  aggregate {
    ...TokenUsageCostSummaryAggregateFields
  }
}
    ${TokenUsageCostSummaryAggregateFieldsFragmentDoc}`;
export const SkillSourceFieldsFragmentDoc = gql`
    fragment SkillSourceFields on SkillSource {
  sourceId
  sourceKind
  path
  skillCount
  isDefault
  github {
    repositoryUrl
    defaultBranch
    installedRevision
    latestRevision
    latestCheckedAt
    status
    lastError
  }
}
    `;
export const UpdateNotificationFieldsFragmentDoc = gql`
    fragment UpdateNotificationFields on UpdateNotification {
  kind
  sourceId
  name
  repositoryUrl
  defaultBranch
  installedRevision
  latestRevision
  foundAt
  read
  state
  handledRevision
  handledAt
  outcome
  outcomeReason
  outcomeAt
}
    `;
export const UpdateAutomationSettingsFieldsFragmentDoc = gql`
    fragment UpdateAutomationSettingsFields on UpdateAutomationSettings {
  intervals {
    agentPackages
    skillSources
    agentRuntimes
  }
  automaticUpdates {
    agentPackages
    skillSources
    agentRuntimes
  }
  githubWaitUntil
  checksAgentRuntimes
}
    `;
export const GetAgentPackagesDocument = gql`
    query GetAgentPackages {
  agentPackages {
    ...AgentPackageFields
  }
}
    ${AgentPackageFieldsFragmentDoc}`;

/**
 * __useGetAgentPackagesQuery__
 *
 * To run a query within a Vue component, call `useGetAgentPackagesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentPackagesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentPackagesQuery();
 */
export function useGetAgentPackagesQuery(options: VueApolloComposable.UseQueryOptions<GetAgentPackagesQuery, GetAgentPackagesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>(GetAgentPackagesDocument, {}, options);
}
export function useGetAgentPackagesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentPackagesQuery, GetAgentPackagesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>(GetAgentPackagesDocument, {}, options);
}
export type GetAgentPackagesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentPackagesQuery, GetAgentPackagesQueryVariables>;
export const ImportAgentPackageDocument = gql`
    mutation ImportAgentPackage($input: ImportAgentPackageInput!) {
  importAgentPackage(input: $input) {
    ...AgentPackageFields
  }
}
    ${AgentPackageFieldsFragmentDoc}`;

/**
 * __useImportAgentPackageMutation__
 *
 * To run a mutation, you first call `useImportAgentPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useImportAgentPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useImportAgentPackageMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useImportAgentPackageMutation(options: VueApolloComposable.UseMutationOptions<ImportAgentPackageMutation, ImportAgentPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ImportAgentPackageMutation, ImportAgentPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ImportAgentPackageMutation, ImportAgentPackageMutationVariables>(ImportAgentPackageDocument, options);
}
export type ImportAgentPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ImportAgentPackageMutation, ImportAgentPackageMutationVariables>;
export const RemoveAgentPackageDocument = gql`
    mutation RemoveAgentPackage($packageId: String!) {
  removeAgentPackage(packageId: $packageId) {
    ...AgentPackageFields
  }
}
    ${AgentPackageFieldsFragmentDoc}`;

/**
 * __useRemoveAgentPackageMutation__
 *
 * To run a mutation, you first call `useRemoveAgentPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveAgentPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveAgentPackageMutation({
 *   variables: {
 *     packageId: // value for 'packageId'
 *   },
 * });
 */
export function useRemoveAgentPackageMutation(options: VueApolloComposable.UseMutationOptions<RemoveAgentPackageMutation, RemoveAgentPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveAgentPackageMutation, RemoveAgentPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveAgentPackageMutation, RemoveAgentPackageMutationVariables>(RemoveAgentPackageDocument, options);
}
export type RemoveAgentPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveAgentPackageMutation, RemoveAgentPackageMutationVariables>;
export const ReloadAgentPackageDocument = gql`
    mutation ReloadAgentPackage($packageId: String!) {
  reloadAgentPackage(packageId: $packageId) {
    ...AgentPackageFields
  }
}
    ${AgentPackageFieldsFragmentDoc}`;

/**
 * __useReloadAgentPackageMutation__
 *
 * To run a mutation, you first call `useReloadAgentPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReloadAgentPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReloadAgentPackageMutation({
 *   variables: {
 *     packageId: // value for 'packageId'
 *   },
 * });
 */
export function useReloadAgentPackageMutation(options: VueApolloComposable.UseMutationOptions<ReloadAgentPackageMutation, ReloadAgentPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReloadAgentPackageMutation, ReloadAgentPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReloadAgentPackageMutation, ReloadAgentPackageMutationVariables>(ReloadAgentPackageDocument, options);
}
export type ReloadAgentPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReloadAgentPackageMutation, ReloadAgentPackageMutationVariables>;
export const CheckAgentPackageUpdatesDocument = gql`
    mutation CheckAgentPackageUpdates($packageIds: [String!]) {
  checkAgentPackageUpdates(packageIds: $packageIds) {
    ...AgentPackageFields
  }
}
    ${AgentPackageFieldsFragmentDoc}`;

/**
 * __useCheckAgentPackageUpdatesMutation__
 *
 * To run a mutation, you first call `useCheckAgentPackageUpdatesMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCheckAgentPackageUpdatesMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCheckAgentPackageUpdatesMutation({
 *   variables: {
 *     packageIds: // value for 'packageIds'
 *   },
 * });
 */
export function useCheckAgentPackageUpdatesMutation(options: VueApolloComposable.UseMutationOptions<CheckAgentPackageUpdatesMutation, CheckAgentPackageUpdatesMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CheckAgentPackageUpdatesMutation, CheckAgentPackageUpdatesMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CheckAgentPackageUpdatesMutation, CheckAgentPackageUpdatesMutationVariables>(CheckAgentPackageUpdatesDocument, options);
}
export type CheckAgentPackageUpdatesMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CheckAgentPackageUpdatesMutation, CheckAgentPackageUpdatesMutationVariables>;
export const UpdateAgentPackageDocument = gql`
    mutation UpdateAgentPackage($packageId: String!) {
  updateAgentPackage(packageId: $packageId) {
    ...AgentPackageFields
  }
}
    ${AgentPackageFieldsFragmentDoc}`;

/**
 * __useUpdateAgentPackageMutation__
 *
 * To run a mutation, you first call `useUpdateAgentPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAgentPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateAgentPackageMutation({
 *   variables: {
 *     packageId: // value for 'packageId'
 *   },
 * });
 */
export function useUpdateAgentPackageMutation(options: VueApolloComposable.UseMutationOptions<UpdateAgentPackageMutation, UpdateAgentPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateAgentPackageMutation, UpdateAgentPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateAgentPackageMutation, UpdateAgentPackageMutationVariables>(UpdateAgentPackageDocument, options);
}
export type UpdateAgentPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateAgentPackageMutation, UpdateAgentPackageMutationVariables>;
export const GetApplicationListingDocument = gql`
    query GetApplicationListing($refresh: Boolean!) {
  applicationListing(refresh: $refresh) {
    ...ApplicationListingFields
  }
}
    ${ApplicationListingFieldsFragmentDoc}`;

/**
 * __useGetApplicationListingQuery__
 *
 * To run a query within a Vue component, call `useGetApplicationListingQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetApplicationListingQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetApplicationListingQuery({
 *   refresh: // value for 'refresh'
 * });
 */
export function useGetApplicationListingQuery(variables: GetApplicationListingQueryVariables | VueCompositionApi.Ref<GetApplicationListingQueryVariables> | ReactiveFunction<GetApplicationListingQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetApplicationListingQuery, GetApplicationListingQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationListingQuery, GetApplicationListingQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationListingQuery, GetApplicationListingQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetApplicationListingQuery, GetApplicationListingQueryVariables>(GetApplicationListingDocument, variables, options);
}
export function useGetApplicationListingLazyQuery(variables?: GetApplicationListingQueryVariables | VueCompositionApi.Ref<GetApplicationListingQueryVariables> | ReactiveFunction<GetApplicationListingQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetApplicationListingQuery, GetApplicationListingQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationListingQuery, GetApplicationListingQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationListingQuery, GetApplicationListingQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetApplicationListingQuery, GetApplicationListingQueryVariables>(GetApplicationListingDocument, variables, options);
}
export type GetApplicationListingQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetApplicationListingQuery, GetApplicationListingQueryVariables>;
export const InstallListedApplicationDocument = gql`
    mutation InstallListedApplication($listingId: String!) {
  installListedApplication(listingId: $listingId) {
    ...ApplicationListingFields
  }
}
    ${ApplicationListingFieldsFragmentDoc}`;

/**
 * __useInstallListedApplicationMutation__
 *
 * To run a mutation, you first call `useInstallListedApplicationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useInstallListedApplicationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useInstallListedApplicationMutation({
 *   variables: {
 *     listingId: // value for 'listingId'
 *   },
 * });
 */
export function useInstallListedApplicationMutation(options: VueApolloComposable.UseMutationOptions<InstallListedApplicationMutation, InstallListedApplicationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<InstallListedApplicationMutation, InstallListedApplicationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<InstallListedApplicationMutation, InstallListedApplicationMutationVariables>(InstallListedApplicationDocument, options);
}
export type InstallListedApplicationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<InstallListedApplicationMutation, InstallListedApplicationMutationVariables>;
export const UpdateListedApplicationDocument = gql`
    mutation UpdateListedApplication($listingId: String!) {
  updateListedApplication(listingId: $listingId) {
    ...ApplicationListingFields
  }
}
    ${ApplicationListingFieldsFragmentDoc}`;

/**
 * __useUpdateListedApplicationMutation__
 *
 * To run a mutation, you first call `useUpdateListedApplicationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateListedApplicationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateListedApplicationMutation({
 *   variables: {
 *     listingId: // value for 'listingId'
 *   },
 * });
 */
export function useUpdateListedApplicationMutation(options: VueApolloComposable.UseMutationOptions<UpdateListedApplicationMutation, UpdateListedApplicationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateListedApplicationMutation, UpdateListedApplicationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateListedApplicationMutation, UpdateListedApplicationMutationVariables>(UpdateListedApplicationDocument, options);
}
export type UpdateListedApplicationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateListedApplicationMutation, UpdateListedApplicationMutationVariables>;
export const ReinstallListedApplicationDocument = gql`
    mutation ReinstallListedApplication($listingId: String!) {
  reinstallListedApplication(listingId: $listingId) {
    ...ApplicationListingFields
  }
}
    ${ApplicationListingFieldsFragmentDoc}`;

/**
 * __useReinstallListedApplicationMutation__
 *
 * To run a mutation, you first call `useReinstallListedApplicationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReinstallListedApplicationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReinstallListedApplicationMutation({
 *   variables: {
 *     listingId: // value for 'listingId'
 *   },
 * });
 */
export function useReinstallListedApplicationMutation(options: VueApolloComposable.UseMutationOptions<ReinstallListedApplicationMutation, ReinstallListedApplicationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReinstallListedApplicationMutation, ReinstallListedApplicationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReinstallListedApplicationMutation, ReinstallListedApplicationMutationVariables>(ReinstallListedApplicationDocument, options);
}
export type ReinstallListedApplicationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReinstallListedApplicationMutation, ReinstallListedApplicationMutationVariables>;
export const GetApplicationPackagesDocument = gql`
    query GetApplicationPackages {
  applicationPackages {
    ...ApplicationPackageListFields
  }
}
    ${ApplicationPackageListFieldsFragmentDoc}`;

/**
 * __useGetApplicationPackagesQuery__
 *
 * To run a query within a Vue component, call `useGetApplicationPackagesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetApplicationPackagesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetApplicationPackagesQuery();
 */
export function useGetApplicationPackagesQuery(options: VueApolloComposable.UseQueryOptions<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>(GetApplicationPackagesDocument, {}, options);
}
export function useGetApplicationPackagesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>(GetApplicationPackagesDocument, {}, options);
}
export type GetApplicationPackagesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetApplicationPackagesQuery, GetApplicationPackagesQueryVariables>;
export const ImportApplicationPackageDocument = gql`
    mutation ImportApplicationPackage($input: ImportApplicationPackageInput!) {
  importApplicationPackage(input: $input) {
    ...ApplicationPackageListFields
  }
}
    ${ApplicationPackageListFieldsFragmentDoc}`;

/**
 * __useImportApplicationPackageMutation__
 *
 * To run a mutation, you first call `useImportApplicationPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useImportApplicationPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useImportApplicationPackageMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useImportApplicationPackageMutation(options: VueApolloComposable.UseMutationOptions<ImportApplicationPackageMutation, ImportApplicationPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ImportApplicationPackageMutation, ImportApplicationPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ImportApplicationPackageMutation, ImportApplicationPackageMutationVariables>(ImportApplicationPackageDocument, options);
}
export type ImportApplicationPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ImportApplicationPackageMutation, ImportApplicationPackageMutationVariables>;
export const ReloadApplicationPackageDocument = gql`
    mutation ReloadApplicationPackage($packageId: String!) {
  reloadApplicationPackage(packageId: $packageId) {
    ...ApplicationPackageListFields
  }
}
    ${ApplicationPackageListFieldsFragmentDoc}`;

/**
 * __useReloadApplicationPackageMutation__
 *
 * To run a mutation, you first call `useReloadApplicationPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReloadApplicationPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReloadApplicationPackageMutation({
 *   variables: {
 *     packageId: // value for 'packageId'
 *   },
 * });
 */
export function useReloadApplicationPackageMutation(options: VueApolloComposable.UseMutationOptions<ReloadApplicationPackageMutation, ReloadApplicationPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReloadApplicationPackageMutation, ReloadApplicationPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReloadApplicationPackageMutation, ReloadApplicationPackageMutationVariables>(ReloadApplicationPackageDocument, options);
}
export type ReloadApplicationPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReloadApplicationPackageMutation, ReloadApplicationPackageMutationVariables>;
export const RemoveApplicationPackageDocument = gql`
    mutation RemoveApplicationPackage($packageId: String!) {
  removeApplicationPackage(packageId: $packageId) {
    ...ApplicationPackageListFields
  }
}
    ${ApplicationPackageListFieldsFragmentDoc}`;

/**
 * __useRemoveApplicationPackageMutation__
 *
 * To run a mutation, you first call `useRemoveApplicationPackageMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveApplicationPackageMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveApplicationPackageMutation({
 *   variables: {
 *     packageId: // value for 'packageId'
 *   },
 * });
 */
export function useRemoveApplicationPackageMutation(options: VueApolloComposable.UseMutationOptions<RemoveApplicationPackageMutation, RemoveApplicationPackageMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveApplicationPackageMutation, RemoveApplicationPackageMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveApplicationPackageMutation, RemoveApplicationPackageMutationVariables>(RemoveApplicationPackageDocument, options);
}
export type RemoveApplicationPackageMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveApplicationPackageMutation, RemoveApplicationPackageMutationVariables>;
export const GetGitHubConnectionDocument = gql`
    query GetGitHubConnection {
  githubConnection {
    connected
    login
  }
}
    `;

/**
 * __useGetGitHubConnectionQuery__
 *
 * To run a query within a Vue component, call `useGetGitHubConnectionQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetGitHubConnectionQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetGitHubConnectionQuery();
 */
export function useGetGitHubConnectionQuery(options: VueApolloComposable.UseQueryOptions<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>(GetGitHubConnectionDocument, {}, options);
}
export function useGetGitHubConnectionLazyQuery(options: VueApolloComposable.UseQueryOptions<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>(GetGitHubConnectionDocument, {}, options);
}
export type GetGitHubConnectionQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetGitHubConnectionQuery, GetGitHubConnectionQueryVariables>;
export const ConnectGitHubDocument = gql`
    mutation ConnectGitHub($token: String!) {
  connectGitHub(token: $token) {
    connected
    login
  }
}
    `;

/**
 * __useConnectGitHubMutation__
 *
 * To run a mutation, you first call `useConnectGitHubMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useConnectGitHubMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useConnectGitHubMutation({
 *   variables: {
 *     token: // value for 'token'
 *   },
 * });
 */
export function useConnectGitHubMutation(options: VueApolloComposable.UseMutationOptions<ConnectGitHubMutation, ConnectGitHubMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ConnectGitHubMutation, ConnectGitHubMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ConnectGitHubMutation, ConnectGitHubMutationVariables>(ConnectGitHubDocument, options);
}
export type ConnectGitHubMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ConnectGitHubMutation, ConnectGitHubMutationVariables>;
export const DisconnectGitHubDocument = gql`
    mutation DisconnectGitHub {
  disconnectGitHub {
    connected
    login
  }
}
    `;

/**
 * __useDisconnectGitHubMutation__
 *
 * To run a mutation, you first call `useDisconnectGitHubMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDisconnectGitHubMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDisconnectGitHubMutation();
 */
export function useDisconnectGitHubMutation(options: VueApolloComposable.UseMutationOptions<DisconnectGitHubMutation, DisconnectGitHubMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DisconnectGitHubMutation, DisconnectGitHubMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DisconnectGitHubMutation, DisconnectGitHubMutationVariables>(DisconnectGitHubDocument, options);
}
export type DisconnectGitHubMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DisconnectGitHubMutation, DisconnectGitHubMutationVariables>;
export const CreateAgentDefinitionDocument = gql`
    mutation CreateAgentDefinition($input: CreateAgentDefinitionInput!) {
  createAgentDefinition(input: $input) {
    ...AgentDefinitionMutationFields
  }
}
    ${AgentDefinitionMutationFieldsFragmentDoc}`;

/**
 * __useCreateAgentDefinitionMutation__
 *
 * To run a mutation, you first call `useCreateAgentDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateAgentDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateAgentDefinitionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateAgentDefinitionMutation(options: VueApolloComposable.UseMutationOptions<CreateAgentDefinitionMutation, CreateAgentDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateAgentDefinitionMutation, CreateAgentDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateAgentDefinitionMutation, CreateAgentDefinitionMutationVariables>(CreateAgentDefinitionDocument, options);
}
export type CreateAgentDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateAgentDefinitionMutation, CreateAgentDefinitionMutationVariables>;
export const UpdateAgentDefinitionDocument = gql`
    mutation UpdateAgentDefinition($input: UpdateAgentDefinitionInput!) {
  updateAgentDefinition(input: $input) {
    ...AgentDefinitionMutationFields
  }
}
    ${AgentDefinitionMutationFieldsFragmentDoc}`;

/**
 * __useUpdateAgentDefinitionMutation__
 *
 * To run a mutation, you first call `useUpdateAgentDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAgentDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateAgentDefinitionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateAgentDefinitionMutation(options: VueApolloComposable.UseMutationOptions<UpdateAgentDefinitionMutation, UpdateAgentDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateAgentDefinitionMutation, UpdateAgentDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateAgentDefinitionMutation, UpdateAgentDefinitionMutationVariables>(UpdateAgentDefinitionDocument, options);
}
export type UpdateAgentDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateAgentDefinitionMutation, UpdateAgentDefinitionMutationVariables>;
export const ResetAgentPersonalSettingDocument = gql`
    mutation ResetAgentPersonalSetting($definitionId: String!, $setting: PersonalSetting!) {
  resetAgentPersonalSetting(definitionId: $definitionId, setting: $setting) {
    ...AgentDefinitionMutationFields
  }
}
    ${AgentDefinitionMutationFieldsFragmentDoc}`;

/**
 * __useResetAgentPersonalSettingMutation__
 *
 * To run a mutation, you first call `useResetAgentPersonalSettingMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useResetAgentPersonalSettingMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useResetAgentPersonalSettingMutation({
 *   variables: {
 *     definitionId: // value for 'definitionId'
 *     setting: // value for 'setting'
 *   },
 * });
 */
export function useResetAgentPersonalSettingMutation(options: VueApolloComposable.UseMutationOptions<ResetAgentPersonalSettingMutation, ResetAgentPersonalSettingMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ResetAgentPersonalSettingMutation, ResetAgentPersonalSettingMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ResetAgentPersonalSettingMutation, ResetAgentPersonalSettingMutationVariables>(ResetAgentPersonalSettingDocument, options);
}
export type ResetAgentPersonalSettingMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ResetAgentPersonalSettingMutation, ResetAgentPersonalSettingMutationVariables>;
export const DeleteAgentDefinitionDocument = gql`
    mutation DeleteAgentDefinition($id: String!) {
  deleteAgentDefinition(id: $id) {
    __typename
    success
    message
  }
}
    `;

/**
 * __useDeleteAgentDefinitionMutation__
 *
 * To run a mutation, you first call `useDeleteAgentDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteAgentDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteAgentDefinitionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteAgentDefinitionMutation(options: VueApolloComposable.UseMutationOptions<DeleteAgentDefinitionMutation, DeleteAgentDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteAgentDefinitionMutation, DeleteAgentDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteAgentDefinitionMutation, DeleteAgentDefinitionMutationVariables>(DeleteAgentDefinitionDocument, options);
}
export type DeleteAgentDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteAgentDefinitionMutation, DeleteAgentDefinitionMutationVariables>;
export const TerminateAgentRunDocument = gql`
    mutation TerminateAgentRun($agentRunId: String!) {
  terminateAgentRun(agentRunId: $agentRunId) {
    __typename
    success
    message
  }
}
    `;

/**
 * __useTerminateAgentRunMutation__
 *
 * To run a mutation, you first call `useTerminateAgentRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useTerminateAgentRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useTerminateAgentRunMutation({
 *   variables: {
 *     agentRunId: // value for 'agentRunId'
 *   },
 * });
 */
export function useTerminateAgentRunMutation(options: VueApolloComposable.UseMutationOptions<TerminateAgentRunMutation, TerminateAgentRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<TerminateAgentRunMutation, TerminateAgentRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<TerminateAgentRunMutation, TerminateAgentRunMutationVariables>(TerminateAgentRunDocument, options);
}
export type TerminateAgentRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<TerminateAgentRunMutation, TerminateAgentRunMutationVariables>;
export const PrepareAgentRunDocument = gql`
    mutation PrepareAgentRun($input: CreateAgentRunInput!) {
  prepareAgentRun(input: $input) {
    success
    message
    runId
    activationState
    preparedExpiresAt
  }
}
    `;

/**
 * __usePrepareAgentRunMutation__
 *
 * To run a mutation, you first call `usePrepareAgentRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `usePrepareAgentRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = usePrepareAgentRunMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function usePrepareAgentRunMutation(options: VueApolloComposable.UseMutationOptions<PrepareAgentRunMutation, PrepareAgentRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<PrepareAgentRunMutation, PrepareAgentRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<PrepareAgentRunMutation, PrepareAgentRunMutationVariables>(PrepareAgentRunDocument, options);
}
export type PrepareAgentRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<PrepareAgentRunMutation, PrepareAgentRunMutationVariables>;
export const CancelPreparedAgentRunDocument = gql`
    mutation CancelPreparedAgentRun($agentRunId: String!) {
  cancelPreparedAgentRun(agentRunId: $agentRunId) {
    success
    message
  }
}
    `;

/**
 * __useCancelPreparedAgentRunMutation__
 *
 * To run a mutation, you first call `useCancelPreparedAgentRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCancelPreparedAgentRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCancelPreparedAgentRunMutation({
 *   variables: {
 *     agentRunId: // value for 'agentRunId'
 *   },
 * });
 */
export function useCancelPreparedAgentRunMutation(options: VueApolloComposable.UseMutationOptions<CancelPreparedAgentRunMutation, CancelPreparedAgentRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CancelPreparedAgentRunMutation, CancelPreparedAgentRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CancelPreparedAgentRunMutation, CancelPreparedAgentRunMutationVariables>(CancelPreparedAgentRunDocument, options);
}
export type CancelPreparedAgentRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CancelPreparedAgentRunMutation, CancelPreparedAgentRunMutationVariables>;
export const CreateAgentOrgDefinitionDocument = gql`
    mutation CreateAgentOrgDefinition($input: CreateAgentOrgDefinitionInput!) {
  createAgentOrgDefinition(input: $input) {
    ...AgentOrgDefinitionFields
  }
}
    ${AgentOrgDefinitionFieldsFragmentDoc}`;

/**
 * __useCreateAgentOrgDefinitionMutation__
 *
 * To run a mutation, you first call `useCreateAgentOrgDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateAgentOrgDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateAgentOrgDefinitionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateAgentOrgDefinitionMutation(options: VueApolloComposable.UseMutationOptions<CreateAgentOrgDefinitionMutation, CreateAgentOrgDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateAgentOrgDefinitionMutation, CreateAgentOrgDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateAgentOrgDefinitionMutation, CreateAgentOrgDefinitionMutationVariables>(CreateAgentOrgDefinitionDocument, options);
}
export type CreateAgentOrgDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateAgentOrgDefinitionMutation, CreateAgentOrgDefinitionMutationVariables>;
export const UpdateAgentOrgDefinitionDocument = gql`
    mutation UpdateAgentOrgDefinition($input: UpdateAgentOrgDefinitionInput!) {
  updateAgentOrgDefinition(input: $input) {
    ...AgentOrgDefinitionFields
  }
}
    ${AgentOrgDefinitionFieldsFragmentDoc}`;

/**
 * __useUpdateAgentOrgDefinitionMutation__
 *
 * To run a mutation, you first call `useUpdateAgentOrgDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAgentOrgDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateAgentOrgDefinitionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateAgentOrgDefinitionMutation(options: VueApolloComposable.UseMutationOptions<UpdateAgentOrgDefinitionMutation, UpdateAgentOrgDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateAgentOrgDefinitionMutation, UpdateAgentOrgDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateAgentOrgDefinitionMutation, UpdateAgentOrgDefinitionMutationVariables>(UpdateAgentOrgDefinitionDocument, options);
}
export type UpdateAgentOrgDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateAgentOrgDefinitionMutation, UpdateAgentOrgDefinitionMutationVariables>;
export const ResetAgentOrgPersonalSettingDocument = gql`
    mutation ResetAgentOrgPersonalSetting($definitionId: String!, $setting: PersonalSetting!) {
  resetAgentOrgPersonalSetting(definitionId: $definitionId, setting: $setting) {
    ...AgentOrgDefinitionFields
  }
}
    ${AgentOrgDefinitionFieldsFragmentDoc}`;

/**
 * __useResetAgentOrgPersonalSettingMutation__
 *
 * To run a mutation, you first call `useResetAgentOrgPersonalSettingMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useResetAgentOrgPersonalSettingMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useResetAgentOrgPersonalSettingMutation({
 *   variables: {
 *     definitionId: // value for 'definitionId'
 *     setting: // value for 'setting'
 *   },
 * });
 */
export function useResetAgentOrgPersonalSettingMutation(options: VueApolloComposable.UseMutationOptions<ResetAgentOrgPersonalSettingMutation, ResetAgentOrgPersonalSettingMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ResetAgentOrgPersonalSettingMutation, ResetAgentOrgPersonalSettingMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ResetAgentOrgPersonalSettingMutation, ResetAgentOrgPersonalSettingMutationVariables>(ResetAgentOrgPersonalSettingDocument, options);
}
export type ResetAgentOrgPersonalSettingMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ResetAgentOrgPersonalSettingMutation, ResetAgentOrgPersonalSettingMutationVariables>;
export const DeleteAgentOrgDefinitionDocument = gql`
    mutation DeleteAgentOrgDefinition($id: String!) {
  deleteAgentOrgDefinition(id: $id)
}
    `;

/**
 * __useDeleteAgentOrgDefinitionMutation__
 *
 * To run a mutation, you first call `useDeleteAgentOrgDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteAgentOrgDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteAgentOrgDefinitionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteAgentOrgDefinitionMutation(options: VueApolloComposable.UseMutationOptions<DeleteAgentOrgDefinitionMutation, DeleteAgentOrgDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteAgentOrgDefinitionMutation, DeleteAgentOrgDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteAgentOrgDefinitionMutation, DeleteAgentOrgDefinitionMutationVariables>(DeleteAgentOrgDefinitionDocument, options);
}
export type DeleteAgentOrgDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteAgentOrgDefinitionMutation, DeleteAgentOrgDefinitionMutationVariables>;
export const CreateAgentOrgRunDocument = gql`
    mutation CreateAgentOrgRun($input: CreateAgentOrgRunInput!) {
  createAgentOrgRun(input: $input) {
    success
    message
    agentOrgRunId
  }
}
    `;

/**
 * __useCreateAgentOrgRunMutation__
 *
 * To run a mutation, you first call `useCreateAgentOrgRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateAgentOrgRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateAgentOrgRunMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateAgentOrgRunMutation(options: VueApolloComposable.UseMutationOptions<CreateAgentOrgRunMutation, CreateAgentOrgRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateAgentOrgRunMutation, CreateAgentOrgRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateAgentOrgRunMutation, CreateAgentOrgRunMutationVariables>(CreateAgentOrgRunDocument, options);
}
export type CreateAgentOrgRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateAgentOrgRunMutation, CreateAgentOrgRunMutationVariables>;
export const TerminateAgentOrgRunDocument = gql`
    mutation TerminateAgentOrgRun($agentOrgRunId: String!) {
  terminateAgentOrgRun(agentOrgRunId: $agentOrgRunId) {
    success
    message
    agentOrgRunId
  }
}
    `;

/**
 * __useTerminateAgentOrgRunMutation__
 *
 * To run a mutation, you first call `useTerminateAgentOrgRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useTerminateAgentOrgRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useTerminateAgentOrgRunMutation({
 *   variables: {
 *     agentOrgRunId: // value for 'agentOrgRunId'
 *   },
 * });
 */
export function useTerminateAgentOrgRunMutation(options: VueApolloComposable.UseMutationOptions<TerminateAgentOrgRunMutation, TerminateAgentOrgRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<TerminateAgentOrgRunMutation, TerminateAgentOrgRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<TerminateAgentOrgRunMutation, TerminateAgentOrgRunMutationVariables>(TerminateAgentOrgRunDocument, options);
}
export type TerminateAgentOrgRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<TerminateAgentOrgRunMutation, TerminateAgentOrgRunMutationVariables>;
export const UpdateStoppedAgentOrgRunConfigDocument = gql`
    mutation UpdateStoppedAgentOrgRunConfig($input: UpdateStoppedAgentOrgRunConfigInput!) {
  updateStoppedAgentOrgRunConfig(input: $input) {
    success
    outcome
    message
    isActive
    editability {
      editable
      reason
    }
    fieldErrors {
      path
      message
    }
    canonical
  }
}
    `;

/**
 * __useUpdateStoppedAgentOrgRunConfigMutation__
 *
 * To run a mutation, you first call `useUpdateStoppedAgentOrgRunConfigMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateStoppedAgentOrgRunConfigMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateStoppedAgentOrgRunConfigMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateStoppedAgentOrgRunConfigMutation(options: VueApolloComposable.UseMutationOptions<UpdateStoppedAgentOrgRunConfigMutation, UpdateStoppedAgentOrgRunConfigMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateStoppedAgentOrgRunConfigMutation, UpdateStoppedAgentOrgRunConfigMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateStoppedAgentOrgRunConfigMutation, UpdateStoppedAgentOrgRunConfigMutationVariables>(UpdateStoppedAgentOrgRunConfigDocument, options);
}
export type UpdateStoppedAgentOrgRunConfigMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateStoppedAgentOrgRunConfigMutation, UpdateStoppedAgentOrgRunConfigMutationVariables>;
export const ArchiveStoredAgentOrgRunDocument = gql`
    mutation ArchiveStoredAgentOrgRun($orgRunId: String!) {
  archiveStoredAgentOrgRun(orgRunId: $orgRunId) {
    success
    message
    orgRunId
  }
}
    `;

/**
 * __useArchiveStoredAgentOrgRunMutation__
 *
 * To run a mutation, you first call `useArchiveStoredAgentOrgRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useArchiveStoredAgentOrgRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useArchiveStoredAgentOrgRunMutation({
 *   variables: {
 *     orgRunId: // value for 'orgRunId'
 *   },
 * });
 */
export function useArchiveStoredAgentOrgRunMutation(options: VueApolloComposable.UseMutationOptions<ArchiveStoredAgentOrgRunMutation, ArchiveStoredAgentOrgRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ArchiveStoredAgentOrgRunMutation, ArchiveStoredAgentOrgRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ArchiveStoredAgentOrgRunMutation, ArchiveStoredAgentOrgRunMutationVariables>(ArchiveStoredAgentOrgRunDocument, options);
}
export type ArchiveStoredAgentOrgRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ArchiveStoredAgentOrgRunMutation, ArchiveStoredAgentOrgRunMutationVariables>;
export const DeleteStoredAgentOrgRunDocument = gql`
    mutation DeleteStoredAgentOrgRun($orgRunId: String!) {
  deleteStoredAgentOrgRun(orgRunId: $orgRunId) {
    success
    message
    orgRunId
  }
}
    `;

/**
 * __useDeleteStoredAgentOrgRunMutation__
 *
 * To run a mutation, you first call `useDeleteStoredAgentOrgRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteStoredAgentOrgRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteStoredAgentOrgRunMutation({
 *   variables: {
 *     orgRunId: // value for 'orgRunId'
 *   },
 * });
 */
export function useDeleteStoredAgentOrgRunMutation(options: VueApolloComposable.UseMutationOptions<DeleteStoredAgentOrgRunMutation, DeleteStoredAgentOrgRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteStoredAgentOrgRunMutation, DeleteStoredAgentOrgRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteStoredAgentOrgRunMutation, DeleteStoredAgentOrgRunMutationVariables>(DeleteStoredAgentOrgRunDocument, options);
}
export type DeleteStoredAgentOrgRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteStoredAgentOrgRunMutation, DeleteStoredAgentOrgRunMutationVariables>;
export const ReloadAgentPackageDefinitionsDocument = gql`
    mutation ReloadAgentPackageDefinitions {
  reloadAgentPackageDefinitions
}
    `;

/**
 * __useReloadAgentPackageDefinitionsMutation__
 *
 * To run a mutation, you first call `useReloadAgentPackageDefinitionsMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReloadAgentPackageDefinitionsMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReloadAgentPackageDefinitionsMutation();
 */
export function useReloadAgentPackageDefinitionsMutation(options: VueApolloComposable.UseMutationOptions<ReloadAgentPackageDefinitionsMutation, ReloadAgentPackageDefinitionsMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReloadAgentPackageDefinitionsMutation, ReloadAgentPackageDefinitionsMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReloadAgentPackageDefinitionsMutation, ReloadAgentPackageDefinitionsMutationVariables>(ReloadAgentPackageDefinitionsDocument, options);
}
export type ReloadAgentPackageDefinitionsMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReloadAgentPackageDefinitionsMutation, ReloadAgentPackageDefinitionsMutationVariables>;
export const CheckAgentRuntimesDocument = gql`
    mutation CheckAgentRuntimes {
  checkAgentRuntimes
}
    `;

/**
 * __useCheckAgentRuntimesMutation__
 *
 * To run a mutation, you first call `useCheckAgentRuntimesMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCheckAgentRuntimesMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCheckAgentRuntimesMutation();
 */
export function useCheckAgentRuntimesMutation(options: VueApolloComposable.UseMutationOptions<CheckAgentRuntimesMutation, CheckAgentRuntimesMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CheckAgentRuntimesMutation, CheckAgentRuntimesMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CheckAgentRuntimesMutation, CheckAgentRuntimesMutationVariables>(CheckAgentRuntimesDocument, options);
}
export type CheckAgentRuntimesMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CheckAgentRuntimesMutation, CheckAgentRuntimesMutationVariables>;
export const UpdateAgentRuntimeDocument = gql`
    mutation UpdateAgentRuntime($runtimeKind: String!) {
  updateAgentRuntime(runtimeKind: $runtimeKind)
}
    `;

/**
 * __useUpdateAgentRuntimeMutation__
 *
 * To run a mutation, you first call `useUpdateAgentRuntimeMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAgentRuntimeMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateAgentRuntimeMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *   },
 * });
 */
export function useUpdateAgentRuntimeMutation(options: VueApolloComposable.UseMutationOptions<UpdateAgentRuntimeMutation, UpdateAgentRuntimeMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateAgentRuntimeMutation, UpdateAgentRuntimeMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateAgentRuntimeMutation, UpdateAgentRuntimeMutationVariables>(UpdateAgentRuntimeDocument, options);
}
export type UpdateAgentRuntimeMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateAgentRuntimeMutation, UpdateAgentRuntimeMutationVariables>;
export const SwitchAgentRuntimeChannelDocument = gql`
    mutation SwitchAgentRuntimeChannel($runtimeKind: String!) {
  switchAgentRuntimeChannel(runtimeKind: $runtimeKind)
}
    `;

/**
 * __useSwitchAgentRuntimeChannelMutation__
 *
 * To run a mutation, you first call `useSwitchAgentRuntimeChannelMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSwitchAgentRuntimeChannelMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSwitchAgentRuntimeChannelMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *   },
 * });
 */
export function useSwitchAgentRuntimeChannelMutation(options: VueApolloComposable.UseMutationOptions<SwitchAgentRuntimeChannelMutation, SwitchAgentRuntimeChannelMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SwitchAgentRuntimeChannelMutation, SwitchAgentRuntimeChannelMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SwitchAgentRuntimeChannelMutation, SwitchAgentRuntimeChannelMutationVariables>(SwitchAgentRuntimeChannelDocument, options);
}
export type SwitchAgentRuntimeChannelMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SwitchAgentRuntimeChannelMutation, SwitchAgentRuntimeChannelMutationVariables>;
export const AddAgentRuntimeAccountDocument = gql`
    mutation AddAgentRuntimeAccount($runtimeKind: String!) {
  addAgentRuntimeAccount(runtimeKind: $runtimeKind) {
    code
    accountId
  }
}
    `;

/**
 * __useAddAgentRuntimeAccountMutation__
 *
 * To run a mutation, you first call `useAddAgentRuntimeAccountMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useAddAgentRuntimeAccountMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useAddAgentRuntimeAccountMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *   },
 * });
 */
export function useAddAgentRuntimeAccountMutation(options: VueApolloComposable.UseMutationOptions<AddAgentRuntimeAccountMutation, AddAgentRuntimeAccountMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<AddAgentRuntimeAccountMutation, AddAgentRuntimeAccountMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<AddAgentRuntimeAccountMutation, AddAgentRuntimeAccountMutationVariables>(AddAgentRuntimeAccountDocument, options);
}
export type AddAgentRuntimeAccountMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<AddAgentRuntimeAccountMutation, AddAgentRuntimeAccountMutationVariables>;
export const UseAgentRuntimeAccountDocument = gql`
    mutation UseAgentRuntimeAccount($runtimeKind: String!, $accountId: String!) {
  useAgentRuntimeAccount(runtimeKind: $runtimeKind, accountId: $accountId) {
    code
    workingAgentsStopped
    agentsNotStopped
  }
}
    `;

/**
 * __useUseAgentRuntimeAccountMutation__
 *
 * To run a mutation, you first call `useUseAgentRuntimeAccountMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUseAgentRuntimeAccountMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUseAgentRuntimeAccountMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *     accountId: // value for 'accountId'
 *   },
 * });
 */
export function useUseAgentRuntimeAccountMutation(options: VueApolloComposable.UseMutationOptions<UseAgentRuntimeAccountMutation, UseAgentRuntimeAccountMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UseAgentRuntimeAccountMutation, UseAgentRuntimeAccountMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UseAgentRuntimeAccountMutation, UseAgentRuntimeAccountMutationVariables>(UseAgentRuntimeAccountDocument, options);
}
export type UseAgentRuntimeAccountMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UseAgentRuntimeAccountMutation, UseAgentRuntimeAccountMutationVariables>;
export const RemoveAgentRuntimeAccountDocument = gql`
    mutation RemoveAgentRuntimeAccount($runtimeKind: String!, $accountId: String!) {
  removeAgentRuntimeAccount(runtimeKind: $runtimeKind, accountId: $accountId) {
    code
    accountId
  }
}
    `;

/**
 * __useRemoveAgentRuntimeAccountMutation__
 *
 * To run a mutation, you first call `useRemoveAgentRuntimeAccountMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveAgentRuntimeAccountMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveAgentRuntimeAccountMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *     accountId: // value for 'accountId'
 *   },
 * });
 */
export function useRemoveAgentRuntimeAccountMutation(options: VueApolloComposable.UseMutationOptions<RemoveAgentRuntimeAccountMutation, RemoveAgentRuntimeAccountMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveAgentRuntimeAccountMutation, RemoveAgentRuntimeAccountMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveAgentRuntimeAccountMutation, RemoveAgentRuntimeAccountMutationVariables>(RemoveAgentRuntimeAccountDocument, options);
}
export type RemoveAgentRuntimeAccountMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveAgentRuntimeAccountMutation, RemoveAgentRuntimeAccountMutationVariables>;
export const StartAgentRuntimeSignInDocument = gql`
    mutation StartAgentRuntimeSignIn($runtimeKind: String!, $accountId: String!) {
  startAgentRuntimeSignIn(runtimeKind: $runtimeKind, accountId: $accountId) {
    code
    accountId
  }
}
    `;

/**
 * __useStartAgentRuntimeSignInMutation__
 *
 * To run a mutation, you first call `useStartAgentRuntimeSignInMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useStartAgentRuntimeSignInMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useStartAgentRuntimeSignInMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *     accountId: // value for 'accountId'
 *   },
 * });
 */
export function useStartAgentRuntimeSignInMutation(options: VueApolloComposable.UseMutationOptions<StartAgentRuntimeSignInMutation, StartAgentRuntimeSignInMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<StartAgentRuntimeSignInMutation, StartAgentRuntimeSignInMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<StartAgentRuntimeSignInMutation, StartAgentRuntimeSignInMutationVariables>(StartAgentRuntimeSignInDocument, options);
}
export type StartAgentRuntimeSignInMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<StartAgentRuntimeSignInMutation, StartAgentRuntimeSignInMutationVariables>;
export const EndAgentRuntimeSignInDocument = gql`
    mutation EndAgentRuntimeSignIn($runtimeKind: String!) {
  endAgentRuntimeSignIn(runtimeKind: $runtimeKind) {
    code
    accountId
  }
}
    `;

/**
 * __useEndAgentRuntimeSignInMutation__
 *
 * To run a mutation, you first call `useEndAgentRuntimeSignInMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useEndAgentRuntimeSignInMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useEndAgentRuntimeSignInMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *   },
 * });
 */
export function useEndAgentRuntimeSignInMutation(options: VueApolloComposable.UseMutationOptions<EndAgentRuntimeSignInMutation, EndAgentRuntimeSignInMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<EndAgentRuntimeSignInMutation, EndAgentRuntimeSignInMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<EndAgentRuntimeSignInMutation, EndAgentRuntimeSignInMutationVariables>(EndAgentRuntimeSignInDocument, options);
}
export type EndAgentRuntimeSignInMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<EndAgentRuntimeSignInMutation, EndAgentRuntimeSignInMutationVariables>;
export const CreateAgentTeamDefinitionDocument = gql`
    mutation CreateAgentTeamDefinition($input: CreateAgentTeamDefinitionInput!) {
  createAgentTeamDefinition(input: $input) {
    ...AgentTeamDefinitionMutationFields
  }
}
    ${AgentTeamDefinitionMutationFieldsFragmentDoc}`;

/**
 * __useCreateAgentTeamDefinitionMutation__
 *
 * To run a mutation, you first call `useCreateAgentTeamDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateAgentTeamDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateAgentTeamDefinitionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateAgentTeamDefinitionMutation(options: VueApolloComposable.UseMutationOptions<CreateAgentTeamDefinitionMutation, CreateAgentTeamDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateAgentTeamDefinitionMutation, CreateAgentTeamDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateAgentTeamDefinitionMutation, CreateAgentTeamDefinitionMutationVariables>(CreateAgentTeamDefinitionDocument, options);
}
export type CreateAgentTeamDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateAgentTeamDefinitionMutation, CreateAgentTeamDefinitionMutationVariables>;
export const UpdateAgentTeamDefinitionDocument = gql`
    mutation UpdateAgentTeamDefinition($input: UpdateAgentTeamDefinitionInput!) {
  updateAgentTeamDefinition(input: $input) {
    ...AgentTeamDefinitionMutationFields
  }
}
    ${AgentTeamDefinitionMutationFieldsFragmentDoc}`;

/**
 * __useUpdateAgentTeamDefinitionMutation__
 *
 * To run a mutation, you first call `useUpdateAgentTeamDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAgentTeamDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateAgentTeamDefinitionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateAgentTeamDefinitionMutation(options: VueApolloComposable.UseMutationOptions<UpdateAgentTeamDefinitionMutation, UpdateAgentTeamDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateAgentTeamDefinitionMutation, UpdateAgentTeamDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateAgentTeamDefinitionMutation, UpdateAgentTeamDefinitionMutationVariables>(UpdateAgentTeamDefinitionDocument, options);
}
export type UpdateAgentTeamDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateAgentTeamDefinitionMutation, UpdateAgentTeamDefinitionMutationVariables>;
export const ResetAgentTeamPersonalSettingDocument = gql`
    mutation ResetAgentTeamPersonalSetting($definitionId: String!, $setting: PersonalSetting!) {
  resetAgentTeamPersonalSetting(definitionId: $definitionId, setting: $setting) {
    ...AgentTeamDefinitionMutationFields
  }
}
    ${AgentTeamDefinitionMutationFieldsFragmentDoc}`;

/**
 * __useResetAgentTeamPersonalSettingMutation__
 *
 * To run a mutation, you first call `useResetAgentTeamPersonalSettingMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useResetAgentTeamPersonalSettingMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useResetAgentTeamPersonalSettingMutation({
 *   variables: {
 *     definitionId: // value for 'definitionId'
 *     setting: // value for 'setting'
 *   },
 * });
 */
export function useResetAgentTeamPersonalSettingMutation(options: VueApolloComposable.UseMutationOptions<ResetAgentTeamPersonalSettingMutation, ResetAgentTeamPersonalSettingMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ResetAgentTeamPersonalSettingMutation, ResetAgentTeamPersonalSettingMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ResetAgentTeamPersonalSettingMutation, ResetAgentTeamPersonalSettingMutationVariables>(ResetAgentTeamPersonalSettingDocument, options);
}
export type ResetAgentTeamPersonalSettingMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ResetAgentTeamPersonalSettingMutation, ResetAgentTeamPersonalSettingMutationVariables>;
export const DeleteAgentTeamDefinitionDocument = gql`
    mutation DeleteAgentTeamDefinition($id: String!) {
  deleteAgentTeamDefinition(id: $id) {
    __typename
    success
    message
  }
}
    `;

/**
 * __useDeleteAgentTeamDefinitionMutation__
 *
 * To run a mutation, you first call `useDeleteAgentTeamDefinitionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteAgentTeamDefinitionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteAgentTeamDefinitionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteAgentTeamDefinitionMutation(options: VueApolloComposable.UseMutationOptions<DeleteAgentTeamDefinitionMutation, DeleteAgentTeamDefinitionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteAgentTeamDefinitionMutation, DeleteAgentTeamDefinitionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteAgentTeamDefinitionMutation, DeleteAgentTeamDefinitionMutationVariables>(DeleteAgentTeamDefinitionDocument, options);
}
export type DeleteAgentTeamDefinitionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteAgentTeamDefinitionMutation, DeleteAgentTeamDefinitionMutationVariables>;
export const CreateAgentTeamRunDocument = gql`
    mutation CreateAgentTeamRun($input: CreateAgentTeamRunInput!) {
  createAgentTeamRun(input: $input) {
    __typename
    success
    message
    teamRunId
  }
}
    `;

/**
 * __useCreateAgentTeamRunMutation__
 *
 * To run a mutation, you first call `useCreateAgentTeamRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateAgentTeamRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateAgentTeamRunMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateAgentTeamRunMutation(options: VueApolloComposable.UseMutationOptions<CreateAgentTeamRunMutation, CreateAgentTeamRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateAgentTeamRunMutation, CreateAgentTeamRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateAgentTeamRunMutation, CreateAgentTeamRunMutationVariables>(CreateAgentTeamRunDocument, options);
}
export type CreateAgentTeamRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateAgentTeamRunMutation, CreateAgentTeamRunMutationVariables>;
export const TerminateAgentTeamRunDocument = gql`
    mutation TerminateAgentTeamRun($teamRunId: String!) {
  terminateAgentTeamRun(teamRunId: $teamRunId) {
    __typename
    success
    message
  }
}
    `;

/**
 * __useTerminateAgentTeamRunMutation__
 *
 * To run a mutation, you first call `useTerminateAgentTeamRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useTerminateAgentTeamRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useTerminateAgentTeamRunMutation({
 *   variables: {
 *     teamRunId: // value for 'teamRunId'
 *   },
 * });
 */
export function useTerminateAgentTeamRunMutation(options: VueApolloComposable.UseMutationOptions<TerminateAgentTeamRunMutation, TerminateAgentTeamRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<TerminateAgentTeamRunMutation, TerminateAgentTeamRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<TerminateAgentTeamRunMutation, TerminateAgentTeamRunMutationVariables>(TerminateAgentTeamRunDocument, options);
}
export type TerminateAgentTeamRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<TerminateAgentTeamRunMutation, TerminateAgentTeamRunMutationVariables>;
export const UpdateTeamRunSelectionsDocument = gql`
    mutation UpdateTeamRunSelections($input: UpdateTeamRunSelectionsInput!) {
  updateTeamRunSelections(input: $input) {
    success
    outcome
    message
    isActive
    editability {
      editable
      reason
    }
    canonicalExecutionTree
    fieldErrors {
      path
      message
    }
  }
}
    `;

/**
 * __useUpdateTeamRunSelectionsMutation__
 *
 * To run a mutation, you first call `useUpdateTeamRunSelectionsMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateTeamRunSelectionsMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateTeamRunSelectionsMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateTeamRunSelectionsMutation(options: VueApolloComposable.UseMutationOptions<UpdateTeamRunSelectionsMutation, UpdateTeamRunSelectionsMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateTeamRunSelectionsMutation, UpdateTeamRunSelectionsMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateTeamRunSelectionsMutation, UpdateTeamRunSelectionsMutationVariables>(UpdateTeamRunSelectionsDocument, options);
}
export type UpdateTeamRunSelectionsMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateTeamRunSelectionsMutation, UpdateTeamRunSelectionsMutationVariables>;
export const StopTeamRunMemberDocument = gql`
    mutation StopTeamRunMember($teamRunId: String!, $memberRunId: String!) {
  stopTeamRunMember(teamRunId: $teamRunId, memberRunId: $memberRunId) {
    success
    message
    code
  }
}
    `;

/**
 * __useStopTeamRunMemberMutation__
 *
 * To run a mutation, you first call `useStopTeamRunMemberMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useStopTeamRunMemberMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useStopTeamRunMemberMutation({
 *   variables: {
 *     teamRunId: // value for 'teamRunId'
 *     memberRunId: // value for 'memberRunId'
 *   },
 * });
 */
export function useStopTeamRunMemberMutation(options: VueApolloComposable.UseMutationOptions<StopTeamRunMemberMutation, StopTeamRunMemberMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<StopTeamRunMemberMutation, StopTeamRunMemberMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<StopTeamRunMemberMutation, StopTeamRunMemberMutationVariables>(StopTeamRunMemberDocument, options);
}
export type StopTeamRunMemberMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<StopTeamRunMemberMutation, StopTeamRunMemberMutationVariables>;
export const RunAppDataMigrationDocument = gql`
    mutation RunAppDataMigration($migrationId: String!) {
  runAppDataMigration(migrationId: $migrationId) {
    success
    message
    migration {
      migrationId
      displayName
      description
      status
      requiredOnStartup
      recoveryAction
      canRetry
      attempts
      startedAt
      completedAt
      summary
      errorMessage
      logPath
    }
  }
}
    `;

/**
 * __useRunAppDataMigrationMutation__
 *
 * To run a mutation, you first call `useRunAppDataMigrationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRunAppDataMigrationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRunAppDataMigrationMutation({
 *   variables: {
 *     migrationId: // value for 'migrationId'
 *   },
 * });
 */
export function useRunAppDataMigrationMutation(options: VueApolloComposable.UseMutationOptions<RunAppDataMigrationMutation, RunAppDataMigrationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RunAppDataMigrationMutation, RunAppDataMigrationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RunAppDataMigrationMutation, RunAppDataMigrationMutationVariables>(RunAppDataMigrationDocument, options);
}
export type RunAppDataMigrationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RunAppDataMigrationMutation, RunAppDataMigrationMutationVariables>;
export const RetryEmbeddingModelDocument = gql`
    mutation RetryEmbeddingModel {
  retryEmbeddingModel
}
    `;

/**
 * __useRetryEmbeddingModelMutation__
 *
 * To run a mutation, you first call `useRetryEmbeddingModelMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRetryEmbeddingModelMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRetryEmbeddingModelMutation();
 */
export function useRetryEmbeddingModelMutation(options: VueApolloComposable.UseMutationOptions<RetryEmbeddingModelMutation, RetryEmbeddingModelMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RetryEmbeddingModelMutation, RetryEmbeddingModelMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RetryEmbeddingModelMutation, RetryEmbeddingModelMutationVariables>(RetryEmbeddingModelDocument, options);
}
export type RetryEmbeddingModelMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RetryEmbeddingModelMutation, RetryEmbeddingModelMutationVariables>;
export const DownloadEmbeddingModelDocument = gql`
    mutation DownloadEmbeddingModel($modelId: String!) {
  downloadEmbeddingModel(modelId: $modelId)
}
    `;

/**
 * __useDownloadEmbeddingModelMutation__
 *
 * To run a mutation, you first call `useDownloadEmbeddingModelMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDownloadEmbeddingModelMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDownloadEmbeddingModelMutation({
 *   variables: {
 *     modelId: // value for 'modelId'
 *   },
 * });
 */
export function useDownloadEmbeddingModelMutation(options: VueApolloComposable.UseMutationOptions<DownloadEmbeddingModelMutation, DownloadEmbeddingModelMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DownloadEmbeddingModelMutation, DownloadEmbeddingModelMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DownloadEmbeddingModelMutation, DownloadEmbeddingModelMutationVariables>(DownloadEmbeddingModelDocument, options);
}
export type DownloadEmbeddingModelMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DownloadEmbeddingModelMutation, DownloadEmbeddingModelMutationVariables>;
export const CancelEmbeddingModelDownloadDocument = gql`
    mutation CancelEmbeddingModelDownload($modelId: String!) {
  cancelEmbeddingModelDownload(modelId: $modelId)
}
    `;

/**
 * __useCancelEmbeddingModelDownloadMutation__
 *
 * To run a mutation, you first call `useCancelEmbeddingModelDownloadMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCancelEmbeddingModelDownloadMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCancelEmbeddingModelDownloadMutation({
 *   variables: {
 *     modelId: // value for 'modelId'
 *   },
 * });
 */
export function useCancelEmbeddingModelDownloadMutation(options: VueApolloComposable.UseMutationOptions<CancelEmbeddingModelDownloadMutation, CancelEmbeddingModelDownloadMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CancelEmbeddingModelDownloadMutation, CancelEmbeddingModelDownloadMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CancelEmbeddingModelDownloadMutation, CancelEmbeddingModelDownloadMutationVariables>(CancelEmbeddingModelDownloadDocument, options);
}
export type CancelEmbeddingModelDownloadMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CancelEmbeddingModelDownloadMutation, CancelEmbeddingModelDownloadMutationVariables>;
export const RemoveEmbeddingModelDocument = gql`
    mutation RemoveEmbeddingModel($modelId: String!) {
  removeEmbeddingModel(modelId: $modelId)
}
    `;

/**
 * __useRemoveEmbeddingModelMutation__
 *
 * To run a mutation, you first call `useRemoveEmbeddingModelMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveEmbeddingModelMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveEmbeddingModelMutation({
 *   variables: {
 *     modelId: // value for 'modelId'
 *   },
 * });
 */
export function useRemoveEmbeddingModelMutation(options: VueApolloComposable.UseMutationOptions<RemoveEmbeddingModelMutation, RemoveEmbeddingModelMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveEmbeddingModelMutation, RemoveEmbeddingModelMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveEmbeddingModelMutation, RemoveEmbeddingModelMutationVariables>(RemoveEmbeddingModelDocument, options);
}
export type RemoveEmbeddingModelMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveEmbeddingModelMutation, RemoveEmbeddingModelMutationVariables>;
export const UseEmbeddingModelDocument = gql`
    mutation UseEmbeddingModel($modelId: String!) {
  useEmbeddingModel(modelId: $modelId)
}
    `;

/**
 * __useUseEmbeddingModelMutation__
 *
 * To run a mutation, you first call `useUseEmbeddingModelMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUseEmbeddingModelMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUseEmbeddingModelMutation({
 *   variables: {
 *     modelId: // value for 'modelId'
 *   },
 * });
 */
export function useUseEmbeddingModelMutation(options: VueApolloComposable.UseMutationOptions<UseEmbeddingModelMutation, UseEmbeddingModelMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UseEmbeddingModelMutation, UseEmbeddingModelMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UseEmbeddingModelMutation, UseEmbeddingModelMutationVariables>(UseEmbeddingModelDocument, options);
}
export type UseEmbeddingModelMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UseEmbeddingModelMutation, UseEmbeddingModelMutationVariables>;
export const IndexProjectTasksDocument = gql`
    mutation IndexProjectTasks($projectId: String!) {
  indexProjectTasks(projectId: $projectId)
}
    `;

/**
 * __useIndexProjectTasksMutation__
 *
 * To run a mutation, you first call `useIndexProjectTasksMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useIndexProjectTasksMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useIndexProjectTasksMutation({
 *   variables: {
 *     projectId: // value for 'projectId'
 *   },
 * });
 */
export function useIndexProjectTasksMutation(options: VueApolloComposable.UseMutationOptions<IndexProjectTasksMutation, IndexProjectTasksMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<IndexProjectTasksMutation, IndexProjectTasksMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<IndexProjectTasksMutation, IndexProjectTasksMutationVariables>(IndexProjectTasksDocument, options);
}
export type IndexProjectTasksMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<IndexProjectTasksMutation, IndexProjectTasksMutationVariables>;
export const RebuildProjectTaskIndexDocument = gql`
    mutation RebuildProjectTaskIndex($projectId: String!) {
  rebuildProjectTaskIndex(projectId: $projectId)
}
    `;

/**
 * __useRebuildProjectTaskIndexMutation__
 *
 * To run a mutation, you first call `useRebuildProjectTaskIndexMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRebuildProjectTaskIndexMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRebuildProjectTaskIndexMutation({
 *   variables: {
 *     projectId: // value for 'projectId'
 *   },
 * });
 */
export function useRebuildProjectTaskIndexMutation(options: VueApolloComposable.UseMutationOptions<RebuildProjectTaskIndexMutation, RebuildProjectTaskIndexMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RebuildProjectTaskIndexMutation, RebuildProjectTaskIndexMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RebuildProjectTaskIndexMutation, RebuildProjectTaskIndexMutationVariables>(RebuildProjectTaskIndexDocument, options);
}
export type RebuildProjectTaskIndexMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RebuildProjectTaskIndexMutation, RebuildProjectTaskIndexMutationVariables>;
export const IndexAllProjectTasksDocument = gql`
    mutation IndexAllProjectTasks {
  indexAllProjectTasks
}
    `;

/**
 * __useIndexAllProjectTasksMutation__
 *
 * To run a mutation, you first call `useIndexAllProjectTasksMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useIndexAllProjectTasksMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useIndexAllProjectTasksMutation();
 */
export function useIndexAllProjectTasksMutation(options: VueApolloComposable.UseMutationOptions<IndexAllProjectTasksMutation, IndexAllProjectTasksMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<IndexAllProjectTasksMutation, IndexAllProjectTasksMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<IndexAllProjectTasksMutation, IndexAllProjectTasksMutationVariables>(IndexAllProjectTasksDocument, options);
}
export type IndexAllProjectTasksMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<IndexAllProjectTasksMutation, IndexAllProjectTasksMutationVariables>;
export const InstallExtensionDocument = gql`
    mutation InstallExtension($id: String!) {
  installExtension(id: $id) {
    ...ExtensionItemFields
  }
}
    ${ExtensionItemFieldsFragmentDoc}`;

/**
 * __useInstallExtensionMutation__
 *
 * To run a mutation, you first call `useInstallExtensionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useInstallExtensionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useInstallExtensionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useInstallExtensionMutation(options: VueApolloComposable.UseMutationOptions<InstallExtensionMutation, InstallExtensionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<InstallExtensionMutation, InstallExtensionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<InstallExtensionMutation, InstallExtensionMutationVariables>(InstallExtensionDocument, options);
}
export type InstallExtensionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<InstallExtensionMutation, InstallExtensionMutationVariables>;
export const UpdateExtensionDocument = gql`
    mutation UpdateExtension($id: String!) {
  updateExtension(id: $id) {
    ...ExtensionItemFields
  }
}
    ${ExtensionItemFieldsFragmentDoc}`;

/**
 * __useUpdateExtensionMutation__
 *
 * To run a mutation, you first call `useUpdateExtensionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateExtensionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateExtensionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useUpdateExtensionMutation(options: VueApolloComposable.UseMutationOptions<UpdateExtensionMutation, UpdateExtensionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateExtensionMutation, UpdateExtensionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateExtensionMutation, UpdateExtensionMutationVariables>(UpdateExtensionDocument, options);
}
export type UpdateExtensionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateExtensionMutation, UpdateExtensionMutationVariables>;
export const RemoveExtensionDocument = gql`
    mutation RemoveExtension($id: String!) {
  removeExtension(id: $id) {
    ...ExtensionItemFields
  }
}
    ${ExtensionItemFieldsFragmentDoc}`;

/**
 * __useRemoveExtensionMutation__
 *
 * To run a mutation, you first call `useRemoveExtensionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveExtensionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveExtensionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useRemoveExtensionMutation(options: VueApolloComposable.UseMutationOptions<RemoveExtensionMutation, RemoveExtensionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveExtensionMutation, RemoveExtensionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveExtensionMutation, RemoveExtensionMutationVariables>(RemoveExtensionDocument, options);
}
export type RemoveExtensionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveExtensionMutation, RemoveExtensionMutationVariables>;
export const SetExtensionEnabledDocument = gql`
    mutation SetExtensionEnabled($id: String!, $enabled: Boolean!) {
  setExtensionEnabled(id: $id, enabled: $enabled) {
    ...ExtensionItemFields
  }
}
    ${ExtensionItemFieldsFragmentDoc}`;

/**
 * __useSetExtensionEnabledMutation__
 *
 * To run a mutation, you first call `useSetExtensionEnabledMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetExtensionEnabledMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetExtensionEnabledMutation({
 *   variables: {
 *     id: // value for 'id'
 *     enabled: // value for 'enabled'
 *   },
 * });
 */
export function useSetExtensionEnabledMutation(options: VueApolloComposable.UseMutationOptions<SetExtensionEnabledMutation, SetExtensionEnabledMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetExtensionEnabledMutation, SetExtensionEnabledMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetExtensionEnabledMutation, SetExtensionEnabledMutationVariables>(SetExtensionEnabledDocument, options);
}
export type SetExtensionEnabledMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetExtensionEnabledMutation, SetExtensionEnabledMutationVariables>;
export const WriteFileContentDocument = gql`
    mutation WriteFileContent($workspaceId: String!, $filePath: String!, $content: String!) {
  writeFileContent(
    workspaceId: $workspaceId
    filePath: $filePath
    content: $content
  )
}
    `;

/**
 * __useWriteFileContentMutation__
 *
 * To run a mutation, you first call `useWriteFileContentMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useWriteFileContentMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useWriteFileContentMutation({
 *   variables: {
 *     workspaceId: // value for 'workspaceId'
 *     filePath: // value for 'filePath'
 *     content: // value for 'content'
 *   },
 * });
 */
export function useWriteFileContentMutation(options: VueApolloComposable.UseMutationOptions<WriteFileContentMutation, WriteFileContentMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<WriteFileContentMutation, WriteFileContentMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<WriteFileContentMutation, WriteFileContentMutationVariables>(WriteFileContentDocument, options);
}
export type WriteFileContentMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<WriteFileContentMutation, WriteFileContentMutationVariables>;
export const DeleteFileOrFolderDocument = gql`
    mutation DeleteFileOrFolder($workspaceId: String!, $path: String!) {
  deleteFileOrFolder(workspaceId: $workspaceId, path: $path)
}
    `;

/**
 * __useDeleteFileOrFolderMutation__
 *
 * To run a mutation, you first call `useDeleteFileOrFolderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteFileOrFolderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteFileOrFolderMutation({
 *   variables: {
 *     workspaceId: // value for 'workspaceId'
 *     path: // value for 'path'
 *   },
 * });
 */
export function useDeleteFileOrFolderMutation(options: VueApolloComposable.UseMutationOptions<DeleteFileOrFolderMutation, DeleteFileOrFolderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteFileOrFolderMutation, DeleteFileOrFolderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteFileOrFolderMutation, DeleteFileOrFolderMutationVariables>(DeleteFileOrFolderDocument, options);
}
export type DeleteFileOrFolderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteFileOrFolderMutation, DeleteFileOrFolderMutationVariables>;
export const MoveFileOrFolderDocument = gql`
    mutation MoveFileOrFolder($workspaceId: String!, $sourcePath: String!, $destinationPath: String!) {
  moveFileOrFolder(
    workspaceId: $workspaceId
    sourcePath: $sourcePath
    destinationPath: $destinationPath
  )
}
    `;

/**
 * __useMoveFileOrFolderMutation__
 *
 * To run a mutation, you first call `useMoveFileOrFolderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useMoveFileOrFolderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useMoveFileOrFolderMutation({
 *   variables: {
 *     workspaceId: // value for 'workspaceId'
 *     sourcePath: // value for 'sourcePath'
 *     destinationPath: // value for 'destinationPath'
 *   },
 * });
 */
export function useMoveFileOrFolderMutation(options: VueApolloComposable.UseMutationOptions<MoveFileOrFolderMutation, MoveFileOrFolderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<MoveFileOrFolderMutation, MoveFileOrFolderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<MoveFileOrFolderMutation, MoveFileOrFolderMutationVariables>(MoveFileOrFolderDocument, options);
}
export type MoveFileOrFolderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<MoveFileOrFolderMutation, MoveFileOrFolderMutationVariables>;
export const RenameFileOrFolderDocument = gql`
    mutation RenameFileOrFolder($workspaceId: String!, $targetPath: String!, $newName: String!) {
  renameFileOrFolder(
    workspaceId: $workspaceId
    targetPath: $targetPath
    newName: $newName
  )
}
    `;

/**
 * __useRenameFileOrFolderMutation__
 *
 * To run a mutation, you first call `useRenameFileOrFolderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRenameFileOrFolderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRenameFileOrFolderMutation({
 *   variables: {
 *     workspaceId: // value for 'workspaceId'
 *     targetPath: // value for 'targetPath'
 *     newName: // value for 'newName'
 *   },
 * });
 */
export function useRenameFileOrFolderMutation(options: VueApolloComposable.UseMutationOptions<RenameFileOrFolderMutation, RenameFileOrFolderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RenameFileOrFolderMutation, RenameFileOrFolderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RenameFileOrFolderMutation, RenameFileOrFolderMutationVariables>(RenameFileOrFolderDocument, options);
}
export type RenameFileOrFolderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RenameFileOrFolderMutation, RenameFileOrFolderMutationVariables>;
export const CreateFileOrFolderDocument = gql`
    mutation CreateFileOrFolder($workspaceId: String!, $path: String!, $isFile: Boolean!) {
  createFileOrFolder(workspaceId: $workspaceId, path: $path, isFile: $isFile)
}
    `;

/**
 * __useCreateFileOrFolderMutation__
 *
 * To run a mutation, you first call `useCreateFileOrFolderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateFileOrFolderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateFileOrFolderMutation({
 *   variables: {
 *     workspaceId: // value for 'workspaceId'
 *     path: // value for 'path'
 *     isFile: // value for 'isFile'
 *   },
 * });
 */
export function useCreateFileOrFolderMutation(options: VueApolloComposable.UseMutationOptions<CreateFileOrFolderMutation, CreateFileOrFolderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateFileOrFolderMutation, CreateFileOrFolderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateFileOrFolderMutation, CreateFileOrFolderMutationVariables>(CreateFileOrFolderDocument, options);
}
export type CreateFileOrFolderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateFileOrFolderMutation, CreateFileOrFolderMutationVariables>;
export const ImportIntegrationsDocument = gql`
    mutation ImportIntegrations($location: String!) {
  importIntegrations(location: $location) {
    ...IntegrationFields
  }
}
    ${IntegrationFieldsFragmentDoc}`;

/**
 * __useImportIntegrationsMutation__
 *
 * To run a mutation, you first call `useImportIntegrationsMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useImportIntegrationsMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useImportIntegrationsMutation({
 *   variables: {
 *     location: // value for 'location'
 *   },
 * });
 */
export function useImportIntegrationsMutation(options: VueApolloComposable.UseMutationOptions<ImportIntegrationsMutation, ImportIntegrationsMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ImportIntegrationsMutation, ImportIntegrationsMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ImportIntegrationsMutation, ImportIntegrationsMutationVariables>(ImportIntegrationsDocument, options);
}
export type ImportIntegrationsMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ImportIntegrationsMutation, ImportIntegrationsMutationVariables>;
export const UpdateIntegrationSourceDocument = gql`
    mutation UpdateIntegrationSource($sourceId: String!) {
  updateIntegrationSource(sourceId: $sourceId) {
    ...IntegrationSourceFields
  }
}
    ${IntegrationSourceFieldsFragmentDoc}`;

/**
 * __useUpdateIntegrationSourceMutation__
 *
 * To run a mutation, you first call `useUpdateIntegrationSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateIntegrationSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateIntegrationSourceMutation({
 *   variables: {
 *     sourceId: // value for 'sourceId'
 *   },
 * });
 */
export function useUpdateIntegrationSourceMutation(options: VueApolloComposable.UseMutationOptions<UpdateIntegrationSourceMutation, UpdateIntegrationSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateIntegrationSourceMutation, UpdateIntegrationSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateIntegrationSourceMutation, UpdateIntegrationSourceMutationVariables>(UpdateIntegrationSourceDocument, options);
}
export type UpdateIntegrationSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateIntegrationSourceMutation, UpdateIntegrationSourceMutationVariables>;
export const RemoveIntegrationSourceDocument = gql`
    mutation RemoveIntegrationSource($sourceId: String!) {
  removeIntegrationSource(sourceId: $sourceId) {
    removedConnectionNames
  }
}
    `;

/**
 * __useRemoveIntegrationSourceMutation__
 *
 * To run a mutation, you first call `useRemoveIntegrationSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveIntegrationSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveIntegrationSourceMutation({
 *   variables: {
 *     sourceId: // value for 'sourceId'
 *   },
 * });
 */
export function useRemoveIntegrationSourceMutation(options: VueApolloComposable.UseMutationOptions<RemoveIntegrationSourceMutation, RemoveIntegrationSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveIntegrationSourceMutation, RemoveIntegrationSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveIntegrationSourceMutation, RemoveIntegrationSourceMutationVariables>(RemoveIntegrationSourceDocument, options);
}
export type RemoveIntegrationSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveIntegrationSourceMutation, RemoveIntegrationSourceMutationVariables>;
export const ConnectIntegrationDocument = gql`
    mutation ConnectIntegration($id: String!, $token: String!) {
  connectIntegration(id: $id, token: $token) {
    ...IntegrationFields
  }
}
    ${IntegrationFieldsFragmentDoc}`;

/**
 * __useConnectIntegrationMutation__
 *
 * To run a mutation, you first call `useConnectIntegrationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useConnectIntegrationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useConnectIntegrationMutation({
 *   variables: {
 *     id: // value for 'id'
 *     token: // value for 'token'
 *   },
 * });
 */
export function useConnectIntegrationMutation(options: VueApolloComposable.UseMutationOptions<ConnectIntegrationMutation, ConnectIntegrationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ConnectIntegrationMutation, ConnectIntegrationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ConnectIntegrationMutation, ConnectIntegrationMutationVariables>(ConnectIntegrationDocument, options);
}
export type ConnectIntegrationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ConnectIntegrationMutation, ConnectIntegrationMutationVariables>;
export const TestIntegrationDocument = gql`
    mutation TestIntegration($id: String!) {
  testIntegration(id: $id) {
    ...IntegrationFields
  }
}
    ${IntegrationFieldsFragmentDoc}`;

/**
 * __useTestIntegrationMutation__
 *
 * To run a mutation, you first call `useTestIntegrationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useTestIntegrationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useTestIntegrationMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useTestIntegrationMutation(options: VueApolloComposable.UseMutationOptions<TestIntegrationMutation, TestIntegrationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<TestIntegrationMutation, TestIntegrationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<TestIntegrationMutation, TestIntegrationMutationVariables>(TestIntegrationDocument, options);
}
export type TestIntegrationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<TestIntegrationMutation, TestIntegrationMutationVariables>;
export const DisconnectIntegrationDocument = gql`
    mutation DisconnectIntegration($id: String!) {
  disconnectIntegration(id: $id) {
    ...IntegrationFields
  }
}
    ${IntegrationFieldsFragmentDoc}`;

/**
 * __useDisconnectIntegrationMutation__
 *
 * To run a mutation, you first call `useDisconnectIntegrationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDisconnectIntegrationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDisconnectIntegrationMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDisconnectIntegrationMutation(options: VueApolloComposable.UseMutationOptions<DisconnectIntegrationMutation, DisconnectIntegrationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DisconnectIntegrationMutation, DisconnectIntegrationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DisconnectIntegrationMutation, DisconnectIntegrationMutationVariables>(DisconnectIntegrationDocument, options);
}
export type DisconnectIntegrationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DisconnectIntegrationMutation, DisconnectIntegrationMutationVariables>;
export const ReplaceCustomProviderKeyDocument = gql`
    mutation ReplaceCustomProviderKey($providerId: String!, $apiKey: String!) {
  replaceCustomProviderKey(providerId: $providerId, apiKey: $apiKey) {
    ...CredentialSettingFields
  }
}
    ${CredentialSettingFieldsFragmentDoc}`;

/**
 * __useReplaceCustomProviderKeyMutation__
 *
 * To run a mutation, you first call `useReplaceCustomProviderKeyMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReplaceCustomProviderKeyMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReplaceCustomProviderKeyMutation({
 *   variables: {
 *     providerId: // value for 'providerId'
 *     apiKey: // value for 'apiKey'
 *   },
 * });
 */
export function useReplaceCustomProviderKeyMutation(options: VueApolloComposable.UseMutationOptions<ReplaceCustomProviderKeyMutation, ReplaceCustomProviderKeyMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReplaceCustomProviderKeyMutation, ReplaceCustomProviderKeyMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReplaceCustomProviderKeyMutation, ReplaceCustomProviderKeyMutationVariables>(ReplaceCustomProviderKeyDocument, options);
}
export type ReplaceCustomProviderKeyMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReplaceCustomProviderKeyMutation, ReplaceCustomProviderKeyMutationVariables>;
export const EnsureProviderModelCatalogDocument = gql`
    mutation EnsureProviderModelCatalog($providerId: String!, $runtimeKind: String) {
  ensureProviderModelCatalog(providerId: $providerId, runtimeKind: $runtimeKind) {
    ...ProviderModelCatalogSnapshotFields
  }
}
    ${ProviderModelCatalogSnapshotFieldsFragmentDoc}`;

/**
 * __useEnsureProviderModelCatalogMutation__
 *
 * To run a mutation, you first call `useEnsureProviderModelCatalogMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useEnsureProviderModelCatalogMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useEnsureProviderModelCatalogMutation({
 *   variables: {
 *     providerId: // value for 'providerId'
 *     runtimeKind: // value for 'runtimeKind'
 *   },
 * });
 */
export function useEnsureProviderModelCatalogMutation(options: VueApolloComposable.UseMutationOptions<EnsureProviderModelCatalogMutation, EnsureProviderModelCatalogMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<EnsureProviderModelCatalogMutation, EnsureProviderModelCatalogMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<EnsureProviderModelCatalogMutation, EnsureProviderModelCatalogMutationVariables>(EnsureProviderModelCatalogDocument, options);
}
export type EnsureProviderModelCatalogMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<EnsureProviderModelCatalogMutation, EnsureProviderModelCatalogMutationVariables>;
export const ReloadProviderModelCatalogDocument = gql`
    mutation ReloadProviderModelCatalog($providerId: String!, $runtimeKind: String) {
  reloadProviderModelCatalog(providerId: $providerId, runtimeKind: $runtimeKind) {
    ...ProviderModelCatalogSnapshotFields
  }
}
    ${ProviderModelCatalogSnapshotFieldsFragmentDoc}`;

/**
 * __useReloadProviderModelCatalogMutation__
 *
 * To run a mutation, you first call `useReloadProviderModelCatalogMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReloadProviderModelCatalogMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReloadProviderModelCatalogMutation({
 *   variables: {
 *     providerId: // value for 'providerId'
 *     runtimeKind: // value for 'runtimeKind'
 *   },
 * });
 */
export function useReloadProviderModelCatalogMutation(options: VueApolloComposable.UseMutationOptions<ReloadProviderModelCatalogMutation, ReloadProviderModelCatalogMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReloadProviderModelCatalogMutation, ReloadProviderModelCatalogMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReloadProviderModelCatalogMutation, ReloadProviderModelCatalogMutationVariables>(ReloadProviderModelCatalogDocument, options);
}
export type ReloadProviderModelCatalogMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReloadProviderModelCatalogMutation, ReloadProviderModelCatalogMutationVariables>;
export const ProbeCustomProviderDocument = gql`
    mutation ProbeCustomProvider($input: CustomProviderInputObject!) {
  probeCustomProvider(input: $input) {
    discoveredModels {
      id
      name
    }
  }
}
    `;

/**
 * __useProbeCustomProviderMutation__
 *
 * To run a mutation, you first call `useProbeCustomProviderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useProbeCustomProviderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useProbeCustomProviderMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useProbeCustomProviderMutation(options: VueApolloComposable.UseMutationOptions<ProbeCustomProviderMutation, ProbeCustomProviderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ProbeCustomProviderMutation, ProbeCustomProviderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ProbeCustomProviderMutation, ProbeCustomProviderMutationVariables>(ProbeCustomProviderDocument, options);
}
export type ProbeCustomProviderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ProbeCustomProviderMutation, ProbeCustomProviderMutationVariables>;
export const CreateCustomProviderDocument = gql`
    mutation CreateCustomProvider($input: CustomProviderInputObject!) {
  createCustomProvider(input: $input) {
    ...CredentialSettingFields
  }
}
    ${CredentialSettingFieldsFragmentDoc}`;

/**
 * __useCreateCustomProviderMutation__
 *
 * To run a mutation, you first call `useCreateCustomProviderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateCustomProviderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateCustomProviderMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateCustomProviderMutation(options: VueApolloComposable.UseMutationOptions<CreateCustomProviderMutation, CreateCustomProviderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateCustomProviderMutation, CreateCustomProviderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateCustomProviderMutation, CreateCustomProviderMutationVariables>(CreateCustomProviderDocument, options);
}
export type CreateCustomProviderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateCustomProviderMutation, CreateCustomProviderMutationVariables>;
export const DeleteCustomProviderDocument = gql`
    mutation DeleteCustomProvider($providerId: String!) {
  deleteCustomProvider(providerId: $providerId) {
    providerId
    deleted
  }
}
    `;

/**
 * __useDeleteCustomProviderMutation__
 *
 * To run a mutation, you first call `useDeleteCustomProviderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteCustomProviderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteCustomProviderMutation({
 *   variables: {
 *     providerId: // value for 'providerId'
 *   },
 * });
 */
export function useDeleteCustomProviderMutation(options: VueApolloComposable.UseMutationOptions<DeleteCustomProviderMutation, DeleteCustomProviderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteCustomProviderMutation, DeleteCustomProviderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteCustomProviderMutation, DeleteCustomProviderMutationVariables>(DeleteCustomProviderDocument, options);
}
export type DeleteCustomProviderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteCustomProviderMutation, DeleteCustomProviderMutationVariables>;
export const SaveGeminiVertexProjectDocument = gql`
    mutation SaveGeminiVertexProject($project: String!, $location: String!, $activateAfterSave: Boolean!) {
  saveGeminiVertexProject(
    project: $project
    location: $location
    activateAfterSave: $activateAfterSave
  ) {
    ...GeminiCommandFields
  }
}
    ${GeminiCommandFieldsFragmentDoc}`;

/**
 * __useSaveGeminiVertexProjectMutation__
 *
 * To run a mutation, you first call `useSaveGeminiVertexProjectMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSaveGeminiVertexProjectMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSaveGeminiVertexProjectMutation({
 *   variables: {
 *     project: // value for 'project'
 *     location: // value for 'location'
 *     activateAfterSave: // value for 'activateAfterSave'
 *   },
 * });
 */
export function useSaveGeminiVertexProjectMutation(options: VueApolloComposable.UseMutationOptions<SaveGeminiVertexProjectMutation, SaveGeminiVertexProjectMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SaveGeminiVertexProjectMutation, SaveGeminiVertexProjectMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SaveGeminiVertexProjectMutation, SaveGeminiVertexProjectMutationVariables>(SaveGeminiVertexProjectDocument, options);
}
export type SaveGeminiVertexProjectMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SaveGeminiVertexProjectMutation, SaveGeminiVertexProjectMutationVariables>;
export const UseGeminiModeDocument = gql`
    mutation UseGeminiMode($mode: GeminiSetupMode!) {
  useGeminiMode(mode: $mode) {
    ...GeminiCommandFields
  }
}
    ${GeminiCommandFieldsFragmentDoc}`;

/**
 * __useUseGeminiModeMutation__
 *
 * To run a mutation, you first call `useUseGeminiModeMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUseGeminiModeMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUseGeminiModeMutation({
 *   variables: {
 *     mode: // value for 'mode'
 *   },
 * });
 */
export function useUseGeminiModeMutation(options: VueApolloComposable.UseMutationOptions<UseGeminiModeMutation, UseGeminiModeMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UseGeminiModeMutation, UseGeminiModeMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UseGeminiModeMutation, UseGeminiModeMutationVariables>(UseGeminiModeDocument, options);
}
export type UseGeminiModeMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UseGeminiModeMutation, UseGeminiModeMutationVariables>;
export const ConfigureMcpServerDocument = gql`
    mutation ConfigureMcpServer($input: McpServerInput!) {
  configureMcpServer(input: $input) {
    savedConfig {
      __typename
      ... on StdioMcpServerConfig {
        serverId
        transportType
        enabled
        toolNamePrefix
        command
        args
        env {
          name
          value
          state
        }
        cwd
      }
      ... on StreamableHttpMcpServerConfig {
        serverId
        transportType
        enabled
        toolNamePrefix
        url
        tokenState
        headers {
          name
          value
          state
        }
      }
    }
  }
}
    `;

/**
 * __useConfigureMcpServerMutation__
 *
 * To run a mutation, you first call `useConfigureMcpServerMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useConfigureMcpServerMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useConfigureMcpServerMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useConfigureMcpServerMutation(options: VueApolloComposable.UseMutationOptions<ConfigureMcpServerMutation, ConfigureMcpServerMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ConfigureMcpServerMutation, ConfigureMcpServerMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ConfigureMcpServerMutation, ConfigureMcpServerMutationVariables>(ConfigureMcpServerDocument, options);
}
export type ConfigureMcpServerMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ConfigureMcpServerMutation, ConfigureMcpServerMutationVariables>;
export const DeleteMcpServerDocument = gql`
    mutation DeleteMcpServer($serverId: String!) {
  deleteMcpServer(serverId: $serverId) {
    __typename
    success
    message
  }
}
    `;

/**
 * __useDeleteMcpServerMutation__
 *
 * To run a mutation, you first call `useDeleteMcpServerMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteMcpServerMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteMcpServerMutation({
 *   variables: {
 *     serverId: // value for 'serverId'
 *   },
 * });
 */
export function useDeleteMcpServerMutation(options: VueApolloComposable.UseMutationOptions<DeleteMcpServerMutation, DeleteMcpServerMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteMcpServerMutation, DeleteMcpServerMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteMcpServerMutation, DeleteMcpServerMutationVariables>(DeleteMcpServerDocument, options);
}
export type DeleteMcpServerMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteMcpServerMutation, DeleteMcpServerMutationVariables>;
export const DiscoverAndRegisterMcpServerToolsDocument = gql`
    mutation DiscoverAndRegisterMcpServerTools($serverId: String!) {
  discoverAndRegisterMcpServerTools(serverId: $serverId) {
    __typename
    success
    message
    discoveredTools {
      __typename
      name
      description
      origin
      category
      argumentSchema {
        __typename
        parameters {
          __typename
          name
          paramType
          description
          required
          defaultValue
          enumValues
          jsonSchema
        }
      }
    }
  }
}
    `;

/**
 * __useDiscoverAndRegisterMcpServerToolsMutation__
 *
 * To run a mutation, you first call `useDiscoverAndRegisterMcpServerToolsMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDiscoverAndRegisterMcpServerToolsMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDiscoverAndRegisterMcpServerToolsMutation({
 *   variables: {
 *     serverId: // value for 'serverId'
 *   },
 * });
 */
export function useDiscoverAndRegisterMcpServerToolsMutation(options: VueApolloComposable.UseMutationOptions<DiscoverAndRegisterMcpServerToolsMutation, DiscoverAndRegisterMcpServerToolsMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DiscoverAndRegisterMcpServerToolsMutation, DiscoverAndRegisterMcpServerToolsMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DiscoverAndRegisterMcpServerToolsMutation, DiscoverAndRegisterMcpServerToolsMutationVariables>(DiscoverAndRegisterMcpServerToolsDocument, options);
}
export type DiscoverAndRegisterMcpServerToolsMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DiscoverAndRegisterMcpServerToolsMutation, DiscoverAndRegisterMcpServerToolsMutationVariables>;
export const ImportMcpServerConfigsDocument = gql`
    mutation ImportMcpServerConfigs($jsonString: String!) {
  importMcpServerConfigs(jsonString: $jsonString) {
    __typename
    success
    message
    importedCount
    failedCount
    failures {
      __typename
      serverId
      reason
    }
    storedSecrets {
      __typename
      serverId
      field
    }
    needsSecret {
      __typename
      serverId
      field
    }
  }
}
    `;

/**
 * __useImportMcpServerConfigsMutation__
 *
 * To run a mutation, you first call `useImportMcpServerConfigsMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useImportMcpServerConfigsMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useImportMcpServerConfigsMutation({
 *   variables: {
 *     jsonString: // value for 'jsonString'
 *   },
 * });
 */
export function useImportMcpServerConfigsMutation(options: VueApolloComposable.UseMutationOptions<ImportMcpServerConfigsMutation, ImportMcpServerConfigsMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ImportMcpServerConfigsMutation, ImportMcpServerConfigsMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ImportMcpServerConfigsMutation, ImportMcpServerConfigsMutationVariables>(ImportMcpServerConfigsDocument, options);
}
export type ImportMcpServerConfigsMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ImportMcpServerConfigsMutation, ImportMcpServerConfigsMutationVariables>;
export const MoveMcpSecretsToVaultDocument = gql`
    mutation MoveMcpSecretsToVault($selection: [McpServerFieldInput!]!) {
  moveMcpSecretsToVault(selection: $selection) {
    __typename
    backupPath
    moved {
      __typename
      serverId
      field
    }
    skipped {
      __typename
      serverId
      field
    }
    serversFailingAfterMove {
      __typename
      serverId
      reason
    }
  }
}
    `;

/**
 * __useMoveMcpSecretsToVaultMutation__
 *
 * To run a mutation, you first call `useMoveMcpSecretsToVaultMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useMoveMcpSecretsToVaultMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useMoveMcpSecretsToVaultMutation({
 *   variables: {
 *     selection: // value for 'selection'
 *   },
 * });
 */
export function useMoveMcpSecretsToVaultMutation(options: VueApolloComposable.UseMutationOptions<MoveMcpSecretsToVaultMutation, MoveMcpSecretsToVaultMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<MoveMcpSecretsToVaultMutation, MoveMcpSecretsToVaultMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<MoveMcpSecretsToVaultMutation, MoveMcpSecretsToVaultMutationVariables>(MoveMcpSecretsToVaultDocument, options);
}
export type MoveMcpSecretsToVaultMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<MoveMcpSecretsToVaultMutation, MoveMcpSecretsToVaultMutationVariables>;
export const StartMemoryIndexingDocument = gql`
    mutation StartMemoryIndexing {
  startMemoryIndexing
}
    `;

/**
 * __useStartMemoryIndexingMutation__
 *
 * To run a mutation, you first call `useStartMemoryIndexingMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useStartMemoryIndexingMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useStartMemoryIndexingMutation();
 */
export function useStartMemoryIndexingMutation(options: VueApolloComposable.UseMutationOptions<StartMemoryIndexingMutation, StartMemoryIndexingMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<StartMemoryIndexingMutation, StartMemoryIndexingMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<StartMemoryIndexingMutation, StartMemoryIndexingMutationVariables>(StartMemoryIndexingDocument, options);
}
export type StartMemoryIndexingMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<StartMemoryIndexingMutation, StartMemoryIndexingMutationVariables>;
export const RebuildMemoryIndexDocument = gql`
    mutation RebuildMemoryIndex {
  rebuildMemoryIndex
}
    `;

/**
 * __useRebuildMemoryIndexMutation__
 *
 * To run a mutation, you first call `useRebuildMemoryIndexMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRebuildMemoryIndexMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRebuildMemoryIndexMutation();
 */
export function useRebuildMemoryIndexMutation(options: VueApolloComposable.UseMutationOptions<RebuildMemoryIndexMutation, RebuildMemoryIndexMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RebuildMemoryIndexMutation, RebuildMemoryIndexMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RebuildMemoryIndexMutation, RebuildMemoryIndexMutationVariables>(RebuildMemoryIndexDocument, options);
}
export type RebuildMemoryIndexMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RebuildMemoryIndexMutation, RebuildMemoryIndexMutationVariables>;
export const UpdateMemoryHubConfigDocument = gql`
    mutation UpdateMemoryHubConfig($input: UpdateMemoryHubConfigInput!) {
  updateMemoryHubConfig(input: $input) {
    ...MemorySyncStatusFields
  }
}
    ${MemorySyncStatusFieldsFragmentDoc}`;

/**
 * __useUpdateMemoryHubConfigMutation__
 *
 * To run a mutation, you first call `useUpdateMemoryHubConfigMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMemoryHubConfigMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateMemoryHubConfigMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateMemoryHubConfigMutation(options: VueApolloComposable.UseMutationOptions<UpdateMemoryHubConfigMutation, UpdateMemoryHubConfigMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateMemoryHubConfigMutation, UpdateMemoryHubConfigMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateMemoryHubConfigMutation, UpdateMemoryHubConfigMutationVariables>(UpdateMemoryHubConfigDocument, options);
}
export type UpdateMemoryHubConfigMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateMemoryHubConfigMutation, UpdateMemoryHubConfigMutationVariables>;
export const UpdateMemorySyncSourceConfigDocument = gql`
    mutation UpdateMemorySyncSourceConfig($input: UpdateMemorySyncSourceConfigInput!) {
  updateMemorySyncSourceConfig(input: $input) {
    ...MemorySyncStatusFields
  }
}
    ${MemorySyncStatusFieldsFragmentDoc}`;

/**
 * __useUpdateMemorySyncSourceConfigMutation__
 *
 * To run a mutation, you first call `useUpdateMemorySyncSourceConfigMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMemorySyncSourceConfigMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateMemorySyncSourceConfigMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateMemorySyncSourceConfigMutation(options: VueApolloComposable.UseMutationOptions<UpdateMemorySyncSourceConfigMutation, UpdateMemorySyncSourceConfigMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateMemorySyncSourceConfigMutation, UpdateMemorySyncSourceConfigMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateMemorySyncSourceConfigMutation, UpdateMemorySyncSourceConfigMutationVariables>(UpdateMemorySyncSourceConfigDocument, options);
}
export type UpdateMemorySyncSourceConfigMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateMemorySyncSourceConfigMutation, UpdateMemorySyncSourceConfigMutationVariables>;
export const CreateMemoryHubSourceCredentialDocument = gql`
    mutation CreateMemoryHubSourceCredential($input: CreateMemoryHubCredentialInput) {
  createMemoryHubSourceCredential(input: $input) {
    plaintextToken
    credential {
      credentialId
      label
      boundMemorySyncSourceId
      createdAt
      lastUsedAt
      revokedAt
      status
    }
  }
}
    `;

/**
 * __useCreateMemoryHubSourceCredentialMutation__
 *
 * To run a mutation, you first call `useCreateMemoryHubSourceCredentialMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateMemoryHubSourceCredentialMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateMemoryHubSourceCredentialMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateMemoryHubSourceCredentialMutation(options: VueApolloComposable.UseMutationOptions<CreateMemoryHubSourceCredentialMutation, CreateMemoryHubSourceCredentialMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateMemoryHubSourceCredentialMutation, CreateMemoryHubSourceCredentialMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateMemoryHubSourceCredentialMutation, CreateMemoryHubSourceCredentialMutationVariables>(CreateMemoryHubSourceCredentialDocument, options);
}
export type CreateMemoryHubSourceCredentialMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateMemoryHubSourceCredentialMutation, CreateMemoryHubSourceCredentialMutationVariables>;
export const RegenerateMemoryHubSourceCredentialDocument = gql`
    mutation RegenerateMemoryHubSourceCredential($credentialId: String!) {
  regenerateMemoryHubSourceCredential(credentialId: $credentialId) {
    plaintextToken
    credential {
      credentialId
      label
      boundMemorySyncSourceId
      createdAt
      lastUsedAt
      revokedAt
      status
    }
  }
}
    `;

/**
 * __useRegenerateMemoryHubSourceCredentialMutation__
 *
 * To run a mutation, you first call `useRegenerateMemoryHubSourceCredentialMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRegenerateMemoryHubSourceCredentialMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRegenerateMemoryHubSourceCredentialMutation({
 *   variables: {
 *     credentialId: // value for 'credentialId'
 *   },
 * });
 */
export function useRegenerateMemoryHubSourceCredentialMutation(options: VueApolloComposable.UseMutationOptions<RegenerateMemoryHubSourceCredentialMutation, RegenerateMemoryHubSourceCredentialMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RegenerateMemoryHubSourceCredentialMutation, RegenerateMemoryHubSourceCredentialMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RegenerateMemoryHubSourceCredentialMutation, RegenerateMemoryHubSourceCredentialMutationVariables>(RegenerateMemoryHubSourceCredentialDocument, options);
}
export type RegenerateMemoryHubSourceCredentialMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RegenerateMemoryHubSourceCredentialMutation, RegenerateMemoryHubSourceCredentialMutationVariables>;
export const RevokeMemoryHubSourceCredentialDocument = gql`
    mutation RevokeMemoryHubSourceCredential($credentialId: String!) {
  revokeMemoryHubSourceCredential(credentialId: $credentialId) {
    credentialId
    label
    boundMemorySyncSourceId
    createdAt
    lastUsedAt
    revokedAt
    status
  }
}
    `;

/**
 * __useRevokeMemoryHubSourceCredentialMutation__
 *
 * To run a mutation, you first call `useRevokeMemoryHubSourceCredentialMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRevokeMemoryHubSourceCredentialMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRevokeMemoryHubSourceCredentialMutation({
 *   variables: {
 *     credentialId: // value for 'credentialId'
 *   },
 * });
 */
export function useRevokeMemoryHubSourceCredentialMutation(options: VueApolloComposable.UseMutationOptions<RevokeMemoryHubSourceCredentialMutation, RevokeMemoryHubSourceCredentialMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RevokeMemoryHubSourceCredentialMutation, RevokeMemoryHubSourceCredentialMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RevokeMemoryHubSourceCredentialMutation, RevokeMemoryHubSourceCredentialMutationVariables>(RevokeMemoryHubSourceCredentialDocument, options);
}
export type RevokeMemoryHubSourceCredentialMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RevokeMemoryHubSourceCredentialMutation, RevokeMemoryHubSourceCredentialMutationVariables>;
export const TestMemoryHubConnectionDocument = gql`
    mutation TestMemoryHubConnection($input: TestMemoryHubConnectionInput!) {
  testMemoryHubConnection(input: $input) {
    ok
    hubEnabled
    memorySyncSourceId
    authenticated
    message
  }
}
    `;

/**
 * __useTestMemoryHubConnectionMutation__
 *
 * To run a mutation, you first call `useTestMemoryHubConnectionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useTestMemoryHubConnectionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useTestMemoryHubConnectionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useTestMemoryHubConnectionMutation(options: VueApolloComposable.UseMutationOptions<TestMemoryHubConnectionMutation, TestMemoryHubConnectionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<TestMemoryHubConnectionMutation, TestMemoryHubConnectionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<TestMemoryHubConnectionMutation, TestMemoryHubConnectionMutationVariables>(TestMemoryHubConnectionDocument, options);
}
export type TestMemoryHubConnectionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<TestMemoryHubConnectionMutation, TestMemoryHubConnectionMutationVariables>;
export const StartMemorySyncDocument = gql`
    mutation StartMemorySync {
  startMemorySync {
    startedAt
    finishedAt
    scannedFiles
    changedFiles
    unchangedFiles
    deferredFiles
    failedFiles
    committedBatches
    duplicateBatches
  }
}
    `;

/**
 * __useStartMemorySyncMutation__
 *
 * To run a mutation, you first call `useStartMemorySyncMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useStartMemorySyncMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useStartMemorySyncMutation();
 */
export function useStartMemorySyncMutation(options: VueApolloComposable.UseMutationOptions<StartMemorySyncMutation, StartMemorySyncMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<StartMemorySyncMutation, StartMemorySyncMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<StartMemorySyncMutation, StartMemorySyncMutationVariables>(StartMemorySyncDocument, options);
}
export type StartMemorySyncMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<StartMemorySyncMutation, StartMemorySyncMutationVariables>;
export const SetModelRoutingEnabledDocument = gql`
    mutation SetModelRoutingEnabled($enabled: Boolean!) {
  setModelRoutingEnabled(enabled: $enabled)
}
    `;

/**
 * __useSetModelRoutingEnabledMutation__
 *
 * To run a mutation, you first call `useSetModelRoutingEnabledMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetModelRoutingEnabledMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetModelRoutingEnabledMutation({
 *   variables: {
 *     enabled: // value for 'enabled'
 *   },
 * });
 */
export function useSetModelRoutingEnabledMutation(options: VueApolloComposable.UseMutationOptions<SetModelRoutingEnabledMutation, SetModelRoutingEnabledMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetModelRoutingEnabledMutation, SetModelRoutingEnabledMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetModelRoutingEnabledMutation, SetModelRoutingEnabledMutationVariables>(SetModelRoutingEnabledDocument, options);
}
export type SetModelRoutingEnabledMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetModelRoutingEnabledMutation, SetModelRoutingEnabledMutationVariables>;
export const SetModelRoutingTimeLimitDocument = gql`
    mutation SetModelRoutingTimeLimit($minutes: Int!) {
  setModelRoutingTimeLimit(minutes: $minutes)
}
    `;

/**
 * __useSetModelRoutingTimeLimitMutation__
 *
 * To run a mutation, you first call `useSetModelRoutingTimeLimitMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetModelRoutingTimeLimitMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetModelRoutingTimeLimitMutation({
 *   variables: {
 *     minutes: // value for 'minutes'
 *   },
 * });
 */
export function useSetModelRoutingTimeLimitMutation(options: VueApolloComposable.UseMutationOptions<SetModelRoutingTimeLimitMutation, SetModelRoutingTimeLimitMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetModelRoutingTimeLimitMutation, SetModelRoutingTimeLimitMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetModelRoutingTimeLimitMutation, SetModelRoutingTimeLimitMutationVariables>(SetModelRoutingTimeLimitDocument, options);
}
export type SetModelRoutingTimeLimitMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetModelRoutingTimeLimitMutation, SetModelRoutingTimeLimitMutationVariables>;
export const SetModelRoutingAutoApproveDocument = gql`
    mutation SetModelRoutingAutoApprove($enabled: Boolean!) {
  setModelRoutingAutoApprove(enabled: $enabled)
}
    `;

/**
 * __useSetModelRoutingAutoApproveMutation__
 *
 * To run a mutation, you first call `useSetModelRoutingAutoApproveMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetModelRoutingAutoApproveMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetModelRoutingAutoApproveMutation({
 *   variables: {
 *     enabled: // value for 'enabled'
 *   },
 * });
 */
export function useSetModelRoutingAutoApproveMutation(options: VueApolloComposable.UseMutationOptions<SetModelRoutingAutoApproveMutation, SetModelRoutingAutoApproveMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetModelRoutingAutoApproveMutation, SetModelRoutingAutoApproveMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetModelRoutingAutoApproveMutation, SetModelRoutingAutoApproveMutationVariables>(SetModelRoutingAutoApproveDocument, options);
}
export type SetModelRoutingAutoApproveMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetModelRoutingAutoApproveMutation, SetModelRoutingAutoApproveMutationVariables>;
export const SetModelRouterLaunchDocument = gql`
    mutation SetModelRouterLaunch($runtimeKind: String!, $llmModelIdentifier: String!, $llmConfig: JSON) {
  setModelRouterLaunch(
    runtimeKind: $runtimeKind
    llmModelIdentifier: $llmModelIdentifier
    llmConfig: $llmConfig
  )
}
    `;

/**
 * __useSetModelRouterLaunchMutation__
 *
 * To run a mutation, you first call `useSetModelRouterLaunchMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetModelRouterLaunchMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetModelRouterLaunchMutation({
 *   variables: {
 *     runtimeKind: // value for 'runtimeKind'
 *     llmModelIdentifier: // value for 'llmModelIdentifier'
 *     llmConfig: // value for 'llmConfig'
 *   },
 * });
 */
export function useSetModelRouterLaunchMutation(options: VueApolloComposable.UseMutationOptions<SetModelRouterLaunchMutation, SetModelRouterLaunchMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetModelRouterLaunchMutation, SetModelRouterLaunchMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetModelRouterLaunchMutation, SetModelRouterLaunchMutationVariables>(SetModelRouterLaunchDocument, options);
}
export type SetModelRouterLaunchMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetModelRouterLaunchMutation, SetModelRouterLaunchMutationVariables>;
export const OpenModelRouterAgentDocument = gql`
    mutation OpenModelRouterAgent {
  openModelRouterAgent
}
    `;

/**
 * __useOpenModelRouterAgentMutation__
 *
 * To run a mutation, you first call `useOpenModelRouterAgentMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useOpenModelRouterAgentMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useOpenModelRouterAgentMutation();
 */
export function useOpenModelRouterAgentMutation(options: VueApolloComposable.UseMutationOptions<OpenModelRouterAgentMutation, OpenModelRouterAgentMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<OpenModelRouterAgentMutation, OpenModelRouterAgentMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<OpenModelRouterAgentMutation, OpenModelRouterAgentMutationVariables>(OpenModelRouterAgentDocument, options);
}
export type OpenModelRouterAgentMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<OpenModelRouterAgentMutation, OpenModelRouterAgentMutationVariables>;
export const SetPersonAvatarDocument = gql`
    mutation SetPersonAvatar($avatarUrl: String) {
  setPersonAvatar(avatarUrl: $avatarUrl) {
    avatarUrl
  }
}
    `;

/**
 * __useSetPersonAvatarMutation__
 *
 * To run a mutation, you first call `useSetPersonAvatarMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetPersonAvatarMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetPersonAvatarMutation({
 *   variables: {
 *     avatarUrl: // value for 'avatarUrl'
 *   },
 * });
 */
export function useSetPersonAvatarMutation(options: VueApolloComposable.UseMutationOptions<SetPersonAvatarMutation, SetPersonAvatarMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetPersonAvatarMutation, SetPersonAvatarMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetPersonAvatarMutation, SetPersonAvatarMutationVariables>(SetPersonAvatarDocument, options);
}
export type SetPersonAvatarMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetPersonAvatarMutation, SetPersonAvatarMutationVariables>;
export const SetNodeVisibilityDocument = gql`
    mutation SetNodeVisibility($privateNetwork: Boolean, $localNetwork: Boolean) {
  setNodeVisibility(privateNetwork: $privateNetwork, localNetwork: $localNetwork) {
    privateNetwork
    localNetwork
  }
}
    `;

/**
 * __useSetNodeVisibilityMutation__
 *
 * To run a mutation, you first call `useSetNodeVisibilityMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetNodeVisibilityMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetNodeVisibilityMutation({
 *   variables: {
 *     privateNetwork: // value for 'privateNetwork'
 *     localNetwork: // value for 'localNetwork'
 *   },
 * });
 */
export function useSetNodeVisibilityMutation(options: VueApolloComposable.UseMutationOptions<SetNodeVisibilityMutation, SetNodeVisibilityMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetNodeVisibilityMutation, SetNodeVisibilityMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetNodeVisibilityMutation, SetNodeVisibilityMutationVariables>(SetNodeVisibilityDocument, options);
}
export type SetNodeVisibilityMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetNodeVisibilityMutation, SetNodeVisibilityMutationVariables>;
export const AcceptPairRequestDocument = gql`
    mutation AcceptPairRequest($id: String!, $name: String) {
  acceptPairRequest(id: $id, name: $name) {
    ...PeerNodeFields
  }
}
    ${PeerNodeFieldsFragmentDoc}`;

/**
 * __useAcceptPairRequestMutation__
 *
 * To run a mutation, you first call `useAcceptPairRequestMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useAcceptPairRequestMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useAcceptPairRequestMutation({
 *   variables: {
 *     id: // value for 'id'
 *     name: // value for 'name'
 *   },
 * });
 */
export function useAcceptPairRequestMutation(options: VueApolloComposable.UseMutationOptions<AcceptPairRequestMutation, AcceptPairRequestMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<AcceptPairRequestMutation, AcceptPairRequestMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<AcceptPairRequestMutation, AcceptPairRequestMutationVariables>(AcceptPairRequestDocument, options);
}
export type AcceptPairRequestMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<AcceptPairRequestMutation, AcceptPairRequestMutationVariables>;
export const RejectPairRequestDocument = gql`
    mutation RejectPairRequest($id: String!) {
  rejectPairRequest(id: $id)
}
    `;

/**
 * __useRejectPairRequestMutation__
 *
 * To run a mutation, you first call `useRejectPairRequestMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRejectPairRequestMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRejectPairRequestMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useRejectPairRequestMutation(options: VueApolloComposable.UseMutationOptions<RejectPairRequestMutation, RejectPairRequestMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RejectPairRequestMutation, RejectPairRequestMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RejectPairRequestMutation, RejectPairRequestMutationVariables>(RejectPairRequestDocument, options);
}
export type RejectPairRequestMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RejectPairRequestMutation, RejectPairRequestMutationVariables>;
export const CancelPairRequestDocument = gql`
    mutation CancelPairRequest($requestId: String!) {
  cancelPairRequest(requestId: $requestId)
}
    `;

/**
 * __useCancelPairRequestMutation__
 *
 * To run a mutation, you first call `useCancelPairRequestMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCancelPairRequestMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCancelPairRequestMutation({
 *   variables: {
 *     requestId: // value for 'requestId'
 *   },
 * });
 */
export function useCancelPairRequestMutation(options: VueApolloComposable.UseMutationOptions<CancelPairRequestMutation, CancelPairRequestMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CancelPairRequestMutation, CancelPairRequestMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CancelPairRequestMutation, CancelPairRequestMutationVariables>(CancelPairRequestDocument, options);
}
export type CancelPairRequestMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CancelPairRequestMutation, CancelPairRequestMutationVariables>;
export const UseVpnNetworkDocument = gql`
    mutation UseVpnNetwork($address: String!) {
  useVpnNetwork(address: $address) {
    ...PrivateNetworkVpnFields
  }
}
    ${PrivateNetworkVpnFieldsFragmentDoc}`;

/**
 * __useUseVpnNetworkMutation__
 *
 * To run a mutation, you first call `useUseVpnNetworkMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUseVpnNetworkMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUseVpnNetworkMutation({
 *   variables: {
 *     address: // value for 'address'
 *   },
 * });
 */
export function useUseVpnNetworkMutation(options: VueApolloComposable.UseMutationOptions<UseVpnNetworkMutation, UseVpnNetworkMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UseVpnNetworkMutation, UseVpnNetworkMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UseVpnNetworkMutation, UseVpnNetworkMutationVariables>(UseVpnNetworkDocument, options);
}
export type UseVpnNetworkMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UseVpnNetworkMutation, UseVpnNetworkMutationVariables>;
export const StopUsingVpnNetworkDocument = gql`
    mutation StopUsingVpnNetwork {
  stopUsingVpnNetwork {
    ...PrivateNetworkVpnFields
  }
}
    ${PrivateNetworkVpnFieldsFragmentDoc}`;

/**
 * __useStopUsingVpnNetworkMutation__
 *
 * To run a mutation, you first call `useStopUsingVpnNetworkMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useStopUsingVpnNetworkMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useStopUsingVpnNetworkMutation();
 */
export function useStopUsingVpnNetworkMutation(options: VueApolloComposable.UseMutationOptions<StopUsingVpnNetworkMutation, StopUsingVpnNetworkMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<StopUsingVpnNetworkMutation, StopUsingVpnNetworkMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<StopUsingVpnNetworkMutation, StopUsingVpnNetworkMutationVariables>(StopUsingVpnNetworkDocument, options);
}
export type StopUsingVpnNetworkMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<StopUsingVpnNetworkMutation, StopUsingVpnNetworkMutationVariables>;
export const CreateProjectDocument = gql`
    mutation CreateProject($input: CreateProjectInput!) {
  createProject(input: $input) {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useCreateProjectMutation__
 *
 * To run a mutation, you first call `useCreateProjectMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateProjectMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateProjectMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateProjectMutation(options: VueApolloComposable.UseMutationOptions<CreateProjectMutation, CreateProjectMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateProjectMutation, CreateProjectMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateProjectMutation, CreateProjectMutationVariables>(CreateProjectDocument, options);
}
export type CreateProjectMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateProjectMutation, CreateProjectMutationVariables>;
export const UpdateProjectDocument = gql`
    mutation UpdateProject($input: UpdateProjectInput!) {
  updateProject(input: $input) {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useUpdateProjectMutation__
 *
 * To run a mutation, you first call `useUpdateProjectMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateProjectMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateProjectMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateProjectMutation(options: VueApolloComposable.UseMutationOptions<UpdateProjectMutation, UpdateProjectMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateProjectMutation, UpdateProjectMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateProjectMutation, UpdateProjectMutationVariables>(UpdateProjectDocument, options);
}
export type UpdateProjectMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateProjectMutation, UpdateProjectMutationVariables>;
export const DeleteProjectDocument = gql`
    mutation DeleteProject($projectId: String!) {
  deleteProject(projectId: $projectId)
}
    `;

/**
 * __useDeleteProjectMutation__
 *
 * To run a mutation, you first call `useDeleteProjectMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteProjectMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteProjectMutation({
 *   variables: {
 *     projectId: // value for 'projectId'
 *   },
 * });
 */
export function useDeleteProjectMutation(options: VueApolloComposable.UseMutationOptions<DeleteProjectMutation, DeleteProjectMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteProjectMutation, DeleteProjectMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteProjectMutation, DeleteProjectMutationVariables>(DeleteProjectDocument, options);
}
export type DeleteProjectMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteProjectMutation, DeleteProjectMutationVariables>;
export const AddProjectWorkspaceDocument = gql`
    mutation AddProjectWorkspace($input: AddProjectWorkspaceInput!) {
  addProjectWorkspace(input: $input) {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useAddProjectWorkspaceMutation__
 *
 * To run a mutation, you first call `useAddProjectWorkspaceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useAddProjectWorkspaceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useAddProjectWorkspaceMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useAddProjectWorkspaceMutation(options: VueApolloComposable.UseMutationOptions<AddProjectWorkspaceMutation, AddProjectWorkspaceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<AddProjectWorkspaceMutation, AddProjectWorkspaceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<AddProjectWorkspaceMutation, AddProjectWorkspaceMutationVariables>(AddProjectWorkspaceDocument, options);
}
export type AddProjectWorkspaceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<AddProjectWorkspaceMutation, AddProjectWorkspaceMutationVariables>;
export const UpdateProjectWorkspaceDocument = gql`
    mutation UpdateProjectWorkspace($input: UpdateProjectWorkspaceInput!) {
  updateProjectWorkspace(input: $input) {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useUpdateProjectWorkspaceMutation__
 *
 * To run a mutation, you first call `useUpdateProjectWorkspaceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateProjectWorkspaceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateProjectWorkspaceMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateProjectWorkspaceMutation(options: VueApolloComposable.UseMutationOptions<UpdateProjectWorkspaceMutation, UpdateProjectWorkspaceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateProjectWorkspaceMutation, UpdateProjectWorkspaceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateProjectWorkspaceMutation, UpdateProjectWorkspaceMutationVariables>(UpdateProjectWorkspaceDocument, options);
}
export type UpdateProjectWorkspaceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateProjectWorkspaceMutation, UpdateProjectWorkspaceMutationVariables>;
export const RemoveProjectWorkspaceDocument = gql`
    mutation RemoveProjectWorkspace($input: RemoveProjectWorkspaceInput!) {
  removeProjectWorkspace(input: $input) {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useRemoveProjectWorkspaceMutation__
 *
 * To run a mutation, you first call `useRemoveProjectWorkspaceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveProjectWorkspaceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveProjectWorkspaceMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useRemoveProjectWorkspaceMutation(options: VueApolloComposable.UseMutationOptions<RemoveProjectWorkspaceMutation, RemoveProjectWorkspaceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveProjectWorkspaceMutation, RemoveProjectWorkspaceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveProjectWorkspaceMutation, RemoveProjectWorkspaceMutationVariables>(RemoveProjectWorkspaceDocument, options);
}
export type RemoveProjectWorkspaceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveProjectWorkspaceMutation, RemoveProjectWorkspaceMutationVariables>;
export const CreateProjectTaskDocument = gql`
    mutation CreateProjectTask($input: CreateProjectTaskInput!) {
  createProjectTask(input: $input) {
    ...ProjectTaskFields
  }
}
    ${ProjectTaskFieldsFragmentDoc}`;

/**
 * __useCreateProjectTaskMutation__
 *
 * To run a mutation, you first call `useCreateProjectTaskMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateProjectTaskMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateProjectTaskMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateProjectTaskMutation(options: VueApolloComposable.UseMutationOptions<CreateProjectTaskMutation, CreateProjectTaskMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateProjectTaskMutation, CreateProjectTaskMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateProjectTaskMutation, CreateProjectTaskMutationVariables>(CreateProjectTaskDocument, options);
}
export type CreateProjectTaskMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateProjectTaskMutation, CreateProjectTaskMutationVariables>;
export const UpdateProjectTaskDocument = gql`
    mutation UpdateProjectTask($input: UpdateProjectTaskInput!) {
  updateProjectTask(input: $input) {
    ...ProjectTaskFields
  }
}
    ${ProjectTaskFieldsFragmentDoc}`;

/**
 * __useUpdateProjectTaskMutation__
 *
 * To run a mutation, you first call `useUpdateProjectTaskMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateProjectTaskMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateProjectTaskMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateProjectTaskMutation(options: VueApolloComposable.UseMutationOptions<UpdateProjectTaskMutation, UpdateProjectTaskMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateProjectTaskMutation, UpdateProjectTaskMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateProjectTaskMutation, UpdateProjectTaskMutationVariables>(UpdateProjectTaskDocument, options);
}
export type UpdateProjectTaskMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateProjectTaskMutation, UpdateProjectTaskMutationVariables>;
export const AddProjectTaskCommentDocument = gql`
    mutation AddProjectTaskComment($input: AddProjectTaskCommentInput!) {
  addProjectTaskComment(input: $input) {
    ...ProjectTaskFields
  }
}
    ${ProjectTaskFieldsFragmentDoc}`;

/**
 * __useAddProjectTaskCommentMutation__
 *
 * To run a mutation, you first call `useAddProjectTaskCommentMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useAddProjectTaskCommentMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useAddProjectTaskCommentMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useAddProjectTaskCommentMutation(options: VueApolloComposable.UseMutationOptions<AddProjectTaskCommentMutation, AddProjectTaskCommentMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<AddProjectTaskCommentMutation, AddProjectTaskCommentMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<AddProjectTaskCommentMutation, AddProjectTaskCommentMutationVariables>(AddProjectTaskCommentDocument, options);
}
export type AddProjectTaskCommentMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<AddProjectTaskCommentMutation, AddProjectTaskCommentMutationVariables>;
export const DeleteProjectTaskDocument = gql`
    mutation DeleteProjectTask($input: DeleteProjectTaskInput!) {
  deleteProjectTask(input: $input)
}
    `;

/**
 * __useDeleteProjectTaskMutation__
 *
 * To run a mutation, you first call `useDeleteProjectTaskMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteProjectTaskMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteProjectTaskMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useDeleteProjectTaskMutation(options: VueApolloComposable.UseMutationOptions<DeleteProjectTaskMutation, DeleteProjectTaskMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteProjectTaskMutation, DeleteProjectTaskMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteProjectTaskMutation, DeleteProjectTaskMutationVariables>(DeleteProjectTaskDocument, options);
}
export type DeleteProjectTaskMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteProjectTaskMutation, DeleteProjectTaskMutationVariables>;
export const CreatePairingGrantDocument = gql`
    mutation CreatePairingGrant($relation: String!, $forNodeId: String!, $forMachine: String, $nameForAsker: String) {
  createPairingGrant(
    relation: $relation
    forNodeId: $forNodeId
    forMachine: $forMachine
    nameForAsker: $nameForAsker
  ) {
    grant
    expiresAt
    addresses
  }
}
    `;

/**
 * __useCreatePairingGrantMutation__
 *
 * To run a mutation, you first call `useCreatePairingGrantMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreatePairingGrantMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreatePairingGrantMutation({
 *   variables: {
 *     relation: // value for 'relation'
 *     forNodeId: // value for 'forNodeId'
 *     forMachine: // value for 'forMachine'
 *     nameForAsker: // value for 'nameForAsker'
 *   },
 * });
 */
export function useCreatePairingGrantMutation(options: VueApolloComposable.UseMutationOptions<CreatePairingGrantMutation, CreatePairingGrantMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreatePairingGrantMutation, CreatePairingGrantMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreatePairingGrantMutation, CreatePairingGrantMutationVariables>(CreatePairingGrantDocument, options);
}
export type CreatePairingGrantMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreatePairingGrantMutation, CreatePairingGrantMutationVariables>;
export const PairWithNodeDocument = gql`
    mutation PairWithNode($address: String!, $addresses: [String!], $grant: String, $nodeId: String, $name: String, $machine: String) {
  pairWithNode(
    address: $address
    addresses: $addresses
    grant: $grant
    nodeId: $nodeId
    name: $name
    machine: $machine
  ) {
    state
    requestId
    peer {
      ...PeerNodeFields
    }
  }
}
    ${PeerNodeFieldsFragmentDoc}`;

/**
 * __usePairWithNodeMutation__
 *
 * To run a mutation, you first call `usePairWithNodeMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `usePairWithNodeMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = usePairWithNodeMutation({
 *   variables: {
 *     address: // value for 'address'
 *     addresses: // value for 'addresses'
 *     grant: // value for 'grant'
 *     nodeId: // value for 'nodeId'
 *     name: // value for 'name'
 *     machine: // value for 'machine'
 *   },
 * });
 */
export function usePairWithNodeMutation(options: VueApolloComposable.UseMutationOptions<PairWithNodeMutation, PairWithNodeMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<PairWithNodeMutation, PairWithNodeMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<PairWithNodeMutation, PairWithNodeMutationVariables>(PairWithNodeDocument, options);
}
export type PairWithNodeMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<PairWithNodeMutation, PairWithNodeMutationVariables>;
export const RenamePeerNodeDocument = gql`
    mutation RenamePeerNode($nodeId: String!, $name: String!) {
  renamePeerNode(nodeId: $nodeId, name: $name) {
    ...PeerNodeFields
  }
}
    ${PeerNodeFieldsFragmentDoc}`;

/**
 * __useRenamePeerNodeMutation__
 *
 * To run a mutation, you first call `useRenamePeerNodeMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRenamePeerNodeMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRenamePeerNodeMutation({
 *   variables: {
 *     nodeId: // value for 'nodeId'
 *     name: // value for 'name'
 *   },
 * });
 */
export function useRenamePeerNodeMutation(options: VueApolloComposable.UseMutationOptions<RenamePeerNodeMutation, RenamePeerNodeMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RenamePeerNodeMutation, RenamePeerNodeMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RenamePeerNodeMutation, RenamePeerNodeMutationVariables>(RenamePeerNodeDocument, options);
}
export type RenamePeerNodeMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RenamePeerNodeMutation, RenamePeerNodeMutationVariables>;
export const ChangePeerAddressDocument = gql`
    mutation ChangePeerAddress($nodeId: String!, $address: String!) {
  changePeerAddress(nodeId: $nodeId, address: $address) {
    ...PeerNodeFields
  }
}
    ${PeerNodeFieldsFragmentDoc}`;

/**
 * __useChangePeerAddressMutation__
 *
 * To run a mutation, you first call `useChangePeerAddressMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useChangePeerAddressMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useChangePeerAddressMutation({
 *   variables: {
 *     nodeId: // value for 'nodeId'
 *     address: // value for 'address'
 *   },
 * });
 */
export function useChangePeerAddressMutation(options: VueApolloComposable.UseMutationOptions<ChangePeerAddressMutation, ChangePeerAddressMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ChangePeerAddressMutation, ChangePeerAddressMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ChangePeerAddressMutation, ChangePeerAddressMutationVariables>(ChangePeerAddressDocument, options);
}
export type ChangePeerAddressMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ChangePeerAddressMutation, ChangePeerAddressMutationVariables>;
export const UnpairPeerNodeDocument = gql`
    mutation UnpairPeerNode($nodeId: String!) {
  unpairPeerNode(nodeId: $nodeId)
}
    `;

/**
 * __useUnpairPeerNodeMutation__
 *
 * To run a mutation, you first call `useUnpairPeerNodeMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUnpairPeerNodeMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUnpairPeerNodeMutation({
 *   variables: {
 *     nodeId: // value for 'nodeId'
 *   },
 * });
 */
export function useUnpairPeerNodeMutation(options: VueApolloComposable.UseMutationOptions<UnpairPeerNodeMutation, UnpairPeerNodeMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UnpairPeerNodeMutation, UnpairPeerNodeMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UnpairPeerNodeMutation, UnpairPeerNodeMutationVariables>(UnpairPeerNodeDocument, options);
}
export type UnpairPeerNodeMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UnpairPeerNodeMutation, UnpairPeerNodeMutationVariables>;
export const DeleteStoredRunDocument = gql`
    mutation DeleteStoredRun($runId: String!) {
  deleteStoredRun(runId: $runId) {
    success
    message
  }
}
    `;

/**
 * __useDeleteStoredRunMutation__
 *
 * To run a mutation, you first call `useDeleteStoredRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteStoredRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteStoredRunMutation({
 *   variables: {
 *     runId: // value for 'runId'
 *   },
 * });
 */
export function useDeleteStoredRunMutation(options: VueApolloComposable.UseMutationOptions<DeleteStoredRunMutation, DeleteStoredRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteStoredRunMutation, DeleteStoredRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteStoredRunMutation, DeleteStoredRunMutationVariables>(DeleteStoredRunDocument, options);
}
export type DeleteStoredRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteStoredRunMutation, DeleteStoredRunMutationVariables>;
export const ArchiveStoredRunDocument = gql`
    mutation ArchiveStoredRun($runId: String!) {
  archiveStoredRun(runId: $runId) {
    success
    message
  }
}
    `;

/**
 * __useArchiveStoredRunMutation__
 *
 * To run a mutation, you first call `useArchiveStoredRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useArchiveStoredRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useArchiveStoredRunMutation({
 *   variables: {
 *     runId: // value for 'runId'
 *   },
 * });
 */
export function useArchiveStoredRunMutation(options: VueApolloComposable.UseMutationOptions<ArchiveStoredRunMutation, ArchiveStoredRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ArchiveStoredRunMutation, ArchiveStoredRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ArchiveStoredRunMutation, ArchiveStoredRunMutationVariables>(ArchiveStoredRunDocument, options);
}
export type ArchiveStoredRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ArchiveStoredRunMutation, ArchiveStoredRunMutationVariables>;
export const ArchiveStoredAgentRunGroupDocument = gql`
    mutation ArchiveStoredAgentRunGroup($workspaceRootPath: String!, $agentDefinitionId: String!) {
  archiveStoredAgentRunGroup(
    workspaceRootPath: $workspaceRootPath
    agentDefinitionId: $agentDefinitionId
  ) {
    archivedRunIds
    activeRunIds
    failedRunIds
  }
}
    `;

/**
 * __useArchiveStoredAgentRunGroupMutation__
 *
 * To run a mutation, you first call `useArchiveStoredAgentRunGroupMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useArchiveStoredAgentRunGroupMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useArchiveStoredAgentRunGroupMutation({
 *   variables: {
 *     workspaceRootPath: // value for 'workspaceRootPath'
 *     agentDefinitionId: // value for 'agentDefinitionId'
 *   },
 * });
 */
export function useArchiveStoredAgentRunGroupMutation(options: VueApolloComposable.UseMutationOptions<ArchiveStoredAgentRunGroupMutation, ArchiveStoredAgentRunGroupMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ArchiveStoredAgentRunGroupMutation, ArchiveStoredAgentRunGroupMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ArchiveStoredAgentRunGroupMutation, ArchiveStoredAgentRunGroupMutationVariables>(ArchiveStoredAgentRunGroupDocument, options);
}
export type ArchiveStoredAgentRunGroupMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ArchiveStoredAgentRunGroupMutation, ArchiveStoredAgentRunGroupMutationVariables>;
export const DeleteStoredTeamRunDocument = gql`
    mutation DeleteStoredTeamRun($teamRunId: String!) {
  deleteStoredTeamRun(teamRunId: $teamRunId) {
    success
    message
  }
}
    `;

/**
 * __useDeleteStoredTeamRunMutation__
 *
 * To run a mutation, you first call `useDeleteStoredTeamRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteStoredTeamRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteStoredTeamRunMutation({
 *   variables: {
 *     teamRunId: // value for 'teamRunId'
 *   },
 * });
 */
export function useDeleteStoredTeamRunMutation(options: VueApolloComposable.UseMutationOptions<DeleteStoredTeamRunMutation, DeleteStoredTeamRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteStoredTeamRunMutation, DeleteStoredTeamRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteStoredTeamRunMutation, DeleteStoredTeamRunMutationVariables>(DeleteStoredTeamRunDocument, options);
}
export type DeleteStoredTeamRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteStoredTeamRunMutation, DeleteStoredTeamRunMutationVariables>;
export const ArchiveStoredTeamRunDocument = gql`
    mutation ArchiveStoredTeamRun($teamRunId: String!) {
  archiveStoredTeamRun(teamRunId: $teamRunId) {
    success
    message
  }
}
    `;

/**
 * __useArchiveStoredTeamRunMutation__
 *
 * To run a mutation, you first call `useArchiveStoredTeamRunMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useArchiveStoredTeamRunMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useArchiveStoredTeamRunMutation({
 *   variables: {
 *     teamRunId: // value for 'teamRunId'
 *   },
 * });
 */
export function useArchiveStoredTeamRunMutation(options: VueApolloComposable.UseMutationOptions<ArchiveStoredTeamRunMutation, ArchiveStoredTeamRunMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ArchiveStoredTeamRunMutation, ArchiveStoredTeamRunMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ArchiveStoredTeamRunMutation, ArchiveStoredTeamRunMutationVariables>(ArchiveStoredTeamRunDocument, options);
}
export type ArchiveStoredTeamRunMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ArchiveStoredTeamRunMutation, ArchiveStoredTeamRunMutationVariables>;
export const UpdateStoppedAgentRunSelectionDocument = gql`
    mutation UpdateStoppedAgentRunSelection($input: UpdateStoppedAgentRunSelectionInput!) {
  updateStoppedAgentRunSelection(input: $input) {
    success
    outcome
    message
    isActive
    editability {
      editable
      reason
    }
    canonicalSelection {
      runtimeKind
      llmModelIdentifier
      llmConfig
    }
    fieldErrors {
      path
      message
    }
  }
}
    `;

/**
 * __useUpdateStoppedAgentRunSelectionMutation__
 *
 * To run a mutation, you first call `useUpdateStoppedAgentRunSelectionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateStoppedAgentRunSelectionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateStoppedAgentRunSelectionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateStoppedAgentRunSelectionMutation(options: VueApolloComposable.UseMutationOptions<UpdateStoppedAgentRunSelectionMutation, UpdateStoppedAgentRunSelectionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateStoppedAgentRunSelectionMutation, UpdateStoppedAgentRunSelectionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateStoppedAgentRunSelectionMutation, UpdateStoppedAgentRunSelectionMutationVariables>(UpdateStoppedAgentRunSelectionDocument, options);
}
export type UpdateStoppedAgentRunSelectionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateStoppedAgentRunSelectionMutation, UpdateStoppedAgentRunSelectionMutationVariables>;
export const UpdateServerSettingDocument = gql`
    mutation UpdateServerSetting($key: String!, $value: String!) {
  updateServerSetting(key: $key, value: $value)
}
    `;

/**
 * __useUpdateServerSettingMutation__
 *
 * To run a mutation, you first call `useUpdateServerSettingMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateServerSettingMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateServerSettingMutation({
 *   variables: {
 *     key: // value for 'key'
 *     value: // value for 'value'
 *   },
 * });
 */
export function useUpdateServerSettingMutation(options: VueApolloComposable.UseMutationOptions<UpdateServerSettingMutation, UpdateServerSettingMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateServerSettingMutation, UpdateServerSettingMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateServerSettingMutation, UpdateServerSettingMutationVariables>(UpdateServerSettingDocument, options);
}
export type UpdateServerSettingMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateServerSettingMutation, UpdateServerSettingMutationVariables>;
export const DeleteServerSettingDocument = gql`
    mutation DeleteServerSetting($key: String!) {
  deleteServerSetting(key: $key)
}
    `;

/**
 * __useDeleteServerSettingMutation__
 *
 * To run a mutation, you first call `useDeleteServerSettingMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteServerSettingMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteServerSettingMutation({
 *   variables: {
 *     key: // value for 'key'
 *   },
 * });
 */
export function useDeleteServerSettingMutation(options: VueApolloComposable.UseMutationOptions<DeleteServerSettingMutation, DeleteServerSettingMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteServerSettingMutation, DeleteServerSettingMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteServerSettingMutation, DeleteServerSettingMutationVariables>(DeleteServerSettingDocument, options);
}
export type DeleteServerSettingMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteServerSettingMutation, DeleteServerSettingMutationVariables>;
export const UseSearchProviderDocument = gql`
    mutation UseSearchProvider($provider: String!) {
  useSearchProvider(provider: $provider)
}
    `;

/**
 * __useUseSearchProviderMutation__
 *
 * To run a mutation, you first call `useUseSearchProviderMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUseSearchProviderMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUseSearchProviderMutation({
 *   variables: {
 *     provider: // value for 'provider'
 *   },
 * });
 */
export function useUseSearchProviderMutation(options: VueApolloComposable.UseMutationOptions<UseSearchProviderMutation, UseSearchProviderMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UseSearchProviderMutation, UseSearchProviderMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UseSearchProviderMutation, UseSearchProviderMutationVariables>(UseSearchProviderDocument, options);
}
export type UseSearchProviderMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UseSearchProviderMutation, UseSearchProviderMutationVariables>;
export const ReloadToolSchemaDocument = gql`
    mutation ReloadToolSchema($name: String!) {
  reloadToolSchema(name: $name) {
    success
    message
    tool {
      __typename
      name
      description
      origin
      category
      argumentSchema {
        __typename
        parameters {
          __typename
          name
          paramType
          description
          required
          defaultValue
          enumValues
          jsonSchema
        }
      }
    }
  }
}
    `;

/**
 * __useReloadToolSchemaMutation__
 *
 * To run a mutation, you first call `useReloadToolSchemaMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReloadToolSchemaMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReloadToolSchemaMutation({
 *   variables: {
 *     name: // value for 'name'
 *   },
 * });
 */
export function useReloadToolSchemaMutation(options: VueApolloComposable.UseMutationOptions<ReloadToolSchemaMutation, ReloadToolSchemaMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReloadToolSchemaMutation, ReloadToolSchemaMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReloadToolSchemaMutation, ReloadToolSchemaMutationVariables>(ReloadToolSchemaDocument, options);
}
export type ReloadToolSchemaMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReloadToolSchemaMutation, ReloadToolSchemaMutationVariables>;
export const CreateWorkspaceDocument = gql`
    mutation CreateWorkspace($input: CreateWorkspaceInput!) {
  createWorkspace(input: $input) {
    __typename
    workspaceId
    name
    displayName
    config
    workspaceRootPath
    absolutePath
    kind
    isTemp
  }
}
    `;

/**
 * __useCreateWorkspaceMutation__
 *
 * To run a mutation, you first call `useCreateWorkspaceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateWorkspaceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateWorkspaceMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateWorkspaceMutation(options: VueApolloComposable.UseMutationOptions<CreateWorkspaceMutation, CreateWorkspaceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateWorkspaceMutation, CreateWorkspaceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateWorkspaceMutation, CreateWorkspaceMutationVariables>(CreateWorkspaceDocument, options);
}
export type CreateWorkspaceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateWorkspaceMutation, CreateWorkspaceMutationVariables>;
export const RemoveWorkspaceDocument = gql`
    mutation RemoveWorkspace($input: RemoveWorkspaceInput!) {
  removeWorkspace(input: $input) {
    success
    message
    workspaceId
    workspaceRootPath
  }
}
    `;

/**
 * __useRemoveWorkspaceMutation__
 *
 * To run a mutation, you first call `useRemoveWorkspaceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveWorkspaceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveWorkspaceMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useRemoveWorkspaceMutation(options: VueApolloComposable.UseMutationOptions<RemoveWorkspaceMutation, RemoveWorkspaceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveWorkspaceMutation, RemoveWorkspaceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveWorkspaceMutation, RemoveWorkspaceMutationVariables>(RemoveWorkspaceDocument, options);
}
export type RemoveWorkspaceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveWorkspaceMutation, RemoveWorkspaceMutationVariables>;
export const AgentBackgroundTaskViewDocument = gql`
    query AgentBackgroundTaskView($agentRunId: String!) {
  agentBackgroundTaskView(agentRunId: $agentRunId) {
    __typename
    ... on AgentBackgroundTaskSnapshot {
      agentRunId
      runInstanceId
      observedAt
      tasks {
        taskId
        kind
        description
        command
        status
        exitCode
        startedAt
      }
    }
    ... on AgentBackgroundTaskEventStream {
      agentRunId
      currentTasks: tasks {
        taskId
        kind
        description
        command
        status
        summary
        endReason
        exitCode
        startedAt
      }
    }
    ... on AgentBackgroundTaskUnsupported {
      agentRunId
      reason
    }
    ... on AgentBackgroundTaskUnavailable {
      agentRunId
      reason
    }
  }
}
    `;

/**
 * __useAgentBackgroundTaskViewQuery__
 *
 * To run a query within a Vue component, call `useAgentBackgroundTaskViewQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentBackgroundTaskViewQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentBackgroundTaskViewQuery({
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function useAgentBackgroundTaskViewQuery(variables: AgentBackgroundTaskViewQueryVariables | VueCompositionApi.Ref<AgentBackgroundTaskViewQueryVariables> | ReactiveFunction<AgentBackgroundTaskViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>(AgentBackgroundTaskViewDocument, variables, options);
}
export function useAgentBackgroundTaskViewLazyQuery(variables?: AgentBackgroundTaskViewQueryVariables | VueCompositionApi.Ref<AgentBackgroundTaskViewQueryVariables> | ReactiveFunction<AgentBackgroundTaskViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>(AgentBackgroundTaskViewDocument, variables, options);
}
export type AgentBackgroundTaskViewQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentBackgroundTaskViewQuery, AgentBackgroundTaskViewQueryVariables>;
export const GetAgentCustomizationOptionsDocument = gql`
    query GetAgentCustomizationOptions {
  availableToolNames
  availableOptionalInputProcessorNames
  availableOptionalLlmResponseProcessorNames
  availableOptionalToolExecutionResultProcessorNames
  availableOptionalToolInvocationPreprocessorNames
  availableOptionalLifecycleProcessorNames
}
    `;

/**
 * __useGetAgentCustomizationOptionsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentCustomizationOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentCustomizationOptionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentCustomizationOptionsQuery();
 */
export function useGetAgentCustomizationOptionsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>(GetAgentCustomizationOptionsDocument, {}, options);
}
export function useGetAgentCustomizationOptionsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>(GetAgentCustomizationOptionsDocument, {}, options);
}
export type GetAgentCustomizationOptionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentCustomizationOptionsQuery, GetAgentCustomizationOptionsQueryVariables>;
export const GetAgentDefinitionsDocument = gql`
    query GetAgentDefinitions {
  agentDefinitions {
    __typename
    id
    name
    role
    description
    instructions
    category
    avatarUrl
    userAvatarUrl
    toolNames
    inputProcessorNames
    llmResponseProcessorNames
    toolExecutionResultProcessorNames
    toolInvocationPreprocessorNames
    lifecycleProcessorNames
    skillNames
    skillScope
    ownershipScope
    ownerTeamId
    ownerTeamName
    ownerApplicationId
    ownerApplicationName
    ownerPackageId
    ownerLocalApplicationId
    internal
    semanticMemoryPath
    personalSettings
    personalSettingsBase
    defaultLaunchConfig {
      llmModelIdentifier
      runtimeKind
      llmConfig
    }
    loadIssue {
      code
      reason
      definitionPath
      packageRoot
    }
  }
}
    `;

/**
 * __useGetAgentDefinitionsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentDefinitionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentDefinitionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentDefinitionsQuery();
 */
export function useGetAgentDefinitionsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>(GetAgentDefinitionsDocument, {}, options);
}
export function useGetAgentDefinitionsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>(GetAgentDefinitionsDocument, {}, options);
}
export type GetAgentDefinitionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentDefinitionsQuery, GetAgentDefinitionsQueryVariables>;
export const GetAgentOrgDefinitionsDocument = gql`
    query GetAgentOrgDefinitions {
  agentOrgDefinitions {
    id
    name
    description
    instructions
    category
    avatarUrl
    userAvatarUrl
    revision
    personalSettings
    personalSettingsBase
    handoffs {
      from
      to
      rules
    }
    members {
      memberName
      ref
      refType
      refScope
    }
    defaultLaunchConfig {
      llmModelIdentifier
      runtimeKind
      llmConfig
    }
    loadIssues {
      kind
      definitionId
      name
      code
      reason
      definitionPath
      packageRoot
      usingLastGood
    }
  }
}
    `;

/**
 * __useGetAgentOrgDefinitionsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgDefinitionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgDefinitionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgDefinitionsQuery();
 */
export function useGetAgentOrgDefinitionsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>(GetAgentOrgDefinitionsDocument, {}, options);
}
export function useGetAgentOrgDefinitionsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>(GetAgentOrgDefinitionsDocument, {}, options);
}
export type GetAgentOrgDefinitionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgDefinitionsQuery, GetAgentOrgDefinitionsQueryVariables>;
export const GetAgentOrgEndpointCatalogDocument = gql`
    query GetAgentOrgEndpointCatalog($id: String!) {
  agentOrgEndpointCatalog(id: $id) {
    from {
      kind
      address
      memberName
      definitionId
      coordinatorAddress
      coordinatorMemberName
    }
    to {
      kind
      address
      memberName
      definitionId
      coordinatorAddress
      coordinatorMemberName
    }
  }
}
    `;

/**
 * __useGetAgentOrgEndpointCatalogQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgEndpointCatalogQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgEndpointCatalogQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgEndpointCatalogQuery({
 *   id: // value for 'id'
 * });
 */
export function useGetAgentOrgEndpointCatalogQuery(variables: GetAgentOrgEndpointCatalogQueryVariables | VueCompositionApi.Ref<GetAgentOrgEndpointCatalogQueryVariables> | ReactiveFunction<GetAgentOrgEndpointCatalogQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>(GetAgentOrgEndpointCatalogDocument, variables, options);
}
export function useGetAgentOrgEndpointCatalogLazyQuery(variables?: GetAgentOrgEndpointCatalogQueryVariables | VueCompositionApi.Ref<GetAgentOrgEndpointCatalogQueryVariables> | ReactiveFunction<GetAgentOrgEndpointCatalogQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>(GetAgentOrgEndpointCatalogDocument, variables, options);
}
export type GetAgentOrgEndpointCatalogQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgEndpointCatalogQuery, GetAgentOrgEndpointCatalogQueryVariables>;
export const GetAgentOrgReferencedAgentDocument = gql`
    query GetAgentOrgReferencedAgent($id: String!) {
  agentDefinition(id: $id) {
    id
    name
    description
    ownershipScope
    ownerOrgId
    ownerTeamId
    defaultLaunchConfig {
      llmModelIdentifier
      runtimeKind
      llmConfig
    }
  }
}
    `;

/**
 * __useGetAgentOrgReferencedAgentQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgReferencedAgentQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgReferencedAgentQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgReferencedAgentQuery({
 *   id: // value for 'id'
 * });
 */
export function useGetAgentOrgReferencedAgentQuery(variables: GetAgentOrgReferencedAgentQueryVariables | VueCompositionApi.Ref<GetAgentOrgReferencedAgentQueryVariables> | ReactiveFunction<GetAgentOrgReferencedAgentQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>(GetAgentOrgReferencedAgentDocument, variables, options);
}
export function useGetAgentOrgReferencedAgentLazyQuery(variables?: GetAgentOrgReferencedAgentQueryVariables | VueCompositionApi.Ref<GetAgentOrgReferencedAgentQueryVariables> | ReactiveFunction<GetAgentOrgReferencedAgentQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>(GetAgentOrgReferencedAgentDocument, variables, options);
}
export type GetAgentOrgReferencedAgentQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgReferencedAgentQuery, GetAgentOrgReferencedAgentQueryVariables>;
export const GetAgentOrgReferencedTeamDocument = gql`
    query GetAgentOrgReferencedTeam($id: String!) {
  agentTeamDefinition(id: $id) {
    id
    name
    description
    instructions
    category
    avatarUrl
    revision
    handoffs {
      from
      to
      rules
    }
    ownershipScope
    ownerOrgId
    ownerOrgName
    coordinatorMemberName
    ownerTeamId
    ownerTeamName
    ownerApplicationId
    ownerApplicationName
    ownerPackageId
    ownerLocalApplicationId
    defaultLaunchConfig {
      llmModelIdentifier
      runtimeKind
      llmConfig
    }
    nodes {
      memberName
      ref
      refScope
    }
  }
}
    `;

/**
 * __useGetAgentOrgReferencedTeamQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgReferencedTeamQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgReferencedTeamQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgReferencedTeamQuery({
 *   id: // value for 'id'
 * });
 */
export function useGetAgentOrgReferencedTeamQuery(variables: GetAgentOrgReferencedTeamQueryVariables | VueCompositionApi.Ref<GetAgentOrgReferencedTeamQueryVariables> | ReactiveFunction<GetAgentOrgReferencedTeamQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>(GetAgentOrgReferencedTeamDocument, variables, options);
}
export function useGetAgentOrgReferencedTeamLazyQuery(variables?: GetAgentOrgReferencedTeamQueryVariables | VueCompositionApi.Ref<GetAgentOrgReferencedTeamQueryVariables> | ReactiveFunction<GetAgentOrgReferencedTeamQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>(GetAgentOrgReferencedTeamDocument, variables, options);
}
export type GetAgentOrgReferencedTeamQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgReferencedTeamQuery, GetAgentOrgReferencedTeamQueryVariables>;
export const AgentRuntimesDocument = gql`
    query AgentRuntimes {
  agentRuntimes {
    runtimeKind
    installed
    installedVersion
    updates {
      state
      latestVersion
      channel
      newerChannel {
        channel
        version
        switchCommand
      }
    }
    skippedVersion {
      version
    }
    accountsMode
    accounts {
      id
      own
      active
      state
      email
      organization
    }
    key {
      label
      problem {
        problem
        keyring
        label
        vaultName
        vaultAddress
      }
    }
    signInRoute
    installInstructionsUrl
    runningAgentCount
    operation {
      kind
      accountId
      state
      outcome
      outcomeAccountId
      command
      step
      fromVersion
      toVersion
      error
    }
    checkInProgress
    checkedAt
  }
  agentRuntimeSignInBrowserAvailable
  agentRuntimeInstallMode
}
    `;

/**
 * __useAgentRuntimesQuery__
 *
 * To run a query within a Vue component, call `useAgentRuntimesQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentRuntimesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentRuntimesQuery();
 */
export function useAgentRuntimesQuery(options: VueApolloComposable.UseQueryOptions<AgentRuntimesQuery, AgentRuntimesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRuntimesQuery, AgentRuntimesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRuntimesQuery, AgentRuntimesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentRuntimesQuery, AgentRuntimesQueryVariables>(AgentRuntimesDocument, {}, options);
}
export function useAgentRuntimesLazyQuery(options: VueApolloComposable.UseQueryOptions<AgentRuntimesQuery, AgentRuntimesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRuntimesQuery, AgentRuntimesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRuntimesQuery, AgentRuntimesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentRuntimesQuery, AgentRuntimesQueryVariables>(AgentRuntimesDocument, {}, options);
}
export type AgentRuntimesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentRuntimesQuery, AgentRuntimesQueryVariables>;
export const AgentRuntimeAccountsDocument = gql`
    query AgentRuntimeAccounts {
  agentRuntimes {
    runtimeKind
    installed
    accountsMode
    accounts {
      id
      active
      state
      email
      organization
    }
    runningAgentCount
    operation {
      kind
      state
      accountId
    }
    checkInProgress
    checkedAt
    accountChangeInProgress
  }
}
    `;

/**
 * __useAgentRuntimeAccountsQuery__
 *
 * To run a query within a Vue component, call `useAgentRuntimeAccountsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentRuntimeAccountsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentRuntimeAccountsQuery();
 */
export function useAgentRuntimeAccountsQuery(options: VueApolloComposable.UseQueryOptions<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>(AgentRuntimeAccountsDocument, {}, options);
}
export function useAgentRuntimeAccountsLazyQuery(options: VueApolloComposable.UseQueryOptions<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>(AgentRuntimeAccountsDocument, {}, options);
}
export type AgentRuntimeAccountsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentRuntimeAccountsQuery, AgentRuntimeAccountsQueryVariables>;
export const AgentRuntimeAccountIdentitiesDocument = gql`
    query AgentRuntimeAccountIdentities($runtimeKind: String!) {
  agentRuntimeAccountIdentities(runtimeKind: $runtimeKind) {
    identityId
    email
    organization
    active
    signedOut
  }
}
    `;

/**
 * __useAgentRuntimeAccountIdentitiesQuery__
 *
 * To run a query within a Vue component, call `useAgentRuntimeAccountIdentitiesQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentRuntimeAccountIdentitiesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentRuntimeAccountIdentitiesQuery({
 *   runtimeKind: // value for 'runtimeKind'
 * });
 */
export function useAgentRuntimeAccountIdentitiesQuery(variables: AgentRuntimeAccountIdentitiesQueryVariables | VueCompositionApi.Ref<AgentRuntimeAccountIdentitiesQueryVariables> | ReactiveFunction<AgentRuntimeAccountIdentitiesQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>(AgentRuntimeAccountIdentitiesDocument, variables, options);
}
export function useAgentRuntimeAccountIdentitiesLazyQuery(variables?: AgentRuntimeAccountIdentitiesQueryVariables | VueCompositionApi.Ref<AgentRuntimeAccountIdentitiesQueryVariables> | ReactiveFunction<AgentRuntimeAccountIdentitiesQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>(AgentRuntimeAccountIdentitiesDocument, variables, options);
}
export type AgentRuntimeAccountIdentitiesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentRuntimeAccountIdentitiesQuery, AgentRuntimeAccountIdentitiesQueryVariables>;
export const GetAgentTeamDefinitionsDocument = gql`
    query GetAgentTeamDefinitions {
  agentTeamDefinitions {
    __typename
    id
    name
    description
    instructions
    category
    avatarUrl
    userAvatarUrl
    coordinatorMemberName
    revision
    handoffs {
      from
      to
      rules
    }
    ownershipScope
    ownerTeamId
    ownerTeamName
    ownerApplicationId
    ownerApplicationName
    ownerPackageId
    ownerLocalApplicationId
    personalSettings
    personalSettingsBase
    defaultLaunchConfig {
      llmModelIdentifier
      runtimeKind
      llmConfig
    }
    nodes {
      __typename
      memberName
      ref
      refScope
    }
    loadIssues {
      kind
      definitionId
      name
      code
      reason
      definitionPath
      packageRoot
      usingLastGood
    }
  }
}
    `;

/**
 * __useGetAgentTeamDefinitionsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentTeamDefinitionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentTeamDefinitionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentTeamDefinitionsQuery();
 */
export function useGetAgentTeamDefinitionsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>(GetAgentTeamDefinitionsDocument, {}, options);
}
export function useGetAgentTeamDefinitionsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>(GetAgentTeamDefinitionsDocument, {}, options);
}
export type GetAgentTeamDefinitionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentTeamDefinitionsQuery, GetAgentTeamDefinitionsQueryVariables>;
export const GetAppDataMigrationsDocument = gql`
    query GetAppDataMigrations {
  getAppDataMigrations {
    migrationId
    displayName
    description
    status
    requiredOnStartup
    recoveryAction
    canRetry
    attempts
    startedAt
    completedAt
    summary
    errorMessage
    logPath
  }
}
    `;

/**
 * __useGetAppDataMigrationsQuery__
 *
 * To run a query within a Vue component, call `useGetAppDataMigrationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAppDataMigrationsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAppDataMigrationsQuery();
 */
export function useGetAppDataMigrationsQuery(options: VueApolloComposable.UseQueryOptions<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>(GetAppDataMigrationsDocument, {}, options);
}
export function useGetAppDataMigrationsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>(GetAppDataMigrationsDocument, {}, options);
}
export type GetAppDataMigrationsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAppDataMigrationsQuery, GetAppDataMigrationsQueryVariables>;
export const GetApplicationAgentActivityDocument = gql`
    query GetApplicationAgentActivity($applicationId: String!) {
  applicationAgentActivity(applicationId: $applicationId) {
    runId
    runKind
    name
    request
    status
    lastActivityAt
  }
}
    `;

/**
 * __useGetApplicationAgentActivityQuery__
 *
 * To run a query within a Vue component, call `useGetApplicationAgentActivityQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetApplicationAgentActivityQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetApplicationAgentActivityQuery({
 *   applicationId: // value for 'applicationId'
 * });
 */
export function useGetApplicationAgentActivityQuery(variables: GetApplicationAgentActivityQueryVariables | VueCompositionApi.Ref<GetApplicationAgentActivityQueryVariables> | ReactiveFunction<GetApplicationAgentActivityQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>(GetApplicationAgentActivityDocument, variables, options);
}
export function useGetApplicationAgentActivityLazyQuery(variables?: GetApplicationAgentActivityQueryVariables | VueCompositionApi.Ref<GetApplicationAgentActivityQueryVariables> | ReactiveFunction<GetApplicationAgentActivityQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>(GetApplicationAgentActivityDocument, variables, options);
}
export type GetApplicationAgentActivityQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>;
export const ListApplicationsDocument = gql`
    query ListApplications {
  listApplications {
    ...ApplicationCatalogFields
  }
  listUnavailableApplications {
    ...UnavailableApplicationFields
  }
}
    ${ApplicationCatalogFieldsFragmentDoc}
${UnavailableApplicationFieldsFragmentDoc}`;

/**
 * __useListApplicationsQuery__
 *
 * To run a query within a Vue component, call `useListApplicationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useListApplicationsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListApplicationsQuery();
 */
export function useListApplicationsQuery(options: VueApolloComposable.UseQueryOptions<ListApplicationsQuery, ListApplicationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListApplicationsQuery, ListApplicationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListApplicationsQuery, ListApplicationsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListApplicationsQuery, ListApplicationsQueryVariables>(ListApplicationsDocument, {}, options);
}
export function useListApplicationsLazyQuery(options: VueApolloComposable.UseQueryOptions<ListApplicationsQuery, ListApplicationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListApplicationsQuery, ListApplicationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListApplicationsQuery, ListApplicationsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListApplicationsQuery, ListApplicationsQueryVariables>(ListApplicationsDocument, {}, options);
}
export type ListApplicationsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListApplicationsQuery, ListApplicationsQueryVariables>;
export const GetApplicationByIdDocument = gql`
    query GetApplicationById($id: String!) {
  application(id: $id) {
    ...ApplicationDetailFields
  }
}
    ${ApplicationDetailFieldsFragmentDoc}`;

/**
 * __useGetApplicationByIdQuery__
 *
 * To run a query within a Vue component, call `useGetApplicationByIdQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetApplicationByIdQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetApplicationByIdQuery({
 *   id: // value for 'id'
 * });
 */
export function useGetApplicationByIdQuery(variables: GetApplicationByIdQueryVariables | VueCompositionApi.Ref<GetApplicationByIdQueryVariables> | ReactiveFunction<GetApplicationByIdQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetApplicationByIdQuery, GetApplicationByIdQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>(GetApplicationByIdDocument, variables, options);
}
export function useGetApplicationByIdLazyQuery(variables?: GetApplicationByIdQueryVariables | VueCompositionApi.Ref<GetApplicationByIdQueryVariables> | ReactiveFunction<GetApplicationByIdQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetApplicationByIdQuery, GetApplicationByIdQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>(GetApplicationByIdDocument, variables, options);
}
export type GetApplicationByIdQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetApplicationByIdQuery, GetApplicationByIdQueryVariables>;
export const AvailableAgentRuntimesDocument = gql`
    query AvailableAgentRuntimes {
  availableAgentRuntimes
}
    `;

/**
 * __useAvailableAgentRuntimesQuery__
 *
 * To run a query within a Vue component, call `useAvailableAgentRuntimesQuery` and pass it any options that fit your needs.
 * When your component renders, `useAvailableAgentRuntimesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAvailableAgentRuntimesQuery();
 */
export function useAvailableAgentRuntimesQuery(options: VueApolloComposable.UseQueryOptions<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>(AvailableAgentRuntimesDocument, {}, options);
}
export function useAvailableAgentRuntimesLazyQuery(options: VueApolloComposable.UseQueryOptions<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>(AvailableAgentRuntimesDocument, {}, options);
}
export type AvailableAgentRuntimesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AvailableAgentRuntimesQuery, AvailableAgentRuntimesQueryVariables>;
export const ListCollaborationRootHistoryDocument = gql`
    query ListCollaborationRootHistory {
  listCollaborationRootHistory {
    __typename
    ... on AgentOrgRootHistoryObject {
      root_subject_kind
      root_run_id
      created_at
      last_activity_at
      archived_at
      is_active
      summary
      org
    }
    ... on AgentTeamRootHistoryObject {
      root_subject_kind
      root_run_id
    }
  }
}
    `;

/**
 * __useListCollaborationRootHistoryQuery__
 *
 * To run a query within a Vue component, call `useListCollaborationRootHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListCollaborationRootHistoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListCollaborationRootHistoryQuery();
 */
export function useListCollaborationRootHistoryQuery(options: VueApolloComposable.UseQueryOptions<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>(ListCollaborationRootHistoryDocument, {}, options);
}
export function useListCollaborationRootHistoryLazyQuery(options: VueApolloComposable.UseQueryOptions<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>(ListCollaborationRootHistoryDocument, {}, options);
}
export type ListCollaborationRootHistoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListCollaborationRootHistoryQuery, ListCollaborationRootHistoryQueryVariables>;
export const GetAgentOrgRootHistoryDocument = gql`
    query GetAgentOrgRootHistory($orgRunId: String!) {
  getAgentOrgRootHistory(orgRunId: $orgRunId) {
    root_subject_kind
    root_run_id
    created_at
    last_activity_at
    archived_at
    is_active
    summary
    org
  }
}
    `;

/**
 * __useGetAgentOrgRootHistoryQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgRootHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgRootHistoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgRootHistoryQuery({
 *   orgRunId: // value for 'orgRunId'
 * });
 */
export function useGetAgentOrgRootHistoryQuery(variables: GetAgentOrgRootHistoryQueryVariables | VueCompositionApi.Ref<GetAgentOrgRootHistoryQueryVariables> | ReactiveFunction<GetAgentOrgRootHistoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>(GetAgentOrgRootHistoryDocument, variables, options);
}
export function useGetAgentOrgRootHistoryLazyQuery(variables?: GetAgentOrgRootHistoryQueryVariables | VueCompositionApi.Ref<GetAgentOrgRootHistoryQueryVariables> | ReactiveFunction<GetAgentOrgRootHistoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>(GetAgentOrgRootHistoryDocument, variables, options);
}
export type GetAgentOrgRootHistoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgRootHistoryQuery, GetAgentOrgRootHistoryQueryVariables>;
export const GetCollaboratorMentionCandidatesDocument = gql`
    query GetCollaboratorMentionCandidates($rootSubjectKind: String!, $rootRunId: String!, $focusedAgentRunId: String) {
  collaboratorMentionCandidates(
    rootSubjectKind: $rootSubjectKind
    rootRunId: $rootRunId
    focusedAgentRunId: $focusedAgentRunId
  ) {
    availability
    candidates {
      kind
      definitionId
      name
      description
      memberCount
      coordinatorName
    }
  }
}
    `;

/**
 * __useGetCollaboratorMentionCandidatesQuery__
 *
 * To run a query within a Vue component, call `useGetCollaboratorMentionCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetCollaboratorMentionCandidatesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetCollaboratorMentionCandidatesQuery({
 *   rootSubjectKind: // value for 'rootSubjectKind'
 *   rootRunId: // value for 'rootRunId'
 *   focusedAgentRunId: // value for 'focusedAgentRunId'
 * });
 */
export function useGetCollaboratorMentionCandidatesQuery(variables: GetCollaboratorMentionCandidatesQueryVariables | VueCompositionApi.Ref<GetCollaboratorMentionCandidatesQueryVariables> | ReactiveFunction<GetCollaboratorMentionCandidatesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>(GetCollaboratorMentionCandidatesDocument, variables, options);
}
export function useGetCollaboratorMentionCandidatesLazyQuery(variables?: GetCollaboratorMentionCandidatesQueryVariables | VueCompositionApi.Ref<GetCollaboratorMentionCandidatesQueryVariables> | ReactiveFunction<GetCollaboratorMentionCandidatesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>(GetCollaboratorMentionCandidatesDocument, variables, options);
}
export type GetCollaboratorMentionCandidatesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetCollaboratorMentionCandidatesQuery, GetCollaboratorMentionCandidatesQueryVariables>;
export const GetAgentRunCollaborationDocument = gql`
    query GetAgentRunCollaboration($runId: String!) {
  agentRunCollaboration(runId: $runId)
}
    `;

/**
 * __useGetAgentRunCollaborationQuery__
 *
 * To run a query within a Vue component, call `useGetAgentRunCollaborationQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentRunCollaborationQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentRunCollaborationQuery({
 *   runId: // value for 'runId'
 * });
 */
export function useGetAgentRunCollaborationQuery(variables: GetAgentRunCollaborationQueryVariables | VueCompositionApi.Ref<GetAgentRunCollaborationQueryVariables> | ReactiveFunction<GetAgentRunCollaborationQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>(GetAgentRunCollaborationDocument, variables, options);
}
export function useGetAgentRunCollaborationLazyQuery(variables?: GetAgentRunCollaborationQueryVariables | VueCompositionApi.Ref<GetAgentRunCollaborationQueryVariables> | ReactiveFunction<GetAgentRunCollaborationQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>(GetAgentRunCollaborationDocument, variables, options);
}
export type GetAgentRunCollaborationQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentRunCollaborationQuery, GetAgentRunCollaborationQueryVariables>;
export const GetAgentDefinitionAvatarsDocument = gql`
    query GetAgentDefinitionAvatars {
  agentDefinitions {
    id
    avatarUrl
  }
}
    `;

/**
 * __useGetAgentDefinitionAvatarsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentDefinitionAvatarsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentDefinitionAvatarsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentDefinitionAvatarsQuery();
 */
export function useGetAgentDefinitionAvatarsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>(GetAgentDefinitionAvatarsDocument, {}, options);
}
export function useGetAgentDefinitionAvatarsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>(GetAgentDefinitionAvatarsDocument, {}, options);
}
export type GetAgentDefinitionAvatarsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentDefinitionAvatarsQuery, GetAgentDefinitionAvatarsQueryVariables>;
export const GetAgentTeamDefinitionAvatarsDocument = gql`
    query GetAgentTeamDefinitionAvatars {
  agentTeamDefinitions {
    id
    avatarUrl
  }
}
    `;

/**
 * __useGetAgentTeamDefinitionAvatarsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentTeamDefinitionAvatarsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentTeamDefinitionAvatarsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentTeamDefinitionAvatarsQuery();
 */
export function useGetAgentTeamDefinitionAvatarsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>(GetAgentTeamDefinitionAvatarsDocument, {}, options);
}
export function useGetAgentTeamDefinitionAvatarsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>(GetAgentTeamDefinitionAvatarsDocument, {}, options);
}
export type GetAgentTeamDefinitionAvatarsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentTeamDefinitionAvatarsQuery, GetAgentTeamDefinitionAvatarsQueryVariables>;
export const GetAgentOrgDefinitionAvatarsDocument = gql`
    query GetAgentOrgDefinitionAvatars {
  agentOrgDefinitions {
    id
    avatarUrl
  }
}
    `;

/**
 * __useGetAgentOrgDefinitionAvatarsQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgDefinitionAvatarsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgDefinitionAvatarsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgDefinitionAvatarsQuery();
 */
export function useGetAgentOrgDefinitionAvatarsQuery(options: VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>(GetAgentOrgDefinitionAvatarsDocument, {}, options);
}
export function useGetAgentOrgDefinitionAvatarsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>(GetAgentOrgDefinitionAvatarsDocument, {}, options);
}
export type GetAgentOrgDefinitionAvatarsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgDefinitionAvatarsQuery, GetAgentOrgDefinitionAvatarsQueryVariables>;
export const GetDefinitionProblemsDocument = gql`
    query GetDefinitionProblems($kind: DefinitionKind!) {
  definitionProblems(kind: $kind) {
    kind
    definitionId
    code
    reason
    definitionPath
    packageRoot
    usingLastGood
    dependencyChain
  }
}
    `;

/**
 * __useGetDefinitionProblemsQuery__
 *
 * To run a query within a Vue component, call `useGetDefinitionProblemsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetDefinitionProblemsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetDefinitionProblemsQuery({
 *   kind: // value for 'kind'
 * });
 */
export function useGetDefinitionProblemsQuery(variables: GetDefinitionProblemsQueryVariables | VueCompositionApi.Ref<GetDefinitionProblemsQueryVariables> | ReactiveFunction<GetDefinitionProblemsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>(GetDefinitionProblemsDocument, variables, options);
}
export function useGetDefinitionProblemsLazyQuery(variables?: GetDefinitionProblemsQueryVariables | VueCompositionApi.Ref<GetDefinitionProblemsQueryVariables> | ReactiveFunction<GetDefinitionProblemsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>(GetDefinitionProblemsDocument, variables, options);
}
export type GetDefinitionProblemsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetDefinitionProblemsQuery, GetDefinitionProblemsQueryVariables>;
export const EmbeddingSettingsStatusDocument = gql`
    query EmbeddingSettingsStatus {
  embeddingModelsStatus {
    activeModelId
    defaultModelId
    onDiskBytes
    models {
      id
      displayName
      languages
      downloadBytes
      file {
        state
        done
        total
        reason
      }
      activeDisplay {
        state
        phase
        done
        total
        reason
      }
    }
  }
  projectTaskIndexes {
    projectId
    name
    state
    done
    total
    changed
  }
}
    `;

/**
 * __useEmbeddingSettingsStatusQuery__
 *
 * To run a query within a Vue component, call `useEmbeddingSettingsStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useEmbeddingSettingsStatusQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useEmbeddingSettingsStatusQuery();
 */
export function useEmbeddingSettingsStatusQuery(options: VueApolloComposable.UseQueryOptions<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>(EmbeddingSettingsStatusDocument, {}, options);
}
export function useEmbeddingSettingsStatusLazyQuery(options: VueApolloComposable.UseQueryOptions<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>(EmbeddingSettingsStatusDocument, {}, options);
}
export type EmbeddingSettingsStatusQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<EmbeddingSettingsStatusQuery, EmbeddingSettingsStatusQueryVariables>;
export const GetExtensionsDocument = gql`
    query GetExtensions($refreshCatalog: Boolean = false) {
  extensions(refreshCatalog: $refreshCatalog) {
    catalog
    platform
    extensions {
      ...ExtensionItemFields
    }
  }
}
    ${ExtensionItemFieldsFragmentDoc}`;

/**
 * __useGetExtensionsQuery__
 *
 * To run a query within a Vue component, call `useGetExtensionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetExtensionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetExtensionsQuery({
 *   refreshCatalog: // value for 'refreshCatalog'
 * });
 */
export function useGetExtensionsQuery(variables: GetExtensionsQueryVariables | VueCompositionApi.Ref<GetExtensionsQueryVariables> | ReactiveFunction<GetExtensionsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetExtensionsQuery, GetExtensionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetExtensionsQuery, GetExtensionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetExtensionsQuery, GetExtensionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetExtensionsQuery, GetExtensionsQueryVariables>(GetExtensionsDocument, variables, options);
}
export function useGetExtensionsLazyQuery(variables: GetExtensionsQueryVariables | VueCompositionApi.Ref<GetExtensionsQueryVariables> | ReactiveFunction<GetExtensionsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetExtensionsQuery, GetExtensionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetExtensionsQuery, GetExtensionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetExtensionsQuery, GetExtensionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetExtensionsQuery, GetExtensionsQueryVariables>(GetExtensionsDocument, variables, options);
}
export type GetExtensionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetExtensionsQuery, GetExtensionsQueryVariables>;
export const GetExtensionLogDocument = gql`
    query GetExtensionLog($id: String!) {
  extensionLog(id: $id)
}
    `;

/**
 * __useGetExtensionLogQuery__
 *
 * To run a query within a Vue component, call `useGetExtensionLogQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetExtensionLogQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetExtensionLogQuery({
 *   id: // value for 'id'
 * });
 */
export function useGetExtensionLogQuery(variables: GetExtensionLogQueryVariables | VueCompositionApi.Ref<GetExtensionLogQueryVariables> | ReactiveFunction<GetExtensionLogQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetExtensionLogQuery, GetExtensionLogQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetExtensionLogQuery, GetExtensionLogQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetExtensionLogQuery, GetExtensionLogQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetExtensionLogQuery, GetExtensionLogQueryVariables>(GetExtensionLogDocument, variables, options);
}
export function useGetExtensionLogLazyQuery(variables?: GetExtensionLogQueryVariables | VueCompositionApi.Ref<GetExtensionLogQueryVariables> | ReactiveFunction<GetExtensionLogQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetExtensionLogQuery, GetExtensionLogQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetExtensionLogQuery, GetExtensionLogQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetExtensionLogQuery, GetExtensionLogQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetExtensionLogQuery, GetExtensionLogQueryVariables>(GetExtensionLogDocument, variables, options);
}
export type GetExtensionLogQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetExtensionLogQuery, GetExtensionLogQueryVariables>;
export const GetFileSharesDocument = gql`
    query GetFileShares {
  fileShares {
    computer
    name
    path
    state
  }
}
    `;

/**
 * __useGetFileSharesQuery__
 *
 * To run a query within a Vue component, call `useGetFileSharesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetFileSharesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetFileSharesQuery();
 */
export function useGetFileSharesQuery(options: VueApolloComposable.UseQueryOptions<GetFileSharesQuery, GetFileSharesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFileSharesQuery, GetFileSharesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFileSharesQuery, GetFileSharesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetFileSharesQuery, GetFileSharesQueryVariables>(GetFileSharesDocument, {}, options);
}
export function useGetFileSharesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetFileSharesQuery, GetFileSharesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFileSharesQuery, GetFileSharesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFileSharesQuery, GetFileSharesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetFileSharesQuery, GetFileSharesQueryVariables>(GetFileSharesDocument, {}, options);
}
export type GetFileSharesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetFileSharesQuery, GetFileSharesQueryVariables>;
export const GetFileContentDocument = gql`
    query GetFileContent($workspaceId: String!, $filePath: String!) {
  fileContent(workspaceId: $workspaceId, filePath: $filePath)
}
    `;

/**
 * __useGetFileContentQuery__
 *
 * To run a query within a Vue component, call `useGetFileContentQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetFileContentQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetFileContentQuery({
 *   workspaceId: // value for 'workspaceId'
 *   filePath: // value for 'filePath'
 * });
 */
export function useGetFileContentQuery(variables: GetFileContentQueryVariables | VueCompositionApi.Ref<GetFileContentQueryVariables> | ReactiveFunction<GetFileContentQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetFileContentQuery, GetFileContentQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFileContentQuery, GetFileContentQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFileContentQuery, GetFileContentQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetFileContentQuery, GetFileContentQueryVariables>(GetFileContentDocument, variables, options);
}
export function useGetFileContentLazyQuery(variables?: GetFileContentQueryVariables | VueCompositionApi.Ref<GetFileContentQueryVariables> | ReactiveFunction<GetFileContentQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetFileContentQuery, GetFileContentQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFileContentQuery, GetFileContentQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFileContentQuery, GetFileContentQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetFileContentQuery, GetFileContentQueryVariables>(GetFileContentDocument, variables, options);
}
export type GetFileContentQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetFileContentQuery, GetFileContentQueryVariables>;
export const SearchFilesDocument = gql`
    query SearchFiles($workspaceId: String!, $query: String!) {
  searchFiles(workspaceId: $workspaceId, query: $query)
}
    `;

/**
 * __useSearchFilesQuery__
 *
 * To run a query within a Vue component, call `useSearchFilesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSearchFilesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useSearchFilesQuery({
 *   workspaceId: // value for 'workspaceId'
 *   query: // value for 'query'
 * });
 */
export function useSearchFilesQuery(variables: SearchFilesQueryVariables | VueCompositionApi.Ref<SearchFilesQueryVariables> | ReactiveFunction<SearchFilesQueryVariables>, options: VueApolloComposable.UseQueryOptions<SearchFilesQuery, SearchFilesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<SearchFilesQuery, SearchFilesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<SearchFilesQuery, SearchFilesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<SearchFilesQuery, SearchFilesQueryVariables>(SearchFilesDocument, variables, options);
}
export function useSearchFilesLazyQuery(variables?: SearchFilesQueryVariables | VueCompositionApi.Ref<SearchFilesQueryVariables> | ReactiveFunction<SearchFilesQueryVariables>, options: VueApolloComposable.UseQueryOptions<SearchFilesQuery, SearchFilesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<SearchFilesQuery, SearchFilesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<SearchFilesQuery, SearchFilesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<SearchFilesQuery, SearchFilesQueryVariables>(SearchFilesDocument, variables, options);
}
export type SearchFilesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<SearchFilesQuery, SearchFilesQueryVariables>;
export const GetFolderChildrenDocument = gql`
    query GetFolderChildren($workspaceId: String!, $folderPath: String!) {
  folderChildren(workspaceId: $workspaceId, folderPath: $folderPath)
}
    `;

/**
 * __useGetFolderChildrenQuery__
 *
 * To run a query within a Vue component, call `useGetFolderChildrenQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetFolderChildrenQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetFolderChildrenQuery({
 *   workspaceId: // value for 'workspaceId'
 *   folderPath: // value for 'folderPath'
 * });
 */
export function useGetFolderChildrenQuery(variables: GetFolderChildrenQueryVariables | VueCompositionApi.Ref<GetFolderChildrenQueryVariables> | ReactiveFunction<GetFolderChildrenQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetFolderChildrenQuery, GetFolderChildrenQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>(GetFolderChildrenDocument, variables, options);
}
export function useGetFolderChildrenLazyQuery(variables?: GetFolderChildrenQueryVariables | VueCompositionApi.Ref<GetFolderChildrenQueryVariables> | ReactiveFunction<GetFolderChildrenQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetFolderChildrenQuery, GetFolderChildrenQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>(GetFolderChildrenDocument, variables, options);
}
export type GetFolderChildrenQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetFolderChildrenQuery, GetFolderChildrenQueryVariables>;
export const GetIntegrationsDocument = gql`
    query GetIntegrations {
  integrations {
    ...IntegrationFields
  }
}
    ${IntegrationFieldsFragmentDoc}`;

/**
 * __useGetIntegrationsQuery__
 *
 * To run a query within a Vue component, call `useGetIntegrationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetIntegrationsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetIntegrationsQuery();
 */
export function useGetIntegrationsQuery(options: VueApolloComposable.UseQueryOptions<GetIntegrationsQuery, GetIntegrationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetIntegrationsQuery, GetIntegrationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetIntegrationsQuery, GetIntegrationsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetIntegrationsQuery, GetIntegrationsQueryVariables>(GetIntegrationsDocument, {}, options);
}
export function useGetIntegrationsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetIntegrationsQuery, GetIntegrationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetIntegrationsQuery, GetIntegrationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetIntegrationsQuery, GetIntegrationsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetIntegrationsQuery, GetIntegrationsQueryVariables>(GetIntegrationsDocument, {}, options);
}
export type GetIntegrationsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetIntegrationsQuery, GetIntegrationsQueryVariables>;
export const GetIntegrationSourcesDocument = gql`
    query GetIntegrationSources {
  integrationSources {
    ...IntegrationSourceFields
  }
}
    ${IntegrationSourceFieldsFragmentDoc}`;

/**
 * __useGetIntegrationSourcesQuery__
 *
 * To run a query within a Vue component, call `useGetIntegrationSourcesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetIntegrationSourcesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetIntegrationSourcesQuery();
 */
export function useGetIntegrationSourcesQuery(options: VueApolloComposable.UseQueryOptions<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>(GetIntegrationSourcesDocument, {}, options);
}
export function useGetIntegrationSourcesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>(GetIntegrationSourcesDocument, {}, options);
}
export type GetIntegrationSourcesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetIntegrationSourcesQuery, GetIntegrationSourcesQueryVariables>;
export const GetProviderCredentialSettingsDocument = gql`
    query GetProviderCredentialSettings($runtimeKind: String) {
  providerCredentialSettings(runtimeKind: $runtimeKind) {
    provider {
      id
      name
      providerType
      isCustom
      baseUrl
      catalogMode
    }
    apiKeyConfigured
  }
}
    `;

/**
 * __useGetProviderCredentialSettingsQuery__
 *
 * To run a query within a Vue component, call `useGetProviderCredentialSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProviderCredentialSettingsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetProviderCredentialSettingsQuery({
 *   runtimeKind: // value for 'runtimeKind'
 * });
 */
export function useGetProviderCredentialSettingsQuery(variables: GetProviderCredentialSettingsQueryVariables | VueCompositionApi.Ref<GetProviderCredentialSettingsQueryVariables> | ReactiveFunction<GetProviderCredentialSettingsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>(GetProviderCredentialSettingsDocument, variables, options);
}
export function useGetProviderCredentialSettingsLazyQuery(variables: GetProviderCredentialSettingsQueryVariables | VueCompositionApi.Ref<GetProviderCredentialSettingsQueryVariables> | ReactiveFunction<GetProviderCredentialSettingsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>(GetProviderCredentialSettingsDocument, variables, options);
}
export type GetProviderCredentialSettingsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetProviderCredentialSettingsQuery, GetProviderCredentialSettingsQueryVariables>;
export const GetProviderModelCatalogSnapshotsDocument = gql`
    query GetProviderModelCatalogSnapshots($runtimeKind: String) {
  providerModelCatalogSnapshots(runtimeKind: $runtimeKind) {
    ...ProviderModelCatalogSnapshotFields
  }
}
    ${ProviderModelCatalogSnapshotFieldsFragmentDoc}`;

/**
 * __useGetProviderModelCatalogSnapshotsQuery__
 *
 * To run a query within a Vue component, call `useGetProviderModelCatalogSnapshotsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProviderModelCatalogSnapshotsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetProviderModelCatalogSnapshotsQuery({
 *   runtimeKind: // value for 'runtimeKind'
 * });
 */
export function useGetProviderModelCatalogSnapshotsQuery(variables: GetProviderModelCatalogSnapshotsQueryVariables | VueCompositionApi.Ref<GetProviderModelCatalogSnapshotsQueryVariables> | ReactiveFunction<GetProviderModelCatalogSnapshotsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>(GetProviderModelCatalogSnapshotsDocument, variables, options);
}
export function useGetProviderModelCatalogSnapshotsLazyQuery(variables: GetProviderModelCatalogSnapshotsQueryVariables | VueCompositionApi.Ref<GetProviderModelCatalogSnapshotsQueryVariables> | ReactiveFunction<GetProviderModelCatalogSnapshotsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>(GetProviderModelCatalogSnapshotsDocument, variables, options);
}
export type GetProviderModelCatalogSnapshotsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetProviderModelCatalogSnapshotsQuery, GetProviderModelCatalogSnapshotsQueryVariables>;
export const GetGeminiSetupConfigDocument = gql`
    query GetGeminiSetupConfig {
  getGeminiSetupConfig {
    activeMode
    aiStudioConfigured
    vertexExpressConfigured
    vertexProject {
      project
      location
    }
  }
}
    `;

/**
 * __useGetGeminiSetupConfigQuery__
 *
 * To run a query within a Vue component, call `useGetGeminiSetupConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetGeminiSetupConfigQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetGeminiSetupConfigQuery();
 */
export function useGetGeminiSetupConfigQuery(options: VueApolloComposable.UseQueryOptions<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>(GetGeminiSetupConfigDocument, {}, options);
}
export function useGetGeminiSetupConfigLazyQuery(options: VueApolloComposable.UseQueryOptions<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>(GetGeminiSetupConfigDocument, {}, options);
}
export type GetGeminiSetupConfigQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetGeminiSetupConfigQuery, GetGeminiSetupConfigQueryVariables>;
export const GetMcpServersDocument = gql`
    query GetMcpServers {
  mcpServers {
    __typename
    ... on StdioMcpServerConfig {
      serverId
      transportType
      enabled
      toolNamePrefix
      command
      args
      env {
        name
        value
        state
      }
      cwd
    }
    ... on StreamableHttpMcpServerConfig {
      serverId
      transportType
      enabled
      toolNamePrefix
      url
      tokenState
      headers {
        name
        value
        state
      }
    }
  }
}
    `;

/**
 * __useGetMcpServersQuery__
 *
 * To run a query within a Vue component, call `useGetMcpServersQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMcpServersQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetMcpServersQuery();
 */
export function useGetMcpServersQuery(options: VueApolloComposable.UseQueryOptions<GetMcpServersQuery, GetMcpServersQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMcpServersQuery, GetMcpServersQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMcpServersQuery, GetMcpServersQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetMcpServersQuery, GetMcpServersQueryVariables>(GetMcpServersDocument, {}, options);
}
export function useGetMcpServersLazyQuery(options: VueApolloComposable.UseQueryOptions<GetMcpServersQuery, GetMcpServersQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMcpServersQuery, GetMcpServersQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMcpServersQuery, GetMcpServersQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetMcpServersQuery, GetMcpServersQueryVariables>(GetMcpServersDocument, {}, options);
}
export type GetMcpServersQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetMcpServersQuery, GetMcpServersQueryVariables>;
export const PreviewMcpServerToolsDocument = gql`
    query PreviewMcpServerTools($input: McpServerInput!) {
  previewMcpServerTools(input: $input) {
    __typename
    name
    description
  }
}
    `;

/**
 * __usePreviewMcpServerToolsQuery__
 *
 * To run a query within a Vue component, call `usePreviewMcpServerToolsQuery` and pass it any options that fit your needs.
 * When your component renders, `usePreviewMcpServerToolsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = usePreviewMcpServerToolsQuery({
 *   input: // value for 'input'
 * });
 */
export function usePreviewMcpServerToolsQuery(variables: PreviewMcpServerToolsQueryVariables | VueCompositionApi.Ref<PreviewMcpServerToolsQueryVariables> | ReactiveFunction<PreviewMcpServerToolsQueryVariables>, options: VueApolloComposable.UseQueryOptions<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>(PreviewMcpServerToolsDocument, variables, options);
}
export function usePreviewMcpServerToolsLazyQuery(variables?: PreviewMcpServerToolsQueryVariables | VueCompositionApi.Ref<PreviewMcpServerToolsQueryVariables> | ReactiveFunction<PreviewMcpServerToolsQueryVariables>, options: VueApolloComposable.UseQueryOptions<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>(PreviewMcpServerToolsDocument, variables, options);
}
export type PreviewMcpServerToolsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<PreviewMcpServerToolsQuery, PreviewMcpServerToolsQueryVariables>;
export const GetMcpSecretSuggestionRuleDocument = gql`
    query GetMcpSecretSuggestionRule {
  mcpSecretSuggestionRule {
    __typename
    nameKeywords
    valuePrefixes
    alwaysSecretFields
  }
}
    `;

/**
 * __useGetMcpSecretSuggestionRuleQuery__
 *
 * To run a query within a Vue component, call `useGetMcpSecretSuggestionRuleQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMcpSecretSuggestionRuleQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetMcpSecretSuggestionRuleQuery();
 */
export function useGetMcpSecretSuggestionRuleQuery(options: VueApolloComposable.UseQueryOptions<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>(GetMcpSecretSuggestionRuleDocument, {}, options);
}
export function useGetMcpSecretSuggestionRuleLazyQuery(options: VueApolloComposable.UseQueryOptions<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>(GetMcpSecretSuggestionRuleDocument, {}, options);
}
export type GetMcpSecretSuggestionRuleQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetMcpSecretSuggestionRuleQuery, GetMcpSecretSuggestionRuleQueryVariables>;
export const GetMcpSecretMoveCandidatesDocument = gql`
    query GetMcpSecretMoveCandidates {
  mcpSecretMoveCandidates {
    __typename
    serverId
    field
    matchedBy
  }
}
    `;

/**
 * __useGetMcpSecretMoveCandidatesQuery__
 *
 * To run a query within a Vue component, call `useGetMcpSecretMoveCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMcpSecretMoveCandidatesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetMcpSecretMoveCandidatesQuery();
 */
export function useGetMcpSecretMoveCandidatesQuery(options: VueApolloComposable.UseQueryOptions<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>(GetMcpSecretMoveCandidatesDocument, {}, options);
}
export function useGetMcpSecretMoveCandidatesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>(GetMcpSecretMoveCandidatesDocument, {}, options);
}
export type GetMcpSecretMoveCandidatesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetMcpSecretMoveCandidatesQuery, GetMcpSecretMoveCandidatesQueryVariables>;
export const ListMemoryExplorerSourcesDocument = gql`
    query ListMemoryExplorerSources {
  listMemoryExplorerSources {
    key
    type
    label
    memorySyncSourceId
    displayName
    readOnly
    lastImportedAt
    lastSyncStatus
  }
}
    `;

/**
 * __useListMemoryExplorerSourcesQuery__
 *
 * To run a query within a Vue component, call `useListMemoryExplorerSourcesQuery` and pass it any options that fit your needs.
 * When your component renders, `useListMemoryExplorerSourcesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListMemoryExplorerSourcesQuery();
 */
export function useListMemoryExplorerSourcesQuery(options: VueApolloComposable.UseQueryOptions<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>(ListMemoryExplorerSourcesDocument, {}, options);
}
export function useListMemoryExplorerSourcesLazyQuery(options: VueApolloComposable.UseQueryOptions<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>(ListMemoryExplorerSourcesDocument, {}, options);
}
export type ListMemoryExplorerSourcesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListMemoryExplorerSourcesQuery, ListMemoryExplorerSourcesQueryVariables>;
export const ListAgentsWithMemoryDocument = gql`
    query ListAgentsWithMemory($source: MemoryExplorerSourceInput, $search: String, $page: Int, $pageSize: Int) {
  listAgentsWithMemory(
    source: $source
    search: $search
    page: $page
    pageSize: $pageSize
  ) {
    total
    page
    pageSize
    totalPages
    entries {
      attribution
      agentDefinitionId
      displayName
      stableId
      runCount
      latestMemoryAt
    }
  }
}
    `;

/**
 * __useListAgentsWithMemoryQuery__
 *
 * To run a query within a Vue component, call `useListAgentsWithMemoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListAgentsWithMemoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListAgentsWithMemoryQuery({
 *   source: // value for 'source'
 *   search: // value for 'search'
 *   page: // value for 'page'
 *   pageSize: // value for 'pageSize'
 * });
 */
export function useListAgentsWithMemoryQuery(variables: ListAgentsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentsWithMemoryQueryVariables> | ReactiveFunction<ListAgentsWithMemoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>(ListAgentsWithMemoryDocument, variables, options);
}
export function useListAgentsWithMemoryLazyQuery(variables: ListAgentsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentsWithMemoryQueryVariables> | ReactiveFunction<ListAgentsWithMemoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>(ListAgentsWithMemoryDocument, variables, options);
}
export type ListAgentsWithMemoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListAgentsWithMemoryQuery, ListAgentsWithMemoryQueryVariables>;
export const ListAgentEpisodesDocument = gql`
    query ListAgentEpisodes($selector: AgentWithMemorySelectorInput!, $source: MemoryExplorerSourceInput, $search: String, $page: Int, $pageSize: Int) {
  listAgentEpisodes(
    selector: $selector
    source: $source
    search: $search
    page: $page
    pageSize: $pageSize
  ) {
    total
    page
    pageSize
    totalPages
    entries {
      runId
      subject {
        kind
        runId
        agentDefinitionId
        teamRunId
        orgRunId
        agentRunId
        runKey
      }
      place {
        kind
        name
      }
      summary
      taskTitle
      workspaceRootPath
      lastActivityAt
      memory {
        latestMemoryAt
        hasWorkJournal
        hasRawTraces
        hasRawArchive
      }
    }
  }
}
    `;

/**
 * __useListAgentEpisodesQuery__
 *
 * To run a query within a Vue component, call `useListAgentEpisodesQuery` and pass it any options that fit your needs.
 * When your component renders, `useListAgentEpisodesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListAgentEpisodesQuery({
 *   selector: // value for 'selector'
 *   source: // value for 'source'
 *   search: // value for 'search'
 *   page: // value for 'page'
 *   pageSize: // value for 'pageSize'
 * });
 */
export function useListAgentEpisodesQuery(variables: ListAgentEpisodesQueryVariables | VueCompositionApi.Ref<ListAgentEpisodesQueryVariables> | ReactiveFunction<ListAgentEpisodesQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>(ListAgentEpisodesDocument, variables, options);
}
export function useListAgentEpisodesLazyQuery(variables?: ListAgentEpisodesQueryVariables | VueCompositionApi.Ref<ListAgentEpisodesQueryVariables> | ReactiveFunction<ListAgentEpisodesQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>(ListAgentEpisodesDocument, variables, options);
}
export type ListAgentEpisodesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListAgentEpisodesQuery, ListAgentEpisodesQueryVariables>;
export const ListMemoryGroupMembersDocument = gql`
    query ListMemoryGroupMembers($kind: MemoryGroupKind!, $definitionId: String!, $source: MemoryExplorerSourceInput) {
  listMemoryGroupMembers(
    kind: $kind
    definitionId: $definitionId
    source: $source
  ) {
    kind
    id
    name
    shared
    memberCount
  }
}
    `;

/**
 * __useListMemoryGroupMembersQuery__
 *
 * To run a query within a Vue component, call `useListMemoryGroupMembersQuery` and pass it any options that fit your needs.
 * When your component renders, `useListMemoryGroupMembersQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListMemoryGroupMembersQuery({
 *   kind: // value for 'kind'
 *   definitionId: // value for 'definitionId'
 *   source: // value for 'source'
 * });
 */
export function useListMemoryGroupMembersQuery(variables: ListMemoryGroupMembersQueryVariables | VueCompositionApi.Ref<ListMemoryGroupMembersQueryVariables> | ReactiveFunction<ListMemoryGroupMembersQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>(ListMemoryGroupMembersDocument, variables, options);
}
export function useListMemoryGroupMembersLazyQuery(variables?: ListMemoryGroupMembersQueryVariables | VueCompositionApi.Ref<ListMemoryGroupMembersQueryVariables> | ReactiveFunction<ListMemoryGroupMembersQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>(ListMemoryGroupMembersDocument, variables, options);
}
export type ListMemoryGroupMembersQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListMemoryGroupMembersQuery, ListMemoryGroupMembersQueryVariables>;
export const ListAgentTeamsWithMemoryDocument = gql`
    query ListAgentTeamsWithMemory($source: MemoryExplorerSourceInput, $search: String, $page: Int, $pageSize: Int) {
  listAgentTeamsWithMemory(
    source: $source
    search: $search
    page: $page
    pageSize: $pageSize
  ) {
    total
    page
    pageSize
    totalPages
    entries {
      teamDefinitionId
      teamDefinitionName
      teamRunCount
      memberMemoryCount
      memberCount
      latestMemoryAt
      memory {
        latestMemoryAt
        hasWorkJournal
        hasRawTraces
        hasRawArchive
      }
    }
  }
}
    `;

/**
 * __useListAgentTeamsWithMemoryQuery__
 *
 * To run a query within a Vue component, call `useListAgentTeamsWithMemoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListAgentTeamsWithMemoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListAgentTeamsWithMemoryQuery({
 *   source: // value for 'source'
 *   search: // value for 'search'
 *   page: // value for 'page'
 *   pageSize: // value for 'pageSize'
 * });
 */
export function useListAgentTeamsWithMemoryQuery(variables: ListAgentTeamsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentTeamsWithMemoryQueryVariables> | ReactiveFunction<ListAgentTeamsWithMemoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>(ListAgentTeamsWithMemoryDocument, variables, options);
}
export function useListAgentTeamsWithMemoryLazyQuery(variables: ListAgentTeamsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentTeamsWithMemoryQueryVariables> | ReactiveFunction<ListAgentTeamsWithMemoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>(ListAgentTeamsWithMemoryDocument, variables, options);
}
export type ListAgentTeamsWithMemoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListAgentTeamsWithMemoryQuery, ListAgentTeamsWithMemoryQueryVariables>;
export const ListAgentTeamRunsWithMemoryDocument = gql`
    query ListAgentTeamRunsWithMemory($teamDefinitionId: String!, $source: MemoryExplorerSourceInput, $search: String, $page: Int, $pageSize: Int) {
  listAgentTeamRunsWithMemory(
    teamDefinitionId: $teamDefinitionId
    source: $source
    search: $search
    page: $page
    pageSize: $pageSize
  ) {
    total
    page
    pageSize
    totalPages
    entries {
      teamRunId
      teamDefinitionId
      teamDefinitionName
      summary
      workspaceRootPath
      createdAt
      lastUpdatedAt
      memory {
        latestMemoryAt
        hasWorkJournal
        hasRawTraces
        hasRawArchive
      }
      memberTargets {
        memberAddress
        displayName
        agentRunId
        agentDefinitionId
        executionKind
        startedAt
        groupPath {
          teamRunId
          address
          displayName
          kind
          startedAt
        }
        lastUpdatedAt
        memory {
          latestMemoryAt
          hasWorkJournal
          hasRawTraces
          hasRawArchive
        }
      }
    }
  }
}
    `;

/**
 * __useListAgentTeamRunsWithMemoryQuery__
 *
 * To run a query within a Vue component, call `useListAgentTeamRunsWithMemoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListAgentTeamRunsWithMemoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListAgentTeamRunsWithMemoryQuery({
 *   teamDefinitionId: // value for 'teamDefinitionId'
 *   source: // value for 'source'
 *   search: // value for 'search'
 *   page: // value for 'page'
 *   pageSize: // value for 'pageSize'
 * });
 */
export function useListAgentTeamRunsWithMemoryQuery(variables: ListAgentTeamRunsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentTeamRunsWithMemoryQueryVariables> | ReactiveFunction<ListAgentTeamRunsWithMemoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>(ListAgentTeamRunsWithMemoryDocument, variables, options);
}
export function useListAgentTeamRunsWithMemoryLazyQuery(variables?: ListAgentTeamRunsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentTeamRunsWithMemoryQueryVariables> | ReactiveFunction<ListAgentTeamRunsWithMemoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>(ListAgentTeamRunsWithMemoryDocument, variables, options);
}
export type ListAgentTeamRunsWithMemoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListAgentTeamRunsWithMemoryQuery, ListAgentTeamRunsWithMemoryQueryVariables>;
export const ListAgentOrgsWithMemoryDocument = gql`
    query ListAgentOrgsWithMemory($source: MemoryExplorerSourceInput, $search: String, $page: Int, $pageSize: Int) {
  listAgentOrgsWithMemory(
    source: $source
    search: $search
    page: $page
    pageSize: $pageSize
  ) {
    total
    page
    pageSize
    totalPages
    entries {
      orgDefinitionId
      orgDefinitionName
      orgRunCount
      memberMemoryCount
      memberCount
      latestMemoryAt
      memory {
        latestMemoryAt
        hasWorkJournal
        hasRawTraces
        hasRawArchive
      }
    }
  }
}
    `;

/**
 * __useListAgentOrgsWithMemoryQuery__
 *
 * To run a query within a Vue component, call `useListAgentOrgsWithMemoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListAgentOrgsWithMemoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListAgentOrgsWithMemoryQuery({
 *   source: // value for 'source'
 *   search: // value for 'search'
 *   page: // value for 'page'
 *   pageSize: // value for 'pageSize'
 * });
 */
export function useListAgentOrgsWithMemoryQuery(variables: ListAgentOrgsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentOrgsWithMemoryQueryVariables> | ReactiveFunction<ListAgentOrgsWithMemoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>(ListAgentOrgsWithMemoryDocument, variables, options);
}
export function useListAgentOrgsWithMemoryLazyQuery(variables: ListAgentOrgsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentOrgsWithMemoryQueryVariables> | ReactiveFunction<ListAgentOrgsWithMemoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>(ListAgentOrgsWithMemoryDocument, variables, options);
}
export type ListAgentOrgsWithMemoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListAgentOrgsWithMemoryQuery, ListAgentOrgsWithMemoryQueryVariables>;
export const ListAgentOrgRunsWithMemoryDocument = gql`
    query ListAgentOrgRunsWithMemory($orgDefinitionId: String!, $source: MemoryExplorerSourceInput, $search: String, $page: Int, $pageSize: Int) {
  listAgentOrgRunsWithMemory(
    orgDefinitionId: $orgDefinitionId
    source: $source
    search: $search
    page: $page
    pageSize: $pageSize
  ) {
    total
    page
    pageSize
    totalPages
    entries {
      orgRunId
      orgDefinitionId
      orgDefinitionName
      summary
      workspaceRootPath
      createdAt
      lastUpdatedAt
      memory {
        latestMemoryAt
        hasWorkJournal
        hasRawTraces
        hasRawArchive
      }
      memberTargets {
        memberAddress
        displayName
        agentRunId
        agentDefinitionId
        executionKind
        startedAt
        groupPath {
          teamRunId
          address
          displayName
          kind
          startedAt
        }
        lastUpdatedAt
        memory {
          latestMemoryAt
          hasWorkJournal
          hasRawTraces
          hasRawArchive
        }
      }
    }
  }
}
    `;

/**
 * __useListAgentOrgRunsWithMemoryQuery__
 *
 * To run a query within a Vue component, call `useListAgentOrgRunsWithMemoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListAgentOrgRunsWithMemoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListAgentOrgRunsWithMemoryQuery({
 *   orgDefinitionId: // value for 'orgDefinitionId'
 *   source: // value for 'source'
 *   search: // value for 'search'
 *   page: // value for 'page'
 *   pageSize: // value for 'pageSize'
 * });
 */
export function useListAgentOrgRunsWithMemoryQuery(variables: ListAgentOrgRunsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentOrgRunsWithMemoryQueryVariables> | ReactiveFunction<ListAgentOrgRunsWithMemoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>(ListAgentOrgRunsWithMemoryDocument, variables, options);
}
export function useListAgentOrgRunsWithMemoryLazyQuery(variables?: ListAgentOrgRunsWithMemoryQueryVariables | VueCompositionApi.Ref<ListAgentOrgRunsWithMemoryQueryVariables> | ReactiveFunction<ListAgentOrgRunsWithMemoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>(ListAgentOrgRunsWithMemoryDocument, variables, options);
}
export type ListAgentOrgRunsWithMemoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListAgentOrgRunsWithMemoryQuery, ListAgentOrgRunsWithMemoryQueryVariables>;
export const GetMemorySyncStatusDocument = gql`
    query GetMemorySyncStatus {
  getMemorySyncStatus {
    hub {
      enabled
      advertisedHubBaseUrl
      updatedAt
    }
    source {
      enabled
      memorySyncSourceId
      displayName
      hubBaseUrl
      hubTokenConfigured
      hubTokenPreview
      backgroundEnabled
      intervalMs
      batchSize
      updatedAt
    }
    connectionInfo {
      hubEnabled
      advertisedHubBaseUrl
      ingestEndpointUrl
      healthEndpointUrl
      secureTransportWarning
      credentials {
        credentialId
        label
        boundMemorySyncSourceId
        createdAt
        lastUsedAt
        revokedAt
        status
      }
    }
    sourceState {
      jobState
      lastSuccessfulSyncAt
      lastError
      trackedFileCount
      fileFailureCount
      fileFailures {
        kind
        relativePath
        size
        reason
        attempts
        lastFailedAt
        nextAttemptAt
      }
    }
    imports {
      memorySyncSourceId
      displayName
      lastKnownEndpoint
      firstImportedAt
      lastImportedAt
      lastSyncStatus
      lastError
      fileCount
      totalBytes
      lastCommittedBatchId
      lastCommittedAt
    }
    oneTimePlaintextToken
  }
}
    `;

/**
 * __useGetMemorySyncStatusQuery__
 *
 * To run a query within a Vue component, call `useGetMemorySyncStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMemorySyncStatusQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetMemorySyncStatusQuery();
 */
export function useGetMemorySyncStatusQuery(options: VueApolloComposable.UseQueryOptions<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>(GetMemorySyncStatusDocument, {}, options);
}
export function useGetMemorySyncStatusLazyQuery(options: VueApolloComposable.UseQueryOptions<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>(GetMemorySyncStatusDocument, {}, options);
}
export type GetMemorySyncStatusQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetMemorySyncStatusQuery, GetMemorySyncStatusQueryVariables>;
export const ListMemoryHubUrlCandidatesDocument = gql`
    query ListMemoryHubUrlCandidates($currentNodeBaseUrl: String, $manualBaseUrl: String) {
  listMemoryHubUrlCandidates(
    currentNodeBaseUrl: $currentNodeBaseUrl
    manualBaseUrl: $manualBaseUrl
  ) {
    id
    kind
    label
    baseUrl
    source
  }
}
    `;

/**
 * __useListMemoryHubUrlCandidatesQuery__
 *
 * To run a query within a Vue component, call `useListMemoryHubUrlCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useListMemoryHubUrlCandidatesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListMemoryHubUrlCandidatesQuery({
 *   currentNodeBaseUrl: // value for 'currentNodeBaseUrl'
 *   manualBaseUrl: // value for 'manualBaseUrl'
 * });
 */
export function useListMemoryHubUrlCandidatesQuery(variables: ListMemoryHubUrlCandidatesQueryVariables | VueCompositionApi.Ref<ListMemoryHubUrlCandidatesQueryVariables> | ReactiveFunction<ListMemoryHubUrlCandidatesQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>(ListMemoryHubUrlCandidatesDocument, variables, options);
}
export function useListMemoryHubUrlCandidatesLazyQuery(variables: ListMemoryHubUrlCandidatesQueryVariables | VueCompositionApi.Ref<ListMemoryHubUrlCandidatesQueryVariables> | ReactiveFunction<ListMemoryHubUrlCandidatesQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>(ListMemoryHubUrlCandidatesDocument, variables, options);
}
export type ListMemoryHubUrlCandidatesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListMemoryHubUrlCandidatesQuery, ListMemoryHubUrlCandidatesQueryVariables>;
export const GetMemoryHubConnectionInfoDocument = gql`
    query GetMemoryHubConnectionInfo {
  getMemoryHubConnectionInfo {
    hubEnabled
    advertisedHubBaseUrl
    ingestEndpointUrl
    healthEndpointUrl
    secureTransportWarning
    credentials {
      credentialId
      label
      boundMemorySyncSourceId
      createdAt
      lastUsedAt
      revokedAt
      status
    }
  }
}
    `;

/**
 * __useGetMemoryHubConnectionInfoQuery__
 *
 * To run a query within a Vue component, call `useGetMemoryHubConnectionInfoQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMemoryHubConnectionInfoQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetMemoryHubConnectionInfoQuery();
 */
export function useGetMemoryHubConnectionInfoQuery(options: VueApolloComposable.UseQueryOptions<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>(GetMemoryHubConnectionInfoDocument, {}, options);
}
export function useGetMemoryHubConnectionInfoLazyQuery(options: VueApolloComposable.UseQueryOptions<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>(GetMemoryHubConnectionInfoDocument, {}, options);
}
export type GetMemoryHubConnectionInfoQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetMemoryHubConnectionInfoQuery, GetMemoryHubConnectionInfoQueryVariables>;
export const GetAgentRunMemoryViewDocument = gql`
    query GetAgentRunMemoryView($runId: String!, $source: MemoryExplorerSourceInput, $includeRawTraces: Boolean, $includeRawTraceFiles: Boolean, $includeArchive: Boolean, $rawTraceLimit: Int, $rawTraceFileName: String) {
  getAgentRunMemoryView(
    runId: $runId
    source: $source
    includeRawTraces: $includeRawTraces
    includeRawTraceFiles: $includeRawTraceFiles
    includeArchive: $includeArchive
    rawTraceLimit: $rawTraceLimit
    rawTraceFileName: $rawTraceFileName
  ) {
    runId
    rawTraceFiles {
      fileName
      kind
      recordCount
      segmentIndex
      firstTimestamp
      lastTimestamp
    }
    selectedRawTraceFileName
    rawTraces {
      scope
      id
      traceType
      sourceEvent
      content
      toolName
      toolCallId
      toolArgs
      toolResult
      toolError
      media
      fileAttachments {
        uri
        fileType
        fileName
      }
      turnId
      seq
      ts
    }
  }
}
    `;

/**
 * __useGetAgentRunMemoryViewQuery__
 *
 * To run a query within a Vue component, call `useGetAgentRunMemoryViewQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentRunMemoryViewQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentRunMemoryViewQuery({
 *   runId: // value for 'runId'
 *   source: // value for 'source'
 *   includeRawTraces: // value for 'includeRawTraces'
 *   includeRawTraceFiles: // value for 'includeRawTraceFiles'
 *   includeArchive: // value for 'includeArchive'
 *   rawTraceLimit: // value for 'rawTraceLimit'
 *   rawTraceFileName: // value for 'rawTraceFileName'
 * });
 */
export function useGetAgentRunMemoryViewQuery(variables: GetAgentRunMemoryViewQueryVariables | VueCompositionApi.Ref<GetAgentRunMemoryViewQueryVariables> | ReactiveFunction<GetAgentRunMemoryViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>(GetAgentRunMemoryViewDocument, variables, options);
}
export function useGetAgentRunMemoryViewLazyQuery(variables?: GetAgentRunMemoryViewQueryVariables | VueCompositionApi.Ref<GetAgentRunMemoryViewQueryVariables> | ReactiveFunction<GetAgentRunMemoryViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>(GetAgentRunMemoryViewDocument, variables, options);
}
export type GetAgentRunMemoryViewQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentRunMemoryViewQuery, GetAgentRunMemoryViewQueryVariables>;
export const GetTeamMemberRunMemoryViewDocument = gql`
    query GetTeamMemberRunMemoryView($teamRunId: String!, $agentRunId: String!, $source: MemoryExplorerSourceInput, $includeRawTraces: Boolean, $includeRawTraceFiles: Boolean, $includeArchive: Boolean, $rawTraceLimit: Int, $rawTraceFileName: String) {
  getTeamMemberRunMemoryView(
    teamRunId: $teamRunId
    agentRunId: $agentRunId
    source: $source
    includeRawTraces: $includeRawTraces
    includeRawTraceFiles: $includeRawTraceFiles
    includeArchive: $includeArchive
    rawTraceLimit: $rawTraceLimit
    rawTraceFileName: $rawTraceFileName
  ) {
    runId
    rawTraceFiles {
      fileName
      kind
      recordCount
      segmentIndex
      firstTimestamp
      lastTimestamp
    }
    selectedRawTraceFileName
    rawTraces {
      scope
      id
      traceType
      sourceEvent
      content
      toolName
      toolCallId
      toolArgs
      toolResult
      toolError
      media
      fileAttachments {
        uri
        fileType
        fileName
      }
      turnId
      seq
      ts
    }
  }
}
    `;

/**
 * __useGetTeamMemberRunMemoryViewQuery__
 *
 * To run a query within a Vue component, call `useGetTeamMemberRunMemoryViewQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTeamMemberRunMemoryViewQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTeamMemberRunMemoryViewQuery({
 *   teamRunId: // value for 'teamRunId'
 *   agentRunId: // value for 'agentRunId'
 *   source: // value for 'source'
 *   includeRawTraces: // value for 'includeRawTraces'
 *   includeRawTraceFiles: // value for 'includeRawTraceFiles'
 *   includeArchive: // value for 'includeArchive'
 *   rawTraceLimit: // value for 'rawTraceLimit'
 *   rawTraceFileName: // value for 'rawTraceFileName'
 * });
 */
export function useGetTeamMemberRunMemoryViewQuery(variables: GetTeamMemberRunMemoryViewQueryVariables | VueCompositionApi.Ref<GetTeamMemberRunMemoryViewQueryVariables> | ReactiveFunction<GetTeamMemberRunMemoryViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>(GetTeamMemberRunMemoryViewDocument, variables, options);
}
export function useGetTeamMemberRunMemoryViewLazyQuery(variables?: GetTeamMemberRunMemoryViewQueryVariables | VueCompositionApi.Ref<GetTeamMemberRunMemoryViewQueryVariables> | ReactiveFunction<GetTeamMemberRunMemoryViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>(GetTeamMemberRunMemoryViewDocument, variables, options);
}
export type GetTeamMemberRunMemoryViewQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTeamMemberRunMemoryViewQuery, GetTeamMemberRunMemoryViewQueryVariables>;
export const GetAgentOrgMemberRunMemoryViewDocument = gql`
    query GetAgentOrgMemberRunMemoryView($orgRunId: String!, $agentRunId: String!, $source: MemoryExplorerSourceInput, $includeRawTraces: Boolean, $includeRawTraceFiles: Boolean, $includeArchive: Boolean, $rawTraceLimit: Int, $rawTraceFileName: String) {
  getAgentOrgMemberRunMemoryView(
    orgRunId: $orgRunId
    agentRunId: $agentRunId
    source: $source
    includeRawTraces: $includeRawTraces
    includeRawTraceFiles: $includeRawTraceFiles
    includeArchive: $includeArchive
    rawTraceLimit: $rawTraceLimit
    rawTraceFileName: $rawTraceFileName
  ) {
    runId
    rawTraceFiles {
      fileName
      kind
      recordCount
      segmentIndex
      firstTimestamp
      lastTimestamp
    }
    selectedRawTraceFileName
    rawTraces {
      scope
      id
      traceType
      sourceEvent
      content
      toolName
      toolCallId
      toolArgs
      toolResult
      toolError
      media
      fileAttachments {
        uri
        fileType
        fileName
      }
      turnId
      seq
      ts
    }
  }
}
    `;

/**
 * __useGetAgentOrgMemberRunMemoryViewQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgMemberRunMemoryViewQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgMemberRunMemoryViewQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgMemberRunMemoryViewQuery({
 *   orgRunId: // value for 'orgRunId'
 *   agentRunId: // value for 'agentRunId'
 *   source: // value for 'source'
 *   includeRawTraces: // value for 'includeRawTraces'
 *   includeRawTraceFiles: // value for 'includeRawTraceFiles'
 *   includeArchive: // value for 'includeArchive'
 *   rawTraceLimit: // value for 'rawTraceLimit'
 *   rawTraceFileName: // value for 'rawTraceFileName'
 * });
 */
export function useGetAgentOrgMemberRunMemoryViewQuery(variables: GetAgentOrgMemberRunMemoryViewQueryVariables | VueCompositionApi.Ref<GetAgentOrgMemberRunMemoryViewQueryVariables> | ReactiveFunction<GetAgentOrgMemberRunMemoryViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>(GetAgentOrgMemberRunMemoryViewDocument, variables, options);
}
export function useGetAgentOrgMemberRunMemoryViewLazyQuery(variables?: GetAgentOrgMemberRunMemoryViewQueryVariables | VueCompositionApi.Ref<GetAgentOrgMemberRunMemoryViewQueryVariables> | ReactiveFunction<GetAgentOrgMemberRunMemoryViewQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>(GetAgentOrgMemberRunMemoryViewDocument, variables, options);
}
export type GetAgentOrgMemberRunMemoryViewQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgMemberRunMemoryViewQuery, GetAgentOrgMemberRunMemoryViewQueryVariables>;
export const ModelRoutingStatusDocument = gql`
    query ModelRoutingStatus {
  modelRoutingStatus
}
    `;

/**
 * __useModelRoutingStatusQuery__
 *
 * To run a query within a Vue component, call `useModelRoutingStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useModelRoutingStatusQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useModelRoutingStatusQuery();
 */
export function useModelRoutingStatusQuery(options: VueApolloComposable.UseQueryOptions<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>(ModelRoutingStatusDocument, {}, options);
}
export function useModelRoutingStatusLazyQuery(options: VueApolloComposable.UseQueryOptions<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>(ModelRoutingStatusDocument, {}, options);
}
export type ModelRoutingStatusQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ModelRoutingStatusQuery, ModelRoutingStatusQueryVariables>;
export const ModelRoutingRequestsDocument = gql`
    query ModelRoutingRequests($limit: Int!, $before: String, $kind: String, $outcome: String) {
  modelRoutingRequests(
    limit: $limit
    before: $before
    kind: $kind
    outcome: $outcome
  )
}
    `;

/**
 * __useModelRoutingRequestsQuery__
 *
 * To run a query within a Vue component, call `useModelRoutingRequestsQuery` and pass it any options that fit your needs.
 * When your component renders, `useModelRoutingRequestsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useModelRoutingRequestsQuery({
 *   limit: // value for 'limit'
 *   before: // value for 'before'
 *   kind: // value for 'kind'
 *   outcome: // value for 'outcome'
 * });
 */
export function useModelRoutingRequestsQuery(variables: ModelRoutingRequestsQueryVariables | VueCompositionApi.Ref<ModelRoutingRequestsQueryVariables> | ReactiveFunction<ModelRoutingRequestsQueryVariables>, options: VueApolloComposable.UseQueryOptions<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>(ModelRoutingRequestsDocument, variables, options);
}
export function useModelRoutingRequestsLazyQuery(variables?: ModelRoutingRequestsQueryVariables | VueCompositionApi.Ref<ModelRoutingRequestsQueryVariables> | ReactiveFunction<ModelRoutingRequestsQueryVariables>, options: VueApolloComposable.UseQueryOptions<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>(ModelRoutingRequestsDocument, variables, options);
}
export type ModelRoutingRequestsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ModelRoutingRequestsQuery, ModelRoutingRequestsQueryVariables>;
export const PendingRemoteStartsDocument = gql`
    query PendingRemoteStarts($agentRunId: String!) {
  pendingRemoteStarts(agentRunId: $agentRunId) {
    id
    at
    node
    address
    target
    status
    needsLaunch {
      address
      name
      why
      detail
      suggestion {
        runtimeKind
        llmModelIdentifier
        llmConfig
        proposedBy
        reason
      }
    }
    startedRunId
    lastError
    noticeUndelivered
  }
}
    `;

/**
 * __usePendingRemoteStartsQuery__
 *
 * To run a query within a Vue component, call `usePendingRemoteStartsQuery` and pass it any options that fit your needs.
 * When your component renders, `usePendingRemoteStartsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = usePendingRemoteStartsQuery({
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function usePendingRemoteStartsQuery(variables: PendingRemoteStartsQueryVariables | VueCompositionApi.Ref<PendingRemoteStartsQueryVariables> | ReactiveFunction<PendingRemoteStartsQueryVariables>, options: VueApolloComposable.UseQueryOptions<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>(PendingRemoteStartsDocument, variables, options);
}
export function usePendingRemoteStartsLazyQuery(variables?: PendingRemoteStartsQueryVariables | VueCompositionApi.Ref<PendingRemoteStartsQueryVariables> | ReactiveFunction<PendingRemoteStartsQueryVariables>, options: VueApolloComposable.UseQueryOptions<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>(PendingRemoteStartsDocument, variables, options);
}
export type PendingRemoteStartsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<PendingRemoteStartsQuery, PendingRemoteStartsQueryVariables>;
export const RemoteLaunchOptionsDocument = gql`
    query RemoteLaunchOptions($pendingId: String!, $runtime: String) {
  remoteLaunchOptions(pendingId: $pendingId, runtime: $runtime) {
    report
    error
  }
}
    `;

/**
 * __useRemoteLaunchOptionsQuery__
 *
 * To run a query within a Vue component, call `useRemoteLaunchOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useRemoteLaunchOptionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useRemoteLaunchOptionsQuery({
 *   pendingId: // value for 'pendingId'
 *   runtime: // value for 'runtime'
 * });
 */
export function useRemoteLaunchOptionsQuery(variables: RemoteLaunchOptionsQueryVariables | VueCompositionApi.Ref<RemoteLaunchOptionsQueryVariables> | ReactiveFunction<RemoteLaunchOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>(RemoteLaunchOptionsDocument, variables, options);
}
export function useRemoteLaunchOptionsLazyQuery(variables?: RemoteLaunchOptionsQueryVariables | VueCompositionApi.Ref<RemoteLaunchOptionsQueryVariables> | ReactiveFunction<RemoteLaunchOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>(RemoteLaunchOptionsDocument, variables, options);
}
export type RemoteLaunchOptionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<RemoteLaunchOptionsQuery, RemoteLaunchOptionsQueryVariables>;
export const GetPersonProfileDocument = gql`
    query GetPersonProfile {
  personProfile {
    avatarUrl
  }
}
    `;

/**
 * __useGetPersonProfileQuery__
 *
 * To run a query within a Vue component, call `useGetPersonProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPersonProfileQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPersonProfileQuery();
 */
export function useGetPersonProfileQuery(options: VueApolloComposable.UseQueryOptions<GetPersonProfileQuery, GetPersonProfileQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPersonProfileQuery, GetPersonProfileQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPersonProfileQuery, GetPersonProfileQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPersonProfileQuery, GetPersonProfileQueryVariables>(GetPersonProfileDocument, {}, options);
}
export function useGetPersonProfileLazyQuery(options: VueApolloComposable.UseQueryOptions<GetPersonProfileQuery, GetPersonProfileQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPersonProfileQuery, GetPersonProfileQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPersonProfileQuery, GetPersonProfileQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPersonProfileQuery, GetPersonProfileQueryVariables>(GetPersonProfileDocument, {}, options);
}
export type GetPersonProfileQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPersonProfileQuery, GetPersonProfileQueryVariables>;
export const GetPrivateNetworkOverviewDocument = gql`
    query GetPrivateNetworkOverview {
  privateNetwork {
    state
    message
    range
    server {
      name
      here
      port
      devices
    }
    machine {
      name
      ip
      id
      account
    }
    machines {
      name
      ip
      id
      account
      sharedBy
      online
    }
    possiblyBlocked {
      nodeId
      name
    }
  }
}
    `;

/**
 * __useGetPrivateNetworkOverviewQuery__
 *
 * To run a query within a Vue component, call `useGetPrivateNetworkOverviewQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPrivateNetworkOverviewQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPrivateNetworkOverviewQuery();
 */
export function useGetPrivateNetworkOverviewQuery(options: VueApolloComposable.UseQueryOptions<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>(GetPrivateNetworkOverviewDocument, {}, options);
}
export function useGetPrivateNetworkOverviewLazyQuery(options: VueApolloComposable.UseQueryOptions<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>(GetPrivateNetworkOverviewDocument, {}, options);
}
export type GetPrivateNetworkOverviewQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPrivateNetworkOverviewQuery, GetPrivateNetworkOverviewQueryVariables>;
export const GetPrivateNetworkMachinesDocument = gql`
    query GetPrivateNetworkMachines {
  privateNetwork {
    state
    machine {
      id
    }
    machines {
      id
    }
  }
}
    `;

/**
 * __useGetPrivateNetworkMachinesQuery__
 *
 * To run a query within a Vue component, call `useGetPrivateNetworkMachinesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPrivateNetworkMachinesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPrivateNetworkMachinesQuery();
 */
export function useGetPrivateNetworkMachinesQuery(options: VueApolloComposable.UseQueryOptions<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>(GetPrivateNetworkMachinesDocument, {}, options);
}
export function useGetPrivateNetworkMachinesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>(GetPrivateNetworkMachinesDocument, {}, options);
}
export type GetPrivateNetworkMachinesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPrivateNetworkMachinesQuery, GetPrivateNetworkMachinesQueryVariables>;
export const GetNodeVisibilityDocument = gql`
    query GetNodeVisibility {
  nodeVisibility {
    privateNetwork
    localNetwork
  }
}
    `;

/**
 * __useGetNodeVisibilityQuery__
 *
 * To run a query within a Vue component, call `useGetNodeVisibilityQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetNodeVisibilityQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetNodeVisibilityQuery();
 */
export function useGetNodeVisibilityQuery(options: VueApolloComposable.UseQueryOptions<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>(GetNodeVisibilityDocument, {}, options);
}
export function useGetNodeVisibilityLazyQuery(options: VueApolloComposable.UseQueryOptions<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>(GetNodeVisibilityDocument, {}, options);
}
export type GetNodeVisibilityQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetNodeVisibilityQuery, GetNodeVisibilityQueryVariables>;
export const GetFoundOnPrivateNetworkDocument = gql`
    query GetFoundOnPrivateNetwork {
  foundOnPrivateNetwork {
    state
    message
    nodes {
      nodeId
      name
      address
      mine
      provider
      machine {
        id
        name
        account
        sharedBy
      }
    }
  }
}
    `;

/**
 * __useGetFoundOnPrivateNetworkQuery__
 *
 * To run a query within a Vue component, call `useGetFoundOnPrivateNetworkQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetFoundOnPrivateNetworkQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetFoundOnPrivateNetworkQuery();
 */
export function useGetFoundOnPrivateNetworkQuery(options: VueApolloComposable.UseQueryOptions<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>(GetFoundOnPrivateNetworkDocument, {}, options);
}
export function useGetFoundOnPrivateNetworkLazyQuery(options: VueApolloComposable.UseQueryOptions<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>(GetFoundOnPrivateNetworkDocument, {}, options);
}
export type GetFoundOnPrivateNetworkQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetFoundOnPrivateNetworkQuery, GetFoundOnPrivateNetworkQueryVariables>;
export const GetFoundOnLocalNetworkDocument = gql`
    query GetFoundOnLocalNetwork {
  foundOnLocalNetwork {
    nodeId
    name
    address
  }
}
    `;

/**
 * __useGetFoundOnLocalNetworkQuery__
 *
 * To run a query within a Vue component, call `useGetFoundOnLocalNetworkQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetFoundOnLocalNetworkQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetFoundOnLocalNetworkQuery();
 */
export function useGetFoundOnLocalNetworkQuery(options: VueApolloComposable.UseQueryOptions<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>(GetFoundOnLocalNetworkDocument, {}, options);
}
export function useGetFoundOnLocalNetworkLazyQuery(options: VueApolloComposable.UseQueryOptions<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>(GetFoundOnLocalNetworkDocument, {}, options);
}
export type GetFoundOnLocalNetworkQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetFoundOnLocalNetworkQuery, GetFoundOnLocalNetworkQueryVariables>;
export const GetPairRequestsDocument = gql`
    query GetPairRequests {
  pendingPairRequests {
    id
    nodeId
    name
    address
    machine
    account
    receivedAt
  }
  outstandingPairRequests {
    requestId
    address
    state
    createdAt
  }
}
    `;

/**
 * __useGetPairRequestsQuery__
 *
 * To run a query within a Vue component, call `useGetPairRequestsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPairRequestsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPairRequestsQuery();
 */
export function useGetPairRequestsQuery(options: VueApolloComposable.UseQueryOptions<GetPairRequestsQuery, GetPairRequestsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPairRequestsQuery, GetPairRequestsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPairRequestsQuery, GetPairRequestsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPairRequestsQuery, GetPairRequestsQueryVariables>(GetPairRequestsDocument, {}, options);
}
export function useGetPairRequestsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetPairRequestsQuery, GetPairRequestsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPairRequestsQuery, GetPairRequestsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPairRequestsQuery, GetPairRequestsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPairRequestsQuery, GetPairRequestsQueryVariables>(GetPairRequestsDocument, {}, options);
}
export type GetPairRequestsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPairRequestsQuery, GetPairRequestsQueryVariables>;
export const GetPrivateNetworkVpnDocument = gql`
    query GetPrivateNetworkVpn {
  privateNetwork {
    vpn {
      ...PrivateNetworkVpnFields
    }
  }
}
    ${PrivateNetworkVpnFieldsFragmentDoc}`;

/**
 * __useGetPrivateNetworkVpnQuery__
 *
 * To run a query within a Vue component, call `useGetPrivateNetworkVpnQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPrivateNetworkVpnQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPrivateNetworkVpnQuery();
 */
export function useGetPrivateNetworkVpnQuery(options: VueApolloComposable.UseQueryOptions<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>(GetPrivateNetworkVpnDocument, {}, options);
}
export function useGetPrivateNetworkVpnLazyQuery(options: VueApolloComposable.UseQueryOptions<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>(GetPrivateNetworkVpnDocument, {}, options);
}
export type GetPrivateNetworkVpnQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPrivateNetworkVpnQuery, GetPrivateNetworkVpnQueryVariables>;
export const GetVpnFoundNodesDocument = gql`
    query GetVpnFoundNodes {
  foundOnPrivateNetwork {
    state
    message
    nodes {
      nodeId
      name
      address
      provider
    }
  }
}
    `;

/**
 * __useGetVpnFoundNodesQuery__
 *
 * To run a query within a Vue component, call `useGetVpnFoundNodesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVpnFoundNodesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetVpnFoundNodesQuery();
 */
export function useGetVpnFoundNodesQuery(options: VueApolloComposable.UseQueryOptions<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>(GetVpnFoundNodesDocument, {}, options);
}
export function useGetVpnFoundNodesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>(GetVpnFoundNodesDocument, {}, options);
}
export type GetVpnFoundNodesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetVpnFoundNodesQuery, GetVpnFoundNodesQueryVariables>;
export const GetProjectsDocument = gql`
    query GetProjects {
  projects {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useGetProjectsQuery__
 *
 * To run a query within a Vue component, call `useGetProjectsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProjectsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetProjectsQuery();
 */
export function useGetProjectsQuery(options: VueApolloComposable.UseQueryOptions<GetProjectsQuery, GetProjectsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectsQuery, GetProjectsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectsQuery, GetProjectsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetProjectsQuery, GetProjectsQueryVariables>(GetProjectsDocument, {}, options);
}
export function useGetProjectsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetProjectsQuery, GetProjectsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectsQuery, GetProjectsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectsQuery, GetProjectsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetProjectsQuery, GetProjectsQueryVariables>(GetProjectsDocument, {}, options);
}
export type GetProjectsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetProjectsQuery, GetProjectsQueryVariables>;
export const GetProjectDocument = gql`
    query GetProject($projectId: String!) {
  project(projectId: $projectId) {
    ...ProjectFields
  }
}
    ${ProjectFieldsFragmentDoc}`;

/**
 * __useGetProjectQuery__
 *
 * To run a query within a Vue component, call `useGetProjectQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProjectQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetProjectQuery({
 *   projectId: // value for 'projectId'
 * });
 */
export function useGetProjectQuery(variables: GetProjectQueryVariables | VueCompositionApi.Ref<GetProjectQueryVariables> | ReactiveFunction<GetProjectQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetProjectQuery, GetProjectQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectQuery, GetProjectQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectQuery, GetProjectQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetProjectQuery, GetProjectQueryVariables>(GetProjectDocument, variables, options);
}
export function useGetProjectLazyQuery(variables?: GetProjectQueryVariables | VueCompositionApi.Ref<GetProjectQueryVariables> | ReactiveFunction<GetProjectQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetProjectQuery, GetProjectQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectQuery, GetProjectQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectQuery, GetProjectQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetProjectQuery, GetProjectQueryVariables>(GetProjectDocument, variables, options);
}
export type GetProjectQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetProjectQuery, GetProjectQueryVariables>;
export const GetProjectRunHistoryDocument = gql`
    query GetProjectRunHistory($projectId: String!, $limitPerAgent: Int = 6) {
  projectRunHistory(projectId: $projectId, limitPerAgent: $limitPerAgent) {
    projectId
    agentDefinitions {
      agentDefinitionId
      agentName
      runs {
        runId
        summary
        createdAt
        archivedAt
        terminatedAt
        status
        lastTurnFailed
        isActive
        shouldConnectStream
        statusSource
        hasCollaboration
      }
    }
    teamDefinitions {
      teamDefinitionId
      teamDefinitionName
      runs {
        teamRunId
        teamDefinitionId
        teamDefinitionName
        coordinatorAddress
        workspaceRootPath
        summary
        createdAt
        archivedAt
        terminatedAt
        isActive
        rootTeam
        members {
          memberAddress
          displayName
          agentRunId
          status
          lastTurnFailed
          runtimeKind
          workspaceRootPath
        }
      }
    }
  }
}
    `;

/**
 * __useGetProjectRunHistoryQuery__
 *
 * To run a query within a Vue component, call `useGetProjectRunHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProjectRunHistoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetProjectRunHistoryQuery({
 *   projectId: // value for 'projectId'
 *   limitPerAgent: // value for 'limitPerAgent'
 * });
 */
export function useGetProjectRunHistoryQuery(variables: GetProjectRunHistoryQueryVariables | VueCompositionApi.Ref<GetProjectRunHistoryQueryVariables> | ReactiveFunction<GetProjectRunHistoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>(GetProjectRunHistoryDocument, variables, options);
}
export function useGetProjectRunHistoryLazyQuery(variables?: GetProjectRunHistoryQueryVariables | VueCompositionApi.Ref<GetProjectRunHistoryQueryVariables> | ReactiveFunction<GetProjectRunHistoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>(GetProjectRunHistoryDocument, variables, options);
}
export type GetProjectRunHistoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetProjectRunHistoryQuery, GetProjectRunHistoryQueryVariables>;
export const GetProjectTasksDocument = gql`
    query GetProjectTasks($projectId: String!) {
  projectTasks(projectId: $projectId) {
    ...ProjectTaskFields
  }
}
    ${ProjectTaskFieldsFragmentDoc}`;

/**
 * __useGetProjectTasksQuery__
 *
 * To run a query within a Vue component, call `useGetProjectTasksQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProjectTasksQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetProjectTasksQuery({
 *   projectId: // value for 'projectId'
 * });
 */
export function useGetProjectTasksQuery(variables: GetProjectTasksQueryVariables | VueCompositionApi.Ref<GetProjectTasksQueryVariables> | ReactiveFunction<GetProjectTasksQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetProjectTasksQuery, GetProjectTasksQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectTasksQuery, GetProjectTasksQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectTasksQuery, GetProjectTasksQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetProjectTasksQuery, GetProjectTasksQueryVariables>(GetProjectTasksDocument, variables, options);
}
export function useGetProjectTasksLazyQuery(variables?: GetProjectTasksQueryVariables | VueCompositionApi.Ref<GetProjectTasksQueryVariables> | ReactiveFunction<GetProjectTasksQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetProjectTasksQuery, GetProjectTasksQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetProjectTasksQuery, GetProjectTasksQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetProjectTasksQuery, GetProjectTasksQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetProjectTasksQuery, GetProjectTasksQueryVariables>(GetProjectTasksDocument, variables, options);
}
export type GetProjectTasksQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetProjectTasksQuery, GetProjectTasksQueryVariables>;
export const GetTaskWorkerTasksDocument = gql`
    query GetTaskWorkerTasks($agentRunIds: [String!]!, $teamRunIds: [String!]!) {
  taskWorkerTasks(agentRunIds: $agentRunIds, teamRunIds: $teamRunIds) {
    workerKind
    workerRunId
    task {
      taskId
      projectId
      title
      description
      status
    }
  }
}
    `;

/**
 * __useGetTaskWorkerTasksQuery__
 *
 * To run a query within a Vue component, call `useGetTaskWorkerTasksQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTaskWorkerTasksQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTaskWorkerTasksQuery({
 *   agentRunIds: // value for 'agentRunIds'
 *   teamRunIds: // value for 'teamRunIds'
 * });
 */
export function useGetTaskWorkerTasksQuery(variables: GetTaskWorkerTasksQueryVariables | VueCompositionApi.Ref<GetTaskWorkerTasksQueryVariables> | ReactiveFunction<GetTaskWorkerTasksQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>(GetTaskWorkerTasksDocument, variables, options);
}
export function useGetTaskWorkerTasksLazyQuery(variables?: GetTaskWorkerTasksQueryVariables | VueCompositionApi.Ref<GetTaskWorkerTasksQueryVariables> | ReactiveFunction<GetTaskWorkerTasksQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>(GetTaskWorkerTasksDocument, variables, options);
}
export type GetTaskWorkerTasksQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTaskWorkerTasksQuery, GetTaskWorkerTasksQueryVariables>;
export const GetTasksWithoutProjectDocument = gql`
    query GetTasksWithoutProject {
  tasksWithoutProject {
    taskId
    description
    status
    referenceFiles
    createdAt
    updatedAt
    root {
      ...TaskRootFields
    }
  }
}
    ${TaskRootFieldsFragmentDoc}`;

/**
 * __useGetTasksWithoutProjectQuery__
 *
 * To run a query within a Vue component, call `useGetTasksWithoutProjectQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTasksWithoutProjectQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTasksWithoutProjectQuery();
 */
export function useGetTasksWithoutProjectQuery(options: VueApolloComposable.UseQueryOptions<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>(GetTasksWithoutProjectDocument, {}, options);
}
export function useGetTasksWithoutProjectLazyQuery(options: VueApolloComposable.UseQueryOptions<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>(GetTasksWithoutProjectDocument, {}, options);
}
export type GetTasksWithoutProjectQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTasksWithoutProjectQuery, GetTasksWithoutProjectQueryVariables>;
export const SearchProjectTasksDocument = gql`
    query SearchProjectTasks($projectId: String!, $query: String!) {
  searchProjectTasks(projectId: $projectId, query: $query) {
    matches {
      taskId
      match
    }
    meaningSearch {
      state
      phase
      done
      total
      reason
    }
  }
}
    `;

/**
 * __useSearchProjectTasksQuery__
 *
 * To run a query within a Vue component, call `useSearchProjectTasksQuery` and pass it any options that fit your needs.
 * When your component renders, `useSearchProjectTasksQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useSearchProjectTasksQuery({
 *   projectId: // value for 'projectId'
 *   query: // value for 'query'
 * });
 */
export function useSearchProjectTasksQuery(variables: SearchProjectTasksQueryVariables | VueCompositionApi.Ref<SearchProjectTasksQueryVariables> | ReactiveFunction<SearchProjectTasksQueryVariables>, options: VueApolloComposable.UseQueryOptions<SearchProjectTasksQuery, SearchProjectTasksQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>(SearchProjectTasksDocument, variables, options);
}
export function useSearchProjectTasksLazyQuery(variables?: SearchProjectTasksQueryVariables | VueCompositionApi.Ref<SearchProjectTasksQueryVariables> | ReactiveFunction<SearchProjectTasksQueryVariables>, options: VueApolloComposable.UseQueryOptions<SearchProjectTasksQuery, SearchProjectTasksQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>(SearchProjectTasksDocument, variables, options);
}
export type SearchProjectTasksQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<SearchProjectTasksQuery, SearchProjectTasksQueryVariables>;
export const GetRemoteCollaborationSettingsDocument = gql`
    query GetRemoteCollaborationSettings {
  peerNodes {
    ...PeerNodeFields
  }
}
    ${PeerNodeFieldsFragmentDoc}`;

/**
 * __useGetRemoteCollaborationSettingsQuery__
 *
 * To run a query within a Vue component, call `useGetRemoteCollaborationSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetRemoteCollaborationSettingsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetRemoteCollaborationSettingsQuery();
 */
export function useGetRemoteCollaborationSettingsQuery(options: VueApolloComposable.UseQueryOptions<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>(GetRemoteCollaborationSettingsDocument, {}, options);
}
export function useGetRemoteCollaborationSettingsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>(GetRemoteCollaborationSettingsDocument, {}, options);
}
export type GetRemoteCollaborationSettingsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetRemoteCollaborationSettingsQuery, GetRemoteCollaborationSettingsQueryVariables>;
export const GetPeerNodeOfferDocument = gql`
    query GetPeerNodeOffer($nodeId: String!) {
  peerNodeOffer(nodeId: $nodeId) {
    entries {
      name
      kind
      description
    }
    refusalCode
    unreachableReason
  }
}
    `;

/**
 * __useGetPeerNodeOfferQuery__
 *
 * To run a query within a Vue component, call `useGetPeerNodeOfferQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPeerNodeOfferQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPeerNodeOfferQuery({
 *   nodeId: // value for 'nodeId'
 * });
 */
export function useGetPeerNodeOfferQuery(variables: GetPeerNodeOfferQueryVariables | VueCompositionApi.Ref<GetPeerNodeOfferQueryVariables> | ReactiveFunction<GetPeerNodeOfferQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>(GetPeerNodeOfferDocument, variables, options);
}
export function useGetPeerNodeOfferLazyQuery(variables?: GetPeerNodeOfferQueryVariables | VueCompositionApi.Ref<GetPeerNodeOfferQueryVariables> | ReactiveFunction<GetPeerNodeOfferQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>(GetPeerNodeOfferDocument, variables, options);
}
export type GetPeerNodeOfferQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPeerNodeOfferQuery, GetPeerNodeOfferQueryVariables>;
export const GetPeerNodeAvailabilityDocument = gql`
    query GetPeerNodeAvailability($nodeId: String!) {
  peerNodeAvailability(nodeId: $nodeId) {
    available
    refusalCode
    unreachableReason
  }
}
    `;

/**
 * __useGetPeerNodeAvailabilityQuery__
 *
 * To run a query within a Vue component, call `useGetPeerNodeAvailabilityQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPeerNodeAvailabilityQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetPeerNodeAvailabilityQuery({
 *   nodeId: // value for 'nodeId'
 * });
 */
export function useGetPeerNodeAvailabilityQuery(variables: GetPeerNodeAvailabilityQueryVariables | VueCompositionApi.Ref<GetPeerNodeAvailabilityQueryVariables> | ReactiveFunction<GetPeerNodeAvailabilityQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>(GetPeerNodeAvailabilityDocument, variables, options);
}
export function useGetPeerNodeAvailabilityLazyQuery(variables?: GetPeerNodeAvailabilityQueryVariables | VueCompositionApi.Ref<GetPeerNodeAvailabilityQueryVariables> | ReactiveFunction<GetPeerNodeAvailabilityQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>(GetPeerNodeAvailabilityDocument, variables, options);
}
export type GetPeerNodeAvailabilityQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetPeerNodeAvailabilityQuery, GetPeerNodeAvailabilityQueryVariables>;
export const ListWorkspaceRunHistoryDocument = gql`
    query ListWorkspaceRunHistory($limitPerAgent: Int = 6) {
  listWorkspaceRunHistory(limitPerAgent: $limitPerAgent) {
    workspaceRootPath
    workspaceName
    application {
      applicationId
      name
    }
    agentDefinitions {
      agentDefinitionId
      agentName
      runs {
        runId
        displayName
        summary
        createdAt
        lastActivityAt
        archivedAt
        terminatedAt
        status
        lastTurnFailed
        isActive
        shouldConnectStream
        statusSource
        hasCollaboration
        application {
          applicationId
          name
        }
      }
    }
    teamDefinitions {
      teamDefinitionId
      teamDefinitionName
      runs {
        teamRunId
        displayName
        teamDefinitionId
        teamDefinitionName
        coordinatorAddress
        workspaceRootPath
        summary
        createdAt
        lastActivityAt
        archivedAt
        terminatedAt
        isActive
        rootTeam
        application {
          applicationId
          name
        }
        members {
          memberAddress
          displayName
          agentRunId
          status
          lastTurnFailed
          runtimeKind
          workspaceRootPath
        }
      }
    }
  }
}
    `;

/**
 * __useListWorkspaceRunHistoryQuery__
 *
 * To run a query within a Vue component, call `useListWorkspaceRunHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useListWorkspaceRunHistoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useListWorkspaceRunHistoryQuery({
 *   limitPerAgent: // value for 'limitPerAgent'
 * });
 */
export function useListWorkspaceRunHistoryQuery(variables: ListWorkspaceRunHistoryQueryVariables | VueCompositionApi.Ref<ListWorkspaceRunHistoryQueryVariables> | ReactiveFunction<ListWorkspaceRunHistoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>(ListWorkspaceRunHistoryDocument, variables, options);
}
export function useListWorkspaceRunHistoryLazyQuery(variables: ListWorkspaceRunHistoryQueryVariables | VueCompositionApi.Ref<ListWorkspaceRunHistoryQueryVariables> | ReactiveFunction<ListWorkspaceRunHistoryQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>(ListWorkspaceRunHistoryDocument, variables, options);
}
export type ListWorkspaceRunHistoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ListWorkspaceRunHistoryQuery, ListWorkspaceRunHistoryQueryVariables>;
export const GetWorkspaceRunHistoryDocument = gql`
    query GetWorkspaceRunHistory($workspaceId: String!, $limitPerAgent: Int = 6) {
  workspaceRunHistory(workspaceId: $workspaceId, limitPerAgent: $limitPerAgent) {
    workspaceRootPath
    workspaceName
    application {
      applicationId
      name
    }
    agentDefinitions {
      agentDefinitionId
      agentName
      runs {
        runId
        displayName
        summary
        createdAt
        lastActivityAt
        archivedAt
        terminatedAt
        status
        lastTurnFailed
        isActive
        shouldConnectStream
        statusSource
        hasCollaboration
        application {
          applicationId
          name
        }
      }
    }
    teamDefinitions {
      teamDefinitionId
      teamDefinitionName
      runs {
        teamRunId
        displayName
        teamDefinitionId
        teamDefinitionName
        coordinatorAddress
        workspaceRootPath
        summary
        createdAt
        lastActivityAt
        archivedAt
        terminatedAt
        isActive
        rootTeam
        application {
          applicationId
          name
        }
        members {
          memberAddress
          displayName
          agentRunId
          status
          lastTurnFailed
          runtimeKind
          workspaceRootPath
        }
      }
    }
  }
}
    `;

/**
 * __useGetWorkspaceRunHistoryQuery__
 *
 * To run a query within a Vue component, call `useGetWorkspaceRunHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkspaceRunHistoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetWorkspaceRunHistoryQuery({
 *   workspaceId: // value for 'workspaceId'
 *   limitPerAgent: // value for 'limitPerAgent'
 * });
 */
export function useGetWorkspaceRunHistoryQuery(variables: GetWorkspaceRunHistoryQueryVariables | VueCompositionApi.Ref<GetWorkspaceRunHistoryQueryVariables> | ReactiveFunction<GetWorkspaceRunHistoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>(GetWorkspaceRunHistoryDocument, variables, options);
}
export function useGetWorkspaceRunHistoryLazyQuery(variables?: GetWorkspaceRunHistoryQueryVariables | VueCompositionApi.Ref<GetWorkspaceRunHistoryQueryVariables> | ReactiveFunction<GetWorkspaceRunHistoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>(GetWorkspaceRunHistoryDocument, variables, options);
}
export type GetWorkspaceRunHistoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetWorkspaceRunHistoryQuery, GetWorkspaceRunHistoryQueryVariables>;
export const GetRunFileChangesDocument = gql`
    query GetRunFileChanges($runId: String!) {
  getRunFileChanges(runId: $runId) {
    id
    runId
    path
    type
    status
    sourceTool
    sourceInvocationId
    content
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useGetRunFileChangesQuery__
 *
 * To run a query within a Vue component, call `useGetRunFileChangesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetRunFileChangesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetRunFileChangesQuery({
 *   runId: // value for 'runId'
 * });
 */
export function useGetRunFileChangesQuery(variables: GetRunFileChangesQueryVariables | VueCompositionApi.Ref<GetRunFileChangesQueryVariables> | ReactiveFunction<GetRunFileChangesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetRunFileChangesQuery, GetRunFileChangesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>(GetRunFileChangesDocument, variables, options);
}
export function useGetRunFileChangesLazyQuery(variables?: GetRunFileChangesQueryVariables | VueCompositionApi.Ref<GetRunFileChangesQueryVariables> | ReactiveFunction<GetRunFileChangesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetRunFileChangesQuery, GetRunFileChangesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>(GetRunFileChangesDocument, variables, options);
}
export type GetRunFileChangesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetRunFileChangesQuery, GetRunFileChangesQueryVariables>;
export const GetTeamMemberFileChangesDocument = gql`
    query GetTeamMemberFileChanges($teamRunId: String!, $agentRunId: String!) {
  getTeamMemberFileChanges(teamRunId: $teamRunId, agentRunId: $agentRunId) {
    id
    runId
    path
    type
    status
    sourceTool
    sourceInvocationId
    content
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useGetTeamMemberFileChangesQuery__
 *
 * To run a query within a Vue component, call `useGetTeamMemberFileChangesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTeamMemberFileChangesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTeamMemberFileChangesQuery({
 *   teamRunId: // value for 'teamRunId'
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function useGetTeamMemberFileChangesQuery(variables: GetTeamMemberFileChangesQueryVariables | VueCompositionApi.Ref<GetTeamMemberFileChangesQueryVariables> | ReactiveFunction<GetTeamMemberFileChangesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>(GetTeamMemberFileChangesDocument, variables, options);
}
export function useGetTeamMemberFileChangesLazyQuery(variables?: GetTeamMemberFileChangesQueryVariables | VueCompositionApi.Ref<GetTeamMemberFileChangesQueryVariables> | ReactiveFunction<GetTeamMemberFileChangesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>(GetTeamMemberFileChangesDocument, variables, options);
}
export type GetTeamMemberFileChangesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTeamMemberFileChangesQuery, GetTeamMemberFileChangesQueryVariables>;
export const GetAgentOrgMemberFileChangesDocument = gql`
    query GetAgentOrgMemberFileChanges($orgRunId: String!, $memberAddress: String!, $agentRunId: String!) {
  getAgentOrgMemberFileChanges(
    orgRunId: $orgRunId
    memberAddress: $memberAddress
    agentRunId: $agentRunId
  ) {
    id
    runId
    path
    type
    status
    sourceTool
    sourceInvocationId
    content
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useGetAgentOrgMemberFileChangesQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgMemberFileChangesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgMemberFileChangesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgMemberFileChangesQuery({
 *   orgRunId: // value for 'orgRunId'
 *   memberAddress: // value for 'memberAddress'
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function useGetAgentOrgMemberFileChangesQuery(variables: GetAgentOrgMemberFileChangesQueryVariables | VueCompositionApi.Ref<GetAgentOrgMemberFileChangesQueryVariables> | ReactiveFunction<GetAgentOrgMemberFileChangesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>(GetAgentOrgMemberFileChangesDocument, variables, options);
}
export function useGetAgentOrgMemberFileChangesLazyQuery(variables?: GetAgentOrgMemberFileChangesQueryVariables | VueCompositionApi.Ref<GetAgentOrgMemberFileChangesQueryVariables> | ReactiveFunction<GetAgentOrgMemberFileChangesQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>(GetAgentOrgMemberFileChangesDocument, variables, options);
}
export type GetAgentOrgMemberFileChangesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgMemberFileChangesQuery, GetAgentOrgMemberFileChangesQueryVariables>;
export const GetTeamRunResumeConfigDocument = gql`
    query GetTeamRunResumeConfig($teamRunId: String!) {
  getTeamRunResumeConfig(teamRunId: $teamRunId) {
    teamRunId
    displayName
    isActive
    executionTree
    modelConfigEditability {
      editable
      reason
    }
    liveSequenceId
    baseChangeSequence
    lastMessageChangeSequence
    application {
      applicationId
      name
    }
  }
}
    `;

/**
 * __useGetTeamRunResumeConfigQuery__
 *
 * To run a query within a Vue component, call `useGetTeamRunResumeConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTeamRunResumeConfigQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTeamRunResumeConfigQuery({
 *   teamRunId: // value for 'teamRunId'
 * });
 */
export function useGetTeamRunResumeConfigQuery(variables: GetTeamRunResumeConfigQueryVariables | VueCompositionApi.Ref<GetTeamRunResumeConfigQueryVariables> | ReactiveFunction<GetTeamRunResumeConfigQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>(GetTeamRunResumeConfigDocument, variables, options);
}
export function useGetTeamRunResumeConfigLazyQuery(variables?: GetTeamRunResumeConfigQueryVariables | VueCompositionApi.Ref<GetTeamRunResumeConfigQueryVariables> | ReactiveFunction<GetTeamRunResumeConfigQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>(GetTeamRunResumeConfigDocument, variables, options);
}
export type GetTeamRunResumeConfigQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTeamRunResumeConfigQuery, GetTeamRunResumeConfigQueryVariables>;
export const GetTeamRunExecutionCheckpointDocument = gql`
    query GetTeamRunExecutionCheckpoint($teamRunId: String!) {
  getTeamRunExecutionCheckpoint(teamRunId: $teamRunId) {
    rootTeamRunId
    changeSequence
    hasOpenExecutionWork
  }
}
    `;

/**
 * __useGetTeamRunExecutionCheckpointQuery__
 *
 * To run a query within a Vue component, call `useGetTeamRunExecutionCheckpointQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTeamRunExecutionCheckpointQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTeamRunExecutionCheckpointQuery({
 *   teamRunId: // value for 'teamRunId'
 * });
 */
export function useGetTeamRunExecutionCheckpointQuery(variables: GetTeamRunExecutionCheckpointQueryVariables | VueCompositionApi.Ref<GetTeamRunExecutionCheckpointQueryVariables> | ReactiveFunction<GetTeamRunExecutionCheckpointQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>(GetTeamRunExecutionCheckpointDocument, variables, options);
}
export function useGetTeamRunExecutionCheckpointLazyQuery(variables?: GetTeamRunExecutionCheckpointQueryVariables | VueCompositionApi.Ref<GetTeamRunExecutionCheckpointQueryVariables> | ReactiveFunction<GetTeamRunExecutionCheckpointQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>(GetTeamRunExecutionCheckpointDocument, variables, options);
}
export type GetTeamRunExecutionCheckpointQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTeamRunExecutionCheckpointQuery, GetTeamRunExecutionCheckpointQueryVariables>;
export const GetAgentOrgExecutionCheckpointDocument = gql`
    query GetAgentOrgExecutionCheckpoint($orgRunId: String!) {
  getAgentOrgExecutionCheckpoint(orgRunId: $orgRunId) {
    orgRunId
    changeSequence
    hasOpenExecutionWork
  }
}
    `;

/**
 * __useGetAgentOrgExecutionCheckpointQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgExecutionCheckpointQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgExecutionCheckpointQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgExecutionCheckpointQuery({
 *   orgRunId: // value for 'orgRunId'
 * });
 */
export function useGetAgentOrgExecutionCheckpointQuery(variables: GetAgentOrgExecutionCheckpointQueryVariables | VueCompositionApi.Ref<GetAgentOrgExecutionCheckpointQueryVariables> | ReactiveFunction<GetAgentOrgExecutionCheckpointQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>(GetAgentOrgExecutionCheckpointDocument, variables, options);
}
export function useGetAgentOrgExecutionCheckpointLazyQuery(variables?: GetAgentOrgExecutionCheckpointQueryVariables | VueCompositionApi.Ref<GetAgentOrgExecutionCheckpointQueryVariables> | ReactiveFunction<GetAgentOrgExecutionCheckpointQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>(GetAgentOrgExecutionCheckpointDocument, variables, options);
}
export type GetAgentOrgExecutionCheckpointQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgExecutionCheckpointQuery, GetAgentOrgExecutionCheckpointQueryVariables>;
export const GetAgentRunResumeConfigDocument = gql`
    query GetAgentRunResumeConfig($runId: String!) {
  getAgentRunResumeConfig(runId: $runId) {
    runId
    displayName
    isActive
    metadataConfig {
      agentDefinitionId
      workspaceRootPath
      llmModelIdentifier
      llmConfig
      autoExecuteTools
      runtimeKind
      runtimeReference {
        runtimeKind
        sessionId
        threadId
        metadata
      }
    }
    modelConfigEditability {
      editable
      reason
    }
    application {
      applicationId
      name
    }
  }
}
    `;

/**
 * __useGetAgentRunResumeConfigQuery__
 *
 * To run a query within a Vue component, call `useGetAgentRunResumeConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentRunResumeConfigQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentRunResumeConfigQuery({
 *   runId: // value for 'runId'
 * });
 */
export function useGetAgentRunResumeConfigQuery(variables: GetAgentRunResumeConfigQueryVariables | VueCompositionApi.Ref<GetAgentRunResumeConfigQueryVariables> | ReactiveFunction<GetAgentRunResumeConfigQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>(GetAgentRunResumeConfigDocument, variables, options);
}
export function useGetAgentRunResumeConfigLazyQuery(variables?: GetAgentRunResumeConfigQueryVariables | VueCompositionApi.Ref<GetAgentRunResumeConfigQueryVariables> | ReactiveFunction<GetAgentRunResumeConfigQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>(GetAgentRunResumeConfigDocument, variables, options);
}
export type GetAgentRunResumeConfigQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentRunResumeConfigQuery, GetAgentRunResumeConfigQueryVariables>;
export const GetAgentOrgRunInspectionDocument = gql`
    query GetAgentOrgRunInspection($orgRunId: String!) {
  getAgentOrgRunInspection(orgRunId: $orgRunId)
}
    `;

/**
 * __useGetAgentOrgRunInspectionQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgRunInspectionQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgRunInspectionQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgRunInspectionQuery({
 *   orgRunId: // value for 'orgRunId'
 * });
 */
export function useGetAgentOrgRunInspectionQuery(variables: GetAgentOrgRunInspectionQueryVariables | VueCompositionApi.Ref<GetAgentOrgRunInspectionQueryVariables> | ReactiveFunction<GetAgentOrgRunInspectionQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>(GetAgentOrgRunInspectionDocument, variables, options);
}
export function useGetAgentOrgRunInspectionLazyQuery(variables?: GetAgentOrgRunInspectionQueryVariables | VueCompositionApi.Ref<GetAgentOrgRunInspectionQueryVariables> | ReactiveFunction<GetAgentOrgRunInspectionQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>(GetAgentOrgRunInspectionDocument, variables, options);
}
export type GetAgentOrgRunInspectionQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgRunInspectionQuery, GetAgentOrgRunInspectionQueryVariables>;
export const AgentRunHistoryPageDocument = gql`
    query AgentRunHistoryPage($agentRunId: String!, $root: AgentRunHistoryRoot, $before: String, $beforeTurnId: String) {
  agentRunHistoryPage(
    agentRunId: $agentRunId
    root: $root
    before: $before
    beforeTurnId: $beforeTurnId
  ) {
    frames
    earlier
  }
}
    `;

/**
 * __useAgentRunHistoryPageQuery__
 *
 * To run a query within a Vue component, call `useAgentRunHistoryPageQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentRunHistoryPageQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentRunHistoryPageQuery({
 *   agentRunId: // value for 'agentRunId'
 *   root: // value for 'root'
 *   before: // value for 'before'
 *   beforeTurnId: // value for 'beforeTurnId'
 * });
 */
export function useAgentRunHistoryPageQuery(variables: AgentRunHistoryPageQueryVariables | VueCompositionApi.Ref<AgentRunHistoryPageQueryVariables> | ReactiveFunction<AgentRunHistoryPageQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>(AgentRunHistoryPageDocument, variables, options);
}
export function useAgentRunHistoryPageLazyQuery(variables?: AgentRunHistoryPageQueryVariables | VueCompositionApi.Ref<AgentRunHistoryPageQueryVariables> | ReactiveFunction<AgentRunHistoryPageQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>(AgentRunHistoryPageDocument, variables, options);
}
export type AgentRunHistoryPageQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentRunHistoryPageQuery, AgentRunHistoryPageQueryVariables>;
export const AgentRunModelOptionsDocument = gql`
    query AgentRunModelOptions($agentRunId: String!) {
  agentRunModelOptions(agentRunId: $agentRunId) {
    ...RunModelOptionsFields
  }
}
    ${RunModelOptionsFieldsFragmentDoc}`;

/**
 * __useAgentRunModelOptionsQuery__
 *
 * To run a query within a Vue component, call `useAgentRunModelOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentRunModelOptionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentRunModelOptionsQuery({
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function useAgentRunModelOptionsQuery(variables: AgentRunModelOptionsQueryVariables | VueCompositionApi.Ref<AgentRunModelOptionsQueryVariables> | ReactiveFunction<AgentRunModelOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>(AgentRunModelOptionsDocument, variables, options);
}
export function useAgentRunModelOptionsLazyQuery(variables?: AgentRunModelOptionsQueryVariables | VueCompositionApi.Ref<AgentRunModelOptionsQueryVariables> | ReactiveFunction<AgentRunModelOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>(AgentRunModelOptionsDocument, variables, options);
}
export type AgentRunModelOptionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentRunModelOptionsQuery, AgentRunModelOptionsQueryVariables>;
export const TeamRunModelOptionsDocument = gql`
    query TeamRunModelOptions($teamRunId: String!) {
  teamRunModelOptions(teamRunId: $teamRunId) {
    scopeKind
    scopeAddress
    currentModelIdentifier
    modelListReadable
    unavailableReason
    currentModel {
      llmModelIdentifier
      providerName
      displayName
      canonicalName
      description
      configSchema
      recommended
    }
    replacements {
      llmModelIdentifier
      providerName
      displayName
      canonicalName
      description
      configSchema
      recommended
    }
  }
}
    `;

/**
 * __useTeamRunModelOptionsQuery__
 *
 * To run a query within a Vue component, call `useTeamRunModelOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useTeamRunModelOptionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useTeamRunModelOptionsQuery({
 *   teamRunId: // value for 'teamRunId'
 * });
 */
export function useTeamRunModelOptionsQuery(variables: TeamRunModelOptionsQueryVariables | VueCompositionApi.Ref<TeamRunModelOptionsQueryVariables> | ReactiveFunction<TeamRunModelOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>(TeamRunModelOptionsDocument, variables, options);
}
export function useTeamRunModelOptionsLazyQuery(variables?: TeamRunModelOptionsQueryVariables | VueCompositionApi.Ref<TeamRunModelOptionsQueryVariables> | ReactiveFunction<TeamRunModelOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>(TeamRunModelOptionsDocument, variables, options);
}
export type TeamRunModelOptionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<TeamRunModelOptionsQuery, TeamRunModelOptionsQueryVariables>;
export const AgentOrgRunConfigDocument = gql`
    query AgentOrgRunConfig($orgRunId: String!) {
  getAgentOrgRunConfig(orgRunId: $orgRunId) {
    orgRunId
    executionTree
    isActive
    editability {
      editable
      reason
    }
  }
}
    `;

/**
 * __useAgentOrgRunConfigQuery__
 *
 * To run a query within a Vue component, call `useAgentOrgRunConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentOrgRunConfigQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentOrgRunConfigQuery({
 *   orgRunId: // value for 'orgRunId'
 * });
 */
export function useAgentOrgRunConfigQuery(variables: AgentOrgRunConfigQueryVariables | VueCompositionApi.Ref<AgentOrgRunConfigQueryVariables> | ReactiveFunction<AgentOrgRunConfigQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>(AgentOrgRunConfigDocument, variables, options);
}
export function useAgentOrgRunConfigLazyQuery(variables?: AgentOrgRunConfigQueryVariables | VueCompositionApi.Ref<AgentOrgRunConfigQueryVariables> | ReactiveFunction<AgentOrgRunConfigQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>(AgentOrgRunConfigDocument, variables, options);
}
export type AgentOrgRunConfigQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentOrgRunConfigQuery, AgentOrgRunConfigQueryVariables>;
export const AgentOrgRunModelOptionsDocument = gql`
    query AgentOrgRunModelOptions($orgRunId: String!, $teamWorkspacePatches: [AgentOrgTeamWorkspacePatchInput!]!) {
  agentOrgRunModelOptions(
    orgRunId: $orgRunId
    teamWorkspacePatches: $teamWorkspacePatches
  ) {
    scopeKind
    scopeAddress
    currentModelIdentifier
    modelListReadable
    unavailableReason
    currentModel {
      llmModelIdentifier
      providerName
      displayName
      canonicalName
      description
      configSchema
      recommended
    }
    replacements {
      llmModelIdentifier
      providerName
      displayName
      canonicalName
      description
      configSchema
      recommended
    }
  }
}
    `;

/**
 * __useAgentOrgRunModelOptionsQuery__
 *
 * To run a query within a Vue component, call `useAgentOrgRunModelOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentOrgRunModelOptionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentOrgRunModelOptionsQuery({
 *   orgRunId: // value for 'orgRunId'
 *   teamWorkspacePatches: // value for 'teamWorkspacePatches'
 * });
 */
export function useAgentOrgRunModelOptionsQuery(variables: AgentOrgRunModelOptionsQueryVariables | VueCompositionApi.Ref<AgentOrgRunModelOptionsQueryVariables> | ReactiveFunction<AgentOrgRunModelOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>(AgentOrgRunModelOptionsDocument, variables, options);
}
export function useAgentOrgRunModelOptionsLazyQuery(variables?: AgentOrgRunModelOptionsQueryVariables | VueCompositionApi.Ref<AgentOrgRunModelOptionsQueryVariables> | ReactiveFunction<AgentOrgRunModelOptionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>(AgentOrgRunModelOptionsDocument, variables, options);
}
export type AgentOrgRunModelOptionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentOrgRunModelOptionsQuery, AgentOrgRunModelOptionsQueryVariables>;
export const GetRunTreeDocument = gql`
    query GetRunTree($kind: String!, $runId: String!) {
  runTree(kind: $kind, runId: $runId)
}
    `;

/**
 * __useGetRunTreeQuery__
 *
 * To run a query within a Vue component, call `useGetRunTreeQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetRunTreeQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetRunTreeQuery({
 *   kind: // value for 'kind'
 *   runId: // value for 'runId'
 * });
 */
export function useGetRunTreeQuery(variables: GetRunTreeQueryVariables | VueCompositionApi.Ref<GetRunTreeQueryVariables> | ReactiveFunction<GetRunTreeQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetRunTreeQuery, GetRunTreeQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRunTreeQuery, GetRunTreeQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRunTreeQuery, GetRunTreeQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetRunTreeQuery, GetRunTreeQueryVariables>(GetRunTreeDocument, variables, options);
}
export function useGetRunTreeLazyQuery(variables?: GetRunTreeQueryVariables | VueCompositionApi.Ref<GetRunTreeQueryVariables> | ReactiveFunction<GetRunTreeQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetRunTreeQuery, GetRunTreeQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRunTreeQuery, GetRunTreeQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRunTreeQuery, GetRunTreeQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetRunTreeQuery, GetRunTreeQueryVariables>(GetRunTreeDocument, variables, options);
}
export type GetRunTreeQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetRunTreeQuery, GetRunTreeQueryVariables>;
export const RuntimeCurrentModelDescriptorsDocument = gql`
    query RuntimeCurrentModelDescriptors($runtimeKind: String!, $identifiers: [String!]!) {
  runtimeCurrentModelDescriptors(
    runtimeKind: $runtimeKind
    identifiers: $identifiers
  ) {
    identifier
    model {
      modelIdentifier
      name
      canonicalName
      providerName
      providerType
      description
      configSchema
    }
  }
}
    `;

/**
 * __useRuntimeCurrentModelDescriptorsQuery__
 *
 * To run a query within a Vue component, call `useRuntimeCurrentModelDescriptorsQuery` and pass it any options that fit your needs.
 * When your component renders, `useRuntimeCurrentModelDescriptorsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useRuntimeCurrentModelDescriptorsQuery({
 *   runtimeKind: // value for 'runtimeKind'
 *   identifiers: // value for 'identifiers'
 * });
 */
export function useRuntimeCurrentModelDescriptorsQuery(variables: RuntimeCurrentModelDescriptorsQueryVariables | VueCompositionApi.Ref<RuntimeCurrentModelDescriptorsQueryVariables> | ReactiveFunction<RuntimeCurrentModelDescriptorsQueryVariables>, options: VueApolloComposable.UseQueryOptions<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>(RuntimeCurrentModelDescriptorsDocument, variables, options);
}
export function useRuntimeCurrentModelDescriptorsLazyQuery(variables?: RuntimeCurrentModelDescriptorsQueryVariables | VueCompositionApi.Ref<RuntimeCurrentModelDescriptorsQueryVariables> | ReactiveFunction<RuntimeCurrentModelDescriptorsQueryVariables>, options: VueApolloComposable.UseQueryOptions<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>(RuntimeCurrentModelDescriptorsDocument, variables, options);
}
export type RuntimeCurrentModelDescriptorsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<RuntimeCurrentModelDescriptorsQuery, RuntimeCurrentModelDescriptorsQueryVariables>;
export const GetRuntimeAvailabilityKindsDocument = gql`
    query GetRuntimeAvailabilityKinds {
  runtimeAvailabilityKinds
}
    `;

/**
 * __useGetRuntimeAvailabilityKindsQuery__
 *
 * To run a query within a Vue component, call `useGetRuntimeAvailabilityKindsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetRuntimeAvailabilityKindsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetRuntimeAvailabilityKindsQuery();
 */
export function useGetRuntimeAvailabilityKindsQuery(options: VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>(GetRuntimeAvailabilityKindsDocument, {}, options);
}
export function useGetRuntimeAvailabilityKindsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>(GetRuntimeAvailabilityKindsDocument, {}, options);
}
export type GetRuntimeAvailabilityKindsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetRuntimeAvailabilityKindsQuery, GetRuntimeAvailabilityKindsQueryVariables>;
export const GetRuntimeAvailabilityDocument = gql`
    query GetRuntimeAvailability($runtimeKind: String!) {
  runtimeAvailability(runtimeKind: $runtimeKind) {
    runtimeKind
    enabled
    reason
  }
}
    `;

/**
 * __useGetRuntimeAvailabilityQuery__
 *
 * To run a query within a Vue component, call `useGetRuntimeAvailabilityQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetRuntimeAvailabilityQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetRuntimeAvailabilityQuery({
 *   runtimeKind: // value for 'runtimeKind'
 * });
 */
export function useGetRuntimeAvailabilityQuery(variables: GetRuntimeAvailabilityQueryVariables | VueCompositionApi.Ref<GetRuntimeAvailabilityQueryVariables> | ReactiveFunction<GetRuntimeAvailabilityQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>(GetRuntimeAvailabilityDocument, variables, options);
}
export function useGetRuntimeAvailabilityLazyQuery(variables?: GetRuntimeAvailabilityQueryVariables | VueCompositionApi.Ref<GetRuntimeAvailabilityQueryVariables> | ReactiveFunction<GetRuntimeAvailabilityQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>(GetRuntimeAvailabilityDocument, variables, options);
}
export type GetRuntimeAvailabilityQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetRuntimeAvailabilityQuery, GetRuntimeAvailabilityQueryVariables>;
export const AgentSemanticMemoryFolderDocument = gql`
    query AgentSemanticMemoryFolder($agentDefinitionId: String!) {
  agentSemanticMemoryFolder(agentDefinitionId: $agentDefinitionId) {
    folderPath
    exists
    isEmpty
  }
}
    `;

/**
 * __useAgentSemanticMemoryFolderQuery__
 *
 * To run a query within a Vue component, call `useAgentSemanticMemoryFolderQuery` and pass it any options that fit your needs.
 * When your component renders, `useAgentSemanticMemoryFolderQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useAgentSemanticMemoryFolderQuery({
 *   agentDefinitionId: // value for 'agentDefinitionId'
 * });
 */
export function useAgentSemanticMemoryFolderQuery(variables: AgentSemanticMemoryFolderQueryVariables | VueCompositionApi.Ref<AgentSemanticMemoryFolderQueryVariables> | ReactiveFunction<AgentSemanticMemoryFolderQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>(AgentSemanticMemoryFolderDocument, variables, options);
}
export function useAgentSemanticMemoryFolderLazyQuery(variables?: AgentSemanticMemoryFolderQueryVariables | VueCompositionApi.Ref<AgentSemanticMemoryFolderQueryVariables> | ReactiveFunction<AgentSemanticMemoryFolderQueryVariables>, options: VueApolloComposable.UseQueryOptions<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>(AgentSemanticMemoryFolderDocument, variables, options);
}
export type AgentSemanticMemoryFolderQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<AgentSemanticMemoryFolderQuery, AgentSemanticMemoryFolderQueryVariables>;
export const GlobalSemanticMemoryFolderDocument = gql`
    query GlobalSemanticMemoryFolder {
  globalSemanticMemoryFolder {
    folderPath
    exists
    isEmpty
  }
}
    `;

/**
 * __useGlobalSemanticMemoryFolderQuery__
 *
 * To run a query within a Vue component, call `useGlobalSemanticMemoryFolderQuery` and pass it any options that fit your needs.
 * When your component renders, `useGlobalSemanticMemoryFolderQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGlobalSemanticMemoryFolderQuery();
 */
export function useGlobalSemanticMemoryFolderQuery(options: VueApolloComposable.UseQueryOptions<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>(GlobalSemanticMemoryFolderDocument, {}, options);
}
export function useGlobalSemanticMemoryFolderLazyQuery(options: VueApolloComposable.UseQueryOptions<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>(GlobalSemanticMemoryFolderDocument, {}, options);
}
export type GlobalSemanticMemoryFolderQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GlobalSemanticMemoryFolderQuery, GlobalSemanticMemoryFolderQueryVariables>;
export const GetServerSettingsDocument = gql`
    query GetServerSettings {
  getServerSettings {
    __typename
    key
    value
    description
    isEditable
    isDeletable
  }
  getEffectiveStreamingContentFlushIntervalMs
}
    `;

/**
 * __useGetServerSettingsQuery__
 *
 * To run a query within a Vue component, call `useGetServerSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetServerSettingsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetServerSettingsQuery();
 */
export function useGetServerSettingsQuery(options: VueApolloComposable.UseQueryOptions<GetServerSettingsQuery, GetServerSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetServerSettingsQuery, GetServerSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetServerSettingsQuery, GetServerSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetServerSettingsQuery, GetServerSettingsQueryVariables>(GetServerSettingsDocument, {}, options);
}
export function useGetServerSettingsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetServerSettingsQuery, GetServerSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetServerSettingsQuery, GetServerSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetServerSettingsQuery, GetServerSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetServerSettingsQuery, GetServerSettingsQueryVariables>(GetServerSettingsDocument, {}, options);
}
export type GetServerSettingsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetServerSettingsQuery, GetServerSettingsQueryVariables>;
export const ActiveSearchProviderDocument = gql`
    query ActiveSearchProvider {
  activeSearchProvider
}
    `;

/**
 * __useActiveSearchProviderQuery__
 *
 * To run a query within a Vue component, call `useActiveSearchProviderQuery` and pass it any options that fit your needs.
 * When your component renders, `useActiveSearchProviderQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useActiveSearchProviderQuery();
 */
export function useActiveSearchProviderQuery(options: VueApolloComposable.UseQueryOptions<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>(ActiveSearchProviderDocument, {}, options);
}
export function useActiveSearchProviderLazyQuery(options: VueApolloComposable.UseQueryOptions<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>(ActiveSearchProviderDocument, {}, options);
}
export type ActiveSearchProviderQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<ActiveSearchProviderQuery, ActiveSearchProviderQueryVariables>;
export const SwitchProposalDocument = gql`
    query SwitchProposal($root: RunRootInput!, $agentRunId: String!, $turnId: String!) {
  switchProposal(root: $root, agentRunId: $agentRunId, turnId: $turnId) {
    status
    askMsLeft
    proposal {
      runtimeKind
      llmModelIdentifier
      llmConfig
    }
    proposedBy
    reason
    revision
    routerFailure {
      code
      detail
    }
  }
}
    `;

/**
 * __useSwitchProposalQuery__
 *
 * To run a query within a Vue component, call `useSwitchProposalQuery` and pass it any options that fit your needs.
 * When your component renders, `useSwitchProposalQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useSwitchProposalQuery({
 *   root: // value for 'root'
 *   agentRunId: // value for 'agentRunId'
 *   turnId: // value for 'turnId'
 * });
 */
export function useSwitchProposalQuery(variables: SwitchProposalQueryVariables | VueCompositionApi.Ref<SwitchProposalQueryVariables> | ReactiveFunction<SwitchProposalQueryVariables>, options: VueApolloComposable.UseQueryOptions<SwitchProposalQuery, SwitchProposalQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<SwitchProposalQuery, SwitchProposalQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<SwitchProposalQuery, SwitchProposalQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<SwitchProposalQuery, SwitchProposalQueryVariables>(SwitchProposalDocument, variables, options);
}
export function useSwitchProposalLazyQuery(variables?: SwitchProposalQueryVariables | VueCompositionApi.Ref<SwitchProposalQueryVariables> | ReactiveFunction<SwitchProposalQueryVariables>, options: VueApolloComposable.UseQueryOptions<SwitchProposalQuery, SwitchProposalQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<SwitchProposalQuery, SwitchProposalQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<SwitchProposalQuery, SwitchProposalQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<SwitchProposalQuery, SwitchProposalQueryVariables>(SwitchProposalDocument, variables, options);
}
export type SwitchProposalQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<SwitchProposalQuery, SwitchProposalQueryVariables>;
export const GetTokenUsageAnalyticsDocument = gql`
    query GetTokenUsageAnalytics($input: TokenUsageAnalyticsInputGraphql!) {
  tokenUsageAnalytics(input: $input) {
    appliedRange {
      preset
      startTime
      endTimeExclusive
      granularity
    }
    comparisonRange {
      startTime
      endTimeExclusive
    }
    coverage {
      status
      coverageStart
    }
    comparisonCoverage {
      status
      coverageStart
    }
    appliedFilters {
      runtimeKind
      providerKey
      modelKey
    }
    selectedAggregate {
      ...TokenUsageCostSummaryAggregateFields
    }
    selectedCostQuality {
      kind
      currency
      missingPriceDimensions
    }
    comparisonAggregate {
      ...TokenUsageCostSummaryAggregateFields
    }
    comparisonCostQuality {
      kind
      currency
      missingPriceDimensions
    }
    activeDayCount
    trendBuckets {
      bucketStart
      bucketEndExclusive
      aggregate {
        ...TokenUsageCostSummaryAggregateFields
      }
      costQuality {
        kind
        currency
        missingPriceDimensions
      }
    }
    comparisonBuckets {
      bucketStart
      bucketEndExclusive
      aggregate {
        ...TokenUsageCostSummaryAggregateFields
      }
      costQuality {
        kind
        currency
        missingPriceDimensions
      }
    }
    breakdownRows {
      rowKey
      identityKey
      providerKey
      modelKey
      runtimeKind
      modelProvider
      providerName
      providerDisplayName
      modelIdentifier
      modelValue
      modelDisplayName
      aggregate {
        ...TokenUsageCostSummaryAggregateFields
      }
      costQuality {
        kind
        currency
        missingPriceDimensions
      }
    }
    filterOptions {
      runtimeKinds
      providers {
        key
        modelProvider
        providerName
        displayName
      }
      models {
        key
        modelIdentifier
        modelValue
        displayName
      }
    }
  }
}
    ${TokenUsageCostSummaryAggregateFieldsFragmentDoc}`;

/**
 * __useGetTokenUsageAnalyticsQuery__
 *
 * To run a query within a Vue component, call `useGetTokenUsageAnalyticsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTokenUsageAnalyticsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTokenUsageAnalyticsQuery({
 *   input: // value for 'input'
 * });
 */
export function useGetTokenUsageAnalyticsQuery(variables: GetTokenUsageAnalyticsQueryVariables | VueCompositionApi.Ref<GetTokenUsageAnalyticsQueryVariables> | ReactiveFunction<GetTokenUsageAnalyticsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>(GetTokenUsageAnalyticsDocument, variables, options);
}
export function useGetTokenUsageAnalyticsLazyQuery(variables?: GetTokenUsageAnalyticsQueryVariables | VueCompositionApi.Ref<GetTokenUsageAnalyticsQueryVariables> | ReactiveFunction<GetTokenUsageAnalyticsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>(GetTokenUsageAnalyticsDocument, variables, options);
}
export type GetTokenUsageAnalyticsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTokenUsageAnalyticsQuery, GetTokenUsageAnalyticsQueryVariables>;
export const GetAgentRunTokenUsageSummaryDocument = gql`
    query GetAgentRunTokenUsageSummary($runId: String!) {
  getAgentRunTokenUsageSummary(runId: $runId) {
    ...TokenUsageRunSummaryFields
  }
}
    ${TokenUsageRunSummaryFieldsFragmentDoc}`;

/**
 * __useGetAgentRunTokenUsageSummaryQuery__
 *
 * To run a query within a Vue component, call `useGetAgentRunTokenUsageSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentRunTokenUsageSummaryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentRunTokenUsageSummaryQuery({
 *   runId: // value for 'runId'
 * });
 */
export function useGetAgentRunTokenUsageSummaryQuery(variables: GetAgentRunTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetAgentRunTokenUsageSummaryQueryVariables> | ReactiveFunction<GetAgentRunTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>(GetAgentRunTokenUsageSummaryDocument, variables, options);
}
export function useGetAgentRunTokenUsageSummaryLazyQuery(variables?: GetAgentRunTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetAgentRunTokenUsageSummaryQueryVariables> | ReactiveFunction<GetAgentRunTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>(GetAgentRunTokenUsageSummaryDocument, variables, options);
}
export type GetAgentRunTokenUsageSummaryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentRunTokenUsageSummaryQuery, GetAgentRunTokenUsageSummaryQueryVariables>;
export const GetStandaloneRunTokenUsageSummaryDocument = gql`
    query GetStandaloneRunTokenUsageSummary($runId: String!) {
  getStandaloneRunTokenUsageSummary(runId: $runId) {
    ...TokenUsageRunSummaryFields
  }
}
    ${TokenUsageRunSummaryFieldsFragmentDoc}`;

/**
 * __useGetStandaloneRunTokenUsageSummaryQuery__
 *
 * To run a query within a Vue component, call `useGetStandaloneRunTokenUsageSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetStandaloneRunTokenUsageSummaryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetStandaloneRunTokenUsageSummaryQuery({
 *   runId: // value for 'runId'
 * });
 */
export function useGetStandaloneRunTokenUsageSummaryQuery(variables: GetStandaloneRunTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetStandaloneRunTokenUsageSummaryQueryVariables> | ReactiveFunction<GetStandaloneRunTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>(GetStandaloneRunTokenUsageSummaryDocument, variables, options);
}
export function useGetStandaloneRunTokenUsageSummaryLazyQuery(variables?: GetStandaloneRunTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetStandaloneRunTokenUsageSummaryQueryVariables> | ReactiveFunction<GetStandaloneRunTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>(GetStandaloneRunTokenUsageSummaryDocument, variables, options);
}
export type GetStandaloneRunTokenUsageSummaryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetStandaloneRunTokenUsageSummaryQuery, GetStandaloneRunTokenUsageSummaryQueryVariables>;
export const GetTeamRunTokenUsageSummaryDocument = gql`
    query GetTeamRunTokenUsageSummary($teamRunId: String!) {
  getTeamRunTokenUsageSummary(teamRunId: $teamRunId) {
    ...TokenUsageRunSummaryFields
  }
}
    ${TokenUsageRunSummaryFieldsFragmentDoc}`;

/**
 * __useGetTeamRunTokenUsageSummaryQuery__
 *
 * To run a query within a Vue component, call `useGetTeamRunTokenUsageSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTeamRunTokenUsageSummaryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTeamRunTokenUsageSummaryQuery({
 *   teamRunId: // value for 'teamRunId'
 * });
 */
export function useGetTeamRunTokenUsageSummaryQuery(variables: GetTeamRunTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetTeamRunTokenUsageSummaryQueryVariables> | ReactiveFunction<GetTeamRunTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>(GetTeamRunTokenUsageSummaryDocument, variables, options);
}
export function useGetTeamRunTokenUsageSummaryLazyQuery(variables?: GetTeamRunTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetTeamRunTokenUsageSummaryQueryVariables> | ReactiveFunction<GetTeamRunTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>(GetTeamRunTokenUsageSummaryDocument, variables, options);
}
export type GetTeamRunTokenUsageSummaryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTeamRunTokenUsageSummaryQuery, GetTeamRunTokenUsageSummaryQueryVariables>;
export const GetTeamMemberTokenUsageSummaryDocument = gql`
    query GetTeamMemberTokenUsageSummary($teamRunId: String!, $agentRunId: String!) {
  getTeamMemberTokenUsageSummary(teamRunId: $teamRunId, agentRunId: $agentRunId) {
    ...TokenUsageRunSummaryFields
  }
}
    ${TokenUsageRunSummaryFieldsFragmentDoc}`;

/**
 * __useGetTeamMemberTokenUsageSummaryQuery__
 *
 * To run a query within a Vue component, call `useGetTeamMemberTokenUsageSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTeamMemberTokenUsageSummaryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTeamMemberTokenUsageSummaryQuery({
 *   teamRunId: // value for 'teamRunId'
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function useGetTeamMemberTokenUsageSummaryQuery(variables: GetTeamMemberTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetTeamMemberTokenUsageSummaryQueryVariables> | ReactiveFunction<GetTeamMemberTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>(GetTeamMemberTokenUsageSummaryDocument, variables, options);
}
export function useGetTeamMemberTokenUsageSummaryLazyQuery(variables?: GetTeamMemberTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetTeamMemberTokenUsageSummaryQueryVariables> | ReactiveFunction<GetTeamMemberTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>(GetTeamMemberTokenUsageSummaryDocument, variables, options);
}
export type GetTeamMemberTokenUsageSummaryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTeamMemberTokenUsageSummaryQuery, GetTeamMemberTokenUsageSummaryQueryVariables>;
export const GetAgentOrgMemberTokenUsageSummaryDocument = gql`
    query GetAgentOrgMemberTokenUsageSummary($orgRunId: String!, $memberAddress: String!, $agentRunId: String!) {
  getAgentOrgMemberTokenUsageSummary(
    orgRunId: $orgRunId
    memberAddress: $memberAddress
    agentRunId: $agentRunId
  ) {
    ...TokenUsageRunSummaryFields
  }
}
    ${TokenUsageRunSummaryFieldsFragmentDoc}`;

/**
 * __useGetAgentOrgMemberTokenUsageSummaryQuery__
 *
 * To run a query within a Vue component, call `useGetAgentOrgMemberTokenUsageSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAgentOrgMemberTokenUsageSummaryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAgentOrgMemberTokenUsageSummaryQuery({
 *   orgRunId: // value for 'orgRunId'
 *   memberAddress: // value for 'memberAddress'
 *   agentRunId: // value for 'agentRunId'
 * });
 */
export function useGetAgentOrgMemberTokenUsageSummaryQuery(variables: GetAgentOrgMemberTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetAgentOrgMemberTokenUsageSummaryQueryVariables> | ReactiveFunction<GetAgentOrgMemberTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>(GetAgentOrgMemberTokenUsageSummaryDocument, variables, options);
}
export function useGetAgentOrgMemberTokenUsageSummaryLazyQuery(variables?: GetAgentOrgMemberTokenUsageSummaryQueryVariables | VueCompositionApi.Ref<GetAgentOrgMemberTokenUsageSummaryQueryVariables> | ReactiveFunction<GetAgentOrgMemberTokenUsageSummaryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>(GetAgentOrgMemberTokenUsageSummaryDocument, variables, options);
}
export type GetAgentOrgMemberTokenUsageSummaryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAgentOrgMemberTokenUsageSummaryQuery, GetAgentOrgMemberTokenUsageSummaryQueryVariables>;
export const GetTokenUsageTaskStatisticsInPeriodDocument = gql`
    query GetTokenUsageTaskStatisticsInPeriod($startTime: DateTime!, $endTime: DateTime!) {
  tokenUsageTaskStatisticsInPeriod(startTime: $startTime, endTime: $endTime) {
    rows {
      ...TokenUsageTaskStatisticsRowFields
      children {
        ...TokenUsageTaskStatisticsRowFields
        children {
          ...TokenUsageTaskStatisticsRowFields
          children {
            ...TokenUsageTaskStatisticsRowFields
            children {
              ...TokenUsageTaskStatisticsRowFields
              children {
                ...TokenUsageTaskStatisticsRowFields
              }
            }
          }
        }
      }
    }
  }
}
    ${TokenUsageTaskStatisticsRowFieldsFragmentDoc}`;

/**
 * __useGetTokenUsageTaskStatisticsInPeriodQuery__
 *
 * To run a query within a Vue component, call `useGetTokenUsageTaskStatisticsInPeriodQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTokenUsageTaskStatisticsInPeriodQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTokenUsageTaskStatisticsInPeriodQuery({
 *   startTime: // value for 'startTime'
 *   endTime: // value for 'endTime'
 * });
 */
export function useGetTokenUsageTaskStatisticsInPeriodQuery(variables: GetTokenUsageTaskStatisticsInPeriodQueryVariables | VueCompositionApi.Ref<GetTokenUsageTaskStatisticsInPeriodQueryVariables> | ReactiveFunction<GetTokenUsageTaskStatisticsInPeriodQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>(GetTokenUsageTaskStatisticsInPeriodDocument, variables, options);
}
export function useGetTokenUsageTaskStatisticsInPeriodLazyQuery(variables?: GetTokenUsageTaskStatisticsInPeriodQueryVariables | VueCompositionApi.Ref<GetTokenUsageTaskStatisticsInPeriodQueryVariables> | ReactiveFunction<GetTokenUsageTaskStatisticsInPeriodQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>(GetTokenUsageTaskStatisticsInPeriodDocument, variables, options);
}
export type GetTokenUsageTaskStatisticsInPeriodQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables>;
export const GetUsageStatisticsInPeriodDocument = gql`
    query GetUsageStatisticsInPeriod($startTime: DateTime!, $endTime: DateTime!) {
  usageStatisticsInPeriod(startTime: $startTime, endTime: $endTime) {
    runtimeKind
    llmModel
    modelDisplayName
    inputTokens
    cacheReadInputTokens
    cacheCreationInputTokens
    cacheReadInputTokenRate
    cacheState
    outputTokens
    thinkingTokens
    inputCost
    outputCost
    thinkingCost
    totalCost
    currency
    apiCostStatus
    aggregate {
      ...TokenUsageCostSummaryAggregateFields
    }
  }
}
    ${TokenUsageCostSummaryAggregateFieldsFragmentDoc}`;

/**
 * __useGetUsageStatisticsInPeriodQuery__
 *
 * To run a query within a Vue component, call `useGetUsageStatisticsInPeriodQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetUsageStatisticsInPeriodQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetUsageStatisticsInPeriodQuery({
 *   startTime: // value for 'startTime'
 *   endTime: // value for 'endTime'
 * });
 */
export function useGetUsageStatisticsInPeriodQuery(variables: GetUsageStatisticsInPeriodQueryVariables | VueCompositionApi.Ref<GetUsageStatisticsInPeriodQueryVariables> | ReactiveFunction<GetUsageStatisticsInPeriodQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>(GetUsageStatisticsInPeriodDocument, variables, options);
}
export function useGetUsageStatisticsInPeriodLazyQuery(variables?: GetUsageStatisticsInPeriodQueryVariables | VueCompositionApi.Ref<GetUsageStatisticsInPeriodQueryVariables> | ReactiveFunction<GetUsageStatisticsInPeriodQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>(GetUsageStatisticsInPeriodDocument, variables, options);
}
export type GetUsageStatisticsInPeriodQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetUsageStatisticsInPeriodQuery, GetUsageStatisticsInPeriodQueryVariables>;
export const GetToolsDocument = gql`
    query GetTools($origin: ToolOriginEnum, $sourceServerId: String) {
  tools(origin: $origin, sourceServerId: $sourceServerId) {
    __typename
    name
    description
    origin
    category
    argumentSchema {
      __typename
      parameters {
        __typename
        name
        paramType
        description
        required
        defaultValue
        enumValues
        jsonSchema
      }
    }
  }
}
    `;

/**
 * __useGetToolsQuery__
 *
 * To run a query within a Vue component, call `useGetToolsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetToolsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetToolsQuery({
 *   origin: // value for 'origin'
 *   sourceServerId: // value for 'sourceServerId'
 * });
 */
export function useGetToolsQuery(variables: GetToolsQueryVariables | VueCompositionApi.Ref<GetToolsQueryVariables> | ReactiveFunction<GetToolsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetToolsQuery, GetToolsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetToolsQuery, GetToolsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetToolsQuery, GetToolsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetToolsQuery, GetToolsQueryVariables>(GetToolsDocument, variables, options);
}
export function useGetToolsLazyQuery(variables: GetToolsQueryVariables | VueCompositionApi.Ref<GetToolsQueryVariables> | ReactiveFunction<GetToolsQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetToolsQuery, GetToolsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetToolsQuery, GetToolsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetToolsQuery, GetToolsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetToolsQuery, GetToolsQueryVariables>(GetToolsDocument, variables, options);
}
export type GetToolsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetToolsQuery, GetToolsQueryVariables>;
export const GetToolsGroupedByCategoryDocument = gql`
    query GetToolsGroupedByCategory($origin: ToolOriginEnum!) {
  toolsGroupedByCategory(origin: $origin) {
    __typename
    categoryName
    tools {
      __typename
      name
      description
      origin
      category
      argumentSchema {
        __typename
        parameters {
          __typename
          name
          paramType
          description
          required
          defaultValue
          enumValues
          jsonSchema
        }
      }
    }
  }
}
    `;

/**
 * __useGetToolsGroupedByCategoryQuery__
 *
 * To run a query within a Vue component, call `useGetToolsGroupedByCategoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetToolsGroupedByCategoryQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetToolsGroupedByCategoryQuery({
 *   origin: // value for 'origin'
 * });
 */
export function useGetToolsGroupedByCategoryQuery(variables: GetToolsGroupedByCategoryQueryVariables | VueCompositionApi.Ref<GetToolsGroupedByCategoryQueryVariables> | ReactiveFunction<GetToolsGroupedByCategoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>(GetToolsGroupedByCategoryDocument, variables, options);
}
export function useGetToolsGroupedByCategoryLazyQuery(variables?: GetToolsGroupedByCategoryQueryVariables | VueCompositionApi.Ref<GetToolsGroupedByCategoryQueryVariables> | ReactiveFunction<GetToolsGroupedByCategoryQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>(GetToolsGroupedByCategoryDocument, variables, options);
}
export type GetToolsGroupedByCategoryQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetToolsGroupedByCategoryQuery, GetToolsGroupedByCategoryQueryVariables>;
export const GetAllWorkspacesDocument = gql`
    query GetAllWorkspaces {
  workspaces {
    __typename
    workspaceId
    name
    displayName
    config
    workspaceRootPath
    absolutePath
    kind
    isTemp
  }
}
    `;

/**
 * __useGetAllWorkspacesQuery__
 *
 * To run a query within a Vue component, call `useGetAllWorkspacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAllWorkspacesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAllWorkspacesQuery();
 */
export function useGetAllWorkspacesQuery(options: VueApolloComposable.UseQueryOptions<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>(GetAllWorkspacesDocument, {}, options);
}
export function useGetAllWorkspacesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>(GetAllWorkspacesDocument, {}, options);
}
export type GetAllWorkspacesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAllWorkspacesQuery, GetAllWorkspacesQueryVariables>;
export const GetWorkspaceMetadataDocument = gql`
    query GetWorkspaceMetadata($rootPath: String!) {
  workspaceMetadata(rootPath: $rootPath) {
    __typename
    workspaceId
    workspaceRootPath
    displayName
    kind
  }
}
    `;

/**
 * __useGetWorkspaceMetadataQuery__
 *
 * To run a query within a Vue component, call `useGetWorkspaceMetadataQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkspaceMetadataQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetWorkspaceMetadataQuery({
 *   rootPath: // value for 'rootPath'
 * });
 */
export function useGetWorkspaceMetadataQuery(variables: GetWorkspaceMetadataQueryVariables | VueCompositionApi.Ref<GetWorkspaceMetadataQueryVariables> | ReactiveFunction<GetWorkspaceMetadataQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>(GetWorkspaceMetadataDocument, variables, options);
}
export function useGetWorkspaceMetadataLazyQuery(variables?: GetWorkspaceMetadataQueryVariables | VueCompositionApi.Ref<GetWorkspaceMetadataQueryVariables> | ReactiveFunction<GetWorkspaceMetadataQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>(GetWorkspaceMetadataDocument, variables, options);
}
export type GetWorkspaceMetadataQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetWorkspaceMetadataQuery, GetWorkspaceMetadataQueryVariables>;
export const GetSkillSourcesDocument = gql`
    query GetSkillSources {
  skillSources {
    ...SkillSourceFields
  }
  skillSourceRegistryError
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useGetSkillSourcesQuery__
 *
 * To run a query within a Vue component, call `useGetSkillSourcesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillSourcesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSkillSourcesQuery();
 */
export function useGetSkillSourcesQuery(options: VueApolloComposable.UseQueryOptions<GetSkillSourcesQuery, GetSkillSourcesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>(GetSkillSourcesDocument, {}, options);
}
export function useGetSkillSourcesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetSkillSourcesQuery, GetSkillSourcesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>(GetSkillSourcesDocument, {}, options);
}
export type GetSkillSourcesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSkillSourcesQuery, GetSkillSourcesQueryVariables>;
export const AddSkillSourceDocument = gql`
    mutation AddSkillSource($path: String!) {
  addSkillSource(path: $path) {
    ...SkillSourceFields
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useAddSkillSourceMutation__
 *
 * To run a mutation, you first call `useAddSkillSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useAddSkillSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useAddSkillSourceMutation({
 *   variables: {
 *     path: // value for 'path'
 *   },
 * });
 */
export function useAddSkillSourceMutation(options: VueApolloComposable.UseMutationOptions<AddSkillSourceMutation, AddSkillSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<AddSkillSourceMutation, AddSkillSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<AddSkillSourceMutation, AddSkillSourceMutationVariables>(AddSkillSourceDocument, options);
}
export type AddSkillSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<AddSkillSourceMutation, AddSkillSourceMutationVariables>;
export const RemoveSkillSourceDocument = gql`
    mutation RemoveSkillSource($path: String!) {
  removeSkillSource(path: $path) {
    ...SkillSourceFields
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useRemoveSkillSourceMutation__
 *
 * To run a mutation, you first call `useRemoveSkillSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveSkillSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveSkillSourceMutation({
 *   variables: {
 *     path: // value for 'path'
 *   },
 * });
 */
export function useRemoveSkillSourceMutation(options: VueApolloComposable.UseMutationOptions<RemoveSkillSourceMutation, RemoveSkillSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveSkillSourceMutation, RemoveSkillSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveSkillSourceMutation, RemoveSkillSourceMutationVariables>(RemoveSkillSourceDocument, options);
}
export type RemoveSkillSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveSkillSourceMutation, RemoveSkillSourceMutationVariables>;
export const ReloadSkillCatalogDocument = gql`
    mutation ReloadSkillCatalog {
  reloadSkillCatalog {
    skills {
      name
      description
      content
      rootPath
      fileCount
      isReadonly
      isDisabled
    }
    skillSources {
      ...SkillSourceFields
    }
    skillSourceRegistryError
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useReloadSkillCatalogMutation__
 *
 * To run a mutation, you first call `useReloadSkillCatalogMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useReloadSkillCatalogMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useReloadSkillCatalogMutation();
 */
export function useReloadSkillCatalogMutation(options: VueApolloComposable.UseMutationOptions<ReloadSkillCatalogMutation, ReloadSkillCatalogMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ReloadSkillCatalogMutation, ReloadSkillCatalogMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ReloadSkillCatalogMutation, ReloadSkillCatalogMutationVariables>(ReloadSkillCatalogDocument, options);
}
export type ReloadSkillCatalogMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ReloadSkillCatalogMutation, ReloadSkillCatalogMutationVariables>;
export const ImportGitHubSkillSourceDocument = gql`
    mutation ImportGitHubSkillSource($repositoryUrl: String!) {
  importGitHubSkillSource(repositoryUrl: $repositoryUrl) {
    sources {
      ...SkillSourceFields
    }
    warnings
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useImportGitHubSkillSourceMutation__
 *
 * To run a mutation, you first call `useImportGitHubSkillSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useImportGitHubSkillSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useImportGitHubSkillSourceMutation({
 *   variables: {
 *     repositoryUrl: // value for 'repositoryUrl'
 *   },
 * });
 */
export function useImportGitHubSkillSourceMutation(options: VueApolloComposable.UseMutationOptions<ImportGitHubSkillSourceMutation, ImportGitHubSkillSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ImportGitHubSkillSourceMutation, ImportGitHubSkillSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ImportGitHubSkillSourceMutation, ImportGitHubSkillSourceMutationVariables>(ImportGitHubSkillSourceDocument, options);
}
export type ImportGitHubSkillSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ImportGitHubSkillSourceMutation, ImportGitHubSkillSourceMutationVariables>;
export const CheckGitHubSkillSourceUpdatesDocument = gql`
    mutation CheckGitHubSkillSourceUpdates($sourceIds: [String!]) {
  checkGitHubSkillSourceUpdates(sourceIds: $sourceIds) {
    sources {
      ...SkillSourceFields
    }
    warnings
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useCheckGitHubSkillSourceUpdatesMutation__
 *
 * To run a mutation, you first call `useCheckGitHubSkillSourceUpdatesMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCheckGitHubSkillSourceUpdatesMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCheckGitHubSkillSourceUpdatesMutation({
 *   variables: {
 *     sourceIds: // value for 'sourceIds'
 *   },
 * });
 */
export function useCheckGitHubSkillSourceUpdatesMutation(options: VueApolloComposable.UseMutationOptions<CheckGitHubSkillSourceUpdatesMutation, CheckGitHubSkillSourceUpdatesMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CheckGitHubSkillSourceUpdatesMutation, CheckGitHubSkillSourceUpdatesMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CheckGitHubSkillSourceUpdatesMutation, CheckGitHubSkillSourceUpdatesMutationVariables>(CheckGitHubSkillSourceUpdatesDocument, options);
}
export type CheckGitHubSkillSourceUpdatesMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CheckGitHubSkillSourceUpdatesMutation, CheckGitHubSkillSourceUpdatesMutationVariables>;
export const UpdateGitHubSkillSourceDocument = gql`
    mutation UpdateGitHubSkillSource($sourceId: String!) {
  updateGitHubSkillSource(sourceId: $sourceId) {
    sources {
      ...SkillSourceFields
    }
    warnings
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useUpdateGitHubSkillSourceMutation__
 *
 * To run a mutation, you first call `useUpdateGitHubSkillSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateGitHubSkillSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateGitHubSkillSourceMutation({
 *   variables: {
 *     sourceId: // value for 'sourceId'
 *   },
 * });
 */
export function useUpdateGitHubSkillSourceMutation(options: VueApolloComposable.UseMutationOptions<UpdateGitHubSkillSourceMutation, UpdateGitHubSkillSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateGitHubSkillSourceMutation, UpdateGitHubSkillSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateGitHubSkillSourceMutation, UpdateGitHubSkillSourceMutationVariables>(UpdateGitHubSkillSourceDocument, options);
}
export type UpdateGitHubSkillSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateGitHubSkillSourceMutation, UpdateGitHubSkillSourceMutationVariables>;
export const RemoveGitHubSkillSourceDocument = gql`
    mutation RemoveGitHubSkillSource($sourceId: String!) {
  removeGitHubSkillSource(sourceId: $sourceId) {
    sources {
      ...SkillSourceFields
    }
    warnings
  }
}
    ${SkillSourceFieldsFragmentDoc}`;

/**
 * __useRemoveGitHubSkillSourceMutation__
 *
 * To run a mutation, you first call `useRemoveGitHubSkillSourceMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRemoveGitHubSkillSourceMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRemoveGitHubSkillSourceMutation({
 *   variables: {
 *     sourceId: // value for 'sourceId'
 *   },
 * });
 */
export function useRemoveGitHubSkillSourceMutation(options: VueApolloComposable.UseMutationOptions<RemoveGitHubSkillSourceMutation, RemoveGitHubSkillSourceMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RemoveGitHubSkillSourceMutation, RemoveGitHubSkillSourceMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RemoveGitHubSkillSourceMutation, RemoveGitHubSkillSourceMutationVariables>(RemoveGitHubSkillSourceDocument, options);
}
export type RemoveGitHubSkillSourceMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RemoveGitHubSkillSourceMutation, RemoveGitHubSkillSourceMutationVariables>;
export const GetSkillsDocument = gql`
    query GetSkills {
  skills {
    name
    description
    content
    rootPath
    fileCount
    isReadonly
    isDisabled
    integrationId
  }
}
    `;

/**
 * __useGetSkillsQuery__
 *
 * To run a query within a Vue component, call `useGetSkillsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSkillsQuery();
 */
export function useGetSkillsQuery(options: VueApolloComposable.UseQueryOptions<GetSkillsQuery, GetSkillsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillsQuery, GetSkillsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillsQuery, GetSkillsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSkillsQuery, GetSkillsQueryVariables>(GetSkillsDocument, {}, options);
}
export function useGetSkillsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetSkillsQuery, GetSkillsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillsQuery, GetSkillsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillsQuery, GetSkillsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSkillsQuery, GetSkillsQueryVariables>(GetSkillsDocument, {}, options);
}
export type GetSkillsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSkillsQuery, GetSkillsQueryVariables>;
export const GetSkillDocument = gql`
    query GetSkill($name: String!) {
  skill(name: $name) {
    name
    description
    content
    rootPath
    fileCount
    isReadonly
    isDisabled
    integrationId
  }
}
    `;

/**
 * __useGetSkillQuery__
 *
 * To run a query within a Vue component, call `useGetSkillQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSkillQuery({
 *   name: // value for 'name'
 * });
 */
export function useGetSkillQuery(variables: GetSkillQueryVariables | VueCompositionApi.Ref<GetSkillQueryVariables> | ReactiveFunction<GetSkillQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetSkillQuery, GetSkillQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillQuery, GetSkillQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillQuery, GetSkillQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSkillQuery, GetSkillQueryVariables>(GetSkillDocument, variables, options);
}
export function useGetSkillLazyQuery(variables?: GetSkillQueryVariables | VueCompositionApi.Ref<GetSkillQueryVariables> | ReactiveFunction<GetSkillQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetSkillQuery, GetSkillQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillQuery, GetSkillQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillQuery, GetSkillQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSkillQuery, GetSkillQueryVariables>(GetSkillDocument, variables, options);
}
export type GetSkillQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSkillQuery, GetSkillQueryVariables>;
export const GetSkillFileTreeDocument = gql`
    query GetSkillFileTree($name: String!) {
  skillFileTree(name: $name)
}
    `;

/**
 * __useGetSkillFileTreeQuery__
 *
 * To run a query within a Vue component, call `useGetSkillFileTreeQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillFileTreeQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSkillFileTreeQuery({
 *   name: // value for 'name'
 * });
 */
export function useGetSkillFileTreeQuery(variables: GetSkillFileTreeQueryVariables | VueCompositionApi.Ref<GetSkillFileTreeQueryVariables> | ReactiveFunction<GetSkillFileTreeQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>(GetSkillFileTreeDocument, variables, options);
}
export function useGetSkillFileTreeLazyQuery(variables?: GetSkillFileTreeQueryVariables | VueCompositionApi.Ref<GetSkillFileTreeQueryVariables> | ReactiveFunction<GetSkillFileTreeQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>(GetSkillFileTreeDocument, variables, options);
}
export type GetSkillFileTreeQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSkillFileTreeQuery, GetSkillFileTreeQueryVariables>;
export const GetSkillFileContentDocument = gql`
    query GetSkillFileContent($skillName: String!, $path: String!) {
  skillFileContent(skillName: $skillName, path: $path)
}
    `;

/**
 * __useGetSkillFileContentQuery__
 *
 * To run a query within a Vue component, call `useGetSkillFileContentQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillFileContentQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSkillFileContentQuery({
 *   skillName: // value for 'skillName'
 *   path: // value for 'path'
 * });
 */
export function useGetSkillFileContentQuery(variables: GetSkillFileContentQueryVariables | VueCompositionApi.Ref<GetSkillFileContentQueryVariables> | ReactiveFunction<GetSkillFileContentQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetSkillFileContentQuery, GetSkillFileContentQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>(GetSkillFileContentDocument, variables, options);
}
export function useGetSkillFileContentLazyQuery(variables?: GetSkillFileContentQueryVariables | VueCompositionApi.Ref<GetSkillFileContentQueryVariables> | ReactiveFunction<GetSkillFileContentQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetSkillFileContentQuery, GetSkillFileContentQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>(GetSkillFileContentDocument, variables, options);
}
export type GetSkillFileContentQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSkillFileContentQuery, GetSkillFileContentQueryVariables>;
export const CreateSkillDocument = gql`
    mutation CreateSkill($input: CreateSkillInput!) {
  createSkill(input: $input) {
    name
    description
    content
    rootPath
    fileCount
  }
}
    `;

/**
 * __useCreateSkillMutation__
 *
 * To run a mutation, you first call `useCreateSkillMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateSkillMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateSkillMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateSkillMutation(options: VueApolloComposable.UseMutationOptions<CreateSkillMutation, CreateSkillMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateSkillMutation, CreateSkillMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateSkillMutation, CreateSkillMutationVariables>(CreateSkillDocument, options);
}
export type CreateSkillMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateSkillMutation, CreateSkillMutationVariables>;
export const UpdateSkillDocument = gql`
    mutation UpdateSkill($input: UpdateSkillInput!) {
  updateSkill(input: $input) {
    name
    description
    content
    rootPath
    fileCount
  }
}
    `;

/**
 * __useUpdateSkillMutation__
 *
 * To run a mutation, you first call `useUpdateSkillMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateSkillMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateSkillMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateSkillMutation(options: VueApolloComposable.UseMutationOptions<UpdateSkillMutation, UpdateSkillMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateSkillMutation, UpdateSkillMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateSkillMutation, UpdateSkillMutationVariables>(UpdateSkillDocument, options);
}
export type UpdateSkillMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateSkillMutation, UpdateSkillMutationVariables>;
export const DeleteSkillDocument = gql`
    mutation DeleteSkill($name: String!) {
  deleteSkill(name: $name) {
    success
    message
  }
}
    `;

/**
 * __useDeleteSkillMutation__
 *
 * To run a mutation, you first call `useDeleteSkillMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSkillMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteSkillMutation({
 *   variables: {
 *     name: // value for 'name'
 *   },
 * });
 */
export function useDeleteSkillMutation(options: VueApolloComposable.UseMutationOptions<DeleteSkillMutation, DeleteSkillMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteSkillMutation, DeleteSkillMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteSkillMutation, DeleteSkillMutationVariables>(DeleteSkillDocument, options);
}
export type DeleteSkillMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteSkillMutation, DeleteSkillMutationVariables>;
export const UploadSkillFileDocument = gql`
    mutation UploadSkillFile($skillName: String!, $path: String!, $content: String!) {
  uploadSkillFile(skillName: $skillName, path: $path, content: $content)
}
    `;

/**
 * __useUploadSkillFileMutation__
 *
 * To run a mutation, you first call `useUploadSkillFileMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUploadSkillFileMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUploadSkillFileMutation({
 *   variables: {
 *     skillName: // value for 'skillName'
 *     path: // value for 'path'
 *     content: // value for 'content'
 *   },
 * });
 */
export function useUploadSkillFileMutation(options: VueApolloComposable.UseMutationOptions<UploadSkillFileMutation, UploadSkillFileMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UploadSkillFileMutation, UploadSkillFileMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UploadSkillFileMutation, UploadSkillFileMutationVariables>(UploadSkillFileDocument, options);
}
export type UploadSkillFileMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UploadSkillFileMutation, UploadSkillFileMutationVariables>;
export const DeleteSkillFileDocument = gql`
    mutation DeleteSkillFile($skillName: String!, $path: String!) {
  deleteSkillFile(skillName: $skillName, path: $path)
}
    `;

/**
 * __useDeleteSkillFileMutation__
 *
 * To run a mutation, you first call `useDeleteSkillFileMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSkillFileMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteSkillFileMutation({
 *   variables: {
 *     skillName: // value for 'skillName'
 *     path: // value for 'path'
 *   },
 * });
 */
export function useDeleteSkillFileMutation(options: VueApolloComposable.UseMutationOptions<DeleteSkillFileMutation, DeleteSkillFileMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteSkillFileMutation, DeleteSkillFileMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteSkillFileMutation, DeleteSkillFileMutationVariables>(DeleteSkillFileDocument, options);
}
export type DeleteSkillFileMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteSkillFileMutation, DeleteSkillFileMutationVariables>;
export const DisableSkillDocument = gql`
    mutation DisableSkill($name: String!) {
  disableSkill(name: $name) {
    name
    isDisabled
  }
}
    `;

/**
 * __useDisableSkillMutation__
 *
 * To run a mutation, you first call `useDisableSkillMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDisableSkillMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDisableSkillMutation({
 *   variables: {
 *     name: // value for 'name'
 *   },
 * });
 */
export function useDisableSkillMutation(options: VueApolloComposable.UseMutationOptions<DisableSkillMutation, DisableSkillMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DisableSkillMutation, DisableSkillMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DisableSkillMutation, DisableSkillMutationVariables>(DisableSkillDocument, options);
}
export type DisableSkillMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DisableSkillMutation, DisableSkillMutationVariables>;
export const EnableSkillDocument = gql`
    mutation EnableSkill($name: String!) {
  enableSkill(name: $name) {
    name
    isDisabled
  }
}
    `;

/**
 * __useEnableSkillMutation__
 *
 * To run a mutation, you first call `useEnableSkillMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useEnableSkillMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useEnableSkillMutation({
 *   variables: {
 *     name: // value for 'name'
 *   },
 * });
 */
export function useEnableSkillMutation(options: VueApolloComposable.UseMutationOptions<EnableSkillMutation, EnableSkillMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<EnableSkillMutation, EnableSkillMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<EnableSkillMutation, EnableSkillMutationVariables>(EnableSkillDocument, options);
}
export type EnableSkillMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<EnableSkillMutation, EnableSkillMutationVariables>;
export const GetSkillNameIssuesDocument = gql`
    query GetSkillNameIssues {
  skillNameIssues {
    name
    usedPath
    ignoredPaths
    kind
  }
}
    `;

/**
 * __useGetSkillNameIssuesQuery__
 *
 * To run a query within a Vue component, call `useGetSkillNameIssuesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillNameIssuesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSkillNameIssuesQuery();
 */
export function useGetSkillNameIssuesQuery(options: VueApolloComposable.UseQueryOptions<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>(GetSkillNameIssuesDocument, {}, options);
}
export function useGetSkillNameIssuesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>(GetSkillNameIssuesDocument, {}, options);
}
export type GetSkillNameIssuesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSkillNameIssuesQuery, GetSkillNameIssuesQueryVariables>;
export const GetUpdateNotificationsDocument = gql`
    query GetUpdateNotifications {
  updateNotifications {
    ...UpdateNotificationFields
  }
}
    ${UpdateNotificationFieldsFragmentDoc}`;

/**
 * __useGetUpdateNotificationsQuery__
 *
 * To run a query within a Vue component, call `useGetUpdateNotificationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetUpdateNotificationsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetUpdateNotificationsQuery();
 */
export function useGetUpdateNotificationsQuery(options: VueApolloComposable.UseQueryOptions<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>(GetUpdateNotificationsDocument, {}, options);
}
export function useGetUpdateNotificationsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>(GetUpdateNotificationsDocument, {}, options);
}
export type GetUpdateNotificationsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetUpdateNotificationsQuery, GetUpdateNotificationsQueryVariables>;
export const MarkUpdateNotificationsReadDocument = gql`
    mutation MarkUpdateNotificationsRead {
  markUpdateNotificationsRead {
    ...UpdateNotificationFields
  }
}
    ${UpdateNotificationFieldsFragmentDoc}`;

/**
 * __useMarkUpdateNotificationsReadMutation__
 *
 * To run a mutation, you first call `useMarkUpdateNotificationsReadMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useMarkUpdateNotificationsReadMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useMarkUpdateNotificationsReadMutation();
 */
export function useMarkUpdateNotificationsReadMutation(options: VueApolloComposable.UseMutationOptions<MarkUpdateNotificationsReadMutation, MarkUpdateNotificationsReadMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<MarkUpdateNotificationsReadMutation, MarkUpdateNotificationsReadMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<MarkUpdateNotificationsReadMutation, MarkUpdateNotificationsReadMutationVariables>(MarkUpdateNotificationsReadDocument, options);
}
export type MarkUpdateNotificationsReadMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<MarkUpdateNotificationsReadMutation, MarkUpdateNotificationsReadMutationVariables>;
export const ClearUpdateNotificationDocument = gql`
    mutation ClearUpdateNotification($kind: UpdateNotificationKind!, $sourceId: String!) {
  clearUpdateNotification(kind: $kind, sourceId: $sourceId) {
    ...UpdateNotificationFields
  }
}
    ${UpdateNotificationFieldsFragmentDoc}`;

/**
 * __useClearUpdateNotificationMutation__
 *
 * To run a mutation, you first call `useClearUpdateNotificationMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useClearUpdateNotificationMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useClearUpdateNotificationMutation({
 *   variables: {
 *     kind: // value for 'kind'
 *     sourceId: // value for 'sourceId'
 *   },
 * });
 */
export function useClearUpdateNotificationMutation(options: VueApolloComposable.UseMutationOptions<ClearUpdateNotificationMutation, ClearUpdateNotificationMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ClearUpdateNotificationMutation, ClearUpdateNotificationMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ClearUpdateNotificationMutation, ClearUpdateNotificationMutationVariables>(ClearUpdateNotificationDocument, options);
}
export type ClearUpdateNotificationMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ClearUpdateNotificationMutation, ClearUpdateNotificationMutationVariables>;
export const GetUpdateChecksCapabilityDocument = gql`
    query GetUpdateChecksCapability {
  updateChecksCapability {
    enabled
    settingKey
    source
  }
}
    `;

/**
 * __useGetUpdateChecksCapabilityQuery__
 *
 * To run a query within a Vue component, call `useGetUpdateChecksCapabilityQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetUpdateChecksCapabilityQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetUpdateChecksCapabilityQuery();
 */
export function useGetUpdateChecksCapabilityQuery(options: VueApolloComposable.UseQueryOptions<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>(GetUpdateChecksCapabilityDocument, {}, options);
}
export function useGetUpdateChecksCapabilityLazyQuery(options: VueApolloComposable.UseQueryOptions<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>(GetUpdateChecksCapabilityDocument, {}, options);
}
export type GetUpdateChecksCapabilityQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetUpdateChecksCapabilityQuery, GetUpdateChecksCapabilityQueryVariables>;
export const SetUpdateChecksEnabledDocument = gql`
    mutation SetUpdateChecksEnabled($enabled: Boolean!) {
  setUpdateChecksEnabled(enabled: $enabled) {
    enabled
    settingKey
    source
  }
}
    `;

/**
 * __useSetUpdateChecksEnabledMutation__
 *
 * To run a mutation, you first call `useSetUpdateChecksEnabledMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetUpdateChecksEnabledMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetUpdateChecksEnabledMutation({
 *   variables: {
 *     enabled: // value for 'enabled'
 *   },
 * });
 */
export function useSetUpdateChecksEnabledMutation(options: VueApolloComposable.UseMutationOptions<SetUpdateChecksEnabledMutation, SetUpdateChecksEnabledMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetUpdateChecksEnabledMutation, SetUpdateChecksEnabledMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetUpdateChecksEnabledMutation, SetUpdateChecksEnabledMutationVariables>(SetUpdateChecksEnabledDocument, options);
}
export type SetUpdateChecksEnabledMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetUpdateChecksEnabledMutation, SetUpdateChecksEnabledMutationVariables>;
export const GetUpdateAutomationSettingsDocument = gql`
    query GetUpdateAutomationSettings {
  updateAutomationSettings {
    ...UpdateAutomationSettingsFields
  }
  agentRuntimeInstallMode
}
    ${UpdateAutomationSettingsFieldsFragmentDoc}`;

/**
 * __useGetUpdateAutomationSettingsQuery__
 *
 * To run a query within a Vue component, call `useGetUpdateAutomationSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetUpdateAutomationSettingsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetUpdateAutomationSettingsQuery();
 */
export function useGetUpdateAutomationSettingsQuery(options: VueApolloComposable.UseQueryOptions<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>(GetUpdateAutomationSettingsDocument, {}, options);
}
export function useGetUpdateAutomationSettingsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>(GetUpdateAutomationSettingsDocument, {}, options);
}
export type GetUpdateAutomationSettingsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetUpdateAutomationSettingsQuery, GetUpdateAutomationSettingsQueryVariables>;
export const SetUpdateCheckIntervalDocument = gql`
    mutation SetUpdateCheckInterval($kind: UpdateNotificationKind!, $minutes: Int!) {
  setUpdateCheckInterval(kind: $kind, minutes: $minutes) {
    ...UpdateAutomationSettingsFields
  }
}
    ${UpdateAutomationSettingsFieldsFragmentDoc}`;

/**
 * __useSetUpdateCheckIntervalMutation__
 *
 * To run a mutation, you first call `useSetUpdateCheckIntervalMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetUpdateCheckIntervalMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetUpdateCheckIntervalMutation({
 *   variables: {
 *     kind: // value for 'kind'
 *     minutes: // value for 'minutes'
 *   },
 * });
 */
export function useSetUpdateCheckIntervalMutation(options: VueApolloComposable.UseMutationOptions<SetUpdateCheckIntervalMutation, SetUpdateCheckIntervalMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetUpdateCheckIntervalMutation, SetUpdateCheckIntervalMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetUpdateCheckIntervalMutation, SetUpdateCheckIntervalMutationVariables>(SetUpdateCheckIntervalDocument, options);
}
export type SetUpdateCheckIntervalMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetUpdateCheckIntervalMutation, SetUpdateCheckIntervalMutationVariables>;
export const SetAutomaticUpdatesDocument = gql`
    mutation SetAutomaticUpdates($kind: UpdateNotificationKind!, $enabled: Boolean!) {
  setAutomaticUpdates(kind: $kind, enabled: $enabled) {
    ...UpdateAutomationSettingsFields
  }
}
    ${UpdateAutomationSettingsFieldsFragmentDoc}`;

/**
 * __useSetAutomaticUpdatesMutation__
 *
 * To run a mutation, you first call `useSetAutomaticUpdatesMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useSetAutomaticUpdatesMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useSetAutomaticUpdatesMutation({
 *   variables: {
 *     kind: // value for 'kind'
 *     enabled: // value for 'enabled'
 *   },
 * });
 */
export function useSetAutomaticUpdatesMutation(options: VueApolloComposable.UseMutationOptions<SetAutomaticUpdatesMutation, SetAutomaticUpdatesMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<SetAutomaticUpdatesMutation, SetAutomaticUpdatesMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<SetAutomaticUpdatesMutation, SetAutomaticUpdatesMutationVariables>(SetAutomaticUpdatesDocument, options);
}
export type SetAutomaticUpdatesMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<SetAutomaticUpdatesMutation, SetAutomaticUpdatesMutationVariables>;