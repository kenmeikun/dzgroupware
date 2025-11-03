package com.dztw.groupware.approval.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "approval_lines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalLine extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approval_id", nullable = false)
    private Approval approval; // 결재 문서

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approver_id", nullable = false)
    private User approver; // 결재자

    @Column(nullable = false)
    private Integer sequence; // 결재 순서 (1, 2, 3, ...)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApprovalLineStatus status; // 결재 상태

    private LocalDateTime approvedAt; // 결재 일시

    @Column(length = 500)
    private String comment; // 결재 의견
}
