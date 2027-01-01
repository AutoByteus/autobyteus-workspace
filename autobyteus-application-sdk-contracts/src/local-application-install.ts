/** The node's local control socket, relative to its data folder. One request line, one JSON answer line. */
export const NODE_LOCAL_CONTROL_SOCKET = 'node-access/local-control.sock';
export const LOCAL_APPLICATION_INSTALL_REQUEST = 'application-install';
export type LocalApplicationInstallRequest = { folder: string };
export type LocalApplicationInstallAnswer =
  | { state: 'installed' | 'reloaded'; problem: string | null }
  | { error: 'STARTING' }
  | { error: 'REFUSED'; message: string };
