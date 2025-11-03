package com.dztw.groupware.approval.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApprovalLineRequest {

    @NotNull(message = "결재자 ID는 필수입니다")
    private Long approverId;

    @NotNull(message = "결재 순서는 필수입니다")
    private Integer sequence;
}
