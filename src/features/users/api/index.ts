import {
  User,
  CreateUserData,
  UpdateUserData,
  ChangePasswordData,
  UserFilters,
  UserStats,
  PaginatedUsers,
} from '../types';

const API_BASE = '/api/users';

// Get auth token from localStorage
const getAuthToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token');
  }
  return null;
};

// Create headers with auth token
const getHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

class UserApi {
  /**
   * Get all users with filters
   */
  async getAll(filters?: UserFilters): Promise<PaginatedUsers> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.page) params.append('page', String(filters.page));
      if (filters.limit) params.append('limit', String(filters.limit));
      if (filters.search) params.append('search', filters.search);
      if (filters.roleID) params.append('roleID', String(filters.roleID));
      if (filters.isActive !== undefined) params.append('isActive', String(filters.isActive));
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
    }

    const response = await fetch(`${API_BASE}?${params}`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch users');
    }

    return response.json();
  }

  /**
   * Get user by ID
   */
  async getById(userID: number): Promise<User> {
    const response = await fetch(`${API_BASE}/${userID}`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch user');
    }

    return response.json();
  }

  /**
   * Create new user
   */
  async create(data: CreateUserData): Promise<User> {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create user');
    }

    return response.json();
  }

  /**
   * Update user
   */
  async update(userID: number, data: UpdateUserData): Promise<User> {
    const response = await fetch(`${API_BASE}/${userID}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update user');
    }

    return response.json();
  }

  /**
   * Change password
   */
  async changePassword(userID: number, data: ChangePasswordData): Promise<{ message: string }> {
    const response = await fetch(`${API_BASE}/${userID}/change-password`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to change password');
    }

    return response.json();
  }

  /**
   * Delete user
   */
  async delete(userID: number): Promise<{ message: string }> {
    const response = await fetch(`${API_BASE}/${userID}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete user');
    }

    return response.json();
  }

  /**
   * Get user stats
   */
  async getStats(): Promise<UserStats> {
    const response = await fetch(`${API_BASE}/stats`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch stats');
    }

    return response.json();
  }
}

export const userApi = new UserApi();
