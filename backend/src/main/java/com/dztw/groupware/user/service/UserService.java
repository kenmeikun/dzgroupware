package com.dztw.groupware.user.service;

import com.dztw.groupware.common.exception.ResourceNotFoundException;
import com.dztw.groupware.department.entity.Department;
import com.dztw.groupware.department.repository.DepartmentRepository;
import com.dztw.groupware.ldap.service.LdapSyncService;
import com.dztw.groupware.user.dto.UserCreateRequest;
import com.dztw.groupware.user.dto.UserUpdateRequest;
import com.dztw.groupware.user.dto.UserResponse;
import com.dztw.groupware.user.entity.User;
import com.dztw.groupware.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final LdapSyncService ldapSyncService;

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return convertToDto(user);
    }

    public UserResponse getUserByUsername(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + username));
        return convertToDto(user);
    }

    @Transactional
    public UserResponse createUser(UserCreateRequest request) {
        // 중복 아이디 확인
        if (userRepository.findByUsername(request.getUsername()).isPresent()) {
            throw new IllegalArgumentException("이미 존재하는 아이디입니다: " + request.getUsername());
        }

        // 사번 중복 확인
        if (request.getEmployeeNumber() != null && !request.getEmployeeNumber().isEmpty()) {
            if (userRepository.existsByEmployeeNumber(request.getEmployeeNumber())) {
                throw new IllegalArgumentException("이미 존재하는 사번입니다: " + request.getEmployeeNumber());
            }
        }

        // 부서 조회
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));

        // LDAP에 사용자 추가
        ldapSyncService.addUserToLdap(
                request.getUsername(),
                request.getName(),
                request.getPassword(),
                request.getEmail(),
                request.getEmployeeNumber(),
                request.getPosition(),
                department.getName()
        );

        // DB에 사용자 추가
        String ldapDn = "uid=" + request.getUsername() + ",ou=users,dc=dztw,dc=com";
        User user = User.builder()
                .username(request.getUsername())
                .name(request.getName())
                .email(request.getEmail())
                .employeeNumber(request.getEmployeeNumber())
                .position(request.getPosition())
                .department(department)
                .role(request.getRole())
                .active(request.getActive())
                .ldapDn(ldapDn)
                .build();

        User savedUser = userRepository.save(user);
        return convertToDto(savedUser);
    }

    public String getNextEmployeeNumber() {
        Optional<String> lastEmployeeNumber = userRepository.findLastEmployeeNumber();
        if (lastEmployeeNumber.isPresent()) {
            try {
                int nextNumber = Integer.parseInt(lastEmployeeNumber.get()) + 1;
                return String.valueOf(nextNumber);
            } catch (NumberFormatException e) {
                return "1";
            }
        }
        return "1";
    }

    @Transactional
    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        // 부서 조회
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));

        // LDAP에 사용자 정보 업데이트
        ldapSyncService.updateUserInLdap(
                user.getUsername(),
                user.getName(),  // name은 변경하지 않음 (UserUpdateRequest에 없음)
                request.getEmail(),
                user.getEmployeeNumber(),  // employeeNumber는 변경하지 않음 (UserUpdateRequest에 없음)
                request.getPosition(),
                department.getName()
        );

        // 사용자 정보 업데이트
        user.setEmail(request.getEmail());
        user.setPosition(request.getPosition());
        user.setDepartment(department);
        user.setRole(request.getRole());
        user.setActive(request.getActive());

        User updatedUser = userRepository.save(user);
        return convertToDto(updatedUser);
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        // admin 사용자는 삭제 불가
        if ("admin".equals(user.getUsername())) {
            throw new IllegalArgumentException("관리자 계정은 삭제할 수 없습니다.");
        }

        // LDAP에서 사용자 삭제
        ldapSyncService.deleteUserFromLdap(user.getUsername());

        // DB에서 사용자 삭제
        userRepository.delete(user);
    }

    @Transactional
    public UserResponse updateProfileImage(Long userId, String profileImagePath) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        user.setProfileImagePath(profileImagePath);
        User updatedUser = userRepository.save(user);
        return convertToDto(updatedUser);
    }

    private UserResponse convertToDto(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .name(user.getName())
                .email(user.getEmail())
                .employeeNumber(user.getEmployeeNumber())
                .position(user.getPosition())
                .departmentName(user.getDepartment() != null ? user.getDepartment().getName() : null)
                .role(user.getRole())
                .active(user.getActive())
                .profileImagePath(user.getProfileImagePath())
                .build();
    }

}
