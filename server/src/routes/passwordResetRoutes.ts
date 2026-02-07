import { Router } from 'express';
import { requestPasswordReset, verifyResetToken, resetPassword } from '../controllers/passwordResetController';

const router = Router();

router.post('/request', requestPasswordReset);
router.post('/verify', verifyResetToken);
router.post('/reset', resetPassword);

export { router as passwordResetRoutes };
