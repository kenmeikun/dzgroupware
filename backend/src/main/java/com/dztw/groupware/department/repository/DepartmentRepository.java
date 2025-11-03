package com.dztw.groupware.department.repository;

import com.dztw.groupware.department.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DepartmentRepository extends JpaRepository<Department, Long> {
    Optional<Department> findByName(String name);
    Optional<Department> findByLdapDn(String ldapDn);
    List<Department> findByParentIsNull();
    List<Department> findByParent(Department parent);
}
