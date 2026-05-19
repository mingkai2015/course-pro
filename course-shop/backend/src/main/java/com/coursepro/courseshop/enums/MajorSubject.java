package com.coursepro.courseshop.enums;

/** Broad subject area for public display and filtering; independent of course catalog categories. */
public enum MajorSubject {
    MATH("Math"),
    ENGLISH("English"),
    SCIENCE("Science"),
    HISTORY("History"),
    FRENCH("French"),
    COMPUTER("Computer Science");

    private final String displayName;

    MajorSubject(String displayName) {
        this.displayName = displayName;
    }

    public String displayName() {
        return displayName;
    }
}
