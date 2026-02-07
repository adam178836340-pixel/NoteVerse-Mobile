import { Router } from 'express';
import {
  getExpertLeaderboard,
  getPopularNotesLeaderboard,
  getEarningsLeaderboard,
  getActiveUsersLeaderboard,
  triggerStatsUpdate
} from '../controllers/leaderboardController';

const router = Router();

// 公开路由
router.get('/experts', getExpertLeaderboard);
router.get('/popular-notes', getPopularNotesLeaderboard);
router.get('/earnings', getEarningsLeaderboard);
router.get('/active-users', getActiveUsersLeaderboard);

// 管理员路由
router.post('/update-stats', triggerStatsUpdate);

export default router;
