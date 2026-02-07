/**
 * 智能摘要组件 - 显示笔记摘要
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { generateSmartSummary } from '../services/smartSummary';

interface SmartSummaryProps {
  content: string;
  maxLength?: number;
  onSummaryGenerated?: (summary: string) => void;
}

export function SmartSummary({ content, maxLength = 200, onSummaryGenerated }: SmartSummaryProps) {
  const [summary, setSummary] = useState<string>('');
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    generateSummary();
  }, [content]);

  const generateSummary = async () => {
    if (!content || content.length <= maxLength) return;

    setLoading(true);
    try {
      const result = await generateSmartSummary(content, maxLength);
      setSummary(result.summary);
      setKeyPoints(result.keyPoints);
      onSummaryGenerated?.(result.summary);
    } catch (error) {
      console.error('Generate summary error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!content || content.length <= maxLength) {
    return null;
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#666" />
        <Text style={styles.loadingText}>生成摘要中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🤖 AI 摘要</Text>
        <TouchableOpacity onPress={() => setExpanded(!expanded)}>
          <Text style={styles.toggle}>{expanded ? '收起' : '展开'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.summary}>{summary}</Text>

      {expanded && keyPoints.length > 0 && (
        <View style={styles.keyPoints}>
          <Text style={styles.keyPointsTitle}>关键要点：</Text>
          {keyPoints.map((point, index) => (
            <Text key={index} style={styles.keyPoint}>
              • {point}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0f8ff',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4a90e2',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  toggle: {
    fontSize: 12,
    color: '#4a90e2',
  },
  summary: {
    fontSize: 13,
    color: '#555',
    lineHeight: 20,
  },
  keyPoints: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  keyPointsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
  },
  keyPoint: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
    marginBottom: 4,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 12,
    color: '#666',
  },
});
