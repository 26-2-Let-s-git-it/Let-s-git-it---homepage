package com.scholarmap.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.List;

public record ScholarshipDetailResponse(
        Long id,
        String name,
        String organizationName,
        Integer headCount,
        Integer amount,
        List<Integer> grades,
        List<String> categories,
        List<String> eligibilities,
        List<String> requiredDocuments,
        OffsetDateTime startAt,
        OffsetDateTime endAt,
        List<Step> procedure,
        List<String> additionalInfo,
        String applyUrl,
        @JsonProperty("isBookmarked") boolean isBookmarked
) {

    /** 선발 절차 한 단계 */
    public record Step(
            String step,
            OffsetDateTime startAt,
            OffsetDateTime endAt
    ) {
    }
}
