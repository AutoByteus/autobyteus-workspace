export type LocalizationMigrationScope = {
  scopeId:
    | 'M-001'
    | 'M-002'
    | 'M-003'
    | 'M-004'
    | 'M-005'
    | 'M-006'
    | 'M-007'
    | 'M-008'
    | 'M-009'
    | 'M-010'
    | 'M-011'
    | 'M-012'
    | 'M-013'
    | 'M-014'
    | 'M-015'
    | 'M-016'
    | 'M-017';
  status: 'closed';
  description: string;
  include: string[];
  strictVueLiterals?: boolean;
};

export const localizationMigrationScopes: LocalizationMigrationScope[] = [
  {
    scopeId: 'M-001',
    status: 'closed',
    description: 'app root, landing shell, navigation, and layouts',
    include: ['app.vue', 'pages/index.vue', 'layouts/', 'components/app/', 'components/layout/', 'components/AppLeftPanel.vue', 'components/notifications/'],
  },
  {
    scopeId: 'M-002',
    status: 'closed',
    description: 'settings shell and settings feature surfaces',
    include: ['pages/settings.vue', 'components/settings/'],
  },
  {
    scopeId: 'M-003',
    status: 'closed',
    description: 'agent management UI',
    include: ['pages/agents.vue', 'components/agents/'],
  },
  {
    scopeId: 'M-004',
    status: 'closed',
    description: 'team management UI',
    include: ['pages/agent-teams.vue', 'components/agentTeams/'],
  },
  {
    scopeId: 'M-005',
    status: 'closed',
    description: 'applications UI',
    include: ['pages/applications/', 'components/applications/'],
  },
  {
    scopeId: 'M-006',
    status: 'closed',
    description: 'skills UI',
    include: ['pages/skills.vue', 'components/skills/'],
  },
  {
    scopeId: 'M-007',
    status: 'closed',
    description: 'memory and media UI',
    include: ['pages/memory.vue', 'pages/media.vue', 'components/memory/'],
    // autobyteus-654 B: strict, so short words ("Prev"), labels with values ("Images: {{n}}") and literals inside template
    // expressions are flagged too.
    strictVueLiterals: true,
  },
  {
    scopeId: 'M-008',
    status: 'closed',
    description: 'workspace, conversation, progress, and tabs UI',
    include: ['pages/workspace.vue', 'components/workspace/', 'components/conversation/', 'components/progress/', 'components/tabs/'],
  },
  {
    scopeId: 'M-009',
    status: 'closed',
    description: 'tools and file explorer UI',
    include: ['pages/tools.vue', 'components/tools/', 'components/fileExplorer/'],
  },
  {
    scopeId: 'M-010',
    status: 'closed',
    description: 'shared UI building blocks and empty/loading/error states',
    include: ['components/common/', 'components/ui/', 'components/definitions/'],
  },
  {
    scopeId: 'M-011',
    status: 'closed',
    description: 'agent input surfaces',
    include: ['components/agentInput/'],
  },
  {
    scopeId: 'M-012',
    status: 'closed',
    description: 'server surfaces',
    include: ['components/server/'],
  },
  {
    scopeId: 'M-013',
    status: 'closed',
    description: 'stores, composables, and services that emit user-facing product feedback',
    include: ['stores/', 'composables/', 'services/'],
  },
  {
    scopeId: 'M-014',
    status: 'closed',
    description: 'Agent Org management, handoff authoring, launch, history, and return navigation UI',
    include: [
      'pages/agent-orgs.vue',
      'components/agentOrgs/',
      'components/collaboration/handoffs/HandoffManager.vue',
      'components/agentTeams/AgentTeamDefinitionForm.vue',
      'components/agentTeams/form/AgentTeamMemberCard.vue',
      'components/agentTeams/form/AgentTeamToolsSection.vue',
      'components/workspace/history/WorkspaceAgentOrgHistoryCollection.vue',
      'components/workspace/org/AgentOrgWorkspaceView.vue',
      'components/agentTeams/AgentTeamDetail.vue',
    ],
    strictVueLiterals: true,
  },
  {
    scopeId: 'M-015',
    status: 'closed',
    description: 'Projects index, detail, and workspace-link UI',
    include: ['pages/projects/', 'components/projects/'],
    strictVueLiterals: true,
  },
  {
    scopeId: 'M-016',
    status: 'closed',
    description: 'Chat entry: New chat, chat view, and Chat box menus',
    include: ['pages/chat.vue', 'components/chat/'],
    strictVueLiterals: true,
  },
  {
    scopeId: 'M-017',
    status: 'closed',
    description: 'Run settings: the Org launch page, member settings, the heading switcher, start-surface tools and saved-run settings',
    include: [
      'components/run-settings/',
      'components/layout/StartSurfaceToolsToggle.vue',
      'components/workspace/config/ExistingRunConfigEditor.vue',
      'components/workspace/config/RunConfigPanel.vue',
    ],
    strictVueLiterals: true,
  },
];
