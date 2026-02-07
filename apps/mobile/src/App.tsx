import React, { useEffect, useState, Suspense, lazy, Component, ErrorInfo } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text, ActivityIndicator, View, StyleSheet, Button, ScrollView } from 'react-native';
import { RootStackParamList, MainTabParamList } from './types/navigation';
import { authService } from './services/authService';
import { apiClient } from './services/apiClient';
import { useThemeStore } from './stores/themeStore';
import { useFavoriteStore } from './stores/favoriteStore';
import { preloadCriticalComponents, preloadSecondaryComponents, preloadHeavyComponents } from './utils/preload';
import { perfMonitor } from './utils/performanceMonitor';
import { offlineQueue } from './services/offlineQueue';
import { encryptionService } from './services/encryption';

// Error Boundary Component
class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>应用崩溃了 (Crash)</Text>
          <ScrollView style={styles.errorScroll}>
            <Text style={styles.errorText}>{this.state.error?.toString()}</Text>
          </ScrollView>
          <Button title="重试 (Retry)" onPress={() => this.setState({ hasError: false })} />
        </View>
      );
    }

    return this.props.children;
  }
}

// 懒加载屏幕组件
const LoginScreen = lazy(() => import('./screens/LoginScreen'));
const RegisterScreen = lazy(() => import('./screens/RegisterScreen'));
const NoteListScreen = lazy(() => import('./screens/NoteListScreen').then(m => ({ default: m.NoteListScreen })));
const NoteEditorScreen = lazy(() => import('./screens/NoteEditorScreen').then(m => ({ default: m.NoteEditorScreen })));
const GraphScreen = lazy(() => import('./screens/GraphScreen').then(m => ({ default: m.GraphScreen })));
const UniverseScreen = lazy(() => import('./screens/UniverseScreen').then(m => ({ default: m.UniverseScreen })));

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// ... (保持 LoadingFallback, LazyWrapper, MainTabs 不变)
const LoadingFallback = ({ colors }: { colors: any }) => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={colors?.primary?.[600] || '#6366f1'} />
  </View>
);

const LazyWrapper = ({ children, colors }: { children: React.ReactNode; colors: any }) => (
  <Suspense fallback={<LoadingFallback colors={colors} />}>
    {children}
  </Suspense>
);

function MainTabs() {
  const { colors } = useThemeStore();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[600],
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarStyle: {
          position: 'absolute',
          bottom: 30,
          left: 20,
          right: 20,
          elevation: 5,
          backgroundColor: '#ffffff', // 暂时使用纯白，后续加 Blur
          borderRadius: 24,
          height: 64,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
          borderTopWidth: 0,
          paddingBottom: 0, // 居中图标
          alignItems: 'center',
          justifyContent: 'center',
        },
        tabBarItemStyle: {
          height: 64,
          padding: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 8,
        },
      }}
    >
      <Tab.Screen
        name="NoteList"
        options={{
          title: '笔记列表',
          tabBarAccessibilityLabel: '笔记列表',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24, color }}>📝</Text>
          ),
        }}
      >
        {(props) => (
          <LazyWrapper colors={colors}>
            <NoteListScreen {...props} />
          </LazyWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="Graph"
        options={{
          title: '知识图谱',
          tabBarAccessibilityLabel: '知识图谱',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24, color }}>🕸️</Text>
          ),
        }}
      >
        {(props) => (
          <LazyWrapper colors={colors}>
            <GraphScreen {...props} />
          </LazyWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="Universe"
        options={{
          title: '宇宙',
          tabBarAccessibilityLabel: '宇宙',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24, color }}>🌌</Text>
          ),
        }}
      >
        {(props) => (
          <LazyWrapper colors={colors}>
            <UniverseScreen {...props} />
          </LazyWrapper>
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function AppContent() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const { colors, colorScheme, loadTheme } = useThemeStore();
  const loadFavorites = useFavoriteStore((state) => state.loadFavorites);

  // 性能监控：App 组件挂载
  useEffect(() => {
    perfMonitor.mark('App Component Mounted');
  }, []);

  useEffect(() => {
    const initApp = async () => {
      try {
                // 🚀 启动预加载策略
        preloadCriticalComponents();
        preloadSecondaryComponents();
        preloadHeavyComponents();

        // 🚀 优化 2: 并行初始化关键服务（最小化启动时间）
        const [authenticated] = await Promise.all([
          authService.init().then(() => authService.isAuthenticated()).catch(e => {
            console.warn('Auth init failed:', e);
            return false;
          }),
          loadTheme().catch(e => console.warn('Theme load failed:', e)),
        ]);
        perfMonitor.mark('Auth & Theme Initialized');

        setIsAuthenticated(!!authenticated);
        perfMonitor.mark('First Render Ready');

        // 🚀 优化 3: 延迟加载非关键服务（不阻塞渲染）
        Promise.all([
          apiClient.init(),
          loadFavorites(),
          offlineQueue.init(),
          encryptionService.init(),
        ]).catch(err => console.warn('Non-critical init failed:', err));

      } catch (error) {
        console.error('App initialization failed:', error);
        // 🛡️ 兜底机制：发生严重错误时，默认未登录，保证能进入登录页
        setIsAuthenticated(false);
      } finally {
        // 📊 性能报告
        setTimeout(() => perfMonitor.report(), 3000);
      }
    };

    initApp();
  }, [loadTheme, loadFavorites]);

  if (isAuthenticated === null) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors?.primary?.[600] || '#6366f1'} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={isAuthenticated ? "Main" : "Login"}
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary[600],
          },
          headerTintColor: colors.text.inverse,
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: colors.background.primary,
          },
        }}
      >
        <Stack.Screen
          name="Login"
          options={{ headerShown: false }}
        >
          {() => (
            <LazyWrapper colors={colors}>
              <LoginScreen />
            </LazyWrapper>
          )}
        </Stack.Screen>
        <Stack.Screen
          name="Register"
          options={{ title: 'Create Account' }}
        >
          {() => (
            <LazyWrapper colors={colors}>
              <RegisterScreen />
            </LazyWrapper>
          )}
        </Stack.Screen>
        <Stack.Screen
          name="Main"
          component={MainTabs}
          options={{ title: 'NoteVerse', headerShown: false }}
        />
        <Stack.Screen
          name="NoteEditor"
          options={{ title: 'Edit Note' }}
        >
          {(props) => (
            <LazyWrapper colors={colors}>
              <NoteEditorScreen {...props} />
            </LazyWrapper>
          )}
        </Stack.Screen>
      </Stack.Navigator>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
    </NavigationContainer>
  );
}

import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'red',
    marginBottom: 10,
  },
  errorScroll: {
    maxHeight: 200,
    width: '100%',
    borderColor: '#ccc',
    borderWidth: 1,
    padding: 10,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    color: '#333',
  },
});
