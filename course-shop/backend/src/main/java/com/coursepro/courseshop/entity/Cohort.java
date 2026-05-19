package com.coursepro.courseshop.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "cohort")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Cohort {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_product_id", nullable = false)
    private CourseProduct courseProduct;

    @Column(nullable = false)
    private String name;

    @Column(name = "starts_at")
    private LocalDate startsAt;

    @Column(name = "ends_at")
    private LocalDate endsAt;

    @Column(name = "seat_total", nullable = false)
    private int seatTotal;

    @Column(name = "seat_sold", nullable = false)
    private int seatSold;

    @Column(name = "total_lessons", nullable = false)
    private int totalLessons;

    // V14: cohort campus, weekday, room
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campus_id")
    private Campus campus;

    @Column(name = "weekday")
    private Short weekday;   // 1 = Monday ... 7 = Sunday

    @Column(length = 50)
    private String room;
}
