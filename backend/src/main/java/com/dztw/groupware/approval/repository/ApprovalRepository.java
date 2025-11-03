package com.dztw.groupware.approval.repository;

import com.dztw.groupware.approval.entity.Approval;
import com.dztw.groupware.approval.entity.ApprovalStatus;
import com.dztw.groupware.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApprovalRepository extends JpaRepository<Approval, Long> {

    // 내가 기안한 문서 조회
    @Query("SELECT DISTINCT a FROM Approval a " +
           "LEFT JOIN FETCH a.drafter " +
           "LEFT JOIN FETCH a.expenseReport " +
           "WHERE a.drafter = :drafter " +
           "ORDER BY a.createdAt DESC")
    List<Approval> findByDrafterOrderByCreatedAtDesc(@Param("drafter") User drafter);

    // 내가 기안한 문서 중 특정 상태인 것 조회
    List<Approval> findByDrafterAndStatusOrderByCreatedAtDesc(User drafter, ApprovalStatus status);

    // 내가 결재해야 할 문서 조회 (결재선에 내가 포함되어 있고, 내 차례인 문서)
    @Query("SELECT DISTINCT a FROM Approval a " +
           "JOIN a.approvalLines al " +
           "LEFT JOIN FETCH a.drafter " +
           "LEFT JOIN FETCH a.expenseReport " +
           "WHERE al.approver = :approver " +
           "AND a.status = 'PENDING' " +
           "AND al.status = 'PENDING' " +
           "AND NOT EXISTS (" +
           "  SELECT 1 FROM ApprovalLine al2 " +
           "  WHERE al2.approval = a " +
           "  AND al2.sequence < al.sequence " +
           "  AND al2.status = 'PENDING'" +
           ") " +
           "ORDER BY a.createdAt DESC")
    List<Approval> findPendingApprovalsByApprover(@Param("approver") User approver);

    // 내가 결재한 문서 조회
    @Query("SELECT DISTINCT a FROM Approval a " +
           "JOIN a.approvalLines al " +
           "LEFT JOIN FETCH a.drafter " +
           "LEFT JOIN FETCH a.expenseReport " +
           "WHERE al.approver = :approver " +
           "AND al.status IN ('APPROVED', 'REJECTED') " +
           "ORDER BY a.createdAt DESC")
    List<Approval> findApprovedDocumentsByApprover(@Param("approver") User approver);

    // 문서 번호로 조회
    boolean existsByDocumentNumber(String documentNumber);
}
