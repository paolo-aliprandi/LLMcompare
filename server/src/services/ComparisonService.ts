import { query } from '../db/connection';

export interface Comparison {
  id: string;
  userId: string;
  prompt: string;
  category: string;
  models: string[];
  answers: any[];
  votedAnswerId: string | null;
  revealed: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class ComparisonService {
  static async saveComparison(
    userId: string,
    {
      prompt,
      category,
      models,
      answers,
      votedAnswerId,
      notes,
    }: Omit<Comparison, 'id' | 'userId' | 'revealed' | 'createdAt' | 'updatedAt'>
  ): Promise<Comparison> {
    // PostgreSQL array types should be passed as native arrays, not JSON strings
    // The pg library automatically converts JavaScript arrays to PostgreSQL arrays
    
    // Validate votedAnswerId - must be a valid UUID or null
    // Answer IDs from frontend are like "answer-gemini-pro-latest" which are not UUIDs
    // Votes are tracked separately in the votes table, so we set this to null
    let validVotedAnswerId: string | null = null;
    if (votedAnswerId) {
      // Check if it's a valid UUID format (8-4-4-4-12 hex digits)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidRegex.test(votedAnswerId)) {
        validVotedAnswerId = votedAnswerId;
      } else {
        // Not a UUID, set to null (votes are tracked in votes table anyway)
        console.warn(`votedAnswerId "${votedAnswerId}" is not a valid UUID, setting to null`);
      }
    }
    
    const result = await query(
      `INSERT INTO comparisons (user_id, prompt, category, models, answers, voted_answer_id, revealed, notes)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)
       RETURNING id, user_id, prompt, category, models, answers, voted_answer_id, revealed, notes, created_at, updated_at`,
      [userId, prompt, category, models, JSON.stringify(answers), validVotedAnswerId, notes || null]
    );

    return this.mapToComparison(result.rows[0]);
  }

  static async getComparisons(userId: string, limit = 50, offset = 0): Promise<Comparison[]> {
    const result = await query(
      `SELECT id, user_id, prompt, category, models, answers, voted_answer_id, revealed, notes, created_at, updated_at
       FROM comparisons
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return result.rows.map(row => this.mapToComparison(row));
  }

  static async getComparisonById(comparisonId: string, userId: string): Promise<Comparison | null> {
    const result = await query(
      `SELECT id, user_id, prompt, category, models, answers, voted_answer_id, revealed, notes, created_at, updated_at
       FROM comparisons
       WHERE id = $1 AND user_id = $2`,
      [comparisonId, userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToComparison(result.rows[0]);
  }

  static async updateComparison(
    comparisonId: string,
    userId: string,
    updates: Partial<Comparison>
  ): Promise<Comparison | null> {
    const setClause: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.votedAnswerId !== undefined) {
      setClause.push(`voted_answer_id = $${paramIndex++}`);
      values.push(updates.votedAnswerId);
    }

    if (updates.revealed !== undefined) {
      setClause.push(`revealed = $${paramIndex++}`);
      values.push(updates.revealed);
    }

    if (updates.notes !== undefined) {
      setClause.push(`notes = $${paramIndex++}`);
      values.push(updates.notes);
    }

    if (setClause.length === 0) {
      return this.getComparisonById(comparisonId, userId);
    }

    setClause.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(comparisonId, userId);

    const result = await query(
      `UPDATE comparisons
       SET ${setClause.join(', ')}
       WHERE id = $${paramIndex++} AND user_id = $${paramIndex++}
       RETURNING id, user_id, prompt, category, models, answers, voted_answer_id, revealed, notes, created_at, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToComparison(result.rows[0]);
  }

  static async deleteComparison(comparisonId: string, userId: string): Promise<boolean> {
    const result = await query(
      `DELETE FROM comparisons WHERE id = $1 AND user_id = $2`,
      [comparisonId, userId]
    );

    return result.rowCount ? result.rowCount > 0 : false;
  }

  static async deleteAllComparisons(userId: string): Promise<number> {
    const result = await query(
      `DELETE FROM comparisons WHERE user_id = $1`,
      [userId]
    );

    return result.rowCount || 0;
  }

  static async getComparisonsByCategory(userId: string, category: string, limit = 50, offset = 0): Promise<Comparison[]> {
    const result = await query(
      `SELECT id, user_id, prompt, category, models, answers, voted_answer_id, revealed, notes, created_at, updated_at
       FROM comparisons
       WHERE user_id = $1 AND category = $2
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [userId, category, limit, offset]
    );

    return result.rows.map(row => this.mapToComparison(row));
  }

  static async searchComparisons(userId: string, query_text: string, limit = 50, offset = 0): Promise<Comparison[]> {
    const result = await query(
      `SELECT id, user_id, prompt, category, models, answers, voted_answer_id, revealed, notes, created_at, updated_at
       FROM comparisons
       WHERE user_id = $1 AND (prompt ILIKE $2 OR notes ILIKE $2)
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [userId, `%${query_text}%`, limit, offset]
    );

    return result.rows.map(row => this.mapToComparison(row));
  }

  static async getComparisonCount(userId: string): Promise<number> {
    const result = await query(
      `SELECT COUNT(*) as count FROM comparisons WHERE user_id = $1`,
      [userId]
    );

    return parseInt(result.rows[0].count, 10);
  }

  private static mapToComparison(row: any): Comparison {
    return {
      id: row.id,
      userId: row.user_id,
      prompt: row.prompt,
      category: row.category,
      models: row.models,
      answers: typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers,
      votedAnswerId: row.voted_answer_id,
      revealed: row.revealed,
      notes: row.notes,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
