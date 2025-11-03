package com.dztw.groupware.equipment.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "equipment_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EquipmentHistory extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "equipment_id", nullable = false)
    private Equipment equipment; // 장비

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ActionType actionType; // 액션 타입

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user; // 대상 사용자 (분출/반납 시)

    @Column(nullable = false)
    private LocalDate actionDate; // 실행 날짜

    @Column(length = 500)
    private String reason; // 사유 (분출사유 또는 폐기사유)

    @Column(length = 1000)
    private String notes; // 비고
}
