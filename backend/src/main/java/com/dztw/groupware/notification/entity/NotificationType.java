package com.dztw.groupware.notification.entity;

public enum NotificationType {
    APPROVAL_REQUEST,    // 결재 요청
    APPROVAL_APPROVED,   // 결재 승인
    APPROVAL_REJECTED,   // 결재 반려
    APPROVAL_COMPLETED,  // 결재 완료
    APPROVAL_CANCELLED   // 결재 취소
}
