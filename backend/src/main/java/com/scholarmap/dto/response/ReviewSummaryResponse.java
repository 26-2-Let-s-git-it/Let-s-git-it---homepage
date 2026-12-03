package com.scholarmap.dto.response;

import com.scholarmap.entity.Review;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

public record ReviewSummaryResponse(
        Long id,
        String title,
        String scholarshipName,
        String contentPreview,
        OffsetDateTime createdAt
) {
    private static final int PREVIEW_LENGTH=20;
    private static final ZoneId KST=ZoneId.of("Asia/Seoul");

    public static ReviewSummaryResponse from(Review review) {
        return new ReviewSummaryResponse(
                review.getId(),
                review.getTitle(),
                review.getScholarshipName(),
                makePreview(review.getContent()),
                toKst(review.getCreatedAt())
        );
    }

    private static String makePreview(String content){
        if (content==null) return "";
        return content.length() <= PREVIEW_LENGTH ? content : content.substring(0, PREVIEW_LENGTH);
    }

    private static OffsetDateTime toKst(LocalDateTime time) {
        return time.atZone(KST).toOffsetDateTime().truncatedTo(ChronoUnit.SECONDS);
    }
}