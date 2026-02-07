# NoteVerse 开发路线图 (Auto-Pilot Source of Truth)

> **规则**：
> 1. 每次检查进程发现挂了，立即读取本文件。
> 2. 找到第一个 **未完成 ([ ])** 的任务。
> 3. 启动 Claude Code 执行该任务。
> 4. 任务完成后，将该项改为 **[x]**，并把下一个改为 **[IN PROGRESS]**。

## Phase 1: 基础架构恢复 (✅ 完成)
- [x] 修复 Expo SDK 54 兼容性
- [x] 移除 SafeAreaView 导致的崩溃
- [x] 恢复 App.tsx 核心代码
- [x] 验证后端 API 连通性 (Health Check 200)

## Phase 2: UI 美化 & 交互 (✅ 完成)
- [x] 实施 DESIGN_SYSTEM.md (空灵智性风格)
- [x] 笔记列表 Glassmorphism (毛玻璃) 改造
- [x] 图谱界面 Deep Nebula (深空) 主题适配

## Phase 3: 3D 宇宙交互优化 (✅ 完成)
- [x] **任务目标**：优化 UniverseScreen 的触摸交互，解决缩放卡顿问题，增加点击星球的反馈音效/触感。
- [ ] **技术要点**：使用 react-three-fiber 的最新事件系统，优化 useFrame 渲染循环。
- [ ] **验收标准**：在手机上双指缩放流畅，点击星球有弹窗。

## Phase 4: 自动化测试 & 质检 (✅ 完成)
- [x] **任务目标**：为核心路径编写 Jest 单元测试。
- [x] **技术要点**：测试 Auth 流程、API Client 错误处理。

## Phase 5: 生产环境准备 (✅ 完成)
- [x] 清理 console.log
- [x] 优化 Bundle 体积

## Phase 6: Release & Distribution
- [x] 构建正式版 (Android APK)
- [ ] 构建正式版 (iOS IPA)
- [ ] 部署到 TestFlight / Google Play Beta
- [ ] 编写发布说明 (Release Notes)
