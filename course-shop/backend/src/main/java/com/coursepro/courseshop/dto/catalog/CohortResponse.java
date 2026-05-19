package com.coursepro.courseshop.dto.catalog;

public record CohortResponse(long id, String name, String startsAt, String endsAt, int seatTotal, int seatSold) {
}
