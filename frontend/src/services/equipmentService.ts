import api from './api';
import {
  Equipment,
  EquipmentCreateRequest,
  EquipmentUpdateRequest,
  EquipmentIssueRequest,
  EquipmentReturnRequest,
  EquipmentDisposeRequest,
  EquipmentHistory,
  EquipmentCategory,
  ApiResponse
} from '@/types';

export const equipmentService = {
  // 전체 장비 조회
  getAllEquipments: async (): Promise<Equipment[]> => {
    const response = await api.get<ApiResponse<Equipment[]>>('/equipments');
    return response.data.data;
  },

  // 재고 장비 조회
  getStockEquipments: async (): Promise<Equipment[]> => {
    const response = await api.get<ApiResponse<Equipment[]>>('/equipments/stock');
    return response.data.data;
  },

  // 출고 장비 조회
  getIssuedEquipments: async (): Promise<Equipment[]> => {
    const response = await api.get<ApiResponse<Equipment[]>>('/equipments/issued');
    return response.data.data;
  },

  // 폐기 장비 조회
  getDisposedEquipments: async (): Promise<Equipment[]> => {
    const response = await api.get<ApiResponse<Equipment[]>>('/equipments/disposed');
    return response.data.data;
  },

  // 장비 상세 조회
  getEquipmentById: async (id: number): Promise<Equipment> => {
    const response = await api.get<ApiResponse<Equipment>>(`/equipments/${id}`);
    return response.data.data;
  },

  // 장비 등록
  createEquipment: async (request: EquipmentCreateRequest): Promise<Equipment> => {
    const response = await api.post<ApiResponse<Equipment>>('/equipments', request);
    return response.data.data;
  },

  // 장비 수정
  updateEquipment: async (id: number, request: EquipmentUpdateRequest): Promise<Equipment> => {
    const response = await api.put<ApiResponse<Equipment>>(`/equipments/${id}`, request);
    return response.data.data;
  },

  // 장비 삭제
  deleteEquipment: async (id: number): Promise<void> => {
    await api.delete(`/equipments/${id}`);
  },

  // 장비 분출
  issueEquipment: async (id: number, request: EquipmentIssueRequest): Promise<Equipment> => {
    const response = await api.post<ApiResponse<Equipment>>(`/equipments/${id}/issue`, request);
    return response.data.data;
  },

  // 장비 반납
  returnEquipment: async (id: number, request: EquipmentReturnRequest): Promise<Equipment> => {
    const response = await api.post<ApiResponse<Equipment>>(`/equipments/${id}/return`, request);
    return response.data.data;
  },

  // 장비 폐기
  disposeEquipment: async (id: number, request: EquipmentDisposeRequest): Promise<Equipment> => {
    const response = await api.post<ApiResponse<Equipment>>(`/equipments/${id}/dispose`, request);
    return response.data.data;
  },

  // 다음 장비번호 조회
  getNextEquipmentNumber: async (category: EquipmentCategory): Promise<string> => {
    const response = await api.get<ApiResponse<string>>(`/equipments/next-number?category=${category}`);
    return response.data.data;
  },

  // 전체 이력 조회
  getAllHistory: async (): Promise<EquipmentHistory[]> => {
    const response = await api.get<ApiResponse<EquipmentHistory[]>>('/equipments/history');
    return response.data.data;
  },

  // 특정 장비 이력 조회
  getEquipmentHistory: async (id: number): Promise<EquipmentHistory[]> => {
    const response = await api.get<ApiResponse<EquipmentHistory[]>>(`/equipments/${id}/history`);
    return response.data.data;
  },

  // 일괄 분출
  bulkIssueEquipments: async (request: { equipmentIds: number[], userId: number, issueDate: string, reason?: string, notes?: string }): Promise<Equipment[]> => {
    const response = await api.post<ApiResponse<Equipment[]>>('/equipments/issue/bulk', request);
    return response.data.data;
  },

  // 일괄 반납
  bulkReturnEquipments: async (request: { equipmentIds: number[], returnDate: string, notes?: string }): Promise<Equipment[]> => {
    const response = await api.post<ApiResponse<Equipment[]>>('/equipments/return/bulk', request);
    return response.data.data;
  },

  // 이력 검색
  searchHistory: async (params: {
    actionType?: string;
    searchKeyword?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<EquipmentHistory[]> => {
    const queryParams = new URLSearchParams();
    if (params.actionType) queryParams.append('actionType', params.actionType);
    if (params.searchKeyword) queryParams.append('searchKeyword', params.searchKeyword);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const response = await api.get<ApiResponse<EquipmentHistory[]>>(
      `/equipments/history/search?${queryParams.toString()}`
    );
    return response.data.data;
  },

  // 장비 목록 엑셀 내보내기
  exportEquipmentsToExcel: async (status?: string): Promise<Blob> => {
    const queryParams = status ? `?status=${status}` : '';
    const response = await api.get(`/equipments/export/excel${queryParams}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // 이력 엑셀 내보내기
  exportHistoryToExcel: async (params: {
    actionType?: string;
    searchKeyword?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Blob> => {
    const queryParams = new URLSearchParams();
    if (params.actionType) queryParams.append('actionType', params.actionType);
    if (params.searchKeyword) queryParams.append('searchKeyword', params.searchKeyword);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const response = await api.get(`/equipments/history/export/excel?${queryParams.toString()}`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
