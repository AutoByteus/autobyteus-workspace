// What the folders rule opens again for a packaged app that lies in a closed folder. Reads only.
import os from "node:os";
import path from "node:path";
const app = process.argv[2];
const server = path.join(app, "Contents", "Resources", "server");
const { sandboxFolders } = await import(path.join(server, "dist/evaluation-instances/sandbox-folders.js"));
const home = os.homedir();
const folders = sandboxFolders({
  system: "darwin", home, dataFolder: path.join(home, ".autobyteus/server-data"), temporaryFolder: os.tmpdir(),
  workspaces: [], packages: [], env: { PATH: "/usr/bin:/bin" }, programFiles: [],
  program: { execPath: path.join(app, "Contents", "MacOS", "AutoByteus"), serverFile: path.join(server, "dist/app.js"), electron: true },
});
console.log(JSON.stringify({ app: app.replace(home, "~"), openedAgain: folders.openedAgain.map((folder) => folder.replace(home, "~")) }));
