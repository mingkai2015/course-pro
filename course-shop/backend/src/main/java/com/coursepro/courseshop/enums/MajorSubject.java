package com.coursepro.courseshop.enums;

/** 大学科（公开展示与筛选），与 course_category 的课程体系类目独立。 */
public enum MajorSubject {
    MATH("数学"),
    ENGLISH("英语"),
    SCIENCE("科学"),
    HISTORY("历史"),
    FRENCH("法语"),
    COMPUTER("计算机");

    private final String displayName;

    MajorSubject(String displayName) {
        this.displayName = displayName;
    }

    public String displayName() {
        return displayName;
    }
}
