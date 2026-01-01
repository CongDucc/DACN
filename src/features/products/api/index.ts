import { api } from '@/lib/api/client';
import { Product, Category, CreateProductFormData, CreateCategoryFormData } from '../types';

// Product APIs
export const productApi = {
  // Get all products
  async getAll(params?: { page?: number; limit?: number; search?: string; category_id?: number }) {
    const response = await api.get('/products', { params });
    return response;
  },

  // Get single product
  async getById(id: number) {
    const response = await api.get(`/products/${id}`);
    return response;
  },

  // Create product
  async create(data: CreateProductFormData) {
    const formData = new FormData();
    formData.append('name', data.name);
    if (data.description) formData.append('description', data.description);
    formData.append('price', data.price.toString());
    formData.append('category_id', data.category_id.toString());
    if (data.image) formData.append('image', data.image);
    
    // Add variants as JSON string
    formData.append('variants', JSON.stringify(data.variants));

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/products`, {
      method: 'POST',
      body: formData,
    });
    return response.json();
  },

  // Update product
  async update(id: number, data: CreateProductFormData) {
    const formData = new FormData();
    formData.append('name', data.name);
    if (data.description) formData.append('description', data.description);
    formData.append('price', data.price.toString());
    formData.append('category_id', data.category_id.toString());
    if (data.image) formData.append('image', data.image);
    
    // Add variants as JSON string
    formData.append('variants', JSON.stringify(data.variants));

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/products/${id}`, {
      method: 'PUT',
      body: formData,
    });
    return response.json();
  },

  // Delete product
  async delete(id: number) {
    const response = await api.delete(`/products/${id}`);
    return response;
  },

  // Search products
  async search(query: string, params?: { page?: number; limit?: number }) {
    const response = await api.get('/products/search', { params: { q: query, ...params } });
    return response;
  },

  // Get low stock products
  async getLowStock(threshold: number = 10) {
    const response = await api.get('/products/low-stock', { params: { threshold } });
    return response;
  },

  // Get product variants (sizes and stock)
  async getVariants(productId: number) {
    const response = await api.get(`/products/${productId}/variants`);
    return response;
  },
};

// Category APIs
export const categoryApi = {
  // Get all categories
  async getAll(params?: { page?: number; limit?: number }) {
    const response = await api.get('/categories', { params });
    return response;
  },

  // Get single category
  async getById(id: number) {
    const response = await api.get(`/categories/${id}`);
    return response;
  },

  // Create category
  async create(data: CreateCategoryFormData) {
    const formData = new FormData();
    formData.append('category_name', data.category_name);
    if (data.image) formData.append('image', data.image);

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/categories`, {
      method: 'POST',
      body: formData,
    });
    return response.json();
  },
};
