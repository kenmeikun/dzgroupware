package com.dztw.groupware.approval.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseReportRequest {

    @NotBlank(message = "지출 목적은 필수입니다")
    private String purpose;

    @NotNull(message = "금액은 필수입니다")
    @Positive(message = "금액은 양수여야 합니다")
    private BigDecimal amount;

    @NotNull(message = "지출 일자는 필수입니다")
    private LocalDate expenseDate;

    private String description;

    private String category;

    private String attachmentPaths; // 쉼표로 구분된 첨부파일 경로
}
