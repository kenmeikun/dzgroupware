package com.dztw.groupware.approval.repository;

import com.dztw.groupware.approval.entity.ExpenseItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExpenseItemRepository extends JpaRepository<ExpenseItem, Long> {

    List<ExpenseItem> findByExpenseReportIdOrderByOrderAsc(Long expenseReportId);

    void deleteByExpenseReportId(Long expenseReportId);
}
