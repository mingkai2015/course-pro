package com.coursepro.courseshop.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "campus")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Campus {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, name = "display_name", length = 200)
    private String displayName;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(nullable = false, name = "sort_order")
    private int sortOrder;

    // V14: structured address/contact fields
    @Column(length = 100)
    private String city;

    @Column(length = 50, nullable = false)
    @Builder.Default
    private String province = "ON";

    @Column(length = 300)
    private String address;

    @Column(name = "postal_code", length = 10)
    private String postalCode;

    @Column(length = 30)
    private String phone;

    @Column(length = 120)
    private String email;

    @Column(precision = 9, scale = 6)
    private BigDecimal lat;

    @Column(precision = 9, scale = 6)
    private BigDecimal lng;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
