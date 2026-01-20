import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { VoteService } from '../services/VoteService';
import { ComparisonService } from '../services/ComparisonService';

const router = Router();

/**
 * POST /api/votes
 * Record a vote for an answer in a comparison
 * Body: { comparisonId: string, answerIndex: number, modelName: string, category: string }
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { comparisonId, answerIndex, modelName, category } = req.body;
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!comparisonId || answerIndex === undefined || !modelName || !category) {
      return res
        .status(400)
        .json({
          error:
            'Missing required fields: comparisonId, answerIndex, modelName, category',
        });
    }

    // Check if comparison exists and belongs to the user
    const comparison = await ComparisonService.getComparisonById(comparisonId, userId);
    if (!comparison) {
      return res.status(404).json({ 
        error: 'Comparison not found. Please save the comparison before voting.' 
      });
    }

    // Check if user already voted on this comparison
    const hasVoted = await VoteService.hasUserVoted(comparisonId, userId);
    

    const vote = await VoteService.recordVote(
      comparisonId,
      userId,
      answerIndex,
      modelName,
      category
    );

    res.json({ success: true, vote });
  } catch (error: unknown) {
    console.error('Error recording vote:', error);
    
    // Provide more specific error messages
    if (error && typeof error === 'object' && 'code' in error && error.code === '23503') { // Foreign key violation
      return res.status(404).json({ 
        error: 'Comparison not found. Please save the comparison before voting.' 
      });
    }
    
    const errorMessage = (error instanceof Error ? error.message : 'Failed to record vote');
    res.status(500).json({ error: errorMessage });
  }
});

/**
 * GET /api/votes/comparison/:comparisonId
 * Get all votes for a comparison
 */
router.get('/comparison/:comparisonId', async (req: Request, res: Response) => {
  try {
    const { comparisonId } = req.params;
    const votes = await VoteService.getVotesForComparison(comparisonId);
    const counts = await VoteService.getVoteCountsByModel(comparisonId);

    res.json({ votes, counts });
  } catch (error) {
    console.error('Error getting votes:', error);
    res.status(500).json({ error: 'Failed to get votes' });
  }
});

/**
 * GET /api/votes/stats/category/:category
 * Get leaderboard stats for a category
 */
router.get('/stats/category/:category', async (req: Request, res: Response) => {
  try {
    const { category } = req.params;
    const stats = await VoteService.getLeaderboardStats(category);

    res.json(stats);
  } catch (error) {
    console.error('Error getting category stats:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

/**
 * GET /api/votes/stats/overall
 * Get overall leaderboard stats (all categories combined)
 */
router.get('/stats/overall', async (req: Request, res: Response) => {
  try {
    const stats = await VoteService.getOverallLeaderboardStats();

    res.json(stats);
  } catch (error) {
    console.error('Error getting overall stats:', error);
    res.status(500).json({ error: 'Failed to get overall stats' });
  }
});

/**
 * GET /api/votes/model/:modelName
 * Get stats for a specific model across all categories
 */
router.get('/model/:modelName', async (req: Request, res: Response) => {
  try {
    const { modelName } = req.params;
    const stats = await VoteService.getModelStats(modelName);

    res.json(stats);
  } catch (error) {
    console.error('Error getting model stats:', error);
    res.status(500).json({ error: 'Failed to get model stats' });
  }
});

export default router;
