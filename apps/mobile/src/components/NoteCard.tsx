import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Note } from '../utils/database';
import { useThemeStore } from '../stores/themeStore';
import { useFavoriteStore } from '../stores/favoriteStore';
import { spacing, borderRadius } from '../theme/colors';

interface NoteCardProps {
  note: Note;
  onPress: () => void;
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getPreview = (content: string, maxLength: number = 100) => {
  if (content.length <= maxLength) return content;
  return content.substring(0, maxLength) + '...';
};

export const NoteCard: React.FC<NoteCardProps> = React.memo(({ note, onPress }) => {
  const { colors, shadows } = useThemeStore();
  const { isPinned, isFavorite, togglePin, toggleFavorite } = useFavoriteStore();

  const formattedDate = useMemo(() => formatDate(note.updatedAt), [note.updatedAt]);
  const preview = useMemo(() => getPreview(note.content), [note.content]);
  const keywords = useMemo(() =>
    note.keywords ? note.keywords.split(',').map(k => k.trim()) : [],
    [note.keywords]
  );

  const pinned = isPinned(note.id);
  const favorite = isFavorite(note.id);

  const handlePinToggle = (e: any) => {
    e.stopPropagation();
    togglePin(note.id);
  };

  const handleFavoriteToggle = (e: any) => {
    e.stopPropagation();
    toggleFavorite(note.id);
  };

  const styles = StyleSheet.create({
    card: {
      backgroundColor: colors.background.card,
      borderRadius: 16, // Soft corners (16-24)
      padding: spacing.md,
      marginHorizontal: spacing.md,
      marginVertical: spacing.sm,
      borderWidth: 1,
      borderColor: pinned ? colors.primary[400] : (colors.border.light + '40'), // Subtle border
      ...shadows.md,
      // Glassmorphism hint for unpinned cards if theme allows, but solid for readability usually better
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: spacing.sm,
    },
    titleContainer: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    title: {
      flex: 1,
      fontSize: 19,
      fontWeight: '700',
      color: colors.text.primary,
      letterSpacing: -0.3,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.xs,
    },
    actionButton: {
      padding: spacing.xs,
    },
    actionIcon: {
      fontSize: 20,
    },
    content: {
      fontSize: 15,
      color: colors.text.secondary,
      lineHeight: 22,
      marginBottom: spacing.md,
    },
    keywordsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginBottom: spacing.sm,
      gap: 6,
    },
    keywordTag: {
      backgroundColor: colors.primary[100],
      borderRadius: borderRadius.full,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderWidth: 1,
      borderColor: colors.primary[200],
    },
    keywordText: {
      fontSize: 11,
      color: colors.primary[700],
      fontWeight: '600',
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    date: {
      fontSize: 12,
      color: colors.text.tertiary,
      fontWeight: '500',
    },
    badges: {
      flexDirection: 'row',
      gap: spacing.xs,
    },
    badge: {
      fontSize: 16,
    },
  });

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          {pinned && <Text style={styles.badge}>📌</Text>}
          <Text style={styles.title} numberOfLines={1}>
            {note.title || '无标题'}
          </Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={handlePinToggle} style={styles.actionButton}>
            <Text style={styles.actionIcon}>{pinned ? '📌' : '📍'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleFavoriteToggle} style={styles.actionButton}>
            <Text style={styles.actionIcon}>{favorite ? '⭐' : '☆'}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.content} numberOfLines={3}>
        {preview}
      </Text>
      {keywords.length > 0 && (
        <View style={styles.keywordsContainer}>
          {keywords.map((keyword, index) => (
            <View key={index} style={styles.keywordTag}>
              <Text style={styles.keywordText}>{keyword}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={styles.footer}>
        <Text style={styles.date}>{formattedDate}</Text>
        <View style={styles.badges}>
          {favorite && <Text style={styles.badge}>⭐</Text>}
        </View>
      </View>
    </TouchableOpacity>
  );
});

NoteCard.displayName = 'NoteCard';
