package com.dztw.groupware.approval.dto;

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
public class ExpenseReportResponse {

    private Long id;
    private String purpose;
    private BigDecimal amount;
    private LocalDate expenseDate;
    private String description;
    private String category;
    private String attachmentPaths; // 쉼표로 구분된 첨부파일 경로
}
