import { describe, expect, it } from 'vitest';
import {
  AgentRunHistoryPage,
  GetRunFileChanges,
  ListWorkspaceRunHistory,
} from '../runHistoryQueries';

describe('AgentRunHistoryPage query (autobyteus-688 C-4, DEC-015)', () => {
  it('names the agent run with its root, an opaque cursor and the view\'s first shown turn, and reads frames', () => {
    const source = AgentRunHistoryPage.loc?.source.body ?? '';
    expect(source).toContain('$agentRunId: String!');
    expect(source).toContain('$root: AgentRunHistoryRoot');
    expect(source).toContain('$before: String');
    expect(source).toContain('$beforeTurnId: String');
    expect(source).toMatch(/agentRunHistoryPage\([^)]*\)\s*{\s*frames\s+earlier\s*}/);
    expect(source).not.toMatch(/\$(?:limit|rawTrace|archive|fileName|memberRouteKey)\b/i);
  });
});

describe('GetRunFileChanges query', () => {
  it('requests inline content for live buffered file-change hydration without legacy artifact ids', () => {
    const source = GetRunFileChanges.loc?.source.body ?? '';

    expect(source).toContain('getRunFileChanges');
    expect(source).toContain('content');
    expect(source).not.toContain('backendArtifactId');
  });
});

describe('ListWorkspaceRunHistory query', () => {
  it('uses V2 standalone and team history catalog shapes without persisted live fields', () => {
    const source = ListWorkspaceRunHistory.loc?.source.body ?? '';
    const standaloneRunsBlock = source.match(/agentDefinitions[\s\S]*?runs[\s\S]*?}\s*}\s*teamDefinitions/)?.[0] ?? '';
    const teamRunsBlock = source.match(/teamDefinitions[\s\S]*?runs[\s\S]*?members/)?.[0] ?? '';

    expect(standaloneRunsBlock).toContain('createdAt');
    expect(standaloneRunsBlock).toContain('archivedAt');
    expect(standaloneRunsBlock).toContain('terminatedAt');
    expect(standaloneRunsBlock).toContain('status');
    // The server's last activity, derived at read time from memory files, never stored (workspace-tree-vs-chooser DS-005).
    expect(standaloneRunsBlock).toContain('lastActivityAt');
    expect(standaloneRunsBlock).not.toContain('lastKnownStatus');

    expect(teamRunsBlock).toContain('createdAt');
    expect(teamRunsBlock).toContain('archivedAt');
    expect(teamRunsBlock).toContain('terminatedAt');
    expect(teamRunsBlock).toContain('isActive');
    expect(teamRunsBlock).toContain('rootTeam');
    expect(teamRunsBlock).toContain('lastActivityAt');
    expect(teamRunsBlock).not.toContain('lastKnownStatus');
    expect(teamRunsBlock).not.toContain('deleteLifecycle');
  });
});
