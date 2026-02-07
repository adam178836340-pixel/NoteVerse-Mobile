import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

// 专家排行榜
export const getExpertLeaderboard = async (req: Request, res: Response) => {
  try {
    const { domain, limit = 50 } = req.query as {
      domain?: string;
      limit?: string;
    };

    const whereClause: any = {};

    if (domain) {
      // 如果指定领域，筛选该领域的专家
      whereClause.notes = {
        some: {
          isPublic: true,
          keywords: { contains: domain as string }
        }
      };
    }

    const experts = await prisma.user.findMany({
      where: whereClause,
      take: Number(limit),
      orderBy: {
        stats: {
          expertiseScore: 'desc'
        }
      },
      select: {
        id: true,
        username: true,
        bio: true,
        avatar: true,
        stats: {
          select: {
            totalNotes: true,
            publicNotes: true,
            totalViews: true,
            totalLikes: true,
            totalEarnings: true,
            expertiseScore: true
          }
        }
      }
    });

    res.json({ experts, count: experts.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch expert leaderboard' });
  }
};

// 热门笔记排行榜
export const getPopularNotesLeaderboard = async (req: Request, res: Response) => {
  try {
    const { timeRange = 'week', category, limit = 50 } = req.query as {
      timeRange?: string;
      category?: string;
      limit?: string;
    };

    const daysAgo = timeRange === 'day' ? 1 : timeRange === 'week' ? 7 : 30;
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - daysAgo);

    const whereClause: any = {
      isPublic: true,
      createdAt: { gte: sinceDate }
    };

    if (category) {
      whereClause.keywords = { contains: category as string };
    }

    const notes = await prisma.note.findMany({
      where: whereClause,
      take: Number(limit),
      orderBy: [
        { viewCount: 'desc' },
        { likeCount: 'desc' }
      ],
      select: {
        id: true,
        title: true,
        keywords: true,
        viewCount: true,
        likeCount: true,
        purchaseCount: true,
        isPremium: true,
        price: true,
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

    res.json({ notes, count: notes.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch popular notes' });
  }
};

// 收益排行榜
export const getEarningsLeaderboard = async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query as {
      limit?: string;
    };

    const topEarners = await prisma.userStats.findMany({
      where: {
        totalEarnings: { gt: 0 }
      },
      take: Number(limit),
      orderBy: {
        totalEarnings: 'desc'
      },
      select: {
        userId: true,
        totalEarnings: true,
        totalViews: true,
        publicNotes: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            bio: true
          }
        }
      }
    });

    res.json({ topEarners, count: topEarners.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch earnings leaderboard' });
  }
};

// 活跃用户排行榜
export const getActiveUsersLeaderboard = async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query as {
      limit?: string;
    };

    const activeUsers = await prisma.userStats.findMany({
      take: Number(limit),
      orderBy: [
        { totalViews: 'desc' },
        { totalLikes: 'desc' },
        { publicNotes: 'desc' }
      ],
      select: {
        userId: true,
        totalNotes: true,
        publicNotes: true,
        totalViews: true,
        totalLikes: true,
        expertiseScore: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            bio: true
          }
        }
      }
    });

    res.json({ activeUsers, count: activeUsers.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch active users' });
  }
};

// 更新用户统计
export const updateUserStats = async (userId: string) => {
  try {
    const userNotes = await prisma.note.findMany({
      where: { userId },
      select: {
        isPublic: true,
        viewCount: true,
        likeCount: true
      }
    });

    const totalNotes = userNotes.length;
    const publicNotes = userNotes.filter(n => n.isPublic).length;
    const totalViews = userNotes.reduce((sum, n) => sum + n.viewCount, 0);
    const totalLikes = userNotes.reduce((sum, n) => sum + n.likeCount, 0);

    // 计算专业度评分
    const expertiseScore = (
      totalViews * 0.3 +
      totalLikes * 0.5 +
      publicNotes * 0.2
    ) / 100;

    await prisma.userStats.upsert({
      where: { userId },
      create: {
        userId,
        totalNotes,
        publicNotes,
        totalViews,
        totalLikes,
        expertiseScore
      },
      update: {
        totalNotes,
        publicNotes,
        totalViews,
        totalLikes,
        expertiseScore
      }
    });

    return { success: true };
  } catch (error) {
    console.error('Failed to update user stats:', error);
    return { success: false };
  }
};

// 手动触发统计更新（管理员）
export const triggerStatsUpdate = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true }
    });

    const results = await Promise.all(
      users.map(user => updateUserStats(user.id))
    );

    const successCount = results.filter(r => r.success).length;

    res.json({
      message: 'Stats update completed',
      total: users.length,
      success: successCount
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to trigger stats update' });
  }
};
