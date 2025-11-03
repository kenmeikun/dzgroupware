package com.dztw.groupware.approval.dto;

import com.dztw.groupware.approval.entity.DocumentType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApprovalCreateRequest {

    @NotBlank(message = "제목은 필수입니다")
    private String title;

    @NotNull(message = "문서 타입은 필수입니다")
    private DocumentType documentType;

    @NotEmpty(message = "결재선은 최소 1명 이상이어야 합니다")
    @Valid
    private List<ApprovalLineRequest> approvalLines;

    @Valid
    private ExpenseReportRequest expenseReport;

    private Boolean isDraft; // true이면 임시저장, false이면 결재 상신
}
