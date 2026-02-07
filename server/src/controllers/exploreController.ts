import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

// 探索公开笔记
export const explorePublicNotes = async (req: Request, res: Response) => {
  try {
    const { category, sort = 'popular', limit = 20, offset = 0 } = req.query as {
      category?: string;
      sort?: string;
      limit?: string;
      offset?: string;
    };

    const whereClause: any = { isPublic: true };
    if (category) {
      whereClause.keywords = { contains: category as string };
    }

    const orderBy: any = {};
    switch (sort) {
      case 'popular':
        orderBy.viewCount = 'desc';
        break;
      case 'liked':
        orderBy.likeCount = 'desc';
        break;
      case 'recent':
        orderBy.createdAt = 'desc';
        break;
      default:
        orderBy.viewCount = 'desc';
    }

    const notes = await prisma.note.findMany({
      where: whereClause,
      orderBy,
      take: Number(limit),
      skip: Number(offset),
      select: {
        id: true,
        title: true,
        content: true,
        keywords: true,
        isPremium: true,
        price: true,
        viewCount: true,
        likeCount: true,
        purchaseCount: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            stats: {
              select: {
                expertiseScore: true
              }
            }
          }
        }
      }
    });

    res.json({ notes, total: notes.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch public notes' });
  }
};

// 探索他人宇宙
export const exploreUserUniverse = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params as { userId: string };

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        bio: true,
        avatar: true,
        stats: true,
        notes: {
          where: { isPublic: true },
          select: {
            id: true,
            title: true,
            keywords: true,
            viewCount: true,
            likeCount: true,
            isPremium: true,
            price: true,
            createdAt: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 获取笔记之间的连接关系
    const connections = await prisma.connection.findMany({
      where: {
        OR: [
          { sourceNote: { userId, isPublic: true } },
          { targetNote: { userId, isPublic: true } }
        ]
      },
      select: {
        id: true,
        sourceNoteId: true,
        targetNoteId: true,
        strength: true
      }
    });

    res.json({ user, connections });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user universe' });
  }
};

// 搜索公开笔记
export const searchPublicNotes = async (req: Request, res: Response) => {
  try {
    const { q, type = 'notes' } = req.query as {
      q?: string;
      type?: string;
    };

    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const searchQuery = q as string;

    const notes = await prisma.note.findMany({
      where: {
        isPublic: true,
        OR: [
          { title: { contains: searchQuery } },
          { content: { contains: searchQuery } },
          { keywords: { contains: searchQuery } }
        ]
      },
      take: 50,
      orderBy: { viewCount: 'desc' },
      select: {
        id: true,
        title: true,
        content: true,
        keywords: true,
        isPremium: true,
        price: true,
        viewCount: true,
        likeCount: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    });

    res.json({ results: notes, count: notes.length });
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
};

// 浏览趋势笔记
export const getTrendingNotes = async (req: Request, res: Response) => {
  try {
    const { timeRange = 'week' } = req.query as {
      timeRange?: string;
    };

    const daysAgo = timeRange === 'day' ? 1 : timeRange === 'week' ? 7 : 30;
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - daysAgo);

    const notes = await prisma.note.findMany({
      where: {
        isPublic: true,
        createdAt: { gte: sinceDate }
      },
      orderBy: [
        { viewCount: 'desc' },
        { likeCount: 'desc' }
      ],
      take: 20,
      select: {
        id: true,
        title: true,
        keywords: true,
        viewCount: true,
        likeCount: true,
        isPremium: true,
        price: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    });

    res.json({ trending: notes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trending notes' });
  }
};

// 增加浏览计数
export const incrementViewCount = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };

    const note = await prisma.note.update({
      where: { id: noteId },
      data: { viewCount: { increment: 1 } },
      select: { id: true, viewCount: true }
    });

    res.json({ viewCount: note.viewCount });
  } catch (error) {
    res.status(500).json({ error: 'Failed to increment view count' });
  }
};
