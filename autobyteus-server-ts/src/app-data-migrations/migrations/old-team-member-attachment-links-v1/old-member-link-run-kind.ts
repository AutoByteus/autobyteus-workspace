import fs from "node:fs";
import path from "node:path";

/**
 * What a run of its own is, by the two fields of its `run_metadata.json` that tell (autobyteus-708 SR-007; the current
 * store's rule, `agent-run-metadata-store.ts:39–47`, frozen here): a **delegated run** has `delegatedFrom` and no
 * `containedIn`; an Org's agent unit has `containedIn` and never `delegatedFrom`. Only a delegated run's own Org-route
 * link is converted (K5): an Org agent unit's is the form today's app writes and serves for it.
 */
export type OwnRunKind =
  | Readonly<{ kind: "delegated" }>
  | Readonly<{ kind: "not_delegated" }>
  | Readonly<{ kind: "unreadable"; reason: string }>;

const present = (value: unknown): boolean => value !== undefined && value !== null;

export const readOwnRunKind = (runFolder: string): OwnRunKind => {
  let text: string;
  try {
    text = fs.readFileSync(path.join(runFolder, "run_metadata.json"), "utf8");
  } catch (error) {
    return { kind: "unreadable", reason: (error as NodeJS.ErrnoException | null)?.code === "ENOENT"
      ? "its run has no run_metadata.json to tell whether it is a delegated run"
      : "its run's run_metadata.json cannot be read" };
  }
  let metadata: unknown;
  try { metadata = JSON.parse(text); } catch { return { kind: "unreadable", reason: "its run's run_metadata.json is not valid JSON" }; }
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return { kind: "unreadable", reason: "its run's run_metadata.json is not an object" };
  }
  const { delegatedFrom, containedIn } = metadata as Record<string, unknown>;
  return present(delegatedFrom) && !present(containedIn) ? { kind: "delegated" } : { kind: "not_delegated" };
};
