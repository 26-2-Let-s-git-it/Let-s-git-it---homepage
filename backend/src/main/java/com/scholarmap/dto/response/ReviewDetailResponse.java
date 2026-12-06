package com.scholarmap.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.scholarmap.common.TimeUtils;
import com.scholarmap.entity.Review;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;

public record ReviewDetailResponse(
        Long id,
        String title,
        String authorNickname,
        Long scholarshipId,
        String scholarshipName,
        String appliedDate,
        String applicantQualification,
        Integer receivedAmount,
        String content,
        @JsonProperty("isMine") boolean isMine,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    private static final DateTimeFormatter YEAR_MONTH=DateTimeFormatter.ofPattern("yyyy-MM");

    public static ReviewDetailResponse of(Review review, boolean isMine){
        return new ReviewDetailResponse(
                review.getId(),
                review.getTitle(),
                review.getUser().getNickname(),
                review.getScholarship() != null ? review.getScholarship().getId() : null,
                review.getScholarshipName(),
                review.getAppliedDate().format(YEAR_MONTH),
                review.getApplicantQualification(),
                review.getReceivedAmount(),
                review.getContent(),
                isMine,
                TimeUtils.toKst(review.getCreatedAt()),
                TimeUtils.toKst(review.getUpdatedAt())
        );
    }
}