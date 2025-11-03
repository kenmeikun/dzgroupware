package com.dztw.groupware.user.repository;

import com.dztw.groupware.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmployeeNumber(String employeeNumber);
    boolean existsByUsername(String username);
    boolean existsByEmployeeNumber(String employeeNumber);

    @Query("SELECT u FROM User u WHERE u.department.id = :departmentId ORDER BY u.name")
    List<User> findByDepartmentId(Long departmentId);

    @Query("SELECT u.employeeNumber FROM User u WHERE u.employeeNumber IS NOT NULL AND u.employeeNumber != '' ORDER BY CAST(u.employeeNumber AS integer) DESC LIMIT 1")
    Optional<String> findLastEmployeeNumber();
}
