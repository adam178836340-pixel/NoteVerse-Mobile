import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { colors, spacing } from '../theme/colors';

interface RelatedNote {
  id: number;
  title: string;
  reason: 'backlink' | 'keyword' | 'recent';
}

interface Props {
  notes: RelatedNote[];
  onNotePress: (id: number) => void;
}

export const RelatedNotes: React.FC<Props> = ({ notes, onNotePress }) => {
  if (notes.length === 0) return null;

  const getReasonIcon = (reason: RelatedNote['reason']) => {
    switch (reason) {
      case 'backlink': return '🔗';
      case 'keyword': return '🏷️';
      case 'recent': return '🕒';
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📚 相关笔记</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {notes.map((note) => (
          <TouchableOpacity
            key={note.id}
            style={styles.noteCard}
            onPress={() => onNotePress(note.id)}
          >
            <Text style={styles.icon}>{getReasonIcon(note.reason)}</Text>
            <Text style={styles.title} numberOfLines={2}>{note.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    backgroundColor: colors.background.secondary,
    borderTopWidth: 1,
    borderTopColor: colors.border.light,
  },
  header: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  noteCard: {
    width: 120,
    padding: spacing.sm,
    marginRight: spacing.sm,
    backgroundColor: colors.background.primary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.light,
  },
  icon: {
    fontSize: 20,
    marginBottom: 4,
  },
  title: {
    fontSize: 12,
    color: colors.text.primary,
    fontWeight: '500',
  },
});
