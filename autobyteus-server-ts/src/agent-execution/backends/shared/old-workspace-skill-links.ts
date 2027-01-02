import fs from "node:fs";
import path from "node:path";
import { isAbsenceError, sameFolderSync, WorkspaceSkillCollisionError } from "./workspace-skill-links.js";

/** A workspace's link to a skill: the entry, and the skill folder it should lead to. */
export type WorkspaceSkillLink = Readonly<{ entry: string; source: string }>;

/** The start is refused by old links that the user may have replaced. */
export class OldSkillLinksError extends Error {
  readonly code = "OLD_SKILL_LINKS";
  constructor(message: string) {
    super(message);
    this.name = "OldSkillLinksError";
  }
}

/** An agent still works with a copy from the old location. */
export class SkillLinkInUseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SkillLinkInUseError";
  }
}

type Use = { source: string; settled: boolean };
type RunUses = Readonly<{ agentName: string; entries: Map<string, Use> }>;
type OfferedLink = Readonly<{ entry: string; text: string }>;

/** The text of the link at `entry`; null when nothing is there, or what is there is not a link. */
const linkTextAt = (entry: string): string | null => {
  try {
    return fs.lstatSync(entry).isSymbolicLink() ? fs.readlinkSync(entry) : null;
  } catch (error) {
    if (isAbsenceError(error)) return null;
    throw error;
  }
};

/** What is left of the old and the new path of one skill without their common ending. */
const locationsOf = (found: string, requested: string): readonly [string, string] => {
  const before = found.split(path.sep);
  const after = requested.split(path.sep);
  let common = 0;
  // Each location keeps at least one named folder.
  while (common < Math.min(before.length, after.length) - 2
    && before[before.length - 1 - common] === after[after.length - 1 - common]) common += 1;
  return [before.slice(0, before.length - common).join(path.sep), after.slice(0, after.length - common).join(path.sep)];
};

const inUseText = (skillName: string, users: readonly string[], then: string): string =>
  `The skill '${skillName}' is still used from its old location by ${users.join(", ") || "a running agent"}. `
  + `Stop ${users.length > 1 ? "those agents" : "that agent"}, then ${then}.`;

const locationLines = (from: string, to: string): string => `Old location: ${from}\nNew location: ${to}`;

const oldLinksText = (links: readonly OfferedLink[], from: string, to: string): string => {
  const names = links.map(({ entry }) => path.basename(entry));
  const listed = names.length > 3 ? `${names.slice(0, 3).join(", ")}, … and ${names.length - 3} more` : names.join(", ");
  return [
    `This workspace still gets ${names.length} ${names.length === 1 ? "skill" : "skills"} from an old location, so the agent could not start.`,
    locationLines(from, to),
    `Skills: ${listed}`,
    "Choose Use new location on this message in AutoByteus, or delete the old links, and send the message again.",
  ].join("\n");
};

/**
 * What becomes of a workspace skill link whose process or package is gone (autobyteus-7). The materializer's registry
 * knows only the links it holds; this knows, for every run, which entries its agent reads, so that a link is taken
 * away only when no agent uses it. It makes no link: a replacement only removes, and the next start links as usual.
 *
 * - A use: from `begin` (the run asks for an entry and a source) over `settle` (its acquisition is done, and it reads
 *   whatever link stands there) to `end` (its links were released). Until settled, a run uses an entry only when it
 *   leads to the source it asked for.
 * - An offer: the old links that `explain` found for a refused run, until the user confirms them, the run's next
 *   start, or the end of the process.
 *
 * The file system calls are synchronous on purpose: nothing of this process comes between a check and a removal.
 */
export class OldWorkspaceSkillLinks {
  private readonly uses = new Map<string, RunUses>();
  private readonly offers = new Map<string, readonly OfferedLink[]>();

  begin(run: Readonly<{ runId: string; agentName: string }>, links: readonly WorkspaceSkillLink[]): void {
    this.offers.delete(run.runId);
    const entries = this.uses.get(run.runId)?.entries ?? new Map<string, Use>();
    for (const { entry, source } of links) entries.set(entry, { source, settled: false });
    this.uses.set(run.runId, { agentName: run.agentName, entries });
  }

  settle(runId: string): void {
    const entries = this.uses.get(runId)?.entries;
    for (const [entry, use] of entries ?? []) {
      if (linkTextAt(entry) === null) entries!.delete(entry);
      else use.settled = true;
    }
  }

  end(runId: string): void {
    this.uses.delete(runId);
  }

  /**
   * A failed acquisition of the run. A collision with a link AutoByteus can have made to another folder becomes
   * "still in use" or, with what may be replaced kept as the run's offer, "old links". Anything else is returned as it is.
   */
  explain(runId: string, error: unknown): unknown {
    if (!(error instanceof WorkspaceSkillCollisionError)) return error;
    const { skillName, entry, found, requested, held } = error;
    if (found === null || requested === null || sameFolderSync(found, requested)) return error;
    const [from, to] = locationsOf(found, requested);
    const users = this.usersOf(entry, found, runId);
    if (held || users.length) {
      return new SkillLinkInUseError(`${inUseText(skillName, users, "send your message again")}\n${locationLines(from, to)}`);
    }
    const links = this.offerFor(runId, entry, from, to);
    this.offers.set(runId, links);
    return new OldSkillLinksError(oldLinksText(links, from, to));
  }

  /**
   * The user's confirmation: removes the offered links that still have the text they had, and none when an agent uses
   * one of them. Returns how many were removed; 0 when there is no offer.
   */
  replace(runId: string): number {
    const offer = this.offers.get(runId) ?? [];
    const used = offer.map(({ entry, text }) => ({ entry, users: this.usersOf(entry, text, runId) }))
      .filter(({ users }) => users.length > 0);
    if (used.length) {
      const users = [...new Set(used.flatMap((link) => link.users))];
      throw new SkillLinkInUseError(inUseText(path.basename(used[0]!.entry), users, "try again"));
    }
    let removed = 0;
    for (const { entry, text } of offer) {
      if (linkTextAt(entry) !== text) continue;
      fs.unlinkSync(entry);
      removed += 1;
    }
    this.offers.delete(runId);
    return removed;
  }

  /** Removes each link whose text is exactly its source and that no agent uses. One that fails is logged and left. */
  removeUnused(links: readonly WorkspaceSkillLink[]): number {
    let removed = 0;
    for (const { entry, source } of links) {
      try {
        if (linkTextAt(entry) !== source || this.usersOf(entry, source).length) continue;
        fs.unlinkSync(entry);
        removed += 1;
      } catch (error) {
        console.warn(`Skill link '${entry}' was not removed: ${String(error)}`);
      }
    }
    return removed;
  }

  /** The refused entry, and each unused link beside it from the same old location whose skill the new one has. */
  private offerFor(runId: string, refused: string, from: string, to: string): OfferedLink[] {
    const folder = path.dirname(refused);
    return fs.readdirSync(folder).flatMap((name): OfferedLink[] => {
      const entry = path.join(folder, name);
      const text = linkTextAt(entry);
      if (text === null) return [];
      if (entry === refused) return [{ entry, text }];
      const replaceable = text.startsWith(from + path.sep)
        && fs.existsSync(entry)
        && fs.existsSync(path.join(to, text.slice(from.length), "SKILL.md"))
        && this.usersOf(entry, text, runId).length === 0;
      return replaceable ? [{ entry, text }] : [];
    });
  }

  /** The agents that read `entry` as a link to `source`: a settled run reads whatever link stands there. */
  private usersOf(entry: string, source: string, exceptRunId?: string): string[] {
    const users = new Set<string>();
    for (const [runId, { agentName, entries }] of this.uses) {
      const use = entries.get(entry);
      if (runId !== exceptRunId && use && (use.settled || sameFolderSync(use.source, source))) users.add(agentName);
    }
    return [...users];
  }
}

let processOldWorkspaceSkillLinks: OldWorkspaceSkillLinks | null = null;

/** One per process: the runtimes, the package removal and the API share it. */
export const getOldWorkspaceSkillLinks = (): OldWorkspaceSkillLinks =>
  processOldWorkspaceSkillLinks ??= new OldWorkspaceSkillLinks();
