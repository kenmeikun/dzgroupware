package com.dztw.groupware.approval.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "expense_reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExpenseReport extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approval_id", nullable = false)
    private Approval approval; // 결재 문서

    @Column(nullable = false, length = 200)
    private String title; // 제목

    // 시행 정보
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "executor_id")
    private User executor; // 시행자

    @Column(name = "execution_start_date")
    private LocalDate executionStartDate; // 시행일자 시작

    @Column(name = "execution_end_date")
    private LocalDate executionEndDate; // 시행일자 종료

    // 수신 및 참조
    @Column(length = 500)
    private String receivers; // 수신자 (쉼표로 구분된 사용자 ID 또는 이름)

    @Column(name = "reference_users", length = 500)
    private String references; // 참조자 (쉼표로 구분된 사용자 ID 또는 이름)

    // 지출내역 (OneToMany)
    @OneToMany(mappedBy = "expenseReport", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ExpenseItem> expenseItems = new ArrayList<>();

    @Column(nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal totalAmount = BigDecimal.ZERO; // 합계 금액

    // 특기사항
    @Column(length = 2000)
    private String specialNotes; // 비고 또는 추가 설명

    @Column(length = 200)
    private String paymentAgency; // 지급기관

    @Column(length = 100)
    private String recipient; // 영수인

    // 송금정보
    @Column(length = 50)
    private String bankName; // 송금구좌 (은행명)

    @Column(length = 50)
    private String accountNumber; // 계좌번호

    @Column(length = 100)
    private String accountHolder; // 예금주

    // 첨부파일 경로 (쉼표로 구분된 파일 경로 목록)
    @Column(length = 2000)
    private String attachmentPaths;

    // 레거시 필드 (하위 호환성 - 향후 제거 예정)
    @Column(length = 200)
    private String purpose; // 지출 목적 (deprecated, use title)

    @Column(precision = 15, scale = 2)
    private BigDecimal amount; // 금액 (deprecated, use totalAmount)

    @Column(name = "expense_date")
    private LocalDate expenseDate; // 지출 일자 (deprecated, use executionStartDate)

    @Column(columnDefinition = "TEXT")
    private String description; // 상세 설명 (HTML 형식)

    @Column(length = 50)
    private String category; // 지출 항목 (deprecated, use expenseItems)
}
