package com.dztw.groupware.equipment.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EquipmentIssueRequest {

    @NotNull(message = "사용자를 선택해주세요")
    private Long userId;

    @NotNull(message = "분출 날짜를 입력해주세요")
    private LocalDate issueDate;

    private String reason;

    private String notes;
}
