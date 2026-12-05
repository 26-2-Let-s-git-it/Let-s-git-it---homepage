package com.scholarmap.service;

import com.scholarmap.common.PageResponse;
import com.scholarmap.dto.response.ReviewDetailResponse;
import com.scholarmap.dto.response.ReviewSummaryResponse;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.scholarmap.dto.response.ReviewDetailResponse;
import com.scholarmap.entity.Review;

@Service
@RequiredArgsConstructor
@Transactional(readOnly=true)
public class ReviewService{

    private static final int PAGE_SIZE=10;

    private final ReviewRepository reviewRepository;

    /** 후기 목록 조회 **/
    public PageResponse<ReviewSummaryResponse> getReviews(String keyword, Long scholarshipId, int page){
        if (page<1){
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }

        String normalizedKeyword = (keyword==null || keyword.isBlank()) ? null : keyword.trim();

        Page<ReviewSummaryResponse> result=reviewRepository
                .search(normalizedKeyword, scholarshipId, PageRequest.of(page-1, PAGE_SIZE))
                .map(ReviewSummaryResponse::from);

        return PageResponse.from(result);
    }


    /** 후기 상세 조회 (loginUserId: 로그인 안 했으면 null) */
    public ReviewDetailResponse getReview(Long reviewId, Long loginUserId) {
        // 1. 후기 찾기 → 없으면 404 REVIEW_NOT_FOUND
        Review review = reviewRepository.findWithUserById(reviewId)
                .orElseThrow(() -> new CustomException(ErrorCode.REVIEW_NOT_FOUND));

        // 2. 내 글인지 계산: 로그인했고 + 작성자 id가 내 id와 같으면 true
        boolean isMine = loginUserId != null && review.isWrittenBy(loginUserId);

        // 3. 응답 모양으로 변환
        return ReviewDetailResponse.of(review, isMine);
    }
}