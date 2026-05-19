package com.coursepro.courseshop.dto.admin;

import java.time.LocalDate;

public record AdminCohortResponse(
        long id,
        long courseProductId,
        String name,
        LocalDate startsAt,
        LocalDate endsAt,
        int seatTotal,
        int seatSold
) {
}
