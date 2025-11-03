package com.dztw.groupware.approval.service;

import com.dztw.groupware.approval.dto.*;
import com.dztw.groupware.approval.entity.*;
import com.dztw.groupware.approval.repository.ApprovalLineRepository;
import com.dztw.groupware.approval.repository.ApprovalRepository;
import com.dztw.groupware.approval.repository.ExpenseReportRepository;
import com.dztw.groupware.common.exception.ResourceNotFoundException;
import com.dztw.groupware.notification.entity.NotificationType;
import com.dztw.groupware.notification.service.NotificationService;
import com.dztw.groupware.user.entity.User;
import com.dztw.groupware.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ApprovalService {

    private final ApprovalRepository approvalRepository;
    private final ApprovalLineRepository approvalLineRepository;
    private final ExpenseReportRepository expenseReportRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public ApprovalResponse createApproval(ApprovalCreateRequest request, String username) {
        // 기안자 조회
        User drafter = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        // 문서 번호 생성
        String documentNumber = generateDocumentNumber(request.getDocumentType());

        // 결재 문서 생성
        Approval approval = Approval.builder()
                .title(request.getTitle())
                .documentNumber(documentNumber)
                .documentType(request.getDocumentType())
                .drafter(drafter)
                .status(Boolean.TRUE.equals(request.getIsDraft()) ? ApprovalStatus.DRAFT : ApprovalStatus.PENDING)
                .build();

        // 결재선 생성
        for (ApprovalLineRequest lineRequest : request.getApprovalLines()) {
            User approver = userRepository.findById(lineRequest.getApproverId())
                    .orElseThrow(() -> new ResourceNotFoundException("Approver not found: " + lineRequest.getApproverId()));

            ApprovalLine approvalLine = ApprovalLine.builder()
                    .approver(approver)
                    .sequence(lineRequest.getSequence())
                    .status(ApprovalLineStatus.PENDING)
                    .build();

            approval.addApprovalLine(approvalLine);
        }

        // 문서 타입별 내용 생성
        if (request.getDocumentType() == DocumentType.EXPENSE_REPORT && request.getExpenseReport() != null) {
            ExpenseReport expenseReport = ExpenseReport.builder()
                    .approval(approval)
                    .title(request.getTitle()) // 새 필드: approval의 title 사용
                    .purpose(request.getExpenseReport().getPurpose())
                    .amount(request.getExpenseReport().getAmount())
                    .expenseDate(request.getExpenseReport().getExpenseDate())
                    .description(request.getExpenseReport().getDescription())
                    .category(request.getExpenseReport().getCategory())
                    .attachmentPaths(request.getExpenseReport().getAttachmentPaths())
                    .build();

            approval.setExpenseReport(expenseReport);
        }

        Approval savedApproval = approvalRepository.save(approval);

        // 결재 요청 알람 발송 (임시저장이 아닌 경우)
        if (!Boolean.TRUE.equals(request.getIsDraft())) {
            sendApprovalRequestNotifications(savedApproval);
        }

        return convertToDto(savedApproval);
    }

    public ApprovalResponse getApprovalById(Long id) {
        Approval approval = approvalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Approval not found with id: " + id));
        return convertToDto(approval);
    }

    public List<ApprovalResponse> getMyDraftedApprovals(String username) {
        User drafter = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        return approvalRepository.findByDrafterOrderByCreatedAtDesc(drafter).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ApprovalResponse> getPendingApprovals(String username) {
        User approver = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        return approvalRepository.findPendingApprovalsByApprover(approver).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ApprovalResponse> getApprovedApprovals(String username) {
        User approver = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        return approvalRepository.findApprovedDocumentsByApprover(approver).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public ApprovalResponse approveDocument(Long approvalId, String username, String comment) {
        User approver = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        Approval approval = approvalRepository.findById(approvalId)
                .orElseThrow(() -> new ResourceNotFoundException("Approval not found with id: " + approvalId));

        // 결재선에서 현재 사용자의 차례 찾기
        ApprovalLine myLine = approval.getApprovalLines().stream()
                .filter(line -> line.getApprover().getId().equals(approver.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("결재 권한이 없습니다."));

        // 이미 결재한 경우
        if (myLine.getStatus() != ApprovalLineStatus.PENDING) {
            throw new IllegalArgumentException("이미 처리된 결재입니다.");
        }

        // 순서 확인 - 이전 결재자가 모두 승인했는지 확인
        boolean hasPendingBefore = approval.getApprovalLines().stream()
                .anyMatch(line -> line.getSequence() < myLine.getSequence()
                        && line.getStatus() == ApprovalLineStatus.PENDING);

        if (hasPendingBefore) {
            throw new IllegalArgumentException("이전 결재자의 승인이 필요합니다.");
        }

        // 결재 승인 처리
        myLine.setStatus(ApprovalLineStatus.APPROVED);
        myLine.setApprovedAt(LocalDateTime.now());
        myLine.setComment(comment);

        // 모든 결재선이 승인되었는지 확인
        boolean allApproved = approval.getApprovalLines().stream()
                .allMatch(line -> line.getStatus() == ApprovalLineStatus.APPROVED);

        if (allApproved) {
            approval.setStatus(ApprovalStatus.APPROVED);
        }

        Approval savedApproval = approvalRepository.save(approval);

        // 결재 승인 알람 발송
        if (allApproved) {
            // 모든 결재 완료 시 기안자에게 알림
            sendApprovalCompletedNotification(savedApproval);
        } else {
            // 부분 승인 시 기안자에게 알림 (선택사항)
            sendApprovalApprovedNotification(savedApproval, approver);
        }

        return convertToDto(savedApproval);
    }

    @Transactional
    public ApprovalResponse rejectDocument(Long approvalId, String username, String comment) {
        User approver = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        Approval approval = approvalRepository.findById(approvalId)
                .orElseThrow(() -> new ResourceNotFoundException("Approval not found with id: " + approvalId));

        // 결재선에서 현재 사용자의 차례 찾기
        ApprovalLine myLine = approval.getApprovalLines().stream()
                .filter(line -> line.getApprover().getId().equals(approver.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("결재 권한이 없습니다."));

        // 이미 결재한 경우
        if (myLine.getStatus() != ApprovalLineStatus.PENDING) {
            throw new IllegalArgumentException("이미 처리된 결재입니다.");
        }

        // 결재 반려 처리
        myLine.setStatus(ApprovalLineStatus.REJECTED);
        myLine.setApprovedAt(LocalDateTime.now());
        myLine.setComment(comment);

        // 전체 결재 문서 상태를 반려로 변경
        approval.setStatus(ApprovalStatus.REJECTED);

        Approval savedApproval = approvalRepository.save(approval);

        // 결재 반려 알람 발송 - 기안자에게 알림
        sendApprovalRejectedNotification(savedApproval, approver);

        return convertToDto(savedApproval);
    }

    private String generateDocumentNumber(DocumentType documentType) {
        String prefix;
        switch (documentType) {
            case EXPENSE_REPORT:
                prefix = "EXP";
                break;
            default:
                prefix = "DOC";
        }

        String yearMonth = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMM"));
        String baseNumber = prefix + "-" + yearMonth + "-";

        // 같은 월의 마지막 문서 번호 찾기
        int sequence = 1;
        String documentNumber;
        do {
            documentNumber = baseNumber + String.format("%04d", sequence);
            sequence++;
        } while (approvalRepository.existsByDocumentNumber(documentNumber));

        return documentNumber;
    }

    private ApprovalResponse convertToDto(Approval approval) {
        List<ApprovalLineResponse> approvalLines = approval.getApprovalLines().stream()
                .map(this::convertLineToDto)
                .collect(Collectors.toList());

        ExpenseReportResponse expenseReportResponse = null;
        if (approval.getExpenseReport() != null) {
            expenseReportResponse = convertExpenseReportToDto(approval.getExpenseReport());
        }

        return ApprovalResponse.builder()
                .id(approval.getId())
                .title(approval.getTitle())
                .documentNumber(approval.getDocumentNumber())
                .documentType(approval.getDocumentType())
                .status(approval.getStatus())
                .drafterId(approval.getDrafter().getId())
                .drafterName(approval.getDrafter().getName())
                .drafterPosition(approval.getDrafter().getPosition())
                .drafterDepartmentName(approval.getDrafter().getDepartment() != null
                        ? approval.getDrafter().getDepartment().getName() : null)
                .createdAt(approval.getCreatedAt())
                .updatedAt(approval.getUpdatedAt())
                .approvalLines(approvalLines)
                .expenseReport(expenseReportResponse)
                .build();
    }

    private ApprovalLineResponse convertLineToDto(ApprovalLine line) {
        return ApprovalLineResponse.builder()
                .id(line.getId())
                .approverId(line.getApprover().getId())
                .approverName(line.getApprover().getName())
                .approverPosition(line.getApprover().getPosition())
                .approverDepartmentName(line.getApprover().getDepartment() != null
                        ? line.getApprover().getDepartment().getName() : null)
                .sequence(line.getSequence())
                .status(line.getStatus())
                .approvedAt(line.getApprovedAt())
                .comment(line.getComment())
                .build();
    }

    private ExpenseReportResponse convertExpenseReportToDto(ExpenseReport expenseReport) {
        return ExpenseReportResponse.builder()
                .id(expenseReport.getId())
                .purpose(expenseReport.getPurpose())
                .amount(expenseReport.getAmount())
                .expenseDate(expenseReport.getExpenseDate())
                .description(expenseReport.getDescription())
                .category(expenseReport.getCategory())
                .attachmentPaths(expenseReport.getAttachmentPaths())
                .build();
    }

    // 알람 발송 헬퍼 메서드
    private void sendApprovalRequestNotifications(Approval approval) {
        // 결재자들에게 알림
        for (ApprovalLine line : approval.getApprovalLines()) {
            notificationService.createNotification(
                    line.getApprover().getId(),
                    NotificationType.APPROVAL_REQUEST,
                    "결재 요청",
                    String.format("[%s] %s님이 결재를 요청했습니다.",
                            approval.getDocumentNumber(),
                            approval.getDrafter().getName()),
                    "APPROVAL",
                    approval.getId()
            );
        }
    }

    private void sendApprovalApprovedNotification(Approval approval, User approver) {
        // 기안자에게 승인 알림
        notificationService.createNotification(
                approval.getDrafter().getId(),
                NotificationType.APPROVAL_APPROVED,
                "결재 승인",
                String.format("[%s] %s님이 결재를 승인했습니다.",
                        approval.getDocumentNumber(),
                        approver.getName()),
                "APPROVAL",
                approval.getId()
        );
    }

    private void sendApprovalCompletedNotification(Approval approval) {
        // 기안자에게 완료 알림
        notificationService.createNotification(
                approval.getDrafter().getId(),
                NotificationType.APPROVAL_COMPLETED,
                "결재 완료",
                String.format("[%s] 결재가 완료되었습니다.", approval.getDocumentNumber()),
                "APPROVAL",
                approval.getId()
        );
    }

    private void sendApprovalRejectedNotification(Approval approval, User approver) {
        // 기안자에게 반려 알림
        notificationService.createNotification(
                approval.getDrafter().getId(),
                NotificationType.APPROVAL_REJECTED,
                "결재 반려",
                String.format("[%s] %s님이 결재를 반려했습니다.",
                        approval.getDocumentNumber(),
                        approver.getName()),
                "APPROVAL",
                approval.getId()
        );
    }

    /**
     * 전체 결재 문서 조회 (관리자 전용, 필터 포함)
     */
    public List<ApprovalResponse> getAllApprovalsWithFilters(
            DocumentType documentType,
            ApprovalStatus status,
            String searchType,
            String searchValue,
            LocalDate startDate,
            LocalDate endDate
    ) {
        List<Approval> approvals = approvalRepository.findAll();

        // 필터 적용
        return approvals.stream()
                .filter(approval -> documentType == null || approval.getDocumentType() == documentType)
                .filter(approval -> status == null || approval.getStatus() == status)
                .filter(approval -> {
                    if (searchType == null || searchValue == null || searchValue.trim().isEmpty()) {
                        return true;
                    }
                    if ("documentNumber".equals(searchType)) {
                        return approval.getDocumentNumber().toLowerCase().contains(searchValue.toLowerCase());
                    } else if ("title".equals(searchType)) {
                        return approval.getTitle().toLowerCase().contains(searchValue.toLowerCase());
                    }
                    return true;
                })
                .filter(approval -> {
                    if (startDate == null && endDate == null) {
                        return true;
                    }
                    LocalDate createdDate = approval.getCreatedAt().toLocalDate();
                    if (startDate != null && createdDate.isBefore(startDate)) {
                        return false;
                    }
                    if (endDate != null && createdDate.isAfter(endDate)) {
                        return false;
                    }
                    return true;
                })
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
}
