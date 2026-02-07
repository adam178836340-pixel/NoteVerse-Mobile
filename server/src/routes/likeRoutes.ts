import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  likeNote,
  unlikeNote,
  getMyLikes,
  checkLikeStatus,
  getNoteLikes
} from '../controllers/likeController';

const router = Router();

// 需要认证的路由
router.post('/:noteId', authMiddleware, likeNote);
router.delete('/:noteId', authMiddleware, unlikeNote);
router.get('/my-likes', authMiddleware, getMyLikes);
router.get('/status/:noteId', authMiddleware, checkLikeStatus);
router.get('/note/:noteId', authMiddleware, getNoteLikes);

export default router;
