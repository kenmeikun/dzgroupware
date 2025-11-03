import api from './api';
import {
  Approval,
  ApprovalCreateRequest,
  ApprovalActionRequest,
  ApiResponse
} from '@/types';

export const approvalService = {
  // 지출 첨부파일 업로드
  uploadExpenseAttachment: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<ApiResponse<string>>('/files/upload/expense-attachment', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  // 결재 문서 생성 (기안하기)
  createApproval: async (request: ApprovalCreateRequest): Promise<Approval> => {
    const response = await api.post<ApiResponse<Approval>>('/approvals', request);
    return response.data.data;
  },

  // 결재 문서 상세 조회
  getApprovalById: async (id: number): Promise<Approval> => {
    const response = await api.get<ApiResponse<Approval>>(`/approvals/${id}`);
    return response.data.data;
  },

  // 내가 기안한 결재 문서 목록
  getMyDrafts: async (): Promise<Approval[]> => {
    const response = await api.get<ApiResponse<Approval[]>>('/approvals/my-drafts');
    return response.data.data;
  },

  // 내가 결재해야 할 문서 목록
  getPendingApprovals: async (): Promise<Approval[]> => {
    const response = await api.get<ApiResponse<Approval[]>>('/approvals/pending');
    return response.data.data;
  },

  // 내가 결재한 문서 목록
  getApprovedApprovals: async (): Promise<Approval[]> => {
    const response = await api.get<ApiResponse<Approval[]>>('/approvals/approved');
    return response.data.data;
  },

  // 결재 승인 또는 반려
  processApproval: async (id: number, request: ApprovalActionRequest): Promise<Approval> => {
    const response = await api.post<ApiResponse<Approval>>(`/approvals/${id}/action`, request);
    return response.data.data;
  },

  // 전체 결재 문서 조회 (관리자 전용)
  getAllApprovals: async (params?: {
    documentType?: string;
    status?: string;
    searchType?: string;
    searchValue?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Approval[]> => {
    const response = await api.get<ApiResponse<Approval[]>>('/approvals/all', { params });
    return response.data.data;
  },
};
