package com.coursepro.courseshop.dto.catalog;

import java.util.List;

public record ProductResponse(long id, String title, String description, long priceMinor, String currency, boolean requiresLiveCohort, List<CohortResponse> cohorts) {
}
