/**
 * 写作助手服务 - v0.5.0 AI增强功能
 * 帮助扩展想法和改进写作
 */

import { Note } from '../utils/database';

export interface WritingSuggestion {
  type: 'expand' | 'examples' | 'questions' | 'structure';
  content: string;
  confidence: number;
}

/**
 * 扩展想法
 */
export async function expandIdea(
  text: string,
  context: Note[]
): Promise<WritingSuggestion[]> {
  const suggestions: WritingSuggestion[] = [];

  // 1. 建议添加例子
  if (text.length > 50 && !hasExamples(text)) {
    suggestions.push({
      type: 'examples',
      content: '可以添加具体例子来支持你的观点',
      confidence: 0.8,
    });
  }

  // 2. 建议提出问题
  if (!hasQuestions(text)) {
    const relatedQuestions = generateRelatedQuestions(text);
    suggestions.push({
      type: 'questions',
      content: `思考这些问题：\n${relatedQuestions.join('\n')}`,
      confidence: 0.7,
    });
  }

  // 3. 建议改进结构
  if (text.length > 200 && !hasStructure(text)) {
    suggestions.push({
      type: 'structure',
      content: '建议添加小标题来组织内容',
      confidence: 0.6,
    });
  }

  // 4. 扩展内容建议
  const expansions = suggestExpansions(text, context);
  suggestions.push(...expansions);

  return suggestions;
}

/**
 * 检查是否有例子
 */
function hasExamples(text: string): boolean {
  const exampleKeywords = ['例如', '比如', '举例', 'for example', 'such as'];
  return exampleKeywords.some(kw => text.includes(kw));
}

/**
 * 检查是否有问题
 */
function hasQuestions(text: string): boolean {
  return text.includes('?') || text.includes('？');
}

/**
 * 检查是否有结构
 */
function hasStructure(text: string): boolean {
  return /^#+\s/m.test(text) || /^\d+\.\s/m.test(text);
}

/**
 * 生成相关问题
 */
function generateRelatedQuestions(text: string): string[] {
  const questions: string[] = [];

  // 基于内容生成问题
  if (text.includes('原因') || text.includes('为什么')) {
    questions.push('• 还有其他可能的原因吗？');
  }

  if (text.includes('方法') || text.includes('如何')) {
    questions.push('• 这个方法在什么情况下最有效？');
  }

  questions.push('• 这对未来有什么启示？');
  questions.push('• 有什么潜在的问题或风险？');

  return questions.slice(0, 3);
}

/**
 * 建议扩展内容
 */
function suggestExpansions(text: string, context: Note[]): WritingSuggestion[] {
  const suggestions: WritingSuggestion[] = [];

  // 查找相关笔记
  const relatedNotes = context.filter(note =>
    note.content.length > 100 &&
    hasSharedKeywords(text, note.content)
  );

  if (relatedNotes.length > 0) {
    const noteTitle = relatedNotes[0].title;
    suggestions.push({
      type: 'expand',
      content: `可以参考笔记《${noteTitle}》中的相关内容`,
      confidence: 0.75,
    });
  }

  return suggestions;
}

/**
 * 检查是否有共享关键词
 */
function hasSharedKeywords(text1: string, text2: string): boolean {
  const words1 = extractWords(text1);
  const words2 = extractWords(text2);

  const shared = words1.filter(w => words2.includes(w));
  return shared.length > 2;
}

/**
 * 提取词汇
 */
function extractWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2)
    .slice(0, 50);
}

/**
 * 改进句子
 */
export async function improveSentence(sentence: string): Promise<string[]> {
  const improvements: string[] = [];

  // 1. 检查句子长度
  if (sentence.length > 100) {
    improvements.push('建议拆分成多个短句，更易阅读');
  }

  // 2. 检查重复词汇
  const words = sentence.split(/\s+/);
  const duplicates = findDuplicates(words);
  if (duplicates.length > 0) {
    improvements.push(`建议替换重复词汇: ${duplicates.join(', ')}`);
  }

  // 3. 检查模糊词汇
  const vagueWords = ['很', '非常', '比较', '一些', 'very', 'some'];
  const foundVague = vagueWords.filter(w => sentence.includes(w));
  if (foundVague.length > 0) {
    improvements.push('建议用更具体的词汇替换模糊表达');
  }

  return improvements;
}

/**
 * 查找重复词汇
 */
function findDuplicates(words: string[]): string[] {
  const freq = new Map<string, number>();
  words.forEach(word => {
    if (word.length >= 2) {
      freq.set(word, (freq.get(word) || 0) + 1);
    }
  });

  return Array.from(freq.entries())
    .filter(([_, count]) => count > 2)
    .map(([word]) => word);
}

/**
 * 生成大纲
 */
export async function generateOutline(topic: string): Promise<string[]> {
  const outline: string[] = [];

  outline.push(`# ${topic}`);
  outline.push('');
  outline.push('## 背景和动机');
  outline.push('- 为什么要研究这个话题？');
  outline.push('');
  outline.push('## 核心观点');
  outline.push('- 主要想法是什么？');
  outline.push('');
  outline.push('## 支持论据');
  outline.push('- 有哪些证据或例子？');
  outline.push('');
  outline.push('## 潜在问题');
  outline.push('- 有什么限制或反对意见？');
  outline.push('');
  outline.push('## 结论和启示');
  outline.push('- 得出什么结论？对未来有什么意义？');

  return outline;
}
