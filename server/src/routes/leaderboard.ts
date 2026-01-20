import { Router, Request, Response } from 'express';
import { VoteService } from '../services/VoteService';
import { optionalAuthMiddleware } from '../middleware/auth';

const router = Router();

// GET /api/leaderboard/stats
router.get('/stats', optionalAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const stats = await VoteService.getOverallLeaderboardStats();

    res.json({
      leaderboard: stats,
      totalModels: stats.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/leaderboard/category/:category
router.get('/category/:category', optionalAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { category } = req.params;
    const stats = await VoteService.getLeaderboardStats(category);

    res.json({
      category,
      leaderboard: stats,
      totalModels: stats.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/leaderboard/model/:modelName
router.get('/model/:modelName', optionalAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { modelName } = req.params;
    const stats = await VoteService.getModelStats(modelName);

    res.json({
      modelName,
      categories: stats,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
