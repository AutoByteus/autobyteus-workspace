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
import type { MemoryOwners } from "./memory-owners.js";
import { matchByWords } from "./section-text-match.js";

const MAX_DOCUMENTS = 5;
const NO_MATCHES = "No documents match; try other words.";
/** One meaning collection for every folder, so a match is judged against the best one anywhere. */
const COLLECTION = "semantic-memory";

/** One section as it is searched and as the meaning index knows it, and the semantic memory folder it is in. */
type Item = Readonly<{ id: string; text: string; folder: string; section: DocumentSection }>;
type MeaningMatches = Readonly<{
  /** The relevant items by similarity, best first. */
  matches: readonly Item[];
  /** How many of the sections searched have a vector for their current text. */
  covered: number;
  /** Whether the model is on disk and has not failed. */
  available: boolean;
}>;

export type SemanticMemorySearchDependencies = Readonly<{
  /** The node's memory folder; an item is named by its document's path inside it. */
  memoryDir: string;
  folders: Pick<AgentSemanticMemory, "agentFolders" | "globalFolder">;
  owners: Pick<MemoryOwners, "ownerOf">;
  embeddings: () => Pick<EmbeddingIndex, "search" | "activeModelOnDisk">;
}>;

const coverageOf = (covered: number, total: number, available: boolean): string | null => {
  if (covered >= total) return null;
  if (covered > 0) return `The meaning index covers ${covered} of ${total} document sections; the others were matched by words only.`;
  return `Documents were matched by words only: ${available ? "their meaning index is not ready yet" : "the embedding model is not available"}.`;
};

/**
 * The search of semantic memory (DS-002): the Markdown documents of every agent's semantic memory folder and of the
 * global one, read at each search, cut at their headings and matched by words and by meaning. The two lists are
 * alternated (words first), one section per document, so the order is by match alone; each result says whose document
 * it is. Secrets are masked in what is returned.
 */
export class SemanticMemorySearch {
  constructor(private readonly deps: SemanticMemorySearchDependencies) {}

  async search(query: string): Promise<SemanticMemorySearchResult> {
    const items = await this.readItems();
    const terms = queryTerms(query);
    const byWords = matchByWords([...items.values()], (item) => item.text, terms);
    const meaning = await this.matchByMeaning(items, query);
    const found = alternate(byWords, meaning.matches, MAX_DOCUMENTS, (item) => item.section.file);
    return {
      results: await Promise.all(found.map((item) => this.toMatch(item, terms))),
      coverage: coverageOf(meaning.covered, items.size, meaning.available),
      note: found.length ? null : NO_MATCHES,
    };
  }

  /** Every folder's sections as items, by ID, read now. */
  private async readItems(): Promise<ReadonlyMap<string, Item>> {
    const folders = [...await this.deps.folders.agentFolders(), this.deps.folders.globalFolder()];
    const read = await Promise.all(folders.map(async (folder) => ({ folder, sections: await readDocumentSections(folder) })));
    const items = new Map<string, Item>();
    for (const { folder, sections } of read) {
      const inMemory = path.relative(this.deps.memoryDir, folder).split(path.sep).join("/");
      for (const section of sections) {
        // What is searched, by words and by meaning: the section with its document's name in front.
        const text = `${path.basename(section.file, ".md").replace(/[-_]/g, " ")}\n${section.text}`;
        // The item is its document and its text, never its lines, so it keeps its vector while the document changes around it.
        const id = `${inMemory}/${section.document}#${createHash("sha256").update(text).digest("hex")}`;
        if (!items.has(id)) items.set(id, { id, text, folder, section });
      }
    }
    return items;
  }

  /** The relevant matches from the embedding index, which this call also brings in step with the folders. */
  private async matchByMeaning(items: ReadonlyMap<string, Item>, query: string): Promise<MeaningMatches> {
    const index = this.deps.embeddings();
    // Only with the model on disk: a search never starts a download.
    if (!index.activeModelOnDisk()) return { matches: [], covered: 0, available: false };
    const { matches, readiness } = await index.search(COLLECTION, [...items.values()].map(({ id, text }) => ({ id, text })), query);
    let covered = 0;
    if (readiness.state === "ready") covered = items.size;
    else if (readiness.state === "preparing" && readiness.phase === "indexing") covered = readiness.done;
    return { matches: matches.map(({ id }) => items.get(id)!), covered, available: readiness.state !== "unavailable" };
  }

  private async toMatch({ folder, section }: Item, terms: readonly string[]): Promise<SemanticMemoryMatch> {
    return {
      owner: await this.deps.owners.ownerOf(folder),
      file: section.file, lineStart: section.lineStart, lineEnd: section.lineEnd,
      heading: section.heading === null ? null : maskSecrets(section.heading),
      snippet: snippetOf(section.lines, terms),
    };
  }
}
