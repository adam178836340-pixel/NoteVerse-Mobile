/**
 * AI 分析工具 - 本地算法实现
 * 提供关键词提取和语义相似度计算功能
 */

/**
 * 停用词列表 - 用于过滤常见但无意义的词汇
 */
const STOP_WORDS = new Set([
  '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
  '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
  '自己', '这', '那', '里', '为', '以', '个', '用', '他', '她', '它', '们', '能',
  '于', '与', '及', '等', '或', '而', '且', '则', '即', '又', '但', '可', '因',
  // 英文停用词
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
  'can', 'could', 'may', 'might', 'must', 'this', 'that', 'these', 'those',
]);

/**
 * 中文分词（简化版）
 * 使用基于词频统计的方式进行分词
 */
function simpleTokenize(text: string): string[] {
  // 移除标点符号和特殊字符
  const cleaned = text.replace(/[^\u4e00-\u9fa5a-zA-Z0-9\s]/g, ' ');

  const tokens: string[] = [];

  // 提取英文单词
  const englishWords = cleaned.match(/[a-zA-Z]+/g) || [];
  tokens.push(...englishWords.map(w => w.toLowerCase()));

  // 提取中文（简单按字符分割，也提取2-3字的组合）
  const chineseText = cleaned.replace(/[a-zA-Z0-9\s]/g, '');

  // 单字
  for (const char of chineseText) {
    if (char.trim()) {
      tokens.push(char);
    }
  }

  // 2字组合
  for (let i = 0; i < chineseText.length - 1; i++) {
    const bigram = chineseText.substring(i, i + 2);
    if (bigram.trim().length === 2) {
      tokens.push(bigram);
    }
  }

  // 3字组合
  for (let i = 0; i < chineseText.length - 2; i++) {
    const trigram = chineseText.substring(i, i + 3);
    if (trigram.trim().length === 3) {
      tokens.push(trigram);
    }
  }

  return tokens;
}

/**
 * 计算词频（TF - Term Frequency）
 */
function calculateTermFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();

  for (const token of tokens) {
    if (STOP_WORDS.has(token)) continue;
    if (token.length < 2) continue; // 过滤单字符

    tf.set(token, (tf.get(token) || 0) + 1);
  }

  return tf;
}

/**
 * 提取关键词（基于 TF-IDF 简化版）
 * @param text 输入文本
 * @param maxKeywords 最多提取的关键词数量
 * @returns 关键词数组
 */
export function extractKeywords(text: string, maxKeywords: number = 5): string[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  // 分词
  const tokens = simpleTokenize(text);

  if (tokens.length === 0) {
    return [];
  }

  // 计算词频
  const tf = calculateTermFrequency(tokens);

  // 按词频和词长排序（优先选择较长的词和高频词）
  const sortedTerms = Array.from(tf.entries())
    .sort((a, b) => {
      // 词长权重：更长的词更重要
      const lengthScore = (term: string) => {
        if (term.length >= 3) return 3;
        if (term.length === 2) return 2;
        return 1;
      };

      const scoreA = a[1] * lengthScore(a[0]);
      const scoreB = b[1] * lengthScore(b[0]);

      return scoreB - scoreA;
    })
    .map(entry => entry[0]);

  // 去重并返回前 N 个关键词
  const keywords = Array.from(new Set(sortedTerms)).slice(0, maxKeywords);

  return keywords;
}

/**
 * 计算两个文本之间的相似度（基于余弦相似度）
 * @param text1 第一个文本
 * @param text2 第二个文本
 * @returns 相似度分数 (0-1)
 */
export function calculateSimilarity(text1: string, text2: string): number {
  if (!text1 || !text2) {
    return 0;
  }

  // 分词
  const tokens1 = simpleTokenize(text1);
  const tokens2 = simpleTokenize(text2);

  if (tokens1.length === 0 || tokens2.length === 0) {
    return 0;
  }

  // 计算词频
  const tf1 = calculateTermFrequency(tokens1);
  const tf2 = calculateTermFrequency(tokens2);

  // 获取所有唯一词汇
  const allTerms = new Set([...tf1.keys(), ...tf2.keys()]);

  // 计算向量点积和模长
  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  for (const term of allTerms) {
    const freq1 = tf1.get(term) || 0;
    const freq2 = tf2.get(term) || 0;

    dotProduct += freq1 * freq2;
    magnitude1 += freq1 * freq1;
    magnitude2 += freq2 * freq2;
  }

  magnitude1 = Math.sqrt(magnitude1);
  magnitude2 = Math.sqrt(magnitude2);

  // 余弦相似度
  if (magnitude1 === 0 || magnitude2 === 0) {
    return 0;
  }

  return dotProduct / (magnitude1 * magnitude2);
}

/**
 * 分析笔记内容，提取关键信息
 * @param title 笔记标题
 * @param content 笔记内容
 * @returns 分析结果
 */
export interface NoteAnalysis {
  keywords: string[];
  summary: string;
}

export function analyzeNote(title: string, content: string): NoteAnalysis {
  // 合并标题和内容进行分析（标题权重更高）
  const combinedText = `${title} ${title} ${content}`;

  // 提取关键词
  const keywords = extractKeywords(combinedText, 8);

  // 生成摘要（取内容的前 100 个字符）
  const summary = content.length > 100
    ? content.substring(0, 100) + '...'
    : content;

  return {
    keywords,
    summary,
  };
}
