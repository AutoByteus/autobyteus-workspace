import fs from "node:fs/promises";
import path from "node:path";
import { markdownHeadings } from "../../utils/markdown-headings.js";

/** Most characters of one part of a document. */
export const DOCUMENT_SECTION_MAX_CHARACTERS = 2_000;

/** One part of a Markdown document: what stands under one heading, at most 2,000 characters. */
export type DocumentSection = Readonly<{
  /** The document's absolute path. */
  file: string;
  /** The document's path inside its folder, with `/`. */
  document: string;
  lineStart: number;
  lineEnd: number;
  /** The heading it stands under, as written; null before the first heading. */
  heading: string | null;
  /** The part's text, from its first to its last non-blank line, the heading line included. */
  text: string;
  /** Its lines below the heading, each whole (a long line is not cut here), so that nothing is masked half. */
  lines: readonly string[];
}>;

/** A line, or a piece of a line too long for one part. */
type Piece = Readonly<{ lineNumber: number; text: string; line: string; isHeading: boolean }>;

const reasonOf = (error: unknown): string => error instanceof Error ? error.message : String(error);
const isBlank = (piece: Piece): boolean => !piece.text.trim();

/** From the first to the last non-blank line. */
const trimBlankLines = (pieces: readonly Piece[]): readonly Piece[] => {
  let first = 0;
  let end = pieces.length;
  while (first < end && isBlank(pieces[first]!)) first += 1;
  while (end > first && isBlank(pieces[end - 1]!)) end -= 1;
  return pieces.slice(first, end);
};

const sectionOf = (file: string, document: string, heading: string | null, pieces: readonly Piece[]): DocumentSection | null => {
  const written = trimBlankLines(pieces);
  // A part with only a heading says nothing.
  if (written.every((piece) => piece.isHeading || isBlank(piece))) return null;
  return {
    file, document, heading,
    lineStart: written[0]!.lineNumber,
    lineEnd: written.at(-1)!.lineNumber,
    text: written.map((piece) => piece.text).join("\n"),
    lines: written.filter((piece) => !piece.isHeading).map((piece) => piece.line),
  };
};

/** Cuts a document at its headings, and what is longer than the limit by its lines. */
const sectionsOf = (file: string, document: string, content: string): DocumentSection[] => {
  const lines = content.split(/\r?\n/);
  const headings = new Map(markdownHeadings(lines).map((heading) => [heading.index, heading.text]));
  const sections: DocumentSection[] = [];
  let heading: string | null = null;
  let open: Piece[] = [];
  let size = 0;
  const close = (): void => {
    const section = sectionOf(file, document, heading, open);
    if (section) sections.push(section);
    open = [];
    size = 0;
  };
  lines.forEach((line, index) => {
    const headingHere = headings.get(index);
    if (headingHere !== undefined) {
      close();
      heading = headingHere || null;
    }
    for (let at = 0; at === 0 || at < line.length; at += DOCUMENT_SECTION_MAX_CHARACTERS) {
      const text = line.slice(at, at + DOCUMENT_SECTION_MAX_CHARACTERS);
      if (open.length && size + 1 + text.length > DOCUMENT_SECTION_MAX_CHARACTERS) close();
      size += (open.length ? 1 : 0) + text.length;
      open.push({ lineNumber: index + 1, text, line, isHeading: headingHere !== undefined });
    }
  });
  close();
  return sections;
};

/** The folder's `.md` files, by name. A link is neither file nor folder here, so nothing outside is read. */
const markdownFiles = async (folder: string): Promise<string[]> => {
  let entries;
  try {
    entries = await fs.readdir(folder, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn("SEMANTIC_MEMORY_FOLDER_UNREADABLE", { folder, reason: reasonOf(error) });
    }
    return [];
  }
  const files: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const entryPath = path.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...await markdownFiles(entryPath));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(entryPath);
  }
  return files;
};

/** The parts of every Markdown document in a folder, read now; a missing folder has none. */
export const readDocumentSections = async (folder: string): Promise<DocumentSection[]> => {
  const sections: DocumentSection[] = [];
  for (const file of await markdownFiles(folder)) {
    let content: string;
    try {
      content = await fs.readFile(file, "utf8");
    } catch (error) {
      console.warn("SEMANTIC_MEMORY_DOCUMENT_UNREADABLE", { file, reason: reasonOf(error) });
      continue;
    }
    sections.push(...sectionsOf(file, path.relative(folder, file).split(path.sep).join("/"), content));
  }
  return sections;
};
