package com.dztw.groupware.equipment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EquipmentUpdateRequest {
    private String manufacturer;
    private String modelName;
    private String purchaser;
    private LocalDate purchaseDate;
    private String memo;
}
