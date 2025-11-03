package com.dztw.groupware.approval.dto;

import com.dztw.groupware.approval.entity.ApprovalLineStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApprovalLineResponse {

    private Long id;
    private Long approverId;
    private String approverName;
    private String approverPosition;
    private String approverDepartmentName;
    private Integer sequence;
    private ApprovalLineStatus status;
    private LocalDateTime approvedAt;
    private String comment;
}
