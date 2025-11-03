package com.dztw.groupware.ldap.service;

import com.dztw.groupware.department.entity.Department;
import com.dztw.groupware.department.repository.DepartmentRepository;
import com.dztw.groupware.user.entity.User;
import com.dztw.groupware.user.entity.UserRole;
import com.dztw.groupware.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ldap.core.DirContextOperations;
import org.springframework.ldap.core.LdapTemplate;
import org.springframework.ldap.core.support.AbstractContextMapper;
import org.springframework.ldap.query.LdapQueryBuilder;
import org.springframework.ldap.support.LdapNameBuilder;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.naming.Name;
import javax.naming.NamingException;
import javax.naming.directory.*;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class LdapSyncService {

    private final LdapTemplate ldapTemplate;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;

    @Scheduled(cron = "${app.ldap.sync.cron}")
    @Transactional
    public void syncFromLdap() {
        log.info("Starting LDAP synchronization...");

        try {
            syncDepartments();
            syncUsers();
            log.info("LDAP synchronization completed successfully");
        } catch (Exception e) {
            log.error("Error during LDAP synchronization", e);
        }
    }

    private void syncDepartments() {
        log.info("Syncing departments from LDAP...");

        List<Department> departments = ldapTemplate.search(
                LdapQueryBuilder.query().base("ou=departments").where("objectClass").is("organizationalUnit"),
                (Attributes attrs) -> {
                    try {
                        String ou = (String) attrs.get("ou").get();
                        String description = attrs.get("description") != null
                                ? (String) attrs.get("description").get()
                                : null;
                        String dn = attrs.get("distinguishedName") != null
                                ? (String) attrs.get("distinguishedName").get()
                                : "ou=" + ou + ",ou=departments,dc=dztw,dc=com";

                        return Department.builder()
                                .name(ou)
                                .description(description)
                                .ldapDn(dn)
                                .active(true)
                                .build();
                    } catch (NamingException e) {
                        log.error("Error parsing department attributes", e);
                        return null;
                    }
                }
        );

        for (Department dept : departments) {
            if (dept != null) {
                departmentRepository.findByName(dept.getName())
                        .ifPresentOrElse(
                                existing -> {
                                    existing.setDescription(dept.getDescription());
                                    existing.setLdapDn(dept.getLdapDn());
                                    departmentRepository.save(existing);
                                },
                                () -> departmentRepository.save(dept)
                        );
            }
        }

        log.info("Synced {} departments", departments.size());
    }

    private void syncUsers() {
        log.info("Syncing users from LDAP...");

        List<User> users = ldapTemplate.search(
                LdapQueryBuilder.query().base("ou=users").where("objectClass").is("inetOrgPerson"),
                (Attributes attrs) -> {
                    try {
                        String uid = (String) attrs.get("uid").get();
                        String cn = (String) attrs.get("cn").get();
                        String mail = attrs.get("mail") != null ? (String) attrs.get("mail").get() : null;
                        String employeeNumber = attrs.get("employeeNumber") != null
                                ? (String) attrs.get("employeeNumber").get()
                                : null;
                        String title = attrs.get("title") != null ? (String) attrs.get("title").get() : null;
                        String departmentNumber = attrs.get("departmentNumber") != null
                                ? (String) attrs.get("departmentNumber").get()
                                : null;
                        String dn = "uid=" + uid + ",ou=users,dc=dztw,dc=com";

                        User user = User.builder()
                                .username(uid)
                                .name(cn)
                                .email(mail)
                                .employeeNumber(employeeNumber)
                                .position(title)
                                .ldapDn(dn)
                                .active(true)
                                .role(determineUserRole(uid, title))
                                .build();

                        if (departmentNumber != null) {
                            departmentRepository.findByName(departmentNumber)
                                    .ifPresent(user::setDepartment);
                        }

                        return user;
                    } catch (NamingException e) {
                        log.error("Error parsing user attributes", e);
                        return null;
                    }
                }
        );

        for (User user : users) {
            if (user != null) {
                userRepository.findByUsername(user.getUsername())
                        .ifPresentOrElse(
                                existing -> {
                                    existing.setName(user.getName());
                                    existing.setEmail(user.getEmail());
                                    existing.setEmployeeNumber(user.getEmployeeNumber());
                                    existing.setPosition(user.getPosition());
                                    existing.setDepartment(user.getDepartment());
                                    existing.setLdapDn(user.getLdapDn());
                                    userRepository.save(existing);
                                },
                                () -> userRepository.save(user)
                        );
            }
        }

        log.info("Synced {} users", users.size());
    }

    private UserRole determineUserRole(String username, String title) {
        if ("admin".equals(username)) {
            return UserRole.ADMIN;
        }
        if (title != null && (title.contains("부장") || title.contains("팀장"))) {
            return UserRole.MANAGER;
        }
        return UserRole.EMPLOYEE;
    }

    /**
     * LDAP에 새 사용자 추가
     */
    @Transactional
    public void addUserToLdap(String username, String name, String password, String email,
                              String employeeNumber, String position, String departmentName) {
        log.info("Adding user to LDAP: {}", username);

        Name dn = LdapNameBuilder.newInstance()
                .add("ou", "users")
                .add("uid", username)
                .build();

        BasicAttributes attributes = new BasicAttributes();
        BasicAttribute objectClass = new BasicAttribute("objectClass");
        objectClass.add("inetOrgPerson");
        objectClass.add("organizationalPerson");
        objectClass.add("person");
        objectClass.add("top");
        attributes.put(objectClass);

        attributes.put("uid", username);
        attributes.put("cn", name);
        attributes.put("sn", name);
        attributes.put("userPassword", password);

        if (email != null && !email.isEmpty()) {
            attributes.put("mail", email);
        }
        if (employeeNumber != null && !employeeNumber.isEmpty()) {
            attributes.put("employeeNumber", employeeNumber);
        }
        if (position != null && !position.isEmpty()) {
            attributes.put("title", position);
        }
        if (departmentName != null && !departmentName.isEmpty()) {
            attributes.put("departmentNumber", departmentName);
        }

        try {
            ldapTemplate.bind(dn, null, attributes);
            log.info("User {} successfully added to LDAP", username);
        } catch (Exception e) {
            log.error("Failed to add user to LDAP: {}", username, e);
            throw new RuntimeException("LDAP에 사용자 추가 실패: " + e.getMessage(), e);
        }
    }

    /**
     * LDAP에 새 부서 추가
     */
    @Transactional
    public void addDepartmentToLdap(String departmentName, String description) {
        log.info("Adding department to LDAP: {}", departmentName);

        Name dn = LdapNameBuilder.newInstance()
                .add("ou", "departments")
                .add("ou", departmentName)
                .build();

        BasicAttributes attributes = new BasicAttributes();
        BasicAttribute objectClass = new BasicAttribute("objectClass");
        objectClass.add("organizationalUnit");
        objectClass.add("top");
        attributes.put(objectClass);

        attributes.put("ou", departmentName);

        if (description != null && !description.isEmpty()) {
            attributes.put("description", description);
        }

        try {
            ldapTemplate.bind(dn, null, attributes);
            log.info("Department {} successfully added to LDAP", departmentName);
        } catch (Exception e) {
            log.error("Failed to add department to LDAP: {}", departmentName, e);
            throw new RuntimeException("LDAP에 부서 추가 실패: " + e.getMessage(), e);
        }
    }

    /**
     * LDAP에서 부서 삭제
     */
    @Transactional
    public void deleteDepartmentFromLdap(String departmentName) {
        log.info("Deleting department from LDAP: {}", departmentName);

        Name dn = LdapNameBuilder.newInstance()
                .add("ou", "departments")
                .add("ou", departmentName)
                .build();

        try {
            ldapTemplate.unbind(dn);
            log.info("Department {} successfully deleted from LDAP", departmentName);
        } catch (Exception e) {
            log.error("Failed to delete department from LDAP: {}", departmentName, e);
            // 부서 삭제는 실패해도 DB에서는 삭제하도록 예외를 던지지 않음
            log.warn("LDAP 부서 삭제 실패했지만 계속 진행합니다.");
        }
    }

    /**
     * LDAP에서 부서 정보 수정
     * 주의: 부서 이름(ou) 변경은 지원하지 않음. description만 수정 가능
     */
    @Transactional
    public void updateDepartmentInLdap(String oldDepartmentName, String newDepartmentName, String description) {
        log.info("Updating department in LDAP: {} -> {}", oldDepartmentName, newDepartmentName);

        // 부서 이름이 변경된 경우, 기존 부서 삭제하고 새로 생성
        if (!oldDepartmentName.equals(newDepartmentName)) {
            log.info("Department name changed, recreating in LDAP");
            deleteDepartmentFromLdap(oldDepartmentName);
            addDepartmentToLdap(newDepartmentName, description);
            return;
        }

        // 이름이 같으면 description만 수정
        Name dn = LdapNameBuilder.newInstance()
                .add("ou", "departments")
                .add("ou", oldDepartmentName)
                .build();

        List<ModificationItem> mods = new ArrayList<>();

        if (description != null && !description.isEmpty()) {
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("description", description)));
        } else {
            // description이 null이면 삭제
            try {
                mods.add(new ModificationItem(DirContext.REMOVE_ATTRIBUTE,
                        new BasicAttribute("description")));
            } catch (Exception e) {
                log.debug("No description to remove");
            }
        }

        if (!mods.isEmpty()) {
            try {
                ldapTemplate.modifyAttributes(dn, mods.toArray(new ModificationItem[0]));
                log.info("Department {} successfully updated in LDAP", oldDepartmentName);
            } catch (Exception e) {
                log.error("Failed to update department in LDAP: {}", oldDepartmentName, e);
                throw new RuntimeException("LDAP에 부서 수정 실패: " + e.getMessage(), e);
            }
        }
    }

    /**
     * LDAP에서 사용자 정보 수정
     */
    @Transactional
    public void updateUserInLdap(String username, String name, String email,
                                 String employeeNumber, String position, String departmentName) {
        log.info("Updating user in LDAP: {}", username);

        Name dn = LdapNameBuilder.newInstance()
                .add("ou", "users")
                .add("uid", username)
                .build();

        List<ModificationItem> mods = new ArrayList<>();

        // name (cn, sn) 수정
        if (name != null && !name.isEmpty()) {
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("cn", name)));
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("sn", name)));
        }

        // email 수정
        if (email != null && !email.isEmpty()) {
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("mail", email)));
        }

        // employeeNumber 수정
        if (employeeNumber != null && !employeeNumber.isEmpty()) {
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("employeeNumber", employeeNumber)));
        }

        // position (title) 수정
        if (position != null && !position.isEmpty()) {
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("title", position)));
        }

        // departmentName (departmentNumber) 수정
        if (departmentName != null && !departmentName.isEmpty()) {
            mods.add(new ModificationItem(DirContext.REPLACE_ATTRIBUTE,
                    new BasicAttribute("departmentNumber", departmentName)));
        }

        if (!mods.isEmpty()) {
            try {
                ldapTemplate.modifyAttributes(dn, mods.toArray(new ModificationItem[0]));
                log.info("User {} successfully updated in LDAP", username);
            } catch (Exception e) {
                log.error("Failed to update user in LDAP: {}", username, e);
                throw new RuntimeException("LDAP에 사용자 수정 실패: " + e.getMessage(), e);
            }
        }
    }

    /**
     * LDAP에서 사용자 삭제
     */
    @Transactional
    public void deleteUserFromLdap(String username) {
        log.info("Deleting user from LDAP: {}", username);

        Name dn = LdapNameBuilder.newInstance()
                .add("ou", "users")
                .add("uid", username)
                .build();

        try {
            ldapTemplate.unbind(dn);
            log.info("User {} successfully deleted from LDAP", username);
        } catch (Exception e) {
            log.error("Failed to delete user from LDAP: {}", username, e);
            // 사용자 삭제는 실패해도 DB에서는 삭제하도록 예외를 던지지 않음
            log.warn("LDAP 사용자 삭제 실패했지만 계속 진행합니다.");
        }
    }

}
