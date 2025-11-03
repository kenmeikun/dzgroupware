import api from './api';
import { User, UserCreateRequest, UserUpdateRequest, ApiResponse } from '@/types';

export const userService = {
  getAllUsers: async (): Promise<User[]> => {
    const response = await api.get<ApiResponse<User[]>>('/users');
    return response.data.data;
  },

  getUserById: async (id: number): Promise<User> => {
    const response = await api.get<ApiResponse<User>>(`/users/${id}`);
    return response.data.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<ApiResponse<User>>('/users/me');
    return response.data.data;
  },

  createUser: async (request: UserCreateRequest): Promise<User> => {
    const response = await api.post<ApiResponse<User>>('/users', request);
    return response.data.data;
  },

  getNextEmployeeNumber: async (): Promise<string> => {
    const response = await api.get<ApiResponse<string>>('/users/next-employee-number');
    return response.data.data;
  },

  updateUser: async (id: number, request: UserUpdateRequest): Promise<User> => {
    const response = await api.put<ApiResponse<User>>(`/users/${id}`, request);
    return response.data.data;
  },

  deleteUser: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  uploadProfileImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<ApiResponse<string>>('/files/upload/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  updateMyProfileImage: async (profileImagePath: string): Promise<User> => {
    const response = await api.put<ApiResponse<User>>('/users/me/profile-image', {
      profileImagePath,
    });
    return response.data.data;
  },
};
