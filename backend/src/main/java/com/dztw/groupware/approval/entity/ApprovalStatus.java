package com.dztw.groupware.approval.entity;

public enum ApprovalStatus {
    DRAFT,      // 임시저장
    PENDING,    // 결재중
    APPROVED,   // 승인완료
    REJECTED,   // 반려
    CANCELLED   // 취소
}
