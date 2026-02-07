import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Text,
  Platform,
} from 'react-native';
import { colors, spacing, borderRadius } from '../theme/colors';

interface MarkdownEditorProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

interface MarkdownButton {
  label: string;
  icon: string;
  insert: (text: string, selectionStart: number) => { text: string; cursor: number };
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value,
  onChangeText,
  placeholder = '开始写作...',
}) => {
  const [selection, setSelection] = useState({ start: 0, end: 0 });

  const markdownButtons: MarkdownButton[] = [
    {
      label: '加粗',
      icon: 'B',
      insert: (text, pos) => {
        const before = text.slice(0, pos);
        const after = text.slice(pos);
        const newText = `${before}**粗体文字**${after}`;
        return { text: newText, cursor: pos + 2 };
      },
    },
    {
      label: '斜体',
      icon: 'I',
      insert: (text, pos) => {
        const before = text.slice(0, pos);
        const after = text.slice(pos);
        const newText = `${before}*斜体文字*${after}`;
        return { text: newText, cursor: pos + 1 };
      },
    },
    {
      label: '标题',
      icon: 'H',
      insert: (text, pos) => {
        const before = text.slice(0, pos);
        const after = text.slice(pos);
        const newText = `${before}\n## 标题\n${after}`;
        return { text: newText, cursor: pos + 4 };
      },
    },
    {
      label: '列表',
      icon: '•',
      insert: (text, pos) => {
        const before = text.slice(0, pos);
        const after = text.slice(pos);
        const newText = `${before}\n- 列表项\n${after}`;
        return { text: newText, cursor: pos + 3 };
      },
    },
    {
      label: '代码',
      icon: '<>',
      insert: (text, pos) => {
        const before = text.slice(0, pos);
        const after = text.slice(pos);
        const newText = `${before}\`代码\`${after}`;
        return { text: newText, cursor: pos + 1 };
      },
    },
    {
      label: '链接',
      icon: '🔗',
      insert: (text, pos) => {
        const before = text.slice(0, pos);
        const after = text.slice(pos);
        const newText = `${before}[链接文字](https://example.com)${after}`;
        return { text: newText, cursor: pos + 1 };
      },
    },
  ];

  const handleButtonPress = (button: MarkdownButton) => {
    const result = button.insert(value, selection.start);
    onChangeText(result.text);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.toolbar}
        contentContainerStyle={styles.toolbarContent}
      >
        {markdownButtons.map((button, index) => (
          <TouchableOpacity
            key={index}
            style={styles.toolbarButton}
            onPress={() => handleButtonPress(button)}
            activeOpacity={0.7}
          >
            <Text style={styles.toolbarButtonIcon}>{button.icon}</Text>
            <Text style={styles.toolbarButtonLabel}>{button.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TextInput
        style={styles.editor}
        value={value}
        onChangeText={onChangeText}
        onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        multiline
        textAlignVertical="top"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.hint}>
        <Text style={styles.hintText}>
          💡 支持 Markdown：**粗体** *斜体* `代码` [链接](url) ## 标题 - 列表
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  toolbar: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
    backgroundColor: colors.background.secondary,
    maxHeight: 70,
  },
  toolbarContent: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  toolbarButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border.light,
    minWidth: 60,
  },
  toolbarButtonIcon: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary[600],
    marginBottom: 2,
  },
  toolbarButtonLabel: {
    fontSize: 10,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  editor: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: colors.text.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  hint: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary[50],
    borderTopWidth: 1,
    borderTopColor: colors.border.light,
  },
  hintText: {
    fontSize: 11,
    color: colors.primary[700],
    lineHeight: 16,
  },
});
