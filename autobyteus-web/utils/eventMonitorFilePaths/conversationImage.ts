import type { MarkdownImageResourceResolution } from '~/utils/markdownImageResource';
import { nodeFileContentUrl } from '~/utils/fileExplorer/nodeFileContent';
import { absolutePathOfMarkdownDestination } from './absoluteFilePathAction';

/**
 * How a picture in a run's conversation loads (autobyteus-1002). A picture named by a file path is a file of the node the
 * run runs on: this window's node serves it through its node-file route, and nothing is read when another node runs the
 * run (this node may hold a different file at that path). Every other address (web, `data:`, `//host/…`, relative) stays
 * as written.
 */
export const resolveConversationImage = (
  source: string,
  run: Readonly<{ restBaseUrl: string; onOtherNode: boolean }>,
): MarkdownImageResourceResolution => {
  // `//host/…` is a web address, although it starts like a path.
  const path = source.trim().startsWith('//') ? null : absolutePathOfMarkdownDestination(source);
  if (path === null) return { kind: 'direct', url: source };
  if (run.onOtherNode) return { kind: 'blocked', reason: 'other-node' };
  return { kind: 'managed', fetchUrl: nodeFileContentUrl(run.restBaseUrl, path), fragment: null };
};
