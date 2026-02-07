import React, { useEffect, useCallback, useState, Suspense } from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, Text, Alert } from 'react-native';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNoteStore } from '../stores/noteStore';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { apiClient } from '../services/apiClient';

// Lazy load the heavy Graph component (uses d3)
const NoteGraph = React.lazy(() => import('../components/NoteGraph').then(module => ({ default: module.NoteGraph })));

type GraphScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Graph'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface Props {
  navigation: GraphScreenNavigationProp;
}

export const GraphScreen: React.FC<Props> = ({ navigation }) => {
  const { notes, isLoading, initialize, initialized } = useNoteStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [serverGraphData, setServerGraphData] = useState<{ nodes: any[], edges: any[] } | null>(null);

  useEffect(() => {
    if (!initialized) {
      initialize();
    }
    loadGraphData();
  }, [initialized, initialize]);

  const loadGraphData = async () => {
    try {
      const data = await apiClient.getGraph();
      setServerGraphData(data);
    } catch (error) {
      // Failed to load graph data, falling back to local calculation
    }
  };

  const handleNodePress = useCallback(
    (noteId: number) => {
      navigation.navigate('NoteEditor', { noteId });
    },
    [navigation]
  );

  const handleAutoLink = async () => {
    try {
      setIsAnalyzing(true);
      const result = await apiClient.autoLink();
      Alert.alert('AI Analysis Complete', `Auto-linked ${result.linksCreated} related notes based on content analysis.`);
      // Refresh notes to see new links (if backend updates keywords/relations)
      initialize();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to run Auto-Link analysis');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLayoutSave = useCallback(async (nodes: any[]) => {
    try {
      const layoutData = nodes.map(n => ({
        id: n.id,
        x: Math.round(n.x),
        y: Math.round(n.y)
      }));
      await apiClient.saveLayout(layoutData);
    } catch (error) {
      console.error('Failed to save layout:', error);
    }
  }, []);

  if (isLoading && !initialized) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Suspense fallback={
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      }>
        <NoteGraph
          notes={notes}
          serverGraphData={serverGraphData}
          onNodePress={handleNodePress}
          onLayoutChange={handleLayoutSave}
        />
      </Suspense>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, isAnalyzing && styles.buttonDisabled]}
          onPress={handleAutoLink}
          disabled={isAnalyzing}
        >
          {isAnalyzing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Auto-Link AI Analysis</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  controls: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)', // Glass background
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  button: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
    flex: 1,
    alignItems: 'center',
    maxWidth: 200,
  },
  buttonDisabled: {
    backgroundColor: '#a5a6f6',
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default GraphScreen;
