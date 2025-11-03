package com.dztw.groupware.user.dto;

import com.dztw.groupware.user.entity.UserRole;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserUpdateRequest {

    private String email;

    private String position;

    @NotNull(message = "부서는 필수입니다")
    private Long departmentId;

    @NotNull(message = "권한은 필수입니다")
    private UserRole role;

    @NotNull(message = "상태는 필수입니다")
    private Boolean active;

}
