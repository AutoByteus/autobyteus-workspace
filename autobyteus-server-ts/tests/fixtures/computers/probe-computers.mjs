// Test-only (autobyteus-996): computers that stand in for the node's own on a built server started with
// `NODE_OPTIONS=--import probe-computers-hook.mjs`, for what the app asks of them: the list, Start and the screen. No
// Computer Engine. The test keeps them in the file `COMPUTERS_PROBE_FILE`, read at each call:
// `[{ computerId, state, owner: { kind: "run", runId, agentName } | { kind: "user", name }, port, refuseStart? }]`, `port`
// an RFB server on this computer. Start turns a stopped one to `starting` (the test says when it runs), or refuses with
// `refuseStart: { code, message }`.
import fs from "node:fs";
import { ComputerRefusal } from "../../../dist/computers/computer-refusal.js";

const file = () => process.env.COMPUTERS_PROBE_FILE;
const computers = () => {
  try {
    return JSON.parse(fs.readFileSync(file(), "utf8"));
  } catch {
    return [];
  }
};
const computerOf = (computerId) => computers().find((computer) => computer.computerId === computerId);

const itemOf = ({ computerId, state, owner }) => ({
  computerId,
  kind: "plain",
  state,
  owner: owner.kind === "run" ? { conversation: null, application: null, ...owner } : owner,
  folders: [],
  appliedFolders: [],
  nodeId: null,
  nodeAddress: null,
  newRelease: null,
  progress: state === "starting" ? { what: "desktop", version: null, doneBytes: 300_000_000, totalBytes: 1_200_000_000 } : null,
  note: null,
});

export const addProbeComputers = (ComputerManager) => {
  const { list, listUsable, startKept, desktopTarget, noteControlInput } = ComputerManager.prototype;
  Object.assign(ComputerManager.prototype, {
    async list() {
      const view = await list.call(this);
      return { ...view, computers: [...view.computers, ...computers().map(itemOf)] };
    },
    async listUsable(caller) {
      const view = await listUsable.call(this, caller);
      const owned = computers().filter(c => c.owner.kind === "run" && c.owner.runId === caller.runId);
      return { computers: [...view.computers, ...owned.map(itemOf)] };
    },
    async startKept(computerId) {
      const computer = computerOf(computerId);
      if (!computer) return startKept.call(this, computerId);
      if (computer.refuseStart) throw new ComputerRefusal(computer.refuseStart.code, computer.refuseStart.message);
      const started = { ...computer, state: "starting" };
      fs.writeFileSync(file(), JSON.stringify(computers().map((entry) => (entry.computerId === computerId ? started : entry))));
      return itemOf(started);
    },
    async desktopTarget(computerId) {
      const computer = computerOf(computerId);
      if (!computer) return desktopTarget.call(this, computerId);
      return computer.state === "ready" ? { host: "127.0.0.1", port: computer.port } : null;
    },
    noteControlInput(computerId) {
      if (!computerOf(computerId)) noteControlInput.call(this, computerId);
    },
  });
};
