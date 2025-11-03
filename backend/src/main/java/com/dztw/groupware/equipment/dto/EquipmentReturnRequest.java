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
public class EquipmentReturnRequest {

    @NotNull(message = "반납 날짜를 입력해주세요")
    private LocalDate returnDate;

    private String notes;
}
