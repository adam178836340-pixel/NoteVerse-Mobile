/**
 * 网页剪藏服务 - v0.5.0 AI增强功能
 * 一键保存网页内容到笔记
 */

export interface ClippedContent {
  title: string;
  content: string;
  url: string;
  keywords: string[];
  author?: string;
  publishDate?: string;
  excerpt: string;
}

/**
 * 从 URL 剪藏网页
 */
export async function clipWebPage(url: string): Promise<ClippedContent> {
  try {
    // 获取网页内容
    const response = await fetch(url);
    const html = await response.text();

    // 解析网页
    const parsed = parseHTML(html);

    // AI 分析内容
    // Use dynamic import for heavy AI service
    const { analyzeNoteContent } = await import('./aiService');
    const analysis = await analyzeNoteContent(parsed.title, parsed.content);

    return {
      title: parsed.title,
      content: formatContent(parsed),
      url,
      keywords: analysis.keywords,
      author: parsed.author,
      publishDate: parsed.publishDate,
      excerpt: analysis.summary,
    };
  } catch (error) {
    console.error('Clip webpage error:', error);
    throw new Error('无法剪藏该网页，请检查 URL 是否正确');
  }
}

/**
 * 解析 HTML
 */
function parseHTML(html: string): {
  title: string;
  content: string;
  author?: string;
  publishDate?: string;
} {
  // 提取标题
  const titleMatch = html.match(/<title>(.*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '未命名网页';

  // 提取主要内容（简化版，移除 HTML 标签）
  let content = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 限制内容长度
  if (content.length > 5000) {
    content = content.substring(0, 5000) + '...';
  }

  // 尝试提取作者和发布日期（基于常见 meta 标签）
  const authorMatch = html.match(/<meta\s+name="author"\s+content="([^"]+)"/i);
  const author = authorMatch ? authorMatch[1] : undefined;

  const dateMatch = html.match(/<meta\s+property="article:published_time"\s+content="([^"]+)"/i);
  const publishDate = dateMatch ? dateMatch[1] : undefined;

  return { title, content, author, publishDate };
}

/**
 * 格式化内容为 Markdown
 */
function formatContent(parsed: {
  title: string;
  content: string;
  author?: string;
  publishDate?: string;
}): string {
  let markdown = `# ${parsed.title}\n\n`;

  if (parsed.author) {
    markdown += `**作者**: ${parsed.author}\n\n`;
  }

  if (parsed.publishDate) {
    markdown += `**发布时间**: ${new Date(parsed.publishDate).toLocaleDateString()}\n\n`;
  }

  markdown += '---\n\n';
  markdown += parsed.content;

  return markdown;
}

/**
 * 从剪贴板剪藏
 */
export async function clipFromClipboard(): Promise<ClippedContent | null> {
  try {
    // React Native 需要使用 Clipboard API
    // 这里提供接口，实际实现需要在组件中调用
    return null;
  } catch (error) {
    console.error('Clip from clipboard error:', error);
    return null;
  }
}

/**
 * 批量剪藏
 */
export async function batchClip(urls: string[]): Promise<ClippedContent[]> {
  const results: ClippedContent[] = [];

  for (const url of urls) {
    try {
      const clipped = await clipWebPage(url);
      results.push(clipped);
    } catch (error) {
      console.error(`Failed to clip ${url}:`, error);
    }
  }

  return results;
}

/**
 * 智能提取正文（移除广告、导航等无关内容）
 */
function extractMainContent(html: string): string {
  // 简化版：移除常见的无关标签
  const cleaned = html
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
    .replace(/<aside\b[^<]*(?:(?!<\/aside>)<[^<]*)*<\/aside>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');

  return cleaned;
}
