import type { MemoryRunSubject } from "../../agent-memory/domain/discovered-run.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

/**
 * One run folder known to the memory index, with its names and runtime as recorded at the time (R-012).
 * `runKey` is the folder's path in its memory home, for example `agent_teams/team_x/member_y`, behind
 * `applications/<folder>/` for a run in an application's home.
 */
export type MemoryRun = Readonly<{
  runKey: string;
  /** The run folder's name (the agent run ID). */
  runId: string;
  memoryDir: string;
  agentName: string;
  teamName: string | null;
  memberName: string | null;
  orgName: string | null;
  workspace: string | null;
  runtimeKind: RuntimeKind | null;
  subject: MemoryRunSubject;
}>;

/** Whose runs a search looks in: every home's, the node's without the applications', or one application's. */
export type SearchScope =
  | Readonly<{ kind: "all" }>
  | Readonly<{ kind: "platform" }>
  | Readonly<{ kind: "application"; runKeyPrefix: string }>;

/** Whole journal entries of one file, at most 2,000 characters (a longer entry split by lines). */
export type JournalChunk = Readonly<{
  lineStart: number;
  lineEnd: number;
  day: string | null;
  text: string;
}>;

/** One request, reply or action a journal card was built from, located in the file and in the card text. */
export type JournalCardPart = Readonly<{
  kind: "request" | "reply" | "action";
  lineStart: number;
  lineEnd: number;
  day: string | null;
  offset: number;
  length: number;
}>;

/** The short text that represents one journal file in the meaning index, with its parts. */
export type JournalCard = Readonly<{
  text: string;
  parts: readonly JournalCardPart[];
}>;

export type MemorySearchMatch = Readonly<{
  /** The journal file's absolute path, to open with a file tool. */
  journalFile: string;
  lineStart: number;
  lineEnd: number;
  day: string | null;
  snippet: string;
  matchedBy: "text" | "meaning";
  /** A text match: the query's search terms that occur in its lines, in query order. Empty for a meaning match. */
  matchedWords: readonly string[];
  /**
   * How a meaning match's lines were chosen (AR-002): the same file's text chunk, the card part with the most
   * query terms, or the first request; null for a text match. For the evaluation, not shown to users.
   */
  pointer: "textChunk" | "cardPart" | "firstRequest" | null;
}>;

/** One run found by memory search: who, where, when, a citable source line and its matches (newest first). */
export type MemorySearchRunResult = Readonly<{
  agent: string;
  team: string | null;
  member: string | null;
  org: string | null;
  runId: string;
  workspace: string | null;
  firstDay: string | null;
  latestDay: string | null;
  source: string;
  matches: readonly MemorySearchMatch[];
  subject: MemoryRunSubject;
}>;

export type MemorySearchResult = Readonly<{
  results: readonly MemorySearchRunResult[];
  /** While the index is incomplete or not built: how much it covers. */
  coverage: string | null;
  /**
   * The query's search terms that no chunk of the text index holds (checked by an exact phrase MATCH per term).
   * Empty while the Text step is incomplete: absence is a fact only for a complete index.
   */
  wordsNotFound: readonly string[];
  /** No matches, or the words named as not found (UD-020); null otherwise. */
  note: string | null;
}>;

export type MemoryIndexStepName = "findRuns" | "journals" | "textIndex" | "meaningIndex";
export type MemoryIndexStepState = "waiting" | "running" | "done" | "failed";

export type MemoryIndexStep = Readonly<{
  step: MemoryIndexStepName;
  state: MemoryIndexStepState;
  done: number;
  total: number;
  unit: "runs" | "journalFiles";
  failureMessage: string | null;
}>;

export type MemoryIndexState = "notIndexed" | "building" | "ready" | "failed" | "modelChanged";

export type MemoryIndexStatus = Readonly<{
  state: MemoryIndexState;
  steps: readonly MemoryIndexStep[];
  runCount: number;
  journalFileCount: number;
  updatedAt: string | null;
  textIndexHasContent: boolean;
  activeModelId: string;
  meaningIndexModelId: string | null;
  /** Why the Meaning index is not kept current right now, when it is not (model changed or not downloaded). */
  meaningNote: string | null;
}>;

/** A matching part of a semantic memory document: whose it is, where it stands and what it says. */
export type SemanticMemoryMatch = Readonly<{
  /** Whose semantic memory the document is in, in words: an agent, with its team or org, or everyone. */
  owner: string;
  /** The document's absolute path, to open with a file tool. */
  file: string;
  lineStart: number;
  lineEnd: number;
  /** The heading the part stands under, secrets masked; null when there is none. */
  heading: string | null;
  snippet: string;
}>;

export type SemanticMemorySearchResult = Readonly<{
  /** Best first, one per document. */
  results: readonly SemanticMemoryMatch[];
  /** While the meaning index does not cover every section searched: how much it covers, or why none. */
  coverage: string | null;
  /** No matches; null otherwise. */
  note: string | null;
}>;
