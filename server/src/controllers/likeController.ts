import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';
import { updateUserStats } from './leaderboardController';

// 点赞笔记
export const likeNote = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const userId = req.userId!;

    // 检查笔记是否存在
    const note = await prisma.note.findUnique({
      where: { id: noteId }
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    // 检查是否已点赞
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_noteId: { userId, noteId }
      }
    });

    if (existingLike) {
      return res.status(400).json({ error: 'Already liked' });
    }

    // 创建点赞记录
    const like = await prisma.like.create({
      data: {
        userId,
        noteId
      }
    });

    // 更新笔记点赞计数
    await prisma.note.update({
      where: { id: noteId },
      data: { likeCount: { increment: 1 } }
    });

    // 更新作者统计
    await updateUserStats(note.userId);

    res.json({
      like,
      message: 'Note liked successfully'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to like note' });
  }
};

// 取消点赞
export const unlikeNote = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const userId = req.userId!;

    const like = await prisma.like.findUnique({
      where: {
        userId_noteId: { userId, noteId }
      }
    });

    if (!like) {
      return res.status(404).json({ error: 'Like not found' });
    }

    // 删除点赞记录
    await prisma.like.delete({
      where: { id: like.id }
    });

    // 更新笔记点赞计数
    const note = await prisma.note.update({
      where: { id: noteId },
      data: { likeCount: { decrement: 1 } }
    });

    // 更新作者统计
    await updateUserStats(note.userId);

    res.json({ message: 'Like removed' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to unlike note' });
  }
};

// 获取用户点赞的所有笔记
export const getMyLikes = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const likes = await prisma.like.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        note: {
          select: {
            id: true,
            title: true,
            keywords: true,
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
        }
      }
    });

    res.json({ likes, count: likes.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch likes' });
  }
};

// 检查是否已点赞
export const checkLikeStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const userId = req.userId!;

    const like = await prisma.like.findUnique({
      where: {
        userId_noteId: { userId, noteId }
      }
    });

    res.json({ isLiked: !!like });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check like status' });
  }
};

// 获取笔记的所有点赞用户
export const getNoteLikes = async (req: AuthRequest, res: Response) => {
  try {
    const { noteId } = req.params as { noteId: string };
    const { limit = 50, offset = 0 } = req.query as {
      limit?: string;
      offset?: string;
    };

    const likes = await prisma.like.findMany({
      where: { noteId },
      take: Number(limit),
      skip: Number(offset),
      orderBy: { createdAt: 'desc' },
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

    const total = await prisma.like.count({
      where: { noteId }
    });

    res.json({ likes, total });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch note likes' });
  }
};
