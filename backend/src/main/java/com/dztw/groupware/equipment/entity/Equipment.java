package com.dztw.groupware.equipment.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "equipments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Equipment extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 20)
    private String equipmentNumber; // 장비번호 (예: DT-00001)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EquipmentCategory category; // 분류

    @Column(length = 100)
    private String manufacturer; // 제조사

    @Column(length = 200)
    private String modelName; // 상품명

    @Column(length = 100)
    private String purchaser; // 구매자

    @Column
    private LocalDate purchaseDate; // 구입날짜

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EquipmentStatus status; // 상태

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_user_id")
    private User currentUser; // 현재 사용자 (출고 시)

    @Column(length = 500)
    private String memo; // 비고
}
