/**
 * 智能摘要服务 - v0.5.0 AI增强功能
 * 长文自动总结，提取核心观点
 */

interface SummaryResult {
  summary: string;
  keyPoints: string[];
  wordCount: number;
  compressionRatio: number;
}

/**
 * 生成智能摘要
 */
export async function generateSmartSummary(
  content: string,
  maxLength: number = 200
): Promise<SummaryResult> {
  const wordCount = content.length;

  if (wordCount <= maxLength) {
    return {
      summary: content,
      keyPoints: [content],
      wordCount,
      compressionRatio: 1.0,
    };
  }

  // 智能分句
  const sentences = smartSplit(content);

  // 计算句子重要性得分
  const scoredSentences = sentences.map(sentence => ({
    sentence,
    score: calculateImportance(sentence, sentences),
  }));

  // 按得分排序并选择最重要的句子
  scoredSentences.sort((a, b) => b.score - a.score);

  // 提取关键句子直到达到长度限制
  let summary = '';
  const keyPoints: string[] = [];

  for (const item of scoredSentences) {
    if (summary.length + item.sentence.length <= maxLength) {
      summary += item.sentence + ' ';
      keyPoints.push(item.sentence.trim());
    }
    if (keyPoints.length >= 5) break;
  }

  return {
    summary: summary.trim() || content.substring(0, maxLength) + '...',
    keyPoints: keyPoints.slice(0, 3),
    wordCount,
    compressionRatio: summary.length / wordCount,
  };
}

/**
 * 智能分句
 */
function smartSplit(text: string): string[] {
  // 按标点符号分句
  const sentences = text
    .split(/[。！？.!?\n]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  return sentences;
}

/**
 * 计算句子重要性得分
 */
function calculateImportance(sentence: string, allSentences: string[]): number {
  let score = 0;

  // 1. 位置得分（首尾句子更重要）
  const index = allSentences.indexOf(sentence);
  if (index === 0) score += 3;
  if (index === allSentences.length - 1) score += 2;

  // 2. 长度得分（中等长度更重要）
  const len = sentence.length;
  if (len > 20 && len < 100) score += 2;
  if (len > 100) score += 1;

  // 3. 关键词得分
  const keywords = ['重要', '关键', '核心', '主要', '总结', '结论', '发现',
                    'important', 'key', 'main', 'core', 'summary', 'conclusion'];
  keywords.forEach(kw => {
    if (sentence.includes(kw)) score += 1;
  });

  // 4. 数字和数据得分
  if (/\d+/.test(sentence)) score += 1;

  return score;
}

/**
 * 批量生成摘要
 */
export async function batchGenerateSummaries(
  notes: Array<{ id: number; content: string }>
): Promise<Map<number, SummaryResult>> {
  const results = new Map<number, SummaryResult>();

  for (const note of notes) {
    const summary = await generateSmartSummary(note.content);
    results.set(note.id, summary);
  }

  return results;
}
