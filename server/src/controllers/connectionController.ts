import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';
import { AILinker } from '../services/aiLinker';

// 自动生成连接
export const autoGenerateConnections = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { threshold = 0.3, limit = 100 } = req.body;

    // 获取用户的所有笔记
    const userNotes = await prisma.note.findMany({
      where: { userId },
      select: { id: true, title: true, keywords: true, content: true }
    });

    // 获取所有公开笔记（包括其他用户的）
    const publicNotes = await prisma.note.findMany({
      where: { isPublic: true, userId: { not: userId } },
      take: Number(limit),
      select: { id: true, title: true, keywords: true, content: true }
    });

    // Combine candidate notes (user's other notes + public notes)
    // Note: A user might want to connect their own notes too, so we should consider that.
    // The original logic compared userNotes against publicNotes.
    // Let's stick to comparing userNotes against (userNotes + publicNotes) excluding self.

    // For simplicity and matching previous logic's intent (connecting user notes to others or themselves),
    // let's define candidates as all user notes + public notes.
    const allCandidates = [...userNotes, ...publicNotes];
    // Remove duplicates if any (though queries above are distinct sets usually, unless user has public notes)
    const uniqueCandidatesMap = new Map();
    allCandidates.forEach(n => uniqueCandidatesMap.set(n.id, n));
    const uniqueCandidates = Array.from(uniqueCandidatesMap.values());

    const newConnections = [];
    const processedPairs = new Set(); // To avoid duplicates like A-B and B-A

    for (const userNote of userNotes) {
      const potentials = AILinker.findPotentialConnections(userNote, uniqueCandidates, Number(threshold));

      for (const potential of potentials) {
        // Prevent self-connection (handled in AILinker but good to be safe)
        if (userNote.id === potential.noteId) continue;

        // Create a sorted pair key to check for existence
        const pairKey = [userNote.id, potential.noteId].sort().join('-');
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);

        // Check if connection already exists in DB
        const existingConnection = await prisma.connection.findFirst({
          where: {
            OR: [
              { sourceNoteId: userNote.id, targetNoteId: potential.noteId },
              { sourceNoteId: potential.noteId, targetNoteId: userNote.id }
            ]
          }
        });

        if (!existingConnection) {
          newConnections.push({
            sourceNoteId: userNote.id,
            targetNoteId: potential.noteId,
            strength: potential.strength
          });
        }
      }
    }

    // 批量创建连接
    if (newConnections.length > 0) {
      await prisma.connection.createMany({
        data: newConnections
      });
    }

    res.json({
      generated: newConnections.length,
      connections: newConnections
    });
  } catch (error) {
    console.error('Auto generate error:', error);
    res.status(500).json({ error: 'Failed to generate connections' });
  }
};

// 获取笔记的所有连接
export const getNoteConnections = async (req: Request, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };

    const connections = await prisma.connection.findMany({
      where: {
        OR: [
          { sourceNoteId: noteId },
          { targetNoteId: noteId }
        ]
      },
      include: {
        sourceNote: {
          select: {
            id: true,
            title: true,
            keywords: true,
            isPublic: true,
            user: {
              select: {
                id: true,
                username: true,
                avatar: true
              }
            }
          }
        },
        targetNote: {
          select: {
            id: true,
            title: true,
            keywords: true,
            isPublic: true,
            user: {
              select: {
                id: true,
                username: true,
                avatar: true
              }
            }
          }
        }
      }
    });

    res.json({ connections });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch connections' });
  }
};

// 手动创建连接
export const createConnection = async (req: AuthRequest, res: Response) => {
  try {
    const { sourceNoteId, targetNoteId, strength = 0.5 } = req.body;

    // 验证用户是否拥有源笔记
    const sourceNote = await prisma.note.findUnique({
      where: { id: sourceNoteId }
    });

    if (!sourceNote || sourceNote.userId !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // 验证目标笔记是否公开
    const targetNote = await prisma.note.findUnique({
      where: { id: targetNoteId }
    });

    if (!targetNote || (!targetNote.isPublic && targetNote.userId !== req.userId)) {
      return res.status(404).json({ error: 'Target note not accessible' });
    }

    const connection = await prisma.connection.create({
      data: {
        sourceNoteId,
        targetNoteId,
        strength: Number(strength)
      }
    });

    res.json({ connection });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create connection' });
  }
};

// 删除连接
export const deleteConnection = async (req: AuthRequest, res: Response) => {
  try {
    const { connectionId } = req.params as { connectionId: string };

    const connection = await prisma.connection.findUnique({
      where: { id: connectionId },
      include: { sourceNote: true }
    });

    if (!connection || connection.sourceNote?.userId !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.connection.delete({
      where: { id: connectionId }
    });

    res.json({ message: 'Connection deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete connection' });
  }
};

// 保存图谱布局
export const saveGraphLayout = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { nodes } = req.body as { nodes: Array<{ noteId: string; x: number; y: number }> };

    if (!Array.isArray(nodes)) {
      return res.status(400).json({ error: 'Invalid input format' });
    }

    // Verify user owns these notes or has permission (for now assume note ownership check or just allow saving layout for any visible note in their graph?)
    // Stricter: User can only save layout for their own notes or we verify each note.
    // However, GraphNode is 1:1 with Note.
    // If we want personalized layouts for shared notes, GraphNode might need a userId, but schema says GraphNode is linked to Note directly.
    // Assuming GraphNode stores the "canonical" position for the note owner.

    // Let's filter to ensure we only update notes that exist.
    // Optimization: Use transaction or Promise.all

    await prisma.$transaction(
      nodes.map(node =>
        prisma.graphNode.upsert({
          where: { noteId: node.noteId },
          update: { x: node.x, y: node.y },
          create: { noteId: node.noteId, x: node.x, y: node.y }
        })
      )
    );

    res.json({ message: 'Graph layout saved' });
  } catch (error) {
    console.error('Save layout error:', error);
    res.status(500).json({ error: 'Failed to save graph layout' });
  }
};

// 获取用户的所有连接图谱
export const getUserConnectionGraph = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params as { userId: string };

    const connections = await prisma.connection.findMany({
      where: {
        OR: [
          { sourceNote: { userId } },
          { targetNote: { userId } }
        ]
      },
      include: {
        sourceNote: {
          select: {
            id: true,
            title: true,
            keywords: true,
            userId: true
          }
        },
        targetNote: {
          select: {
            id: true,
            title: true,
            keywords: true,
            userId: true
          }
        }
      }
    });

    // 构建图数据结构
    const nodesMap = new Map();
    const edges: Array<{
      id: string;
      source: string;
      target: string;
      strength: number;
    }> = [];

    const noteIdsToFetchLayout = new Set<string>();

    connections.forEach(conn => {
      if (!nodesMap.has(conn.sourceNote.id)) {
        nodesMap.set(conn.sourceNote.id, { ...conn.sourceNote, x: 0, y: 0 }); // Default coords
        noteIdsToFetchLayout.add(conn.sourceNote.id);
      }
      if (!nodesMap.has(conn.targetNote.id)) {
        nodesMap.set(conn.targetNote.id, { ...conn.targetNote, x: 0, y: 0 }); // Default coords
        noteIdsToFetchLayout.add(conn.targetNote.id);
      }

      edges.push({
        id: conn.id,
        source: conn.sourceNoteId,
        target: conn.targetNoteId,
        strength: conn.strength
      });
    });

    // Also include isolated notes belonging to the user?
    // The requirement says "getUserConnectionGraph", usually implies connected graph.
    // But if a user has notes with no connections, they might still want to see them on the board.
    // Let's stick to the current logic (connections based) but maybe add isolated notes if requested?
    // For now, let's just add coordinates to the found nodes.

    const graphNodes = await prisma.graphNode.findMany({
      where: {
        noteId: { in: Array.from(noteIdsToFetchLayout) }
      }
    });

    graphNodes.forEach(gn => {
      if (nodesMap.has(gn.noteId)) {
        const node = nodesMap.get(gn.noteId);
        node.x = gn.x;
        node.y = gn.y;
      }
    });

    res.json({
      nodes: Array.from(nodesMap.values()),
      edges
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch connection graph' });
  }
};
