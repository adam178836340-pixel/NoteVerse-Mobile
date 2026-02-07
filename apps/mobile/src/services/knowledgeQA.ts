/**
 * 知识问答服务 - v0.5.0 AI增强功能
 * 基于笔记内容的问答系统
 */

import { Note } from '../utils/database';
import { calculateSimilarity } from '../utils/aiAnalyzer';

export interface QAResult {
  answer: string;
  sourceNotes: Array<{
    note: Note;
    relevance: number;
    excerpt: string;
  }>;
  confidence: number;
}

/**
 * 回答用户问题
 */
export async function answerQuestion(
  question: string,
  allNotes: Note[]
): Promise<QAResult> {
  // 1. 找到最相关的笔记
  const relevantNotes = findRelevantNotes(question, allNotes);

  if (relevantNotes.length === 0) {
    return {
      answer: '抱歉，在你的笔记中没有找到相关内容。',
      sourceNotes: [],
      confidence: 0,
    };
  }

  // 2. 从相关笔记中提取答案
  const answer = extractAnswer(question, relevantNotes);

  // 3. 计算置信度
  const confidence = calculateConfidence(relevantNotes);

  return {
    answer,
    sourceNotes: relevantNotes.slice(0, 3),
    confidence,
  };
}

/**
 * 查找相关笔记
 */
function findRelevantNotes(
  question: string,
  allNotes: Note[]
): Array<{ note: Note; relevance: number; excerpt: string }> {
  const results: Array<{ note: Note; relevance: number; excerpt: string }> = [];

  for (const note of allNotes) {
    const noteText = `${note.title} ${note.content}`;
    const relevance = calculateSimilarity(question, noteText);

    if (relevance > 0.1) {
      const excerpt = extractRelevantExcerpt(question, note.content);
      results.push({ note, relevance, excerpt });
    }
  }

  // 按相关性排序
  results.sort((a, b) => b.relevance - a.relevance);

  return results;
}

/**
 * 提取相关片段
 */
function extractRelevantExcerpt(question: string, content: string): string {
  const questionWords = question
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 1);

  const sentences = content.split(/[。！？.!?\n]+/).filter(s => s.trim());

  // 找到包含最多问题关键词的句子
  let bestSentence = sentences[0] || '';
  let maxMatches = 0;

  for (const sentence of sentences) {
    const matches = questionWords.filter(word =>
      sentence.toLowerCase().includes(word)
    ).length;

    if (matches > maxMatches) {
      maxMatches = matches;
      bestSentence = sentence;
    }
  }

  return bestSentence.trim();
}

/**
 * 从相关笔记中提取答案
 */
function extractAnswer(
  question: string,
  relevantNotes: Array<{ note: Note; relevance: number; excerpt: string }>
): string {
  if (relevantNotes.length === 0) {
    return '未找到相关内容';
  }

  const topNote = relevantNotes[0];

  // 构建答案
  let answer = `根据笔记《${topNote.note.title}》：\n\n`;
  answer += topNote.excerpt;

  // 添加其他相关笔记的引用
  if (relevantNotes.length > 1) {
    answer += '\n\n相关笔记：\n';
    relevantNotes.slice(1, 3).forEach((item, index) => {
      answer += `${index + 1}. 《${item.note.title}》\n`;
    });
  }

  return answer;
}

/**
 * 计算答案置信度
 */
function calculateConfidence(
  relevantNotes: Array<{ note: Note; relevance: number }>
): number {
  if (relevantNotes.length === 0) return 0;

  const topRelevance = relevantNotes[0].relevance;

  // 归一化到 0-1
  return Math.min(topRelevance * 2, 1);
}

/**
 * 智能问答建议
 */
export function suggestQuestions(allNotes: Note[]): string[] {
  const suggestions: string[] = [];

  // 基于笔记内容生成常见问题
  const keywords = extractTopKeywords(allNotes);

  keywords.slice(0, 5).forEach(keyword => {
    suggestions.push(`关于${keyword}有什么内容？`);
  });

  if (allNotes.length > 0) {
    suggestions.push('最近写了什么笔记？');
    suggestions.push('有哪些重要的想法？');
  }

  return suggestions;
}

/**
 * 提取热门关键词
 */
function extractTopKeywords(allNotes: Note[]): string[] {
  const keywordFreq = new Map<string, number>();

  allNotes.forEach(note => {
    const keywords = note.keywords.split(',').map(k => k.trim()).filter(Boolean);
    keywords.forEach(kw => {
      keywordFreq.set(kw, (keywordFreq.get(kw) || 0) + 1);
    });
  });

  return Array.from(keywordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([kw]) => kw);
}
