import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  autoGenerateConnections,
  getNoteConnections,
  createConnection,
  deleteConnection,
  getUserConnectionGraph,
  saveGraphLayout
} from '../controllers/connectionController';

const router = Router();

// 公开路由
router.get('/note/:noteId', getNoteConnections);
router.get('/graph/:userId', getUserConnectionGraph);

// 需要认证的路由
router.post('/auto-generate', authMiddleware, autoGenerateConnections);
router.post('/', authMiddleware, createConnection);
router.post('/layout', authMiddleware, saveGraphLayout);
router.delete('/:connectionId', authMiddleware, deleteConnection);

export default router;
