package com.dztw.groupware.department.dto;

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
public class DepartmentUpdateRequest {

    @NotBlank(message = "부서명은 필수입니다")
    private String name;

    private String description;

    private Long parentId;

    @NotNull(message = "상태는 필수입니다")
    private Boolean active;

}
