import { markdownHeadings } from "../../utils/markdown-headings.js";

export const containAuthoredMarkdownHeadings = (
  authoredMarkdown: string,
  containingHeadingLevel: number,
): string => {
  const lines = authoredMarkdown.split("\n");
  const headings = markdownHeadings(lines);

  if (headings.length === 0) {
    return authoredMarkdown;
  }
  const smallestLevel = Math.min(...headings.map((heading) => heading.level));
  const shift = Math.max(0, containingHeadingLevel + 1 - smallestLevel);
  if (shift === 0) {
    return authoredMarkdown;
  }
  for (const heading of headings) {
    const shiftedLevel = heading.level + shift;
    lines[heading.index] = shiftedLevel <= 6
      ? `${heading.indent}${"#".repeat(shiftedLevel)} ${heading.text}`
      : `${heading.indent}**${heading.text}**`;
  }
  return lines.join("\n");
};
