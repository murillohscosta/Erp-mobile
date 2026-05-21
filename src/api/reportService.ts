import { apiClient } from '@/api/client';
import type { DashboardDto, InventoryReportDto } from '@/types/api';

export const reportService = {
  async getDashboard(): Promise<DashboardDto> {
    const r = await apiClient.get<DashboardDto>('/reports/dashboard');
    return r.data;
  },

  async getInventoryReport(): Promise<InventoryReportDto> {
    const r = await apiClient.get<InventoryReportDto>('/reports/inventory');
    return r.data;
  },
};
