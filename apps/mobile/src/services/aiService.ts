/**
 * AI 服务 - 提供 AI 分析接口
 * 当前使用本地算法，后续可接入真实 AI API（如 OpenAI）
 */

import { analyzeNote as localAnalyzeNote, calculateSimilarity, NoteAnalysis } from '../utils/aiAnalyzer';
import { Note } from '../utils/database';

/**
 * AI 服务配置
 */
interface AIServiceConfig {
  useLocalAnalysis: boolean; // 是否使用本地分析
  apiKey?: string; // API 密钥（用于接入外部 AI 服务）
  endpoint?: string; // API 端点
}

/**
 * 默认配置 - 当前使用本地分析
 */
const defaultConfig: AIServiceConfig = {
  useLocalAnalysis: true,
};

let config = { ...defaultConfig };

/**
 * 配置 AI 服务
 */
export function configureAIService(newConfig: Partial<AIServiceConfig>): void {
  config = { ...config, ...newConfig };
}

/**
 * 分析笔记内容
 * @param title 笔记标题
 * @param content 笔记内容
 * @returns 分析结果（包含关键词和摘要）
 */
export async function analyzeNoteContent(
  title: string,
  content: string
): Promise<NoteAnalysis> {
  if (config.useLocalAnalysis) {
    // 使用本地算法
    return localAnalyzeNote(title, content);
  } else {
    // TODO: 接入外部 AI API
    // 示例：调用 OpenAI GPT API
    /*
    const response = await fetch(config.endpoint!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: '你是一个笔记分析助手，请分析笔记内容并提取关键词。',
          },
          {
            role: 'user',
            content: `标题：${title}\n内容：${content}\n\n请提取5-8个关键词。`,
          },
        ],
      }),
    });

    const data = await response.json();
    // 解析 AI 返回的关键词
    */

    // 暂时回退到本地分析
    return localAnalyzeNote(title, content);
  }
}

/**
 * 查找相关笔记
 * @param currentNote 当前笔记
 * @param allNotes 所有笔记
 * @param threshold 相似度阈值（0-1）
 * @param maxResults 最多返回的相关笔记数量
 * @returns 相关笔记列表（按相似度降序排列）
 */
export interface RelatedNote {
  note: Note;
  similarity: number;
}

export async function findRelatedNotes(
  currentNote: { title: string; content: string },
  allNotes: Note[],
  threshold: number = 0.1,
  maxResults: number = 5
): Promise<RelatedNote[]> {
  const currentText = `${currentNote.title} ${currentNote.content}`;

  const relatedNotes: RelatedNote[] = [];

  for (const note of allNotes) {
    const noteText = `${note.title} ${note.content}`;
    const similarity = calculateSimilarity(currentText, noteText);

    if (similarity >= threshold) {
      relatedNotes.push({ note, similarity });
    }
  }

  // 按相似度降序排序
  relatedNotes.sort((a, b) => b.similarity - a.similarity);

  // 返回前 N 个最相关的笔记
  return relatedNotes.slice(0, maxResults);
}

/**
 * 批量分析笔记
 * @param notes 笔记列表
 * @returns 分析结果映射（笔记ID -> 分析结果）
 */
export async function batchAnalyzeNotes(
  notes: Array<{ id: number; title: string; content: string }>
): Promise<Map<number, NoteAnalysis>> {
  const results = new Map<number, NoteAnalysis>();

  for (const note of notes) {
    const analysis = await analyzeNoteContent(note.title, note.content);
    results.set(note.id, analysis);
  }

  return results;
}

/**
 * 生成笔记摘要
 * @param content 笔记内容
 * @param maxLength 最大长度
 * @returns 摘要文本
 */
export async function generateSummary(
  content: string,
  maxLength: number = 100
): Promise<string> {
  if (config.useLocalAnalysis) {
    // 本地算法：简单截取前 N 个字符
    return content.length > maxLength
      ? content.substring(0, maxLength) + '...'
      : content;
  } else {
    // TODO: 使用 AI API 生成更智能的摘要
    return content.length > maxLength
      ? content.substring(0, maxLength) + '...'
      : content;
  }
}
