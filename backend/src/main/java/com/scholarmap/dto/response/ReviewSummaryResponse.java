package com.scholarmap.dto.response;

import com.scholarmap.common.TimeUtils;
import com.scholarmap.entity.Review;

import java.time.OffsetDateTime;

public record ReviewSummaryResponse(
        Long id,
        String title,
        String scholarshipName,
        String contentPreview,
        OffsetDateTime createdAt
) {
    private static final int PREVIEW_LENGTH=20;

    public static ReviewSummaryResponse from(Review review) {
        return new ReviewSummaryResponse(
                review.getId(),
                review.getTitle(),
                review.getScholarshipName(),
                makePreview(review.getContent()),
                TimeUtils.toKst(review.getCreatedAt())
        );
    }

    private static String makePreview(String content){
        if (content==null) return "";
        return content.length() <= PREVIEW_LENGTH ? content : content.substring(0, PREVIEW_LENGTH);
    }
}