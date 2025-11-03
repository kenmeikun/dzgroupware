package com.dztw.groupware.approval.dto;

import com.dztw.groupware.approval.entity.ApprovalStatus;
import com.dztw.groupware.approval.entity.DocumentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApprovalResponse {

    private Long id;
    private String title;
    private String documentNumber;
    private DocumentType documentType;
    private ApprovalStatus status;

    private Long drafterId;
    private String drafterName;
    private String drafterPosition;
    private String drafterDepartmentName;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private List<ApprovalLineResponse> approvalLines;
    private ExpenseReportResponse expenseReport;
}
