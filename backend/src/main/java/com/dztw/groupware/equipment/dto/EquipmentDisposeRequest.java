package com.dztw.groupware.equipment.dto;

import jakarta.validation.constraints.NotBlank;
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
public class EquipmentDisposeRequest {

    @NotNull(message = "폐기 날짜를 입력해주세요")
    private LocalDate disposeDate;

    @NotBlank(message = "폐기 사유를 입력해주세요")
    private String reason;

    private String notes;
}
