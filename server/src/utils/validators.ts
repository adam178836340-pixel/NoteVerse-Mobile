import { z } from 'zod';

/**
 * Common validation schemas
 */

export const createNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500, 'Title too long'),
  content: z.string(),
  keywords: z.array(z.string()).optional(),
  isPublic: z.boolean().optional(),
  isPremium: z.boolean().optional(),
  price: z.number().min(0).optional(),
});

export const updateNoteSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  isPublic: z.boolean().optional(),
  isPremium: z.boolean().optional(),
  price: z.number().min(0).optional(),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const passwordResetSchema = z.object({
  email: z.string().email(),
});

export const passwordResetConfirmSchema = z.object({
  token: z.string(),
  password: z.string().min(6),
});
