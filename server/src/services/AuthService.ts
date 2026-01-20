import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/connection';
import { config } from '../config';

export interface User {
  id: string;
  email: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TokenPayload {
  userId: string;
  email: string;
  username: string;
}

export class AuthService {
  static async signup(email: string, username: string, password: string): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    // Validate input
    if (!email || !username || !password) {
      throw new Error('Email, username, and password are required');
    }

    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      // Create user
      const result = await query(
        `INSERT INTO users (email, username, password_hash) 
         VALUES ($1, $2, $3) 
         RETURNING id, email, username, created_at, updated_at`,
        [email, username, passwordHash]
      );

      const user: User = {
        id: result.rows[0].id,
        email: result.rows[0].email,
        username: result.rows[0].username,
        createdAt: result.rows[0].created_at,
        updatedAt: result.rows[0].updated_at,
      };

      const accessToken = this.generateAccessToken(user);
      const refreshToken = this.generateRefreshToken(user);

      // Store refresh token
      await this.storeRefreshToken(user.id, refreshToken);

      return { user, accessToken, refreshToken };
    } catch (error: any) {
      if (error.code === '23505') {
        // Unique constraint violation
        if (error.constraint === 'users_email_key') {
          throw new Error('Email already registered');
        }
        if (error.constraint === 'users_username_key') {
          throw new Error('Username already taken');
        }
      }
      throw error;
    }
  }

  static async login(email: string, password: string): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    // Find user
    const result = await query(
      `SELECT id, email, username, password_hash, created_at, updated_at FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid email or password');
    }

    const userRow = result.rows[0];

    // Verify password
    const passwordMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatch) {
      throw new Error('Invalid email or password');
    }

    const user: User = {
      id: userRow.id,
      email: userRow.email,
      username: userRow.username,
      createdAt: userRow.created_at,
      updatedAt: userRow.updated_at,
    };

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);

    // Store refresh token
    await this.storeRefreshToken(user.id, refreshToken);

    return { user, accessToken, refreshToken };
  }

  static async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const payload = jwt.verify(refreshToken, config.jwtRefreshSecret) as TokenPayload;

      // Verify refresh token in DB
      const result = await query(
        `SELECT id FROM sessions WHERE user_id = $1 AND refresh_token = $2 AND expires_at > NOW()`,
        [payload.userId, refreshToken]
      );

      if (result.rows.length === 0) {
        throw new Error('Refresh token is invalid or expired');
      }

      // Get fresh user data
      const userResult = await query(
        `SELECT id, email, username FROM users WHERE id = $1`,
        [payload.userId]
      );

      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const user: User = userResult.rows[0];
      const newAccessToken = this.generateAccessToken(user);
      const newRefreshToken = this.generateRefreshToken(user);

      // Store new refresh token
      await this.storeRefreshToken(user.id, newRefreshToken);

      // Delete old refresh token
      await query(
        `DELETE FROM sessions WHERE refresh_token = $1`,
        [refreshToken]
      );

      return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  static async getUserById(userId: string): Promise<User> {
    const result = await query(
      `SELECT id, email, username, created_at, updated_at FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      await query(`DELETE FROM sessions WHERE user_id = $1 AND refresh_token = $2`, [userId, refreshToken]);
    } else {
      // Delete all sessions for user
      await query(`DELETE FROM sessions WHERE user_id = $1`, [userId]);
    }
  }

  private static generateAccessToken(user: User): string {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        username: user.username,
      } as TokenPayload,
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
  }

  private static generateRefreshToken(user: User): string {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        username: user.username,
      } as TokenPayload,
      config.jwtRefreshSecret,
      { expiresIn: config.jwtRefreshExpiresIn }
    );
  }

  private static async storeRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await query(
      `INSERT INTO sessions (user_id, refresh_token, expires_at) 
       VALUES ($1, $2, $3) 
       ON CONFLICT DO NOTHING`,
      [userId, refreshToken, expiresAt]
    );
  }
}
