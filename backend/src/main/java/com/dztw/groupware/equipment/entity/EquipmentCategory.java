package com.dztw.groupware.equipment.entity;

public enum EquipmentCategory {
    DESKTOP("DT", "데스크탑"),
    MONITOR("MO", "모니터"),
    NOTEBOOK("NO", "노트북"),
    PROJECTOR("PJ", "프로젝터"),
    PHONE("HP", "핸드폰"),
    PRINTER("PR", "프린터"),
    USB_HUB("US", "USB허브"),
    ETC("ET", "기타장비");

    private final String code;
    private final String displayName;

    EquipmentCategory(String code, String displayName) {
        this.code = code;
        this.displayName = displayName;
    }

    public String getCode() {
        return code;
    }

    public String getDisplayName() {
        return displayName;
    }
}
