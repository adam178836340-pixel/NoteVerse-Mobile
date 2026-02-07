import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { colors, spacing } from '../theme/colors';

interface Props {
  stats: {
    total: number;
    byKeyword: Record<string, number>;
    recentCount: number;
  };
}

export const KnowledgeStats: React.FC<Props> = ({ stats }) => {
  const topKeywords = Object.entries(stats.byKeyword)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📊 知识统计</Text>

      <View style={styles.statRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>总笔记数</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.recentCount}</Text>
          <Text style={styles.statLabel}>近7天新增</Text>
        </View>
      </View>

      {topKeywords.length > 0 && (
        <>
          <Text style={styles.subHeader}>🏷️ Top 5 领域</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {topKeywords.map(([keyword, count]) => (
              <View key={keyword} style={styles.keywordCard}>
                <Text style={styles.keywordName}>{keyword}</Text>
                <Text style={styles.keywordCount}>{count} 篇</Text>
              </View>
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    backgroundColor: colors.background.primary,
  },
  header: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  subHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
    backgroundColor: colors.primary[50],
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary[600],
  },
  statLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 4,
  },
  keywordCard: {
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    backgroundColor: colors.background.secondary,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border.light,
  },
  keywordName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  keywordCount: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
});
