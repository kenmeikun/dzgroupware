package com.dztw.groupware.equipment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EquipmentBulkIssueRequest {
    private List<Long> equipmentIds; // 분출할 장비 ID 목록
    private Long userId; // 사용자 ID
    private LocalDate issueDate; // 분출 날짜
    private String reason; // 분출 사유
    private String notes; // 비고
}
