package com.dztw.groupware.approval.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApprovalActionRequest {

    @NotBlank(message = "액션 타입은 필수입니다 (APPROVE 또는 REJECT)")
    private String action; // APPROVE or REJECT

    private String comment; // 결재 의견
}
