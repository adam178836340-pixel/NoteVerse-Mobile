import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getSubscription, upgradeToPro, cancelSubscription } from '../controllers/subscriptionController';

const router = Router();

router.get('/', authMiddleware, getSubscription);
router.post('/upgrade', authMiddleware, upgradeToPro);
router.post('/cancel', authMiddleware, cancelSubscription);

export { router as subscriptionRoutes };
