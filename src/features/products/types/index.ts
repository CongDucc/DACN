export interface Product {
  product_id: number;
  name: string;
  description?: string;
  price: number;
  category_id: number;
  image?: string;
  createdAt: string;
  updatedAt: string;
  variants?: ProductVariant[]; // Will be populated when fetched with variants
  totalStock?: number; // Sum of all variant quantities
}

export interface ProductVariant {
  variant_id: number;
  product_id: number;
  size: string;
  quantity_in_stock: number;
  sku?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  category_id: number;
  category_name: string;
  image?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductFormData {
  name: string;
  description?: string;
  price: number;
  category_id: number;
  image?: File | null;
  variants: Array<{ size: string; quantity_in_stock: number }>;
}

export interface CreateCategoryFormData {
  category_name: string;
  image?: File | null;
}
