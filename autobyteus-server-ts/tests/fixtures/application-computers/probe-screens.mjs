// Test-only (autobyteus-986): screens that stand in for an application's computers on a built server started with
// `NODE_OPTIONS=--import probe-screens-hook.mjs`. The test names them in the file `APPLICATION_COMPUTER_PROBE_SCREENS`,
// read at each call: `[{ computerId, applicationId, port }]`, `port` an RFB server on this computer;
// `applicationId: null` is a computer of the user's own. They enter only where the node's computers and run lookup do,
// so which application owns one is still decided by the product's `StudioApplicationComputerService`.
import fs from "node:fs";

const screens = () => {
  try {
    return JSON.parse(fs.readFileSync(process.env.APPLICATION_COMPUTER_PROBE_SCREENS, "utf8"));
  } catch {
    return [];
  }
};
const screenOf = (computerId) => screens().find((screen) => screen.computerId === computerId);
const runIdOf = (computerId) => `probe-run-${computerId}`;

const summaryOf = ({ computerId, applicationId }) => ({
  computerId,
  owner: applicationId ? { kind: "run", runId: runIdOf(computerId) } : { kind: "user", name: "Probe", folders: [] },
  state: "ready",
  kind: "plain",
  createdAt: "2026-01-01T00:00:00.000Z",
});

export const withProbeScreens = ({ computers, runLookup }) => ({
  computers: {
    listComputers: async () => [...(await computers.listComputers()), ...screens().map(summaryOf)],
    desktopTarget: async (computerId) => {
      const screen = screenOf(computerId);
      return screen ? { host: "127.0.0.1", port: screen.port } : computers.desktopTarget(computerId);
    },
    noteControlInput: (computerId) => {
      if (!screenOf(computerId)) computers.noteControlInput(computerId);
    },
    // Stopping an application removes its computers: there is nothing to remove for a stand-in.
    remove: async (computerId, reason) => (screenOf(computerId) ? undefined : computers.remove(computerId, reason)),
  },
  runLookup: {
    getLookupByRunId: (runId) => {
      const screen = screens().find((entry) => runIdOf(entry.computerId) === runId);
      return screen
        ? { runId, applicationId: screen.applicationId, bindingId: "probe-binding" }
        : runLookup.getLookupByRunId(runId);
    },
  },
});
