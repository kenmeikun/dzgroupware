package com.dztw.groupware.user.controller;

import com.dztw.groupware.common.dto.ApiResponse;
import com.dztw.groupware.user.dto.UserCreateRequest;
import com.dztw.groupware.user.dto.UserUpdateRequest;
import com.dztw.groupware.user.dto.UserResponse;
import com.dztw.groupware.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        List<UserResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable Long id) {
        UserResponse user = userService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(Principal principal) {
        UserResponse user = userService.getUserByUsername(principal.getName());
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> createUser(@Valid @RequestBody UserCreateRequest request) {
        UserResponse user = userService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(user));
    }

    @GetMapping("/next-employee-number")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> getNextEmployeeNumber() {
        String nextNumber = userService.getNextEmployeeNumber();
        return ResponseEntity.ok(ApiResponse.success(nextNumber));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest request) {
        UserResponse user = userService.updateUser(id, request);
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PutMapping("/me/profile-image")
    public ResponseEntity<ApiResponse<UserResponse>> updateMyProfileImage(
            @RequestBody ProfileImageUpdateRequest request,
            Principal principal) {
        UserResponse currentUser = userService.getUserByUsername(principal.getName());
        UserResponse updatedUser = userService.updateProfileImage(currentUser.getId(), request.getProfileImagePath());
        return ResponseEntity.ok(ApiResponse.success(updatedUser));
    }

    // Inner DTO for profile image update
    public static class ProfileImageUpdateRequest {
        private String profileImagePath;

        public String getProfileImagePath() {
            return profileImagePath;
        }

        public void setProfileImagePath(String profileImagePath) {
            this.profileImagePath = profileImagePath;
        }
    }

}
