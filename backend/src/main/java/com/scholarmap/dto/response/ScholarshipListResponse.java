package com.scholarmap.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.util.List;

public record ScholarshipListResponse(List<Item> items) {

    public record Item(
            Long id,
            String name,
            List<String> requiredDocuments,
            List<String> eligibilities,
            Integer headcount,
            Integer amount,
            LocalDate endDate,
            Integer dDay,
            @JsonProperty("isBookmarked") boolean isBookmarked
    ) {
    }
}
