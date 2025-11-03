package com.dztw.groupware.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

    private String token;
    private String username;
    private String name;
    private String email;
    private String employeeNumber;
    private String position;
    private String departmentName;
    private String role;
    private Boolean active;
    private String profileImagePath;

}
