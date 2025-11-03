import api from './api';
import { LoginRequest, LoginResponse, ApiResponse } from '@/types';

export const authService = {
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    console.log('[Auth] 로그인 요청 시작:', {
      username: credentials.username,
      url: 'auth/login',
      fullUrl: '/api/auth/login'
    });
    try {
      const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', credentials);
      console.log('[Auth] 로그인 성공:', response.data);
      return response.data.data;
    } catch (error: any) {
      console.error('[Auth] 로그인 실패:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('token');
  },
};
