import React, { useEffect, useMemo } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNoteStore } from '../stores/noteStore';
import { useThemeStore } from '../stores/themeStore';
import { useFavoriteStore } from '../stores/favoriteStore';
import { NoteCard } from '../components/NoteCard';
import { KnowledgeStats } from '../components/KnowledgeStats';
import { DailyReview } from '../components/DailyReview';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { authService } from '../services/authService';
import { spacing, borderRadius } from '../theme/colors';

type NoteListScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'NoteList'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface Props {
  navigation: NoteListScreenNavigationProp;
}

export const NoteListScreen: React.FC<Props> = ({ navigation }) => {
  const { isLoading, initialize, initialized, syncNotes, isSyncing, lastSyncAt, searchQuery, setSearchQuery, getFilteredNotes, getStats, getRandomOldNote } = useNoteStore();
  const { colors, shadows, colorScheme, toggleTheme } = useThemeStore();
  const { pinned, isPinned } = useFavoriteStore();

  const stats = getStats();

  const filteredNotes = getFilteredNotes();

  // Sort notes: pinned first, then by updated date
  const sortedNotes = useMemo(() => {
    return [...filteredNotes].sort((a, b) => {
      const aPinned = isPinned(a.id);
      const bPinned = isPinned(b.id);

      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;

      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [filteredNotes, pinned, isPinned]);

  useEffect(() => {
    if (!initialized) {
      initialize();
    }
  }, [initialized, initialize]);

  const handleNotePress = (noteId: number) => {
    navigation.navigate('NoteEditor', { noteId });
  };

  const handleCreateNote = () => {
    navigation.navigate('NoteEditor', {});
  };

  const handleSync = async () => {
    if (!authService.isAuthenticated()) {
      Alert.alert('Not Logged In', 'Please login to sync your notes');
      return;
    }

    try {
      await syncNotes();
      Alert.alert('Success', 'Notes synced successfully!');
    } catch (error) {
      Alert.alert('Sync Failed', (error as Error).message);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await authService.logout();
            navigation.getParent()?.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          }
        }
      ]
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#F8FAFC',
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colorScheme === 'dark' ? 'rgba(20, 20, 30, 0.7)' : 'rgba(255, 255, 255, 0.8)',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
      borderRadius: 24,
      marginHorizontal: spacing.sm,
      marginTop: spacing.sm,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    topBarLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      color: colors.text.primary,
    },
    themeButton: {
      padding: spacing.sm,
      borderRadius: 20,
      backgroundColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
    },
    themeIcon: {
      fontSize: 20,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colorScheme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : 'rgba(255, 255, 255, 0.6)',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderRadius: 24,
      marginHorizontal: spacing.sm,
      marginTop: spacing.sm,
      borderWidth: 1,
      borderColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0,0,0,0.02)',
    },
    searchIcon: {
      fontSize: 20,
      marginRight: spacing.sm,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: colors.text.primary,
      padding: 0,
    },
    clearButton: {
      padding: spacing.sm,
    },
    clearButtonText: {
      fontSize: 18,
      color: colors.text.tertiary,
    },
    searchResultHeader: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: colorScheme === 'dark' ? 'rgba(99, 102, 241, 0.2)' : 'rgba(99, 102, 241, 0.1)',
      borderRadius: 16,
      marginHorizontal: spacing.sm,
      marginTop: spacing.sm,
    },
    searchResultText: {
      fontSize: 13,
      color: colors.primary[700],
      fontWeight: '500',
    },
    header: {
      backgroundColor: colorScheme === 'dark' ? 'rgba(20, 20, 30, 0.7)' : 'rgba(255, 255, 255, 0.8)',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderRadius: 20,
      marginHorizontal: spacing.sm,
      marginTop: spacing.sm,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    },
    syncInfo: {
      flex: 1,
    },
    syncText: {
      fontSize: 12,
      color: colors.text.secondary,
    },
    headerButtons: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    syncButton: {
      backgroundColor: '#6366F1',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      minWidth: 80,
      alignItems: 'center',
      shadowColor: '#6366F1',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
    },
    syncButtonDisabled: {
      opacity: 0.5,
    },
    syncButtonText: {
      color: colors.text.inverse,
      fontSize: 14,
      fontWeight: '600',
    },
    logoutButton: {
      backgroundColor: '#EF4444',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      shadowColor: '#EF4444',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
    },
    logoutButtonText: {
      color: colors.text.inverse,
      fontSize: 14,
      fontWeight: '600',
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background.secondary,
    },
    listContent: {
      paddingVertical: spacing.sm,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyState: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
    },
    emptyText: {
      fontSize: 18,
      color: colors.text.tertiary,
      marginBottom: spacing.sm,
    },
    emptySubtext: {
      fontSize: 14,
      color: colors.text.tertiary,
    },
    fab: {
      position: 'absolute',
      right: spacing.lg,
      bottom: spacing.lg,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: '#6366F1',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#6366F1',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 8,
    },
    fabIcon: {
      fontSize: 32,
      color: colors.text.inverse,
      fontWeight: '300',
    },
  });

  if (isLoading && !initialized) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary[600]} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Bar with Theme Toggle */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Text style={styles.title}>📝 NoteVerse</Text>
        </View>
        <TouchableOpacity onPress={toggleTheme} style={styles.themeButton}>
          <Text style={styles.themeIcon}>{colorScheme === 'dark' ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="搜索笔记（标题、内容、关键词）"
          placeholderTextColor={colors.text.tertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {authService.isAuthenticated() && (
        <View style={styles.header}>
          <View style={styles.syncInfo}>
            {lastSyncAt && (
              <Text style={styles.syncText}>
                Last sync: {new Date(lastSyncAt).toLocaleTimeString()}
              </Text>
            )}
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={[styles.syncButton, isSyncing && styles.syncButtonDisabled]}
              onPress={handleSync}
              disabled={isSyncing}
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.syncButtonText}>🔄 Sync</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Search Results Count */}
      {searchQuery.length > 0 && (
        <View style={styles.searchResultHeader}>
          <Text style={styles.searchResultText}>
            找到 {sortedNotes.length} 条笔记
          </Text>
        </View>
      )}

      <FlatList
        data={sortedNotes}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <NoteCard note={item} onPress={() => handleNotePress(item.id)} />
        )}
        contentContainerStyle={
          sortedNotes.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>暂无笔记</Text>
            <Text style={styles.emptySubtext}>点击下方 + 按钮创建第一条笔记</Text>
          </View>
        }
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={handleCreateNote}
        activeOpacity={0.8}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </View>
  );
};
