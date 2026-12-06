package com.scholarmap.controller;

import com.scholarmap.dto.request.CommentCreateRequest;
import com.scholarmap.dto.request.CommentUpdateRequest;
import com.scholarmap.dto.response.CommentListResponse;
import com.scholarmap.dto.response.CommentResponse;
import com.scholarmap.service.CommentService;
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
import org.springframework.web.bind.annotation.ResponseStatus;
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


    /** 댓글 작성: POST /reviews/{reviewId}/comments */
    @PostMapping("/reviews/{reviewId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse createComment(
            @PathVariable Long reviewId,
            @AuthenticationPrincipal Long loginUserId,
            @Valid @RequestBody CommentCreateRequest request
    ){
        return commentService.createComment(reviewId, loginUserId, request);
    }


    /** 댓글 수정: PATCH /comments/{commentId} */
    @PatchMapping("/comments/{commentId}")
    public CommentResponse updateComment(
            @PathVariable Long commentId,
            @AuthenticationPrincipal Long loginUserId,
            @Valid @RequestBody CommentUpdateRequest request
    ){
        return commentService.updateComment(commentId, loginUserId, request);
    }


    /** 댓글 삭제: DELETE /comments/{commentId} */
    @DeleteMapping("/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(
            @PathVariable Long commentId,
            @AuthenticationPrincipal Long loginUserId
    ){
        commentService.deleteComment(commentId, loginUserId);
    }
}