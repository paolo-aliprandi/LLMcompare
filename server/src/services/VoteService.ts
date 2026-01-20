import { query } from '../db/connection';

export interface Vote {
  id: string;
  comparison_id: string;
  user_id: string;
  answer_index: number;
  model_name: string;
  created_at: string;
}

export interface ModelStat {
  id: string | null;
  model_name: string;
  category: string;
  win_count: number;
  total_votes: number;
  appearances?: number;
  win_rate?: number;
  average_rating: number;
  updated_at: string;
}

export class VoteService {
  /**
   * Record a vote for an answer in a comparison
   */
  static async recordVote(
    comparisonId: string,
    userId: string,
    answerIndex: number,
    modelName: string,
    category: string
  ): Promise<Vote> {
    try {
      // Record the vote
      const voteResult = await query(
        `INSERT INTO votes (comparison_id, user_id, answer_index, model_name)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [comparisonId, userId, answerIndex, modelName]
      );

      const vote = voteResult.rows[0];

      // Update model statistics
      await this.updateModelStats(modelName, category);

      return vote;
    } catch (error) {
      console.error('Error recording vote:', error);
      throw error;
    }
  }

  /**
   * Get all votes for a comparison
   */
  static async getVotesForComparison(comparisonId: string): Promise<Vote[]> {
    try {
      const result = await query(
        `SELECT * FROM votes WHERE comparison_id = $1 ORDER BY created_at DESC`,
        [comparisonId]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting votes:', error);
      throw error;
    }
  }

  /**
   * Get vote count for each model in a comparison
   */
  static async getVoteCountsByModel(
    comparisonId: string
  ): Promise<Record<string, number>> {
    try {
      const result = await query(
        `SELECT model_name, COUNT(*) as count
         FROM votes
         WHERE comparison_id = $1
         GROUP BY model_name`,
        [comparisonId]
      );

      const counts: Record<string, number> = {};
      result.rows.forEach((row) => {
        counts[row.model_name] = parseInt(row.count, 10);
      });
      return counts;
    } catch (error) {
      console.error('Error getting vote counts:', error);
      throw error;
    }
  }

  /**
   * Update model statistics (called after each vote)
   */
  private static async updateModelStats(
    modelName: string,
    category: string
  ): Promise<void> {
    try {
      // Count votes for this model in this category
      const voteResult = await query(
        `SELECT COUNT(*) as total_votes
         FROM votes v
         JOIN comparisons c ON v.comparison_id = c.id
         WHERE v.model_name = $1 AND c.category = $2`,
        [modelName, category]
      );

      const totalVotes = parseInt(voteResult.rows[0]?.total_votes || 0, 10);

      // Upsert stats
      // Note: In this system, each vote is a win for that model, so win_count = total_votes
      try {
        await query(
          `INSERT INTO model_stats (model_name, category, win_count, total_votes, updated_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
           ON CONFLICT (model_name, category)
           DO UPDATE SET
             win_count = $3,
             total_votes = $4,
             updated_at = CURRENT_TIMESTAMP`,
          [modelName, category, totalVotes, totalVotes]
        );
      } catch (err) {
        // If model_stats table does not exist yet, log and continue — leaderboard can be derived from votes
        console.warn('Warning: could not update model_stats (table may be missing):', err?.message || err);
      }
    } catch (error) {
      console.error('Error updating model stats:', error);
      throw error;
    }
  }

  /**
   * Get leaderboard stats for all models in a category
   */
  static async getLeaderboardStats(category: string): Promise<ModelStat[]> {
    try {
      // Calculate stats: win rate = (votes for this model) / (total votes in category)
      const result = await query(
        `WITH model_votes AS (
          SELECT 
            v.model_name,
            COUNT(DISTINCT v.comparison_id)::INTEGER as win_count,
            COUNT(*)::INTEGER as total_votes
          FROM votes v
          JOIN comparisons c ON v.comparison_id = c.id
          WHERE c.category = $1
          GROUP BY v.model_name
        ),
        total_votes_in_category AS (
          SELECT COUNT(*)::INTEGER as total
          FROM votes v
          JOIN comparisons c ON v.comparison_id = c.id
          WHERE c.category = $1
        )
        SELECT 
          mv.model_name,
          COALESCE(mv.win_count, 0)::INTEGER as win_count,
          COALESCE(mv.total_votes, 0)::INTEGER as total_votes,
          CASE 
            WHEN (SELECT total FROM total_votes_in_category) > 0
            THEN ROUND((COALESCE(mv.total_votes, 0)::DECIMAL / (SELECT total FROM total_votes_in_category)::DECIMAL) * 100, 2)
            ELSE 0
          END as win_rate
        FROM model_votes mv
        ORDER BY win_rate DESC, total_votes DESC`,
        [category]
      );

      return result.rows.map((r: any) => ({
        id: null,
        model_name: r.model_name,
        category,
        win_count: r.win_count,
        total_votes: r.total_votes,
        win_rate: parseFloat(r.win_rate || 0),
        average_rating: 0,
        updated_at: new Date().toISOString(),
      }));
    } catch (error) {
      console.warn('Error getting leaderboard stats, using simplified calculation:', error?.message || error);

      // Fallback: compute stats from votes
      try {
        const fallback = await query(
          `WITH model_votes AS (
            SELECT 
              v.model_name,
              COUNT(DISTINCT v.comparison_id)::INTEGER as win_count,
              COUNT(*)::INTEGER as total_votes
            FROM votes v
            JOIN comparisons c ON v.comparison_id = c.id
            WHERE c.category = $1
            GROUP BY v.model_name
          ),
          total_votes_in_category AS (
            SELECT COUNT(*)::INTEGER as total
            FROM votes v
            JOIN comparisons c ON v.comparison_id = c.id
            WHERE c.category = $1
          )
          SELECT 
            mv.model_name,
            COALESCE(mv.win_count, 0)::INTEGER as win_count,
            COALESCE(mv.total_votes, 0)::INTEGER as total_votes,
            CASE 
              WHEN (SELECT total FROM total_votes_in_category) > 0
              THEN ROUND((COALESCE(mv.total_votes, 0)::DECIMAL / (SELECT total FROM total_votes_in_category)::DECIMAL) * 100, 2)
              ELSE 0
            END as win_rate
          FROM model_votes mv
          ORDER BY win_rate DESC, total_votes DESC`,
          [category]
        );

        return fallback.rows.map((r: any) => ({
          id: null,
          model_name: r.model_name,
          category,
          win_count: r.win_count,
          total_votes: r.total_votes,
          win_rate: parseFloat(r.win_rate || 0),
          average_rating: 0,
          updated_at: new Date().toISOString(),
        }));
      } catch (err) {
        console.error('Fallback error computing leaderboard from votes:', err);
        throw err;
      }
    }
  }

  /**
   * Get overall leaderboard stats (all categories combined)
   */
  static async getOverallLeaderboardStats(): Promise<ModelStat[]> {
    try {
      // Calculate overall stats: win rate = (votes for this model) / (total votes)
      const result = await query(
        `WITH model_votes AS (
          SELECT 
            v.model_name,
            COUNT(DISTINCT v.comparison_id)::INTEGER as win_count,
            COUNT(*)::INTEGER as total_votes
          FROM votes v
          GROUP BY v.model_name
        ),
        total_votes_all AS (
          SELECT COUNT(*)::INTEGER as total
          FROM votes
        )
        SELECT 
          mv.model_name,
          COALESCE(mv.win_count, 0)::INTEGER as win_count,
          COALESCE(mv.total_votes, 0)::INTEGER as total_votes,
          CASE 
            WHEN (SELECT total FROM total_votes_all) > 0
            THEN ROUND((COALESCE(mv.total_votes, 0)::DECIMAL / (SELECT total FROM total_votes_all)::DECIMAL) * 100, 2)
            ELSE 0
          END as win_rate
        FROM model_votes mv
        ORDER BY win_rate DESC, total_votes DESC`
      );

      return result.rows.map((r: any) => ({
        id: null,
        model_name: r.model_name,
        category: 'overall',
        win_count: r.win_count,
        total_votes: r.total_votes,
        win_rate: parseFloat(r.win_rate || 0),
        average_rating: 0,
        updated_at: new Date().toISOString(),
      }));
    } catch (error) {
      console.warn('Error getting overall leaderboard stats, using simplified calculation:', error?.message || error);

      // Fallback: compute overall stats from votes table
      try {
        const fallback = await query(
          `WITH model_votes AS (
            SELECT 
              v.model_name,
              COUNT(DISTINCT v.comparison_id)::INTEGER as win_count,
              COUNT(*)::INTEGER as total_votes
            FROM votes v
            GROUP BY v.model_name
          ),
          total_votes_all AS (
            SELECT COUNT(*)::INTEGER as total
            FROM votes
          )
          SELECT 
            mv.model_name,
            COALESCE(mv.win_count, 0)::INTEGER as win_count,
            COALESCE(mv.total_votes, 0)::INTEGER as total_votes,
            CASE 
              WHEN (SELECT total FROM total_votes_all) > 0
              THEN ROUND((COALESCE(mv.total_votes, 0)::DECIMAL / (SELECT total FROM total_votes_all)::DECIMAL) * 100, 2)
              ELSE 0
            END as win_rate
          FROM model_votes mv
          ORDER BY win_rate DESC, total_votes DESC`
        );

        return fallback.rows.map((r: any) => ({
          id: null,
          model_name: r.model_name,
          category: 'overall',
          win_count: r.win_count,
          total_votes: r.total_votes,
          win_rate: parseFloat(r.win_rate || 0),
          average_rating: 0,
          updated_at: new Date().toISOString(),
        }));
      } catch (err) {
        console.error('Fallback error computing overall leaderboard from votes:', err);
        throw err;
      }
    }
  }

  /**
   * Get stats for a specific model across all categories
   */
  static async getModelStats(modelName: string): Promise<ModelStat[]> {
    try {
      const result = await query(
        `SELECT * FROM model_stats
         WHERE model_name = $1
         ORDER BY category`,
        [modelName]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting model stats:', error);
      throw error;
    }
  }

  /**
   * Has user already voted on this comparison?
   */
  static async hasUserVoted(
    comparisonId: string,
    userId: string
  ): Promise<boolean> {
    try {
      const result = await query(
        `SELECT id FROM votes WHERE comparison_id = $1 AND user_id = $2 LIMIT 1`,
        [comparisonId, userId]
      );
      return result.rows.length > 0;
    } catch (error) {
      console.error('Error checking if user voted:', error);
      throw error;
    }
  }
}
