/**
 * `openTeamRun` found the Team already mounted by another caller: at its start, or while it loaded (the history sync mounts
 * every active Team itself, so a member tap's open can race it). Typed, so a selecting caller continues once on the mounted
 * Team, as if it had found it mounted, and a non-selecting one ignores it (autobyteus-685 C-1, 654 FU-007). The open's own
 * hydration is discarded: the mounted context is the one owner.
 */
export class TeamMountedElsewhereError extends Error {
  readonly code = 'TEAM_MOUNTED_ELSEWHERE' as const;
  constructor(readonly teamRunId: string, readonly when: 'at_start' | 'while_loading') {
    super(when === 'at_start' ? `Team context '${teamRunId}' is already mounted.` : `Team context '${teamRunId}' became mounted while it was loading.`);
    this.name = 'TeamMountedElsewhereError';
  }
}
