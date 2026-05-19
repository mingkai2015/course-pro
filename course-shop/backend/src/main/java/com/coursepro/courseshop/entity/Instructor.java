package com.coursepro.courseshop.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Array;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "instructor")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Instructor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    // V14 新增结构化字段
    @Column(length = 100)
    private String title;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Array(length = 20)
    @Column(name = "subjects", columnDefinition = "TEXT[]")
    private String[] subjects;

    @Column(name = "years_experience")
    private Short yearsExperience;

    @Column(length = 300)
    private String education;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;

    // 关联登录账号（讲师也是系统用户）
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;
}
