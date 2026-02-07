/**
 * 相关推荐服务 - v0.5.0 AI增强功能
 * 写笔记时推荐相关笔记
 */

import { Note } from '../utils/database';
import { calculateSimilarity } from '../utils/aiAnalyzer';

export interface RecommendedNote {
  note: Note;
  similarity: number;
  reason: 'keyword' | 'semantic' | 'recent' | 'backlink';
  matchedKeywords?: string[];
}

/**
 * 智能推荐相关笔记
 */
export async function recommendRelatedNotes(
  currentTitle: string,
  currentContent: string,
  allNotes: Note[],
  maxResults: number = 5
): Promise<RecommendedNote[]> {
  const recommendations: RecommendedNote[] = [];
  const currentText = `${currentTitle} ${currentContent}`;
  const currentKeywords = extractKeywordsFromText(currentContent);

  for (const note of allNotes) {
    // 1. 关键词匹配推荐
    const noteKeywords = note.keywords.split(',').map(k => k.trim()).filter(Boolean);
    const matchedKeywords = currentKeywords.filter(k =>
      noteKeywords.some(nk => nk.toLowerCase().includes(k.toLowerCase()))
    );

    if (matchedKeywords.length > 0) {
      recommendations.push({
        note,
        similarity: matchedKeywords.length / Math.max(currentKeywords.length, 1),
        reason: 'keyword',
        matchedKeywords,
      });
      continue;
    }

    // 2. 语义相似度推荐
    const noteText = `${note.title} ${note.content}`;
    const similarity = calculateSimilarity(currentText, noteText);

    if (similarity > 0.1) {
      recommendations.push({
        note,
        similarity,
        reason: 'semantic',
      });
      continue;
    }

    // 3. 反向链接推荐
    if (note.content.includes(`[[${currentTitle}]]`) ||
        currentContent.includes(`[[${note.title}]]`)) {
      recommendations.push({
        note,
        similarity: 0.8,
        reason: 'backlink',
      });
    }
  }

  // 按相似度排序
  recommendations.sort((a, b) => b.similarity - a.similarity);

  // 添加最近笔记作为补充
  if (recommendations.length < maxResults) {
    const recentNotes = allNotes
      .filter(n => !recommendations.find(r => r.note.id === n.id))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, maxResults - recommendations.length);

    recentNotes.forEach(note => {
      recommendations.push({
        note,
        similarity: 0.05,
        reason: 'recent',
      });
    });
  }

  return recommendations.slice(0, maxResults);
}

/**
 * 提取文本中的关键词
 */
function extractKeywordsFromText(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2);

  const frequency = new Map<string, number>();
  words.forEach(word => {
    frequency.set(word, (frequency.get(word) || 0) + 1);
  });

  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}

/**
 * 实时推荐（输入时动态更新）
 */
export async function liveRecommend(
  currentText: string,
  allNotes: Note[],
  debounceMs: number = 500
): Promise<RecommendedNote[]> {
  // 防抖处理
  await new Promise(resolve => setTimeout(resolve, debounceMs));

  if (currentText.length < 10) {
    return [];
  }

  return recommendRelatedNotes('', currentText, allNotes, 3);
}
