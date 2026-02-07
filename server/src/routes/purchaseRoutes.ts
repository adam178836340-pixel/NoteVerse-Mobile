import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  purchaseNote,
  getNotePreview,
  getMyPurchases,
  getMySales,
  publishPremiumNote
} from '../controllers/purchaseController';

const router = Router();

// 公开路由
router.get('/preview/:noteId', getNotePreview);

// 需要认证的路由
router.post('/:noteId/purchase', authMiddleware, purchaseNote);
router.get('/my-purchases', authMiddleware, getMyPurchases);
router.get('/my-sales', authMiddleware, getMySales);
router.put('/:noteId/publish-premium', authMiddleware, publishPremiumNote);

export default router;
