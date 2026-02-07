/**
 * 知识问答组件 - 问答界面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { answerQuestion, suggestQuestions, QAResult } from '../services/knowledgeQA';
import { Note } from '../utils/database';

interface KnowledgeQAProps {
  allNotes: Note[];
  onNoteSelect?: (note: Note) => void;
}

export function KnowledgeQA({ allNotes, onNoteSelect }: KnowledgeQAProps) {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<QAResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [suggestions] = useState(() => suggestQuestions(allNotes));

  const handleAsk = async () => {
    if (!question.trim()) return;

    setLoading(true);
    try {
      const answer = await answerQuestion(question, allNotes);
      setResult(answer);
    } catch (error) {
      console.error('Answer question error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionPress = (suggestion: string) => {
    setQuestion(suggestion);
    handleAsk();
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔮 问问你的笔记</Text>
        <Text style={styles.subtitle}>
          在 {allNotes.length} 篇笔记中搜索答案
        </Text>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="输入你的问题..."
          value={question}
          onChangeText={setQuestion}
          multiline
          numberOfLines={2}
        />
        <TouchableOpacity
          style={[styles.askButton, !question.trim() && styles.askButtonDisabled]}
          onPress={handleAsk}
          disabled={!question.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.askButtonText}>提问</Text>
          )}
        </TouchableOpacity>
      </View>

      {suggestions.length > 0 && !result && (
        <View style={styles.suggestions}>
          <Text style={styles.suggestionsTitle}>试试这些问题：</Text>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={styles.suggestionChip}
              onPress={() => handleSuggestionPress(suggestion)}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {result && (
        <View style={styles.resultContainer}>
          <View style={styles.confidenceBadge}>
            <Text style={styles.confidenceText}>
              置信度: {Math.round(result.confidence * 100)}%
            </Text>
          </View>

          <Text style={styles.answer}>{result.answer}</Text>

          {result.sourceNotes.length > 0 && (
            <View style={styles.sources}>
              <Text style={styles.sourcesTitle}>来源笔记：</Text>
              {result.sourceNotes.map((source, index) => (
                <TouchableOpacity
                  key={source.note.id}
                  style={styles.sourceCard}
                  onPress={() => onNoteSelect?.(source.note)}
                >
                  <Text style={styles.sourceTitle}>{source.note.title}</Text>
                  <Text style={styles.sourceExcerpt} numberOfLines={2}>
                    {source.excerpt}
                  </Text>
                  <Text style={styles.sourceRelevance}>
                    相关度: {Math.round(source.relevance * 100)}%
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    marginTop: 12,
    borderRadius: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    minHeight: 44,
  },
  askButton: {
    backgroundColor: '#4a90e2',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    marginLeft: 12,
  },
  askButtonDisabled: {
    backgroundColor: '#ccc',
  },
  askButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  suggestions: {
    padding: 16,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  suggestionChip: {
    backgroundColor: '#e8f4ff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: '#4a90e2',
  },
  resultContainer: {
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  confidenceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 12,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4caf50',
  },
  answer: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 16,
  },
  sources: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  sourcesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  sourceCard: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4a90e2',
  },
  sourceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  sourceExcerpt: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginBottom: 6,
  },
  sourceRelevance: {
    fontSize: 11,
    color: '#4a90e2',
  },
});
