import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { MEMORY_SEARCH_MAX_LIMIT } from "../../memory-search/settings/memory-search-settings.js";

export const SEARCH_MEMORY_TOOL_NAME = "search_memory";

export const SEARCH_MEMORY_TOOL_DESCRIPTION = [
  "Search memory before you start work like something done before (an article, a release, a design, a review), and whenever the user or the task refers to earlier work (\"do you remember\", \"last time\", \"where is the … we set up\"). It searches by words and by meaning, in any language, and answers in two groups: semantic (what was learned) and episodic (what happened). It searches the memory you share: an application's agent finds its own application's, every other agent finds this node's without the applications'.",
  "Before you start such work, open files from both groups: the lessons that fit, and the journal of the most similar earlier run, to read how the work was done and what the user corrected. One does not replace the other: lessons rarely hold every correction.",
  "semantic: rules, preferences, lessons and facts, from the semantic memory documents of every agent there and the ones everyone shares. Each result names its owner (the agent, with its team, or everyone), file, lines, heading and a snippet. What another agent learned for its own role may not hold for yours.",
  "episodic: the Work Journals of the agent runs there, best run first. Each run names who worked (agent, and team or org), its runId, workspace and days, a source line to cite, and its matches: journalFile, lines, day and a snippet. Open a run's first match (its newest), and the second when the first does not answer.",
  "Leave memory_type out to search both, as when you start a job. Set it to search only one: episodic to review how work was done, semantic to look up a rule or a fact.",
  "Results are pointers, not facts: open the files at their lines with your file tool before you use or answer from them, and cite the source. When runs differ, prefer the latest and say so. If nothing answers, try other words.",
  "A match without matchedWords was found by meaning. wordsNotFound names query words that no indexed journal holds (new turns are indexed within about a minute). coverage says why a group may be incomplete; with no index yet, ask the user to start it on the Memory page.",
].join(" ");

/** The two memories: what was learned (semantic) and what happened (episodic). */
export const MEMORY_TYPES = ["semantic", "episodic"] as const;
export type MemoryType = (typeof MEMORY_TYPES)[number];

/** An argument the tool refuses: a blank query, a limit outside 1–20, an unknown memory type or an unknown argument. */
export class MemoryToolArgumentError extends Error {
  readonly code = "MEMORY_TOOL_ARGUMENT_INVALID";
}

export const buildSearchMemoryToolSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "query", type: ParameterType.STRING, required: true,
    description: "What you are looking for, in your own words, any language: a sentence or a few words." }),
  new ParameterDefinition({ name: "limit", type: ParameterType.INTEGER, required: false, minValue: 1, maxValue: MEMORY_SEARCH_MAX_LIMIT,
    description: `Most runs returned, 1 to ${MEMORY_SEARCH_MAX_LIMIT} (default from the server setting).` }),
  new ParameterDefinition({ name: "memory_type", type: ParameterType.ENUM, required: false, enumValues: [...MEMORY_TYPES],
    description: "Search only this memory: semantic (what was learned) or episodic (what happened). Left out: both." }),
]);

export type SearchMemoryInput = Readonly<{ query: string; limit?: number; memory_type?: MemoryType }>;

const ARGUMENT_NAMES: readonly string[] = ["query", "limit", "memory_type"];

/** `{query, limit?, memory_type?}`: presence matters, no coercion, no other keys. */
export const parseSearchMemoryInput = (raw: unknown): SearchMemoryInput => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new MemoryToolArgumentError("Arguments must be an object.");
  const input = raw as Record<string, unknown>;
  if (Object.keys(input).some((key) => !ARGUMENT_NAMES.includes(key))) throw new MemoryToolArgumentError("Unsupported tool argument.");
  if (typeof input.query !== "string" || !input.query.trim()) throw new MemoryToolArgumentError("query must be a non-empty string.");
  const parsed: { query: string; limit?: number; memory_type?: MemoryType } = { query: input.query.trim() };
  if (Object.hasOwn(input, "limit")) {
    const limit = input.limit;
    if (!Number.isInteger(limit) || (limit as number) < 1 || (limit as number) > MEMORY_SEARCH_MAX_LIMIT) {
      throw new MemoryToolArgumentError(`limit must be a whole number from 1 to ${MEMORY_SEARCH_MAX_LIMIT}.`);
    }
    parsed.limit = limit as number;
  }
  if (Object.hasOwn(input, "memory_type")) {
    if (!MEMORY_TYPES.includes(input.memory_type as MemoryType)) {
      throw new MemoryToolArgumentError(`memory_type must be ${MEMORY_TYPES.join(" or ")}.`);
    }
    parsed.memory_type = input.memory_type as MemoryType;
  }
  return parsed;
};
