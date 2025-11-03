package com.dztw.groupware.equipment.repository;

import com.dztw.groupware.equipment.entity.Equipment;
import com.dztw.groupware.equipment.entity.EquipmentCategory;
import com.dztw.groupware.equipment.entity.EquipmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

    Optional<Equipment> findByEquipmentNumber(String equipmentNumber);

    boolean existsByEquipmentNumber(String equipmentNumber);

    List<Equipment> findByStatus(EquipmentStatus status);

    List<Equipment> findByCurrentUserId(Long userId);

    @Query("SELECT e.equipmentNumber FROM Equipment e " +
           "WHERE e.category = :category " +
           "ORDER BY e.equipmentNumber DESC LIMIT 1")
    Optional<String> findLastEquipmentNumberByCategory(@Param("category") EquipmentCategory category);
}
