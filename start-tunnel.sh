#!/bin/bash

# NoteVerse v0.2.0 启动脚本
# 启动 Expo 隧道模式供远程测试

cd "$(dirname "$0")/apps/mobile"

echo "🚀 Starting NoteVerse v0.2.0 with Expo Tunnel..."
echo "📱 张总可以通过 Expo Go 扫码测试"
echo ""
echo "⚡️ 启动速度优化已启用："
echo "   ✅ React.lazy + Suspense 代码分割"
echo "   ✅ 预加载关键组件"
echo "   ✅ 并行初始化服务"
echo "   ✅ 延迟加载重组件"
echo "   🎯 目标：冷启动 < 2秒"
echo ""

npx expo start --tunnel
