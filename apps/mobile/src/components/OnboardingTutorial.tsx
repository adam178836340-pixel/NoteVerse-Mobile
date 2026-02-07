import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  FlatList,
  Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useThemeStore } from '../stores/themeStore';

const { width } = Dimensions.get('window');

interface Tutorial {
  id: string;
  emoji: string;
  title: string;
  description: string;
}

const TUTORIALS: Tutorial[] = [
  {
    id: '1',
    emoji: '📝',
    title: '欢迎来到 NoteVerse',
    description: '把你的笔记变成可探索的知识宇宙',
  },
  {
    id: '2',
    emoji: '🌌',
    title: '知识图谱',
    description: '自动分析笔记关键词，生成 3D 知识星系，让知识连接可视化',
  },
  {
    id: '3',
    emoji: '🔗',
    title: '双向链接',
    description: '使用 [[笔记名]] 语法创建链接，构建你的知识网络',
  },
  {
    id: '4',
    emoji: '☁️',
    title: '云端同步',
    description: '所有笔记自动同步到云端，多设备无缝切换',
  },
  {
    id: '5',
    emoji: '🚀',
    title: '开始创作',
    description: '点击右下角 + 按钮，创建你的第一条笔记吧！',
  },
];

interface OnboardingTutorialProps {
  onComplete: () => void;
}

export function OnboardingTutorial({ onComplete }: OnboardingTutorialProps) {
  const { colors } = useThemeStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  const handleNext = () => {
    if (currentIndex < TUTORIALS.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = async () => {
    await AsyncStorage.setItem('hasSeenTutorial', 'true');
    onComplete();
  };

  const renderItem = ({ item }: { item: Tutorial }) => (
    <View style={[styles.slide, { width }]}>
      <Text style={styles.emoji}>{item.emoji}</Text>
      <Text style={[styles.title, { color: colors.text.primary }]}>
        {item.title}
      </Text>
      <Text style={[styles.description, { color: colors.text.secondary }]}>
        {item.description}
      </Text>
    </View>
  );

  const renderDots = () => (
    <View style={styles.dotsContainer}>
      {TUTORIALS.map((_, index) => {
        const inputRange = [
          (index - 1) * width,
          index * width,
          (index + 1) * width,
        ];

        const dotWidth = scrollX.interpolate({
          inputRange,
          outputRange: [8, 24, 8],
          extrapolate: 'clamp',
        });

        const opacity = scrollX.interpolate({
          inputRange,
          outputRange: [0.3, 1, 0.3],
          extrapolate: 'clamp',
        });

        return (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              { width: dotWidth, opacity, backgroundColor: colors.primary[600] },
            ]}
          />
        );
      })}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
        <Text style={[styles.skipText, { color: colors.text.tertiary }]}>
          跳过
        </Text>
      </TouchableOpacity>

      <Animated.FlatList
        ref={flatListRef}
        data={TUTORIALS}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onMomentumScrollEnd={(event) => {
          const index = Math.round(event.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
      />

      {renderDots()}

      <TouchableOpacity
        style={[styles.nextButton, { backgroundColor: colors.primary[600] }]}
        onPress={handleNext}
      >
        <Text style={[styles.nextText, { color: colors.text.inverse }]}>
          {currentIndex === TUTORIALS.length - 1 ? '开始使用' : '下一步'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skipButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  skipText: {
    fontSize: 16,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emoji: {
    fontSize: 120,
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  nextButton: {
    marginHorizontal: 40,
    marginBottom: 40,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextText: {
    fontSize: 18,
    fontWeight: '600',
  },
});
