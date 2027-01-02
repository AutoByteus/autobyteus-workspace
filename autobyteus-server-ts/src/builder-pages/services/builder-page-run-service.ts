import type { BuilderPage, BuilderPageRunRoot } from "../../run-history/domain/builder-page-runs.js";
import type { BuilderPageRunStore } from "../stores/builder-page-run-store.js";

/** Index the two independent records once, before any run is restored or listed. */
export class BuilderPageRunService {
  private readonly pages = new Map<string, BuilderPage>();

  constructor(private readonly stores: Record<BuilderPage, BuilderPageRunStore>) {}

  async load(): Promise<void> {
    for (const page of Object.keys(this.stores) as BuilderPage[]) {
      for (const run of await this.stores[page].read()) this.pages.set(run.runId, page);
    }
  }

  async recordStart(page: BuilderPage, run: BuilderPageRunRoot): Promise<void> {
    if (this.pages.has(run.runId)) return;
    await this.stores[page].append(run);
    this.pages.set(run.runId, page);
  }

  pageOf(runId: string): BuilderPage | null {
    return this.pages.get(runId) ?? null;
  }
}
