/**
 * 相关推荐组件 - 写笔记时显示推荐
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { recommendRelatedNotes, RecommendedNote } from '../services/relatedRecommend';
import { Note } from '../utils/database';

interface RelatedRecommendProps {
  currentTitle: string;
  currentContent: string;
  allNotes: Note[];
  onNoteSelect?: (note: Note) => void;
}

const REASON_LABELS = {
  keyword: '🏷️ 关键词匹配',
  semantic: '🧠 语义相关',
  backlink: '🔗 互相链接',
  recent: '⏰ 最近更新',
};

export function RelatedRecommend({
  currentTitle,
  currentContent,
  allNotes,
  onNoteSelect
}: RelatedRecommendProps) {
  const [recommendations, setRecommendations] = useState<RecommendedNote[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRecommendations();
  }, [currentContent]);

  const loadRecommendations = async () => {
    if (currentContent.length < 10) {
      setRecommendations([]);
      return;
    }

    setLoading(true);
    try {
      const results = await recommendRelatedNotes(
        currentTitle,
        currentContent,
        allNotes,
        5
      );
      setRecommendations(results);
    } catch (error) {
      console.error('Load recommendations error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>💡 相关笔记推荐</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {recommendations.map((rec, index) => (
          <TouchableOpacity
            key={rec.note.id}
            style={styles.card}
            onPress={() => onNoteSelect?.(rec.note)}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.reason}>{REASON_LABELS[rec.reason]}</Text>
              <Text style={styles.similarity}>
                {Math.round(rec.similarity * 100)}%
              </Text>
            </View>

            <Text style={styles.title} numberOfLines={2}>
              {rec.note.title}
            </Text>

            {rec.matchedKeywords && rec.matchedKeywords.length > 0 && (
              <View style={styles.keywords}>
                {rec.matchedKeywords.slice(0, 3).map((kw, i) => (
                  <Text key={i} style={styles.keyword}>
                    {kw}
                  </Text>
                ))}
              </View>
            )}

            <Text style={styles.preview} numberOfLines={2}>
              {rec.note.content}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  header: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  card: {
    width: 200,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reason: {
    fontSize: 11,
    color: '#666',
  },
  similarity: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4a90e2',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  keywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  keyword: {
    fontSize: 10,
    color: '#4a90e2',
    backgroundColor: '#e8f4ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 4,
    marginBottom: 4,
  },
  preview: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
});
