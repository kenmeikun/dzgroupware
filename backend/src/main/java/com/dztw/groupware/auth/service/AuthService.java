package com.dztw.groupware.auth.service;

import com.dztw.groupware.auth.dto.LoginRequest;
import com.dztw.groupware.auth.dto.LoginResponse;
import com.dztw.groupware.security.JwtTokenProvider;
import com.dztw.groupware.user.entity.User;
import com.dztw.groupware.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ldap.core.LdapTemplate;
import org.springframework.ldap.filter.EqualsFilter;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final LdapTemplate ldapTemplate;
    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        // 1. LDAP 인증
        if (!authenticateWithLdap(request.getUsername(), request.getPassword())) {
            throw new BadCredentialsException("Invalid username or password");
        }

        // 2. 사용자 정보 조회
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("User not found in database"));

        // 3. JWT 토큰 생성
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                user.getUsername(),
                null,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );

        String token = jwtTokenProvider.generateToken(authentication);

        return LoginResponse.builder()
                .token(token)
                .username(user.getUsername())
                .name(user.getName())
                .email(user.getEmail())
                .employeeNumber(user.getEmployeeNumber())
                .position(user.getPosition())
                .departmentName(user.getDepartment() != null ? user.getDepartment().getName() : null)
                .role(user.getRole().name())
                .active(user.getActive())
                .profileImagePath(user.getProfileImagePath())
                .build();
    }

    private boolean authenticateWithLdap(String username, String password) {
        try {
            EqualsFilter filter = new EqualsFilter("uid", username);
            return ldapTemplate.authenticate("ou=users", filter.encode(), password);
        } catch (Exception e) {
            log.error("LDAP authentication failed for user: {}", username, e);
            return false;
        }
    }

}
