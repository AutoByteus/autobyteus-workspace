/** Where "Update AutoByteus" leads: this computer's window updates itself; another node is updated from Nodes. */
export const autobyteusUpdateLink = (isEmbeddedWindow: boolean): string =>
  (isEmbeddedWindow ? '/settings?section=updates' : '/nodes')
