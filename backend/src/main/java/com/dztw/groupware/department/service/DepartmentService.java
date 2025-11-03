package com.dztw.groupware.department.service;

import com.dztw.groupware.common.exception.ResourceNotFoundException;
import com.dztw.groupware.department.dto.DepartmentCreateRequest;
import com.dztw.groupware.department.dto.DepartmentUpdateRequest;
import com.dztw.groupware.department.dto.DepartmentResponse;
import com.dztw.groupware.department.entity.Department;
import com.dztw.groupware.department.repository.DepartmentRepository;
import com.dztw.groupware.ldap.service.LdapSyncService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final LdapSyncService ldapSyncService;

    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public DepartmentResponse getDepartmentById(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
        return convertToDto(department);
    }

    public List<DepartmentResponse> getRootDepartments() {
        return departmentRepository.findByParentIsNull().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public DepartmentResponse createDepartment(DepartmentCreateRequest request) {
        // 부모 부서 조회 (있는 경우)
        Department parent = null;
        if (request.getParentId() != null) {
            parent = departmentRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent department not found with id: " + request.getParentId()));
        }

        // LDAP에 부서 추가
        ldapSyncService.addDepartmentToLdap(request.getName(), request.getDescription());

        // LDAP DN 생성
        String ldapDn = "ou=" + request.getName() + ",ou=departments,dc=dztw,dc=com";

        // 부서 생성
        Department department = Department.builder()
                .name(request.getName())
                .description(request.getDescription())
                .parent(parent)
                .ldapDn(ldapDn)
                .active(true)
                .build();

        Department savedDepartment = departmentRepository.save(department);
        return convertToDto(savedDepartment);
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentUpdateRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

        // 부모 부서 조회 (있는 경우)
        Department parent = null;
        if (request.getParentId() != null) {
            // 자기 자신을 부모로 설정하려는 경우 방지
            if (request.getParentId().equals(id)) {
                throw new IllegalArgumentException("부서는 자기 자신을 상위 부서로 설정할 수 없습니다.");
            }
            parent = departmentRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent department not found with id: " + request.getParentId()));
        }

        // LDAP에 부서 정보 업데이트
        String oldName = department.getName();
        String newName = request.getName();
        String newDescription = request.getDescription();
        ldapSyncService.updateDepartmentInLdap(oldName, newName, newDescription);

        // 부서 정보 업데이트
        department.setName(request.getName());
        department.setDescription(request.getDescription());
        department.setParent(parent);
        department.setActive(request.getActive());

        // LDAP DN 업데이트 (이름이 변경된 경우)
        if (!oldName.equals(newName)) {
            department.setLdapDn("ou=" + newName + ",ou=departments,dc=dztw,dc=com");
        }

        Department updatedDepartment = departmentRepository.save(department);
        return convertToDto(updatedDepartment);
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

        // 하위 부서가 있는지 확인
        List<Department> children = departmentRepository.findAll().stream()
                .filter(d -> d.getParent() != null && d.getParent().getId().equals(id))
                .collect(Collectors.toList());

        if (!children.isEmpty()) {
            throw new IllegalArgumentException("하위 부서가 있는 부서는 삭제할 수 없습니다. 먼저 하위 부서를 삭제하거나 이동해주세요.");
        }

        // LDAP에서 부서 삭제
        ldapSyncService.deleteDepartmentFromLdap(department.getName());

        departmentRepository.delete(department);
    }

    private DepartmentResponse convertToDto(Department department) {
        return DepartmentResponse.builder()
                .id(department.getId())
                .name(department.getName())
                .description(department.getDescription())
                .parentId(department.getParent() != null ? department.getParent().getId() : null)
                .parentName(department.getParent() != null ? department.getParent().getName() : null)
                .active(department.getActive())
                .build();
    }

}
