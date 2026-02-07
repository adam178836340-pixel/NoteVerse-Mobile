import React from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../theme/colors';

interface Props {
  content: string;
  onLinkPress: (title: string) => void;
}

export const WikiLinkRenderer: React.FC<Props> = ({ content, onLinkPress }) => {
  const parts: Array<{ text: string; isLink: boolean; title?: string }> = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(content)) !== null) {
    // Add text before link
    if (match.index > lastIndex) {
      parts.push({ text: content.slice(lastIndex, match.index), isLink: false });
    }
    // Add link
    parts.push({ text: match[1], isLink: true, title: match[1] });
    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < content.length) {
    parts.push({ text: content.slice(lastIndex), isLink: false });
  }

  return (
    <>
      {parts.map((part, index) =>
        part.isLink ? (
          <TouchableOpacity
            key={index}
            onPress={() => part.title && onLinkPress(part.title)}
          >
            <Text style={styles.link}>[[{part.text}]]</Text>
          </TouchableOpacity>
        ) : (
          <Text key={index} style={styles.text}>
            {part.text}
          </Text>
        )
      )}
    </>
  );
};

const styles = StyleSheet.create({
  text: {
    fontSize: 16,
    color: colors.text.primary,
  },
  link: {
    fontSize: 16,
    color: colors.primary[600],
    textDecorationLine: 'underline',
  },
});
