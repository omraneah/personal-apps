/** Plain-text preview of a Markdown body, for lists and search results. */
export function excerpt(markdown: string, max = 140): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_~`]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function wordCount(markdown: string): number {
  const words = excerpt(markdown, Number.POSITIVE_INFINITY).match(/[\p{L}\p{N}'’-]+/gu);
  return words?.length ?? 0;
}
