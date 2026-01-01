export interface AuthUser {
  userID: number;
  username: string;
  fullName: string;
  email?: string;
  roleID: number;
  roleName: string;
  permissions: string[];
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
}
