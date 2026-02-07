import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useNoteStore } from '../stores/noteStore';
import { RootStackParamList } from '../types/navigation';
import { colors, spacing } from '../theme/colors';
import { MarkdownEditor } from '../components/MarkdownEditor';
import { RelatedNotes } from '../components/RelatedNotes';

type NoteEditorScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'NoteEditor'
>;

type NoteEditorScreenRouteProp = RouteProp<RootStackParamList, 'NoteEditor'>;

interface Props {
  navigation: NoteEditorScreenNavigationProp;
  route: NoteEditorScreenRouteProp;
}

export const NoteEditorScreen: React.FC<Props> = ({ navigation, route }) => {
  const { noteId } = route.params;
  const { getNote, createNote, updateNote, deleteNote, analyzeNote, getRelatedNotes } = useNoteStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [autoKeywords, setAutoKeywords] = useState('');
  const [relatedNotes, setRelatedNotes] = useState<Array<{ id: number; title: string; reason: 'backlink' | 'keyword' | 'recent' }>>([]);

  useEffect(() => {
    if (noteId) {
      const note = getNote(noteId);
      if (note) {
        setTitle(note.title);
        setContent(note.content);
        setKeywords(note.keywords);
      }
      // Load related notes
      const related = getRelatedNotes(noteId);
      setRelatedNotes(related);
    }
  }, [noteId, getNote, getRelatedNotes]);

  const handleSave = useCallback(async () => {
    if (!title.trim() && !content.trim()) {
      Alert.alert('提示', '标题和内容不能同时为空');
      return;
    }

    try {
      setIsSaving(true);

      let finalKeywords = keywords.trim();
      if (!finalKeywords && (title.trim() || content.trim())) {
        const aiKeywords = await analyzeNote(
          title.trim() || '无标题',
          content.trim()
        );
        finalKeywords = aiKeywords;
        setAutoKeywords(aiKeywords);
      }

      const noteData = {
        title: title.trim() || '无标题',
        content: content.trim(),
        keywords: finalKeywords,
      };

      if (noteId) {
        await updateNote(noteId, noteData);
      } else {
        await createNote(noteData);
      }

      navigation.goBack();
    } catch (error) {
      Alert.alert('错误', '保存失败，请重试');
      console.error('Save note error:', error);
    } finally {
      setIsSaving(false);
    }
  }, [noteId, title, content, keywords, analyzeNote, createNote, updateNote, navigation]);

  const handleDelete = useCallback(() => {
    if (!noteId) return;

    Alert.alert('确认删除', '确定要删除这条笔记吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNote(noteId);
            navigation.goBack();
          } catch (error) {
            Alert.alert('错误', '删除失败，请重试');
            console.error('Delete note error:', error);
          }
        },
      },
    ]);
  }, [noteId, deleteNote, navigation]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerButtons}>
          {noteId && (
            <TouchableOpacity onPress={handleDelete} style={styles.headerButton}>
              <Text style={styles.deleteButtonText}>删除</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={handleSave}
            disabled={isSaving}
            style={styles.headerButton}
          >
            <Text style={styles.saveButtonText}>
              {isSaving ? '保存中...' : '保存'}
            </Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, noteId, isSaving, handleSave, handleDelete]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.content}>
        <TextInput
          style={styles.titleInput}
          placeholder="标题"
          value={title}
          onChangeText={setTitle}
          placeholderTextColor={colors.text.tertiary}
          maxLength={100}
        />

        <MarkdownEditor
          value={content}
          onChangeText={setContent}
          placeholder="支持 Markdown 格式，点击工具栏快速插入..."
        />

        <View style={styles.footer}>
          <TextInput
            style={styles.keywordsInput}
            placeholder="关键词（用逗号分隔，留空自动生成）"
            value={keywords}
            onChangeText={setKeywords}
            placeholderTextColor={colors.text.tertiary}
          />
          {autoKeywords && !keywords && (
            <Text style={styles.autoKeywordsHint}>
              💡 将自动生成关键词: {autoKeywords}
            </Text>
          )}
        </View>

        <RelatedNotes
          notes={relatedNotes}
          onNotePress={(id) => navigation.push('NoteEditor', { noteId: id })}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  content: {
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    marginLeft: spacing.md,
  },
  saveButtonText: {
    color: colors.primary[600],
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButtonText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '600',
  },
  titleInput: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.light,
    backgroundColor: colors.background.secondary,
  },
  keywordsInput: {
    fontSize: 14,
    color: colors.text.secondary,
    padding: 0,
  },
  autoKeywordsHint: {
    fontSize: 12,
    color: colors.success,
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
});
