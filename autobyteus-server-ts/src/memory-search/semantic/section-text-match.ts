import { DatabaseSync } from "node:sqlite";
import { toFtsQuery, toIndexText } from "../index/memory-text-normalizer.js";

/**
 * The items whose text holds any of the terms, best first (BM25), from a text index built in memory for this one
 * search: the documents change under the agents' hands, so none is kept. The words are matched by the same rule as
 * the journal text index.
 */
export const matchByWords = <T>(items: readonly T[], textOf: (item: T) => string, terms: readonly string[]): T[] => {
  if (!items.length || !terms.length) return [];
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE VIRTUAL TABLE section_text USING fts5(body, tokenize='unicode61')");
    const insert = db.prepare("INSERT INTO section_text (rowid, body) VALUES (?, ?)");
    db.exec("BEGIN");
    items.forEach((item, index) => insert.run(index + 1, toIndexText(textOf(item))));
    db.exec("COMMIT");
    const rows = db.prepare("SELECT rowid AS position FROM section_text WHERE section_text MATCH ? ORDER BY bm25(section_text), rowid")
      .all(toFtsQuery(terms)) as Array<{ position: number }>;
    return rows.map((row) => items[row.position - 1]!);
  } finally {
    db.close();
  }
};
