/**
 * The app's windows share one renderer origin. A restart in a Docker node's window must not
 * interrupt a grant change in the main window, even while the renderer is waiting on core
 * between two Windows IPC calls. Refuse rather than queue a restart past its confirmation.
 */
export async function windowsOperation<T>(run: () => Promise<T>, busy: () => T): Promise<T> {
  return await navigator.locks.request('autobyteus-wsl', { ifAvailable: true }, lock => lock ? run() : busy())
}
