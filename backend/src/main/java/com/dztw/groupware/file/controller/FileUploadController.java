package com.dztw.groupware.file.controller;

import com.dztw.groupware.common.dto.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/files")
public class FileUploadController {

    @Value("${app.file.profile-image-dir}")
    private String profileImageDir;

    @Value("${app.file.expense-attachment-dir:file/expense-attachments}")
    private String expenseAttachmentDir;

    @PostMapping("/upload/profile")
    public ResponseEntity<ApiResponse<String>> uploadProfileImage(@RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body(ApiResponse.error("파일이 비어있습니다."));
            }

            // 파일 확장자 검증
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null) {
                return ResponseEntity.badRequest().body(ApiResponse.error("파일명이 유효하지 않습니다."));
            }

            String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            if (!extension.matches("\\.(jpg|jpeg|png|gif)$")) {
                return ResponseEntity.badRequest().body(ApiResponse.error("이미지 파일만 업로드 가능합니다. (jpg, jpeg, png, gif)"));
            }

            // 디렉토리 생성
            File directory = new File(profileImageDir);
            if (!directory.exists()) {
                directory.mkdirs();
            }

            // 고유한 파일명 생성
            String filename = UUID.randomUUID().toString() + extension;
            Path filePath = Paths.get(profileImageDir, filename);

            // 파일 저장
            Files.copy(file.getInputStream(), filePath);

            // 클라이언트가 접근할 수 있는 경로 반환
            String fileUrl = "/profiles/" + filename;
            log.info("Profile image uploaded: {}", fileUrl);

            return ResponseEntity.ok(ApiResponse.success(fileUrl));
        } catch (IOException e) {
            log.error("Failed to upload profile image", e);
            return ResponseEntity.internalServerError().body(ApiResponse.error("파일 업로드에 실패했습니다."));
        }
    }

    @PostMapping("/upload/expense-attachment")
    public ResponseEntity<ApiResponse<String>> uploadExpenseAttachment(@RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body(ApiResponse.error("파일이 비어있습니다."));
            }

            // 파일 확장자 검증
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null) {
                return ResponseEntity.badRequest().body(ApiResponse.error("파일명이 유효하지 않습니다."));
            }

            // 파일 크기 검증 (20MB 제한)
            if (file.getSize() > 20 * 1024 * 1024) {
                return ResponseEntity.badRequest().body(ApiResponse.error("파일 크기는 20MB를 초과할 수 없습니다."));
            }

            // 디렉토리 생성
            File directory = new File(expenseAttachmentDir);
            if (!directory.exists()) {
                directory.mkdirs();
            }

            // 고유한 파일명 생성 (원본 파일명 보존)
            String extension = "";
            int lastDotIndex = originalFilename.lastIndexOf(".");
            if (lastDotIndex > 0) {
                extension = originalFilename.substring(lastDotIndex);
            }
            String filename = UUID.randomUUID().toString() + extension;
            Path filePath = Paths.get(expenseAttachmentDir, filename);

            // 파일 저장
            Files.copy(file.getInputStream(), filePath);

            // 클라이언트가 접근할 수 있는 경로 반환
            String fileUrl = "/expense-attachments/" + filename;
            log.info("Expense attachment uploaded: {} (original: {})", fileUrl, originalFilename);

            return ResponseEntity.ok(ApiResponse.success(fileUrl));
        } catch (IOException e) {
            log.error("Failed to upload expense attachment", e);
            return ResponseEntity.internalServerError().body(ApiResponse.error("파일 업로드에 실패했습니다."));
        }
    }

    @GetMapping("/profiles/{filename:.+}")
    public ResponseEntity<Resource> serveProfileImage(@PathVariable String filename) {
        try {
            Path filePath = Paths.get(profileImageDir).resolve(filename);
            Resource resource = new FileSystemResource(filePath);

            if (!resource.exists() || !resource.isReadable()) {
                log.warn("Profile image not found or not readable: {}", filename);
                return ResponseEntity.notFound().build();
            }

            // 파일 확장자에 따른 Content-Type 설정
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000")
                    .body(resource);
        } catch (IOException e) {
            log.error("Failed to serve profile image: {}", filename, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/expense-attachments/{filename:.+}")
    public ResponseEntity<Resource> serveExpenseAttachment(@PathVariable String filename) {
        try {
            Path filePath = Paths.get(expenseAttachmentDir).resolve(filename);
            Resource resource = new FileSystemResource(filePath);

            if (!resource.exists() || !resource.isReadable()) {
                log.warn("Expense attachment not found or not readable: {}", filename);
                return ResponseEntity.notFound().build();
            }

            // 파일 확장자에 따른 Content-Type 설정
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .body(resource);
        } catch (IOException e) {
            log.error("Failed to serve expense attachment: {}", filename, e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
