package com.scholarmap.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record BookmarkResponse(
        Long scholarshipId,
        String scholarshipName,
        @JsonProperty("isBookmarked") boolean isBookmarked
) {
}
