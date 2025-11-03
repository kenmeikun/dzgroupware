package com.dztw.groupware.equipment.entity;

public enum EquipmentStatus {
    STOCK("재고"),
    ISSUED("출고중"),
    DISPOSED("폐기");

    private final String displayName;

    EquipmentStatus(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
