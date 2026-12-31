// The folders rule with the real home and this process's environment: does anything open a whole closed home entry?
// Reads only; prints counts, and no folder name.
import os from "node:os";
import path from "node:path";
const server = process.argv[2];
const { sandboxFolders } = await import(path.join(server, "dist/evaluation-instances/sandbox-folders.js"));
const home = os.homedir();
const folders = sandboxFolders({
  system: "darwin", home, dataFolder: path.join(home, ".autobyteus/server-data"), temporaryFolder: os.tmpdir(),
  workspaces: [], packages: [], env: process.env, programFiles: [],
  program: { execPath: process.execPath, serverFile: path.join(server, "dist/app.js"), electron: false },
});
console.log(JSON.stringify({
  closed: folders.closed.length, openedAgain: folders.openedAgain.length,
  closedFoldersOpenedWhole: folders.openedAgain.filter((folder) => folders.closed.includes(folder)).length,
}));
