package com.dztw.groupware.notification.controller;

import com.dztw.groupware.common.dto.ApiResponse;
import com.dztw.groupware.notification.dto.NotificationResponse;
import com.dztw.groupware.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    // 내 알람 목록 조회
    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<NotificationResponse>>> getMyNotifications(Principal principal) {
        List<NotificationResponse> notifications = notificationService.getMyNotifications(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(notifications));
    }

    // 읽지 않은 알람 개수
    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(Principal principal) {
        Long count = notificationService.getUnreadCount(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(count));
    }

    // 읽지 않은 알람 목록
    @GetMapping("/unread")
    public ResponseEntity<ApiResponse<List<NotificationResponse>>> getUnreadNotifications(Principal principal) {
        List<NotificationResponse> notifications = notificationService.getUnreadNotifications(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(notifications));
    }

    // 알람 읽음 처리
    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(
            @PathVariable Long id,
            Principal principal) {
        notificationService.markAsRead(id, principal.getName());
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    // 모든 알람 읽음 처리
    @PutMapping("/mark-all-read")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead(Principal principal) {
        notificationService.markAllAsRead(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    // 알람 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNotification(
            @PathVariable Long id,
            Principal principal) {
        notificationService.deleteNotification(id, principal.getName());
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
