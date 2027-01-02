import path from "node:path";
import { BuilderPageRunService } from "../builder-pages/services/builder-page-run-service.js";
import { BuilderPageRunStore } from "../builder-pages/stores/builder-page-run-store.js";
import { BuilderPage, configureBuilderPageRuns } from "../run-history/domain/builder-page-runs.js";

/**
 * Binds the port run creation records through and run history asks (autobyteus-927). The record is read here, before any
 * run is restored or listed; `close()` releases the binding.
 */
export const composeBuilderPageRuns = async (input: Readonly<{ appDataDir: string }>): Promise<Readonly<{ close(): void }>> => {
  const runs = new BuilderPageRunService({
    [BuilderPage.AGENT_BUILDER]: new BuilderPageRunStore(path.join(input.appDataDir, "agent-builder", "agent_builder_runs.json")),
    [BuilderPage.APP_BUILDER]: new BuilderPageRunStore(path.join(input.appDataDir, "app-builder", "app_builder_runs.json")),
  });
  await runs.load();
  return configureBuilderPageRuns(runs);
};
