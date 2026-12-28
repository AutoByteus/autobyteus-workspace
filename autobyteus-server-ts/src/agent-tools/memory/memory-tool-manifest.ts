import type {
  MemorySearchMatch,
  MemorySearchResult,
  MemorySearchRunResult,
  SemanticMemoryMatch,
  SemanticMemorySearchResult,
} from "../../memory-search/domain/memory-search-models.js";
import { getMemorySearch } from "../../memory-search/memory-search.js";
import {
  MemoryToolArgumentError,
  SEARCH_MEMORY_TOOL_DESCRIPTION,
  SEARCH_MEMORY_TOOL_NAME,
  buildSearchMemoryToolSchema,
  parseSearchMemoryInput,
} from "./memory-tool-contract.js";

const toToolMatch = (match: MemorySearchMatch) => ({
  journalFile: match.journalFile, lines: `${match.lineStart}-${match.lineEnd}`, day: match.day,
  snippet: match.snippet, matchedBy: match.matchedBy, matchedWords: match.matchedWords,
});

const toToolRun = (run: MemorySearchRunResult) => ({
  agent: run.agent, team: run.team, member: run.member, org: run.org, runId: run.runId, workspace: run.workspace,
  firstDay: run.firstDay, latestDay: run.latestDay, source: run.source,
  matches: run.matches.map(toToolMatch),
});

const toEpisodicGroup = (result: MemorySearchResult) => ({
  results: result.results.map(toToolRun),
  coverage: result.coverage, wordsNotFound: result.wordsNotFound, note: result.note,
});

const toToolDocument = ({ owner, file, lineStart, lineEnd, heading, snippet }: SemanticMemoryMatch) => ({
  owner, file, lines: `${lineStart}-${lineEnd}`, heading, snippet,
});

const toSemanticGroup = (result: SemanticMemorySearchResult) => ({
  results: result.results.map(toToolDocument),
  coverage: result.coverage, note: result.note,
});

/**
 * `search_memory` for the asking run, through the memory-search boundary: the memory asked for, both by default,
 * searched at the same time, in the memory home the run's folder is in (without that folder nothing is searched). The
 * agent-facing result holds one group per memory searched, `semantic` first, each with its own `coverage` and `note`;
 * past work leaves the asking run out. Both entry forms turn it into text by the one tool result rule
 * (`toToolResultJson`), which leaves out empty fields: a meaning match has no `matchedWords`, a complete search no
 * `coverage`.
 */
export const executeSearchMemoryTool = async (raw: unknown, run: Readonly<{ runId: string | null; memoryDir: string | null }>) => {
  const { query, limit, memory_type: memoryType } = parseSearchMemoryInput(raw);
  if (!run.memoryDir) throw new Error("This run has no memory folder, so memory cannot be searched for it.");
  const asker = { runId: run.runId, memoryDir: run.memoryDir };
  const searchSemantic = async () => toSemanticGroup(await getMemorySearch().searchSemanticMemory(query, { asker }));
  const searchEpisodic = async () =>
    toEpisodicGroup(await getMemorySearch().searchEpisodicMemory(query, { limit: limit ?? null, asker }));
  const [semantic, episodic] = await Promise.all([
    memoryType === "episodic" ? null : searchSemantic(),
    memoryType === "semantic" ? null : searchEpisodic(),
  ]);
  return { ...(semantic && { semantic }), ...(episodic && { episodic }) };
};

export const memoryToolError = (error: unknown) => ({
  error: {
    code: error instanceof MemoryToolArgumentError ? error.code : "MEMORY_SEARCH_FAILED",
    message: error instanceof Error ? error.message : String(error),
  },
});

/** The one contract of both entry forms (native tool and MCP adapter). */
export const SEARCH_MEMORY_TOOL_MANIFEST = {
  name: SEARCH_MEMORY_TOOL_NAME,
  description: SEARCH_MEMORY_TOOL_DESCRIPTION,
  parameterSchema: buildSearchMemoryToolSchema(),
  execute: executeSearchMemoryTool,
} as const;
