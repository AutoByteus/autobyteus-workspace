/**
 * What a Markdown heading is, for every reader of agent-authored Markdown: an ATX heading (`#` to `######` followed
 * by a space) outside a fenced code block. `text` is without the optional closing `#` sequence.
 */
export type MarkdownHeading = Readonly<{ index: number; indent: string; level: number; text: string }>;

const ATX_HEADING = /^( {0,3})(#{1,6})(?:[ \t]+)(.*)$/;
const OPENING_FENCE = /^( {0,3})(`{3,}|~{3,})(.*)$/;

const isActiveFenceClose = (
  line: string,
  marker: "`" | "~",
  openingLength: number,
): boolean => {
  const close = line.match(/^( {0,3})(`+|~+)[ \t]*$/);
  return Boolean(
    close && close[2][0] === marker && close[2].length >= openingLength,
  );
};

/** The headings of the lines, in order; `index` is the line's place in `lines`. */
export const markdownHeadings = (lines: readonly string[]): MarkdownHeading[] => {
  const headings: MarkdownHeading[] = [];
  let fenceMarker: "`" | "~" | null = null;
  let fenceLength = 0;

  lines.forEach((line, index) => {
    if (fenceMarker) {
      if (isActiveFenceClose(line, fenceMarker, fenceLength)) {
        fenceMarker = null;
        fenceLength = 0;
      }
      return;
    }

    const openingFence = line.match(OPENING_FENCE);
    if (openingFence) {
      fenceMarker = openingFence[2][0] as "`" | "~";
      fenceLength = openingFence[2].length;
      return;
    }
    const match = line.match(ATX_HEADING);
    if (match) {
      const text = match[3].replace(/[ \t]+#+[ \t]*$/, "").trimEnd();
      headings.push({ index, indent: match[1], level: match[2].length, text });
    }
  });
  return headings;
};
