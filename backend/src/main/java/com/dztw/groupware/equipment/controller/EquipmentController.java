package com.dztw.groupware.equipment.controller;

import com.dztw.groupware.common.dto.ApiResponse;
import com.dztw.groupware.equipment.dto.*;
import com.dztw.groupware.equipment.entity.ActionType;
import com.dztw.groupware.equipment.entity.EquipmentCategory;
import com.dztw.groupware.equipment.entity.EquipmentStatus;
import com.dztw.groupware.equipment.service.EquipmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/equipments")
@RequiredArgsConstructor
public class EquipmentController {

    private final EquipmentService equipmentService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<EquipmentResponse>>> getAllEquipments() {
        List<EquipmentResponse> equipments = equipmentService.getAllEquipments();
        return ResponseEntity.ok(ApiResponse.success(equipments));
    }

    @GetMapping("/stock")
    public ResponseEntity<ApiResponse<List<EquipmentResponse>>> getStockEquipments() {
        List<EquipmentResponse> equipments = equipmentService.getEquipmentsByStatus(EquipmentStatus.STOCK);
        return ResponseEntity.ok(ApiResponse.success(equipments));
    }

    @GetMapping("/issued")
    public ResponseEntity<ApiResponse<List<EquipmentResponse>>> getIssuedEquipments() {
        List<EquipmentResponse> equipments = equipmentService.getEquipmentsByStatus(EquipmentStatus.ISSUED);
        return ResponseEntity.ok(ApiResponse.success(equipments));
    }

    @GetMapping("/disposed")
    public ResponseEntity<ApiResponse<List<EquipmentResponse>>> getDisposedEquipments() {
        List<EquipmentResponse> equipments = equipmentService.getEquipmentsByStatus(EquipmentStatus.DISPOSED);
        return ResponseEntity.ok(ApiResponse.success(equipments));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<EquipmentResponse>> getEquipmentById(@PathVariable Long id) {
        EquipmentResponse equipment = equipmentService.getEquipmentById(id);
        return ResponseEntity.ok(ApiResponse.success(equipment));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EquipmentResponse>> createEquipment(
            @Valid @RequestBody EquipmentCreateRequest request) {
        EquipmentResponse equipment = equipmentService.createEquipment(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(equipment));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EquipmentResponse>> updateEquipment(
            @PathVariable Long id,
            @Valid @RequestBody EquipmentUpdateRequest request) {
        EquipmentResponse equipment = equipmentService.updateEquipment(id, request);
        return ResponseEntity.ok(ApiResponse.success(equipment));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteEquipment(@PathVariable Long id) {
        equipmentService.deleteEquipment(id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PostMapping("/{id}/issue")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EquipmentResponse>> issueEquipment(
            @PathVariable Long id,
            @Valid @RequestBody EquipmentIssueRequest request) {
        EquipmentResponse equipment = equipmentService.issueEquipment(id, request);
        return ResponseEntity.ok(ApiResponse.success(equipment));
    }

    @PostMapping("/{id}/return")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EquipmentResponse>> returnEquipment(
            @PathVariable Long id,
            @Valid @RequestBody EquipmentReturnRequest request) {
        EquipmentResponse equipment = equipmentService.returnEquipment(id, request);
        return ResponseEntity.ok(ApiResponse.success(equipment));
    }

    @PostMapping("/{id}/dispose")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EquipmentResponse>> disposeEquipment(
            @PathVariable Long id,
            @Valid @RequestBody EquipmentDisposeRequest request) {
        EquipmentResponse equipment = equipmentService.disposeEquipment(id, request);
        return ResponseEntity.ok(ApiResponse.success(equipment));
    }

    @GetMapping("/next-number")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<String>> getNextEquipmentNumber(
            @RequestParam EquipmentCategory category) {
        String nextNumber = equipmentService.getNextEquipmentNumber(category);
        return ResponseEntity.ok(ApiResponse.success(nextNumber));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<EquipmentHistoryResponse>>> getAllHistory() {
        List<EquipmentHistoryResponse> history = equipmentService.getAllHistory();
        return ResponseEntity.ok(ApiResponse.success(history));
    }

    @GetMapping("/history/search")
    public ResponseEntity<ApiResponse<List<EquipmentHistoryResponse>>> searchHistory(
            @RequestParam(required = false) ActionType actionType,
            @RequestParam(required = false) String searchKeyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<EquipmentHistoryResponse> history = equipmentService.searchHistory(actionType, searchKeyword, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success(history));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<ApiResponse<List<EquipmentHistoryResponse>>> getEquipmentHistory(
            @PathVariable Long id) {
        List<EquipmentHistoryResponse> history = equipmentService.getEquipmentHistory(id);
        return ResponseEntity.ok(ApiResponse.success(history));
    }

    @PostMapping("/issue/bulk")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<List<EquipmentResponse>>> bulkIssueEquipments(
            @Valid @RequestBody EquipmentBulkIssueRequest request) {
        List<EquipmentResponse> equipments = equipmentService.bulkIssueEquipments(request);
        return ResponseEntity.ok(ApiResponse.success(equipments));
    }

    @PostMapping("/return/bulk")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<List<EquipmentResponse>>> bulkReturnEquipments(
            @Valid @RequestBody EquipmentBulkReturnRequest request) {
        List<EquipmentResponse> equipments = equipmentService.bulkReturnEquipments(request);
        return ResponseEntity.ok(ApiResponse.success(equipments));
    }

    @GetMapping("/export/excel")
    public ResponseEntity<byte[]> exportEquipmentsToExcel(@RequestParam(required = false) EquipmentStatus status) {
        try {
            List<EquipmentResponse> equipments;
            String fileName;

            if (status != null) {
                equipments = equipmentService.getEquipmentsByStatus(status);
                fileName = "장비목록_" + status.getDisplayName() + "_" + LocalDate.now() + ".xlsx";
            } else {
                equipments = equipmentService.getAllEquipments();
                fileName = "장비목록_전체_" + LocalDate.now() + ".xlsx";
            }

            byte[] excelData = equipmentService.exportEquipmentsToExcel(equipments);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
            headers.setContentDispositionFormData("attachment", new String(fileName.getBytes("UTF-8"), "ISO-8859-1"));

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(excelData);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/history/export/excel")
    public ResponseEntity<byte[]> exportHistoryToExcel(
            @RequestParam(required = false) ActionType actionType,
            @RequestParam(required = false) String searchKeyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        try {
            List<EquipmentHistoryResponse> history;
            String fileName;

            if (actionType != null || searchKeyword != null || startDate != null || endDate != null) {
                history = equipmentService.searchHistory(actionType, searchKeyword, startDate, endDate);
                fileName = "장비기록_검색결과_" + LocalDate.now() + ".xlsx";
            } else {
                history = equipmentService.getAllHistory();
                fileName = "장비기록_전체_" + LocalDate.now() + ".xlsx";
            }

            byte[] excelData = equipmentService.exportHistoryToExcel(history);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
            headers.setContentDispositionFormData("attachment", new String(fileName.getBytes("UTF-8"), "ISO-8859-1"));

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(excelData);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
