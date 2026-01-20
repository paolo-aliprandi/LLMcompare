/**
 * API Client for LLM Compare Backend
 * Handles all HTTP requests with auth token management
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class APIClient {
  private accessToken: string | null = null;

  constructor() {
    // Try to load token from localStorage as fallback
    this.accessToken = localStorage.getItem('accessToken');
  }

  setAccessToken(token: string) {
    this.accessToken = token;
    localStorage.setItem('accessToken', token);
  }

  clearAccessToken() {
    this.accessToken = null;
    localStorage.removeItem('accessToken');
  }

  private getHeaders(includeAuth = true): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (includeAuth && this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }
    return response.json();
  }

  // Auth endpoints
  async signup(
    email: string,
    username: string,
    password: string
  ): Promise<{ user: any; accessToken: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: this.getHeaders(false),
      credentials: 'include',
      body: JSON.stringify({ email, username, password }),
    });

    const data = await this.handleResponse<{ user: any; accessToken: string }>(response);
    this.setAccessToken(data.accessToken);
    return data;
  }

  async login(email: string, password: string): Promise<{ user: any; accessToken: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: this.getHeaders(false),
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    const data = await this.handleResponse<{ user: any; accessToken: string }>(response);
    this.setAccessToken(data.accessToken);
    return data;
  }

  async getMe(): Promise<{ user: any }> {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      headers: this.getHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<{ user: any }>(response);
  }

  async refresh(): Promise<{ accessToken: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: this.getHeaders(false),
      credentials: 'include',
    });

    const data = await this.handleResponse<{ accessToken: string }>(response);
    this.setAccessToken(data.accessToken);
    return data;
  }

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include',
      });
    } finally {
      this.clearAccessToken();
    }
  }

  // Comparison endpoints
  async getComparisons(limit = 50, offset = 0): Promise<{ comparisons: any[]; count: number }> {
    const response = await fetch(`${API_BASE_URL}/comparisons?limit=${limit}&offset=${offset}`, {
      method: 'GET',
      headers: this.getHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<{ comparisons: any[]; count: number }>(response);
  }

  async saveComparison(comparison: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/comparisons`, {
      method: 'POST',
      headers: this.getHeaders(),
      credentials: 'include',
      body: JSON.stringify(comparison),
    });

    return this.handleResponse<any>(response);
  }

  async getComparison(id: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/comparisons/${id}`, {
      method: 'GET',
      headers: this.getHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<any>(response);
  }

  async updateComparison(id: string, updates: Partial<any>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/comparisons/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      credentials: 'include',
      body: JSON.stringify(updates),
    });

    return this.handleResponse<any>(response);
  }

  async deleteComparison(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/comparisons/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      credentials: 'include',
    });

    await this.handleResponse<{ message: string }>(response);
  }

  async getComparisonsByCategory(category: string, limit = 50, offset = 0): Promise<{ comparisons: any[] }> {
    const response = await fetch(
      `${API_BASE_URL}/comparisons/category/${category}?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
        headers: this.getHeaders(),
        credentials: 'include',
      }
    );

    return this.handleResponse<{ comparisons: any[] }>(response);
  }

  async searchComparisons(query: string, limit = 50, offset = 0): Promise<{ comparisons: any[] }> {
    const response = await fetch(
      `${API_BASE_URL}/comparisons/search/${encodeURIComponent(query)}?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
        headers: this.getHeaders(),
        credentials: 'include',
      }
    );

    return this.handleResponse<{ comparisons: any[] }>(response);
  }

  // Leaderboard endpoints
  async getLeaderboardStats(): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/leaderboard/stats`, {
      method: 'GET',
      headers: this.getHeaders(false), // Public endpoint
      credentials: 'include',
    });

    return this.handleResponse<any>(response);
  }

  async getLeaderboardCategory(category: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/leaderboard/category/${category}`, {
      method: 'GET',
      headers: this.getHeaders(false), // Public endpoint
      credentials: 'include',
    });

    return this.handleResponse<any>(response);
  }
}

export const apiClient = new APIClient();
