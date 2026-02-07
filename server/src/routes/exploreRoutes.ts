import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  explorePublicNotes,
  exploreUserUniverse,
  searchPublicNotes,
  getTrendingNotes,
  incrementViewCount
} from '../controllers/exploreController';

const router = Router();

// 公开路由
router.get('/public', explorePublicNotes);
router.get('/universe/:userId', exploreUserUniverse);
router.get('/search', searchPublicNotes);
router.get('/trending', getTrendingNotes);

// 需要认证的路由
router.post('/view/:noteId', authMiddleware, incrementViewCount);

export default router;
