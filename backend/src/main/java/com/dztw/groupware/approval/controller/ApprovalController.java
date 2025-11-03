package com.dztw.groupware.approval.controller;

import com.dztw.groupware.approval.dto.ApprovalActionRequest;
import com.dztw.groupware.approval.dto.ApprovalCreateRequest;
import com.dztw.groupware.approval.dto.ApprovalResponse;
import com.dztw.groupware.approval.entity.ApprovalStatus;
import com.dztw.groupware.approval.entity.DocumentType;
import com.dztw.groupware.approval.service.ApprovalService;
import com.dztw.groupware.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/approvals")
@RequiredArgsConstructor
public class ApprovalController {

    private final ApprovalService approvalService;

    /**
     * 결재 문서 생성 (기안하기)
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ApprovalResponse>> createApproval(
            @Valid @RequestBody ApprovalCreateRequest request,
            Principal principal) {
        ApprovalResponse approval = approvalService.createApproval(request, principal.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(approval));
    }

    /**
     * 결재 문서 상세 조회
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ApprovalResponse>> getApprovalById(@PathVariable Long id) {
        ApprovalResponse approval = approvalService.getApprovalById(id);
        return ResponseEntity.ok(ApiResponse.success(approval));
    }

    /**
     * 내가 기안한 결재 문서 목록 조회
     */
    @GetMapping("/my-drafts")
    public ResponseEntity<ApiResponse<List<ApprovalResponse>>> getMyDraftedApprovals(Principal principal) {
        List<ApprovalResponse> approvals = approvalService.getMyDraftedApprovals(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(approvals));
    }

    /**
     * 내가 결재해야 할 문서 목록 조회
     */
    @GetMapping("/pending")
    public ResponseEntity<ApiResponse<List<ApprovalResponse>>> getPendingApprovals(Principal principal) {
        List<ApprovalResponse> approvals = approvalService.getPendingApprovals(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(approvals));
    }

    /**
     * 내가 결재한 문서 목록 조회
     */
    @GetMapping("/approved")
    public ResponseEntity<ApiResponse<List<ApprovalResponse>>> getApprovedApprovals(Principal principal) {
        List<ApprovalResponse> approvals = approvalService.getApprovedApprovals(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(approvals));
    }

    /**
     * 결재 승인 또는 반려
     */
    @PostMapping("/{id}/action")
    public ResponseEntity<ApiResponse<ApprovalResponse>> processApproval(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalActionRequest request,
            Principal principal) {

        ApprovalResponse approval;
        if ("APPROVE".equalsIgnoreCase(request.getAction())) {
            approval = approvalService.approveDocument(id, principal.getName(), request.getComment());
        } else if ("REJECT".equalsIgnoreCase(request.getAction())) {
            approval = approvalService.rejectDocument(id, principal.getName(), request.getComment());
        } else {
            throw new IllegalArgumentException("Invalid action: " + request.getAction());
        }

        return ResponseEntity.ok(ApiResponse.success(approval));
    }

    /**
     * 전체 결재 문서 조회 (관리자 전용)
     * 검색 필터: 문서타입, 상태, 검색어(문서번호/제목), 기안일 범위
     */
    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<ApprovalResponse>>> getAllApprovals(
            @RequestParam(required = false) DocumentType documentType,
            @RequestParam(required = false) ApprovalStatus status,
            @RequestParam(required = false) String searchType,  // "documentNumber" or "title"
            @RequestParam(required = false) String searchValue,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<ApprovalResponse> approvals = approvalService.getAllApprovalsWithFilters(
                documentType, status, searchType, searchValue, startDate, endDate
        );
        return ResponseEntity.ok(ApiResponse.success(approvals));
    }
}
