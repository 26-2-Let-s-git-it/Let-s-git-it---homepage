package com.scholarmap.dto.response;

import ch.qos.logback.core.util.TimeUtil;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.scholarmap.common.TimeUtils;
import com.scholarmap.entity.Comment;

import java.time.OffsetDateTime;

/** 댓글 하나 */
public record CommentResponse(
        Long id,
        String authorNickname,
        String content,
        @JsonProperty("isMine") boolean isMine,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    /** Comment 엔티티+ isMine -> 응답 DTO */
    public static CommentResponse of(Comment comment, boolean isMine){
        return new CommentResponse(
                comment.getId(),
                comment.getUser().getNickname(),
                comment.getContent(),
                isMine,
                TimeUtils.toKst(comment.getCreatedAt()),
                TimeUtils.toKst(comment.getUpdatedAt())
        );
    }
}