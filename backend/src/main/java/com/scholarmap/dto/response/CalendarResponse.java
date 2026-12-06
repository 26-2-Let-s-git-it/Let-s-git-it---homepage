package com.scholarmap.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.List;

public record CalendarResponse(List<Item> items) {

    public record Item(
            Long scholarshipId,
            String scholarshipName,
            String step,
            OffsetDateTime startAt,
            OffsetDateTime endAt,
            @JsonProperty("isBookmarked") boolean isBookmarked
    ) {
    }

}
