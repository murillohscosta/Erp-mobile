import { apiClient } from './client';
import type {
  Category,
  CreateCategoryRequest,
  CreateCustomerRequest,
  CreateProductRequest,
  CreateStockMovementRequest,
  CreateSupplierRequest,
  Customer,
  PageResponse,
  Product,
  StockMovement,
  Supplier,
  UpdateCategoryRequest,
  UpdateCustomerRequest,
  UpdateProductRequest,
  UpdateSupplierRequest,
} from '@/types/api';

// ─── Categories ───────────────────────────────────────────────────────────────

export const categoryService = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get<PageResponse<Category>>('/categories', { params }).then((r) => r.data),

  create: (data: CreateCategoryRequest) =>
    apiClient.post<Category>('/categories', data).then((r) => r.data),

  update: (id: string, data: UpdateCategoryRequest) =>
    apiClient.put<Category>(`/categories/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/categories/${id}`),
};

// ─── Suppliers ────────────────────────────────────────────────────────────────

export const supplierService = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get<PageResponse<Supplier>>('/suppliers', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Supplier>(`/suppliers/${id}`).then((r) => r.data),

  create: (data: CreateSupplierRequest) =>
    apiClient.post<Supplier>('/suppliers', data).then((r) => r.data),

  update: (id: string, data: UpdateSupplierRequest) =>
    apiClient.put<Supplier>(`/suppliers/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/suppliers/${id}`),
};

// ─── Customers ────────────────────────────────────────────────────────────────

export const customerService = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get<PageResponse<Customer>>('/customers', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Customer>(`/customers/${id}`).then((r) => r.data),

  create: (data: CreateCustomerRequest) =>
    apiClient.post<Customer>('/customers', data).then((r) => r.data),

  update: (id: string, data: UpdateCustomerRequest) =>
    apiClient.put<Customer>(`/customers/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/customers/${id}`),
};

// ─── Products ─────────────────────────────────────────────────────────────────

export const productService = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get<PageResponse<Product>>('/products', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Product>(`/products/${id}`).then((r) => r.data),

  create: (data: CreateProductRequest) =>
    apiClient.post<Product>('/products', data).then((r) => r.data),

  update: (id: string, data: UpdateProductRequest) =>
    apiClient.put<Product>(`/products/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/products/${id}`),
};

// ─── Stock Movements ──────────────────────────────────────────────────────────

export const stockMovementService = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get<PageResponse<StockMovement>>('/stock-movements', { params }).then((r) => r.data),

  create: (data: CreateStockMovementRequest) =>
    apiClient.post<StockMovement>('/stock-movements', data).then((r) => r.data),
};
