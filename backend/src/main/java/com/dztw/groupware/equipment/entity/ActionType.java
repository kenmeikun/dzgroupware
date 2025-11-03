package com.dztw.groupware.equipment.entity;

public enum ActionType {
    ISSUE("분출"),
    RETURN("반납"),
    DISPOSE("폐기");

    private final String displayName;

    ActionType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
