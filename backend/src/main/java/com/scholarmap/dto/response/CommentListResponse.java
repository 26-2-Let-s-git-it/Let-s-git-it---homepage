package com.scholarmap.dto.response;

import java.util.List;

/** 댓글 목록 */
public record CommentListResponse(
        List<CommentResponse> items
){

}