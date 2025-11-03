package com.dztw.groupware.user.dto;

import com.dztw.groupware.user.entity.UserRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserCreateRequest {

    @NotBlank(message = "아이디는 필수입니다")
    private String username;

    @NotBlank(message = "이름은 필수입니다")
    private String name;

    @NotBlank(message = "비밀번호는 필수입니다")
    private String password;

    private String email;

    private String employeeNumber;

    private String position;

    @NotNull(message = "부서는 필수입니다")
    private Long departmentId;

    @NotNull(message = "권한은 필수입니다")
    private UserRole role;

    private Boolean active = true;

}
