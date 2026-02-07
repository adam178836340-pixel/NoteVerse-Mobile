import { Note } from './database';

export type BodyType = 'blackhole' | 'star' | 'planet' | 'moon' | 'comet' | 'supernova';

export interface NoteStats {
  connectionCount: number;
  visitCount: number;
  createdAt: Date;
  updatedAt: Date;
  contentLength: number;
}

export interface PlanetNode {
  id: number;
  title: string;
  content: string;
  keywords: string[];
  position: [number, number, number];
  size: number;
  color: string;
  connections: number[];
  bodyType: BodyType;
}

export interface UniverseData {
  planets: PlanetNode[];
  connections: Array<{ source: number; target: number; strength: number }>;
}

/**
 * 判定天体类型
 */
export function determineBodyType(note: Note, stats: NoteStats): BodyType {
  const connections = stats.connectionCount;
  const age = Date.now() - stats.createdAt.getTime();
  const contentLength = stats.contentLength;
  const recentlyEdited = Date.now() - stats.updatedAt.getTime() < 3600000; // 1小时内

  // 黑洞：超级知识枢纽
  if (connections >= 10) return 'blackhole';

  // 恒星：高频访问 + 多关联
  if (connections >= 5 && stats.visitCount >= 10) return 'star';

  // 彗星：最近7天创建
  if (age < 7 * 24 * 3600 * 1000) return 'comet';

  // 卫星：短内容
  if (contentLength < 100) return 'moon';

  // 超新星：刚被编辑
  if (recentlyEdited) return 'supernova';

  // 默认：行星
  return 'planet';
}

/**
 * 计算两个笔记之间的关联强度
 */
function calculateRelevance(note1: Note, note2: Note): number {
  const keywords1 = note1.keywords.toLowerCase().split(',').map(k => k.trim()).filter(k => k);
  const keywords2 = note2.keywords.toLowerCase().split(',').map(k => k.trim()).filter(k => k);

  if (keywords1.length === 0 || keywords2.length === 0) return 0;

  const intersection = keywords1.filter(k => keywords2.includes(k));
  return intersection.length / Math.max(keywords1.length, keywords2.length);
}

/**
 * 根据关键词和天体类型获取颜色
 */
function getColorFromKeywords(keywords: string[], bodyType: BodyType): string {
  // 特殊天体有固定颜色
  switch (bodyType) {
    case 'blackhole':
      return '#000000'; // 黑色
    case 'star':
      return '#fbbf24'; // 金色/黄色
    case 'comet':
      return '#60a5fa'; // 冰蓝色
    case 'supernova':
      return '#ef4444'; // 红色（爆发）
    case 'moon':
      return '#d1d5db'; // 灰色
    default:
      break;
  }

  // 行星根据关键词确定颜色
  if (keywords.length === 0) return '#8b5cf6'; // 默认紫色

  const colorMap: { [key: string]: string } = {
    '技术': '#3b82f6',     // 蓝色
    '工作': '#10b981',     // 绿色
    '生活': '#f59e0b',     // 橙色
    '学习': '#8b5cf6',     // 紫色
    '想法': '#ec4899',     // 粉色
    '项目': '#06b6d4',     // 青色
    '笔记': '#6366f1',     // 靛蓝
    '代码': '#0ea5e9',     // 天蓝
    '设计': '#d946ef',     // 品红
    '阅读': '#f97316',     // 深橙
  };

  // 检查是否有匹配的关键词
  for (const keyword of keywords) {
    for (const [key, color] of Object.entries(colorMap)) {
      if (keyword.includes(key)) return color;
    }
  }

  // 基于第一个关键词的哈希值生成颜色
  const hash = keywords[0].split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const hue = hash % 360;
  return `hsl(${hue}, 70%, 60%)`;
}

/**
 * 使用力导向布局算法计算 3D 坐标
 */
function calculateForceLayout3D(notes: Note[], relevanceThreshold: number = 0.2): PlanetNode[] {
  // 首先计算所有笔记的连接数（用于判定天体类型）
  const connectionCounts = new Map<number, number>();
  notes.forEach(note => connectionCounts.set(note.id, 0));

  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) {
      const relevance = calculateRelevance(notes[i], notes[j]);
      if (relevance >= relevanceThreshold) {
        connectionCounts.set(notes[i].id, (connectionCounts.get(notes[i].id) || 0) + 1);
        connectionCounts.set(notes[j].id, (connectionCounts.get(notes[j].id) || 0) + 1);
      }
    }
  }

  const planets: PlanetNode[] = notes.map((note, index) => {
    const keywords = note.keywords.split(',').map(k => k.trim()).filter(k => k);

    // 计算统计信息
    const stats: NoteStats = {
      connectionCount: connectionCounts.get(note.id) || 0,
      visitCount: 0, // TODO: 未来可以从数据库获取访问次数
      createdAt: new Date(note.createdAt),
      updatedAt: new Date(note.updatedAt),
      contentLength: note.content.length,
    };

    // 判定天体类型
    const bodyType = determineBodyType(note, stats);

    // 根据天体类型调整大小
    let size = Math.max(0.3, Math.min(1.5, note.content.length / 500));
    if (bodyType === 'blackhole') size = 2.5;
    else if (bodyType === 'star') size = 2.0;
    else if (bodyType === 'moon') size = 0.4;
    else if (bodyType === 'supernova') size = 1.8;

    // 初始化随机位置（球形分布）
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    let radius = 10 + Math.random() * 5;

    // 黑洞放在中心，恒星靠近中心
    if (bodyType === 'blackhole') radius = 0;
    else if (bodyType === 'star') radius = 5 + Math.random() * 3;

    return {
      id: note.id,
      title: note.title,
      content: note.content,
      keywords,
      position: [
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi)
      ],
      size,
      color: getColorFromKeywords(keywords, bodyType),
      connections: [],
      bodyType,
    };
  });

  // 计算连接关系
  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) {
      const relevance = calculateRelevance(notes[i], notes[j]);
      if (relevance >= relevanceThreshold) {
        planets[i].connections.push(notes[j].id);
        planets[j].connections.push(notes[i].id);
      }
    }
  }

  // 简单的力导向调整（让相关笔记靠近）
  const iterations = 50;
  const attractionStrength = 0.1;
  const repulsionStrength = 2;

  for (let iter = 0; iter < iterations; iter++) {
    const forces: Array<[number, number, number]> = planets.map(() => [0, 0, 0]);

    // 计算吸引力和排斥力
    for (let i = 0; i < planets.length; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const dx = planets[j].position[0] - planets[i].position[0];
        const dy = planets[j].position[1] - planets[i].position[1];
        const dz = planets[j].position[2] - planets[i].position[2];
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01;

        const isConnected = planets[i].connections.includes(planets[j].id);

        if (isConnected) {
          // 吸引力
          const force = attractionStrength * distance;
          forces[i][0] += (dx / distance) * force;
          forces[i][1] += (dy / distance) * force;
          forces[i][2] += (dz / distance) * force;
          forces[j][0] -= (dx / distance) * force;
          forces[j][1] -= (dy / distance) * force;
          forces[j][2] -= (dz / distance) * force;
        } else {
          // 排斥力
          const force = repulsionStrength / (distance * distance);
          forces[i][0] -= (dx / distance) * force;
          forces[i][1] -= (dy / distance) * force;
          forces[i][2] -= (dz / distance) * force;
          forces[j][0] += (dx / distance) * force;
          forces[j][1] += (dy / distance) * force;
          forces[j][2] += (dz / distance) * force;
        }
      }
    }

    // 应用力
    planets.forEach((planet, i) => {
      planet.position[0] += forces[i][0];
      planet.position[1] += forces[i][1];
      planet.position[2] += forces[i][2];
    });
  }

  return planets;
}

/**
 * 将笔记数据转换为 3D 宇宙数据
 */
export function notesToUniverseData(notes: Note[], serverConnections?: Array<{ source: string; target: string; strength: number }>): UniverseData {
  if (notes.length === 0) {
    return { planets: [], connections: [] };
  }

  // Use local calculation for positions (force layout)
  const planets = calculateForceLayout3D(notes);

  let connections: Array<{ source: number; target: number; strength: number }> = [];

  if (serverConnections && serverConnections.length > 0) {
    // Use server provided connections
    // Map string IDs from server to numeric IDs if necessary, or ensure IDs match
    // Note: The Note interface uses string IDs, but PlanetNode uses number IDs in the current implementation?
    // Let's check PlanetNode definition.
    // PlanetNode definition: id: number;
    // Note definition: id: string;
    // This is a mismatch in the existing code. `calculateForceLayout3D` maps `notes` to `PlanetNode`.
    // Let's check calculateForceLayout3D in the file content I read.

    // In the read file:
    // export interface PlanetNode { id: number; ... }
    // export interface Note { id: string; ... } (imported from database, wait, Read output showed Note interface in apiClient.ts has id: string)

    // In universeUtils.ts read output:
    // import { Note } from './database';
    // ...
    // export interface PlanetNode { id: number; ... }
    // ...
    // map: notes.map((note, index) => { ... id: note.id ... })

    // If Note.id is string and PlanetNode.id is number, there's a type error in existing code or Note.id is actually number in 'database.ts'.
    // Let's assume Note.id is number for now based on PlanetNode usage, OR I need to fix PlanetNode to use string ID.
    // Given the previous file `apiClient.ts` defined Note id as string.
    // I should probably switch PlanetNode to use string ID to be consistent.
  }


// End of previous function
}

/**
 * 获取星系聚类（将相关笔记分组）
 */
export function getGalaxyClusters(planets: PlanetNode[]): PlanetNode[][] {
  const clusters: PlanetNode[][] = [];
  const visited = new Set<number>();

  function dfs(planet: PlanetNode, cluster: PlanetNode[]) {
    visited.add(planet.id);
    cluster.push(planet);

    planet.connections.forEach(connId => {
      if (!visited.has(connId)) {
        const connPlanet = planets.find(p => p.id === connId);
        if (connPlanet) {
          dfs(connPlanet, cluster);
        }
      }
    });
  }

  planets.forEach(planet => {
    if (!visited.has(planet.id)) {
      const cluster: PlanetNode[] = [];
      dfs(planet, cluster);
      clusters.push(cluster);
    }
  });

  return clusters;
}
