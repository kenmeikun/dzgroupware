package com.dztw.groupware.user.dto;

import com.dztw.groupware.user.entity.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private Long id;
    private String username;
    private String name;
    private String email;
    private String employeeNumber;
    private String position;
    private String departmentName;
    private UserRole role;
    private Boolean active;
    private String profileImagePath;

}
