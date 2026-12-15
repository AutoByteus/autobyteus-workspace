import { afterEach, expect, it, vi } from "vitest";
import { createLateApplicationHost } from "../../../src/compositions/late-application-host.js";
import { SHOW_APPLICATION_RUNS_SETTING_KEY } from "../../../src/config/show-application-runs-setting.js";
import { ApplicationRunVisibility } from "../../../src/run-history/services/application-run-visibility.js";

afterEach(() => { vi.unstubAllEnvs(); });

it("gives Workspaces the studio's folder rule before the application platform binds", async () => {
  // AppConfig.get reads this setting from the environment first. No on-disk configuration is needed.
  vi.stubEnv(SHOW_APPLICATION_RUNS_SETTING_KEY, "false");
  const useApplicationRunVisibility = vi.fn();
  const host = createLateApplicationHost({ useApplicationRunVisibility });
  expect(useApplicationRunVisibility).toHaveBeenCalledTimes(1);
  expect(useApplicationRunVisibility.mock.calls[0]?.[0]).toBe(host.runVisibility);
  expect(host.runVisibility).toBeInstanceOf(ApplicationRunVisibility);

  const folder = "/applications/lead-radar/workspace";
  const listed = () => host.runVisibility.isFolderListed(folder);
  expect(await listed()).toBe(true);

  const release = host.bind({
    applicationRunOf: async () => null,
    runOwners: {
      ownersOfRuns: async () => new Map(),
      folderOwner: async (rootPath) => rootPath === folder ? { applicationId: "lead-radar", name: "Lead Radar" } : null,
    },
  });
  expect(await listed()).toBe(false);
  vi.stubEnv(SHOW_APPLICATION_RUNS_SETTING_KEY, "true");
  expect(await listed()).toBe(true);

  vi.stubEnv(SHOW_APPLICATION_RUNS_SETTING_KEY, "false");
  release();
  expect(await listed()).toBe(true);
});
