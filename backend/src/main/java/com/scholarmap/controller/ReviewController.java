package com.scholarmap.controller;

import com.scholarmap.common.PageResponse;
import com.scholarmap.dto.request.ReviewCreateRequest;
import com.scholarmap.dto.request.ReviewUpdateRequest;
import com.scholarmap.dto.response.ReviewDetailResponse;
import com.scholarmap.dto.response.ReviewSummaryResponse;
import com.scholarmap.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    /** 후기 목록 조회: GET /reviews?keyword=&scholarshipId=&page= */
    @GetMapping
    public PageResponse<ReviewSummaryResponse> getReviews(
            @RequestParam(required=false) String keyword,
            @RequestParam(required=false) Long scholarshipId,
            @RequestParam(defaultValue="1") int page
    ){
        return reviewService.getReviews(keyword, scholarshipId, page);
    }


    /** 후기 상세 조회: GET /reviews/{reviewId} (로그인 선택) */
    @GetMapping("/{reviewId}")
    public ReviewDetailResponse getReview(
            @PathVariable Long reviewId,
            @AuthenticationPrincipal Long loginUserId
    ) {
        return reviewService.getReview(reviewId, loginUserId);
    }


    /** 후기 작성: POST /reviews (로그인 필수) */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewDetailResponse createReview(
            @AuthenticationPrincipal Long loginUserId,
            @Valid @RequestBody ReviewCreateRequest request
    ){
        return reviewService.createReview(loginUserId, request);
    }


    /** 후기 수정: PATCH /reviews/{reviewId} */
    @PatchMapping("/{reviewId}")
    public ReviewDetailResponse updateReview(
            @PathVariable Long reviewId,
            @AuthenticationPrincipal Long loginUserId,
            @Valid @RequestBody ReviewUpdateRequest request
    ){
        return reviewService.updateReview(reviewId, loginUserId, request);
    }


    /** 후기 삭제: DELETE /reviews/{reviewId} */
    @DeleteMapping("/{reviewId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReview(
            @PathVariable Long reviewId,
            @AuthenticationPrincipal Long loginUserId
    ){
        reviewService.deleteReview(reviewId, loginUserId);
    }
}