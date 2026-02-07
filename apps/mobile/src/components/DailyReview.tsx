import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { colors, spacing } from '../theme/colors';
import type { Note } from '../stores/noteStore';

interface Props {
  getRandomNote: () => Note | null;
  onNotePress: (id: number) => void;
}

export const DailyReview: React.FC<Props> = ({ getRandomNote, onNotePress }) => {
  const [note, setNote] = useState<Note | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    const randomNote = getRandomNote();
    if (randomNote) {
      setNote(randomNote);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, []);

  const handleRefresh = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      const newNote = getRandomNote();
      setNote(newNote);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    });
  };

  if (!note) return null;

  const daysAgo = Math.floor(
    (Date.now() - new Date(note.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <View style={styles.header}>
        <Text style={styles.headerText}>💭 每日回顾</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshText}>🔄 换一篇</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.noteCard}
        onPress={() => onNotePress(note.id)}
        activeOpacity={0.7}
      >
        <Text style={styles.daysAgo}>{daysAgo} 天前</Text>
        <Text style={styles.title} numberOfLines={2}>
          {note.title}
        </Text>
        <Text style={styles.preview} numberOfLines={3}>
          {note.content}
        </Text>
        {note.keywords && (
          <Text style={styles.keywords} numberOfLines={1}>
            🏷️ {note.keywords}
          </Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
  },
  refreshButton: {
    padding: spacing.xs,
  },
  refreshText: {
    fontSize: 14,
    color: colors.primary[600],
  },
  noteCard: {
    padding: spacing.md,
    backgroundColor: colors.primary[50],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  daysAgo: {
    fontSize: 12,
    color: colors.primary[600],
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  preview: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  keywords: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: spacing.sm,
  },
});
