import type { DesktopTarget } from "../desktop-streams/desktop-stream.js";
import { STARTER_SOCKET_ENV } from "../node-update/starter-client.js";

const DOCKER_NODE_DESKTOP: DesktopTarget = Object.freeze({ host: "127.0.0.1", port: 5900 });

/** Both starter images run Xvnc. WSL uses a private socket because Windows forwards Linux TCP listeners. */
export const resolveNodeDesktop = (env: NodeJS.ProcessEnv): DesktopTarget | null => {
  if (!env[STARTER_SOCKET_ENV]) return null;
  const path = env.AUTOBYTEUS_NODE_DESKTOP_SOCKET;
  return path ? { path } : DOCKER_NODE_DESKTOP;
};
