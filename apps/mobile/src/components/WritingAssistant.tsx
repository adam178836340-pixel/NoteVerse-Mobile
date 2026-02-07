/**
 * 写作助手组件
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import {
  expandIdea,
  improveSentence,
  generateOutline,
  WritingSuggestion,
} from '../services/writingAssistant';
import { Note } from '../utils/database';

interface WritingAssistantProps {
  currentText: string;
  allNotes: Note[];
  onInsertText?: (text: string) => void;
}

const SUGGESTION_ICONS = {
  expand: '📝',
  examples: '💡',
  questions: '❓',
  structure: '🏗️',
};

export function WritingAssistant({
  currentText,
  allNotes,
  onInsertText,
}: WritingAssistantProps) {
  const [suggestions, setSuggestions] = useState<WritingSuggestion[]>([]);
  const [showOutline, setShowOutline] = useState(false);
  const [outline, setOutline] = useState<string[]>([]);

  useEffect(() => {
    loadSuggestions();
  }, [currentText]);

  const loadSuggestions = async () => {
    if (currentText.length < 20) {
      setSuggestions([]);
      return;
    }

    try {
      const results = await expandIdea(currentText, allNotes);
      setSuggestions(results);
    } catch (error) {
      console.error('Load suggestions error:', error);
    }
  };

  const handleGenerateOutline = async () => {
    const topic = currentText.split('\n')[0] || '新笔记';
    const result = await generateOutline(topic);
    setOutline(result);
    setShowOutline(true);
  };

  const handleInsertOutline = () => {
    onInsertText?.(outline.join('\n'));
    setShowOutline(false);
  };

  if (suggestions.length === 0) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.outlineButton}
          onPress={handleGenerateOutline}
        >
          <Text style={styles.outlineButtonText}>✨ 生成大纲</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>✍️ 写作建议</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {suggestions.map((suggestion, index) => (
          <View key={index} style={styles.suggestionCard}>
            <Text style={styles.suggestionIcon}>
              {SUGGESTION_ICONS[suggestion.type]}
            </Text>
            <Text style={styles.suggestionText}>{suggestion.content}</Text>
            <View style={styles.confidenceBadge}>
              <Text style={styles.confidenceText}>
                {Math.round(suggestion.confidence * 100)}%
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={styles.outlineButton}
        onPress={handleGenerateOutline}
      >
        <Text style={styles.outlineButtonText}>✨ 生成大纲</Text>
      </TouchableOpacity>

      <Modal visible={showOutline} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>建议大纲</Text>

            <ScrollView style={styles.outlineContainer}>
              {outline.map((line, index) => (
                <Text key={index} style={styles.outlineLine}>
                  {line}
                </Text>
              ))}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => setShowOutline(false)}
              >
                <Text style={styles.modalButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handleInsertOutline}
              >
                <Text style={styles.modalButtonTextPrimary}>插入大纲</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  suggestionCard: {
    width: 220,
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
  suggestionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 13,
    color: '#555',
    lineHeight: 18,
    marginBottom: 8,
  },
  confidenceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confidenceText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4caf50',
  },
  outlineButton: {
    backgroundColor: '#4a90e2',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  outlineButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  outlineContainer: {
    maxHeight: 400,
  },
  outlineLine: {
    fontSize: 14,
    color: '#333',
    lineHeight: 24,
    fontFamily: 'monospace',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 6,
    backgroundColor: '#f0f0f0',
  },
  modalButtonPrimary: {
    backgroundColor: '#4a90e2',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  modalButtonTextPrimary: {
    color: '#fff',
  },
});
