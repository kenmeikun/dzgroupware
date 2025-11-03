package com.dztw.groupware.equipment.service;

import com.dztw.groupware.common.exception.ResourceNotFoundException;
import com.dztw.groupware.equipment.dto.*;
import com.dztw.groupware.equipment.entity.*;
import com.dztw.groupware.equipment.repository.EquipmentHistoryRepository;
import com.dztw.groupware.equipment.repository.EquipmentRepository;
import com.dztw.groupware.user.entity.User;
import com.dztw.groupware.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EquipmentService {

    private final EquipmentRepository equipmentRepository;
    private final EquipmentHistoryRepository equipmentHistoryRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    public List<EquipmentResponse> getAllEquipments() {
        return equipmentRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<EquipmentResponse> getEquipmentsByStatus(EquipmentStatus status) {
        return equipmentRepository.findByStatus(status).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public EquipmentResponse getEquipmentById(Long id) {
        Equipment equipment = equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + id));
        return convertToDto(equipment);
    }

    @Transactional
    public EquipmentResponse createEquipment(EquipmentCreateRequest request) {
        // 장비번호 자동 생성
        String equipmentNumber = generateEquipmentNumber(request.getCategory());

        Equipment equipment = Equipment.builder()
                .equipmentNumber(equipmentNumber)
                .category(request.getCategory())
                .manufacturer(request.getManufacturer())
                .modelName(request.getModelName())
                .purchaser(request.getPurchaser())
                .purchaseDate(request.getPurchaseDate())
                .memo(request.getMemo())
                .status(EquipmentStatus.STOCK)
                .build();

        Equipment savedEquipment = equipmentRepository.save(equipment);
        return convertToDto(savedEquipment);
    }

    @Transactional
    public EquipmentResponse updateEquipment(Long id, EquipmentUpdateRequest request) {
        Equipment equipment = equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + id));

        if (request.getManufacturer() != null) {
            equipment.setManufacturer(request.getManufacturer());
        }
        if (request.getModelName() != null) {
            equipment.setModelName(request.getModelName());
        }
        if (request.getPurchaser() != null) {
            equipment.setPurchaser(request.getPurchaser());
        }
        if (request.getPurchaseDate() != null) {
            equipment.setPurchaseDate(request.getPurchaseDate());
        }
        if (request.getMemo() != null) {
            equipment.setMemo(request.getMemo());
        }

        Equipment updatedEquipment = equipmentRepository.save(equipment);
        return convertToDto(updatedEquipment);
    }

    @Transactional
    public void deleteEquipment(Long id) {
        Equipment equipment = equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + id));

        if (equipment.getStatus() == EquipmentStatus.ISSUED) {
            throw new IllegalStateException("출고 중인 장비는 삭제할 수 없습니다.");
        }

        equipmentRepository.delete(equipment);
    }

    @Transactional
    public EquipmentResponse issueEquipment(Long equipmentId, EquipmentIssueRequest request) {
        Equipment equipment = equipmentRepository.findById(equipmentId)
                .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + equipmentId));

        if (equipment.getStatus() != EquipmentStatus.STOCK) {
            throw new IllegalStateException("재고 상태의 장비만 분출할 수 있습니다.");
        }

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다. ID: " + request.getUserId()));

        // 장비 상태 변경
        equipment.setStatus(EquipmentStatus.ISSUED);
        equipment.setCurrentUser(user);

        // 이력 기록
        EquipmentHistory history = EquipmentHistory.builder()
                .equipment(equipment)
                .actionType(ActionType.ISSUE)
                .user(user)
                .actionDate(request.getIssueDate())
                .reason(request.getReason())
                .notes(request.getNotes())
                .build();
        equipmentHistoryRepository.save(history);

        // flush to ensure history is persisted before querying
        entityManager.flush();

        Equipment updatedEquipment = equipmentRepository.save(equipment);
        return convertToDto(updatedEquipment);
    }

    @Transactional
    public EquipmentResponse returnEquipment(Long equipmentId, EquipmentReturnRequest request) {
        Equipment equipment = equipmentRepository.findById(equipmentId)
                .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + equipmentId));

        if (equipment.getStatus() != EquipmentStatus.ISSUED) {
            throw new IllegalStateException("출고 중인 장비만 반납할 수 있습니다.");
        }

        User previousUser = equipment.getCurrentUser();

        // 장비 상태 변경
        equipment.setStatus(EquipmentStatus.STOCK);
        equipment.setCurrentUser(null);

        // 이력 기록
        EquipmentHistory history = EquipmentHistory.builder()
                .equipment(equipment)
                .actionType(ActionType.RETURN)
                .user(previousUser)
                .actionDate(request.getReturnDate())
                .notes(request.getNotes())
                .build();
        equipmentHistoryRepository.save(history);

        Equipment updatedEquipment = equipmentRepository.save(equipment);
        return convertToDto(updatedEquipment);
    }

    @Transactional
    public EquipmentResponse disposeEquipment(Long equipmentId, EquipmentDisposeRequest request) {
        Equipment equipment = equipmentRepository.findById(equipmentId)
                .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + equipmentId));

        if (equipment.getStatus() == EquipmentStatus.ISSUED) {
            throw new IllegalStateException("출고 중인 장비는 폐기할 수 없습니다. 먼저 반납해주세요.");
        }

        // 장비 상태 변경
        equipment.setStatus(EquipmentStatus.DISPOSED);
        equipment.setCurrentUser(null);

        // 이력 기록
        EquipmentHistory history = EquipmentHistory.builder()
                .equipment(equipment)
                .actionType(ActionType.DISPOSE)
                .actionDate(request.getDisposeDate())
                .reason(request.getReason())
                .notes(request.getNotes())
                .build();
        equipmentHistoryRepository.save(history);

        Equipment updatedEquipment = equipmentRepository.save(equipment);
        return convertToDto(updatedEquipment);
    }

    public String getNextEquipmentNumber(EquipmentCategory category) {
        return generateEquipmentNumber(category);
    }

    public List<EquipmentHistoryResponse> getAllHistory() {
        return equipmentHistoryRepository.findAllOrderByActionDateDesc().stream()
                .map(this::convertHistoryToDto)
                .collect(Collectors.toList());
    }

    public List<EquipmentHistoryResponse> getEquipmentHistory(Long equipmentId) {
        return equipmentHistoryRepository.findByEquipmentIdOrderByActionDateDesc(equipmentId).stream()
                .map(this::convertHistoryToDto)
                .collect(Collectors.toList());
    }

    public List<EquipmentHistoryResponse> searchHistory(
            ActionType actionType,
            String searchKeyword,
            LocalDate startDate,
            LocalDate endDate
    ) {
        return equipmentHistoryRepository.searchHistory(actionType, searchKeyword, startDate, endDate).stream()
                .map(this::convertHistoryToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public List<EquipmentResponse> bulkIssueEquipments(EquipmentBulkIssueRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다. ID: " + request.getUserId()));

        List<Equipment> results = request.getEquipmentIds().stream()
                .map(equipmentId -> {
                    Equipment equipment = equipmentRepository.findById(equipmentId)
                            .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + equipmentId));

                    if (equipment.getStatus() != EquipmentStatus.STOCK) {
                        throw new IllegalStateException("재고 상태의 장비만 분출할 수 있습니다. 장비번호: " + equipment.getEquipmentNumber());
                    }

                    // 장비 상태 변경
                    equipment.setStatus(EquipmentStatus.ISSUED);
                    equipment.setCurrentUser(user);

                    // 이력 기록
                    EquipmentHistory history = EquipmentHistory.builder()
                            .equipment(equipment)
                            .actionType(ActionType.ISSUE)
                            .user(user)
                            .actionDate(request.getIssueDate())
                            .reason(request.getReason())
                            .notes(request.getNotes())
                            .build();
                    equipmentHistoryRepository.save(history);

                    Equipment updatedEquipment = equipmentRepository.save(equipment);
                    return updatedEquipment;
                })
                .collect(Collectors.toList());

        // flush to ensure all histories are persisted before querying
        entityManager.flush();

        return results.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public List<EquipmentResponse> bulkReturnEquipments(EquipmentBulkReturnRequest request) {
        List<EquipmentResponse> results = request.getEquipmentIds().stream()
                .map(equipmentId -> {
                    Equipment equipment = equipmentRepository.findById(equipmentId)
                            .orElseThrow(() -> new ResourceNotFoundException("장비를 찾을 수 없습니다. ID: " + equipmentId));

                    if (equipment.getStatus() != EquipmentStatus.ISSUED) {
                        throw new IllegalStateException("출고 중인 장비만 반납할 수 있습니다. 장비번호: " + equipment.getEquipmentNumber());
                    }

                    User previousUser = equipment.getCurrentUser();

                    // 장비 상태 변경
                    equipment.setStatus(EquipmentStatus.STOCK);
                    equipment.setCurrentUser(null);

                    // 이력 기록
                    EquipmentHistory history = EquipmentHistory.builder()
                            .equipment(equipment)
                            .actionType(ActionType.RETURN)
                            .user(previousUser)
                            .actionDate(request.getReturnDate())
                            .notes(request.getNotes())
                            .build();
                    equipmentHistoryRepository.save(history);

                    Equipment updatedEquipment = equipmentRepository.save(equipment);
                    return convertToDto(updatedEquipment);
                })
                .collect(Collectors.toList());

        return results;
    }

    private String generateEquipmentNumber(EquipmentCategory category) {
        String lastNumber = equipmentRepository.findLastEquipmentNumberByCategory(category)
                .orElse(null);

        int nextNumber = 1;
        if (lastNumber != null) {
            // 예: "DT-00001"에서 "00001" 추출 후 +1
            String numberPart = lastNumber.substring(lastNumber.indexOf('-') + 1);
            nextNumber = Integer.parseInt(numberPart) + 1;
        }

        // 5자리 숫자로 포맷팅 (예: 00001)
        return String.format("%s-%05d", category.getCode(), nextNumber);
    }

    private EquipmentResponse convertToDto(Equipment equipment) {
        // 출고 날짜 조회 (최근 ISSUE 이력)
        LocalDate issueDate = null;
        if (equipment.getStatus() == EquipmentStatus.ISSUED) {
            issueDate = equipmentHistoryRepository.findByEquipmentIdOrderByActionDateDesc(equipment.getId())
                    .stream()
                    .filter(h -> h.getActionType() == ActionType.ISSUE)
                    .findFirst()
                    .map(EquipmentHistory::getActionDate)
                    .orElse(null);
        }

        return EquipmentResponse.builder()
                .id(equipment.getId())
                .equipmentNumber(equipment.getEquipmentNumber())
                .category(equipment.getCategory())
                .categoryDisplayName(equipment.getCategory().getDisplayName())
                .manufacturer(equipment.getManufacturer())
                .modelName(equipment.getModelName())
                .purchaser(equipment.getPurchaser())
                .purchaseDate(equipment.getPurchaseDate())
                .status(equipment.getStatus())
                .statusDisplayName(equipment.getStatus().getDisplayName())
                .currentUserId(equipment.getCurrentUser() != null ? equipment.getCurrentUser().getId() : null)
                .currentUserName(equipment.getCurrentUser() != null ? equipment.getCurrentUser().getName() : null)
                .issueDate(issueDate)
                .memo(equipment.getMemo())
                .createdAt(equipment.getCreatedAt())
                .updatedAt(equipment.getUpdatedAt())
                .build();
    }

    private EquipmentHistoryResponse convertHistoryToDto(EquipmentHistory history) {
        return EquipmentHistoryResponse.builder()
                .id(history.getId())
                .equipmentId(history.getEquipment().getId())
                .equipmentNumber(history.getEquipment().getEquipmentNumber())
                .equipmentModelName(history.getEquipment().getModelName())
                .actionType(history.getActionType())
                .actionTypeDisplayName(history.getActionType().getDisplayName())
                .userId(history.getUser() != null ? history.getUser().getId() : null)
                .userName(history.getUser() != null ? history.getUser().getName() : null)
                .actionDate(history.getActionDate())
                .reason(history.getReason())
                .notes(history.getNotes())
                .createdAt(history.getCreatedAt())
                .createdBy(history.getCreatedBy())
                .build();
    }

    public byte[] exportEquipmentsToExcel(List<EquipmentResponse> equipments) throws IOException {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("장비 목록");

            // 헤더 스타일
            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            // 헤더 행 생성
            Row headerRow = sheet.createRow(0);
            String[] headers = {"장비번호", "분류", "제조사", "상품명", "구매자", "구입날짜", "상태", "사용자", "출고날짜", "메모"};
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // 데이터 행 생성
            int rowNum = 1;
            for (EquipmentResponse eq : equipments) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(eq.getEquipmentNumber() != null ? eq.getEquipmentNumber() : "");
                row.createCell(1).setCellValue(eq.getCategoryDisplayName() != null ? eq.getCategoryDisplayName() : "");
                row.createCell(2).setCellValue(eq.getManufacturer() != null ? eq.getManufacturer() : "");
                row.createCell(3).setCellValue(eq.getModelName() != null ? eq.getModelName() : "");
                row.createCell(4).setCellValue(eq.getPurchaser() != null ? eq.getPurchaser() : "");
                row.createCell(5).setCellValue(eq.getPurchaseDate() != null ? eq.getPurchaseDate().toString() : "");
                row.createCell(6).setCellValue(eq.getStatusDisplayName() != null ? eq.getStatusDisplayName() : "");
                row.createCell(7).setCellValue(eq.getCurrentUserName() != null ? eq.getCurrentUserName() : "");
                row.createCell(8).setCellValue(eq.getIssueDate() != null ? eq.getIssueDate().toString() : "");
                row.createCell(9).setCellValue(eq.getMemo() != null ? eq.getMemo() : "");
            }

            // 열 너비 자동 조정
            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
                sheet.setColumnWidth(i, sheet.getColumnWidth(i) + 1000);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }

    public byte[] exportHistoryToExcel(List<EquipmentHistoryResponse> histories) throws IOException {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("분출반납 기록");

            // 헤더 스타일
            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            // 헤더 행 생성
            Row headerRow = sheet.createRow(0);
            String[] headers = {"액션", "장비번호", "상품명", "사용자", "실행날짜", "사유", "비고", "등록일시", "등록자"};
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // 데이터 행 생성
            int rowNum = 1;
            for (EquipmentHistoryResponse history : histories) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(history.getActionTypeDisplayName() != null ? history.getActionTypeDisplayName() : "");
                row.createCell(1).setCellValue(history.getEquipmentNumber() != null ? history.getEquipmentNumber() : "");
                row.createCell(2).setCellValue(history.getEquipmentModelName() != null ? history.getEquipmentModelName() : "");
                row.createCell(3).setCellValue(history.getUserName() != null ? history.getUserName() : "");
                row.createCell(4).setCellValue(history.getActionDate() != null ? history.getActionDate().toString() : "");
                row.createCell(5).setCellValue(history.getReason() != null ? history.getReason() : "");
                row.createCell(6).setCellValue(history.getNotes() != null ? history.getNotes() : "");
                row.createCell(7).setCellValue(history.getCreatedAt() != null ? history.getCreatedAt().toString() : "");
                row.createCell(8).setCellValue(history.getCreatedBy() != null ? history.getCreatedBy() : "");
            }

            // 열 너비 자동 조정
            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
                sheet.setColumnWidth(i, sheet.getColumnWidth(i) + 1000);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }
}
