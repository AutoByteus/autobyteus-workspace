/**
 * Which of the two node row layouts the Nodes page shows from the md width (autobyteus-654 P): (a) `columns`, three
 * columns, or (b) `compact`, a two-column grid. Both are runnable so the founder can choose (DEC-002); this file and the
 * layout not chosen are removed then. Set `localStorage['autobyteus.nodes.rowLayout'] = 'compact'` to see (b).
 */
export type NodeRowLayout = 'columns' | 'compact';

export const NODE_ROW_LAYOUT_STORAGE_KEY = 'autobyteus.nodes.rowLayout';

export const readNodeRowLayout = (): NodeRowLayout => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(NODE_ROW_LAYOUT_STORAGE_KEY) === 'compact' ? 'compact' : 'columns';
  } catch {
    return 'columns';
  }
};
