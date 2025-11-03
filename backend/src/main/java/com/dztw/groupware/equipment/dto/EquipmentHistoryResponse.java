package com.dztw.groupware.equipment.dto;

import com.dztw.groupware.equipment.entity.ActionType;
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
public class EquipmentHistoryResponse {
    private Long id;
    private Long equipmentId;
    private String equipmentNumber;
    private String equipmentModelName;
    private ActionType actionType;
    private String actionTypeDisplayName;
    private Long userId;
    private String userName;
    private LocalDate actionDate;
    private String reason;
    private String notes;
    private LocalDateTime createdAt;
    private String createdBy;
}
