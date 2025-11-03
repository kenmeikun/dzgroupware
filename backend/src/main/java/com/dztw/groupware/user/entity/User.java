package com.dztw.groupware.user.entity;

import com.dztw.groupware.common.entity.BaseEntity;
import com.dztw.groupware.department.entity.Department;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 50)
    private String username; // LDAP uid

    @Column(nullable = false, length = 100)
    private String name; // cn from LDAP

    @Column(length = 100)
    private String email;

    @Column(length = 20)
    private String employeeNumber;

    @Column(length = 50)
    private String position; // title from LDAP

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private UserRole role;

    @Column(nullable = false)
    private Boolean active = true;

    @Column(length = 500)
    private String ldapDn; // LDAP Distinguished Name

    @Column(length = 500)
    private String profileImagePath; // 프로필 이미지 경로

}
