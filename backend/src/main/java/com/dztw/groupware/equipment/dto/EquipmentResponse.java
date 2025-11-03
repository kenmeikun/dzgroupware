package com.dztw.groupware.equipment.dto;

import com.dztw.groupware.equipment.entity.EquipmentCategory;
import com.dztw.groupware.equipment.entity.EquipmentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EquipmentResponse {
    private Long id;
    private String equipmentNumber;
    private EquipmentCategory category;
    private String categoryDisplayName;
    private String manufacturer;
    private String modelName;
    private String purchaser;
    private LocalDate purchaseDate;
    private EquipmentStatus status;
    private String statusDisplayName;
    private Long currentUserId;
    private String currentUserName;
    private LocalDate issueDate;
    private String memo;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
