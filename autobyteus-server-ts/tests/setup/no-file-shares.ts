import os from "node:os";
import path from "node:path";
import { bindProcessFileShares, FileShares } from "../../src/file-shares/file-shares.js";

/**
 * Each host gives its process its file shares before it listens (autobyteus-834). A test file that starts an agent on
 * the process-wide skill materializers gets one here that has no shares; it reads a folder that is never written.
 */
bindProcessFileShares(new FileShares({
  shares: async () => ({ unavailable: "notInstalled" }),
  ownNodeId: async () => "test-node",
  dataDir: path.join(os.tmpdir(), `autobyteus-test-without-file-shares-${process.pid}`),
}));
