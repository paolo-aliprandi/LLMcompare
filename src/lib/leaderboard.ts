import { HistoryService } from './history';
import { ComparisonHistory, LLMModel } from '@/types/llm';
import { DEFAULT_MODELS } from '@/types/llm';

export interface ModelStats {
  modelId: string;
  modelName: string;
  totalVotes: number;
  wins: number;
  winRate: number;
  appearances: number;
  avgRating: number;
}

export interface CategoryStats {
  category: string;
  totalComparisons: number;
  models: ModelStats[];
}

export interface LeaderboardData {
  overallStats: ModelStats[];
  categoryStats: CategoryStats[];
  topComparisons: ComparisonHistory[];
  totalComparisons: number;
  uniqueModels: number;
}

export class LeaderboardService {
  async getLeaderboardData(userId?: string): Promise<LeaderboardData> {
    const comparisons = await HistoryService.getComparisons(userId || '');
    
    // Build model stats
    const modelStatsMap = new Map<string, ModelStats>();
    
    // Initialize all models
    DEFAULT_MODELS.forEach(model => {
      modelStatsMap.set(model.id, {
        modelId: model.id,
        modelName: model.name,
        totalVotes: 0,
        wins: 0,
        appearances: 0,
        winRate: 0,
        avgRating: 0,
      });
    });

    // Process comparisons
    comparisons.forEach(comp => {
      const modelsInComparison = new Set<string>();

      // Count wins based on comparison.votedAnswerId
      comp.answers.forEach(answer => {
        const stats = modelStatsMap.get(answer.modelId);
        if (stats) {
          stats.appearances++;
          modelsInComparison.add(answer.modelId);

          if (comp.votedAnswerId && comp.votedAnswerId === answer.id) {
            stats.wins++;
            stats.totalVotes++;
          }
        }
      });
    });

    // Calculate win rates
    const overallStats = Array.from(modelStatsMap.values())
      .filter(s => s.appearances > 0)
      .map(s => ({
        ...s,
        winRate: s.appearances > 0 ? (s.wins / s.appearances) * 100 : 0,
      }))
      .sort((a, b) => b.winRate - a.winRate);

    // Build category stats
    const categoryStatsMap = new Map<string, CategoryStats>();
    
    comparisons.forEach(comp => {
      if (!categoryStatsMap.has(comp.category)) {
        categoryStatsMap.set(comp.category, {
          category: comp.category,
          totalComparisons: 0,
          models: Array.from(modelStatsMap.values()).map(m => ({ ...m })),
        });
      }
      
      const catStats = categoryStatsMap.get(comp.category)!;
      catStats.totalComparisons++;
      
      comp.answers.forEach(answer => {
        const modelStats = catStats.models.find(m => m.modelId === answer.modelId);
        if (modelStats) {
          modelStats.appearances++;
          if (comp.votedAnswerId && comp.votedAnswerId === answer.id) {
            modelStats.wins++;
            modelStats.totalVotes++;
          }
        }
      });
    });

    // Calculate category win rates
    const categoryStats = Array.from(categoryStatsMap.values())
      .map(cat => ({
        ...cat,
        models: cat.models
          .filter(m => m.appearances > 0)
          .map(m => ({
            ...m,
            winRate: m.appearances > 0 ? (m.wins / m.appearances) * 100 : 0,
          }))
          .sort((a, b) => b.winRate - a.winRate),
      }))
      .sort((a, b) => b.totalComparisons - a.totalComparisons);

    // Get top comparisons by votes
    const topComparisons = comparisons
      .sort((a, b) => {
        const aVotes = a.votedAnswerId ? 1 : 0;
        const bVotes = b.votedAnswerId ? 1 : 0;
        return bVotes - aVotes;
      })
      .slice(0, 5);

    return {
      overallStats,
      categoryStats,
      topComparisons,
      totalComparisons: comparisons.length,
      uniqueModels: DEFAULT_MODELS.filter(m => 
        overallStats.some(s => s.modelId === m.id && s.appearances > 0)
      ).length,
    };
  }

  async getModelTrend(modelId: string, userId?: string): Promise<{ date: string; wins: number; appearances: number }[]> {
    const comparisons = await HistoryService.getComparisons(userId || '');
    const trend = new Map<string, { wins: number; appearances: number }>();

    comparisons
      .filter(comp => comp.answers.some(a => a.modelId === modelId))
      .forEach(comp => {
        const dateKey = new Date(comp.createdAt).toLocaleDateString();
        if (!trend.has(dateKey)) {
          trend.set(dateKey, { wins: 0, appearances: 0 });
        }
        const dayStats = trend.get(dateKey)!;
        dayStats.appearances++;
        
        const answer = comp.answers.find(a => a.modelId === modelId);
        if (comp.votedAnswerId && answer && comp.votedAnswerId === answer.id) {
          dayStats.wins++;
        }
      });

    return Array.from(trend.entries())
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }
}
