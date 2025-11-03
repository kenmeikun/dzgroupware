package com.dztw.groupware.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.file.upload-dir}")
    private String uploadDir;

    @Value("${app.file.expense-attachment-dir}")
    private String expenseAttachmentDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // /files/** 경로로 접근하면 실제 파일 시스템의 업로드 디렉토리에서 파일을 제공
        registry.addResourceHandler("/files/**")
                .addResourceLocations("file:" + uploadDir + "/");

        // 지출 첨부파일용 별도 경로 추가
        registry.addResourceHandler("/expense-attachments/**")
                .addResourceLocations("file:" + expenseAttachmentDir + "/");
    }
}
