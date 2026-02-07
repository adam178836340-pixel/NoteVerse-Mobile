/**
 * 网页剪藏组件
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { clipWebPage, ClippedContent } from '../services/webClipper';

interface WebClipperProps {
  onClipped?: (content: ClippedContent) => void;
}

export function WebClipper({ onClipped }: WebClipperProps) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<ClippedContent | null>(null);

  const handleClip = async () => {
    if (!url.trim()) {
      Alert.alert('错误', '请输入网页 URL');
      return;
    }

    // 验证 URL 格式
    if (!isValidUrl(url)) {
      Alert.alert('错误', '请输入有效的 URL（以 http:// 或 https:// 开头）');
      return;
    }

    setLoading(true);
    try {
      const clipped = await clipWebPage(url);
      setPreview(clipped);
    } catch (error) {
      Alert.alert('剪藏失败', (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (preview) {
      onClipped?.(preview);
      setPreview(null);
      setUrl('');
    }
  };

  const handleCancel = () => {
    setPreview(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🌐 网页剪藏</Text>
        <Text style={styles.subtitle}>保存网页内容到笔记</Text>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="输入网页 URL (https://...)"
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          keyboardType="url"
          editable={!loading}
        />
        <TouchableOpacity
          style={[styles.clipButton, loading && styles.clipButtonDisabled]}
          onPress={handleClip}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.clipButtonText}>剪藏</Text>
          )}
        </TouchableOpacity>
      </View>

      {preview && (
        <ScrollView style={styles.preview}>
          <Text style={styles.previewTitle}>{preview.title}</Text>

          {preview.author && (
            <Text style={styles.metadata}>作者: {preview.author}</Text>
          )}

          {preview.publishDate && (
            <Text style={styles.metadata}>
              发布: {new Date(preview.publishDate).toLocaleDateString()}
            </Text>
          )}

          <View style={styles.keywords}>
            {preview.keywords.map((kw, index) => (
              <View key={index} style={styles.keyword}>
                <Text style={styles.keywordText}>{kw}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.excerpt}>{preview.excerpt}</Text>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
              <Text style={styles.cancelButtonText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>保存为笔记</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      <View style={styles.tips}>
        <Text style={styles.tipsTitle}>💡 使用提示：</Text>
        <Text style={styles.tip}>• 支持保存文章、博客、新闻等网页内容</Text>
        <Text style={styles.tip}>• 自动提取标题、作者和关键词</Text>
        <Text style={styles.tip}>• 内容将转换为 Markdown 格式</Text>
      </View>
    </View>
  );
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#333',
  },
  clipButton: {
    backgroundColor: '#4a90e2',
    paddingHorizontal: 20,
    borderRadius: 8,
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 80,
  },
  clipButtonDisabled: {
    backgroundColor: '#ccc',
  },
  clipButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  preview: {
    flex: 1,
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  previewTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  metadata: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  keywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 12,
  },
  keyword: {
    backgroundColor: '#e8f4ff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  keywordText: {
    fontSize: 12,
    color: '#4a90e2',
    fontWeight: '500',
  },
  excerpt: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    marginRight: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#4a90e2',
    alignItems: 'center',
    marginLeft: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  tips: {
    padding: 16,
    backgroundColor: '#fff',
    marginTop: 12,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  tip: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
    marginBottom: 4,
  },
});
