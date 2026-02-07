/**
 * 预加载关键资源优化模块
 * 目标：减少冷启动时间到 < 2秒
 */

// 预加载最关键的首屏组件
export const preloadCriticalComponents = () => {
  // 预加载登录屏幕（首屏必需）
  import('../screens/LoginScreen');
};

// 预加载次要组件（后台加载）
export const preloadSecondaryComponents = () => {
  setTimeout(() => {
    // 延迟 500ms 后预加载，避免阻塞首屏
    import('../screens/NoteListScreen');
    import('../screens/RegisterScreen');
  }, 500);
};

// 预加载重量级组件（空闲时加载）
export const preloadHeavyComponents = () => {
  // @ts-ignore - requestIdleCallback may not be available in React Native
  const requestIdleCallback = global.requestIdleCallback || ((cb) => setTimeout(cb, 1));

  requestIdleCallback(() => {
    // 暂时注释掉，防止 3D 库初始化导致 Crash
    // import('../components/Universe3D');
    // import('../screens/GraphScreen');
    // import('../screens/UniverseScreen');
  });
};

// 资源预热策略
export const warmupResources = async () => {
  // 预热数据库连接
  const { initDatabase } = await import('./database');
  await initDatabase();
};
