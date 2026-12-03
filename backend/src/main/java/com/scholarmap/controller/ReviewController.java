package com.scholarmap.controller;

import com.scholarmap.common.PageResponse;
import com.scholarmap.dto.response.ReviewSummaryResponse;
import com.scholarmap.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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
}