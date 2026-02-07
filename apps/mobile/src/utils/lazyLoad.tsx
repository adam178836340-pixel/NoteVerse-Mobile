import React, { Suspense } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

interface LazyLoadProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

// 通用懒加载包装器
export const LazyLoad: React.FC<LazyLoadProps> = ({
  children,
  fallback = <DefaultLoader />
}) => (
  <Suspense fallback={fallback}>
    {children}
  </Suspense>
);

// 默认加载指示器
const DefaultLoader = () => (
  <View style={styles.container}>
    <ActivityIndicator size="large" color="#4f46e5" />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
