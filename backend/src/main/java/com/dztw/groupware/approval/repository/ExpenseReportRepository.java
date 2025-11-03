package com.dztw.groupware.approval.repository;

import com.dztw.groupware.approval.entity.Approval;
import com.dztw.groupware.approval.entity.ExpenseReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ExpenseReportRepository extends JpaRepository<ExpenseReport, Long> {

    Optional<ExpenseReport> findByApproval(Approval approval);
}
