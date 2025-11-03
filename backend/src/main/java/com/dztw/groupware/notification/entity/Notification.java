package com.dztw.groupware.notification.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user; // 알람 수신자

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type; // 알람 타입

    @Column(nullable = false, length = 200)
    private String title; // 알람 제목

    @Column(length = 500)
    private String message; // 알람 메시지

    @Column(name = "reference_type", length = 50)
    private String referenceType; // 참조 타입 (예: APPROVAL)

    @Column(name = "reference_id")
    private Long referenceId; // 참조 ID (예: approval_id)

    @Column(nullable = false)
    @Builder.Default
    private Boolean isRead = false; // 읽음 여부

    @Column(name = "read_at")
    private java.time.LocalDateTime readAt; // 읽은 시간
}
