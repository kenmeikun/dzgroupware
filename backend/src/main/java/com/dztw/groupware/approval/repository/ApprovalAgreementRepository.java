package com.dztw.groupware.approval.repository;

import com.dztw.groupware.approval.entity.ApprovalAgreement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApprovalAgreementRepository extends JpaRepository<ApprovalAgreement, Long> {

    List<ApprovalAgreement> findByApprovalIdOrderByOrderAsc(Long approvalId);

    List<ApprovalAgreement> findByUserIdOrderByCreatedAtDesc(Long userId);

    void deleteByApprovalId(Long approvalId);
}
