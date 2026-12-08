import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/** One computer event as the page shows it. */
export type DeskEvent = {
  eventId: string;
  type: "ready" | "removed";
  computerId: string;
  kind: "plain" | "autobyteus";
  reason: string | null;
  agentRunId: string | null;
  publishedAt: string;
};

type DeskState = { bindingId: string | null; events: DeskEvent[] };

const KEPT_EVENTS = 50;

/**
 * The desk's state in one JSON file in the application's storage: the agent's binding and the latest computer events.
 * A small demo keeps it this simple; a real application would use its database (`context.storage.appDatabasePath`).
 */
export const createDeskStore = (rootPath: string) => {
  const file = path.join(rootPath, "computer-desk.json");
  let writes: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<DeskState> => {
    try {
      return JSON.parse(await readFile(file, "utf8")) as DeskState;
    } catch {
      return { bindingId: null, events: [] };
    }
  };

  /** Changes run one at a time; the file is replaced whole. */
  const change = (apply: (state: DeskState) => boolean): Promise<boolean> => {
    const next = writes.then(async () => {
      const state = await read();
      if (!apply(state)) return false;
      await writeFile(`${file}.tmp`, JSON.stringify(state));
      await rename(`${file}.tmp`, file);
      return true;
    });
    writes = next.catch(() => undefined);
    return next;
  };

  return {
    read,
    setBinding: (bindingId: string) => change((state) => { state.bindingId = bindingId; return true; }),
    /** Events are delivered at least once: a repeated event is not recorded again. Returns whether it was new. */
    addEvent: (event: DeskEvent) => change((state) => {
      if (state.events.some((known) => known.eventId === event.eventId)) return false;
      state.events = [event, ...state.events].slice(0, KEPT_EVENTS);
      return true;
    }),
  };
};
