import { apiClient } from './client';
import type {
  AddOrderItemRequest,
  CancelOrderRequest,
  CreateOrderRequest,
  Order,
  OrderSummary,
  PageResponse,
  UpdateOrderItemRequest,
  UpdateOrderRequest,
} from '@/types/api';

interface ListOrdersParams {
  page?: number;
  size?: number;
  status?: string;
  customerId?: string;
}

export const orderService = {
  async list(params: ListOrdersParams = {}): Promise<PageResponse<OrderSummary>> {
    const res = await apiClient.get<PageResponse<OrderSummary>>('/orders', { params });
    return res.data;
  },

  async get(id: string): Promise<Order> {
    const res = await apiClient.get<Order>(`/orders/${id}`);
    return res.data;
  },

  async create(data: CreateOrderRequest): Promise<Order> {
    const res = await apiClient.post<Order>('/orders', data);
    return res.data;
  },

  async update(id: string, data: UpdateOrderRequest): Promise<Order> {
    const res = await apiClient.put<Order>(`/orders/${id}`, data);
    return res.data;
  },

  async addItem(orderId: string, data: AddOrderItemRequest): Promise<Order> {
    const res = await apiClient.post<Order>(`/orders/${orderId}/items`, data);
    return res.data;
  },

  async updateItem(orderId: string, itemId: string, data: UpdateOrderItemRequest): Promise<Order> {
    const res = await apiClient.patch<Order>(`/orders/${orderId}/items/${itemId}`, data);
    return res.data;
  },

  async removeItem(orderId: string, itemId: string): Promise<Order> {
    const res = await apiClient.delete<Order>(`/orders/${orderId}/items/${itemId}`);
    return res.data;
  },

  async confirm(id: string): Promise<Order> {
    const res = await apiClient.post<Order>(`/orders/${id}/confirm`);
    return res.data;
  },

  async invoice(id: string): Promise<Order> {
    const res = await apiClient.post<Order>(`/orders/${id}/invoice`);
    return res.data;
  },

  async cancel(id: string, data: CancelOrderRequest): Promise<Order> {
    const res = await apiClient.post<Order>(`/orders/${id}/cancel`, data);
    return res.data;
  },
};
