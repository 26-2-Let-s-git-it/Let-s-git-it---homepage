package com.scholarmap.controller;

import com.scholarmap.dto.response.CommentListResponse;
import com.scholarmap.service.CommentService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    /**댓글 목록 조회: GET /reviews/{reviewId}/comments */
    @GetMapping("/reviews/{reviewId}/comments")
    public CommentListResponse getComments(
            @PathVariable Long reviewId,
            @AuthenticationPrincipal Long loginUserId
    ){
        return commentService.getComments(reviewId, loginUserId);
    }
}