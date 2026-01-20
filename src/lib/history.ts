import { ComparisonHistory, HistoryFilter, HistoryStats, Category, Answer } from '@/types/llm';
import { AuthService } from './auth';

const HISTORY_STORAGE_KEY = 'llm_compare_history';

// Helper to get auth headers with JWT token
function getAuthHeaders(): HeadersInit {
  const session = AuthService.getCurrentSession();
  console.log('🔐 Getting auth headers:', { hasSession: !!session, hasToken: !!session?.token, tokenLength: session?.token?.length });
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (session?.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
    console.log('✅ Auth header set with Bearer token');
  } else {
    console.warn('⚠️ No session/token found, request will be unauthenticated');
  }
  return headers;
}

export class HistoryService {
  static async saveComparison(
    userId: string,
    comparison: Omit<ComparisonHistory, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<ComparisonHistory> {
    const history: ComparisonHistory = {
      ...comparison,
      id: `comparison_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    console.log('💾 Saving comparison locally:', { id: history.id, prompt: history.prompt, category: history.category, models: history.models, answerCount: history.answers.length });

    // Save to localStorage first (for offline support)
    const allHistory = this.getAllHistory();
    allHistory.push(history);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory));
    console.log('✅ Comparison saved to localStorage. Total comparisons:', allHistory.length);

    // Try to save to backend database if online
    try {
      const payload = {
        userId: userId, // Send userId in payload as fallback
        prompt: comparison.prompt,
        category: comparison.category,
        models: comparison.models,
        answers: comparison.answers.map(a => ({
          modelId: a.modelId,
          content: a.content,
          error: a.error,
        })),
        votedAnswerId: comparison.votedAnswerId,
        revealed: comparison.revealed,
        notes: comparison.notes,
      };
      console.log('📤 Posting comparison to backend...', { prompt: payload.prompt, category: payload.category, models: payload.models });
      const response = await fetch('/api/comparisons', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
        credentials: 'include',
      });

      console.log('📨 Backend response status:', response.status);
      if (response.ok) {
        const backendComparison = await response.json();
        console.log('✅ Comparison saved to backend with ID:', backendComparison.id);
        
        // Update localStorage with real backend ID
        const updatedHistory = allHistory.map(h => 
          h.id === history.id ? { ...h, id: backendComparison.id } : h
        );
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updatedHistory));
        
        return { ...history, id: backendComparison.id };
      } else {
        const errorText = await response.text();
        console.warn('⚠️ Backend save failed:', response.status, errorText);
      }
    } catch (error) {
      console.error('❌ Error saving to backend:', error);
      // Continue with localStorage-only version
    }

    return history;
  }

  static async getComparisons(userId: string, filters?: HistoryFilter): Promise<ComparisonHistory[]> {
    // Try to fetch from backend first
    try {
      console.log('🔄 Fetching comparisons from backend...');
      const queryParams = new URLSearchParams();
      if (filters?.category) queryParams.append('category', filters.category);
      if (filters?.limit) queryParams.append('limit', filters.limit.toString());
      if (filters?.offset) queryParams.append('offset', filters.offset.toString());

      const response = await fetch(`/api/comparisons?${queryParams.toString()}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        // Backend returns { comparisons, count, limit, offset }
        const comparisons = Array.isArray(data) ? data : (data.comparisons || []);
        console.log('✅ Got', comparisons.length, 'comparisons from backend');
        return comparisons;
      }
    } catch (error) {
      console.warn('⚠️ Failed to fetch from backend:', error);
    }

    // Fall back to localStorage
    console.log('📱 Falling back to localStorage');
    const allHistory = this.getAllHistory();
    let userHistory = allHistory.filter(h => h.userId === userId);

    // Apply filters
    if (filters?.category) {
      userHistory = userHistory.filter(h => h.category === filters.category);
    }

    if (filters?.fromDate) {
      userHistory = userHistory.filter(h => new Date(h.createdAt) >= filters.fromDate!);
    }

    if (filters?.toDate) {
      userHistory = userHistory.filter(h => new Date(h.createdAt) <= filters.toDate!);
    }

    // Sort by most recent first
    userHistory.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Apply pagination
    const offset = filters?.offset || 0;
    const limit = filters?.limit || 50;
    return userHistory.slice(offset, offset + limit);
  }

  static async getComparison(comparisonId: string, userId: string): Promise<ComparisonHistory | null> {
    const allHistory = this.getAllHistory();
    const comparison = allHistory.find(h => h.id === comparisonId && h.userId === userId);
    return comparison || null;
  }

  static async updateComparison(
    comparisonId: string,
    userId: string,
    updates: Partial<ComparisonHistory>
  ): Promise<ComparisonHistory | null> {
    const allHistory = this.getAllHistory();
    const index = allHistory.findIndex(h => h.id === comparisonId && h.userId === userId);

    if (index === -1) return null;

    const updated: ComparisonHistory = {
      ...allHistory[index],
      ...updates,
      id: allHistory[index].id, // Don't allow ID change
      userId: allHistory[index].userId, // Don't allow user change
      createdAt: allHistory[index].createdAt, // Don't allow creation date change
      updatedAt: new Date(),
    };

    allHistory[index] = updated;
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory));

    return updated;
  }

  static async deleteComparison(comparisonId: string, userId: string): Promise<boolean> {
    const allHistory = this.getAllHistory();
    const index = allHistory.findIndex(h => h.id === comparisonId && h.userId === userId);

    if (index === -1) return false;

    allHistory.splice(index, 1);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory));

    return true;
  }

  static async deleteAllComparisons(userId: string): Promise<number> {
    const allHistory = this.getAllHistory();
    const originalLength = allHistory.length;
    const filtered = allHistory.filter(h => h.userId !== userId);

    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(filtered));

    return originalLength - filtered.length;
  }

  static async getStats(userId: string): Promise<HistoryStats> {
    const comparisons = await this.getComparisons(userId);

    const stats: HistoryStats = {
      totalComparisons: comparisons.length,
      comparisonsPerCategory: {
        general: 0,
        coding: 0,
        reasoning: 0,
        creative: 0,
        analysis: 0,
        math: 0,
      },
      favoriteModels: [],
      lastComparisonAt: null,
    };

    if (comparisons.length === 0) {
      return stats;
    }

    // Count per category
    comparisons.forEach(c => {
      stats.comparisonsPerCategory[c.category]++;
    });

    // Find favorite models (most voted for)
    const modelVotes = new Map<string, number>();
    comparisons.forEach(c => {
      if (c.votedAnswerId) {
        const answer = c.answers.find(a => a.id === c.votedAnswerId);
        if (answer) {
          const count = modelVotes.get(answer.modelId) || 0;
          modelVotes.set(answer.modelId, count + 1);
        }
      }
    });

    stats.favoriteModels = Array.from(modelVotes.entries())
      .map(([modelId, count]) => ({ modelId, count }))
      .sort((a, b) => b.count - a.count);

    // Get last comparison date
    stats.lastComparisonAt = comparisons.length > 0 ? new Date(comparisons[0].createdAt) : null;

    return stats;
  }

  static async searchComparisons(userId: string, query: string): Promise<ComparisonHistory[]> {
    const comparisons = await this.getComparisons(userId);
    const lowerQuery = query.toLowerCase();

    return comparisons.filter(c =>
      c.prompt.toLowerCase().includes(lowerQuery) ||
      c.notes?.toLowerCase().includes(lowerQuery)
    );
  }

  // Helper method
  private static getAllHistory(): ComparisonHistory[] {
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!stored) return [];

    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
}
