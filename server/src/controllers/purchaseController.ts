import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

// 购买付费笔记
export const purchaseNote = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const userId = req.userId!;

    // 检查笔记是否存在且为付费笔记
    const note = await prisma.note.findUnique({
      where: { id: noteId },
      include: { user: true }
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    if (!note.isPremium || !note.price) {
      return res.status(400).json({ error: 'This note is not for sale' });
    }

    if (note.userId === userId) {
      return res.status(400).json({ error: 'Cannot purchase your own note' });
    }

    // 检查是否已购买
    const existingPurchase = await prisma.purchase.findUnique({
      where: {
        userId_noteId: { userId, noteId }
      }
    });

    if (existingPurchase) {
      return res.status(400).json({ error: 'Already purchased' });
    }

    // 创建购买记录
    const purchase = await prisma.purchase.create({
      data: {
        userId,
        noteId,
        amount: note.price
      }
    });

    // 更新笔记购买计数
    await prisma.note.update({
      where: { id: noteId },
      data: { purchaseCount: { increment: 1 } }
    });

    // 更新作者收益统计
    await prisma.userStats.upsert({
      where: { userId: note.userId },
      create: {
        userId: note.userId,
        totalEarnings: note.price
      },
      update: {
        totalEarnings: { increment: note.price }
      }
    });

    // 更新购买者支出统计
    await prisma.userStats.upsert({
      where: { userId },
      create: {
        userId,
        totalSpending: note.price
      },
      update: {
        totalSpending: { increment: note.price }
      }
    });

    res.json({
      purchase,
      message: 'Purchase successful',
      note: {
        id: note.id,
        title: note.title,
        content: note.content
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Purchase failed' });
  }
};

// 获取笔记预览（付费笔记只显示前100字）
export const getNotePreview = async (req: Request, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const userId = (req as AuthRequest).userId;

    const note = await prisma.note.findUnique({
      where: { id: noteId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    if (!note.isPublic) {
      return res.status(403).json({ error: 'This note is private' });
    }

    // 检查是否已购买或是自己的笔记
    const hasPurchased = userId ? await prisma.purchase.findUnique({
      where: {
        userId_noteId: { userId, noteId }
      }
    }) : null;

    const isOwner = userId === note.userId;

    if (note.isPremium && !hasPurchased && !isOwner) {
      // 付费笔记只返回预览
      res.json({
        ...note,
        content: note.content.substring(0, 100) + '...',
        isPreview: true,
        requiresPurchase: true
      });
    } else {
      // 免费笔记或已购买，返回完整内容
      res.json({
        ...note,
        isPreview: false,
        requiresPurchase: false
      });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch note preview' });
  }
};

// 获取我的购买记录
export const getMyPurchases = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const purchases = await prisma.purchase.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        note: {
          select: {
            id: true,
            title: true,
            keywords: true,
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

    const totalSpent = purchases.reduce((sum, p) => sum + p.amount, 0);

    res.json({
      purchases,
      totalSpent,
      count: purchases.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch purchases' });
  }
};

// 获取我的销售记录
export const getMySales = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const sales = await prisma.purchase.findMany({
      where: {
        note: { userId }
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        note: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    const totalEarnings = sales.reduce((sum, s) => sum + s.amount, 0);

    res.json({
      sales,
      totalEarnings,
      count: sales.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
};

// 发布/更新付费笔记
export const publishPremiumNote = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const { isPremium, price } = req.body;
    const userId = req.userId!;

    const note = await prisma.note.findUnique({
      where: { id: noteId }
    });

    if (!note || note.userId !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const updatedNote = await prisma.note.update({
      where: { id: noteId },
      data: {
        isPremium,
        price: isPremium ? Number(price) : null,
        isPublic: true // 付费笔记必须公开
      }
    });

    res.json({ note: updatedNote });
  } catch (error) {
    res.status(500).json({ error: 'Failed to publish premium note' });
  }
};
