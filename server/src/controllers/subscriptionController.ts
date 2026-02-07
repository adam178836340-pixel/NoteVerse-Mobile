import { Response } from 'express';
import { AuthRequest } from '../types';
import { prisma } from '../utils/prisma';
import logger from '../utils/logger';

// 获取当前用户订阅状态
export const getSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    let subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // 如果用户没有订阅记录，创建免费版
    if (!subscription) {
      subscription = await prisma.subscription.create({
        data: {
          userId,
          tier: 'free',
          status: 'active',
        },
      });
    }

    res.json({ subscription });
  } catch (error) {
    logger.error({ err: error }, 'Failed to get subscription');
    res.status(500).json({ error: 'Failed to get subscription' });
  }
};

// 升级到 Pro 版（简化版，实际需要集成支付）
export const upgradeToPro = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { paymentMethod } = req.body; // 实际应验证支付

    let subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      subscription = await prisma.subscription.create({
        data: {
          userId,
          tier: 'pro',
          status: 'active',
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 年
        },
      });
    } else {
      subscription = await prisma.subscription.update({
        where: { userId },
        data: {
          tier: 'pro',
          status: 'active',
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      });
    }

    logger.info(`User ${userId} upgraded to Pro`);
    res.json({ subscription, message: 'Successfully upgraded to Pro!' });
  } catch (error) {
    logger.error({ err: error }, 'Failed to upgrade subscription');
    res.status(500).json({ error: 'Failed to upgrade subscription' });
  }
};

// 取消订阅
export const cancelSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const subscription = await prisma.subscription.update({
      where: { userId },
      data: {
        status: 'canceled',
        canceledAt: new Date(),
      },
    });

    logger.info(`User ${userId} canceled subscription`);
    res.json({ subscription, message: 'Subscription canceled' });
  } catch (error) {
    logger.error({ err: error }, 'Failed to cancel subscription');
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
};

// 订阅特性限制检查中间件
export const checkSubscriptionFeature = (feature: 'notes' | 'ai' | 'sync') => {
  return async (req: AuthRequest, res: Response, next: Function) => {
    try {
      const userId = req.userId!;

      const subscription = await prisma.subscription.findUnique({
        where: { userId },
      });

      // 免费版限制
      const limits = {
        free: {
          notes: 100,
          ai: 10, // 每天 10 次
          sync: true,
        },
        pro: {
          notes: Infinity,
          ai: Infinity,
          sync: true,
        },
      };

      const tier = subscription?.tier || 'free';

      if (feature === 'notes') {
        const noteCount = await prisma.note.count({ where: { userId } });
        if (noteCount >= limits[tier as 'free' | 'pro'].notes) {
          return res.status(403).json({
            error: 'Note limit reached. Upgrade to Pro for unlimited notes.',
            upgradeRequired: true,
          });
        }
      }

      next();
    } catch (error) {
      logger.error({ err: error }, 'Subscription check failed');
      next();
    }
  };
};
