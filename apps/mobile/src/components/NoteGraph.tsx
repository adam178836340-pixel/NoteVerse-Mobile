import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, Dimensions, Text, PanResponder } from 'react-native';
import Svg, { Circle, Line, Text as SvgText, G } from 'react-native-svg';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';
import { Note } from '../utils/database';
import { useThemeStore } from '../stores/themeStore';
import {
  generateGraphData,
  GraphNode,
  GraphEdge,
  getNodeColor,
  getEdgeColor,
  getEdgeWidth,
} from '../utils/graphUtils';

interface NoteGraphProps {
  notes: Note[];
  onNodePress?: (noteId: number) => void;
  serverGraphData?: { nodes: any[]; edges: any[] } | null;
  onLayoutChange?: (nodes: any[]) => Promise<void>;
}

export const NoteGraph: React.FC<NoteGraphProps> = React.memo(({ notes, onNodePress }) => {
  const { width, height } = Dimensions.get('window');
  const { colors, colorScheme } = useThemeStore();
  const [graphData, setGraphData] = useState<{
    nodes: GraphNode[];
    edges: GraphEdge[];
  }>({ nodes: [], edges: [] });
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const simulationRef = useRef<any>(null);

  useEffect(() => {
    if (notes.length === 0) {
      setGraphData({ nodes: [], edges: [] });
      return;
    }

    const data = generateGraphData(notes, 0.1);

    // Create force simulation
    const simulation = forceSimulation(data.nodes as any)
      .force(
        'link',
        forceLink(data.edges)
          .id((d: any) => d.id)
          .distance(100)
          .strength((d: any) => d.strength)
      )
      .force('charge', forceManyBody().strength(-300))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collide', forceCollide().radius((d: any) => d.size + 10));

    // Run simulation
    simulation.on('tick', () => {
      setGraphData({
        nodes: [...data.nodes],
        edges: [...data.edges],
      });
    });

    simulationRef.current = simulation;

    return () => {
      simulation.stop();
    };
  }, [notes, width, height]);

  // Pan responder for drag and zoom
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gestureState) => {
          setOffset(prev => ({
            x: prev.x + gestureState.dx,
            y: prev.y + gestureState.dy,
          }));
        },
      }),
    []
  );

  const handleNodePress = useCallback(
    (nodeId: number) => {
      if (onNodePress) {
        onNodePress(nodeId);
      }
    },
    [onNodePress]
  );

  if (notes.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.emptyText, { color: colors.text }]}>暂无笔记</Text>
        <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>创建笔记后将显示知识图谱</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]} {...panResponder.panHandlers}>
      <Svg width={width} height={height}>
        <G transform={`translate(${offset.x}, ${offset.y}) scale(${scale})`}>
          {/* Render edges */}
          {graphData.edges.map((edge, index) => {
            const sourceNode = graphData.nodes.find((n) => n.id === edge.source);
            const targetNode = graphData.nodes.find((n) => n.id === edge.target);

            if (!sourceNode || !targetNode || !sourceNode.x || !targetNode.x) {
              return null;
            }

            return (
              <Line
                key={`edge-${index}`}
                x1={sourceNode.x}
                y1={sourceNode.y}
                x2={targetNode.x}
                y2={targetNode.y}
                stroke={getEdgeColor(edge.strength)}
                strokeWidth={getEdgeWidth(edge.strength)}
              />
            );
          })}

          {/* Render nodes */}
          {graphData.nodes.map((node) => {
            if (!node.x || !node.y) return null;

            const color = getNodeColor(node.keywords.length);

            return (
              <G key={`node-${node.id}`}>
                <Circle
                  cx={node.x}
                  cy={node.y}
                  r={node.size}
                  fill={color}
                  stroke={colors.border}
                  strokeWidth={2}
                  onPress={() => handleNodePress(Number(node.id))}
                />
                <SvgText
                  x={node.x}
                  y={node.y + node.size + 15}
                  fontSize={12}
                  fill={colors.text}
                  textAnchor="middle"
                  fontWeight="500"
                >
                  {node.title.length > 15
                    ? node.title.substring(0, 12) + '...'
                    : node.title}
                </SvgText>
              </G>
            );
          })}
        </G>
      </Svg>

      {/* Legend */}
      <View style={[
        styles.legend,
        {
          backgroundColor: colorScheme === 'dark'
            ? 'rgba(31, 41, 55, 0.7)'
            : 'rgba(255, 255, 255, 0.7)',
          borderWidth: 1,
          borderColor: colors.border,
        }
      ]}>
        <Text style={[styles.legendTitle, { color: colors.text }]}>图例</Text>
        <View style={styles.legendItem}>
          <View style={[styles.legendCircle, { backgroundColor: '#9CA3AF' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>无关键词</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendCircle, { backgroundColor: '#60A5FA' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>1-2 关键词</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendCircle, { backgroundColor: '#3B82F6' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>3-4 关键词</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendCircle, { backgroundColor: '#1E40AF' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>5+ 关键词</Text>
        </View>
      </View>

      {/* Info */}
      <View style={[
        styles.info,
        {
          backgroundColor: colorScheme === 'dark'
            ? 'rgba(31, 41, 55, 0.7)'
            : 'rgba(255, 255, 255, 0.7)',
          borderWidth: 1,
          borderColor: colors.border,
        }
      ]}>
        <Text style={[styles.infoText, { color: colors.text }]}>
          节点: {graphData.nodes.length} | 连接: {graphData.edges.length}
        </Text>
        <Text style={[styles.infoSubtext, { color: colors.textSecondary }]}>点击节点查看详情 • 拖拽移动视图</Text>
      </View>
    </View>
  );
});

NoteGraph.displayName = 'NoteGraph';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
  legend: {
    position: 'absolute',
    top: 20,
    right: 20,
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  legendCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
  },
  info: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  infoSubtext: {
    fontSize: 12,
  },
});
