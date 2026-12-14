/**
 * DEC-020: whether this window is its bound node's own window, the desktop's window of its embedded
 * node. Settings → Agent Runtimes, the Notification Center and the Update checks card share this one
 * rule. Agent runtime updates additionally need the node itself to report that it checks them
 * (`checksAgentRuntimes`).
 */
export const isOwnNodeWindow = (windowNode: { isEmbeddedWindow: boolean }): boolean => windowNode.isEmbeddedWindow

/**
 * The runtime category, switch, interval and contact line show where the node checks its agent runtimes, in its own
 * window, or in any window when the node installs them itself (autobyteus-344: an image node updates from anywhere).
 */
export const showsAgentRuntimeUpdates = (
  windowNode: { isEmbeddedWindow: boolean },
  settings: { checksAgentRuntimes: boolean } | null,
  installMode: 'USER' | 'NODE' | null,
): boolean => settings?.checksAgentRuntimes === true && (isOwnNodeWindow(windowNode) || installMode === 'NODE')
