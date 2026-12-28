import { attachOwnerCredentialToLoopback } from "../../../../test-support/node-access/owner-credential-attachment.mjs";
import { builtTestServerProcessEnvironment } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { testLaunchCredential } from "../../setup/test-launch-credential.js";

/**
 * The environment entries a built server (`dist/app.js`) that a suite spawns needs to serve the suite: what every built
 * test server gets (`builtTestServerProcessEnvironment`), and (node access model NA-1, NA-5) the suite's launch owner
 * credential, as the desktop app starts its own node. The credential is attached to this process's requests to every
 * loopback port, so the suite's requests to its servers carry it. Spread it last; a suite with its own `NODE_OPTIONS`
 * passes them, and they are kept.
 */
export const builtServerLaunchEnvironment = (nodeOptions?: string) => {
  const credential = testLaunchCredential();
  attachOwnerCredentialToLoopback(credential);
  return Object.freeze({ ...builtTestServerProcessEnvironment(nodeOptions), AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential });
};
