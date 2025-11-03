export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  employeeNumber: string;
  position: string;
  departmentName: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  active: boolean;
  profileImagePath?: string;
}

export interface UserCreateRequest {
  username: string;
  name: string;
  password: string;
  email?: string;
  employeeNumber?: string;
  position?: string;
  departmentId: number;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  active?: boolean;
}

export interface UserUpdateRequest {
  email?: string;
  position?: string;
  departmentId: number;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  active: boolean;
}

export interface Department {
  id: number;
  name: string;
  description: string;
  parentId: number | null;
  parentName: string | null;
  active: boolean;
}

export interface DepartmentCreateRequest {
  name: string;
  description?: string;
  parentId?: number | null;
}

export interface DepartmentUpdateRequest {
  name: string;
  description?: string;
  parentId?: number | null;
  active: boolean;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  name: string;
  email: string;
  employeeNumber: string;
  position: string;
  departmentName: string;
  role: string;
  active: boolean;
  profileImagePath?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Approval types
export type ApprovalStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type ApprovalLineStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type DocumentType = 'EXPENSE_REPORT';

export interface ApprovalLine {
  id: number;
  approverId: number;
  approverName: string;
  approverPosition: string;
  approverDepartmentName: string;
  sequence: number;
  status: ApprovalLineStatus;
  approvedAt?: string;
  comment?: string;
}

export interface ExpenseReport {
  id: number;
  purpose: string;
  amount: number;
  expenseDate: string;
  description?: string;
  category?: string;
  attachmentPaths?: string; // 쉼표로 구분된 첨부파일 경로
}

export interface Approval {
  id: number;
  title: string;
  documentNumber: string;
  documentType: DocumentType;
  status: ApprovalStatus;
  drafterId: number;
  drafterName: string;
  drafterPosition: string;
  drafterDepartmentName: string;
  createdAt: string;
  updatedAt: string;
  approvalLines: ApprovalLine[];
  expenseReport?: ExpenseReport;
}

export interface ApprovalLineRequest {
  approverId: number;
  sequence: number;
}

export interface ExpenseReportRequest {
  purpose: string;
  amount: number;
  expenseDate: string;
  description?: string;
  category?: string;
  attachmentPaths?: string; // 쉼표로 구분된 첨부파일 경로
}

export interface ApprovalCreateRequest {
  title: string;
  documentType: DocumentType;
  approvalLines: ApprovalLineRequest[];
  expenseReport?: ExpenseReportRequest;
  isDraft?: boolean;
}

export interface ApprovalActionRequest {
  action: 'APPROVE' | 'REJECT';
  comment?: string;
}

// Notification types
export type NotificationType =
  | 'APPROVAL_REQUEST'
  | 'APPROVAL_APPROVED'
  | 'APPROVAL_REJECTED'
  | 'APPROVAL_COMPLETED'
  | 'APPROVAL_CANCELLED';

export interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  referenceType?: string;
  referenceId?: number;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

// Equipment types
export type EquipmentCategory = 'DESKTOP' | 'MONITOR' | 'NOTEBOOK' | 'PROJECTOR' | 'PHONE' | 'PRINTER' | 'USB_HUB' | 'ETC';
export type EquipmentStatus = 'STOCK' | 'ISSUED' | 'DISPOSED';
export type ActionType = 'ISSUE' | 'RETURN' | 'DISPOSE';

export interface Equipment {
  id: number;
  equipmentNumber: string;
  category: EquipmentCategory;
  categoryDisplayName: string;
  manufacturer?: string;
  modelName?: string;
  purchaser?: string;
  purchaseDate?: string;
  status: EquipmentStatus;
  statusDisplayName: string;
  currentUserId?: number;
  currentUserName?: string;
  issueDate?: string;
  memo?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentCreateRequest {
  category: EquipmentCategory;
  manufacturer?: string;
  modelName?: string;
  purchaser?: string;
  purchaseDate?: string;
}

export interface EquipmentUpdateRequest {
  manufacturer?: string;
  modelName?: string;
  purchaser?: string;
  purchaseDate?: string;
}

export interface EquipmentIssueRequest {
  userId: number;
  issueDate: string;
  reason?: string;
  notes?: string;
}

export interface EquipmentReturnRequest {
  returnDate: string;
  notes?: string;
}

export interface EquipmentDisposeRequest {
  disposeDate: string;
  reason: string;
  notes?: string;
}

export interface EquipmentHistory {
  id: number;
  equipmentId: number;
  equipmentNumber: string;
  equipmentModelName?: string;
  actionType: ActionType;
  actionTypeDisplayName: string;
  userId?: number;
  userName?: string;
  actionDate: string;
  reason?: string;
  notes?: string;
  createdAt: string;
  createdBy?: string;
}
