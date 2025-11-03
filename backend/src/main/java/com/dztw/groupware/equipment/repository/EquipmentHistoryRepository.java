package com.dztw.groupware.equipment.repository;

import com.dztw.groupware.equipment.entity.ActionType;
import com.dztw.groupware.equipment.entity.EquipmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface EquipmentHistoryRepository extends JpaRepository<EquipmentHistory, Long> {

    List<EquipmentHistory> findByEquipmentIdOrderByActionDateDesc(Long equipmentId);

    @Query("SELECT eh FROM EquipmentHistory eh " +
           "ORDER BY eh.actionDate DESC, eh.createdAt DESC")
    List<EquipmentHistory> findAllOrderByActionDateDesc();

    @Query("SELECT eh FROM EquipmentHistory eh " +
           "WHERE eh.user.id = :userId " +
           "ORDER BY eh.actionDate DESC")
    List<EquipmentHistory> findByUserIdOrderByActionDateDesc(@Param("userId") Long userId);

    @Query("SELECT eh FROM EquipmentHistory eh " +
           "WHERE (:actionType IS NULL OR eh.actionType = :actionType) " +
           "AND (:searchKeyword IS NULL OR :searchKeyword = '' OR " +
           "     (eh.user IS NOT NULL AND LOWER(eh.user.name) LIKE LOWER(CONCAT('%', :searchKeyword, '%'))) OR " +
           "     LOWER(eh.equipment.equipmentNumber) LIKE LOWER(CONCAT('%', :searchKeyword, '%'))) " +
           "AND (CAST(:startDate AS date) IS NULL OR eh.actionDate >= :startDate) " +
           "AND (CAST(:endDate AS date) IS NULL OR eh.actionDate <= :endDate) " +
           "ORDER BY eh.actionDate DESC, eh.createdAt DESC")
    List<EquipmentHistory> searchHistory(
            @Param("actionType") ActionType actionType,
            @Param("searchKeyword") String searchKeyword,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
