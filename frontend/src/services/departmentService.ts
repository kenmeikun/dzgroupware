import api from './api';
import { Department, DepartmentCreateRequest, DepartmentUpdateRequest, ApiResponse } from '@/types';

export const departmentService = {
  getAllDepartments: async (): Promise<Department[]> => {
    const response = await api.get<ApiResponse<Department[]>>('/departments');
    return response.data.data;
  },

  getDepartmentById: async (id: number): Promise<Department> => {
    const response = await api.get<ApiResponse<Department>>(`/departments/${id}`);
    return response.data.data;
  },

  getRootDepartments: async (): Promise<Department[]> => {
    const response = await api.get<ApiResponse<Department[]>>('/departments/root');
    return response.data.data;
  },

  createDepartment: async (request: DepartmentCreateRequest): Promise<Department> => {
    const response = await api.post<ApiResponse<Department>>('/departments', request);
    return response.data.data;
  },

  updateDepartment: async (id: number, request: DepartmentUpdateRequest): Promise<Department> => {
    const response = await api.put<ApiResponse<Department>>(`/departments/${id}`, request);
    return response.data.data;
  },

  deleteDepartment: async (id: number): Promise<void> => {
    await api.delete(`/departments/${id}`);
  },
};
