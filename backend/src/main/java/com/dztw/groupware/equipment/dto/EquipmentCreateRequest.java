package com.dztw.groupware.equipment.dto;

import com.dztw.groupware.equipment.entity.EquipmentCategory;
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
public class EquipmentCreateRequest {

    @NotNull(message = "장비 분류를 선택해주세요")
    private EquipmentCategory category;

    private String manufacturer;

    private String modelName;

    private String purchaser;

    private LocalDate purchaseDate;

    private String memo;
}
