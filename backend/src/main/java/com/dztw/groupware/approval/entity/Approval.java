package com.dztw.groupware.approval.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "approvals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Approval extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String title; // 문서 제목

    @Column(unique = true, length = 50)
    private String documentNumber; // 문서 번호 (예: EXP-2024-0001)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private DocumentType documentType; // 문서 타입

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "drafter_id", nullable = false)
    private User drafter; // 기안자

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApprovalStatus status; // 결재 상태

    @OneToMany(mappedBy = "approval", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sequence ASC")
    @Builder.Default
    private List<ApprovalLine> approvalLines = new ArrayList<>();

    @OneToMany(mappedBy = "approval", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("order ASC")
    @Builder.Default
    private List<ApprovalAgreement> agreements = new ArrayList<>();

    @OneToOne(mappedBy = "approval", cascade = CascadeType.ALL, orphanRemoval = true)
    private ExpenseReport expenseReport; // 지출결의서 (문서 타입에 따라 달라짐)

    // 결재선 추가 헬퍼 메서드
    public void addApprovalLine(ApprovalLine approvalLine) {
        approvalLines.add(approvalLine);
        approvalLine.setApproval(this);
    }

    // 합의자 추가 헬퍼 메서드
    public void addAgreement(ApprovalAgreement agreement) {
        agreements.add(agreement);
        agreement.setApproval(this);
    }
}
