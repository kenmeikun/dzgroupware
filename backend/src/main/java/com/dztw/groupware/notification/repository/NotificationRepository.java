package com.dztw.groupware.notification.repository;

import com.dztw.groupware.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // 사용자의 알람 목록 조회 (최신순)
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    // 사용자의 읽지 않은 알람 개수
    Long countByUserIdAndIsReadFalse(Long userId);

    // 사용자의 읽지 않은 알람 목록
    List<Notification> findByUserIdAndIsReadFalseOrderByCreatedAtDesc(Long userId);

    // 특정 참조의 알람 삭제 (예: approval 삭제 시)
    @Query("DELETE FROM Notification n WHERE n.referenceType = :referenceType AND n.referenceId = :referenceId")
    void deleteByReference(@Param("referenceType") String referenceType, @Param("referenceId") Long referenceId);
}
