import React, { useEffect, useMemo, useState, useCallback, Suspense } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity, Modal } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNoteStore } from '../stores/noteStore';
import { notesToUniverseData } from '../utils/universeUtils';
import { RootStackParamList } from '../types/navigation';
import { apiClient } from '../services/apiClient';
import { perfMonitor } from '../utils/performanceMonitor';

// Lazy load the heavy 3D component
const Universe3D = React.lazy(() => import('../components/Universe3D'));

type UniverseScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Main'
>;

interface Props {
  navigation: UniverseScreenNavigationProp;
}

export const UniverseScreen: React.FC<Props> = ({ navigation }) => {
  const { notes, isLoading, initialize, initialized } = useNoteStore();
  const [selectedPlanetId, setSelectedPlanetId] = useState<number | undefined>();
  const [autoRotate, setAutoRotate] = useState(true);
  const [showInfo, setShowInfo] = useState(false);
  const [serverGraphData, setServerGraphData] = useState<{ nodes: any[]; edges: any[] } | null>(null);

  useEffect(() => {
    if (!initialized) {
      initialize();
    }
  }, [initialized, initialize]);

  useEffect(() => {
    const fetchGraph = async () => {
      try {
        perfMonitor.mark('fetchGraph_start');
        const data = await apiClient.getGraph();
        setServerGraphData(data);
        perfMonitor.mark('fetchGraph_end');
      } catch (error) {
        // Failed to fetch server graph, falling back to local calculation
      }
    };

    if (initialized) {
      fetchGraph();
    }
  }, [initialized]);

  const universeData = useMemo(() => {
    perfMonitor.mark('universeCalc_start');
    // Map server edges if available
    const serverConnections = serverGraphData?.edges?.map((edge: any) => ({
      source: edge.source,
      target: edge.target,
      strength: edge.weight || edge.strength || 1
    }));

    const data = notesToUniverseData(notes, serverConnections);
    perfMonitor.mark('universeCalc_end');
    return data;
  }, [notes, serverGraphData]);

  const [showPlanetDetail, setShowPlanetDetail] = useState(false);

  const handlePlanetPress = useCallback(
    (noteId: number) => {
      setSelectedPlanetId(noteId);
      setShowPlanetDetail(true);
    },
    []
  );

  const handleEditNote = useCallback(() => {
    if (selectedPlanetId) {
      setShowPlanetDetail(false);
      navigation.navigate('NoteEditor', { noteId: selectedPlanetId });
    }
  }, [selectedPlanetId, navigation]);

  const handleClosePlanetDetail = useCallback(() => {
    setShowPlanetDetail(false);
    setSelectedPlanetId(undefined);
  }, []);

  const toggleAutoRotate = useCallback(() => {
    setAutoRotate(prev => !prev);
  }, []);

  const toggleShowInfo = useCallback(() => {
    setShowInfo(prev => !prev);
  }, []);

  const closeInfo = useCallback(() => {
    setShowInfo(false);
  }, []);

  const selectedNote = useMemo(() => {
    if (!selectedPlanetId) return null;
    return notes.find(n => n.id === selectedPlanetId);
  }, [selectedPlanetId, notes]);

  const relatedNotes = useMemo(() => {
    if (!selectedNote) return [];
    const selectedKeywords = selectedNote.keywords.toLowerCase().split(',').map(k => k.trim());
    return notes
      .filter(n => n.id !== selectedNote.id)
      .map(note => {
        const noteKeywords = note.keywords.toLowerCase().split(',').map(k => k.trim());
        const commonKeywords = selectedKeywords.filter(k => noteKeywords.includes(k));
        return { note, similarity: commonKeywords.length };
      })
      .filter(item => item.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5)
      .map(item => item.note);
  }, [selectedNote, notes]);

  if (isLoading && !initialized) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>正在初始化宇宙...</Text>
      </View>
    );
  }

  if (notes.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyTitle}>🌌</Text>
        <Text style={styles.emptyText}>你的知识宇宙还是空的</Text>
        <Text style={styles.emptySubtext}>创建一些笔记，看它们变成星球吧！</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Suspense fallback={
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.loadingText}>加载宇宙引擎...</Text>
        </View>
      }>
        <Universe3D
          planets={universeData.planets}
          connections={universeData.connections}
          onPlanetPress={handlePlanetPress}
          selectedPlanetId={selectedPlanetId}
          autoRotate={autoRotate}
        />
      </Suspense>

      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={toggleAutoRotate}
        >
          <Text style={styles.controlButtonText}>
            {autoRotate ? '⏸️ 暂停' : '▶️ 旋转'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={toggleShowInfo}
        >
          <Text style={styles.controlButtonText}>ℹ️ 说明</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{universeData.planets.length}</Text>
          <Text style={styles.statLabel}>星球</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{universeData.connections.length}</Text>
          <Text style={styles.statLabel}>连接</Text>
        </View>
      </View>

      <Modal
        visible={showInfo}
        transparent
        animationType="fade"
        onRequestClose={closeInfo}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>🌌 知识宇宙说明</Text>
            <View style={styles.infoSection}>
              <Text style={styles.infoTitle}>✨ 星球特性</Text>
              <Text style={styles.infoText}>• 每个笔记 = 一颗星球</Text>
              <Text style={styles.infoText}>• 星球大小 = 内容长度</Text>
              <Text style={styles.infoText}>• 星球颜色 = 关键词类别</Text>
            </View>
            <View style={styles.infoSection}>
              <Text style={styles.infoTitle}>🔗 连接关系</Text>
              <Text style={styles.infoText}>• 光线连接 = 笔记关联</Text>
              <Text style={styles.infoText}>• 亮度 = 关联强度</Text>
              <Text style={styles.infoText}>• 相关笔记会自动聚集</Text>
            </View>
            <View style={styles.infoSection}>
              <Text style={styles.infoTitle}>🎮 操作方式</Text>
              <Text style={styles.infoText}>• 点击星球 = 打开笔记</Text>
              <Text style={styles.infoText}>• 自动旋转查看全景</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={closeInfo}
            >
              <Text style={styles.closeButtonText}>关闭</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 星球详情弹窗 */}
      <Modal
        visible={showPlanetDetail && !!selectedNote}
        transparent
        animationType="slide"
        onRequestClose={handleClosePlanetDetail}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.planetDetailModal}>
            <View style={styles.planetDetailHeader}>
              <Text style={styles.planetDetailTitle}>🌟 {selectedNote?.title}</Text>
              <TouchableOpacity onPress={handleClosePlanetDetail}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.planetDetailContent}>
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>📝 内容预览</Text>
                <Text style={styles.detailText} numberOfLines={4}>
                  {selectedNote?.content || '暂无内容'}
                </Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>🏷️ 关键词</Text>
                <View style={styles.keywordContainer}>
                  {selectedNote?.keywords.split(',').map((keyword, idx) => (
                    <View key={idx} style={styles.keywordTag}>
                      <Text style={styles.keywordText}>{keyword.trim()}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {relatedNotes.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>🔗 相关笔记 ({relatedNotes.length})</Text>
                  {relatedNotes.map(note => (
                    <TouchableOpacity
                      key={note.id}
                      style={styles.relatedNoteItem}
                      onPress={() => {
                        setSelectedPlanetId(note.id);
                      }}
                    >
                      <Text style={styles.relatedNoteTitle}>• {note.title}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>⏰ 时间</Text>
                <Text style={styles.detailText}>
                  创建: {selectedNote?.createdAt ? new Date(selectedNote.createdAt).toLocaleDateString('zh-CN') : '-'}
                </Text>
                <Text style={styles.detailText}>
                  更新: {selectedNote?.updatedAt ? new Date(selectedNote.updatedAt).toLocaleDateString('zh-CN') : '-'}
                </Text>
              </View>
            </View>

            <View style={styles.planetDetailActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.editButton]}
                onPress={handleEditNote}
              >
                <Text style={styles.actionButtonText}>✏️ 编辑笔记</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.cancelButton]}
                onPress={handleClosePlanetDetail}
              >
                <Text style={styles.actionButtonText}>返回</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A', // Deep Nebula
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#94A3B8', // Slate 400
  },
  emptyTitle: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F8FAFC', // Slate 50
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#94A3B8',
  },
  controls: {
    position: 'absolute',
    top: 50, // Moved down for safe area
    right: 16,
    flexDirection: 'column',
    gap: 12,
  },
  controlButton: {
    backgroundColor: 'rgba(30, 41, 59, 0.6)', // Glass
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)', // Web support
  },
  controlButtonText: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)', // Glass
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#818CF8', // Indigo 400
  },
  statLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)', // Darker overlay
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)', // Glass modal
    borderRadius: 24,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.5)',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 20,
    textAlign: 'center',
  },
  infoSection: {
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6366f1',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#d1d5db',
    marginBottom: 4,
    lineHeight: 20,
  },
  closeButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  planetDetailModal: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)', // Deep Nebula Glass
    borderRadius: 24,
    width: '90%',
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.5)',
    overflow: 'hidden',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  planetDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(99, 102, 241, 0.2)',
  },
  planetDetailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F8FAFC',
    flex: 1,
  },
  closeIcon: {
    fontSize: 24,
    color: '#94A3B8',
    paddingLeft: 12,
  },
  planetDetailContent: {
    padding: 20,
    maxHeight: 400,
  },
  detailSection: {
    marginBottom: 20,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#818CF8', // Indigo 400
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailText: {
    fontSize: 15,
    color: '#E2E8F0', // Slate 200
    lineHeight: 24,
    marginBottom: 4,
  },
  keywordContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keywordTag: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  keywordText: {
    fontSize: 12,
    color: '#A5B4FC',
    fontWeight: '500',
  },
  relatedNoteItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  relatedNoteTitle: {
    fontSize: 14,
    color: '#E2E8F0',
  },
  planetDetailActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(99, 102, 241, 0.2)',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  editButton: {
    backgroundColor: '#6366f1',
  },
  cancelButton: {
    backgroundColor: 'rgba(75, 85, 99, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default UniverseScreen;
