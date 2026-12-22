import { createHash } from "node:crypto";
import path from "node:path";
import type { AgentSemanticMemory } from "../../agent-memory/services/agent-semantic-memory.js";
import type { EmbeddingIndex } from "../../embeddings/embedding-index.js";
import type { SemanticMemoryMatch, SemanticMemorySearchResult } from "../domain/memory-search-models.js";
import { queryTerms } from "../index/memory-text-normalizer.js";
import { alternate } from "../search/alternate.js";
import { maskSecrets } from "../search/secret-masker.js";
import { snippetOf } from "../search/snippet.js";
import { readDocumentSections, type DocumentSection } from "./document-sections.js";
import { matchByWords } from "./section-text-match.js";

const MAX_DOCUMENTS = 5;
const NO_MATCHES = "No documents match; try other words.";
const GLOBAL_COLLECTION = "semantic-memory-global";
const ownCollectionOf = (folder: string): string => `semantic-memory/${path.basename(folder)}`;

/** One section as it is searched and as the meaning index knows it. */
type Item = Readonly<{ id: string; text: string; scope: SemanticMemoryMatch["scope"]; section: DocumentSection }>;
type Folder = Readonly<{ collection: string; items: ReadonlyMap<string, Item> }>;
type MeaningMatches = Readonly<{
  /** Both folders' meaning matches in one list, by similarity. */
  matches: readonly Item[];
  /** How many of the sections searched have a vector for their current text. */
  covered: number;
  /** Whether the model is on disk and has not failed. */
  available: boolean;
}>;

export type SemanticMemorySearchDependencies = Readonly<{
  folders: Pick<AgentSemanticMemory, "folderOf" | "globalFolder">;
  embeddings: () => Pick<EmbeddingIndex, "search" | "activeModelOnDisk">;
}>;

/** A folder's sections as items, read now. */
const readFolder = async (scope: Item["scope"], folder: string, collection: string): Promise<Folder> => {
  const items = new Map<string, Item>();
  for (const section of await readDocumentSections(folder)) {
    // What is searched, by words and by meaning: the section with its document's name in front.
    const text = `${path.basename(section.file, ".md").replace(/[-_]/g, " ")}\n${section.text}`;
    // The item is its text, never its lines, so it keeps its vector while the document changes around it.
    const id = `${section.document}#${createHash("sha256").update(text).digest("hex")}`;
    if (!items.has(id)) items.set(id, { id, text, scope, section });
  }
  return { collection, items };
};

const coverageOf = (covered: number, total: number, available: boolean): string | null => {
  if (covered >= total) return null;
  if (covered > 0) return `The meaning index covers ${covered} of ${total} document sections; the others were matched by words only.`;
  return `Documents were matched by words only: ${available ? "their meaning index is not ready yet" : "the embedding model is not available"}.`;
};

const toMatch = ({ scope, section }: Item, terms: readonly string[]): SemanticMemoryMatch => ({
  scope, file: section.file, lineStart: section.lineStart, lineEnd: section.lineEnd,
  heading: section.heading === null ? null : maskSecrets(section.heading),
  snippet: snippetOf(section.lines, terms),
});

/**
 * The search of semantic memory (DS-002): the Markdown documents of the asking agent's own folder and the global one,
 * and of no other, read at each search, cut at their headings and matched by words and by meaning. The two lists are
 * alternated (words first), one section per document. Secrets are masked in what is returned.
 */
export class SemanticMemorySearch {
  constructor(private readonly deps: SemanticMemorySearchDependencies) {}

  async search(query: string, agentDefinitionId: string): Promise<SemanticMemorySearchResult> {
    const ownFolder = this.deps.folders.folderOf(agentDefinitionId);
    const folders = await Promise.all([
      readFolder("own", ownFolder, ownCollectionOf(ownFolder)),
      readFolder("global", this.deps.folders.globalFolder(), GLOBAL_COLLECTION),
    ]);
    const items = folders.flatMap((folder) => [...folder.items.values()]);
    const terms = queryTerms(query);
    const byWords = matchByWords(items, (item) => item.text, terms);
    const meaning = await this.matchByMeaning(folders, query);
    const found = alternate(byWords, meaning.matches, MAX_DOCUMENTS, (item) => item.section.file);
    return {
      results: found.map((item) => toMatch(item, terms)),
      coverage: coverageOf(meaning.covered, items.length, meaning.available),
      note: found.length ? null : NO_MATCHES,
    };
  }

  /** Each folder's relevant matches from the embedding index, which this call also brings in step with the folder. */
  private async matchByMeaning(folders: readonly Folder[], query: string): Promise<MeaningMatches> {
    const index = this.deps.embeddings();
    // Only with the model on disk: a search never starts a download.
    if (!index.activeModelOnDisk()) return { matches: [], covered: 0, available: false };
    const searched = await Promise.all(folders.map(async (folder) => ({
      folder,
      ...await index.search(folder.collection, [...folder.items.values()].map(({ id, text }) => ({ id, text })), query),
    })));
    let covered = 0;
    let available = true;
    for (const { folder, readiness } of searched) {
      if (readiness.state === "ready") covered += folder.items.size;
      else if (readiness.state === "unavailable") available = false;
      else if (readiness.phase === "indexing") covered += readiness.done;
    }
    const matches = searched
      .flatMap(({ folder, matches: found }) => found.map(({ id, score }) => ({ item: folder.items.get(id)!, score })))
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);
    return { matches, covered, available };
  }
}
