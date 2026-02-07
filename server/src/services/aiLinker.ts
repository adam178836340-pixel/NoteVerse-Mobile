interface NoteContent {
  id: string;
  title: string;
  keywords?: string | null;
  content?: string;
}

export class AILinker {
  // Calculate similarity between two notes
  static calculateSimilarity(note1: NoteContent, note2: NoteContent): number {
    const keywords1 = note1.keywords ? JSON.parse(note1.keywords) : [];
    const keywords2 = note2.keywords ? JSON.parse(note2.keywords) : [];

    const commonKeywords = keywords1.filter((k: string) => keywords2.includes(k));
    const totalKeywords = new Set([...keywords1, ...keywords2]).size;

    const keywordSimilarity = totalKeywords > 0 ? commonKeywords.length / totalKeywords : 0;

    // Title similarity (simple word overlap)
    const words1 = note1.title.toLowerCase().split(/\s+/);
    const words2 = note2.title.toLowerCase().split(/\s+/);
    const commonWords = words1.filter((w: string) => words2.includes(w));
    const titleSimilarity = (words1.length + words2.length) > 0
      ? (2 * commonWords.length) / (words1.length + words2.length)
      : 0;

    return (keywordSimilarity * 0.7 + titleSimilarity * 0.3);
  }

  // Find potential connections for a source note against a list of candidate notes
  static findPotentialConnections(
    sourceNote: NoteContent,
    candidateNotes: NoteContent[],
    threshold: number = 0.3
  ): Array<{ noteId: string; strength: number }> {
    const potentialConnections = [];

    for (const candidate of candidateNotes) {
      if (sourceNote.id === candidate.id) continue;

      const similarity = this.calculateSimilarity(sourceNote, candidate);

      if (similarity >= threshold) {
        potentialConnections.push({
          noteId: candidate.id,
          strength: similarity
        });
      }
    }

    return potentialConnections.sort((a, b) => b.strength - a.strength);
  }
}
