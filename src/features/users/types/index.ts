export interface User {
  userID: number;
  username: string;
  fullName: string;
  email?: string;
  roleID: number;
  roleName: string;
  mobilePhone?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserData {
  username: string;
  password: string;
  fullName: string;
  email?: string;
  roleID: number;
  mobilePhone?: string;
  isActive?: boolean;
}

export interface UpdateUserData {
  fullName?: string;
  email?: string;
  roleID?: number;
  mobilePhone?: string;
  isActive?: boolean;
}

export interface ChangePasswordData {
  newPassword: string;
}

export interface UserFilters {
  page?: number;
  limit?: number;
  search?: string;
  roleID?: number;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UserStats {
  total: number;
  byRole: Array<{
    roleID: number;
    roleName: string;
    count: number;
    active: number;
  }>;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedUsers {
  data: User[];
  pagination: Pagination;
}
