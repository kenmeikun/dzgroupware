package com.dztw.groupware.approval.repository;

import com.dztw.groupware.approval.entity.Approval;
import com.dztw.groupware.approval.entity.ApprovalLine;
import com.dztw.groupware.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApprovalLineRepository extends JpaRepository<ApprovalLine, Long> {

    List<ApprovalLine> findByApprovalOrderBySequenceAsc(Approval approval);

    Optional<ApprovalLine> findByApprovalAndApprover(Approval approval, User approver);

    List<ApprovalLine> findByApproverOrderByCreatedAtDesc(User approver);
}
