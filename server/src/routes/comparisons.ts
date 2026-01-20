import { Router, Request, Response } from 'express';
import { ComparisonService } from '../services/ComparisonService';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// POST /api/comparisons (TEST - no auth)
router.post('/', async (req: Request, res: Response) => {
  try {
    console.log('📝 POST /api/comparisons received');
    console.log('🔐 Auth check - req.user:', req.user ? { userId: req.user.userId, email: req.user.email } : 'NONE - proceeding anyway for testing');
    console.log('📦 Request body:', { prompt: req.body.prompt?.substring(0, 50), category: req.body.category, models: req.body.models, answerCount: req.body.answers?.length });

    // Require userId either from auth or from body for testing
    const userId = req.user?.userId || req.body.userId;
    if (!userId) {
      console.warn('❌ Error: no userId found');
      return res.status(400).json({ error: 'userId required' });
    }

    const { prompt, category, models, answers, votedAnswerId, notes } = req.body;

    const comparison = await ComparisonService.saveComparison(userId, {
      prompt,
      category,
      models,
      answers,
      votedAnswerId,
      notes,
      revealed: false,
    });

    console.log('✅ Comparison saved with ID:', comparison.id);
    res.status(201).json(comparison);
  } catch (error: any) {
    console.error('❌ Error saving comparison:', error.message, error.stack);
    res.status(400).json({ error: error.message });
  }
});

// All other routes require authentication
router.use(authMiddleware);

// GET /api/comparisons - Get all comparisons for the authenticated user
router.get('/', async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    const category = req.query.category as string | undefined;

    let comparisons;
    if (category) {
      comparisons = await ComparisonService.getComparisonsByCategory(
        req.user.userId,
        category,
        limit,
        offset
      );
    } else {
      comparisons = await ComparisonService.getComparisons(
        req.user.userId,
        limit,
        offset
      );
    }

    res.json({ comparisons, count: comparisons.length, limit, offset });
  } catch (error: any) {
    console.error('Error getting comparisons:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/comparisons/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const comparison = await ComparisonService.getComparisonById(req.params.id, req.user.userId);

    if (!comparison) {
      return res.status(404).json({ error: 'Comparison not found' });
    }

    res.json(comparison);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/comparisons/:id
router.put('/:id', async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { votedAnswerId, revealed, notes } = req.body;

    const comparison = await ComparisonService.updateComparison(req.params.id, req.user.userId, {
      votedAnswerId,
      revealed,
      notes,
    });

    if (!comparison) {
      return res.status(404).json({ error: 'Comparison not found' });
    }

    res.json(comparison);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/comparisons/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const deleted = await ComparisonService.deleteComparison(req.params.id, req.user.userId);

    if (!deleted) {
      return res.status(404).json({ error: 'Comparison not found' });
    }

    res.json({ message: 'Comparison deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/comparisons/category/:category
router.get('/category/:category', async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const comparisons = await ComparisonService.getComparisonsByCategory(
      req.user.userId,
      req.params.category,
      limit,
      offset
    );

    res.json({ comparisons });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/comparisons/search?q=:query
router.get('/search/:query', async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const comparisons = await ComparisonService.searchComparisons(
      req.user.userId,
      req.params.query,
      limit,
      offset
    );

    res.json({ comparisons });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
