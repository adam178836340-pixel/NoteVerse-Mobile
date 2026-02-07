# NoteVerse - 知识宇宙

> 你的笔记，你的宇宙

## 🌌 项目愿景

将个人笔记转化为可视化的知识宇宙，每条笔记是一颗星球，相关笔记形成星系，知识领域成为星云。用户可以漫游自己的宇宙，未来也能探索他人的知识星空。

## 🎯 核心功能

### Phase 1: MVP（当前阶段）
- [ ] 笔记创建/编辑/删除（Markdown支持）
- [ ] AI 自动分析笔记，提取关键词和关联
- [ ] 2D 知识图谱可视化
- [ ] 本地数据存储
- [ ] Expo Go 可运行

### Phase 2: 宇宙化
- [ ] 3D 宇宙视图
- [ ] 笔记→星球（大小=字数，亮度=访问频率）
- [ ] 关联→引力连接
- [ ] 知识领域→星系/星云
- [ ] 黑洞=归档/删除区
- [ ] 漫游动画

### Phase 3: 多端 & 云同步
- [ ] 后端 API 服务
- [ ] 用户账号系统
- [ ] 云端同步
- [ ] iOS / Android 独立 App
- [ ] 微信小程序

### Phase 4: 社交平台
- [ ] 公开宇宙
- [ ] 付费访问他人宇宙
- [ ] 知识星球订阅
- [ ] 宇宙碰撞（知识交流）

## 🛠 技术栈

### 前端
- React Native + Expo（跨平台）
- react-native-graph 或 D3.js（图谱可视化）
- Three.js / react-three-fiber（3D 宇宙）
- zustand（状态管理）

### 后端
- Node.js + Express / Fastify
- PostgreSQL（主数据库）
- Redis（缓存）
- OpenAI API（AI 分析）

### 本地开发
- SQLite（本地存储）
- Expo Go（快速测试）

## 📁 项目结构

```
NoteVerse/
├── apps/
│   ├── mobile/          # Expo React Native App
│   └── web/             # Web 版本（后续）
├── packages/
│   ├── core/            # 核心逻辑
│   ├── ui/              # 共享 UI 组件
│   └── api-client/      # API 客户端
├── server/              # 后端服务
│   ├── src/
│   └── prisma/          # 数据库 schema
└── docs/                # 文档
```

## 📊 开发进度

| 阶段 | 任务 | 状态 | 完成时间 |
|------|------|------|------|
| 0 | 项目初始化 | ✅ 完成 | 2026-02-06 05:54 |
| 1 | 笔记 CRUD + 本地存储 | ✅ 完成 | 2026-02-06 06:02 |
| 2 | 图谱可视化 | ✅ 完成 | 2026-02-06 06:05 |

### Phase 2 完成内容
- ✅ D3-force 力导向图布局
- ✅ 底部 Tab 导航（笔记列表 / 知识图谱）
- ✅ GraphScreen - 图谱页面
- ✅ NoteGraph - 图谱组件（SVG渲染）
- ✅ graphUtils - 关联度计算（基于keywords）
- ✅ 节点大小根据内容长度动态计算
- ✅ 节点颜色根据关键词数量分级
- ✅ 支持拖拽移动视图
- ✅ 点击节点跳转编辑页
| 3 | AI 关联分析 | ✅ 完成 | 2026-02-06 06:08 |

### Phase 3 完成内容
- ✅ aiAnalyzer.ts - 本地 TF-IDF 关键词提取
- ✅ 中英文混合分词（N-gram）
- ✅ 中英文停用词过滤
- ✅ 语义相似度计算（余弦相似度）
- ✅ aiService.ts - AI 服务接口层（预留 OpenAI 接入）
- ✅ 保存笔记时自动提取 keywords
- ✅ 关键词留空则自动生成
| 4 | 3D 宇宙视图 | ✅ 完成 | 2026-02-06 06:15 |

### Phase 4 完成内容
- ✅ Three.js + React Three Fiber 3D 渲染
- ✅ 天体类型判定系统（黑洞/恒星/行星/卫星/彗星/超新星）
- ✅ 黑洞：吸积盘 + 双层光环
- ✅ 恒星：发光 + 脉动光晕 + 点光源
- ✅ 彗星：冰蓝核心 + 粒子尾巴
- ✅ 超新星：爆发动画 + 冲击波
- ✅ 2000个星点粒子背景
- ✅ 力导向布局（相关笔记聚集）
- ✅ 底部 Tab 添加「宇宙」入口
- ✅ 点击天体跳转编辑页

### Phase 0 完成内容
- ✅ Expo TypeScript 项目创建 (apps/mobile/)
- ✅ 依赖安装：zustand, expo-sqlite, react-native-svg
- ✅ 目录结构：screens, components, stores, utils
- ✅ Metro Bundler 启动测试通过

### Phase 1 完成内容
- ✅ SQLite 数据库初始化 (src/utils/database.ts)
- ✅ Notes 表：id, title, content, keywords, createdAt, updatedAt
- ✅ CRUD 函数：createNote, getNotes, getNote, updateNote, deleteNote
- ✅ Zustand 状态管理 (src/stores/noteStore.ts)
- ✅ React Navigation 导航配置
- ✅ NoteListScreen - 笔记列表页
- ✅ NoteEditorScreen - 笔记编辑页
- ✅ NoteCard 组件

## 🧪 测试检查点

### Phase 1 验收标准
1. ✅ Expo Go 能扫码运行
2. ⬜ 能创建笔记并保存
3. ⬜ 能查看笔记列表
4. ⬜ 能编辑和删除笔记
5. ⬜ 能看到简单的图谱视图
6. ⬜ 笔记之间有基本关联线

---

*项目启动时间: 2026-02-06*
*产品经理: 小初*
*开发者: Claude Code*
