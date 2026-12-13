import type { NodeComputer } from '~/utils/computersClient';

type Translate = (key: string, params?: Record<string, string | number>) => string;

/**
 * A computer's title in lists (autobyteus-808 flow 5.1, 5.3): a kept computer's name; an agent's temporary one named
 * after its agent ("Research Assistant's computer"), or by its ID when the run's agent is not known.
 */
export const computerTitleOf = (computer: NodeComputer, t: Translate): string => {
  if (computer.owner.kind === 'user') return computer.owner.name;
  return computer.owner.agentName
    ? t('computers.agentComputer', { agent: computer.owner.agentName })
    : t('workspace.components.workspace.tools.DesktopTile.computer_title', { computerId: computer.computerId });
};
