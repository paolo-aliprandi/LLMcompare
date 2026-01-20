import { User, AuthSession, AuthCredentials, SignUpData } from '@/types/llm';
import { apiClient } from './api-client';

export class AuthService {
  /**
   * Sign up with backend API
   * Stores JWT token for authenticated requests
   */
  static async signup(data: SignUpData): Promise<AuthSession> {
    try {
      const { user, accessToken } = await apiClient.signup(data.email, data.username, data.password);

      const session: AuthSession = {
        user,
        token: accessToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      };

      // Store session in localStorage as backup
      localStorage.setItem('llm_compare_auth', JSON.stringify(session));

      return session;
    } catch (error: any) {
      throw new Error(error.message || 'Signup failed');
    }
  }

  /**
   * Login with backend API
   */
  static async login(credentials: AuthCredentials): Promise<AuthSession> {
    try {
      const { user, accessToken } = await apiClient.login(credentials.email, credentials.password);

      const session: AuthSession = {
        user,
        token: accessToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      };

      localStorage.setItem('llm_compare_auth', JSON.stringify(session));

      return session;
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  }

  /**
   * Logout and clear tokens
   */
  static async logout(): Promise<void> {
    try {
      await apiClient.logout();
    } finally {
      localStorage.removeItem('llm_compare_auth');
    }
  }

  /**
   * Get current session from localStorage
   * Returns null if session expired or not available
   */
  static getCurrentSession(): AuthSession | null {
    const stored = localStorage.getItem('llm_compare_auth');
    if (!stored) return null;

    try {
      const session = JSON.parse(stored) as AuthSession;

      // Check if expired
      if (new Date(session.expiresAt) < new Date()) {
        localStorage.removeItem('llm_compare_auth');
        return null;
      }

      return session;
    } catch {
      localStorage.removeItem('llm_compare_auth');
      return null;
    }
  }

  /**
   * Get current authenticated user from stored session
   */
  static getCurrentUser(): User | null {
    const session = this.getCurrentSession();
    return session?.user || null;
  }

  /**
   * Refresh access token using refresh token (httpOnly cookie)
   */
  static async refreshToken(): Promise<string> {
    try {
      const { accessToken } = await apiClient.refresh();

      // Update stored session
      const session = this.getCurrentSession();
      if (session) {
        session.token = accessToken;
        session.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        localStorage.setItem('llm_compare_auth', JSON.stringify(session));
      }

      return accessToken;
    } catch (error: any) {
      // If refresh fails, logout user
      this.logout();
      throw new Error('Session expired. Please login again.');
    }
  }

  /**
   * Get auth token for API requests
   */
  static getToken(): string | null {
    const session = this.getCurrentSession();
    return session?.token || null;
  }

  static isAuthenticated(): boolean {
    return this.getCurrentSession() !== null;
  }
}
