package com.dztw.groupware.ldap.controller;

import com.dztw.groupware.common.dto.ApiResponse;
import com.dztw.groupware.ldap.service.LdapSyncService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ldap")
@RequiredArgsConstructor
public class LdapSyncController {

    private final LdapSyncService ldapSyncService;

    @PostMapping("/sync")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> syncFromLdap() {
        ldapSyncService.syncFromLdap();
        return ResponseEntity.ok(ApiResponse.success("LDAP 동기화가 완료되었습니다."));
    }

}
