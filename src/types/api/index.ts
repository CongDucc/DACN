// Common pagination types
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Generic API response wrapper
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: PaginationResponse;
}

// Category types
export interface CategoryResponse {
  category_id: number;
  category_name: string;
  image?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryRequest {
  category_name: string;
  image?: string;
}

export interface UpdateCategoryRequest {
  category_name?: string;
  image?: string;
}

// Product types
export interface ProductResponse {
  product_id: number;
  name: string;
  description?: string;
  price: number;
  quantity_in_stock: number;
  category_id: number;
  image?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  price: number;
  quantity_in_stock?: number;
  category_id: number;
  image?: string;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  price?: number;
  quantity_in_stock?: number;
  category_id?: number;
  image?: string;
}

export interface UpdateStockRequest {
  quantity: number;
}

export interface AddStockRequest {
  amount: number;
}

export interface RemoveStockRequest {
  amount: number;
}

// Product filter types
export interface ProductFilterParams extends PaginationParams {
  category_id?: number;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  search?: string;
}
