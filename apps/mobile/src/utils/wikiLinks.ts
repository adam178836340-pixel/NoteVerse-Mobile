/**
 * Wiki-style bidirectional links parser
 * Supports [[Note Title]] syntax
 */

export interface WikiLink {
  text: string;
  start: number;
  end: number;
  noteId?: number;
}

/**
 * Parse wiki links from markdown content
 * Matches [[Note Title]] pattern
 */
export function parseWikiLinks(content: string): WikiLink[] {
  const links: WikiLink[] = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    links.push({
      text: match[1],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  return links;
}

/**
 * Extract all linked note titles from content
 */
export function extractLinkedTitles(content: string): string[] {
  const links = parseWikiLinks(content);
  return links.map(link => link.text);
}

/**
 * Convert wiki links to markdown links with navigation
 */
export function renderWikiLinks(
  content: string,
  onLinkPress: (title: string) => void
): string {
  return content.replace(/\[\[([^\]]+)\]\]/g, (match, title) => {
    return `[${title}](noteverse://note/${encodeURIComponent(title)})`;
  });
}

/**
 * Find backlinks - notes that link to this note
 */
export function findBacklinks(
  targetTitle: string,
  allNotes: Array<{ title: string; content: string; id: number }>
): Array<{ id: number; title: string }> {
  return allNotes.filter(note => {
    const linkedTitles = extractLinkedTitles(note.content);
    return linkedTitles.includes(targetTitle);
  }).map(note => ({ id: note.id, title: note.title }));
}
