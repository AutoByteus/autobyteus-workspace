import fs from "node:fs/promises";
import path from "node:path";
import { createServerLogger } from "../../logging/server-app-logger.js";
import { updateRawFile } from "../../persistence/file/store-utils.js";
import type { BuilderPageRunRoot } from "../../run-history/domain/builder-page-runs.js";

const logger = createServerLogger("builder-pages");

const parseEntry = (value: unknown): BuilderPageRunRoot | null => {
  if (!value || typeof value !== "object") return null;
  const { kind, runId } = value as Record<string, unknown>;
  if ((kind !== "agent" && kind !== "agent_team") || typeof runId !== "string" || !runId || runId !== runId.trim()) return null;
  return { kind, runId };
};

/** The file's runs. An invalid entry is skipped with a warning; a text that is not this file at all throws. */
const parse = (text: string): BuilderPageRunRoot[] => {
  const runs = (JSON.parse(text) as { runs?: unknown } | null)?.runs;
  if (!Array.isArray(runs)) throw new Error("It holds no list of runs.");
  return runs.flatMap((candidate) => {
    const run = parseEntry(candidate);
    if (run) return [run];
    logger.warn("BUILDER_PAGE_RUN_ENTRY_IGNORED", candidate);
    return [];
  });
};

/**
 * One file per page under app data: agent-builder/agent_builder_runs.json or app-builder/app_builder_runs.json.
 * Append to `{ "runs": [ { "kind", "runId" } ] }` under the file's lock with an atomic replace.
 * A missing file holds no run; an invalid entry is gone with the next write.
 */
export class BuilderPageRunStore {
  constructor(private readonly file: string, private readonly now: () => Date = () => new Date()) {}

  /** Every recorded run. A file that can't be read is moved aside, so that new runs can be recorded again. */
  async read(): Promise<BuilderPageRunRoot[]> {
    try {
      return parse(await fs.readFile(this.file, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      await this.moveAside(error);
      return [];
    }
  }

  /** Adds the run to the file. */
  async append({ kind, runId }: BuilderPageRunRoot): Promise<void> {
    await updateRawFile(this.file, (text) => {
      const runs = [...(text === null ? [] : parse(text)), { kind, runId }];
      return { text: `${JSON.stringify({ runs }, null, 2)}\n`, result: undefined };
    });
  }

  private async moveAside(cause: unknown): Promise<void> {
    const time = this.now().toISOString().replace(/[:.]/g, "-");
    const aside = path.join(path.dirname(this.file), `${path.parse(this.file).name}.unreadable-${time}.json`);
    const outcome = await fs.rename(this.file, aside).then(() => `moved to '${aside}'`, () => "could not be moved");
    logger.error(`${path.basename(this.file)} can't be read and ${outcome}; its conversations are listed as ordinary runs.`, cause);
  }
}
