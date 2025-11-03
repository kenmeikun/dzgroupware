package com.dztw.groupware.approval.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "expense_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExpenseItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_report_id", nullable = false)
    private ExpenseReport expenseReport; // 지출결의서

    @Column(nullable = false)
    private LocalDate usageDate; // 사용일자

    @Column(nullable = false, length = 200)
    private String recipient; // 지급처

    @Column(nullable = false, length = 100)
    private String accountSubject; // 계정과목

    @Column(nullable = false, length = 50)
    private String transactionType; // 매입/매출/입금·출금

    @Column(nullable = false, length = 500)
    private String description; // 거래내용

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount; // 금액

    @Column(name = "item_order")
    private Integer order; // 순서
}
