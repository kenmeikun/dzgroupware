package com.dztw.groupware.approval.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "approval_agreements")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalAgreement extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approval_id", nullable = false)
    private Approval approval; // 결재 문서

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user; // 합의자

    @Column(name = "agreed_at")
    private LocalDateTime agreedAt; // 합의일시

    @Column(length = 1000)
    private String opinion; // 의견

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private AgreementStatus status = AgreementStatus.PENDING; // 합의 상태

    @Column(name = "agreement_order")
    private Integer order; // 순서
}
