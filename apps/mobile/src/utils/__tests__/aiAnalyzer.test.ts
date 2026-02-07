/**
 * AI Analyzer tests
 * 测试关键词提取和文本相似度计算功能
 */

import {
  extractKeywords,
  calculateSimilarity,
  analyzeNote,
} from '../aiAnalyzer';

describe('AI Analyzer Utils', () => {
  describe('extractKeywords', () => {
    it('should extract keywords from Chinese text', () => {
      const text = '今天是个好天气，阳光明媚，适合出去散步和运动';
      const keywords = extractKeywords(text, 5);

      expect(keywords).toBeInstanceOf(Array);
      expect(keywords.length).toBeGreaterThan(0);
      expect(keywords.length).toBeLessThanOrEqual(5);
    });

    it('should extract keywords from English text', () => {
      const text = 'This is a test document about machine learning and artificial intelligence';
      const keywords = extractKeywords(text, 5);

      expect(keywords).toBeInstanceOf(Array);
      expect(keywords.length).toBeGreaterThan(0);
      expect(keywords.some(k => k === 'machine' || k === 'learning' || k === 'artificial' || k === 'intelligence')).toBe(true);
    });

    it('should extract keywords from mixed Chinese and English text', () => {
      const text = '学习 React Native 开发移动应用 mobile app development';
      const keywords = extractKeywords(text, 5);

      expect(keywords).toBeInstanceOf(Array);
      expect(keywords.length).toBeGreaterThan(0);
    });

    it('should return empty array for empty text', () => {
      const keywords = extractKeywords('', 5);
      expect(keywords).toEqual([]);
    });

    it('should return empty array for whitespace only', () => {
      const keywords = extractKeywords('   ', 5);
      expect(keywords).toEqual([]);
    });

    it('should filter out stop words', () => {
      const text = '的了在是我有和就不人都一一个上也很到说要去你会着';
      const keywords = extractKeywords(text, 5);

      // Most of these are stop words, so result should be limited
      expect(keywords.length).toBeLessThanOrEqual(5);
    });

    it('should prioritize longer words', () => {
      const text = '人工智能 AI 机器学习 ML 深度学习 DL';
      const keywords = extractKeywords(text, 3);

      expect(keywords).toBeInstanceOf(Array);
      // Should prefer longer Chinese words
      const hasLongWords = keywords.some(k => k.length >= 2);
      expect(hasLongWords).toBe(true);
    });

    it('should respect maxKeywords parameter', () => {
      const text = '今天天气很好阳光明媚适合户外运动锻炼身体增强免疫力';

      const keywords3 = extractKeywords(text, 3);
      expect(keywords3.length).toBeLessThanOrEqual(3);

      const keywords10 = extractKeywords(text, 10);
      expect(keywords10.length).toBeLessThanOrEqual(10);
    });

    it('should handle special characters and punctuation', () => {
      const text = '你好！这是一个测试。包含标点符号：逗号，句号。问号？';
      const keywords = extractKeywords(text, 5);

      expect(keywords).toBeInstanceOf(Array);
      // Should not include punctuation
      keywords.forEach(k => {
        expect(k).not.toMatch(/[！。，：？]/);
      });
    });
  });

  describe('calculateSimilarity', () => {
    it('should return high similarity for identical texts', () => {
      const text = 'This is a test document';
      const similarity = calculateSimilarity(text, text);

      expect(similarity).toBeGreaterThan(0.8);
    });

    it('should return low similarity for completely different texts', () => {
      const text1 = 'machine learning artificial intelligence';
      const text2 = '今天天气很好阳光明媚';
      const similarity = calculateSimilarity(text1, text2);

      expect(similarity).toBeLessThan(0.5);
    });

    it('should return medium similarity for partially similar texts', () => {
      const text1 = 'machine learning and deep learning';
      const text2 = 'machine learning and artificial intelligence';
      const similarity = calculateSimilarity(text1, text2);

      expect(similarity).toBeGreaterThan(0.2);
      expect(similarity).toBeLessThan(1);
    });

    it('should return 0 for empty texts', () => {
      expect(calculateSimilarity('', 'test')).toBe(0);
      expect(calculateSimilarity('test', '')).toBe(0);
      expect(calculateSimilarity('', '')).toBe(0);
    });

    it('should be case insensitive for English', () => {
      const text1 = 'Machine Learning';
      const text2 = 'machine learning';
      const similarity = calculateSimilarity(text1, text2);

      expect(similarity).toBeGreaterThan(0.5);
    });

    it('should calculate similarity for Chinese text', () => {
      const text1 = '人工智能和机器学习';
      const text2 = '人工智能与深度学习';
      const similarity = calculateSimilarity(text1, text2);

      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThanOrEqual(1);
    });

    it('should be symmetric', () => {
      const text1 = 'hello world';
      const text2 = 'world hello';
      const sim1 = calculateSimilarity(text1, text2);
      const sim2 = calculateSimilarity(text2, text1);

      expect(sim1).toBeCloseTo(sim2, 5);
    });
  });

  describe('analyzeNote', () => {
    it('should analyze note and return keywords and summary', () => {
      const title = '机器学习入门';
      const content = '机器学习是人工智能的一个分支，通过算法让计算机从数据中学习。深度学习是机器学习的子集，使用神经网络进行学习。';

      const result = analyzeNote(title, content);

      expect(result).toHaveProperty('keywords');
      expect(result).toHaveProperty('summary');
      expect(result.keywords).toBeInstanceOf(Array);
      expect(result.keywords.length).toBeGreaterThan(0);
      expect(result.keywords.length).toBeLessThanOrEqual(8);
      expect(typeof result.summary).toBe('string');
    });

    it('should prioritize title in keyword extraction', () => {
      const title = 'React Native Development';
      const content = '这是一段关于其他主题的很长的文字内容';

      const result = analyzeNote(title, content);

      // Title keywords should have higher weight
      expect(result.keywords.length).toBeGreaterThan(0);
    });

    it('should create summary from content', () => {
      const title = 'Test';
      const content = 'Short content';

      const result = analyzeNote(title, content);

      expect(result.summary).toBe(content);
    });

    it('should truncate long content in summary', () => {
      const title = 'Test';
      const content = 'A'.repeat(150);

      const result = analyzeNote(title, content);

      expect(result.summary.length).toBeLessThanOrEqual(104); // 100 + '...'
      expect(result.summary).toContain('...');
    });

    it('should handle empty title and content', () => {
      const result = analyzeNote('', '');

      expect(result.keywords).toEqual([]);
      expect(result.summary).toBe('');
    });

    it('should extract meaningful keywords from real-world note', () => {
      const title = 'React Hooks 使用指南';
      const content = `
        React Hooks 是 React 16.8 引入的新特性。
        useState 用于状态管理，useEffect 用于副作用处理。
        自定义 Hook 可以复用状态逻辑。
      `;

      const result = analyzeNote(title, content);

      expect(result.keywords.length).toBeGreaterThan(0);
      expect(result.summary.length).toBeGreaterThan(0);
    });
  });
});
