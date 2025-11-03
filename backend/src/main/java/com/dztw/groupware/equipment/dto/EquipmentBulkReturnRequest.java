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
public class EquipmentBulkReturnRequest {
    private List<Long> equipmentIds; // 반납할 장비 ID 목록
    private LocalDate returnDate; // 반납 날짜
    private String notes; // 비고
}
