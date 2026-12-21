// Diagnostic for API-05c; run next to agent-runtime-status-fixtures.ts with Vitest.
import { expect, it } from "vitest";
import { build, deferred, GROK, settle } from "./agent-runtime-status-fixtures.js";

it("returns the new version if the node adopts the image while a check reads the old copy", async () => {
  const started = deferred<void>();
  const firstVersion = deferred<string>();
  let active = "1.0.106";
  const { service, row } = build({ strategies: { [GROK]: {
    readVersion: async () => {
      if (active === "2.0.25") return active;
      started.resolve();
      return firstVersion.promise; // old command launched, not yet reaped
    },
    readLatestVersion: async () => ({ channel: "unified", version: active, newerChannel: null }),
  } } });
  const page = service.checkAll();
  await started.promise;
  active = "2.0.25";
  // Exactly what agent-runtime-status-composition does on copiesChanged.
  const changed = service.checkInBackground(GROK);
  firstVersion.resolve("1.0.106");
  await Promise.all([page, changed]);
  await settle();
  const reading = () => {
    const { installedVersion, latestVersion, channel, updateState } = row(GROK);
    return { installedVersion, latestVersion, channel, updateState };
  };
  const observed = reading();
  console.info("GROK_NODE after switch during read", JSON.stringify(observed));
  await service.checkAll();
  await settle();
  console.info("GROK_NODE after explicit recheck", JSON.stringify(reading()));
  await service.close();
  expect(observed).toEqual({ installedVersion: active, latestVersion: active, channel: "unified", updateState: "upToDate" });
});
