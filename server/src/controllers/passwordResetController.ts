import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import logger from '../utils/logger';

// 请求重置密码（发送重置 token）
export const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // 安全性：即使用户不存在也返回成功（防止邮箱枚举攻击）
      return res.json({ message: 'If the email exists, a reset link has been sent' });
    }

    // 生成重置 token（6 位数字）
    const resetToken = crypto.randomInt(100000, 999999).toString();
    const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 分钟有效

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry,
      },
    });

    // TODO: 实际发送邮件（使用 SendGrid/AWS SES/Nodemailer）
    // 目前仅记录日志（开发环境）
    logger.info(`Password reset token for ${email}: ${resetToken}`);

    res.json({
      message: 'If the email exists, a reset link has been sent',
      // 开发模式下返回 token（生产环境移除）
      ...(process.env.NODE_ENV === 'development' && { resetToken })
    });
  } catch (error) {
    logger.error({ err: error }, 'Password reset request failed');
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
};

// 验证重置 token
export const verifyResetToken = async (req: Request, res: Response) => {
  try {
    const { email, token } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.resetToken || !user.resetTokenExpiry) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    if (user.resetToken !== token) {
      return res.status(400).json({ error: 'Invalid reset token' });
    }

    if (new Date() > user.resetTokenExpiry) {
      return res.status(400).json({ error: 'Reset token has expired' });
    }

    res.json({ valid: true, message: 'Token is valid' });
  } catch (error) {
    logger.error({ err: error }, 'Token verification failed');
    res.status(500).json({ error: 'Failed to verify reset token' });
  }
};

// 重置密码
export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { email, token, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.resetToken || !user.resetTokenExpiry) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    if (user.resetToken !== token) {
      return res.status(400).json({ error: 'Invalid reset token' });
    }

    if (new Date() > user.resetTokenExpiry) {
      return res.status(400).json({ error: 'Reset token has expired' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    logger.info(`Password reset successful for user: ${email}`);
    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    logger.error({ err: error }, 'Password reset failed');
    res.status(500).json({ error: 'Failed to reset password' });
  }
};
