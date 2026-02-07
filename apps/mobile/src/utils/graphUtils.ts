import { Note } from './database';

export interface GraphNode {
  id: string;
  title: string;
  content: string;
  keywords: string[];
  size: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphEdge {
  source: string;
  target: string;
  strength: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/**
 * Calculate similarity between two notes based on keyword overlap
 * @param keywords1 - First note's keywords
 * @param keywords2 - Second note's keywords
 * @returns Similarity score between 0 and 1
 */
export const calculateSimilarity = (
  keywords1: string[],
  keywords2: string[]
): number => {
  if (keywords1.length === 0 || keywords2.length === 0) {
    return 0;
  }

  const set1 = new Set(keywords1.map((k) => k.toLowerCase().trim()));
  const set2 = new Set(keywords2.map((k) => k.toLowerCase().trim()));

  const intersection = new Set([...set1].filter((k) => set2.has(k)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
};

/**
 * Calculate node size based on content length
 * @param content - Note content
 * @returns Size value for the node (20-60)
 */
export const calculateNodeSize = (content: string): number => {
  const baseSize = 20;
  const maxSize = 60;
  const contentLength = content.length;

  // Logarithmic scale for better visualization
  const size = baseSize + Math.min(
    Math.log(contentLength + 1) * 5,
    maxSize - baseSize
  );

  return Math.round(size);
};

/**
 * Generate graph data from notes
 * @param notes - Array of notes
 * @param minSimilarity - Minimum similarity threshold for creating edges (0-1)
 * @returns Graph data with nodes and edges
 */
export const generateGraphData = (
  notes: Note[],
  minSimilarity: number = 0.1
): GraphData => {
  // Convert notes to graph nodes
  const nodes: GraphNode[] = notes.map((note) => ({
    id: String(note.id),
    title: note.title,
    content: note.content,
    keywords: note.keywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0),
    size: calculateNodeSize(note.content),
  }));

  // Calculate edges based on keyword similarity
  const edges: GraphEdge[] = [];

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const similarity = calculateSimilarity(
        nodes[i].keywords,
        nodes[j].keywords
      );

      if (similarity >= minSimilarity) {
        edges.push({
          source: nodes[i].id,
          target: nodes[j].id,
          strength: similarity,
        });
      }
    }
  }

  return { nodes, edges };
};

/**
 * Get color based on keyword count
 * @param keywordCount - Number of keywords
 * @returns Hex color string
 */
export const getNodeColor = (keywordCount: number): string => {
  if (keywordCount === 0) return '#9CA3AF'; // Gray
  if (keywordCount <= 2) return '#60A5FA'; // Light Blue
  if (keywordCount <= 4) return '#3B82F6'; // Blue
  if (keywordCount <= 6) return '#2563EB'; // Dark Blue
  return '#1E40AF'; // Darker Blue
};

/**
 * Get edge color based on similarity strength
 * @param strength - Similarity strength (0-1)
 * @returns Hex color string with opacity
 */
export const getEdgeColor = (strength: number): string => {
  const alpha = Math.max(0.2, strength);
  return `rgba(99, 102, 241, ${alpha})`;
};

/**
 * Get edge width based on similarity strength
 * @param strength - Similarity strength (0-1)
 * @returns Width value
 */
export const getEdgeWidth = (strength: number): number => {
  return 1 + strength * 3;
};
