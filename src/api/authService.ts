import { apiClient } from '@/api/client';
import type {
  LoginRequest,
  LoginResponse,
  LogoutRequest,
  RefreshRequest,
  RefreshResponse,
  UserDto,
} from '@/types/api';

export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
    return data;
  },

  async refresh(payload: RefreshRequest): Promise<RefreshResponse> {
    const { data } = await apiClient.post<RefreshResponse>('/auth/refresh', payload);
    return data;
  },

  async logout(payload: LogoutRequest): Promise<void> {
    await apiClient.post('/auth/logout', payload);
  },

  async me(): Promise<UserDto> {
    const { data } = await apiClient.get<UserDto>('/auth/me');
    return data;
  },
};
